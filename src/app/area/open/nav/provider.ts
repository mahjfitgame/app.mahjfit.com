// file: src/app/area/open/nav/provider.ts
import { Provider } from '@angular/core';
import { OpenNavService } from './service';
import { OpenNavState } from './state';

export const OPEN_NAV_PROVIDER: Provider[] = [
    OpenNavState,
    OpenNavService
];
