# Phase 38 — Before / After Plan: Eliminate Discard Lag & Sequence Auto-Pick After Opponent Discard

## Goal
1. **Eliminate iOS/Android discard lag:** Cache tile frame data URLs inside `getFrameDataUrl()` (`tileDataUrlCache`) so main-thread `<canvas>.toDataURL()` runs at most once per tile face, and skip redundant `scrollToBottomDiscard` position updates when `maxScroll === 0` and `discardScrollY === 0`.
2. **Prevent Bottom Auto-Pick from overlapping Right-seat discard flight:** Instead of wiring fragile boolean flags across Angular, `component.ts` emits `"auto-pick:requested"` to Phaser, and `scene.ts` executes it immediately if no opponent discard is queued/flying, or right when `dockOpponentDiscard()` finishes landing (re-checking `canPickFromWall()`). Manual wall/Pick taps remain untouched.

---

## File 1: `src/app/module/business/game/phaser/component.ts`

### `auto_pick` effect (`L1465-1472`) — Emit `"auto-pick:requested"` so Phaser sequences it after any active opponent discard

#### Before
```ts
      const timer = setTimeout(() => {
        if (!this.phaser || !this.gameState.auto_pick_enabled() || !this.gameState.canPickTile()) {
          return;
        }
        this.lastAutoPickTurnKey = turnKey;
        this.phaser.events.emit("instruction-panel:primary-action");
      }, AUTO_PICK_DELAY_MS);
```

#### After
```ts
      const timer = setTimeout(() => {
        if (!this.phaser || !this.gameState.auto_pick_enabled() || !this.gameState.canPickTile()) {
          return;
        }
        this.lastAutoPickTurnKey = turnKey;
        /* OLDCODE: fired immediately even while Right seat's discard was still in flight
        this.phaser.events.emit("instruction-panel:primary-action");
        OLDCODE */
        /* NEWCODE: let Phaser run auto-pick immediately if idle, or right when opponent discard docks */
        this.phaser.events.emit("auto-pick:requested");
        /* NEWCODE */
      }, AUTO_PICK_DELAY_MS);
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### 2A. `getFrameDataUrl()` (`L3511-3528`) — Cache Data URLs in `tileDataUrlCache`

#### Before
```ts
  private getFrameDataUrl(atlasKey: string, frameKey: string): string | undefined {
    const texture = this.textures.get(atlasKey);
    if (!texture || texture.key === '__MISSING') return undefined;
    const frame = texture.get(frameKey);
    if (!frame) return undefined;

    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sourceImage = frame.source.image as HTMLImageElement | HTMLCanvasElement;
    if (!sourceImage) return undefined;

    ctx.drawImage(sourceImage, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.width, frame.height);
    return canvas.toDataURL();
  }
```

#### After
```ts
  private getFrameDataUrl(atlasKey: string, frameKey: string): string | undefined {
    /* NEWCODE: cache frame data URLs so iOS/Android never re-runs canvas.toDataURL() on every discard */
    const cacheKey = `${atlasKey}:${frameKey}`;
    const cached = this.tileDataUrlCache.get(cacheKey);
    if (cached) return cached;
    /* NEWCODE */

    const texture = this.textures.get(atlasKey);
    if (!texture || texture.key === '__MISSING') return undefined;
    const frame = texture.get(frameKey);
    if (!frame) return undefined;

    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sourceImage = frame.source.image as HTMLImageElement | HTMLCanvasElement;
    if (!sourceImage) return undefined;

    ctx.drawImage(sourceImage, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.width, frame.height);
    const dataUrl = canvas.toDataURL();
    this.tileDataUrlCache.set(cacheKey, dataUrl);
    return dataUrl;
  }
```

---

### 2B. `scrollToBottomDiscard()` — Skip Redundant Repositioning When Grid Does Not Overflow

#### Before
```ts
  private scrollToBottomDiscard(animate: boolean = true): void {
    const maxScroll = this.discardMaxScroll;
    this.discardTargetScrollY = maxScroll;
    this.discardVelocityY = 0;
    if (animate && Math.abs(this.discardScrollY - maxScroll) > 1) {
      ...
    } else {
      this.discardScrollY = maxScroll;
      this.updateDiscardTilePositions();
    }
  }
```

#### After
```ts
  private scrollToBottomDiscard(animate: boolean = true): void {
    const maxScroll = this.discardMaxScroll;
    this.discardTargetScrollY = maxScroll;
    this.discardVelocityY = 0;
    if (animate && Math.abs(this.discardScrollY - maxScroll) > 1) {
      ...
    } else {
      /* NEWCODE: skip redundant reposition pass when already at scroll 0 */
      if (Math.abs(this.discardScrollY - maxScroll) <= 0.5) return;
      /* NEWCODE */
      this.discardScrollY = maxScroll;
      this.updateDiscardTilePositions();
    }
  }
```

---

### 2C. Sequence `"auto-pick:requested"` After Any Active Opponent Discard (`L3243`, `L6880-6905`, `L6258`)

#### Before (`L3243`)
```ts
    this.game.events.on(
      "instruction-panel:primary-action",
      () => this.uiLayoutManager.handleHtmlPrimaryAction(),
    );
```

#### After (`L3243` + helper methods)
```ts
    this.game.events.on(
      "instruction-panel:primary-action",
      () => this.uiLayoutManager.handleHtmlPrimaryAction(),
    );
    /* NEWCODE: sequence Auto-Pick after any queued or in-flight opponent discard */
    this.game.events.on(
      "auto-pick:requested",
      () => this.handleAutoPickRequested(),
    );
    /* NEWCODE */
```
*(Add field `private pendingAutoPickAfterDiscard: boolean = false;` and helper methods:)*
```ts
  private hasPendingOpponentDiscardVisual(): boolean {
    return (
      this.pendingOpponentDiscardQueue.length > 0 ||
      Boolean(this.opponentDiscardWaitTimer) ||
      this.animatingDiscardTileIds.size > 0
    );
  }

  private handleAutoPickRequested(): void {
    if (this.hasPendingOpponentDiscardVisual()) {
      this.pendingAutoPickAfterDiscard = true;
      return;
    }
    this.pendingAutoPickAfterDiscard = false;
    if (this.canPickFromWall(true)) {
      this.uiLayoutManager.handleHtmlPrimaryAction();
    }
  }

  private flushPendingAutoPickIfReady(): void {
    if (!this.pendingAutoPickAfterDiscard) return;
    if (this.hasPendingOpponentDiscardVisual()) return;
    this.pendingAutoPickAfterDiscard = false;
    if (this.gameService.state.auto_pick_enabled() && this.canPickFromWall(true)) {
      this.uiLayoutManager.handleHtmlPrimaryAction();
    }
  }
```
*(Call `this.flushPendingAutoPickIfReady();` at the end of `dockOpponentDiscard()`, `dockDiscardTile()`, both `animateDiscardDrop` `onStop` callbacks, and inside `resetOpponentJokerExchangeState()` / `setTablePhase(phase !== PLAYING)`.)*

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm exit code `0`.
2. Test on **iOS**, **Android**, and **Desktop**:
   - **Auto-Pick On:** Right seat discards → tile flies smoothly without frame stutter → lands in discard area → Bottom Auto-Pick starts cleanly **after** Right seat's discard lands.
   - **Auto-Pick Off:** Manual Pick button tap remains immediate and responsive.
   - **Call / Claim / Game Finished:** Pending auto-pick does not fire if `canPickFromWall(true)` is no longer true.
