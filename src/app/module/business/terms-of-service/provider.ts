// file: src/app/module/business/terms-of-service/provider.ts
import { Provider } from '@angular/core';
import { BMTermsOfServiceService } from './service';
import { BMTermsOfServiceState } from './state';

export const BM_TERMS_OF_SERVICE_PROVIDER: Provider[] = [
    BMTermsOfServiceState,
    BMTermsOfServiceService,
];
