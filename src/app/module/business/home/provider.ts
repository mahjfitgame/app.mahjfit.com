// file: src/app/module/business/home/provider.ts
import { Provider } from '@angular/core';
import { BMHomeService } from './service';
import { BMHomeState } from './state';

export const BM_HOME_PROVIDER: Provider[] = [
    BMHomeState,
    BMHomeService,
];
