// file: src/app/area/open/component.ts
import { Component, inject, OnDestroy, OnInit } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { RouterLink, RouterOutlet } from "@angular/router";
import { PortalModule } from "@angular/cdk/portal";
import { MatButtonModule } from "@angular/material/button";
import { TranslocoModule } from "@jsverse/transloco";
import { NotifyBannerComponent } from '@base/notify-banner/component'; // NEWCODE
import { UiInputFormComponent } from "@base/ui-input/form/component";
import { OpenAreaLayoutService } from "@area/open/service";
import { OpenAreaLayoutState } from "@area/open/state";
import { OpenNavComponent } from "@area/open/nav/component";
import { OPEN_NAV_PROVIDER } from "./nav/provider";

@Component({
    selector: 'open-area-layout-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        RouterOutlet,
        RouterLink,
        NgTemplateOutlet,
        PortalModule,

        MatButtonModule,
        TranslocoModule,
        UiInputFormComponent,
        NotifyBannerComponent, // NEWCODE

        OpenNavComponent,
    ],
    providers: [
        OpenAreaLayoutState,
        OpenAreaLayoutService,

        /**
         * ⚠ provided HERE, not on OpenNavComponent, so the hamburger, account menu
         * and footer read ONE instance (same as private's PRIVATE_NAV_PROVIDER)
         */
        OPEN_NAV_PROVIDER,
    ],
})
export class OpenAreaLayoutComponent implements OnInit, OnDestroy {
    public readonly service = inject(OpenAreaLayoutService);

    constructor() {}

    public async ngOnInit(): Promise<void> {
        this.service.log.debug('[OpenAreaLayoutComponent] initialized');
    }

    public async ngOnDestroy(): Promise<void> {
        this.service.state.clearAll();
        this.service.log.debug('[OpenAreaLayoutComponent] destroyed');
    }
}
