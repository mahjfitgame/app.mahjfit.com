# Phase 1: Multi-Human Hand Suggestions, Claim-Pending Turn Highlight & Mahjong HUD Visibility

## Goal
1. **Disable cached hand suggestions in multi-human games (`connected_human_count() > 1`)** so Owner no longer sees stale cached suggestions after a 2nd real player joins.
2. **Suppress `canPickTile` and `isPersonalTurn` while `play_claim()` is open** so the discarder does not see `"bottom"` highlighted or `"Pick a tile"` while opponents are deciding Call/Skip.
3. **Keep HUD (hamburger, wall count, points, player labels) visible when Mahjong opens** by removing them from `:host(.table-popup-screen)` `display: none !important`.

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Clear `_cachedHandSuggestions` when `connected_human_count() > 1` (`setPersonal`, Lines 168–176)

#### Before
```ts
        const incomingSuggestions =
            value?.hand_suggestions ??
            (value as any)?.data?.hand_suggestions ??
            (value as any)?.personal?.hand_suggestions ??
            null;
        if (incomingSuggestions?.suggestions?.length) {
            this._cachedHandSuggestions.set(incomingSuggestions);
        }
```

#### After
```ts
        const incomingSuggestions =
            value?.hand_suggestions ??
            (value as any)?.data?.hand_suggestions ??
            (value as any)?.personal?.hand_suggestions ??
            null;
        /* OLDCODE
        if (incomingSuggestions?.suggestions?.length) {
            this._cachedHandSuggestions.set(incomingSuggestions);
        }
        OLDCODE */
        /* NEWCODE: clear cached suggestions whenever >1 human is connected */
        if (this.connected_human_count() > 1) {
            this._cachedHandSuggestions.set(null);
        } else if (incomingSuggestions?.suggestions?.length) {
            this._cachedHandSuggestions.set(incomingSuggestions);
        }
        /* NEWCODE */
```

---

### Change 2 — Block `canPickTile` while a claim window (`play_claim()`) is open (Lines 494–503)

#### Before
```ts
    public readonly canPickTile = computed(() => {
        /* NEWCODE: a dead rack cannot pick from the wall */
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsPick = stage === GameTurnStageEnum.NEED_PICK;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsPick && isPlayingPhase;
    });
```

#### After
```ts
    public readonly canPickTile = computed(() => {
        /* NEWCODE: a dead rack or open claim window cannot pick from the wall */
        if (this.personal_seat_rack_first_is_dead()) return false;
        if (this.play_claim() != null) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsPick = stage === GameTurnStageEnum.NEED_PICK;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsPick && isPlayingPhase;
    });
```

---

### Change 3 — Return `null` from `personal_hand_suggestions` when `connected_human_count() > 1` (Lines 1265–1270)

#### Before
```ts
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        const p = this.personal();
        const live = p?.hand_suggestions ?? (p as any)?.data?.hand_suggestions ?? (p as any)?.personal?.hand_suggestions ?? null;
        if (live?.suggestions?.length) return live;
        return this._cachedHandSuggestions();
    });
```

#### After
```ts
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        /* NEWCODE: hints are disabled when more than 1 real human is playing */
        if (this.connected_human_count() > 1) return null;
        const p = this.personal();
        const live = p?.hand_suggestions ?? (p as any)?.data?.hand_suggestions ?? (p as any)?.personal?.hand_suggestions ?? null;
        if (live?.suggestions?.length) return live;
        return this._cachedHandSuggestions();
    });
```

---

## File 2: `src/app/module/business/game/phaser/component.ts`

### Change 1 — Clear active hint mode when `connected_human_count() > 1` & suppress `isPersonalTurn` while `play_claim()` is open (Lines 1254–1268)

#### Before
```ts
    effect(() => {

      const isReady = this.sceneReady();
      const activePosition = this.gameState.active_table_position();
      const currentSeatId = this.gameState.play_current_turn_seat_id();
      const personalSeatId = this.gameState.personal_seat_id();
      const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
      if (this.phaser && isReady) {

        this.phaser.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn: isPersonalTurn
        });
      }
    });
```

