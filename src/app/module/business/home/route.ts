// file: src/app/module/business/home/route.ts

import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationModuleRouteDefinitionType, FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationModuleRoute } from '@libs/foundation/module/route';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { UrlService } from '@libs/url/service';
import { SLUG_BM_HOME } from '@module/business/home/slug';
import { OpenAreaRoute } from '@area/open/route';
/* NEWCODE */
import { environment } from '../../../../../env/env';
/* NEWCODE */

@Service({ autoProvided: false })
export class BMHomeRoute extends FoundationModuleRoute {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** = mod_regisyry_index. ⚠ a db value, renaming it is a migration */
    public static override readonly registryKey = 'BM_HOME';
    public static override readonly area = FoundationAreaEnum.OPEN;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly url = inject(UrlService);
    public readonly router = inject(Router);

    // DEFINITION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** CODE OWNED */
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/home/component').then((c) => c.BMHomeComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'home',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO + SoftwareApplication JSON-LD for Google & AI */
            isPublic: true,
            /* NEWCODE: English on purpose, same as the SEO title. " | Mahjfit" is added by the title service */
            /* OLDCODE
            pageTitle: 'Play American Mahjong Online',
            OLDCODE */
            /* NEWCODE */
            pageTitle: 'Train Your Brain. Elevate Your Game. | American Mahjong',
            /* NEWCODE */
            /* NEWCODE */
            seo: {
                /* OLDCODE
                description: 'Play American Mahjong online with friends or AI bots following NMJL rules. Practice Charleston, get hand suggestions, and track your Mahjfit progress.',
                OLDCODE */
                /* NEWCODE */
                description: 'Train your brain and elevate your game. Practice American Mahjong online with FitBots or friends, sharpen your strategy and track your progress.',
                /* NEWCODE */
                /* OLDCODE
                keywords: 'american mahjong online, nmjl mahjong, play mahjong with friends, mahjong bot, mahjfit',
                OLDCODE */
                /* NEWCODE */
                keywords: 'american mahjong online, mahjong brain training, mahjong practice, nmjl mahjong, play mahjong with friends, mahjfit',
                /* NEWCODE */
                openGraph: {
                    /* OLDCODE
                    title: 'Mahjfit — Play American Mahjong Online',
                    OLDCODE */
                    /* NEWCODE: same as the page title */
                    /* OLDCODE
                    title: 'Play American Mahjong Online | Mahjfit',
                    OLDCODE */
                    /* NEWCODE */
                    title: 'Train Your Brain. Elevate Your Game. | American Mahjong | Mahjfit',
                    /* NEWCODE */
                    /* NEWCODE */
                    /* OLDCODE
                    description: 'Play American Mahjong online with friends or AI bots following NMJL rules.',
                    OLDCODE */
                    /* NEWCODE */
                    description: 'The daily workout for American mahjong players. Practice with FitBots or friends and sharpen your strategy.',
                    /* NEWCODE */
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
                    /* OLDCODE
                    '@type': 'SoftwareApplication',
                    OLDCODE */
                    /* NEWCODE: Google needs VideoGame paired with SoftwareApplication, plus a price */
                    '@type': ['VideoGame', 'SoftwareApplication'],
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                    genre: 'Mahjong',
                    /* NEWCODE */
                    name: 'Mahjfit',
                    /* NEWCODE */
                    slogan: 'Train Your Brain. Elevate Your Game.',
                    /* NEWCODE */
                    applicationCategory: 'GameApplication',
                    operatingSystem: 'Web, iOS, Android',
                    /* OLDCODE
                    description: 'Online American Mahjong platform following NMJL rules with multiplayer tables and AI bots.',
                    OLDCODE */
                    /* NEWCODE */
                    description: 'The daily workout for American mahjong players. Practice with FitBots or friends and sharpen your strategy.',
                    /* NEWCODE */
                    /* OLDCODE
                    url: 'https://app.mahjfit.com/',
                    OLDCODE */
                    /* NEWCODE */
                    /* OLDCODE
                    url: 'https://mahjfit.com/',
                    OLDCODE */
                    /* NEWCODE */
                    url: `${environment.APP_HOST_WEBSITE_DOMAIN}/`,
                    /* NEWCODE */
                },
            },
            /* NEWCODE */
        };
    }

    // NAV ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * DATA OWNED. ⚠ THE SEAM
     *
     * ⚠ url_slug '' : home renders IN PLACE at '/', no redirect, no /home url.
     * a leaf, so the builder emits pathMatch:'full'. this is why
     * OpenAreaRoute.nav() has NO default_child_key
     */
    public static override nav(): FoundationModuleRouteNavType {
        return {
            registry_key: this.registryKey,
            area_key: this.area,
            parent_key: OpenAreaRoute.registryKey,
            url_slug: SLUG_BM_HOME,
            label: 'GL.MODULE.HOME',
            icon: 'house',
            sort_order: 0,
            actions: this.actionPrivilege(),
            nav_position: [FoundationNavPositionEnum.START],
        };
    }

    // PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * ⚠ absolutePath() / absolutePathArr() are INHERITED from FoundationModuleRoute —
     * they read this.registryKey off this class, so the two identical copies that
     * used to sit here are gone.
     */

    // NAVIGATION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬

    // PARAM GETTERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
}
