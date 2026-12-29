# Async Race Conditions & State Synchronization Audit & Plan

## 1. Executive Summary & Problem Analysis

During game initialization, page refresh, or WebSocket reconnection mid-game, asynchronous data streams arrive in non-deterministic order:
1. Angular signals and Phaser scene initialize in parallel.
2. The game table may receive **discards**, **debug opponent hands**, or **claim window events** before `allTiles` (the tile definition catalog containing category, type, and suit) arrives from the server.
3. When `allTiles` is empty (`{}`), any component or scene method that calls `gameService.resolve(tile)` produces an invalid frame key (`".png"` instead of e.g. `"bam_1.png"`), causing Phaser texture lookup to fail silently.
4. When `allTiles` finally arrives 100–300ms later, `setAllTiles()` refreshes `reconcileRackTiles()` and `handleExposuresSet()`, but **completely ignores `handleDiscardsSet()` and `renderDebugOpponentHands()`**.
5. Additionally, in `showClaimWindow()`, an unmanaged `setTimeout(..., 200)` will resurrect and pop open a closed/expired claim window if `hideClaimWindow()` fired while the timeout was pending.

---

## 2. Identified Race Conditions & Root Causes

### Issue 1: Historical Discards Missing on Reconnect or Refresh
- **Location**:
  - `src/app/module/business/game/phaser/scenes/scene.ts:setAllTiles`
  - `src/app/module/business/game/phaser/scenes/scene.ts:renderDiscardsSet`
  - `src/app/module/business/game/phaser/scenes/scene.ts:processOpponentDiscard`
- **Root Cause**:
  - If `discards:set` arrives before `allTiles`, `renderDiscardsSet` fails texture lookup because `tile.category` is undefined. It skips all tiles.
  - When `allTiles` arrives via `allTiles:set`, `setAllTiles` does not re-trigger `handleDiscardsSet(this.latestDiscards)`.
  - In `renderDiscardsSet` and `processOpponentDiscard`, `this.gameService.resolve` is passed `tile` directly without falling back to `this.allTiles[tile.tile_id] || tile`.
- **Impact**: All historical discards disappear from the table on page reload or reconnection.

### Issue 2: Debug Opponent Hands Hidden on Initial Game Load
- **Location**:
  - `src/app/module/business/game/phaser/scenes/scene.ts:setAllTiles`
  - `src/app/module/business/game/phaser/scenes/scene.ts:renderDebugOpponentHands`
- **Root Cause**:
  - `renderDebugOpponentHands` returns early if `Object.keys(this.allTiles).length === 0`.
  - When `allTiles` arrives, `setAllTiles` does not re-render `latestDebugOpponentHands`.
- **Impact**: In development/demo debug mode, opponent bot hands remain invisible until the next turn.

### Issue 3: Zombie / Stuck Claim Window Pop-up
- **Location**:
  - `src/app/module/business/game/phaser/scenes/scene.ts:showClaimWindow` & `hideClaimWindow`
- **Root Cause**:
  - When tile data URL is not ready, `showClaimWindow` calls `setTimeout(() => this.showClaimWindow(tile), 200)`.
  - If `hideClaimWindow()` is invoked in the interim (e.g. claim skipped, expired, or handled elsewhere), the timeout is never cancelled.
  - 200ms later, the timeout executes and forcefully opens the claim window.
- **Impact**: Claim window gets permanently stuck open over the game board.

---

## 3. Targeted, Simple Solution

Keep the code straightforward, direct, and readable:
1. In `scene.ts:setAllTiles`:
   - When `allTiles` arrives, re-trigger `handleDiscardsSet(this.latestDiscards)` if discards are present.
   - When `allTiles` arrives, re-trigger `renderDebugOpponentHands(this.latestDebugOpponentHands)` if debug hands are present.
2. In `scene.ts:renderDiscardsSet` & `processOpponentDiscard`:
   - Ensure the tile definition is resolved with fallback: `const fullTile = tile.tile_id != null ? (this.allTiles[tile.tile_id] || tile) : tile;`.
3. In `scene.ts:showClaimWindow` & `hideClaimWindow`:
   - Store the timeout ID in `claimWindowTimer` and track `isClaimWindowActive`.
   - In `hideClaimWindow()`, clear the timeout immediately.

---

## 4. Before & After Code Snippets

### File: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Snippet 1: `setAllTiles` (Refresh Discards & Debug Hands when catalog arrives)

**Before**:
```typescript
  /* NEWCODE */
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;

    // If rack tiles arrived before allTiles catalog, build them now
    if (this.rackTiles.length > 0) {
      this.reconcileRackTiles(false);
    }

    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }
  }
  /* NEWCODE */
```