#### After
```ts
    /* NEWCODE: clear any open hint highlights as soon as a 2nd human joins */
    effect(() => {
      if (this.gameState.connected_human_count() > 1) {
        this.gameState.clearHintMode();
        if (this.phaser && this.sceneReady()) {
          this.phaser.events.emit("hint:clear");
        }
      }
    });

    effect(() => {

      const isReady = this.sceneReady();
      const activePosition = this.gameState.active_table_position();
      const currentSeatId = this.gameState.play_current_turn_seat_id();
      const personalSeatId = this.gameState.personal_seat_id();
      const hasOpenClaim = this.gameState.play_claim() != null;
      /* OLDCODE
      const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
      OLDCODE */
      /* NEWCODE: do not show local turn highlight / Pick a tile while a claim window is open */
      const isPersonalTurn = !hasOpenClaim && currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
      if (this.phaser && isReady) {

        this.phaser.events.emit("table:active-seat", {
          seat: hasOpenClaim ? null : activePosition,
          isPersonalTurn: isPersonalTurn
        });
      }
    });
```

---

### Change 2 — Same `hasOpenClaim` guard in `table:ready` (Lines 1861–1870)

#### Before
```ts
        const activePosition = this.gameState.active_table_position();

        const currentSeatId = this.gameState.play_current_turn_seat_id();
        const personalSeatId = this.gameState.personal_seat_id();
        const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;

        this.phaser?.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn,
        });
```

#### After
```ts
        const activePosition = this.gameState.active_table_position();

        const currentSeatId = this.gameState.play_current_turn_seat_id();
        const personalSeatId = this.gameState.personal_seat_id();
        const hasOpenClaim = this.gameState.play_claim() != null;
        /* OLDCODE
        const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
        OLDCODE */
        /* NEWCODE */
        const isPersonalTurn = !hasOpenClaim && currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;

        this.phaser?.events.emit("table:active-seat", {
          seat: hasOpenClaim ? null : activePosition,
          isPersonalTurn,
        });
```

---

## File 3: `src/app/module/business/game/phaser/style.scss`

### Change 1 — Keep hamburger, wall count, points, logo, and player names visible during `table-popup-screen` (Mahjong) (Lines 909–921)

#### Before
```scss
:host(.table-popup-center) .instruction-panel,
:host(.table-popup-screen) .instruction-panel,
:host(.table-popup-screen) .hud-wall-count,
:host(.table-popup-screen) .hud-wall-icon,
:host(.table-popup-screen) .hud-points,
:host(.table-popup-screen) .hud-points-icon,
:host(.table-popup-screen) .hud-player-label,
:host(.table-popup-screen) .hud-logo,
:host(.table-popup-screen) .hud-hamburger-btn,
:host(.table-popup-screen) .hud-mobile-action-btn,
:host(.table-popup-screen) .tile-close-btn {
  display: none !important;
}
```

#### After
```scss
/* OLDCODE
:host(.table-popup-center) .instruction-panel,
:host(.table-popup-screen) .instruction-panel,
:host(.table-popup-screen) .hud-wall-count,
:host(.table-popup-screen) .hud-wall-icon,
:host(.table-popup-screen) .hud-points,
:host(.table-popup-screen) .hud-points-icon,
:host(.table-popup-screen) .hud-player-label,
:host(.table-popup-screen) .hud-logo,
:host(.table-popup-screen) .hud-hamburger-btn,
:host(.table-popup-screen) .hud-mobile-action-btn,
:host(.table-popup-screen) .tile-close-btn {
  display: none !important;
}
OLDCODE */
/* NEWCODE: keep hamburger, wall count, points, logo, and exposure player names visible during Mahjong */
:host(.table-popup-center) .instruction-panel,
:host(.table-popup-screen) .instruction-panel,
:host(.table-popup-screen) .hud-mobile-action-btn,
:host(.table-popup-screen) .tile-close-btn {
  display: none !important;
}
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. **Hand suggestions:** Owner starts a game (hints work), then `U2` joins → hints immediately clear and clicking the hint icon no longer shows cached suggestions.
3. **Claim-pending turn highlight:** `U1` discards a tile that opens a claim window for `U2` → `U1`'s board immediately stops highlighting `bottom` and `"Pick a tile"` until claims resolve.
4. **Mahjong HUD:** When a player wins Mahjong, hamburger, wall count, points, and exposure player names remain visible.
