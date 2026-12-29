// file: src/app/module/business/dashboard/provider.ts
import { Provider } from '@angular/core';
import { BMDashboardService } from './service';
import { BMDashboardState } from './state';

export const BM_DASHBOARD_PROVIDER: Provider[] = [
    BMDashboardState,
    BMDashboardService,
];
