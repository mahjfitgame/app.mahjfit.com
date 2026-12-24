// file: src/app/module/business/cookie-policy/provider.ts
import { Provider } from '@angular/core';
import { BMCookiePolicyService } from './service';
import { BMCookiePolicyState } from './state';

export const BM_COOKIE_POLICY_PROVIDER: Provider[] = [
    BMCookiePolicyState,
    BMCookiePolicyService,
];
