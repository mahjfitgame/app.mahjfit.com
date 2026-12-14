# Game Phase 3: Multi-Human Charleston Waiting Area & Synchronized Pass Animation — After / Before Plan

## Goal
1. Keep the local player's 3 staged tiles locked in the **pass waiting area** (with close `X` buttons hidden and `"Waiting for other players to pass..."` shown) when 2+ real humans are playing and other humans have not submitted yet.
2. Trigger the pass-transfer animation only when the server advances `round` / `stage` (meaning all humans submitted and the round resolved).
3. Keep 1-human vs. 3-bot games using the exact existing immediate animation path (zero regression).

## Why This Approach
- **Single-player safety:** Gated by `connectedHumanCount > 1` (computed from `play_seats()` where `u_id != null && user_disconnected == null`). When `<= 1`, `submitPassWaitingTiles()` behaves identically to today.
- **Reload resilience:** `isWaitingOtherHumansPass` also checks `play_pass_submitted_seat_ids().includes(personalSeatId)` so a player who reloads while waiting cannot re-submit and hit `"Already submitted claim."`.

---

## 1. `src/app/module/business/game/state/state.ts`

### Before
```ts
    // NEWCODE: seat IDs that have already submitted in the current Charleston round
    public readonly play_pass_submitted_seat_ids = computed<number[]>(() => {
        const ids = this.play()?.pass?.submitted_seat_ids;
        return Array.isArray(ids) ? ids.map(Number) : [];
    });
```

### After
```ts
    // NEWCODE: seat IDs that have already submitted in the current Charleston round
    public readonly play_pass_submitted_seat_ids = computed<number[]>(() => {
        const ids = this.play()?.pass?.submitted_seat_ids;
        return Array.isArray(ids) ? ids.map(Number) : [];
    });

    // NEWCODE: number of currently connected real human seats
    public readonly connected_human_count = computed<number>(() => {
        const seatsObj = this.play_seats();
        if (!seatsObj) return 1;
        return Object.values(seatsObj).filter((s: any) => s?.u_id != null && s?.user_disconnected == null).length;
    });

    // NEWCODE: true when 2+ humans are playing and this player already submitted for the current round
    public readonly is_waiting_other_humans_pass = computed<boolean>(() => {
        if (this.connected_human_count() <= 1) return false;
        const mySeatId = this.personal_seat_id();
        if (mySeatId == null) return false;
        return this.play_pass_submitted_seat_ids().includes(mySeatId);
    });
```

---

## 2. `src/app/module/business/game/phaser/scenes/type.ts`

### Before
```ts
  readonly getPlayerName?: (seat: TableSeat) => string;
```

### After
```ts
  readonly getPlayerName?: (seat: TableSeat) => string;
  // NEWCODE: returns true when 2+ real humans are connected (used to defer Charleston animation until round resolves)
  readonly isMultiHumanGame?: () => boolean;
```

---

## 3. `src/app/module/business/game/phaser/component.ts`

### 3A. Pass `isMultiHumanGame` callback to `PhaserScene`

#### Before
```ts
          /* NEWCODE */
          getUsername: () => this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "PLAYER",
          getPlayerName: (seat: TableSeat) => this.getPlayerName(seat),
          /* NEWCODE */
```

#### After
```ts
          /* NEWCODE */
          getUsername: () => this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "PLAYER",
          getPlayerName: (seat: TableSeat) => this.getPlayerName(seat),
          isMultiHumanGame: () => this.gameState.connected_human_count() > 1,
          /* NEWCODE */
```

### 3B. Show waiting hint in instruction panel when `is_waiting_other_humans_pass()` is true
Inside `renderInstructionPanelOverlay()` (or `charleston:state` effect), when `this.gameState.is_waiting_other_humans_pass()` is `true`, display `"Waiting for other players to pass..."` and disable the Pass action button.

---

## 4. `src/app/module/business/game/phaser/scenes/scene.ts`

### 4A. Defer transfer animation in `submitPassWaitingTiles()` when `isMultiHumanGame()` is true

#### Before
```ts
    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      safetyTimer.remove(false);
      submitPassOnce();
    });

    // Run bot pass visuals independently so decorative bot tweens never block the server call
    this.animateBotPassVisualsForSubmit(() => {
      if (submissionGen !== this.passSubmissionGeneration) return;
    });
```

#### After
```ts
    // NEWCODE: in multi-human games, keep tiles locked in the waiting area and submit immediately;
    // the transfer animation will run in setCharlestonState() once all humans pass and the round advances.
    if (this.callbacks.isMultiHumanGame?.()) {
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.callbacks.onPassCompleted({ tileIds: ids });
      return;
    }

    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      safetyTimer.remove(false);
      submitPassOnce();
    });

    // Run bot pass visuals independently so decorative bot tweens never block the server call
    this.animateBotPassVisualsForSubmit(() => {
      if (submissionGen !== this.passSubmissionGeneration) return;
    });
```

### 4B. Play transfer animation on round/stage advance in `setCharlestonState()`

#### Before
```ts
    if (stageChanged || roundChanged) {
      /* NEWCODE */
      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
```

#### After
```ts
    if (stageChanged || roundChanged) {
      // NEWCODE: if tiles were held in the waiting area for multi-human sync, animate them out now
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }

      /* NEWCODE */
      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
```
