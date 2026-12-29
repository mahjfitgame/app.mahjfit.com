import { Provider } from '@angular/core';
import { BMGameRoute } from './route';
import { BMGameService } from './service';
import { GameHeptic } from './haptics';
import { BMGameState } from './state/state';
/* NEWCODE */
import { GameTourService } from './tour/service';
/* NEWCODE */

/* OLDCODE
export const BM_GAME_PROVIDER: Provider[] = [
    BMGameRoute,
    BMGameState,
    GameHeptic,
    BMGameService,
];
OLDCODE */
/* NEWCODE */
export const BM_GAME_PROVIDER: Provider[] = [
    BMGameRoute,
    BMGameState,
    GameHeptic,
    BMGameService,
    GameTourService,
];
/* NEWCODE */

export const BM_GAME_ROUTE_PROVIDER: Provider[] = []
