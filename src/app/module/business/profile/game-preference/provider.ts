// file: src/app/module/business/profile/game-preference/provider.ts
import { Provider } from '@angular/core';
import { BMProfileGamePreferenceService } from './service';
import { BMProfileGamePreferenceState } from './state';

export const BM_PROFILE_GAME_PREFERENCE_PROVIDER: Provider[] = [
    BMProfileGamePreferenceState,
    BMProfileGamePreferenceService,
];
