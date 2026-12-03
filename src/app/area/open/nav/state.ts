// file: src/app/area/open/nav/state.ts
import { Service } from '@angular/core';
import { GameRoute } from '@module/business/game/route';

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
    public readonly gameUrl = GameRoute.absolutePathArr();
}
