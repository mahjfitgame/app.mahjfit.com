// file: src/app/module/business/dashboard/component.ts
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { AccountDashboardService } from './service';
import { ACCOUNT_DASHBOARD_PROVIDER } from './provider';

@Component({
    selector: 'account-dashboard-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        RouterLink,
        MatButtonModule,
        MatIconModule,
        TranslocoModule,
    ],
    providers: [
        ACCOUNT_DASHBOARD_PROVIDER,
    ],
})
export class AccountDashboardComponent {
    protected readonly service = inject(AccountDashboardService);
}
