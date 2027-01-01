// file: src/app/module/shared/http-status/service-unavailable/route.ts

import { inject, Service } from '@angular/core';
import { NavigationError, RedirectCommand, Router } from '@angular/router';
import { LogService } from '@libs/log/service';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType, FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { i18nResolve } from '@base/internationalization/resolver'; // NEWCODE
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { UrlService } from '@libs/url/service';
import { SLUG_HTTP_STATUS_SERVICE_UNAVAILABLE } from '@module/shared/http-status/service-unavailable/slug';
import { OpenAreaRoute } from '@area/open/route';
import { AppState } from '@app/app.state';

@Service({ autoProvided: false })
export class HttpStatusServiceUnavailableRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'HTTP_503';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly url = inject(UrlService);
    public readonly router = inject(Router);

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('./component').then((c) => c.HttpStatusServiceUnavailableComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'httpStatusServiceUnavailable',
            actions: this.actionPrivilege(),
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.shared.http-status.service-unavailable');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: OpenAreaRoute.registryKey,
            url_slug: SLUG_HTTP_STATUS_SERVICE_UNAVAILABLE,
            label: 'GL.MODULE.HTTP_STATUS.SERVICE_UNAVAILABLE',
            icon: 'cloud_off',
            sort_order: 10,
            actions: this.actionPrivilege(),
            hidden: true,
            no_header_footer: true,
            nav_position: [FoundationNavPositionEnum.START],
        };
    }

    // PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * ⚠ absolutePath() / absolutePathArr() are INHERITED from FoundationModuleRoute —
     * they read this.registryKey off this class, so the two identical copies that
     * used to sit here are gone.
     */

    // NAVIGATION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * @navigationErrorHandler
     * wired in app.config.ts via withNavigationErrorHandler()
     *
     * lives on the route class that owns /503, static arrow property matching
     * AreaGuard's convention. runs inside runInInjectionContext, so inject()
     * is legal here
     */
    public static readonly navigationErrorHandler = (error: NavigationError): unknown | RedirectCommand => {
        const router = inject(Router);
        const log = inject(LogService);

        /** ⚠ NOT decoration. this swallows every navigation failure, lazy chunk 404s included */
        log.error('[ROUTER] navigation failed', error);

        /**
         * ⚠ a required() resolver that hits a stateful-auth 401 fails its navigation
         * as well as tripping the api error interceptor, and this handler runs AFTER
         * AppService.terminateSession() has queued the redirect to signin. Without
         * this stand-down, an expired login taken on a resolved route lands on /503.
         */
        if (inject(AppState).sessionTerminating()) {
            return undefined;
        }

        const target = HttpStatusServiceUnavailableRoute.absolutePath();

        /** ⚠ loop guard: if the 503 chunk is what failed, redirecting here fails identically, forever */
        if (router.url === target) {
            return undefined;
        }

        /** replaceUrl keeps the failed url out of history, so back does not re-trigger it */
        return new RedirectCommand(router.parseUrl(target), { replaceUrl: true });
    };

    // PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
}
