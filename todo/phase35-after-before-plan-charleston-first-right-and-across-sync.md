# Phase 35 — Before / After Plan: Charleston First Right & Across+ Pass Synchronization

## Goal
Keep **First Right** and **Across+** (and all later Charleston rounds) smooth, predictable, and non-breakable across all devices, bot speeds, slow networks, and multi-browser sync:
1. **`First Right` (`hasPreStagedBots === false`):** Restore the clean pre-`task-5066` behavior where `submitPassOnce()` runs as soon as the player's tiles finish moving to the rack, while bots' `First Right` animation runs in parallel.
2. **`Across+` / `Courtesy` (`hasPreStagedBots === true`):** Wait for **both** the player's tiles and the bots' pre-staged tiles to finish moving to the racks before calling `submitPassOnce()`.
3. **No static timing dependency:** Use a dynamic emergency failsafe `Math.max(this.animationDuration * 3, 4000)` (only in case a backgrounded browser tab kills tweens) instead of guessing animation durations.
4. **Never re-show back-tiles before the next round starts:** Lock bot auto-staging with `isPassAwaitingNextRound = true` in `submitPassOnce()` and only unlock it when `setCharlestonState()` advances to the next Charleston round (or on `handlePassFailed` / `setTablePhase`).

---

## File: `src/app/module/business/game/phaser/scenes/scene.ts`

### 1. Class Field (`L297`) — Add `isPassAwaitingNextRound`

#### Before
```ts
  private lastSubmittedPassDestination?: TableSeat;
  private botAutoStagedDestination?: TableSeat;
  /* NEWCODE (2027-01-02): idempotent round key so bot auto-staging runs once per Charleston round */
  private lastBotStagedRoundKey?: string;
  /* NEWCODE (2027-01-02) */
```

#### After
```ts
  private lastSubmittedPassDestination?: TableSeat;
  private botAutoStagedDestination?: TableSeat;
  private lastBotStagedRoundKey?: string;
  /* NEWCODE: blocks bot auto-staging after pass completes until the next Charleston round starts */
  private isPassAwaitingNextRound: boolean = false;
  /* NEWCODE */
```

---

### 2. Reset `isPassAwaitingNextRound` on Phase End (`L1122`), Failed Pass (`L1372`), and Next Round (`L7252`)

#### Before (`setTablePhase`, `L1120-1124`)
```ts
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.lastBotStagedRoundKey = undefined;
      this.stateManager.optimisticPassTileIds.length = 0;
```

#### After (`setTablePhase`)
```ts
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
      this.stateManager.optimisticPassTileIds.length = 0;
```

#### Before (`handlePassFailed`, `L1370-1374`)
```ts
    this.lastSubmittedPassDestination = undefined;
    this.botAutoStagedDestination = undefined;
    this.lastBotStagedRoundKey = undefined;
    this.clearBotPassVisualTiles();
```

#### After (`handlePassFailed`)
```ts
    this.lastSubmittedPassDestination = undefined;
    this.botAutoStagedDestination = undefined;
    this.lastBotStagedRoundKey = undefined;
    this.isPassAwaitingNextRound = false;
    this.clearBotPassVisualTiles();
```

#### Before (`setCharlestonState`, `L7249-7254`)
```ts
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.lastBotStagedRoundKey = undefined;
```

#### After (`setCharlestonState`)
```ts
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
```

---

### 3. Lock Waiting Area in `submitPassOnce()` (`L8822`) & Guard in `tryAutoStageBotPassTilesForCurrentDirection()` (`L8899`)

#### Before (`submitPassOnce()`)
```ts
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.botAutoStagedDestination = undefined;
      this.applyPassWaitingResult(ids);
      this.hasCompletedFirstCharlestonVisualPass = true;
```

#### After (`submitPassOnce()`)
```ts
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.botAutoStagedDestination = undefined;
      this.isPassAwaitingNextRound = true;
      this.applyPassWaitingResult(ids);
      this.hasCompletedFirstCharlestonVisualPass = true;
```

#### Before (`tryAutoStageBotPassTilesForCurrentDirection()`)
```ts
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;
    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;
```

#### After (`tryAutoStageBotPassTilesForCurrentDirection()`)
```ts
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;
    if (this.isPassAwaitingNextRound) return;
    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;
```

---

### 4. `submitPassWaitingTiles()` (`L8862-8882`) — Branch Cleanly on `hasPreStagedBots`

#### Before
```ts
    const maxPassFlightMs = Math.max(this.animationDuration, 950);
    const safetyTimer = this.time.delayedCall(maxPassFlightMs + 400, () => {
      submitPassOnce();
    });

    let pendingPassAnimations = 2;
    const onOnePassAnimationDone = (): void => {
      if (submissionGen !== this.passSubmissionGeneration) return;
      pendingPassAnimations -= 1;
      if (pendingPassAnimations <= 0) {
        safetyTimer.remove(false);
        submitPassOnce();
      }
    };

    this.animatePassWaitingTilesIntoSeatRack(ids, onOnePassAnimationDone);
    this.animateBotPassVisualsForSubmit(onOnePassAnimationDone);
```

#### After
```ts
    // Emergency fallback only if a backgrounded browser tab interrupts tweens
    const safetyTimer = this.time.delayedCall(Math.max(this.animationDuration * 3, 4000), () => {
      submitPassOnce();
    });

    const hasPreStagedBots =
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination;

    if (hasPreStagedBots) {
      // Across+ rounds: wait for both player and pre-staged bot rack flights to finish
      let pendingPassAnimations = 2;
      const onOnePassAnimationDone = (): void => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        pendingPassAnimations -= 1;
        if (pendingPassAnimations <= 0) {
          safetyTimer.remove(false);
          submitPassOnce();
        }
      };

      this.animatePassWaitingTilesIntoSeatRack(ids, onOnePassAnimationDone);
      this.animateBotPassVisualsForSubmit(onOnePassAnimationDone);
    } else {
      // First Right: submit once player tiles finish; bot decorative flight runs in parallel
      this.animatePassWaitingTilesIntoSeatRack(ids, () => {
        safetyTimer.remove(false);
        submitPassOnce();
      });

      this.animateBotPassVisualsForSubmit(() => {
        if (submissionGen !== this.passSubmissionGeneration) return;
      });
    }
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm exit code `0`.
2. Test **First Right → 1st Across → 1st Left → 2nd Left → 2nd Across → Final Right → Courtesy** on desktop and mobile:
   - **First Right:** Waiting area starts empty; after clicking Pass, player + bot animations run cleanly and transition into `1st Across` without back-tiles reappearing in `(Bottom, Top, Left)` before `1st Across` starts.
   - **Across+ rounds:** Both player and bot staged tiles move to the racks first, waiting areas stay empty until the next round starts, and then bots' next-round tiles fly from their racks to the waiting areas.
   - **Multi-Human / Failed Pass / Slow Network:** Multi-human passes and `pass:failed` rollbacks continue working cleanly.
