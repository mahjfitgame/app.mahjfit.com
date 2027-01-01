// file: src/app/module/business/contact-us/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_CONTACT_US } from '@module/business/contact-us/slug';
import { OpenAreaRoute } from '@area/open/route';

/** /contact-us, public */
export class BMContactUsRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_CONTACT_US';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/contact-us/component').then((c) => c.BMContactUsComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'contactUs',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO */
            isPublic: true,
            /* NEWCODE: English search title, " | Mahjfit" is added by the title service */
            pageTitle: 'Contact Mahjfit Support',
            /* NEWCODE */
            seo: {
                description: 'Contact the Mahjfit team for support, feedback, or partnership inquiries.',
                keywords: 'contact mahjfit, mahjfit support',
                openGraph: {
                    /* OLDCODE
                    title: 'Contact Us | Mahjfit',
                    OLDCODE */
                    /* NEWCODE */
                    title: 'Contact Mahjfit Support | Mahjfit',
                    /* NEWCODE */
                    description: 'Get in touch with the Mahjfit support team.',
                    type: 'website',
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
            url_slug: SLUG_BM_CONTACT_US,
            label: 'GL.MODULE.CONTACT_US',
            icon: 'mail',
            sort_order: 70,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.TOP, FoundationNavPositionEnum.BOTTOM],
        };
    }
}
