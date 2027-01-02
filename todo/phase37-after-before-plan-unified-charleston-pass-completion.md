# Phase 37 — Before / After Plan: Unified Charleston Pass Completion (All Rounds)

## Goal
Ensure **every** Charleston round (`First Right`, `Across+`, and `Courtesy`) waits for **all 4 seats** (both player tiles and bot tiles) to finish moving from the pass waiting areas to the target racks **before** advancing to the next round:
- On **First Right**, bots' tiles move from racks → `(Bottom, Top, Left)` waiting areas → pause → smoothly animate to the racks (never destroyed mid-pause by `setCharlestonState()`).
- Keep the dynamic emergency failsafe `Math.max(this.animationDuration * 3, 4000)` and `isPassAwaitingNextRound` lock so nothing can appear in the waiting areas until the next round starts.
- Simple, single code path easy for any developer to read and maintain.

---

## File: `src/app/module/business/game/phaser/scenes/scene.ts`

### `submitPassWaitingTiles()` (`L8888-8922`) — Unify First Right & Across+ Under One Completion Path

#### Before
```ts
    const safetyTimer = this.time.delayedCall(Math.max(this.animationDuration * 3, 4000), () => {
      submitPassOnce();
    });

    const hasPreStagedBots =
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination;

    if (hasPreStagedBots) {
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
      this.animatePassWaitingTilesIntoSeatRack(ids, () => {
        safetyTimer.remove(false);
        submitPassOnce();
      });

      this.animateBotPassVisualsForSubmit(() => {
        if (submissionGen !== this.passSubmissionGeneration) return;
      });
    }
```

#### After
```ts
    // Emergency failsafe only if a backgrounded browser tab interrupts tweens
    const safetyTimer = this.time.delayedCall(Math.max(this.animationDuration * 3, 4000), () => {
      submitPassOnce();
    });

    // Wait for BOTH player tiles and bot tiles to finish moving to their target racks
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

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm exit code `0`.
2. Test **First Right → 1st Across → 1st Left → Courtesy** on desktop and mobile:
   - **First Right:** Player tiles flip/fly to `Right` rack; bots' tiles fly to `(Bottom, Top, Left)` waiting areas, pause, and smoothly animate to the racks before `1st Across` starts.
   - **Across+ / Multi-Human / Failed Pass / Slow Network:** All continue working cleanly without regression.
