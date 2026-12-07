// file: src/app/area/open/nav/state.ts
import { Service } from '@angular/core';
import { AccountDashboardRoute } from '@module/business/dashboard/route';
import { NewGameRoute } from '@module/business/new-game/route';
import { RuleBookRoute } from '@module/business/rule-book/route';
import { AccountProfileRoute } from '@module/business/onboarding/profile/route';
import { SignoutRoute } from '@module/shared/onboarding/signout/route';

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
    public readonly gameUrl = NewGameRoute.absolutePathArr();

    /** avatar menu, signed in only */
    public readonly dashboardUrl = AccountDashboardRoute.absolutePathArr();
    public readonly newGameUrl = NewGameRoute.absolutePathArr();
    public readonly ruleBookUrl = RuleBookRoute.absolutePathArr();
    public readonly profileUrl = AccountProfileRoute.absolutePathArr();
    public readonly signoutUrl = SignoutRoute.absolutePathArr();
}
