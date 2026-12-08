// file: src/app/module/business/profile/state.ts
import { computed, inject, resource, Service, Type } from '@angular/core';
import { User } from '@bfw/api-sdk/graphql/endpoints/shared';
import { ConfService } from '@libs/conf/service';
import { LogService } from '@libs/log/service';
import { SignalStateService } from '@libs/signal-state/service';
import { GlobalProgressBarService } from '@base/global-progress-bar/service';
import { ContextProfileService } from '@libs/context-profile/service';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { FoundationNavService } from '@libs/foundation/nav/service';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { FoundationNavItemType } from '@libs/foundation/nav/type';
import { FoundationModuleStateType } from '@libs/foundation/module/type';
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { ProtectedAreaRegistry } from '@area/protected/registry';

import { GeoCountryPhoneCodeUtility } from '@module/shared/geo/country-phone-code/utility';
import { BM_PROFILE_SECTION_KEY, BM_PROFILE_STATE_STORE_KEY } from '@module/business/profile/const';
import { BMProfileRoute } from '@module/business/profile/route';
import { BMProfileUtility } from '@module/business/profile/utility';
import type { BMProfilePhoneType, BMProfileUserRecordType } from '@module/business/profile/type';

@Service({ autoProvided: false })
export class BMProfileState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);
    public readonly profileUtility = inject(BMProfileUtility);
    private readonly phoneCode = inject(GeoCountryPhoneCodeUtility);
    /** ⚠ above profileNav: field initialisers run top to bottom */
    private readonly nav = inject(FoundationNavService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_PROFILE_STATE_STORE_KEY;
    public readonly profilePath = BMProfileRoute.absolutePath();

    constructor() {
        super();
        this.initializeSignalState();
        this.api.sdk.graphql.initialize(User);
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

    // ██████████████████████████████████████████████████████████████████
    // ████ profileNav ██████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** the section menu: this module's nav children, in sort order */
    public readonly profileNav: FoundationNavItemType[] = this.profileNavBuild();

    private readonly profileNavByKey = new Map<string, FoundationNavItemType>(
        this.profileNav.map((item) => [item.registry_key, item]),
    );

    /** the open section's row, or null on the bare /profile */
    public readonly profileNavActive = computed<FoundationNavItemType | null>(() =>
        this.profileNav.find((item) => item.selected()) ?? null,
    );

    public readonly profileNavIsActive = computed<boolean>(() => this.profileNavActive() !== null);

    /** shown inline on the desktop's bare /profile: the first row (Overview) */
    public readonly profileNavDefault: FoundationNavItemType | null = this.profileNav[0] ?? null;

    public readonly profileNavHighlightedKey = computed<string | null>(() =>
        this.profileNavActive()?.registry_key ?? this.profileNavDefault?.registry_key ?? null,
    );

    private readonly _profileNavDefaultComponent = resource({
        loader: () => this.profileNavDefaultComponentLoad(),
    });
    public readonly profileNavDefaultComponent = computed<Type<unknown> | null>(() =>
        this._profileNavDefaultComponent.hasValue() ? this._profileNavDefaultComponent.value() : null,
    );

    public profileNavFind(registryKey: string): FoundationNavItemType | null {
        return this.profileNavByKey.get(registryKey) ?? null;
    }

    private profileNavBuild(): FoundationNavItemType[] {
        const onboardingNav = this.nav.items(ProtectedAreaRegistry, FoundationNavPositionEnum.ONBOARDING);
        const profileRow = onboardingNav.find((item) => item.registry_key === BMProfileRoute.registryKey);
        return profileRow?.children ?? [];
    }

    private async profileNavDefaultComponentLoad(): Promise<Type<unknown> | null> {
        const registryKey = this.profileNavDefault?.registry_key;
        if (!registryKey) return null;

        const loadComponent = ProtectedAreaRegistry.modules[registryKey]?.definition().component;
        return loadComponent ? loadComponent() : null;
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _me █████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly meKeyid = computed<string | null>(() => this.ctxp.state.user_keyid);

    /** the one User row: read by the card, Overview, Account and the cookie sync */
    private readonly _me = resource({
        params: () => this.meKeyid() ?? undefined,
        loader: async ({ params, abortSignal }) => {
            const resp = await this.api.sdk.graphql.user.find({
                filter: { where: [{ keyid: { equal: params } }], take: 1 },
                selection: {
                    rows: {
                        id: true,
                        keyid: true,
                        fname: true,
                        mname: true,
                        lname: true,
                        username: true,
                        url_slug: true,
                        primary_email: true,
                        pemail_verified: true,
                        recovery_email: true,
                        primary_mobile_cc: true,
                        primary_mobile: true,
                        pmobile_verified: true,
                        whatsapp_cc: true,
                        whatsapp: true,
                        recovery_mobile_cc: true,
                        recovery_mobile: true,
                        has_two_factor_auth: true,
                        verified: true,
                        suspended: true,
                        active: true,
                        created: true,
                        updated: true,
                        file_profile_photo: true,
                        file_profile_photo_url: { direct: true, secure: true, thumb: true },
                    },
                },
                signal: abortSignal,
            });
            return (resp?.data?.rows?.[0] as BMProfileUserRecordType | undefined) ?? null;
        },
    });

    public readonly me = computed<BMProfileUserRecordType | null>(() => (this._me.hasValue() ? this._me.value() : null));
    public readonly meLoading = computed<boolean>(() => this._me.isLoading());
    public readonly meError = computed(() => this._me.error() ?? null);
    public readonly meId = computed<number | null>(() => this.me()?.id ?? null);

    public meReload(): void {
        this._me.reload();
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _phoneCodes █████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** flag + country of the saved dial codes; the user row has no phone-code relation */
    private readonly _phoneCodes = resource({
        params: () => {
            const me = this.me();
            return me ? [me.primary_mobile_cc, me.whatsapp_cc, me.recovery_mobile_cc] : undefined;
        },
        loader: ({ params }) => this.phoneCode.findByCodes(params),
    });

    public phone(num: string | null | undefined, cc: string | null | undefined): BMProfilePhoneType | null {
        const codes = this._phoneCodes.hasValue() ? this._phoneCodes.value() : null;
        return this.profileUtility.getPhone(num, cc, codes);
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ hero ████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    // me() once loaded, the sign-in cookie until then
    public readonly heroName = computed<string | null>(() => {
        const me = this.me();
        if (!me) return this.ctxp.state.user_fullname;

        const fullName = `${me.fname ?? ''} ${me.lname ?? ''}`.trim();
        return fullName || me.username || me.primary_email || null;
    });

    public readonly heroUsername = computed<string | null>(() => {
        const me = this.me();
        return (me ? me.username : this.ctxp.state.user_username) || null;
    });

    public readonly heroEmail = computed<string | null>(() => {
        const me = this.me();
        return (me ? me.primary_email : this.ctxp.state.user_primary_email) || null;
    });

    public readonly heroMobile = computed<BMProfilePhoneType | null>(() => {
        const me = this.me();
        if (me) return this.phone(me.primary_mobile, me.primary_mobile_cc);
        return this.phone(this.ctxp.state.user_primary_mobile, this.ctxp.state.user_primary_mobile_cc);
    });

    /** an empty url on me() never replaces the cookie's, so the photo doesn't flash */
    public readonly heroPhotoUrl = computed<string | null>(() =>
        this.me()?.file_profile_photo_url?.thumb || this.ctxp.state.user_file_profile_photo_url_thumb || null,
    );

    public readonly heroPhotoFullUrl = computed<string | null>(() =>
        this.me()?.file_profile_photo_url?.direct || this.heroPhotoUrl(),
    );

    public readonly heroMonogram = computed<string>(() => this.ctxp.state.user_monogram_avatar);
    public readonly heroJoinedDate = computed<string | null>(() => this.me()?.created ?? null);
    public readonly heroIsVerified = computed<boolean>(() => !!this.me()?.verified);

    /** Account's UPDATE url through the registry (the shell never imports a section) */
    public readonly heroEditActionPath = computed<string | null>(() =>
        this.accountActionPath(FoundationActionEnum.UPDATE),
    );

    public readonly heroUploadActionPath = computed<string | null>(() =>
        this.accountActionPath(FoundationActionEnum.UPLOAD),
    );

    private accountActionPath(action: FoundationActionEnum): string | null {
        const keyid = this.meKeyid();
        if (!keyid) return null;

        const account = ProtectedAreaRegistry.modules[BM_PROFILE_SECTION_KEY.ACCOUNT];
        if (!account?.hasPermittedAction(action)) return null;

        return account.absolutePathActionIndex(action, keyid);
    }
}
