// file: src/app/module/business/cookie-policy/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_COOKIE_POLICY } from '@module/business/cookie-policy/slug';
import { OpenAreaRoute } from '@area/open/route';

/** /cookie-policy, public */
export class BMCookiePolicyRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_COOKIE_POLICY';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/cookie-policy/component').then((c) => c.BMCookiePolicyComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'cookie-policy',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO */
            isPublic: true,
            seo: {
                description: 'Learn how Mahjfit uses essential cookies and storage for authentication and preferences.',
            },
            /* NEWCODE */
        };
    }

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: OpenAreaRoute.registryKey,
            url_slug: SLUG_BM_COOKIE_POLICY,
            label: 'GL.MODULE.COOKIE_POLICY',
            icon: 'cookie',
            sort_order: 100,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.BOTTOM],
        };
    }
}
