# Phase 31 — Before / After Plan: Detached Visual Clones for Charleston Pass Animation

## Goal
Eliminate the root cause of Charleston passed tiles snapping/returning back to the rack on mobile (and during rapid `setHand` / `resize` / `visualViewport` events):
1. **Never animate live `tileMap` sprites (`item.image`)** during Charleston pass flight.
2. Snapshot each passed tile's texture/position into a **detached face clone + back clone** at frame 0, and **immediately detach/hide the live `tileMap` sprite** so `reconcileRackTiles()`, `layoutRackTiles()`, and `resize()` can never pull a passed tile back into the rack.

---

## File 1: `src/app/module/business/game/phaser/animation.ts`

### `animatePassWaitingTilesIntoSeatRack()` (`L226-281`) — animate detached face clone instead of live `item.image`

#### Before
```ts
  animatePassWaitingTilesIntoSeatRack(items: readonly PassWaitingTileAnimation[], targets: readonly AnimationPoint[], size: AnimationSize, endAngle: number, onCloneCreated: (clone: Phaser.GameObjects.Container) => void, onFinished: () => void): void {
    if (!items.length) { onFinished(); return; }
    let completed = 0;
    const completeOne = (): void => { completed++; if (completed === items.length) onFinished(); };
    items.forEach((item, index) => {
      const target = targets[index];
      if (!target || !item.image) { completeOne(); return; }
      const tileBack = this.createTileBackClone(item.image.x, item.image.y, size.width, size.height, item.image.angle);
      onCloneCreated(tileBack);
      item.image.setDepth(181);

      this.scene.tweens.add({
        targets: item.image,
        scaleX: 0,
        duration: 110,
        ease: "Sine.easeIn",
        onComplete: () => {
          item.image?.setVisible(false);
          this.scene.tweens.add({
            targets: tileBack,
            ...
```

#### After
```ts
  animatePassWaitingTilesIntoSeatRack(items: readonly PassWaitingTileAnimation[], targets: readonly AnimationPoint[], size: AnimationSize, endAngle: number, onCloneCreated: (clone: Phaser.GameObjects.GameObject) => void, onFinished: () => void): void {
    if (!items.length) { onFinished(); return; }
    let completed = 0;
    const completeOne = (): void => { completed++; if (completed === items.length) onFinished(); };
    items.forEach((item, index) => {
      const target = targets[index];
      if (!target || !item.image) { completeOne(); return; }

      // Snapshot live sprite into a detached face clone so tileMap/layout can never pull it back
      const src = item.image;
      const faceClone = this.scene.add
        .image(src.x, src.y, src.texture.key, src.frame.name)
        .setDisplaySize(src.displayWidth, src.displayHeight)
        .setAngle(src.angle)
        .setDepth(181);
      onCloneCreated(faceClone);

      src.disableInteractive();
      src.setVisible(false);

      const tileBack = this.createTileBackClone(src.x, src.y, size.width, size.height, src.angle);
      onCloneCreated(tileBack);

      this.scene.tweens.add({
        targets: faceClone,
        scaleX: 0,
        duration: 110,
        ease: "Sine.easeIn",
        onComplete: () => {
          faceClone.destroy();
          this.scene.tweens.add({
            targets: tileBack,
            ...
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### 2A. `setCharlestonState()` (`L7111-7150`) — detach `deferredIds` from `tileMap` immediately after spawning detached clones

#### Before
```ts
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      ...
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
      ...
      this.publishTileCloseButtonsOverlay();
      if (deferredIds.length === 0) {
        this.reconcileRackTiles(false);
      }
```

#### After
```ts
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        // Spawn detached clones first (captures x/y/texture), then immediately remove live sprites from tileMap
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
        for (const id of deferredIds) {
          const runtime = this.tileMap.get(id);
          if (runtime) {
            runtime.image.disableInteractive();
            runtime.image.destroy();
            this.tileMap.delete(id);
          }
          this.removeFromRackOrder(id);
        }
      }
      ...
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
      ...
      this.publishTileCloseButtonsOverlay();
      this.reconcileRackTiles(false);
```

### 2B. `submitPassWaitingTiles()` (`L8709-8720`, 1-human mode) — hide/detach live sprites immediately before tween

#### Before
```ts
    // Safety fallback ensures the WebSocket pass never hangs if a tween is interrupted
    const safetyTimer = this.time.delayedCall(this.animationDuration + 300, () => {
      submitPassOnce();
    });

    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      safetyTimer.remove(false);
      submitPassOnce();
    });
```

#### After
```ts
    // Spawn detached clones first, then immediately apply waiting-result removal
    // so mobile resize / setHand events during flight can never snap passed tiles back to the rack
    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      this.reconcileRackTiles(false);
    });
    submitPassOnce();
```

*(Note: if `publishCharlestone` fails on the server, `pass:failed` + `reconcileRackTiles` already restores the tiles cleanly from `this.rackTiles`.)*

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero TypeScript / Angular template errors.
2. Test on **mobile** (portrait & landscape) and **desktop** in both:
   - **1-Human + 3-Bot Charleston**: pass 3 tiles across all rounds (First Right, Across, First Left, Second Left, Second Across, Final Right, Optional Across) while resizing/tapping — confirm passed tiles never snap back to the rack.
   - **Multi-Human Charleston**: pass tiles and wait for other humans to pass — confirm tiles stay in the waiting area until round resolution, then fly cleanly to the target seat without ever returning to the rack.
   - **Failed pass (`pass:failed`)**: confirm server rejection still restores tiles back to the rack cleanly.
