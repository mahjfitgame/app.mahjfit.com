// file: src/app/module/business/progress-card/component.ts
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { I18nService } from '@base/internationalization/service';
import { BM_PROGRESS_CARD_I18N_KEY } from '@module/business/progress-card/const';
import { BMDashboardRoute } from '@module/business/dashboard/route';

@Component({
    selector: 'bm-progress-card-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
        // NEWCODE: coming soon layout
        MatButtonModule,
        MatIconModule,
        RouterLink,
    ],
})
export class BMProgressCardComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMDashboardRoute.absolutePath();
    // NEWCODE: load this module's translation bundle (coming soon text)
    private readonly i18n = inject(I18nService);

    constructor() {
        this.i18n.useModule(BM_PROGRESS_CARD_I18N_KEY);
    }
}
