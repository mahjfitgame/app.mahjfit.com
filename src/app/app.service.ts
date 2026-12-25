// file: src/app/app.service.ts
/* OLDCODE
import { DOCUMENT, inject, Service } from "@angular/core";
OLDCODE */
/* NEWCODE */
import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { inject, PLATFORM_ID, Service } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { TranslocoService } from "@jsverse/transloco";
/* NEWCODE */
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { ConfService } from "@libs/conf/service";
import { CookieService } from "@libs/cookie/service";
import { LogService } from "@libs/log/service";
import { PlatformService } from "@libs/platform/service";
import { PrintService } from "@libs/print/service";
import { ScrollDirectionService } from "@libs/scroll-direction/service";
import { I18nService } from "@base/internationalization/service";
import { THEME_MODE_ATTRIBUTE } from "@base/theme/const";
import { ThemeModeEnum } from "@base/theme/type";
import { SplashScreenService } from "@base/splash-screen/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { UserAuthentication, UserDeviceHandShakeInputDto } from "@bfw/api-sdk/graphql/endpoints/shared";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiSdkDefaultRequestHeaders, BfwApiSdkError, BfwApiSdkErrorInterceptor, BfwApiSdkRequest, BfwApiSdkRequestInterceptor, BfwApiSdkResponse, BfwApiSdkResponseInterceptor, checkFailureSignal, FAILURE_CODE, getLastCode, TRIGGER_GRAPHQL_HOST_AUTHORISATION_FAILURE, TRIGGER_REST_HOST_AUTHORISATION_FAILURE, TRIGGER_GRAPHQL_STATEFUL_AUTHORISATION_FAILURE, TRIGGER_REST_STATEFUL_AUTHORISATION_FAILURE, TRIGGER_GRAPHQL_PRIVILEGE_AUTHORISATION_FAILURE, TRIGGER_REST_PRIVILEGE_AUTHORISATION_FAILURE } from "@bfw/api-sdk/core";
import { AppState } from "@app/app.state";
import { HttpStatusCode } from "@angular/common/http";
import { Router } from "@angular/router";
import { NotifyService } from "./base/notify/service";
import { NotifyBannerService } from "./base/notify-banner/service";
import { SigninRoute } from "./module/shared/preboarding/signin/route";

@Service()
export class AppService {
    private initializationPromise: Promise<boolean> | null = null;
    private apiInterceptorsRegistered = false;

    public readonly document = inject(DOCUMENT);
    /* NEWCODE */
    private readonly platformId = inject(PLATFORM_ID);
    private readonly transloco = inject(TranslocoService);
    /* NEWCODE */
    private readonly router = inject(Router);

