// file: src/app/area/open/nav/component.ts
import { NgClass } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslocoModule } from '@jsverse/transloco';
import { OpenNavService } from '@area/open/nav/service';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';

/**
 * @OpenNavComponent
 * the open area's menus, one branch per nav_position
 *
 *   TOP        — hamburger button + menu (header)
 *   ONBOARDING — account button + menu (header, signed in). trigger content is projected
 *   BOTTOM     — footer links, 2 columns
 *
 * ⚠ NO providers. OpenNavState and OpenNavService are provided by
 * OpenAreaLayoutComponent (same as private/nav)
 *
 * ⚠ host is display:contents so the footer columns stay grid items of the footer grid
 */
@Component({
    selector: 'open-nav-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    host: { class: 'tw:contents' },
    imports: [
        NgClass,
        RouterLink,
        MatButtonModule,
        MatDividerModule,
        MatIconModule,
        MatMenuModule,
        TranslocoModule,
    ],
})
export class OpenNavComponent {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly service = inject(OpenNavService);

    /** ⚠ an input, to load specific position of nav */
    public readonly position = input.required<FoundationNavPositionEnum>();
}
