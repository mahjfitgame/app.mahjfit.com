// file: src/app/module/business/faq/provider.ts
import { Provider } from '@angular/core';
import { BMFaqService } from './service';
import { BMFaqState } from './state';

export const BM_FAQ_PROVIDER: Provider[] = [
    BMFaqState,
    BMFaqService,
];
