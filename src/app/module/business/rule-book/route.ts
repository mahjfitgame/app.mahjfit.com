// file: src/app/module/business/rule-book/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_RULE_BOOK } from '@module/business/rule-book/slug';
import { ProtectedAreaRoute } from '@area/protected/route';

/** /account/rule-book */
export class BMRuleBookRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_RULE_BOOK';
    public static override readonly area = FoundationAreaEnum.PROTECTED;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/rule-book/component').then((c) => c.BMRuleBookComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'ruleBook',
            actions: this.actionPrivilege(),
        };
    }

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: ProtectedAreaRoute.registryKey,
            url_slug: SLUG_BM_RULE_BOOK,
            label: 'GL.MODULE.RULE_BOOK',
            icon: 'menu_book',
            sort_order: 30,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.START],
        };
    }
}
