// file: src/app/module/business/game/const.ts

export const BM_GAME_STATE_STORE_KEY = 'gm' as const;
export const BM_GAME_I18N_KEY = 'app.module.business.game' as const;




export const TILE_ATLAS_1X_KEY = "mahjong-tiles-1x";
export const TILE_ATLAS_1X_JSON = "assets/game/tiles/svg-generated/tiles_1x.json";
export const TILE_ATLAS_1X_PNG = "assets/game/tiles/svg-generated/tiles_1x.png";

export const TILE_ATLAS_2X_KEY = "mahjong-tiles-2x";
export const TILE_ATLAS_2X_JSON = "assets/game/tiles/svg-generated/tiles_2x.json";
export const TILE_ATLAS_2X_PNG = "assets/game/tiles/svg-generated/tiles_2x.png";

//export const TILE_ATLAS_2X_JSON = "assets/game/tiles/84x115/tiles_84x115_mobile_v2.json";
//export const TILE_ATLAS_2X_PNG = "assets/game/tiles/84x115/tiles_84x115_mobile_v2.png";

/* NEWCODE: centralized game notification & error message constants */
export const ERROR_MSG = {
    SESSION_EXPIRED: 'Unable to start game. The session may have expired.',
    GAME_ERROR_TITLE: 'Game Error',
    PREVIOUS_MOVE_SYNCING: 'Previous move is still syncing.',
    PASS_TILES_FAILED: 'Unable to pass tiles. Tiles returned to your hand.',
    CHARLESTON_VOTE_FAILED: 'Unable to submit Charleston vote.',
    DISCARD_TILE_FAILED: 'Unable to discard tile.',
    PICK_TILE_FAILED: 'Unable to pick tile.',
    CALL_SUBMIT_FAILED: 'Unable to submit call.',
    REVERSE_CALL_FAILED: 'Unable to reverse call.',
    EXPOSE_TILES_FAILED: 'Unable to expose tiles.',
    SWAP_JOKER_FAILED: 'Unable to swap Joker.',
    SORT_TILES_FAILED: 'Unable to sort tiles.',
    NOT_MAHJONG: 'Hand is not eligible for Mah Jongg.',
    DEAD_HAND_FAILED: 'Unable to process Dead Hand call.',
    ACTION_FAILED_RESTORING: 'Action failed. Restoring game state.',
    DISCARD_RETRY_FAILED: 'Failed to discard tile. Please try again.',
    DEAD_HAND_GAMEPLAY_ONLY: 'Call Dead Hand is only available during gameplay.',
    HINTS_PRACTICE_TEACHER_ONLY: 'Hints are only available in Practice and Teacher mode.',
    wsBlockedAction: (actionLabel: string): string =>
        `Connection lost. Cannot ${actionLabel} while reconnecting.`,
} as const;

export const WARNING_MSG = {
    CONNECTION_TITLE: 'Connection',
    CONNECTION_LOST: 'Connection lost. Reconnecting to game server...',
    REMOVED_TITLE: 'Removed from Game',
    INACTIVITY_REMOVED: 'You were removed from the game due to 2 minutes of inactivity.',
} as const;

export const INFO_MSG = {
    EXITED_TITLE: 'Exited Game',
    EXITED_OTHER_DEVICE: 'You exited the game on another device.',
} as const;

export const SUCCESS_MSG = {
    CONNECTION_TITLE: 'Connection',
    CONNECTION_RESTORED: 'Connection restored. Syncing table...',
} as const;
/* NEWCODE */



