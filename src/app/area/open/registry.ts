// file: src/app/area/open/registry.ts

import { FoundationAreaEnum } from '@libs/foundation/enum';
import { FoundationAreaBuilder } from '@libs/foundation/area/builder';
import { FoundationModuleRouteNavType } from '@libs/foundation/module/type';
import { FoundationAreaBuildType, FoundationAreaRegistryType } from '@libs/foundation/area/type';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { OpenAreaRoute } from '@area/open/route';
import { BMHomeRoute } from '@module/business/home/route';
import { HttpStatusNotFoundRoute } from '@module/shared/http-status/not-found/route';
import { HttpStatusServiceUnavailableRoute } from '@module/shared/http-status/service-unavailable/route';
import { BMGameInstanceRoute, BMGameRoute } from 'src/app/module/business/game/route';
import { HttpStatusForbiddenRoute } from '@module/shared/http-status/forbidden/route';
import { BMNewGameRoute } from '@module/business/new-game/route'; // NEWCODE
import { BMPremiumPlanRoute } from '@module/business/premium-plan/route';
import { BMHowToPlayRoute } from '@module/business/how-to-play/route';
import { BMFaqRoute } from '@module/business/faq/route';
import { BMContactUsRoute } from '@module/business/contact-us/route';
import { BMDashboardRoute } from '@module/business/dashboard/route';
import { BMFriendsRoute } from '@module/business/friends/route';
import { BMProgressCardRoute } from '@module/business/progress-card/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { SignoutRoute } from '@module/shared/onboarding/signout/route';
import { OPEN_NAV_FEATURED_CSS } from '@area/open/nav/const';
import { BMPrivacyPolicyRoute } from '@module/business/privacy-policy/route';
import { BMTermsOfServiceRoute } from '@module/business/terms-of-service/route';
import { BMCookiePolicyRoute } from '@module/business/cookie-policy/route';


export class OpenAreaRegistry {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** = te_access_area */
    public static readonly key = FoundationAreaEnum.OPEN;

    /**
     * = te_authorisation_module, this area's slice
     *
     * ⚠ FLAT and COMPLETE. no nesting, no order, no meaning beyond "this key is
     * that class". hierarchy is row.parent_key and order is row.sort_order,
     * both data
     */
    public static readonly modules: FoundationAreaRegistryType = {
        // the area's own route is a node like any other, parent_key: null
        [OpenAreaRoute.registryKey]: OpenAreaRoute,

        // BUSINESS MODULES
        [BMHomeRoute.registryKey]: BMHomeRoute,
        [BMGameRoute.registryKey]: BMGameRoute,
        [BMGameInstanceRoute.registryKey]: BMGameInstanceRoute,
        [BMNewGameRoute.registryKey]: BMNewGameRoute,
        /* OLDCODE
        [BMPremiumPlanRoute.registryKey]: BMPremiumPlanRoute,
        OLDCODE */
        /* NEWCODE: Premium Plan switched off for now (no route, no menu row). to re-enable, restore the line above */
        [BMHowToPlayRoute.registryKey]: BMHowToPlayRoute,
        [BMFaqRoute.registryKey]: BMFaqRoute,
        [BMContactUsRoute.registryKey]: BMContactUsRoute,
        [BMPrivacyPolicyRoute.registryKey]: BMPrivacyPolicyRoute,
        [BMTermsOfServiceRoute.registryKey]: BMTermsOfServiceRoute,
        [BMCookiePolicyRoute.registryKey]: BMCookiePolicyRoute,

        // BORROWED — account menu entries, routed by their own area
        [BMDashboardRoute.registryKey]: BMDashboardRoute,   // .area = PROTECTED
        /* OLDCODE
        [BMFriendsRoute.registryKey]: BMFriendsRoute,   // .area = PROTECTED
        OLDCODE */
        /* NEWCODE: Friends switched off for now (borrowed entry removed, see protected registry too) */
        [BMProgressCardRoute.registryKey]: BMProgressCardRoute, // .area = PROTECTED
        [BMProfileRoute.registryKey]: BMProfileRoute,       // .area = PROTECTED
        [SignoutRoute.registryKey]: SignoutRoute,           // .area = AUTH

        // SHARED MODULES
        [HttpStatusServiceUnavailableRoute.registryKey]: HttpStatusServiceUnavailableRoute,
        [HttpStatusNotFoundRoute.registryKey]: HttpStatusNotFoundRoute,
        [HttpStatusForbiddenRoute.registryKey]: HttpStatusForbiddenRoute,
    };

    // NAVS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * ⚠ THE SWAP POINT — the only method that changes when the api lands:
     *
     *     public static async navs() { return await api.navRows(this.key); }
     */
    public static navs(): FoundationModuleRouteNavType[] {
        const account = {
            area_key: this.key,
            parent_key: OpenAreaRoute.registryKey,
            hidden: false,
            nav_position: [FoundationNavPositionEnum.ONBOARDING],
        };

        return [
            ...Object.values(this.modules).map((module) => module.nav()),

            // BORROWED NAV OVERRIDES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
            { ...BMDashboardRoute.nav(), ...account, sort_order: 10, css_class: OPEN_NAV_FEATURED_CSS },
            /* OLDCODE
            { ...BMFriendsRoute.nav(), ...account, sort_order: 35, label: 'GL.MODULE.FRIENDS' },
            OLDCODE */
            /* NEWCODE: Friends borrowed menu row removed, module is switched off in both registries */
            /* NEWCODE */
            { ...BMProgressCardRoute.nav(), ...account, sort_order: 38, label: 'GL.MODULE.PROGRESS_CARD' },
            { ...BMProfileRoute.nav(), ...account, sort_order: 40, label: 'GL.MODULE.ONBOARDING.PROFILE' },
            { ...SignoutRoute.nav(), ...account, sort_order: 50, divider: true, css_class: 'tw:text-error!' },
        ];
    }

    // BUILD ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** cached: AreaRoute asks at startup, a nav module asks again at mount */
    private static built: FoundationAreaBuildType | null = null;

    public static build(): FoundationAreaBuildType {
        return (this.built ??= FoundationAreaBuilder.build(this.key, this.modules, this.navs()));
    }
}
