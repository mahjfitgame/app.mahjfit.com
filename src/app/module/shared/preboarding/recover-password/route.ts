// file: src/app/module/shared/preboarding/recover-password/route.ts

import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType, FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { i18nResolve } from '@base/internationalization/resolver'; // NEWCODE
import { FoundationModulePath } from '@libs/foundation/module/path';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { UrlService } from '@libs/url/service';
import { AreaGuard } from '@area/guard';
import { AuthAreaRoute } from '@area/auth/route';
import { SLUG_FOUNDATION_PARAM_PUBLICID } from '@libs/foundation/const';
import {
    SLUG_RECOVER_PASSWORD_PUBLICID,
    SLUG_RECOVER_PASSWORD_QUERYPARAM_PASS_RECOVER_TOKEN,
} from '@module/shared/preboarding/recover-password/slug';
/* NEWCODE */
import { RI_PRIVATE_PAGE } from '@libs/web-page/on-page-seo/const';
import { environment } from '../../../../../../env/env';
/* NEWCODE */

@Service({ autoProvided: false })
export class RecoverPasswordRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'PREBOARDING_RECOVER_PASSWORD';
    public static override readonly area = FoundationAreaEnum.AUTH;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly url = inject(UrlService);
    public readonly router = inject(Router);

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('./component').then((c) => c.RecoverPasswordComponent),
            canMatch: [
                AreaGuard.CanMatchUnauthenticated,
                //AreaGuard.CanMatchPublicid,
            ],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'recoverPassword',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SSR with noindex/nofollow (tokenized reset link must not be indexed or listed in sitemap) */
            isPublic: true,
            pageTitle: 'GL.MODULE.PREBOARDING.RECOVER_PASSWORD',
            seo: {
                robots: RI_PRIVATE_PAGE,
                description: 'Set a new password for your Mahjfit account using your secure recovery link.',
                openGraph: {
                    title: 'Recover Password | Mahjfit',
                    description: 'Set a new password for your Mahjfit account.',
                    type: 'website',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
                twitter: {
                    card: 'summary_large_image',
                    title: 'Recover Password | Mahjfit',
                    description: 'Set a new password for your Mahjfit account.',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
            },
            /* NEWCODE */
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.shared.preboarding.recover-password');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * ⚠ url_slug carries :publicid, the pre existing session/entity key, NOT
     * the crud :index which is a table row key. they are different concepts
     *
     * ⚠ the bare `recover-password` -> /404 redirect is gone. one row is one
     * route, and the bare path now falls through to AreaRoute's '**' which
     * lands on the same /404, one redirect hop later
     */
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: AuthAreaRoute.registryKey,
            url_slug: SLUG_RECOVER_PASSWORD_PUBLICID,
            label: 'GL.MODULE.PREBOARDING.RECOVER_PASSWORD',
            icon: 'key',
            sort_order: 40,
            actions: this.actionPrivilege(),
            hidden: true,
            nav_position: [FoundationNavPositionEnum.START],
        };
    }

    // PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * ⚠ these take a token, unlike every other module
     *
     * this is exactly why FoundationModulePath.of() kept the `params` argument
     * that UrlService.getAbsolutePath() had: substitute what was supplied, then
     * drop any :placeholder left unfilled. called with no token it returns
     * /auth/recover-password, identical to before this phase
     *
     * ⚠ the token MUST be optional. FoundationModuleRouteType declares
     * absolutePath(): string, and the registry map is where that static shape
     * is type checked — a required argument fails to compile there
     */
    public static override absolutePathArr(token = ''): string[] {
        return this.absolutePathArrWithParams({ 
            [`:${SLUG_FOUNDATION_PARAM_PUBLICID}`]: token 
        });
    }
    public static override absolutePath(token = ''): string {
        return this.absolutePathWithParams({ 
            [`:${SLUG_FOUNDATION_PARAM_PUBLICID}`]: token 
        });
    }

    // NAVIGATION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬

    // PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** delegates to the wide-component standard param declared in UrlState */
    public readonly paramPublicid = this.url.state.routeParamPublicid;

    // QUERY PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly queryParamPassRecoverToken = this.url.state.getRouteQueryParam(
        SLUG_RECOVER_PASSWORD_QUERYPARAM_PASS_RECOVER_TOKEN,
    );
}
