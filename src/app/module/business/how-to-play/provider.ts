// file: src/app/module/business/how-to-play/provider.ts
import { Provider } from '@angular/core';
import { BMHowToPlayService } from './service';
import { BMHowToPlayState } from './state';

export const BM_HOW_TO_PLAY_PROVIDER: Provider[] = [
    BMHowToPlayState,
    BMHowToPlayService,
];
