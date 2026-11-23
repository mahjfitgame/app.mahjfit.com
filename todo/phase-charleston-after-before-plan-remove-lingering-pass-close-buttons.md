# Simplified Before & After Plan: Fix Lingering Pass Close Button in Charleston & Courtesy Pass

## 1. Problem & Root Cause

### The Problem
When the player submits tiles to pass in Charleston (especially Courtesy Across and Last Right), the red "×" close button remains floating in the pass waiting area on the table.

### Why It Happened
1. In `submitPassWaitingTiles()` (`scene.ts`), when the player clicks "PASS", the close button was only hidden with `close?.setVisible(false)` instead of being destroyed. It was left in memory and mapped in `this.passCloseButtons`.
2. When moving between Charleston rounds or into Courtesy Pass (`setCharlestonState`), `this.passCloseButtons` was never cleared. Any button that wasn't destroyed remained in the scene and could become visible or stay visible at old coordinates.

---

## 2. The Minimal & Robust Solution (Single File: `scene.ts`)

Instead of modifying multiple files and spreading defensive code across 6 different places, we only need **two direct, simple changes in `scene.ts`**:

1. **Destroy on Pass Submission (`submitPassWaitingTiles`)**:
   Just like `removeFromPassWaiting` destroys the close button when a tile is cancelled, `submitPassWaitingTiles` should destroy the close button when the tile is passed:
   `close.destroy(); this.passCloseButtons.delete(id);`

2. **Clean Stale Buttons on Charleston Round/Stage Change (`setCharlestonState`)**:
   When entering a new Charleston round or stage (e.g. from Round 2 Right -> Vote -> Courtesy Across), destroy any leftover close buttons from the previous round:
   `for (const close of this.passCloseButtons.values()) { close.destroy(); } this.passCloseButtons.clear();`

---

## 3. Before & After Code Snippets (`src/app/module/business/game/phaser/scenes/scene.ts`)

### Snippet 1: `submitPassWaitingTiles` (around line 11567)

**BEFORE:**
```typescript
    const ids = [...this.passWaitingTileIds];

    ids.forEach((id) => {
      const runtime = this.tileMap.get(id);
      runtime?.image.disableInteractive();

      const close = this.passCloseButtons.get(id);
      close?.disableInteractive();
      close?.setVisible(false);
    });
```

**AFTER:**
```typescript
    const ids = [...this.passWaitingTileIds];

    ids.forEach((id) => {
      const runtime = this.tileMap.get(id);
      runtime?.image.disableInteractive();

      /* OLDCODE
      const close = this.passCloseButtons.get(id);
      close?.disableInteractive();
      close?.setVisible(false);
      OLDCODE */
      /* NEWCODE */
      const close = this.passCloseButtons.get(id);
      if (close) {
        close.disableInteractive();
        close.destroy();
        this.passCloseButtons.delete(id);
      }
      /* NEWCODE */
    });
```

---

### Snippet 2: `setCharlestonState` (around line 9612)

**BEFORE:**
```typescript
    if (stageChanged || roundChanged) {
      this.passDirection = undefined as any;
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
    }
```

**AFTER:**
```typescript
    if (stageChanged || roundChanged) {
      this.passDirection = undefined as any;
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
      /* NEWCODE */
      for (const close of this.passCloseButtons.values()) {
        close.disableInteractive();
        close.destroy();
      }
      this.passCloseButtons.clear();
      /* NEWCODE */
    }
```

---

## 4. Safety & Non-Breaking Verification

- **Does not affect rack layout or tile movement**: It only touches `Phaser.GameObjects.Container` instances stored in `passCloseButtons`.
- **Does not touch networking or server communication**: No API or GraphQL payloads are changed.
- **Does not affect tile cancel**: Cancelling a tile still uses `removeFromPassWaiting` which returns the tile to rack normally.
- **Simple & Maintainable**: Only 2 small, clear blocks in `scene.ts` that any developer can easily read and maintain.
