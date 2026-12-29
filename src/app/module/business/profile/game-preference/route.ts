// file: src/app/module/business/profile/game-preference/route.ts
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import {
    FoundationModuleRouteDefinitionType,
    FoundationModuleRouteNavType,
} from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { BM_PROFILE_SECTION_KEY } from '@module/business/profile/const';
import { SLUG_BM_PROFILE_GAME_PREFERENCE } from '@module/business/profile/game-preference/slug';

/** /account/profile/game-preference */
export class BMProfileGamePreferenceRoute extends FoundationModuleRoute {
    public static override readonly registryKey: string = BM_PROFILE_SECTION_KEY.GAME_PREFERENCE;
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    /** ⚠ order is load-bearing, see FoundationActionRoute.routesFor() */
    public static override actionPrivilege(): FoundationActionEnum[] {
        return [
            FoundationActionEnum.UPDATE,          // -> game-preference/update/:index
            FoundationActionEnum.UPLOAD,          // -> game-preference/upload/:index
            FoundationActionEnum.UPLOAD_DELETE,   // permission for 🗑, no route
        ];
    }

    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () =>
                import('@module/business/profile/game-preference/component').then((c) => c.BMProfileGamePreferenceComponent),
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
            url_slug: SLUG_BM_PROFILE_GAME_PREFERENCE,
            label: 'GL.MODULE.ONBOARDING.PROFILE_GAME_PREFERENCE',
            hint: 'GL.MODULE.ONBOARDING.PROFILE_GAME_PREFERENCE_HINT',
            icon: 'tune',
            sort_order: 30,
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
