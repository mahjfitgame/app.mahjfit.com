// file: src/app/module/business/contact-us/provider.ts
import { Provider } from '@angular/core';
import { BMContactUsService } from './service';
import { BMContactUsState } from './state';

export const BM_CONTACT_US_PROVIDER: Provider[] = [
    BMContactUsState,
    BMContactUsService,
];
