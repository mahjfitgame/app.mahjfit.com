// file: src/app/module/shared/preboarding/forgot-password/route.ts

import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType, FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { i18nResolve } from '@base/internationalization/resolver'; // NEWCODE
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { UrlService } from '@libs/url/service';
import { AreaGuard } from '@area/guard';
import { AuthAreaRoute } from '@area/auth/route';
import { SLUG_FORGOT_PASSWORD } from '@module/shared/preboarding/forgot-password/slug';
/* NEWCODE */
import { environment } from '../../../../../../env/env';
/* NEWCODE */
import { RI_PRIVATE_PAGE } from '@libs/web-page/on-page-seo/const'; // NEWCODE

@Service({ autoProvided: false })
export class ForgotPasswordRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'PREBOARDING_FORGOT_PASSWORD';
    public static override readonly area = FoundationAreaEnum.AUTH;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly url = inject(UrlService);
    public readonly router = inject(Router);

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** CODE OWNED. the guard moves here from the route literal */
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/shared/preboarding/forgot-password/component').then((c) => c.ForgotPasswordComponent),
            canMatch: [AreaGuard.CanMatchUnauthenticated],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'forgotPassword',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SSR & SEO metadata for Forgot Password */
            isPublic: true,
            pageTitle: 'GL.MODULE.PREBOARDING.FORGOT_PASSWORD',
            seo: {
                robots: RI_PRIVATE_PAGE, // NEWCODE: keeps the page out of search results and sitemap.xml
                description: 'Forgot your Mahjfit password? Request a password recovery link to regain access to your American Mahjong account.',
                keywords: 'mahjfit forgot password, reset mahjfit password, account recovery',
                openGraph: {
                    title: 'Forgot Password | Mahjfit',
                    description: 'Request a password recovery link to regain access to your Mahjfit account.',
                    type: 'website',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
                twitter: {
                    card: 'summary_large_image',
                    title: 'Forgot Password | Mahjfit',
                    description: 'Request a password recovery link to regain access to your Mahjfit account.',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
            },
            /* NEWCODE */
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.shared.preboarding.forgot-password');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: AuthAreaRoute.registryKey,
            url_slug: SLUG_FORGOT_PASSWORD,
            label: 'GL.MODULE.PREBOARDING.FORGOT_PASSWORD',
            icon: 'key',
            sort_order: 30,
            actions: this.actionPrivilege(),
            hidden: true,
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

    // PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
}