**After**:
```typescript
  /* OLDCODE
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;

    // If rack tiles arrived before allTiles catalog, build them now
    if (this.rackTiles.length > 0) {
      this.reconcileRackTiles(false);
    }

    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }
  }
  OLDCODE */
  /* NEWCODE */
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;

    // If rack tiles arrived before allTiles catalog, build them now
    if (this.rackTiles.length > 0) {
      this.reconcileRackTiles(false);
    }

    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }

    // If discards arrived before allTiles catalog, render them now
    if (this.latestDiscards && this.latestDiscards.length > 0) {
      this.handleDiscardsSet(this.latestDiscards);
    }

    // If debug opponent hands arrived before allTiles catalog, render them now
    if (this.latestDebugOpponentHands) {
      this.renderDebugOpponentHands(this.latestDebugOpponentHands);
    }
  }
  /* NEWCODE */
```

---

#### Snippet 2: `renderDiscardsSet` (Fallback to `allTiles` catalog)

**Before**:
```typescript
  private renderDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    if (!this.layout) return;
    const grid = this.discardGrid();

    for (const tile of tiles) {
      const discardId = tile.tile_id ?? (9999000 + ++this.demoDiscardSequence);
      if (this.discardSlotOrder.includes(discardId)) continue; // Already rendered
      if (this.isTileInAnyExposure(discardId)) continue; // Claimed, do not render in discard!

      const texture = this.gameService.resolve(tile as any, grid.tileWidth);
      if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) continue;

      this.addDiscardSlot(discardId);
```

**After**:
```typescript
  private renderDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    if (!this.layout) return;
    const grid = this.discardGrid();

    for (const tile of tiles) {
      const discardId = tile.tile_id ?? (9999000 + ++this.demoDiscardSequence);
      if (this.discardSlotOrder.includes(discardId)) continue; // Already rendered
      if (this.isTileInAnyExposure(discardId)) continue; // Claimed, do not render in discard!

      /* OLDCODE
      const texture = this.gameService.resolve(tile as any, grid.tileWidth);
      OLDCODE */
      /* NEWCODE */
      const fullTile = tile.tile_id != null ? (this.allTiles[tile.tile_id] || tile) : tile;
      const texture = this.gameService.resolve(fullTile as any, grid.tileWidth);
      /* NEWCODE */
      if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) continue;

      this.addDiscardSlot(discardId);
```

---

#### Snippet 3: `processOpponentDiscard` (Fallback to `allTiles` catalog)

**Before**:
```typescript
    const grid = this.discardGrid();
    const texture = this.gameService.resolve(payload.tile, grid.tileWidth);
    if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
      return;
    }
```

**After**:
```typescript
    const grid = this.discardGrid();
    /* OLDCODE
    const texture = this.gameService.resolve(payload.tile, grid.tileWidth);
    OLDCODE */
    /* NEWCODE */
    const fullTile = payload.tile.tile_id != null ? (this.allTiles[payload.tile.tile_id] || payload.tile) : payload.tile;
    const texture = this.gameService.resolve(fullTile as any, grid.tileWidth);
    /* NEWCODE */
    if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
      return;
    }
```

---

#### Snippet 4: `showClaimWindow` & `hideClaimWindow` (Prevent stuck zombie claim window)

**Before**:
```typescript
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }

  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
```

**After**:
```typescript
  /* OLDCODE
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }

  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private claimWindowTimer?: any;
  private isClaimWindowActive = false;

  private showClaimWindow(tile: any): void {
    if (!tile) return;
    this.isClaimWindowActive = true;
    if (this.claimWindowTimer) {
      clearTimeout(this.claimWindowTimer);
      this.claimWindowTimer = undefined;
    }

    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      this.claimWindowTimer = setTimeout(() => {
        if (this.isClaimWindowActive) {
          this.showClaimWindow(tile);
        }
      }, 200);
      return;
    }

    if (!this.isClaimWindowActive) return;

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }

  private hideClaimWindow(): void {
    this.isClaimWindowActive = false;
    if (this.claimWindowTimer) {
      clearTimeout(this.claimWindowTimer);
      this.claimWindowTimer = undefined;
    }
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */
```

---

## 5. Verification Checklist & Regression Safety
1. **Compilation Check**: `npx ng build` / `tsc --noEmit` must pass cleanly with 0 errors.
2. **Backward Compatibility**:
   - Discards arriving normally during gameplay follow the existing path.
   - Discards arriving on reconnect are rendered reliably without duplicates because `discardSlotOrder.includes(discardId)` guards against duplicate insertion.
   - Rack and exposure synchronization remain completely untouched.
   - No code removal: all replaced code is commented out with `/* OLDCODE */` and new code annotated with `/* NEWCODE */`.
