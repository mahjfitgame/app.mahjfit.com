# Play Phase: Joker Discard Voice Crash & Slot Position Fix - Before & After Plan

## 1. Problem Summary
When a player discards a Joker tile (e.g., after picking a Joker from the wall):
1. The game throws an unhandled error in the browser console:
   ```
   ERROR TypeError: Cannot read properties of undefined (reading 'type')
       at _GameService.resolveTileSoundKey (service.ts:53:18)
       at PhaserScene.playTileDiscardVoice (scene.ts:1093:61)
       at PhaserScene.snapTileToDiscard (scene.ts:10277:10)
   ```
2. The Joker sprite animates to the wrong position (toward Player 2's exposure bar at the top of the board) and freezes in place.
3. The server never receives the discard event (`onLocalPlayerDiscard` is skipped due to the uncaught exception).
4. The instruction bar continues prompting "Discard tile" until the user clicks "Sort" or the server turn timer forces turn progression to "Pick a tile".

---

## 2. Root Cause Analysis
1. **Unsafe Audio Sound Key Resolution**:
   In `scene.ts`, `playTileDiscardVoice(vm: GameTileEntity)` called `this.gameService.resolveTileSoundKey(this.allTiles[vm.tile_id!])`.
   - When discarding a Joker, `vm.tile_id` was `undefined` or referenced by `(vm as any).id`, or the tile was not present in `this.allTiles`.
   - `this.allTiles[vm.tile_id!]` evaluated to `undefined`.
   - `service.ts` accessed `tile.type` directly without null/undefined checking, throwing a fatal `TypeError: Cannot read properties of undefined (reading 'type')`.
2. **Discard Pipeline Interrupted**:
   In `snapTileToDiscard()` (`scene.ts:10277`), `playTileDiscardVoice` was called without a `try...catch` block. The uncaught error halted JavaScript execution, preventing `this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!)` from ever executing. The server never received the discard action.
3. **Negative Discard Slot Index (`-1`)**:
   `this.discardSlotIndex(runtime.vm.tile_id!, this.discardedTileIds.indexOf(runtime.vm.tile_id!))` evaluated with `undefined`, returning `-1`.
   In `discardSlotFor(-1, grid)`, row `-1` (`Math.floor(-1 / 13)`) placed the slot coordinate above the top of the discard area (inside Player 2's exposure area). The tile was animated to that invalid position and remained frozen because execution crashed.

---

## 3. Solution Overview
1. **`src/app/module/business/game/service.ts`**:
   - Check `if (!tile || tile.type == null) return undefined;` in `resolveTileSoundKey()`.
   - Add category fallback for Joker (`tile.category === 5 || tile.category === TileCategoryEnumAddon.JOKER`).
   - Return `undefined` instead of throwing an unhandled `Error`.
2. **`src/app/module/business/game/phaser/scenes/scene.ts` (`playTileDiscardVoice`)**:
   - Safely resolve the tile ID using `vm?.tile_id ?? (vm as any)?.id`.
   - Safely look up the tile entity with fallbacks.
   - Wrap in `try...catch` so audio lookup issues never crash gameplay logic.
3. **`src/app/module/business/game/phaser/scenes/scene.ts` (`snapTileToDiscard`)**:
   - Resolve `numTileId` with `runtime.vm.tile_id ?? (runtime.vm as any).id`.
   - Clamp/fallback the discard slot index so it is always $\ge 0$ and never targets row `-1`.
   - Wrap `playTileDiscardVoice` in `try...catch`.
   - Ensure `this.callbacks.onLocalPlayerDiscard(numTileId)` is always invoked.

---

## 4. File Changes: Before & After Code Snippets

### File 1: `src/app/module/business/game/service.ts`
**Location**: `resolveTileSoundKey()` (~line 51)

#### Before Code:
```typescript
    public resolveTileSoundKey(tile: TileEntityGSDto): TileSoundKey {
        // category 1 = Suit, 2 = Wind, 3 = Dragon, 4 = Flower, 5 = Joker
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `${tile.rank}-bam` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `${tile.rank}-crack` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `${tile.rank}-dot` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.JOKER) return `joker` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SPRING) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SUMMER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_AUTUMN) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_WINTER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return `east` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return `south` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return `west` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return `north` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return `red` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return `green` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return `soap` as TileSoundKey;


        // Add more specific sounds for winds, dragons if needed. 
        // For now, fallback to generic or throw if the old logic was strict
        // Since old logic threw error for anything not a suit:
        throw new Error(`Unsupported tile sound: ${JSON.stringify(tile)}`);
    }
```

#### After Code:
```typescript
    /* OLDCODE
    public resolveTileSoundKey(tile: TileEntityGSDto): TileSoundKey {
        // category 1 = Suit, 2 = Wind, 3 = Dragon, 4 = Flower, 5 = Joker
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `${tile.rank}-bam` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `${tile.rank}-crack` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `${tile.rank}-dot` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.JOKER) return `joker` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SPRING) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SUMMER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_AUTUMN) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_WINTER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return `east` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return `south` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return `west` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return `north` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return `red` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return `green` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return `soap` as TileSoundKey;


        // Add more specific sounds for winds, dragons if needed. 
        // For now, fallback to generic or throw if the old logic was strict
        // Since old logic threw error for anything not a suit:
        throw new Error(`Unsupported tile sound: ${JSON.stringify(tile)}`);
    }
    OLDCODE */
    /* NEWCODE */
    public resolveTileSoundKey(tile?: TileEntityGSDto): TileSoundKey | undefined {
        if (!tile) return undefined;

        // category 1 = Suit, 2 = Wind, 3 = Dragon, 4 = Flower, 5 = Joker
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `${tile.rank}-bam` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `${tile.rank}-crack` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `${tile.rank}-dot` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.JOKER) return `joker` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SPRING) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SUMMER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_AUTUMN) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_WINTER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return `east` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return `south` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return `west` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return `north` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return `red` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return `green` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return `soap` as TileSoundKey;

        // Fallback for Joker identified by category
        if ((tile.category as any) === 5 || tile.category === TileCategoryEnumAddon.JOKER) {
            return `joker` as TileSoundKey;
        }

        return undefined;
    }
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Modification 1: In `playTileDiscardVoice()` (~line 1092)

##### Before Code:
```typescript
  private playTileDiscardVoice(vm: GameTileEntity): void {
    this.soundManager.playTileDiscardVoice(this.gameService.resolveTileSoundKey(this.allTiles[vm.tile_id!]));
  }
```

##### After Code:
```typescript
  /* OLDCODE
  private playTileDiscardVoice(vm: GameTileEntity): void {
    this.soundManager.playTileDiscardVoice(this.gameService.resolveTileSoundKey(this.allTiles[vm.tile_id!]));
  }
  OLDCODE */
  /* NEWCODE */
  private playTileDiscardVoice(vm: GameTileEntity): void {
    try {
      const tileId = vm?.tile_id ?? (vm as any)?.id;
      const tile = tileId != null ? (this.allTiles[tileId] ?? this.allTiles[Number(tileId)] ?? (vm as any)) : (vm as any);
      if (!tile) return;
      const soundKey = this.gameService.resolveTileSoundKey(tile);
      if (soundKey) {
        this.soundManager.playTileDiscardVoice(soundKey);
      }
    } catch (err) {
      console.warn("[playTileDiscardVoice] Could not resolve sound key for tile:", vm, err);
    }
  }
  /* NEWCODE */
```

---

#### Modification 2: In `snapTileToDiscard()` (~line 10200)

##### Before Code:
```typescript
    this.removeFromRackOrder(runtime.vm.tile_id!);

    if (!this.discardedTileIds.includes(runtime.vm.tile_id!)) {
      this.discardedTileIds.push(runtime.vm.tile_id!);
    }
    this.addDiscardSlot(runtime.vm.tile_id!);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(runtime.vm.tile_id!);
    /* OLDCODE
    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    runtime.image.disableInteractive();
    OLDCODE */
    /* OLDCODE
    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    runtime.image.disableInteractive();
    runtime.image.setData("discard-id", runtime.vm.tile_id!);
    OLDCODE */
    /* NEWCODE */
    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", runtime.vm.tile_id!);
    /* NEWCODE */
    const grid = this.discardGrid();
    const slot = this.discardSlotFor(
      this.discardSlotIndex(
        runtime.vm.tile_id!,
        this.discardedTileIds.indexOf(runtime.vm.tile_id!),
      ),
      grid,
    );
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    // NEWCODE
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }
    // OLDCODE
    // runtime.image.setDepth(this.discardTileDepth());

    this.tweens.killTweensOf(runtime.image);

    /* OLDCODE
    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      duration,
      ease
    );
    OLDCODE */
    /* NEWCODE */
    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );
    /* NEWCODE */

    /* OLDCODE
        this.playHaptic("tile-discard");
        this.playTileDiscardVoice(runtime.vm);
    OLDCODE */
    /* NEWCODE */
    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(runtime.vm);
    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }
    /* NEWCODE */

    // NEWCODE
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);
    // OLDCODE
    // this.layoutRackTiles(true);
    /* NEWCODE */
    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    /* NEWCODE */
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!);
```

##### After Code:
```typescript
    /* OLDCODE
    this.removeFromRackOrder(runtime.vm.tile_id!);

    if (!this.discardedTileIds.includes(runtime.vm.tile_id!)) {
      this.discardedTileIds.push(runtime.vm.tile_id!);
    }
    this.addDiscardSlot(runtime.vm.tile_id!);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(runtime.vm.tile_id!);
    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", runtime.vm.tile_id!);
    const grid = this.discardGrid();
    const slot = this.discardSlotFor(
      this.discardSlotIndex(
        runtime.vm.tile_id!,
        this.discardedTileIds.indexOf(runtime.vm.tile_id!),
      ),
      grid,
    );
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }

    this.tweens.killTweensOf(runtime.image);

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(runtime.vm);
    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);

    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!);
    OLDCODE */
    /* NEWCODE */
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);

    this.removeFromRackOrder(numTileId);

    if (!this.discardedTileIds.includes(numTileId)) {
      this.discardedTileIds.push(numTileId);
    }
    this.addDiscardSlot(numTileId);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(numTileId);

    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", numTileId);

    const grid = this.discardGrid();
    let slotIndex = this.discardSlotIndex(
      numTileId,
      this.discardedTileIds.indexOf(numTileId),
    );
    // Prevent negative slot indices from placing tiles above the discard grid
    if (slotIndex < 0) {
      slotIndex = Math.max(0, this.discardedTileIds.length - 1);
    }
    const slot = this.discardSlotFor(slotIndex, grid);
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }

    this.tweens.killTweensOf(runtime.image);

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );

    this.playHaptic("tile-discard");
    try {
      this.playTileDiscardVoice(runtime.vm);
    } catch (e) {
      console.warn("[PhaserScene] Could not play tile discard voice:", e);
    }

    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);

    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.callbacks.onLocalPlayerDiscard(numTileId);
    /* NEWCODE */
```

---

## 5. Verification & Safety
- **Simple and Defensively Guarded**: Handles optional chaining, undefined checks, and try-catch wrappers so sound cannot crash gameplay.
- **Strict Invariant Adherence**: Preserves all existing code with `OLDCODE` comments and new code with `NEWCODE` comments.
- **Prevents Slot Misplacement**: Any discard will land inside the discard grid instead of jumping to row `-1` (Player 2's exposure area).
