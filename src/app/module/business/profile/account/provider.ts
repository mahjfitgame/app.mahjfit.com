// file: src/app/module/business/profile/account/provider.ts
import { Provider } from '@angular/core';
import { BMProfileAccountService } from './service';
import { BMProfileAccountState } from './state';

export const BM_PROFILE_ACCOUNT_PROVIDER: Provider[] = [
    BMProfileAccountState,
    BMProfileAccountService,
];
