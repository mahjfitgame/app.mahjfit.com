# Phase 3: Complete Charleston Flow (1-Human & Multi-Human) + Pass Tile Count

## Goal
Ensure all 4 Charleston rules work together without breaking existing single-human or multi-human play:
1. **Start of every round (1 human or 2+ humans):** No bot tiles are pre-staged in the waiting area before a human clicks `PASS`.
2. **1 human + 3 bots:** When the human clicks `PASS`, all 3 bot seats animate to the waiting area and into the target seat racks.
3. **2+ humans:** When the first human clicks `PASS`, bot seats + that human's seat animate to the waiting area; when the last human clicks `PASS`, all waiting tiles animate into the target seat racks.
4. **2-tile Courtesy/Across pass:** Passing 2 tiles shows 2 animated tiles instead of 3 (using `submitted_seat_counts` from backend or `count = 2` for Courtesy).
5. **Never block `PASS` on Joined User (`U2`):** `canSubmitPassWaitingTiles()` delegates to `this.passFlowManager.canSubmitPassWaitingTiles()` (instead of blocking on `play.pass.submitted_table_seats` which can lag behind takeover).

---

## File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

### Change 1 — Remove pre-staging in `resize()` (Line 1555–1557)

#### Before
```ts
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
```

#### After
```ts
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    /* OLDCODE: do not auto-stage bot tiles on resize before a human clicks PASS
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
    OLDCODE */
```

---

### Change 2 — Stage bots + human opponents only when a human has submitted (`setCharlestonState`, Lines 6807–6925)

#### Before
```ts
    if ((hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
```

#### After
```ts
    /* OLDCODE: do not auto-stage bots at start of a new round before a human clicks PASS
    if ((hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    OLDCODE */
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);

    /* NEWCODE: in multi-human games, once at least 1 real human has submitted in this round,
       stage bot seats + any submitted human opponent seats into the waiting area */
    const submittedSeats = Array.isArray(state?.submitted_table_seats)
      ? (state.submitted_table_seats as TableSeat[])
      : [];
    const anyHumanSubmitted = submittedSeats.some((s) => s === "bottom" || !this.callbacks.isBotSeat?.(s));
    if (this.callbacks.isMultiHumanGame?.() && anyHumanSubmitted) {
      this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      this.stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats);
    }
```

---

### Change 3 — Allow `U2` to click `PASS` & trigger bot staging immediately when first human submits in multi-human (`canSubmitPassWaitingTiles` & `submitPassWaitingTiles`, Lines 8375–8459)

#### Before
```ts
  private canSubmitPassWaitingTiles(): boolean {
    /* NEWCODE: prevent duplicate pass if local seat already submitted (e.g. after reload while waiting) */
    const submittedSeats = (this.charlestonState as any)?.submitted_table_seats as readonly TableSeat[] | undefined;
    if (Array.isArray(submittedSeats) && submittedSeats.includes("bottom")) {
      return false;
    }
    return this.passFlowManager.canSubmitPassWaitingTiles();
  }
```
*(And inside `submitPassWaitingTiles`:)*
```ts
      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    };

    if (this.callbacks.isMultiHumanGame?.()) {
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.updatePassButtonState();

      this.callbacks.onPassCompleted({ tileIds: ids, direction: this.passDirection });
      return;
    }
```

#### After
```ts
  private canSubmitPassWaitingTiles(): boolean {
    /* OLDCODE: do not block PASS via play.pass.submitted_table_seats
    const submittedSeats = (this.charlestonState as any)?.submitted_table_seats as readonly TableSeat[] | undefined;
    if (Array.isArray(submittedSeats) && submittedSeats.includes("bottom")) {
      return false;
    }
    OLDCODE */
    return this.passFlowManager.canSubmitPassWaitingTiles();
  }
```
*(And inside `submitPassWaitingTiles`:)*
```ts
      /* OLDCODE: do not pre-stage bot tiles for the next round after 1-human submit
      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
      OLDCODE */
    };

    if (this.callbacks.isMultiHumanGame?.()) {
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.updatePassButtonState();

      /* NEWCODE: stage bot seats into waiting area immediately when local human is first to pass */
      if (this.botPassVisualTiles.length === 0) {
        this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      }
      this.callbacks.onPassCompleted({ tileIds: ids, direction: this.passDirection });
      return;
    }
```

---

### Change 4 — Prevent `stageBotPassTilesToWaitingAreaForCurrentDirection()` from clearing already-staged human opponent tiles & pass tile count (Lines 8514–8535)

#### Before
```ts
  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) => transfer.from !== "bottom" && (this.callbacks.isBotSeat ? this.callbacks.isBotSeat(transfer.from) : true));

    if (transfers.length === 0) return;

    this.clearBotPassVisualTiles();
...
    transfers.forEach((transfer) => {
      this.animateBotTransferToWaitingArea(
        transfer.from,
        transfer.to,
        finishOneTransfer,
      );
    });
```

#### After
```ts
  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) =>
        transfer.from !== "bottom" &&
        (this.callbacks.isBotSeat ? this.callbacks.isBotSeat(transfer.from) : true) &&
        !this.botPassVisualTiles.some((t) => t.from === transfer.from),
      );

    if (transfers.length === 0) return;

    this.isBotPassVisualAnimating = true;
    this.botAutoStagedDestination = this.currentPassDestination;
...
    transfers.forEach((transfer) => {
      this.animateBotTransferToWaitingArea(
        transfer.from,
        transfer.to,
        finishOneTransfer,
        this.resolveOpponentPassCount(transfer.from),
      );
    });
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. **Start of every round (1 human or 2+ humans):** No bot tiles are pre-staged before a human clicks `PASS`.
3. **1 human + 3 bots:** Clicking `PASS` animates all 3 bot seats to the waiting area and into their target racks.
4. **2+ humans:** First human clicking `PASS` animates bot seats + that human's seat to the waiting area; last human clicking `PASS` animates all waiting tiles into their target racks.
5. **2-tile Courtesy/Across pass:** Shows 2 animated tiles instead of 3.
