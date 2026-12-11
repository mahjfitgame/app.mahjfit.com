// file: src/app/module/business/dashboard/join-dialog/component.ts
import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { TranslocoModule } from '@jsverse/transloco';
import { BMDashboardService } from '@module/business/dashboard/service';

@Component({
    selector: 'bm-dashboard-join-dialog-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        DecimalPipe,
        MatButtonModule,
        MatDialogModule,
        MatIconModule,
        MatToolbarModule,
        TranslocoModule,
    ],
})
export class BMDashboardJoinDialogComponent {
    protected readonly service = inject(BMDashboardService);
}
