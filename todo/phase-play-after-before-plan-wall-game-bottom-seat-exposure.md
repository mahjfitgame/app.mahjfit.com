# Phase Play: Wall Game Bottom Seat Rack Tiles Exposure Fix

## Root Cause Analysis (Why it stopped working)

1. **Missing Event Emit (`component.ts`)**:
   - In commit `b9af0aa63378038e8c2f546afd840c780a9583dd` (and preserved in line 1328 of `src/app/module/business/game/phaser/component.ts`), `this.phaser?.events.emit("table:wall-game", ...)` was commented out. Only `ui:wall-game-sound` was emitted:
     ```typescript
     /* NEWCODE */
     this.phaser?.events.emit("ui:wall-game-sound");
     /* NEWCODE */
     ```
   - Because `table:wall-game` was never fired, Phaser never received the signal that a Wall Game occurred.

2. **Why Opponents Showed Tiles but Bottom Did Not**:
   - Opponents' hands (top, left, right) are computed by `all_seat_exposures` in `state.ts` when `play_finished_reason === "WALL_EMPTY"`. Phaser receives `exposures:update` and renders them directly into opponent exposure areas.
   - However, for the **bottom seat** (the local player), tiles live on the local rack (`runtime.zone = "rack"`).
   - In `scene.ts`, the function `revealBottomHandToExposure()` is specifically responsible for:
     1. Hiding the bottom rack sprites visually.
     2. Converting the bottom rack hand tiles into exposure sprites.
     3. Adding them to `calledBottomExposureTiles` and laying them out in the bottom exposure tray.
   - Because `table:wall-game` was never emitted from `component.ts`, `revealAllSeatsHandsForWallGame()` and its call to `revealBottomHandToExposure()` were **never executed**.
   - As a result, in the screenshot, the bottom rack tiles (5-bam, 5-bam, 7-bam, 7-bam, Joker, Joker) remained stuck on the bottom rack, while only the previously called meld (4 green dragons) sat in the exposure tray.

3. **Guard Against Reactive Overwrite (`scene.ts`)**:
   - If an `exposures:update` event is processed after `revealBottomHandToExposure()`, `renderExposuresSet()` rebuilds `calledBottomExposureTiles` from the API melds.
   - We must track `isBottomHandRevealed` and retain `revealedBottomHandSprites` so that once the bottom hand is revealed on Wall Game (or Game Over), subsequent reactive exposure updates never wipe out the revealed hand tiles and rack sprites remain hidden.

---

## Detailed Before & After Snippets

### 1. `src/app/module/business/game/phaser/component.ts`

#### Location: `isFinished` effect around lines 1325-1333

**BEFORE:**
```typescript
        } else if (isWallGame) {
          this.gameOverState.set({
            isVisible: true,
            title: 'Wall Game',
            message: 'That means no one win the game.',
            reason: 'WALL_EMPTY'
          });
          this.wallGameOver.set(true);
          // OLDCODE: previous wall-game manual extraction and table:wall-game emit
          // ...
          // this.phaser?.events.emit("table:wall-game", opponentHands);
          /* NEWCODE */
          this.phaser?.events.emit("ui:wall-game-sound");
          /* NEWCODE */
        }
```

**AFTER:**
```typescript
        } else if (isWallGame) {
          this.gameOverState.set({
            isVisible: true,
            title: 'Wall Game',
            message: 'That means no one win the game.',
            reason: 'WALL_EMPTY'
          });
          this.wallGameOver.set(true);
          // OLDCODE: previous wall-game manual extraction and table:wall-game emit
          // ...
          // this.phaser?.events.emit("table:wall-game", opponentHands);
          /* OLDCODE
          this.phaser?.events.emit("ui:wall-game-sound");
          OLDCODE */
          /* NEWCODE */
          this.phaser?.events.emit("ui:wall-game-sound");
          this.phaser?.events.emit("table:wall-game");
          /* NEWCODE */
        }
```

---

### 2. `src/app/module/business/game/phaser/scenes/scene.ts`

#### Snippet A: State tracking properties (~line 213)

**BEFORE:**
```typescript
  private readonly discardSlotOrder: number[] = [];
  private readonly calledBottomExposureTiles: Phaser.GameObjects.Image[] = [];
```

**AFTER:**
```typescript
  private readonly discardSlotOrder: number[] = [];
  private readonly calledBottomExposureTiles: Phaser.GameObjects.Image[] = [];
  /* NEWCODE */
  private isBottomHandRevealed: boolean = false;
  private readonly revealedBottomHandSprites: Phaser.GameObjects.Image[] = [];
  /* NEWCODE */
```

---

#### Snippet B: `revealBottomHandToExposure` implementation (~lines 8028-8068)

**BEFORE:**
```typescript
  // Reveals bottom seat hand tiles in bottom exposure tray when game finishes
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    // 2. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 3. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
      }
    }

    // 4. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }
```

**AFTER:**
```typescript
  // Reveals bottom seat hand tiles in bottom exposure tray when game finishes
  /* OLDCODE
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    // 2. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 3. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
      }
    }

    // 4. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }
  OLDCODE */
  /* NEWCODE */
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;
    this.isBottomHandRevealed = true;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    // 2. If revealed sprites were already created, ensure they are visible and attached
    if (this.revealedBottomHandSprites.length > 0) {
      for (const img of this.revealedBottomHandSprites) {
        if (img && img.active) {
          img.setVisible(true);
          if (!this.calledBottomExposureTiles.includes(img)) {
            this.calledBottomExposureTiles.push(img);
          }
        }
      }
      this.layoutCalledBottomExposureTiles();
      return;
    }

    // 3. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 4. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
        this.revealedBottomHandSprites.push(image);
      }
    }

    // 5. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }
  /* NEWCODE */
```

---

#### Snippet C: `renderExposuresSet` preservation (~line 5545)

**BEFORE:**
```typescript
    // Preserve any active uncommitted call tiles in NEED_EXPOSURE
    for (const img of this.calledBottomExposureTiles) {
      if (img.active && !orderedBottomTiles.includes(img)) {
        const entry = [...this.tileMap.entries()].find(([, r]) => r.image === img);
        if (entry && this.activeExposureBuildTileIds.includes(entry[0])) {
          img.setData("meld-index", bottomMeldIndex);
          orderedBottomTiles.push(img);
        }
      }
    }

    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);
```

**AFTER:**
```typescript
    // Preserve any active uncommitted call tiles in NEED_EXPOSURE
    for (const img of this.calledBottomExposureTiles) {
      if (img.active && !orderedBottomTiles.includes(img)) {
        const entry = [...this.tileMap.entries()].find(([, r]) => r.image === img);
        if (entry && this.activeExposureBuildTileIds.includes(entry[0])) {
          img.setData("meld-index", bottomMeldIndex);
          orderedBottomTiles.push(img);
        }
      }
    }

    /* NEWCODE */
    // Preserve revealed bottom hand tiles and ensure rack tiles stay hidden on Wall Game / Game Over
    if (this.isBottomHandRevealed) {
      for (const img of this.revealedBottomHandSprites) {
        if (img && img.active && !orderedBottomTiles.includes(img)) {
          orderedBottomTiles.push(img);
        }
      }
      for (const runtime of this.tileMap.values()) {
        if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
          runtime.image.setVisible(false);
        }
      }
    }
    /* NEWCODE */

    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);
```