    public readonly state = inject(AppState);

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    
    public readonly cookie = inject(CookieService);
    public readonly scroll = inject(ScrollDirectionService);
    public readonly ps = inject(PlatformService);
    public readonly print = inject(PrintService);
    public readonly splash = inject(SplashScreenService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly notify = inject(NotifyService);
    public readonly notifyBanner = inject(NotifyBannerService);
        

    public readonly i18n = inject(I18nService);
    public readonly api = inject(BfwApiService);

    constructor() {}

    public initialize(): Promise<boolean> {
        this.initializationPromise ??= this.initializeOnce();
        return this.initializationPromise;
    }

    private async initializeOnce(): Promise<boolean> {
        /* NEWCODE: On SSR server, load 'en' translations from disk and skip browser-only init */
        if (!isPlatformBrowser(this.platformId)) {
            await firstValueFrom(this.transloco.load('en'));
            this.state.setStartupSucceeded(true);
            return true;
        }
        /* NEWCODE */

        this.splash.stream = 10;

        try {
            await this.ps.init();
            this.splash.stream = 30;

            // Paper is white. Without this the print document inherits whatever
            // theme mode <body> carries, and the dark palette on white paper
            // prints pale text on a pale background.
            this.print.setDefaults({
                bodyAttributes: { [THEME_MODE_ATTRIBUTE]: ThemeModeEnum.LIGHT },
            });

            this.registerApiInterceptorsOnce();
            this.splash.stream = 40;

            // ⚠ must stay ahead of clientServerHandShake() — see reconcileAppVersion()
            await this.appVersionInspection();
            this.splash.stream = 50;

            const handshake = await this.clientServerHandShake();
            this.splash.stream = 60;

            if (handshake === false) {
                this.state.setStartupSucceeded(false);
                return false;
            }

            await this.afterClientServerHandShake();
            this.splash.stream = 70;

            this.state.setStartupSucceeded(true);

            /**
             * Stamp only on a CLEAN startup, so a boot that failed mid-way reconciles
             * again on the next reload instead of marking itself done.
             *
             * Unconditional on purpose, no equality check needed: signal-state compares
             * the JSON snapshot before it writes, so an unchanged version is dropped at
             * the persistence gate and the normal boot costs no storage write.
             */
            this.state.setAppVersion(this.conf.appVersion);
            return true;
        } catch (error) {
            this.log.error('[AppService] initialization failed', error);
            this.state.setStartupSucceeded(false);
            return false;
        } finally {
            this.splash.stream = 90;
        }
    }

    public onWindowScroll(): void {
        this.scroll.updateScrollDirection(this.document, {
            applyTo: this.document.body,
        });
    }

    // ████ APP VERSION RECONCILIATION ██████████████████████████████

    /**
     * A new build must not inherit the previous build's context.
     *
     * ⚠ ORDER. This runs BEFORE clientServerHandShake(), because that method
     * calls configureBfwApiHeaders() and then sends the first request of the
     * app's life. Clearing after it would post the old build's tokens and then
     * throw away the fresh ones the response carries.
     *
     * Both whenReady() awaits are required, not defensive:
     *  - appVersion() is a persisted signal, null until restoration finishes,
     *    so an early read reports a version change on every single reload;
     *  - signal-state suppresses save effects while syncing is true, so a clear
     *    issued before ctxp is ready changes memory only and the localStorage
     *    and cookie records survive the reload.
     *
     * A null stored version counts as a change on purpose: a browser carrying a
     * live context from a build that predates this field has no stamp to match.
     *
     * The host token is deliberately NOT cleared. It identifies the device, not
     * the session, and the handshake response replaces it below either way.
     */
    private async appVersionInspection(): Promise<void> {
        await Promise.all([
            this.state.whenReady(),
            this.ctxp.state.whenReady(),
        ]);

        const running = this.conf.appVersion;
        const stored = this.state.appVersion();

        if (stored === running) {
            return;
        }

        this.log.warn(
            `[AppService] app version changed: ${stored ?? 'none'} -> ${running}. Clearing context.`,
        );

        this.ctxp.state.clearHostToken();
        this.ctxp.state.clearSession();
        this.ctxp.state.clearCtxs();
        this.ctxp.state.clearCsrfToken();
    }

    // ████ CLIENT SERVER HANDSHAKE ████████████████████████████████

    public async clientServerHandShake(): Promise<string | false> {
        // TODO: need to add or setup logic when user logged in or already logged in we might need to update token with logged in user id
        // need to find some way and work around for this
        try {
            // wait for context state to sync and ready
            await this.ctxp.state.whenReady();

            // push (re)hydrated tokens into the sdk before this request leaves
            this.ctxp.state.configureBfwApiHeaders();

            // load api service
            this.api.sdk.graphql.initialize(UserAuthentication);

            // if token is not exist, get required data
            const hsi = await this.ps.handShakeInfo();

            // set input for new hand shake
            const clientInput: UserDeviceHandShakeInputDto = {
                dtoken: '0', // by default for new device there is no dtoken
                dpid: hsi.dpid ?? '0', // this is possible to get from native platform but in some case it might be missing 

                //u_id: 0,
                //user_defined_id: hsi.user_defined_id,
                //user_defined_name: hsi.user_defined_name,

                from_ip_address: hsi.from_ip_address,
                mac_address: hsi.mac_address,

                avatar: hsi.avatar,
                useragent: hsi.useragent,
                platform: hsi.platform,
                language: hsi.language,
                timezone: hsi.timezone,
                screen_width: Number(hsi.screen_width),
                screen_height: Number(hsi.screen_height),
                device_pixel_ratio: Number(hsi.device_pixel_ratio),
                hardware_concurrency:hsi.hardware_concurrency,
                max_touch_points: hsi.max_touch_points,
                device_memory: hsi.device_memory,
            };

            // api handshake: check if existing or add new both in one request
            const http = await this.api.sdk.graphql.userAuthentication.appClientServerHandShake({
                selection: {
                    /*client: {
                        id: true,
                        u_id: true,
                        device_id: true,
                        keyid: true,
                        dtoken: true,
                        dpid: true,
                    },*/
                    htoken: true,
                    ctxs: true,
                    csrft: true,
                    stoken: true,
                    ptoken: true,
                    logged_in: true,
                    keep_logged: true,
                },
                input: {
                    client: clientInput,
                }
            });

            const resp = http.data;

            const client = resp.client;
            const htoken = resp.htoken ?? null;
            const ctxs = resp.ctxs ?? null;
            const csrft = resp.csrft ?? null;
            const stoken = resp.stoken ?? null;
            const ptoken = resp.ptoken ?? null;
            const logged_in = resp.logged_in ?? null;
            const keep_logged = resp.keep_logged ?? null;

            // set hand shake identity
            if ((client && Object.keys(client).length > 0 && client.dtoken) || (htoken && ctxs)) {
                // set state host authorization
                this.ctxp.state.setHostToken(htoken);

                // set user session ctxs in state
                this.ctxp.state.setCtxs(ctxs);

                // set csrf token in state
                this.ctxp.state.setCsrfToken(csrft);

                // set or clear stateful token in state
                if(logged_in && stoken) {
                    this.ctxp.state.setStatefulToken(stoken);
                    if (ptoken) {
                        this.ctxp.state.setPrivilegeToken(ptoken);
                    } else {
                        this.ctxp.state.clearPrivilegeToken();
                    }
                } else {
                    this.ctxp.state.clearSession();
                }

                // handshake is complete and every token is in state and in the sdk, state driven
                // requests may now leave. keep this last, nothing may fire on a half set state.
                this.ctxp.state.setHandshaked(true);

                return ctxs ?? false;
            }

            // handshake failed so do not allow app to run
            this.log.error('App client/server hand shake failed.');
        } catch (e: any | BfwApiSdkError) {
            this.log.error(`[CLIENT SERVER HANDSHAKE ERROR]`,e);
        }
        return false;
    }
    /**
     * After client/server handshake
     * This is used to initialize various process which require API calls and required data from servver
     * As hand shake is done we can start data retrival and many othe rprocess like web socket etc
     * 
     * Withouth hand shake do not perform any server side operation, so this methos is required
     */
    public async afterClientServerHandShake(): Promise<void> {
        // connect to web socket
        //await this.api.sdk.graphql.ws.connect();
    }

    // ████ SESSION TERMINATION ████████████████████████████████████

    /**
     * The ONE exit for a session the server will no longer accept.
     *
     * A stateful-auth failure is not a handshake event. The error interceptor is
     * registered on every graphql and rest call, so FC_401_SF2 / FC_401_SF3 can
     * arrive from ANY request, at any point in the app's life:
     *
     *   - inside provideAppInitializer(), from clientServerHandShake() itself
     *   - from a route resolver, mid navigation
     *   - from a plain user action, long after boot
     *   - from several of the above AT ONCE, when requests are in flight together
     *
     * Those need different exits and must still produce a single outcome, which is
     * why no call site decides this for itself.
     *
     * @param rehandshake force the document reload even when the router is live —
     *        for a failure that leaves the client's tokens unusable rather than
     *        merely expired, where nothing may leave until a fresh handshake runs.
     */
    public terminateSession(messageKey: string, options: { rehandshake?: boolean } = {}): void {
        // ⚠ LATCH, and it has to be first. See AppState.sessionTerminating.
        if (this.state.sessionTerminating()) {
            return;
        }
        this.state.setSessionTerminating(true);

        /**
         * Local teardown FIRST and unconditionally — the credential is dead
         * whichever exit we take below.
         *
         * ⚠ This is also the LOOP GUARD. SignoutService.signout() bails on
         * sessionToken() === null, and every request builds its headers from these
         * signals, so once they are cleared the rejected token can no longer be
         * posted back to the server to earn a second 401.
         * 
         * clearSession() perform multiple cleanup 
         */
        this.ctxp.state.clearSession();
        this.ctxp.state.clearCsrfToken();

        // OLDCODE: this.notifyBanner.error(this.i18n.translate(messageKey), 30);
        this.notifyBanner.error(this.i18n.translate(messageKey), 30, true); // NEWCODE: shown on the signin page we redirect to

        /**
         * ⚠ signin, NOT signout. SignoutService's job is to ask the server to end a
         * LIVE session; handed a token the server has already rejected, that call
         * can only 401 again. The session is gone server side, so there is nothing
         * to sign out of — signin is the honest destination.
         */
        const target = SigninRoute.absolutePath();

        /**
         * ⚠ router.navigated is false until the FIRST navigation COMPLETES, and the
         * app initializer runs before bootstrap, so before that navigation. A
         * navigateByUrl() issued from there is dropped or immediately superseded,
         * and AppComponent.ngAfterViewInit() then sends the user to /503 — which is
         * the bug this branch exists to kill.
         *
         * The document reload is not a fallback, it is the requirement: no request
         * may leave until a handshake has succeeded, and the tokens were cleared
         * just above, so the reload's handshake comes back anonymous and the app
         * boots cleanly logged out.
         */
        if (options.rehandshake === true || this.router.navigated !== true) {
            this.document.defaultView?.location.replace(target);
            return;
        }

        /**
         * Remember where the user was. AreaGuard cannot capture it for us — we
         * navigate straight to signin, so no guard runs on the page being left.
         */
        const from = this.router.url;
        if (from && from !== target) {
            this.ctxp.state.setRedirectAfterAuth(from);
        }

        /**
         * replaceUrl keeps the rejected page out of history. A failing route
         * RESOLVER also errors its own navigation after this one is queued — the
         * navigationErrorHandler reads sessionTerminating and stands down rather
         * than overwriting us with /503.
         */
        this.router.navigateByUrl(target, {
            replaceUrl: true
        });
    }

    // ████ REGISTER API INTERCEPTORS ██████████████████████████████
    private registerApiInterceptorsOnce(): void {
        if (this.apiInterceptorsRegistered) {
            return;
        }

        this.registerBeforeApiRequestInterceptor();
        this.registerAfterApiResponseInterceptor();
        this.registerAfterApiResponseErrorInterceptor();
        this.apiInterceptorsRegistered = true;
    }
    public registerAfterApiResponseInterceptor(): void {
        // make sure do not add any error related logic
        // it will go inside registerAfterResponseErrorInterceptor()
        const interceptor: BfwApiSdkResponseInterceptor = 
            async <T>(res: BfwApiSdkResponse<T>): Promise<BfwApiSdkResponse<T>>  => {

                // follow the server clock, refreshed on every response
                const serverTime = res.getResHeaderServerTime();
                if (serverTime) {
                    this.ctxp.state.setServerTime(serverTime);
                }

                // update csrf token after response
                const csrfToken = res.getResHeaderCsrfToken();
                if(csrfToken) {
                    this.ctxp.state.setCsrfToken(csrfToken);
                }

                // update host token after response
                const hostToken = res.getResHeaderHostAuthorization();
                if(hostToken) {
                    this.ctxp.state.setHostToken(hostToken);
                } 

                // update ctxs after response
                const ctxs = res.getResHeaderCtxs();
                if(ctxs) {
                    this.ctxp.state.setCtxs(ctxs);
                }

                //this.log.info(`[RES INTERCEPTOR] Completed ${res.getResHeaderReqResId()}`);

                return res;
            };

        this.api.sdk.graphql.registerAfterResponseInterceptor(interceptor);
        this.api.sdk.rest.registerAfterResponseInterceptor(interceptor);
    }
    public registerAfterApiResponseErrorInterceptor(): void {
        // make sure that if its error then also registerAfterResponseInterceptor() will execute
        // so do not duplicate same process in error interceptor

        const interceptor: BfwApiSdkErrorInterceptor = 
            async (err: BfwApiSdkError): Promise<BfwApiSdkError>  => {
                // if server throw 401, and has failure signal message in error clear session token
                if (err.status === HttpStatusCode.Unauthorized) {
                    const messages = err.errors();

                    const fm = messages[0] ?? err.message;

                    const triggers: string[] = [
                        ...new Set([
                            ...TRIGGER_GRAPHQL_HOST_AUTHORISATION_FAILURE,
                            ...TRIGGER_REST_HOST_AUTHORISATION_FAILURE,
                            ...TRIGGER_GRAPHQL_STATEFUL_AUTHORISATION_FAILURE,
                            ...TRIGGER_REST_STATEFUL_AUTHORISATION_FAILURE,
                            ...TRIGGER_GRAPHQL_PRIVILEGE_AUTHORISATION_FAILURE,
                            ...TRIGGER_REST_PRIVILEGE_AUTHORISATION_FAILURE,
                        ])
                    ];

                    const hasFailureSignal = checkFailureSignal(triggers, messages);
                    
                    if(hasFailureSignal) {
                        const lastcode: any = getLastCode(fm);

                        if(lastcode === FAILURE_CODE.FC_401_SF3) {
                            // sf token corrupted, this is very serious but rare case
                            
                            // logically session stays as it is on the server but the server gateway
                            // cleared the client side cookie, so the tokens this client holds are
                            // unusable rather than merely expired — nothing may leave until a fresh
                            // handshake has run, which is what rehandshake forces.
                            this.terminateSession('GL.COMMON.AUTHENTICATION_INTERRUPTED', {
                                rehandshake: true
                            });
                        } else if(lastcode === FAILURE_CODE.FC_401_SF2) {
                            // sf token is expired
                            this.terminateSession('GL.COMMON.AUTHENTICATION_EXPIRED');
                        } else if (lastcode === FAILURE_CODE.FC_401_P1 || lastcode === FAILURE_CODE.FC_401_P2) {
                            // privilege token is missing, expired or no longer held by
                            // this user. The SESSION is still valid, so this must NOT go
                            // through terminateSession() — signing the user out over a
                            // role problem is the wrong exit.
                            //
                            // ⚠ RETRY the SAME pick first, do not clear it. P1/P2 give no
                            // indication the role itself is invalid — clearing the privilege token
                            // here would also wipe authorisation_role_title for a token that just
                            // needs a fresh switch call. reloadPrivilege() re-runs the SAME
                            // switch; if there is no pick to reload, it returns false.
                            const reloaded = this.ctxp.state.reloadPrivilege();

                            if (!reloaded) {
                                // TODO(role-picker): send the user to the chooser here.
                                this.notifyBanner.error(this.i18n.translate('GL.COMMON.AUTHORISATION_REQUIRED'), 30);
                            }
                        } else if (lastcode === FAILURE_CODE.FC_401_H1 || lastcode === FAILURE_CODE.FC_401_H2) {
                            // host token is expired or missing. only clientServerHandShake() mints a
                            // new one and it only runs from provideAppInitializer(), so a DOCUMENT
                            // reload is the fix — a router navigation cannot re-enter it, and
                            // navigating to the url we are already on is dropped as a same-url
                            // navigation anyway.
                            //
                            // ⚠ clear it FIRST. hostToken is localStorage persisted, so it survives
                            // the reload — without this the new handshake can re-present the very
                            // token the server just rejected, and the reload achieves nothing.
                            this.ctxp.state.clearHostToken();

                            // a reload that cannot handshake ends on /503 through
                            // setStartupSucceeded(false), so this cannot spin forever.
                            this.document.defaultView?.location.reload();
                        } else {
                            this.notifyBanner.error(this.i18n.translate('GL.COMMON.AUTHENTICATION_REQUIRED'), 30);
                        }
                    }
                }

                if(err.response) {
                    // make sure err.response is readonly in error interceptor
                    const res = err.response;

                    //this.log.info(`[RES ERR INTERCEPTOR] Completed ${res.getResHeaderReqResId()}`);
                }
                return err;
            };
        this.api.sdk.graphql.registerAfterResponseErrorInterceptor(interceptor);
        this.api.sdk.rest.registerAfterResponseErrorInterceptor(interceptor);
    }
    public registerBeforeApiRequestInterceptor(): void {
        const interceptor: BfwApiSdkRequestInterceptor = 
            async <T>(req: BfwApiSdkRequest<T>): Promise<BfwApiSdkRequest<T>>  => {
                // add logic to mofify request
                //this.log.info(`[REQ INTERCEPTOR] Started ${req.headers[BfwApiSdkDefaultRequestHeaders.REQ_RES_ID] ?? '0'}`);
                return req;
        }
        this.api.sdk.graphql.registerBeforeRequestInterceptor(interceptor);
        this.api.sdk.rest.registerBeforeRequestInterceptor(interceptor);
    }
}
