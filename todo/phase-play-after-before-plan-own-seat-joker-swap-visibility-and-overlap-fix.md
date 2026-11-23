# Phase Play: After / Before Plan - Own Seat Joker Swap Visibility and Rack Overlap Fix

## 1. Problem Overview & Root Cause Analysis

### The Problem Reported:
1. **In Image 1**: The player's rack has 8 tiles (`1 Bam`, `4 Bam`, `3 Bam`, `4 Dot`, `Red Dragon`, `Red Dragon`, `1 Dot`, `Green Dragon`), and the bottom exposure has `[Green Dragon, Green Dragon, Joker]`.
2. **In Image 2**: The player swaps the `Green Dragon` with the `Joker` from the exposure. The Green Dragon moves to exposure, but the Joker **does not appear on the rack**. The rack is reduced to only 7 tiles and is dynamically re-centered.
3. **In Image 3**: After discarding a tile (`1 Dot`), the Joker suddenly materializes in the 7th slot of the rack.
4. **Drag & Drop Overlap**: If the player attempts to drag the Joker or other tiles after a swap, dragging fails to reorder tiles and snaps the tile back to an overlapping coordinate.

### Root Cause:
1. **Asynchronous Exposure Filtering Race (`isTileInAnyExposure`)**:
   - When the server confirms the Joker exchange, `component.ts` emits `"rack:set"`, `"rack:order"`, and `"exposures:update"` via separate Angular `effect()` blocks.
   - When `"rack:set"` and `"rack:order"` run in `scene.ts`, `this.latestExposures` has not yet received `"exposures:update"` and still contains the Joker in `bottom` exposure.
   - In `reconcileRackTiles()` and `rack:order`, `this.isTileInAnyExposure(jokerTileId)` returns `true`.
   - The scene assumes the incoming Joker is still an active exposure tile and defensively **filters it out of `this.rackOrder`**.
   - As a result, the `Green Dragon` was removed, but the `Joker` was rejected from the rack order. The rack shrunk from 8 tiles to 7 tiles, and the Joker remained hidden (`alpha = 0`).
   - When a discard later occurred, `"exposures:update"` had settled, so `isTileInAnyExposure(jokerTileId)` finally returned `false`, allowing the Joker to be added to the rack.

2. **Tile ID Type Mismatch (`string` vs `number`) in `tileMap` and `rackOrder`**:
   - In `handleJokerExchange`, `jokerTile` and `naturalTile` lookups use numeric IDs, but `this.tileMap` keys are often strings from GraphQL payloads.
   - In `onDrag` and `rackIndexFromDragX`, `this.rackOrder.indexOf(runtime.vm.tile_id!)` performs strict equality (`===`) against numbers in `this.rackOrder`. A string ID yields `-1`, preventing the drag handler from calculating `newIndex` and moving tiles.
   - On drop, `returnTileToSlot` falls back to an un-shifted slot index, causing tiles to overlap at the exact same coordinates.

---

## 2. Before and After Code Snippets

All changes are in: `src/app/module/business/game/phaser/scenes/scene.ts`.

---

### Snippet 1: Line ~8550 in `handleJokerExchange`
**Purpose**: Support both string and number keys when looking up tiles in `tileMap`.

#### Before:
```typescript
    let jokerTile = this.tileMap.get(joker_tile_id);
    /* NEWCODE */

    let naturalTile = this.tileMap.get(from_tile_id);
    let oldNaturalPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
```

#### After:
```typescript
    /* OLDCODE
    let jokerTile = this.tileMap.get(joker_tile_id);
    let naturalTile = this.tileMap.get(from_tile_id);
    OLDCODE */
    /* NEWCODE */
    // Look up tiles by number or string ID to avoid key type mismatches
    let jokerTile = this.tileMap.get(numJokerTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numJokerTileId));
    let naturalTile = this.tileMap.get(numFromTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numFromTileId));
    /* NEWCODE */
    let oldNaturalPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
```

---

### Snippet 2: Line ~8743 in `handleJokerExchange`
**Purpose**: Immediately update local `latestExposures.bottom` meld data when swapping so `isTileInAnyExposure()` does not treat the Joker as exposed.

#### Before:
```typescript
    if (to_seat === "bottom" && jokerTile && jokerTile.image) {
      exposureAsset = jokerTile.image.getData("exposure-asset") as string | undefined;
      exposureIndex = this.calledBottomExposureTiles.indexOf(jokerTile.image);
      /* NEWCODE */
      exposureMeldIndex = jokerTile.image.getData("meld-index") ?? 0;
      /* NEWCODE */
    }
```

