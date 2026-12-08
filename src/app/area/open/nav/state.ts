// file: src/app/area/open/nav/state.ts
import { Service } from '@angular/core';
import { BMDashboardRoute } from '@module/business/dashboard/route';
import { BMNewGameRoute } from '@module/business/new-game/route';
import { BMRuleBookRoute } from '@module/business/rule-book/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { SignoutRoute } from '@module/shared/onboarding/signout/route';
import { BMPremiumPlanRoute } from '@module/business/premium-plan/route';
import { BMHowToPlayRoute } from '@module/business/how-to-play/route';
import { BMFaqRoute } from '@module/business/faq/route';
import { BMContactUsRoute } from '@module/business/contact-us/route';

/**
 * @OpenNavState
 * the open area's menus
 *
 * ⚠ provided on OpenAreaLayoutComponent, not on OpenNavComponent, so the
 * hamburger menu (layout template) and the footer columns (nav template) read ONE instance
 *
 * ⚠ menus are static HTML today. the menu items move in here once they come from the api
 */
@Service({ autoProvided: false })
export class OpenNavState {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    // n/a. FoundationNavService comes in here once menus are built from OpenAreaRegistry

    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** "Play For Free", hamburger + footer. ⚠ class field is safe (Rule 7) */
    public readonly gameUrl = BMNewGameRoute.absolutePathArr();

    /** public pages, hamburger + footer */
    public readonly premiumPlanUrl = BMPremiumPlanRoute.absolutePathArr();
    public readonly howToPlayUrl = BMHowToPlayRoute.absolutePathArr();
    public readonly faqUrl = BMFaqRoute.absolutePathArr();
    public readonly contactUsUrl = BMContactUsRoute.absolutePathArr();

    /** avatar menu, signed in only */
    public readonly dashboardUrl = BMDashboardRoute.absolutePathArr();
    public readonly newGameUrl = BMNewGameRoute.absolutePathArr();
    public readonly ruleBookUrl = BMRuleBookRoute.absolutePathArr();
    public readonly profileUrl = BMProfileRoute.absolutePathArr();
    public readonly signoutUrl = SignoutRoute.absolutePathArr();
}
