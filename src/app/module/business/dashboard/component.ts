// file: src/app/module/business/dashboard/component.ts
import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { UiInputSelectComponent } from '@base/ui-input/select/component';
import { TranslocoModule } from '@jsverse/transloco';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';
import { BMDashboardService } from './service';
import { BM_DASHBOARD_PROVIDER } from './provider';

@Component({
    selector: 'bm-dashboard-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        DecimalPipe,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        UiInputSelectComponent,
        TranslocoModule,
        OpenHeaderSlotComponent,
    ],
    providers: [
        BM_DASHBOARD_PROVIDER,
    ],
})
export class BMDashboardComponent {
    protected readonly service = inject(BMDashboardService);
    protected readonly backUrl = BMHomeRoute.absolutePath();
}
