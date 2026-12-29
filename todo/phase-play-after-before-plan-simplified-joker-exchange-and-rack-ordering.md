# Simplified Joker Exchange & Smooth Rack Re-Ordering Plan

## 1. Overview & Objective
Simplify the Joker exchange flow for both opponent exposures and own-seat exposures so that:
1. **Single-Click / Tap Swap**: Clicking on an exposed Joker (opponent or own) swaps it immediately if the player holds the matching natural tile in hand, making the API call to finalize it.
2. **Drag & Drop Swap**: Dragging the matching natural tile from the player's rack and dropping it onto the exposed Joker (or own exposure area) triggers the exchange and plays the flight animation.
3. **Sound**: Plays the completion sound (`this.soundManager.playJokerExchange()`) when the exchange successfully takes place.
4. **Post-Swap Normal Rack Behavior**: Once swapped into the player's rack, the Joker behaves identically to any normal tile:
   - It remains reliably in `this.rackOrder` and is never erroneously stripped out by exposure syncs.
   - The user can drag and drop it anywhere in the rack to adjust the order.
   - Other tiles shift left/right smoothly to make space.
   - When dropped, all rack tiles snap into their clean, centered slots without overlapping or vertical elevation glitches.
5. **Junior Developer Friendly**: Simple, direct syntax without complex nested guards or fragile indirect lookups.

---

## 2. File: `src/app/module/business/game/phaser/scenes/scene.ts`

### Snippet 1: Single-Click Swap on Exposed Joker (`setupJokerInteraction`)

#### BEFORE (Lines 6971-6983)
```typescript
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();

      const now = this.time.now;
      const previous = image.getData("lastTapAt") || 0;
      const isDoubleTap = now - previous <= this.doubleTapMs;
      image.setData("lastTapAt", now);

      if (!isDoubleTap) return;

      this.executeJokerSwapForDoubleTap(image);
    });
```

#### AFTER
```typescript
    /* OLDCODE
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();

      const now = this.time.now;
      const previous = image.getData("lastTapAt") || 0;
      const isDoubleTap = now - previous <= this.doubleTapMs;
      image.setData("lastTapAt", now);

      if (!isDoubleTap) return;

      this.executeJokerSwapForDoubleTap(image);
    });
    OLDCODE */
    /* NEWCODE */
    // Simple single-click: if player has the matching tile in hand, swap immediately
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.executeJokerSwapForDoubleTap(image);
    });
    /* NEWCODE */
```

---

### Snippet 2: Drag & Drop Swap onto Joker or Own Exposure (`handleJokerSwapDrop`)

#### BEFORE (Lines 7409-7422)
```typescript
    if (checkGroupDrop(this.calledBottomExposureTiles)) return true;

    for (const seat of ["top", "left", "right"] as const) {
      if (checkGroupDrop(this.calledOpponentExposureTiles[seat])) return true;
    }

    return false;
```

#### AFTER
```typescript
    /* OLDCODE
    if (checkGroupDrop(this.calledBottomExposureTiles)) return true;

    for (const seat of ["top", "left", "right"] as const) {
      if (checkGroupDrop(this.calledOpponentExposureTiles[seat])) return true;
    }

    return false;
    OLDCODE */
    /* NEWCODE */
    // 1. Check direct drop on own bottom exposure tiles
    if (checkGroupDrop(this.calledBottomExposureTiles)) return true;

    // 2. Also allow dropping anywhere inside own bottom exposure area
    if (this.isInsideBottomExposure(pointerX, pointerY)) {
      const jokerImg = this.calledBottomExposureTiles.find(
        (i) => i.active && i.getData("joker-swap-enabled")
      );
      if (jokerImg) {
        const groupAsset = jokerImg.getData("exposure-asset") as string | undefined;
        if (this.isMatchingJokerReplacement(droppedTile.vm, groupAsset)) {
          this.executeJokerSwap(jokerImg, droppedTile, "drag-and-drop");
          return true;
        }
      }
    }

    // 3. Check direct drop on opponent exposure tiles
    for (const seat of ["top", "left", "right"] as const) {
      if (checkGroupDrop(this.calledOpponentExposureTiles[seat])) return true;
    }

    return false;
    /* NEWCODE */
```

---

### Snippet 3: Prevent Swapped Rack Jokers from Being Treated as Exposed (`isTileInAnyExposure`)

