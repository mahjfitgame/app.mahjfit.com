// file: src/app/module/business/profile/overview/route.ts
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import {
    FoundationModuleRouteDefinitionType,
    FoundationModuleRouteNavType,
} from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { BM_PROFILE_SECTION_KEY } from '@module/business/profile/const';
import { SLUG_BM_PROFILE_OVERVIEW } from '@module/business/profile/overview/slug';

/** /account/profile/overview */
export class BMProfileOverviewRoute extends FoundationModuleRoute {
    public static override readonly registryKey: string = BM_PROFILE_SECTION_KEY.OVERVIEW;
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    public static override actionPrivilege(): FoundationActionEnum[] {
        return [];
    }

    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () =>
                import('@module/business/profile/overview/component').then((c) => c.BMProfileOverviewComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            actions: this.actionPrivilege(),
        };
    }

    /** no nav_position: inherited, so the row nests under Profile */
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: BMProfileRoute.registryKey,
            url_slug: SLUG_BM_PROFILE_OVERVIEW,
            label: 'GL.MODULE.ONBOARDING.PROFILE_OVERVIEW',
            hint: 'GL.MODULE.ONBOARDING.PROFILE_OVERVIEW_HINT',
            icon: 'dashboard',
            sort_order: 10,
            actions: this.actionPrivilege(),
        };
    }
}
