// file: src/app/module/business/privacy-policy/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_PRIVACY_POLICY } from '@module/business/privacy-policy/slug';
import { OpenAreaRoute } from '@area/open/route';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

/** /privacy-policy, public */
export class BMPrivacyPolicyRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_PRIVACY_POLICY';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/privacy-policy/component').then((c) => c.BMPrivacyPolicyComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'privacy-policy',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO */
            isPublic: true,
            seo: {
                description: 'Read the Mahjfit Privacy Policy to understand how we protect your account and gameplay data.',
                /* NEWCODE: social preview title */
                openGraph: {
                    title: 'Privacy Policy | Mahjfit',
                    description: 'Read the Mahjfit Privacy Policy to understand how we protect your account and gameplay data.',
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
            url_slug: SLUG_BM_PRIVACY_POLICY,
            label: 'GL.MODULE.PRIVACY_POLICY',
            icon: 'privacy_tip',
            sort_order: 80,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.BOTTOM],
        };
    }
}