#### BEFORE (Lines 9215-9244)
```typescript
  private isTileInAnyExposure(tileId: number): boolean {
    const numericId = Number(tileId);

    // If this tile is the Joker currently being swapped into our rack, it is no longer exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numericId) {
      return false;
    }
    // If this tile is the natural tile being swapped into our exposure, it is already exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.fromTileId) === numericId) {
      return true;
    }

    if (!this.latestExposures) return false;
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
```

#### AFTER
```typescript
  /* OLDCODE
  private isTileInAnyExposure(tileId: number): boolean {
    const numericId = Number(tileId);

    // If this tile is the Joker currently being swapped into our rack, it is no longer exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numericId) {
      return false;
    }
    // If this tile is the natural tile being swapped into our exposure, it is already exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.fromTileId) === numericId) {
      return true;
    }

    if (!this.latestExposures) return false;
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
  OLDCODE */
  /* NEWCODE */
  private isTileInAnyExposure(tileId: number): boolean {
    const numericId = Number(tileId);

    // If this tile is actively in our rack or being swapped into our rack, it is NOT exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numericId) {
      return false;
    }
    if (this.rackOrder.some((id) => Number(id) === numericId)) {
      return false;
    }
    // If this tile is the natural tile being swapped into our exposure, it is already exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.fromTileId) === numericId) {
      return true;
    }

    if (!this.latestExposures) return false;
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
  /* NEWCODE */
```

---

### Snippet 4: Simple & Direct Rack Slot Drag Thresholds (`rackIndexFromDragX`)

#### BEFORE (Lines 9955-9988)
```typescript
    const farSideThreshold = tileWidth * 0.35;
    let targetIndex = currentIndex;
    for (let index = currentIndex + 1; index < this.rackOrder.length; index++) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x + farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x + farSideThreshold;

      if (pointerX >= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }

    for (let index = currentIndex - 1; index >= 0; index--) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x - farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x - farSideThreshold;

      if (pointerX <= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }
    return targetIndex;
```

#### AFTER
```typescript
    /* OLDCODE
    const farSideThreshold = tileWidth * 0.35;
    let targetIndex = currentIndex;
    for (let index = currentIndex + 1; index < this.rackOrder.length; index++) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x + farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x + farSideThreshold;

      if (pointerX >= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }

    for (let index = currentIndex - 1; index >= 0; index--) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x - farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x - farSideThreshold;

      if (pointerX <= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }
    return targetIndex;
    OLDCODE */
    /* NEWCODE */
    // Directly check actual screen positions using slotForIndex(index)
    const threshold = tileWidth * 0.35;
    let targetIndex = currentIndex;

    // Moving right
    for (let index = currentIndex + 1; index < this.rackOrder.length; index++) {
      const slotPos = this.slotForIndex(index);
      if (pointerX >= slotPos.x + threshold) {
        targetIndex = index;
        continue;
      }
      break;
    }

    // Moving left
    for (let index = currentIndex - 1; index >= 0; index--) {
      const slotPos = this.slotForIndex(index);
      if (pointerX <= slotPos.x - threshold) {
        targetIndex = index;
        continue;
      }
      break;
    }
    return targetIndex;
    /* NEWCODE */
```

---

### Snippet 5: Safe Tile ID Resolution in `onDrag` and Full Rack Alignment on Drop

#### BEFORE (Lines 3042-3051)
```typescript
          const numTileId = Number(runtime.vm.tile_id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
```

#### AFTER
```typescript
          /* OLDCODE
          const numTileId = Number(runtime.vm.tile_id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          OLDCODE */
          /* NEWCODE */
          const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          /* NEWCODE */
```

---

### Snippet 6: Full Clean Rack Alignment in `returnTileToSlot`

#### BEFORE (Lines 3389-3407)
```typescript
    const numTileId = Number(runtime.vm.tile_id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }

    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected
      ? -this.layout.bottomTileLayout.height * 0.18
      : 0;

    this.animationManager.animateRackTileReturn(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y + selectedOffset),
      200,
    );
```

#### AFTER
```typescript
    /* OLDCODE
    const numTileId = Number(runtime.vm.tile_id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }

    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected
      ? -this.layout.bottomTileLayout.height * 0.18
      : 0;

    this.animationManager.animateRackTileReturn(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y + selectedOffset),
      200,
    );
    OLDCODE */
    /* NEWCODE */
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }

    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected
      ? -this.layout.bottomTileLayout.height * 0.18
      : 0;

    this.animationManager.animateRackTileReturn(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y + selectedOffset),
      200,
    );

    // Enforce clean, non-overlapping spacing for all tiles in rack
    this.layoutRackTiles(false);
    /* NEWCODE */
```
