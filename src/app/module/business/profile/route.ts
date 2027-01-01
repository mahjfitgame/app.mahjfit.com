// file: src/app/module/business/profile/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType, FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { i18nResolve } from '@base/internationalization/resolver'; // NEWCODE
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_PROFILE } from '@module/business/profile/slug';
import { ProtectedAreaRoute } from '@area/protected/route';

/** /account/profile */
export class BMProfileRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_PROFILE';
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/profile/component').then((c) => c.BMProfileComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'profile',
            actions: this.actionPrivilege(),
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.business.profile');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: ProtectedAreaRoute.registryKey,
            url_slug: SLUG_BM_PROFILE,
            label: 'GL.MODULE.ONBOARDING.MY_PROFILE',
            icon: 'person',
            sort_order: 10,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.ONBOARDING],
        };
    }
}
