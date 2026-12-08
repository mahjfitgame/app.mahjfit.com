// file: src/app/area/open/component.ts
import { Component, inject, OnDestroy, OnInit } from "@angular/core";
import { RouterLink, RouterOutlet } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from "@angular/material/menu";
import { OpenAreaLayoutService } from "@area/open/service";
import { OpenAreaLayoutState } from "@area/open/state";
import { OpenNavComponent } from "@area/open/nav/component";
import { OpenNavService } from "@area/open/nav/service";
import { OPEN_NAV_PROVIDER } from "./nav/provider";

@Component({
    selector: 'open-area-layout-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        RouterOutlet,
        RouterLink,

        MatButtonModule,
        MatDividerModule,
        MatIconModule,
        MatMenuModule,

        OpenNavComponent,
    ],
    providers: [
        OpenAreaLayoutState,
        OpenAreaLayoutService,

        /**
         * ⚠ provided HERE, not on OpenNavComponent, so the hamburger menu and the
         * footer columns read ONE instance (same as private's PRIVATE_NAV_PROVIDER)
         */
        OPEN_NAV_PROVIDER,
    ],
})
export class OpenAreaLayoutComponent implements OnInit, OnDestroy {
    public readonly service = inject(OpenAreaLayoutService);

    /** the area's menus. footer renders <open-nav-component />, the hamburger reads nav.state */
    public readonly nav = inject(OpenNavService);

    constructor() {}

    public async ngOnInit(): Promise<void> {
        this.service.log.debug('[OpenAreaLayoutComponent] initialized');
    }

    public async ngOnDestroy(): Promise<void> {
        // no state.setDefault(): the open state has no setters, everything is computed
        this.service.log.debug('[OpenAreaLayoutComponent] destroyed');
    }
}
