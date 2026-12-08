// file: src/app/module/business/new-game/provider.ts
import { Provider } from '@angular/core';
import { BMNewGameService } from './service';
import { BMNewGameState } from './state';

export const BM_NEW_GAME_PROVIDER: Provider[] = [
    BMNewGameState,
    BMNewGameService,
];
