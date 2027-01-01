// file: src/app/module/business/how-to-play/route.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { SLUG_BM_HOW_TO_PLAY } from '@module/business/how-to-play/slug';
import { OpenAreaRoute } from '@area/open/route';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

/** /how-to-play, public */
export class BMHowToPlayRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override readonly registryKey = 'BM_HOW_TO_PLAY';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/how-to-play/component').then((c) => c.BMHowToPlayComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'howToPlay',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO + HowTo JSON-LD for Google & AI */
            isPublic: true,
            /* NEWCODE: English on purpose, same as the SEO title. " | Mahjfit" is added by the title service */
            /* OLDCODE
            pageTitle: 'How to Play American Mahjong',
            OLDCODE */
            /* NEWCODE */
            pageTitle: 'How to Play American Mahjong: Rules & Charleston',
            /* NEWCODE */
            /* NEWCODE */
            seo: {
                description: 'Learn how to play American Mahjong on Mahjfit: 152 tiles, Charleston passing rounds, calling tiles, Joker exchanges, and declaring Mah Jongg.',
                keywords: 'how to play american mahjong, charleston mahjong rules, mahjong tile guide, mahjfit',
                openGraph: {
                    /* OLDCODE
                    title: 'How to Play American Mahjong | Mahjfit',
                    OLDCODE */
                    /* NEWCODE */
                    title: 'How to Play American Mahjong: Rules & Charleston | Mahjfit',
                    /* NEWCODE */
                    description: 'Step-by-step guide to American Mahjong rules, Charleston passing, and winning hands.',
                    type: 'article',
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
                    '@type': 'HowTo',
                    name: 'How to Play American Mahjong on Mahjfit',
                    description: 'Learn the core phases of American Mahjong following NMJL rules.',
                    step: [
                        { '@type': 'HowToStep', name: 'Deal & Charleston', text: 'Receive your tiles and pass unwanted tiles during the Charleston rounds.' },
                        { '@type': 'HowToStep', name: 'Pick, Call & Discard', text: 'Draw from the wall or claim discards to build Pungs, Kongs, Quints, or Sextets.' },
                        { '@type': 'HowToStep', name: 'Declare Mah Jongg', text: 'Complete a valid NMJL hand and declare Mah Jongg to win.' },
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
            url_slug: SLUG_BM_HOW_TO_PLAY,
            label: 'GL.MODULE.HOW_TO_PLAY',
            icon: 'info',
            sort_order: 50,
            actions: this.actionPrivilege(),
            divider: true,
            nav_position: [FoundationNavPositionEnum.TOP, FoundationNavPositionEnum.BOTTOM],
        };
    }
}
