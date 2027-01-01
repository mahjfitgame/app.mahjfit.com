// file: src/app/module/business/new-game/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType, FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { i18nResolve } from '@base/internationalization/resolver'; // NEWCODE
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_NEW_GAME } from '@module/business/new-game/slug';
import { OpenAreaRoute } from '@area/open/route';
import { OPEN_NAV_FEATURED_CSS } from '@area/open/nav/const';
import { AreaGuard } from '@area/guard';

/** /new-game, signed in only. game setup form, then /game/<keyid> */
export class BMNewGameRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_NEW_GAME';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/new-game/component').then((c) => c.BMNewGameComponent),
            canMatch: [AreaGuard.CanMatchAuthenticatedOrRedirect],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'newGame',
            actions: this.actionPrivilege(),
        };
    }

    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Load module translations before component renders (pure string key, avoids const.ts SDK imports) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.business.new-game');
    }
    /* NEWCODE */

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: OpenAreaRoute.registryKey,
            url_slug: SLUG_BM_NEW_GAME,
            label: 'GL.MODULE.START_NEW_GAME',
            icon: 'play_circle',
            sort_order: 20,
            actions: this.actionPrivilege(),
            css_class: OPEN_NAV_FEATURED_CSS,
            nav_position: [FoundationNavPositionEnum.TOP, FoundationNavPositionEnum.BOTTOM, FoundationNavPositionEnum.ONBOARDING],
        };
    }
}
