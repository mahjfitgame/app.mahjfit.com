# Phase 34 — Before / After Plan: Single-Owner Charleston Bot Staging

## Goal
Eliminate the race between `setCharlestonState()` and `setPassDirection()` that causes bot back-tiles to reappear in the pass waiting area for a few seconds and then disappear on **1st Across** and all later Charleston rounds:
1. **Single owner (`setCharlestonState()`):** Remove `clearBotPassVisualTiles()`, `botAutoStagedDestination = undefined`, and `delayedCall(120, ...)` from `setPassDirection()`.
2. **Idempotent round key (`lastBotStagedRoundKey`):** Ensure `tryAutoStageBotPassTilesForCurrentDirection()` stages bots' tiles **once per Charleston round** (`"${stage}:${round}:${direction}"`) and ignores duplicate WebSocket/direction events across desktop, mobile, slow networks, and multi-browser sync.
3. **Start bot pass tiles from the bot's rack:** Use `this.seatRackTargets(from, count)` instead of `this.passAreaTargets(from, count)` in `animateBotTransferToWaitingArea()`.

---

## File: `src/app/module/business/game/phaser/scenes/scene.ts`

### 1. Class field (`L295`) — track `lastBotStagedRoundKey`

#### Before
```ts
  private botAutoStagedDestination?: TableSeat;
```

#### After
```ts
  private botAutoStagedDestination?: TableSeat;
  /* NEWCODE: idempotent round key so bot auto-staging runs once per Charleston round */
  private lastBotStagedRoundKey?: string;
  /* NEWCODE */
```
*(Also reset `this.lastBotStagedRoundKey = undefined;` wherever `this.botAutoStagedDestination = undefined;` is reset in `setTablePhase`, `handlePassFailed`, and `setCharlestonState` — **not** in `setPassDirection`.)*

---

### 2. `setPassDirection()` (`L1598-1627`) — stop clearing/re-staging bot visuals here

#### Before
```ts
  private setPassDirection(direction: PassDirection): void {
    const isSameDirection = this.passDirection === direction;
    const isSameStage = this.lastHandledPassStage === this.charlestonState?.stage && this.lastHandledPassRound === (this.charlestonState as any)?.round;
    if (isSameDirection && isSameStage) return;

    this.lastHandledPassStage = this.charlestonState?.stage;
    this.lastHandledPassRound = (this.charlestonState as any)?.round;

    // Explicitly reset auto-stage states when moving to a new pass direction
    this.botAutoStagedDestination = undefined;
    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = false;
    this.isPassAnimating = false;
    this.stateManager.optimisticPassTileIds.length = 0;

    this.passFlowManager.setPassDirection(direction);

    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();

    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
  }
```

#### After
```ts
  private setPassDirection(direction: PassDirection): void {
    const isSameDirection = this.passDirection === direction;
    const isSameStage = this.lastHandledPassStage === this.charlestonState?.stage && this.lastHandledPassRound === (this.charlestonState as any)?.round;
    if (isSameDirection && isSameStage) return;

    this.lastHandledPassStage = this.charlestonState?.stage;
    this.lastHandledPassRound = (this.charlestonState as any)?.round;

    /* OLDCODE: setCharlestonState() is the single owner of bot pass visual staging; clearing/staging here caused a race
    // Explicitly reset auto-stage states when moving to a new pass direction
    this.botAutoStagedDestination = undefined;
    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = false;
    this.isPassAnimating = false;
    this.stateManager.optimisticPassTileIds.length = 0;
    OLDCODE */

    this.passFlowManager.setPassDirection(direction);

    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();

    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    /* OLDCODE: staging is triggered once by setCharlestonState() when the round advances
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
    OLDCODE */
  }
```

---

### 3. `tryAutoStageBotPassTilesForCurrentDirection()` (`L8873-8886`) — stage once per round key

#### Before
```ts
  private tryAutoStageBotPassTilesForCurrentDirection(): void {
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;
    if (!this.hasCompletedFirstCharlestonVisualPass) return;
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;
    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;
    if (this.passWaitingTileIds.length > 0) return;
    if (
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination
    ) {
      return;
    }
    this.stageBotPassTilesToWaitingAreaForCurrentDirection();
  }
```

#### After
```ts
  private tryAutoStageBotPassTilesForCurrentDirection(): void {
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;
    if (!this.hasCompletedFirstCharlestonVisualPass) return;
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;
    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;
    if (this.passWaitingTileIds.length > 0) return;

    /* NEWCODE: prevent duplicate staging within the same Charleston stage/round/direction */
    const roundKey = `${this.charlestonState?.stage ?? ""}:${(this.charlestonState as any)?.round ?? ""}:${this.passDirection ?? ""}`;
    if (this.lastBotStagedRoundKey === roundKey) return;
    if (
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination
    ) {
      return;
    }
    this.lastBotStagedRoundKey = roundKey;
    /* NEWCODE */
    this.stageBotPassTilesToWaitingAreaForCurrentDirection();
  }
```

---

### 4. `animateBotTransferToWaitingArea()` (`L8950`) — start bot tiles from bot's rack, not its pass waiting area

#### Before
```ts
    const sourceTargets = this.passAreaTargets(from, count);
    const targetPoints = this.passAreaTargets(to, count);
```

#### After
```ts
    /* OLDCODE
    const sourceTargets = this.passAreaTargets(from, count);
    OLDCODE */
    /* NEWCODE: bot tiles originate from their own seat rack, then fly into the target pass waiting area */
    const sourceTargets = this.seatRackTargets(from, count);
    /* NEWCODE */
    const targetPoints = this.passAreaTargets(to, count);
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero compilation errors.
2. Test **1st Right → 1st Across → 1st Left → 2nd Left → 2nd Across → Final Right → Courtesy** on both desktop and mobile:
   - **1st Right:** Bots' tiles fly to waiting area, then to racks.
   - **1st Across and all later rounds:** Bots' tiles stage **once** from their racks into the waiting areas when the round begins; when you click Pass, your tiles and bots' staged tiles fly cleanly to the racks, and only after the next round starts do bots' next-round tiles fly from their racks to the waiting areas (no reappearing/disappearing back-tiles).
