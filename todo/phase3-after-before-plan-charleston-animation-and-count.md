# Phase 3: Multi-Human Charleston Resolution Animation & Pass Tile Count

## Goal
1. **Fix multi-human Charleston round-resolution animation (Point 6) & defer bot staging until a human submits:**
   - Do **not** auto-stage bot tiles at the start of a Charleston round (`stageChanged || roundChanged`).
   - **1 human + 3 bots:** Bot tiles stay in their racks until the human submits `PASS` (single-human flow animates bots to waiting area and into target racks).
   - **2+ humans:** Bot tiles stay in their racks until at least one real human submits `PASS` (`anyHumanSubmitted`), at which point bot seats + submitted human opponent seats animate into the pass waiting area. When the last human submits, all waiting tiles animate into their target seat racks.
   - Stop `clearBotPassVisualTiles()` from synchronously destroying `animateBotPassVisualsForSubmit()` tweens on frame 0.
   - Defer `reconcileRackTiles(false)` until `animatePassWaitingTilesIntoSeatRack()` finishes when `deferredIds.length > 0`.
2. **Respect actual pass tile count instead of hardcoding `3` (Point 5):**
   - Parameterize `animateBotTransferToWaitingArea(..., tileCount)` using `submitted_table_seat_counts[from]` (when backend provides `submitted_seat_counts`) or `charlestonState.count` (for Courtesy / Blind pass) instead of hardcoded `3`.

> **Optional Backend Enhancement (`api.mahjfit.com`):**
> Add `submitted_seat_counts?: Record<number, number>` (seatId → passed tile count) on `play.pass` so Courtesy/Blind passes with `0`, `1`, `2`, or `3` tiles show the exact per-seat tile count on opponent boards. Until then, `charlestonState.count` is used as fallback.

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Expose `submitted_table_seat_counts` in `charlestonState` (Lines 655–673)

#### Before
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            // OLDCODE
            // count: this.play_pass_count() // Usually used to check blind pass logic
            // NEWCODE
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            // NEWCODE
            submitted_table_seats: submittedTableSeats,
        };
```

#### After
```ts
        /* NEWCODE: map per-seat submitted tile counts (when provided by backend) to TableSeat */
        const rawSeatCounts = (this.play()?.pass as any)?.submitted_seat_counts as Record<string, number> | undefined;
        const submittedTableSeatCounts: Partial<Record<'bottom' | 'right' | 'top' | 'left', number>> = {};
        if (rawSeatCounts && typeof rawSeatCounts === 'object') {
            for (const [seatIdStr, count] of Object.entries(rawSeatCounts)) {
                const pos = posBySeatId(Number(seatIdStr));
                if (pos) submittedTableSeatCounts[pos] = Number(count);
            }
        }

        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            submitted_table_seats: submittedTableSeats,
            submitted_table_seat_counts: submittedTableSeatCounts,
        };
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### Change 1 — Stage bots only after a human submits & keep `animateBotPassVisualsForSubmit()` alive until finished (`setCharlestonState`, Lines 6824–6886)

#### Before
```ts
    if (stageChanged || roundChanged) {
      // NEWCODE: at least one round/stage transition occurred; enable bot staging for subsequent rounds on all clients
      this.hasCompletedFirstCharlestonVisualPass = true;
      this.stagedHumanOpponentSeats.clear();

      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      if (this.botPassVisualTiles.length > 0) {
        this.animateBotPassVisualsForSubmit(() => { });
      }


      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();

      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
      for (const close of this.passCloseButtons.values()) {
        close.disableInteractive();
        close.destroy();
      }
      this.passCloseButtons.clear();

      this.publishTileCloseButtonsOverlay();
      this.reconcileRackTiles(false);

    }
...
    if (stageChanged || roundChanged) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    /* NEWCODE: clear stale bot tiles if a human took over that seat mid-round without submitting yet */
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
```

#### After
```ts
    if (stageChanged || roundChanged) {
      // NEWCODE: at least one round/stage transition occurred; enable bot staging for subsequent rounds on all clients
      this.hasCompletedFirstCharlestonVisualPass = true;
      this.stagedHumanOpponentSeats.clear();

      // NEWCODE: ensure any opponent human who just submitted to resolve the round is staged before animating
      if (this.callbacks.isMultiHumanGame?.() && this.passDirection) {
        for (const transfer of this.charlestonTransfersForCurrentDirection()) {
          if (transfer.from === "bottom") continue;
          const alreadyStaged = this.botPassVisualTiles.some((t) => t.from === transfer.from);
          if (!alreadyStaged) {
            this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { }, this.resolveOpponentPassCount(transfer.from));
          }
        }
      }

      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      if (this.botPassVisualTiles.length > 0) {
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
        });
      } else {
        this.clearBotPassVisualTiles();
      }

      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();

      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
      for (const close of this.passCloseButtons.values()) {
        close.disableInteractive();
        close.destroy();
      }
      this.passCloseButtons.clear();

      this.publishTileCloseButtonsOverlay();
      if (deferredIds.length === 0) {
        this.reconcileRackTiles(false);
      }
    }
...
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);
    // NEWCODE: only stage bot & submitted human opponent tiles once at least 1 real human has submitted in this round
    const submittedSeats = Array.isArray(state?.submitted_table_seats) ? (state.submitted_table_seats as TableSeat[]) : [];
    const anyHumanSubmitted = submittedSeats.some((s) => s === "bottom" || !this.callbacks.isBotSeat?.(s));
    if (anyHumanSubmitted) {
      this.tryAutoStageBotPassTilesForCurrentDirection();
      this.stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats);
    }
```

---

### Change 2 — Pass actual opponent tile count into `animateBotTransferToWaitingArea()` (Lines 6915–6928 & 8535–8545)

#### Before
```ts
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { });
```
```ts
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
  ): void {
    const count = 3;
```

#### After
```ts
  // NEWCODE: resolves passed tile count per seat (backend submitted_table_seat_counts -> Courtesy count -> default 3)
  private resolveOpponentPassCount(seat: TableSeat): number {
    const seatCounts = (this.charlestonState as any)?.submitted_table_seat_counts as Partial<Record<TableSeat, number>> | undefined;
    if (seatCounts && typeof seatCounts[seat] === "number") {
      return Math.max(0, Math.min(3, seatCounts[seat]!));
    }
    const isCourtesy = this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
    if (isCourtesy && typeof this.charlestonState?.count === "number") {
      return Math.max(0, Math.min(3, Number(this.charlestonState.count)));
    }
    return 3;
  }
```
```ts
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { }, this.resolveOpponentPassCount(transfer.from));
```
```ts
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
    tileCount?: number,
  ): void {
    const count = tileCount !== undefined ? Math.max(0, Math.min(3, tileCount)) : 3;
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. **Start of round (1 human or 2+ humans):** No bot tiles are pre-staged in the waiting area before a human clicks `PASS`.
3. **1 human + 3 bots:** When the human clicks `PASS`, all 3 bot seats animate to the waiting area and into the target seat racks.
4. **2+ humans:** When the first human clicks `PASS`, bot seats + that human's seat animate to the waiting area; when the last human clicks `PASS`, all waiting tiles animate into the target seat racks.
5. **2-tile Courtesy/Across pass:** Passing 2 tiles shows 2 animated tiles instead of 3 (with `submitted_seat_counts` from backend or `count = 2` for Courtesy).
