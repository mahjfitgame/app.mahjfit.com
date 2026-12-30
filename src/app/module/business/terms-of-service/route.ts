// file: src/app/module/business/terms-of-service/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_TERMS_OF_SERVICE } from '@module/business/terms-of-service/slug';
import { OpenAreaRoute } from '@area/open/route';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

/** /terms-of-service, public */
export class BMTermsOfServiceRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_TERMS_OF_SERVICE';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/terms-of-service/component').then((c) => c.BMTermsOfServiceComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'terms-of-service',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO */
            isPublic: true,
            seo: {
                description: 'Review the Mahjfit Terms of Service governing platform access, subscriptions, and fair play.',
                /* NEWCODE: social preview title */
                openGraph: {
                    title: 'Terms of Service | Mahjfit',
                    description: 'Review the Mahjfit Terms of Service governing platform access, subscriptions, and fair play.',
                    type: 'website',
                    image: `${environment.APP_HOST_WEBSITE_DOMAIN}/assets/seo/og-default.png`,
                },
                /* NEWCODE */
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
            url_slug: SLUG_BM_TERMS_OF_SERVICE,
            label: 'GL.MODULE.TERMS_OF_SERVICE',
            icon: 'gavel',
            sort_order: 90,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.BOTTOM],
        };
    }
}
