// file: src/app/area/open/nav/component.ts
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OpenNavService } from '@area/open/nav/service';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';

/**
 * @OpenNavComponent
 * the open area's menus, one branch per nav_position
 *
 *   BOTTOM — footer Game / Support columns (the only branch used today)
 *   TOP    — NOT here: the hamburger is a mat-menu, its items live in open/template.html
 *            and read nav.state (same as private's avatar menu)
 *
 * ⚠ NO providers. OpenNavState and OpenNavService are provided by
 * OpenAreaLayoutComponent (same as private/nav)
 *
 * ⚠ host is display:contents so the columns stay grid items of the footer grid
 */
@Component({
    selector: 'open-nav-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    host: { class: 'tw:contents' },
    imports: [
        RouterLink,
    ],
})
export class OpenNavComponent {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly service = inject(OpenNavService);

    /** ⚠ an input, to load specific position of nav */
    public readonly position = input.required<FoundationNavPositionEnum>();
}
