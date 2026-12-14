# Phase Game: Multi-Human Charleston Takeover & Disconnect Alignment

## Goal
Align the frontend with Backend Option 2 (clearing bot pre-selected Charleston passes when a human takes over, and bot-submitting when a human disconnects mid-Charleston):
1. If `U2` joins mid-Charleston (Round 1+) and takes over a seat whose bot tiles were already staged on `U1`'s board, clear those stale bot visual tiles for `U2`'s seat.
2. If `U2` disconnects mid-Charleston and the backend bot submits for `U2`, animate `U2`'s seat into the waiting area on `U1`'s board without double-animating already-staged bots.
3. If `U1` reloads while waiting for `U2` (`submitted_table_seats` includes `"bottom"`), block re-submitting `PASS` so `U1` cannot hit `ALREADY_SUBMITTED_PASS`.

---

## File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

### Change 1 — Clear stale bot visual tiles when a human takes over mid-round & handle human disconnect bot-submit (`setCharlestonState`, Lines 12445–12472)

#### Before
```ts
    if (stageChanged || roundChanged) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
    /* NEWCODE */
  }

  // NEWCODE: animates a connected human opponent's 3 tiles into the waiting area once they submit
  private stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[]): void {
    if (!Array.isArray(submittedSeats) || submittedSeats.length === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;

    const transfers = this.charlestonTransfersForCurrentDirection();
    for (const transfer of transfers) {
      if (transfer.from === "bottom") continue;
      if (this.callbacks.isBotSeat?.(transfer.from)) continue;
      if (!submittedSeats.includes(transfer.from)) continue;
      if (this.stagedHumanOpponentSeats.has(transfer.from)) continue;

      this.stagedHumanOpponentSeats.add(transfer.from);
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { });
    }
  }
```

#### After
```ts
    if (stageChanged || roundChanged) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    /* NEWCODE: clear stale bot tiles if a human took over that seat mid-round without submitting yet */
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
    /* NEWCODE */
  }

  // NEWCODE: removes staged bot visuals for any opponent seat that is now human and has not submitted yet
  private clearStaleBotVisualsForUnsubmittedHumans(submittedSeats?: readonly TableSeat[]): void {
    if (this.botPassVisualTiles.length === 0) return;
    const submitted = new Set<TableSeat>(Array.isArray(submittedSeats) ? submittedSeats : []);

    const staleImages = new Set<Phaser.GameObjects.GameObject>();
    for (let i = this.botPassVisualTiles.length - 1; i >= 0; i -= 1) {
      const tile = this.botPassVisualTiles[i];
      const isHumanNow = this.callbacks.isBotSeat ? !this.callbacks.isBotSeat(tile.from) : false;
      if (!isHumanNow || submitted.has(tile.from)) continue;

      this.tweens.killTweensOf(tile.image);
      if (tile.image.scene) tile.image.destroy();
      staleImages.add(tile.image);
      this.botPassVisualTiles.splice(i, 1);
    }

    if (staleImages.size > 0) {
      this.passAnimationClones = this.passAnimationClones.filter((clone) => !staleImages.has(clone));
    }
  }

  // NEWCODE: animates any opponent seat (human or newly-disconnected bot) into the waiting area once submitted
  private stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[]): void {
    if (!Array.isArray(submittedSeats) || submittedSeats.length === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;

    const transfers = this.charlestonTransfersForCurrentDirection();
    for (const transfer of transfers) {
      if (transfer.from === "bottom") continue;
      if (!submittedSeats.includes(transfer.from)) continue;

      const alreadyStaged = this.botPassVisualTiles.some((t) => t.from === transfer.from);
      if (alreadyStaged || this.stagedHumanOpponentSeats.has(transfer.from)) continue;

      this.stagedHumanOpponentSeats.add(transfer.from);
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { });
    }
  }
```

---

### Change 2 — Block re-submitting `PASS` if local seat is already in `submitted_table_seats` (Lines 14684–14686)

#### Before
```ts
  private canSubmitPassWaitingTiles(): boolean {
    return this.passFlowManager.canSubmitPassWaitingTiles();
  }
```

#### After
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

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. **Round 0 takeover (`U1` hasn't passed, `U2` joins):** `U2` sees 13 tiles in rack, selects 3 tiles, clicks `PASS`, and both players advance to Round 1 cleanly.
3. **Round 1+ takeover (`U1` sees 2 bots staged, then `U2` joins):** `U1`'s board clears the stale bot tiles from `U2`'s seat until `U2` actually clicks `PASS`.
4. **Disconnect mid-Charleston:** If `U2` exits mid-round and backend bot submits for `U2`, `U1`'s board animates `U2`'s seat into the waiting area and resolves the round.
5. **Reload while waiting:** If `U1` submits and reloads before `U2` submits, `PASS` remains disabled for `U1`.
