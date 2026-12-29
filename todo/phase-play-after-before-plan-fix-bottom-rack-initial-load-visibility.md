# Before & After Plan: Fix Bottom Rack Tile Visibility on Game Board Load

## 1. Problem Description & Root Cause

### The Problem
Sometimes when loading or refreshing the game, the game board loads completely, but the bottom rack tiles are not visible. If the user clicks the "Sort" button, the tiles suddenly appear.

### The Root Cause
1. **Asynchronous Race Condition Between `allTiles:set` and `rack:set`**:
   - On initial game load, the `allTiles` catalogue is fetched from the backend server via GraphQL (`startGame()` / `publicStart`). This takes 100–300ms.
   - Meanwhile, the player's hand (`rack:set`) is often available immediately from the cached session or initial WebSocket message.
   - When `rack:set` arrives first, Phaser calls `reconcileRackTiles()` to build the tiles.
   - In `reconcileRackTiles()`, it looks up the tile texture from `this.allTiles[tile.tile_id!]`.
   - Because `this.allTiles` is still empty (`{}`), the texture frame key resolves to `".png"`.
   - Phaser checks `this.textures.get(atlasKey).has(".png")`, which is `false`.
   - Phaser logs `[TILE FRAME MISSING]` and executes `continue;`, skipping every tile. **Zero tiles are created.**
   - 200ms later, the server response arrives, and Angular emits `allTiles:set`.
   - In `scene.ts:setAllTiles()`:
     ```typescript
     private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
       this.allTiles = allTiles;
       if (this.latestExposures) {
         this.handleExposuresSet(this.latestExposures);
       }
     }
     ```
     `setAllTiles` **never rebuilt the rack tiles**! It only updated exposures.
   - Since the hand data hasn't changed on the server, `rack:set` never fired again. The bottom rack remained empty until the user clicked "Sort" (which manually forces `rack:set`).

2. **Atlases Loaded Dynamically in `setRack()` Instead of `preload()`**:
   - `TILE_ATLAS_1X_KEY` and `TILE_ATLAS_2X_KEY` were not included in Phaser's standard `preload()` method.
   - They were queued dynamically on demand inside `setRack()`, creating an unnecessary asynchronous loader delay on the first rack build.

3. **Zero-Width Bounds Culling in `layoutRackTiles()`**:
   - If the canvas bounds are briefly `0` while DOM styles initialize, `bounds.width` evaluates to `0`, setting `runtime.image.setVisible(false)` for all tiles.

---

## 2. The Simple, Clean Solution (Single File: `scene.ts`)

We solve this cleanly in `src/app/module/business/game/phaser/scenes/scene.ts`:

1. **In `setAllTiles`**:
   When `allTiles` arrives, if `this.rackTiles.length > 0`, call `this.reconcileRackTiles(false)` so rack tiles are built immediately.
2. **In `preload`**:
   Preload `TILE_ATLAS_1X_KEY` and `TILE_ATLAS_2X_KEY` so textures are 100% ready before `create()` runs.
3. **In `layoutRackTiles`**:
   Guard the visibility check so that if `bounds.width <= 0` (unmeasured initial frame), tiles are not hidden.

---

## 3. Before & After Code Snippets (`src/app/module/business/game/phaser/scenes/scene.ts`)

### Snippet 1: `setAllTiles` (around line 1726)

**BEFORE:**
```typescript
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;
    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;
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
  }
  /* NEWCODE */
```

---

### Snippet 2: `preload` (around line 1086)

**BEFORE:**
```typescript
    this.load.image(ICON_HELP_NORMAL, "assets/game/icons/icon_help_default.png");
    this.load.image(ICON_HELP_HOVER, "assets/game/icons/icon_help_hover.png");
    this.load.image(ICON_HELP_PRESSED, "assets/game/icons/icon_help_pressed.png");
  }
```

**AFTER:**
```typescript
    this.load.image(ICON_HELP_NORMAL, "assets/game/icons/icon_help_default.png");
    this.load.image(ICON_HELP_HOVER, "assets/game/icons/icon_help_hover.png");
    this.load.image(ICON_HELP_PRESSED, "assets/game/icons/icon_help_pressed.png");

    /* NEWCODE */
    // Preload tile atlases so textures are ready immediately when scene creates
    if (!this.textures.exists(TILE_ATLAS_1X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/84x115/tiles_84x115.png",
        "assets/game/tiles/84x115/tiles_84x115.json",
      );
    }
    if (!this.textures.exists(TILE_ATLAS_2X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        "assets/game/tiles/2xnew/tiles_2x.png",
        "assets/game/tiles/2xnew/tiles_2x.json",
      );
    }
    /* NEWCODE */
  }
```

---

### Snippet 3: `layoutRackTiles` (around line 10717)

**BEFORE:**
```typescript
      const bounds = this.getRackBounds();
      const halfW = tileWidth / 2;
      runtime.image.setVisible(
        targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width
      );
```

**AFTER:**
```typescript
      const bounds = this.getRackBounds();
      const halfW = tileWidth / 2;
      /* OLDCODE
      runtime.image.setVisible(
        targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width
      );
      OLDCODE */
      /* NEWCODE */
      // If rack bounds width is 0 (layout not measured yet), keep visible rather than hiding
      const isVisible = bounds.width <= 0 || (targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width);
      runtime.image.setVisible(isVisible);
      /* NEWCODE */
```

---

## 4. Safety & Verification

- **Maintainability**: Very simple, straightforward logic. Any developer with 6 months of experience can understand: "When tile definitions arrive, if we have rack tiles, build them."
- **Non-breaking**: Does not change any tile ordering, drag-and-drop, pass logic, animations, or networking.
- **Rule Adherence**: Preserves strict `/* OLDCODE */` / `/* NEWCODE */` formatting with zero code deletions, and avoids touching `todo/Frontend Development.txt`.
