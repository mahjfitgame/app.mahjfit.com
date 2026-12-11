// file: src/app/module/business/progress-card/component.ts
import { Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMDashboardRoute } from '@module/business/dashboard/route';

@Component({
    selector: 'bm-progress-card-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
    ],
})
export class BMProgressCardComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMDashboardRoute.absolutePath();
}
