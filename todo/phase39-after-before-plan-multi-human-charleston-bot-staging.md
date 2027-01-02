# Phase 39 — Before / After Plan: Multi-Human Charleston Bot Staging & Direction Sync

## Goal
Prevent stale `Across` bot back-tiles from appearing in `Bottom` and `Left` waiting areas when `First Left` starts in a **2-Human + 2-Bot** game:
1. Sync `this.passFlowManager.setPassDirection(this.passDirection)` immediately inside `setCharlestonState()` so `currentPassDestination` never lags behind `this.passDirection`.
2. In multi-human games (`isMultiHumanGame() === true`), never auto-stage bots before a real human submits (`anyHumanSubmitted` already handles bot staging).

---

## File: `src/app/module/business/game/phaser/scenes/scene.ts`

### `setCharlestonState()` (`L7330-7410`) — Sync Direction Immediately & Gate Bot Staging for Multi-Human

#### Before
```ts
      if (this.callbacks.isMultiHumanGame?.() && this.botPassVisualTiles.length > 0) {
        didAnimateBotResolve = true;
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
          this.tryAutoStageBotPassTilesForCurrentDirection();
        });
      } else {
        this.clearBotPassVisualTiles();
      }
      ...
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      ...
    } else if (state?.direction && !this.passDirection) {
      this.passDirection = state.direction as PassDirection;
    }
    ...
    if ((hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
```

#### After
```ts
      if (this.callbacks.isMultiHumanGame?.() && this.botPassVisualTiles.length > 0) {
        didAnimateBotResolve = true;
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
          /* OLDCODE (2027-01-02): in multi-human games, bots stage only after a human submits (L7414)
          this.tryAutoStageBotPassTilesForCurrentDirection();
          OLDCODE (2027-01-02) */
        });
      } else {
        this.clearBotPassVisualTiles();
      }
      ...
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      /* NEWCODE (2027-01-02): keep passFlowManager.currentPassDestination in sync with passDirection immediately */
      if (this.passDirection) {
        this.passFlowManager.setPassDirection(this.passDirection);
      }
      /* NEWCODE (2027-01-02) */
      this.lastSubmittedPassDestination = undefined;
      ...
    } else if (state?.direction && !this.passDirection) {
      this.passDirection = state.direction as PassDirection;
      /* NEWCODE (2027-01-02) */
      this.passFlowManager.setPassDirection(this.passDirection);
      /* NEWCODE (2027-01-02) */
    }
    ...
    /* auto-stage bots on Round 1+ transitions in 1-human games (multi-human stages on anyHumanSubmitted below) */
    if (!this.callbacks.isMultiHumanGame?.() && (hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
```

---

## Verification Plan
1. `ngc -p tsconfig.app.json --noEmit` exits with code `0` (already verified).
2. Test **2 Humans + 2 Bots** (`First Right` → `Across` → `First Left`): verify no stale back-tiles appear in `Left` or `Bottom` before `TEST3AK56` or `TEST2AK56` selects/submits tiles.
3. Test **1 Human + 3 Bots**: verify `First Right` → `Across+` continues pre-staging bots cleanly.
