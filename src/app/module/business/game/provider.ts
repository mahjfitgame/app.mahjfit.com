import { Provider } from '@angular/core';
import { BMGameRoute } from './route';
import { BMGameService } from './service';
import { GameHeptic } from './haptics';
import { BMGameState } from './state/state';

export const BM_GAME_PROVIDER: Provider[] = [
    BMGameRoute,
    BMGameState,
    GameHeptic,
    BMGameService,
];

export const BM_GAME_ROUTE_PROVIDER: Provider[] = []
