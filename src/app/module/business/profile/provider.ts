// file: src/app/module/business/profile/provider.ts
import { Provider } from '@angular/core';
import { BMProfileService } from './service';
import { BMProfileState } from './state';
import { BMProfileUtility } from './utility';

export const BM_PROFILE_PROVIDER: Provider[] = [
    BMProfileUtility,
    BMProfileState,
    BMProfileService,
];
