# Phase 40 — Before / After Plan: Protect Multi-Human Charleston Resolve Animation

## Goal
Ensure **2-Human + 2-Bot** (Multi-Human) and **1-Human + 3-Bot** Charleston rounds work cleanly together without `setCharlestonState()` clearing `isBotPassVisualAnimating = false` mid-flight or colliding with `anyHumanSubmitted` staging:
1. Only reset `this.isBotPassVisualAnimating = false` in `setCharlestonState()` when `!didAnimateBotResolve`.
2. In the `anyHumanSubmitted` multi-human block (`L7419`), skip `stageBotPassTilesToWaitingAreaForCurrentDirection()` while `this.isBotPassVisualAnimating` is `true` (so `animateBotPassVisualsForSubmit`'s `onFinished` callback finishes `clearBotPassVisualTiles()` first and then stages the new round's bot tiles cleanly).

---

## File: `src/app/module/business/game/phaser/scenes/scene.ts`

### `setCharlestonState()` (`L7369` & `L7419`) — Preserve `isBotPassVisualAnimating` During `didAnimateBotResolve`

#### Before (`L7369`)
```ts
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
      /* NEWCODE (2027-01-02) */

      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
```

#### After (`L7369`)
```ts
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
      /* NEWCODE (2027-01-02) */

      /* OLDCODE (2027-01-02): reset isBotPassVisualAnimating synchronously even while animateBotPassVisualsForSubmit was running
      this.isBotPassVisualAnimating = false;
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02) */
      if (!didAnimateBotResolve) {
        this.isBotPassVisualAnimating = false;
      }
      /* NEWCODE (2027-01-02) */
      this.isPassAnimating = false;
```

#### Before (`L7419`)
```ts
    const anyHumanSubmitted = submittedSeats.some((s) => s === "bottom" || !this.callbacks.isBotSeat?.(s));
    if (this.callbacks.isMultiHumanGame?.() && anyHumanSubmitted) {
      this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      this.stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats);
    }
```

#### After (`L7419`)
```ts
    const anyHumanSubmitted = submittedSeats.some((s) => s === "bottom" || !this.callbacks.isBotSeat?.(s));
    if (this.callbacks.isMultiHumanGame?.() && anyHumanSubmitted) {
      /* OLDCODE (2027-01-02)
      this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02): wait for any active round-resolve bot flight to finish before staging */
      if (!this.isBotPassVisualAnimating) {
        this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      }
      /* NEWCODE (2027-01-02) */
      this.stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats);
    }
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm exit code `0`.
2. Test **2 Humans + 2 Bots** (`First Right` → `Across` → `First Left` → `Second Left` → `Second Across` → `Final Right` → `Courtesy`):
   - After `First Right` completes, bots' `Across` tiles fly cleanly from their racks to `Bottom` and `Left`.
   - After `Across` completes, `Across` bot tiles fly cleanly to the racks first, and then `First Left` bot tiles fly cleanly from their racks to `Right` and `Bottom`.
3. Test **1 Human + 3 Bots**: verify all rounds remain smooth and intact.
