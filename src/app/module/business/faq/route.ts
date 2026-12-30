// file: src/app/module/business/faq/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_FAQ } from '@module/business/faq/slug';
import { OpenAreaRoute } from '@area/open/route';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

/** /faq, public */
export class BMFaqRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_FAQ';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/faq/component').then((c) => c.BMFaqComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'faq',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO + FAQPage JSON-LD for Google & AI */
            isPublic: true,
            pageTitle: 'BM_FAQ.TITLE',
            seo: {
                description: 'Frequently asked questions about playing American Mahjong online on Mahjfit.',
                keywords: 'american mahjong faq, nmjl rules, mahjfit help',
                openGraph: {
                    /* OLDCODE
                    title: 'FAQ | Mahjfit',
                    OLDCODE */
                    /* NEWCODE: same as the page title */
                    title: 'Frequently Asked Questions | Mahjfit',
                    /* NEWCODE */
                    description: 'Answers to common questions about Mahjfit and American Mahjong.',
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
                jsonLd: {
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    mainEntity: [
                        {
                            '@type': 'Question',
                            name: 'Does Mahjfit follow official NMJL American Mahjong rules?',
                            acceptedAnswer: {
                                '@type': 'Answer',
                                text: 'Yes, Mahjfit follows National Mah Jongg League (NMJL) rules including Charleston passing, calling, and Joker exchanges.',
                            },
                        },
                        {
                            '@type': 'Question',
                            name: 'Can I play solo against AI bots or with friends?',
                            acceptedAnswer: {
                                '@type': 'Answer',
                                text: 'Yes, you can practice solo against AI bots or create private tables to play live with friends.',
                            },
                        },
                    ],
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
            url_slug: SLUG_BM_FAQ,
            label: 'GL.MODULE.FAQ',
            icon: 'help_outline',
            sort_order: 60,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.TOP, FoundationNavPositionEnum.BOTTOM],
        };
    }
}
