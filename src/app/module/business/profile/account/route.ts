// file: src/app/module/business/profile/account/route.ts
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import {
    FoundationModuleRouteDefinitionType,
    FoundationModuleRouteNavType,
} from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { BM_PROFILE_SECTION_KEY } from '@module/business/profile/const';
import { SLUG_BM_PROFILE_ACCOUNT } from '@module/business/profile/account/slug';

/** /account/profile/account */
export class BMProfileAccountRoute extends FoundationModuleRoute {
    public static override readonly registryKey: string = BM_PROFILE_SECTION_KEY.ACCOUNT;
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    /** ⚠ order is load-bearing, see FoundationActionRoute.routesFor() */
    public static override actionPrivilege(): FoundationActionEnum[] {
        return [
            FoundationActionEnum.UPDATE,          // -> account/update/:index
            FoundationActionEnum.UPLOAD,          // -> account/upload/:index
            FoundationActionEnum.UPLOAD_DELETE,   // permission for 🗑, no route
        ];
    }

    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () =>
                import('@module/business/profile/account/component').then((c) => c.BMProfileAccountComponent),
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
            url_slug: SLUG_BM_PROFILE_ACCOUNT,
            label: 'GL.MODULE.ONBOARDING.PROFILE_ACCOUNT',
            hint: 'GL.MODULE.ONBOARDING.PROFILE_ACCOUNT_HINT',
            icon: 'manage_accounts',
            sort_order: 20,
            actions: this.actionPrivilege(),
        };
    }

    public static absolutePathUpdate(index: string | number): string {
        return this.absolutePathActionIndex(FoundationActionEnum.UPDATE, index);
    }

    public static absolutePathUpload(index: string | number): string {
        return this.absolutePathActionIndex(FoundationActionEnum.UPLOAD, index);
    }
}
