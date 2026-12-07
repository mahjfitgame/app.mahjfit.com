// file: src/app/module/business/onboarding/profile/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_ACCOUNT_PROFILE } from '@module/business/onboarding/profile/slug';
import { AccountOnboardingRoute } from '@module/business/onboarding/route';

/** /account/profile */
export class AccountProfileRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'ACCOUNT_ONBOARDING_PROFILE';
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/onboarding/profile/component').then((c) => c.AccountProfileComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'profile',
            actions: this.actionPrivilege(),
        };
    }

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: AccountOnboardingRoute.registryKey,
            url_slug: SLUG_ACCOUNT_PROFILE,
            label: 'GL.MODULE.ONBOARDING.MY_PROFILE',
            icon: 'person',
            sort_order: 10,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.ONBOARDING],
        };
    }
}