#### After:
```typescript
    if (to_seat === "bottom" && jokerTile && jokerTile.image) {
      exposureAsset = jokerTile.image.getData("exposure-asset") as string | undefined;
      exposureIndex = this.calledBottomExposureTiles.indexOf(jokerTile.image);
      /* NEWCODE */
      exposureMeldIndex = jokerTile.image.getData("meld-index") ?? 0;
      /* NEWCODE */
    }

    /* NEWCODE */
    // Immediately update latestExposures.bottom so isTileInAnyExposure does not falsely flag the Joker
    if (to_seat === "bottom" && this.latestExposures?.bottom) {
      for (const meld of this.latestExposures.bottom) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numJokerTileId) {
          meld.tile = { ...this.allTiles[numFromTileId], tile_id: numFromTileId };
        }
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (let i = 0; i < tiles.length; i++) {
            if (tiles[i] && Number(tiles[i].tile_id) === numJokerTileId) {
              tiles[i] = { ...this.allTiles[numFromTileId], tile_id: numFromTileId };
            }
          }
        }
      }
    }
    /* NEWCODE */
```

---

### Snippet 3: Line ~9125 in `isTileInAnyExposure`
**Purpose**: Do not flag a Joker as exposed if it is currently being swapped into our rack.

#### Before:
```typescript
  private isTileInAnyExposure(tileId: number): boolean {
    if (!this.latestExposures) return false;
    const numericId = Number(tileId);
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

#### After:
```typescript
  /* OLDCODE
  private isTileInAnyExposure(tileId: number): boolean {
    if (!this.latestExposures) return false;
    const numericId = Number(tileId);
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
  /* NEWCODE */
```

---

### Snippet 4: Line ~3014 in `registerTileInput` (Drag Reorder)
**Purpose**: Convert tile IDs to numbers when looking up indices in `rackOrder` during drag.

#### Before:
```typescript
        if (this.isInsideRackArea(pointer.worldX, pointer.worldY)) {
          const newIndex = this.rackIndexFromDragX(runtime.vm.tile_id!, pointer.worldX);
          const currentIndex = this.rackOrder.indexOf(runtime.vm.tile_id!);

          if (newIndex !== currentIndex && newIndex >= 0) {
            this.moveRackTileToIndex(runtime.vm.tile_id!, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
        }
```

#### After:
```typescript
        if (this.isInsideRackArea(pointer.worldX, pointer.worldY)) {
          /* OLDCODE
          const newIndex = this.rackIndexFromDragX(runtime.vm.tile_id!, pointer.worldX);
          const currentIndex = this.rackOrder.indexOf(runtime.vm.tile_id!);

          if (newIndex !== currentIndex && newIndex >= 0) {
            this.moveRackTileToIndex(runtime.vm.tile_id!, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          OLDCODE */
          /* NEWCODE */
          const numTileId = Number(runtime.vm.tile_id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          /* NEWCODE */
        }
```

---

### Snippet 5: Line ~9826 in `rackIndexFromDragX`
**Purpose**: Use `Number()` comparison so dragging works regardless of whether `tileId` is passed as a string or number.

#### Before:
```typescript
  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const currentIndex = this.rackOrder.indexOf(tileId);

    if (currentIndex < 0) {
      return -1;
    }
```

#### After:
```typescript
  /* OLDCODE
  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const currentIndex = this.rackOrder.indexOf(tileId);

    if (currentIndex < 0) {
      return -1;
    }
  OLDCODE */
  /* NEWCODE */
  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const numericId = Number(tileId);
    const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numericId);

    if (currentIndex < 0) {
      return -1;
    }
  /* NEWCODE */
```

---

### Snippet 6: Line ~3350 in `returnTileToSlot`
**Purpose**: Use numeric equality check when verifying if a tile exists in `rackOrder`.

#### Before:
```typescript
  private returnTileToSlot(runtime: TileRuntime): void {
    runtime.zone = "rack";
    runtime.image.setAlpha(1.0);

    if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
    }
```

#### After:
```typescript
  private returnTileToSlot(runtime: TileRuntime): void {
    runtime.zone = "rack";
    runtime.image.setAlpha(1.0);

    /* OLDCODE
    if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
    }
    OLDCODE */
    /* NEWCODE */
    const numTileId = Number(runtime.vm.tile_id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }
    /* NEWCODE */
```

---

### Snippet 7: Line ~2817 in `reindexRackRuntimeSlots`
**Purpose**: Resolve runtimes by both numeric and string keys so slot index updates never fail.

#### Before:
```typescript
  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (runtime) runtime.slotIndex = index;
    });
  }
```

#### After:
```typescript
  /* OLDCODE
  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (runtime) runtime.slotIndex = index;
    });
  }
  OLDCODE */
  /* NEWCODE */
  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const numId = Number(id);
      const runtime = this.tileMap.get(numId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numId));
      if (runtime) runtime.slotIndex = index;
    });
  }
  /* NEWCODE */
```
