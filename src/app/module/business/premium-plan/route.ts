// file: src/app/module/business/premium-plan/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_PREMIUM_PLAN } from '@module/business/premium-plan/slug';
import { OpenAreaRoute } from '@area/open/route';
import { OPEN_NAV_FEATURED_CSS } from '@area/open/nav/const';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

/** /premium-plan, public */
export class BMPremiumPlanRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_PREMIUM_PLAN';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/premium-plan/component').then((c) => c.BMPremiumPlanComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'premiumPlan',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO */
            isPublic: true,
            seo: {
                description: 'Compare Mahjfit plans and unlock unlimited American Mahjong games, advanced AI bots, and progress tracking.',
                keywords: 'mahjfit pricing, mahjfit premium, american mahjong subscription',
                openGraph: {
                    title: 'Premium Plans | Mahjfit',
                    description: 'Explore Mahjfit membership plans for unlimited American Mahjong.',
                    type: 'website',
                    /* OLDCODE
                    image: 'https://app.mahjfit.com/assets/seo/og-default.png',
                    OLDCODE */
                    /* NEWCODE */
                    /* OLDCODE
                    image: 'https://mahjfit.com/assets/seo/og-default.png',
                    OLDCODE */
                    /* NEWCODE */
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                    /* NEWCODE */
                },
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
            url_slug: SLUG_BM_PREMIUM_PLAN,
            label: 'GL.MODULE.PREMIUM_PLAN',
            icon: 'diamond',
            sort_order: 40,
            actions: this.actionPrivilege(),
            css_class: OPEN_NAV_FEATURED_CSS,
            nav_position: [FoundationNavPositionEnum.TOP, FoundationNavPositionEnum.BOTTOM],
        };
    }
}
