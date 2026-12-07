// file: src/app/module/business/onboarding/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { ProtectedAreaRoute } from '@area/protected/route';

/** group with no url (pass through), its children are the avatar menu items */
export class AccountOnboardingRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'ACCOUNT_ONBOARDING';
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            actions: this.actionPrivilege(),
        };
    }

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: ProtectedAreaRoute.registryKey,
            url_slug: '',
            label: 'GL.MODULE.ONBOARDING.MY_ACCOUNT',
            icon: 'account_circle',
            sort_order: 100,
            actions: this.actionPrivilege(),
            hidden: true,
            nav_position: [FoundationNavPositionEnum.ONBOARDING],
        };
    }
}
