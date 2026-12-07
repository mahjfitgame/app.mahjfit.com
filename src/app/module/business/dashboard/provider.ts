// file: src/app/module/business/dashboard/provider.ts
import { Provider } from '@angular/core';
import { AccountDashboardService } from './service';
import { AccountDashboardState } from './state';

export const ACCOUNT_DASHBOARD_PROVIDER: Provider[] = [
    AccountDashboardState,
    AccountDashboardService,
];
