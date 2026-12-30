# Phase 27 — Before / After Plan: Cancel Pending Discard When Server Declares Dead Hand

## Goal
When `rack.is_dead === true` arrives from the server:
1. Cancel any pending discard action (`pendingDiscardTileId`, `lastOptimisticDiscardTileId`, `pending_ws_action`, watchdog timer, and `discard` error toast).
2. Guard `snapTileToDiscard()`, `onLocalPlayerDiscard()`, and the `NEED_DISCARD` effect so a dead rack never emits `game.subscribe.action.discard.tile`.
3. Keep the Dead Hand confirmation popup strictly informational (confirming/closing simply dismisses it).

---

## File 1: `src/app/module/business/game/state/state.ts`

### 1A. Clear pending discard watchdog when `personal_seat_rack_first_is_dead()` becomes true

#### Before
```ts
    private evaluatePendingWsActionConfirmation(): void {
        const pending = this.pending_ws_action();
        if (!pending) return;

        if (isPendingActionConfirmed(pending, this.buildConfirmSnapshot())) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
    }
```

#### After
```ts
    private evaluatePendingWsActionConfirmation(): void {
        const pending = this.pending_ws_action();
        if (!pending) return;

        if (this.personal_seat_rack_first_is_dead() && pending.type === 'discard') {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
            return;
        }

        if (isPendingActionConfirmed(pending, this.buildConfirmSnapshot())) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
    }

    public cancelPendingDiscardOnDeadHand(): void {
        const pending = this.pending_ws_action();
        if (pending?.type === 'discard') {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
        const err = this.play_action_error();
        if (err?.actionType === 'discard') {
            this.play_action_error.set(null);
        }
    }
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### `snapTileToDiscard()` — block discard when `deadSeats.bottom` is true

#### Before
```ts
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
    const flightDuration = duration ?? this.animationDuration;

    if (this.tablePhase !== GamePhaseEnum.PLAYING) {
      this.returnTileToSlot(runtime);
      return;
    }
```

#### After
```ts
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
    const flightDuration = duration ?? this.animationDuration;

    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.deadSeats.bottom) {
      this.returnTileToSlot(runtime);
      return;
    }
```

---

## File 3: `src/app/module/business/game/phaser/component.ts`

### 3A. `NEED_DISCARD` pending discard effect — skip if dead

#### Before
```ts
      if (turnStage === GameTurnStageEnum.NEED_DISCARD && this.pendingDiscardTileId !== null) {

        const tileIdToDiscard = this.pendingDiscardTileId;
        this.pendingDiscardTileId = null;
        this.lastOptimisticDiscardTileId = tileIdToDiscard;
```

#### After
```ts
      if (turnStage === GameTurnStageEnum.NEED_DISCARD && this.pendingDiscardTileId !== null) {
        if (this.gameState.all_seat_dead_states().bottom) {
          this.pendingDiscardTileId = null;
          this.lastOptimisticDiscardTileId = null;
          return;
        }

        const tileIdToDiscard = this.pendingDiscardTileId;
        this.pendingDiscardTileId = null;
        this.lastOptimisticDiscardTileId = tileIdToDiscard;
```

### 3B. `deadStates.bottom` effect — cancel pending discard & watchdog before showing popup

#### Before
```ts
        if (deadStates.bottom) {
          this.phaser.events.emit("rack:set-discard-mode", false);
          this.phaser.events.emit("wall:set-pick-mode", false);

          /* show mid-game dead-hand popup once with API dead_info message */
          if (!isFinished && !this.hasShownLocalDeadPopup) {
```

#### After
```ts
        if (deadStates.bottom) {
          this.pendingDiscardTileId = null;
          this.lastOptimisticDiscardTileId = null;
          this.gameState.cancelPendingDiscardOnDeadHand();
          this.phaser.events.emit("rack:set-discard-mode", false);
          this.phaser.events.emit("wall:set-pick-mode", false);

          /* show mid-game dead-hand popup once with API dead_info message */
          if (!isFinished && !this.hasShownLocalDeadPopup) {
```

### 3C. `onLocalPlayerDiscard` — guard against dead hand

#### Before
```ts
          onLocalPlayerDiscard: (tileId) => {
            this.lastOptimisticDiscardTileId = tileId;
            this.knownDiscardTileIds.add(tileId);
```

#### After
```ts
          onLocalPlayerDiscard: (tileId) => {
            if (this.gameState.all_seat_dead_states().bottom) {
              return;
            }
            this.lastOptimisticDiscardTileId = tileId;
            this.knownDiscardTileIds.add(tileId);
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero TypeScript / Angular template errors.
2. Trigger a server-side dead hand during `NEED_EXPOSURE` / `NEED_DISCARD`, click `OK` on the Dead Hand popup, and confirm no `game.subscribe.action.discard.tile` is emitted and no discard error toast appears.
