// file: src/app/module/shared/preboarding/signup/route.ts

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
import { SLUG_SIGNUP, SLUG_SIGNUP_QUERYPARAM_SRC } from '@module/shared/preboarding/signup/slug';
/* NEWCODE */
import { environment } from '../../../../../../env/env';
/* NEWCODE */
import { RI_PRIVATE_PAGE } from '@libs/web-page/on-page-seo/const'; // NEWCODE

@Service({ autoProvided: false })
export class SignupRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'PREBOARDING_SIGNUP';
    public static override readonly area = FoundationAreaEnum.AUTH;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly url = inject(UrlService);
    public readonly router = inject(Router);

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** CODE OWNED. the guard moves here from the route literal */
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/shared/preboarding/signup/component').then((c) => c.SignupComponent),
            canMatch: [AreaGuard.CanMatchUnauthenticated],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'signup',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SSR & SEO metadata for Sign Up */
            isPublic: true,
            pageTitle: 'GL.MODULE.PREBOARDING.SIGNUP',
            seo: {
                robots: RI_PRIVATE_PAGE, // NEWCODE: keeps the page out of search results and sitemap.xml
                description: 'Create your free Mahjfit account to practice American Mahjong, sharpen your strategy, play against FitBots or friends, and upload your own card.',
                keywords: 'mahjfit sign up, create mahjfit account, free american mahjong online',
                openGraph: {
                    title: 'Sign Up | Mahjfit',
                    description: 'Create your free Mahjfit account and start playing American Mahjong online.',
                    type: 'website',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
                twitter: {
                    card: 'summary_large_image',
                    title: 'Sign Up | Mahjfit',
                    description: 'Create your free Mahjfit account and start playing American Mahjong online.',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
            },
            /* NEWCODE */
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.shared.preboarding.signup');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: AuthAreaRoute.registryKey,
            url_slug: SLUG_SIGNUP,
            label: 'GL.MODULE.PREBOARDING.SIGNUP',
            icon: 'person_add',
            sort_order: 10,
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

    // QUERY PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** live read: called from constructor-time code, where route signals still hold the previous navigation */
    public readQueryParamSrc(): string | null {
        return this.url.state.readRouteQueryParam(SLUG_SIGNUP_QUERYPARAM_SRC);
    }
}
