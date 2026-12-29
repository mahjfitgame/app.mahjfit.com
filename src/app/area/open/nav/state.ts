// file: src/app/area/open/nav/state.ts
import { inject, Service } from '@angular/core';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { FoundationNavService } from '@libs/foundation/nav/service';
import { FoundationNavItemType } from '@libs/foundation/nav/type';
import { OpenAreaRegistry } from '@area/open/registry';

/**
 * @OpenNavState
 * the open area's menus, resolved once at mount
 *
 * ⚠ provided on OpenAreaLayoutComponent, not on OpenNavComponent, so the
 * hamburger, the account menu and the footer read ONE instance
 */
@Service({ autoProvided: false })
export class OpenNavState {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    private readonly nav = inject(FoundationNavService);

    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** ⚠ `nav` MUST be declared above these, field initialisers run top to bottom */

    /** hamburger menu */
    public readonly topNav: FoundationNavItemType[] =
        this.nav.items(OpenAreaRegistry, FoundationNavPositionEnum.TOP);

    /** account menu, signed in only */
    public readonly onboardingNav: FoundationNavItemType[] =
        this.nav.items(OpenAreaRegistry, FoundationNavPositionEnum.ONBOARDING);

    /** footer links */
    public readonly bottomNav: FoundationNavItemType[] =
        this.nav.items(OpenAreaRegistry, FoundationNavPositionEnum.BOTTOM);

    /** footer links split into 2 columns, first column gets the extra one */
    public readonly bottomNavColumns: FoundationNavItemType[][] = OpenNavState.halves(this.bottomNav);

    /** declared, empty today */
    public readonly startNav: FoundationNavItemType[] =
        this.nav.items(OpenAreaRegistry, FoundationNavPositionEnum.START);

    public readonly endNav: FoundationNavItemType[] =
        this.nav.items(OpenAreaRegistry, FoundationNavPositionEnum.END);

    private static halves(items: FoundationNavItemType[]): FoundationNavItemType[][] {
        const mid = Math.ceil(items.length / 2);

        return [items.slice(0, mid), items.slice(mid)];
    }
}
