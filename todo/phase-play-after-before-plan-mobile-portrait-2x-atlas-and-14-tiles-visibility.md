# Before & After Plan: Mobile Portrait 2x Atlas & 14 Tiles Visibility

## 1. Problem Description & Root Cause Analysis

### Identified Problem 1: Portrait Tiles are Blurry (Landscape is Sharp)
- **Why Landscape is sharp:** In mobile landscape (`width = 852, height = 393`), `isMobilePortraitOnly()` evaluated to `false`, causing `selectTileAtlas()` to select the **`2x` atlas (`tiles_2x.png` / `tiles_2x.json`)** with `168x230` tile frames. The high pixel density of the 2x asset keeps lines, Chinese characters, and suits crisp on high-DPI (Retina) mobile screens.
- **Why Portrait was blurry:** In portrait mode (`width = 393, height = 852`), it was restricted to the `1x` atlas (`tiles_84x115`). On modern 2x/3x Retina screens, the 84px source texture lacks the extra pixel density needed when drawn on canvas, appearing soft and fuzzy.
- **Solution:** Allow Mobile Portrait to use the `2x` atlas (`TILE_ATLAS_2X_KEY`, suffix `"@2x"`) so that Portrait achieves the exact same visual sharpness and clarity as Landscape.

### Identified Problem 2: Only 13 Tiles Show in Portrait (14th Tile Missing)
- **Root Cause:**
  In `src/app/module/business/game/phaser/scenes/scene.ts` lines 3281–3285 (`getRackBounds`):
  ```typescript
  if (isMobilePortrait) {
    inset = this.layout.bottomTileLayout.width * 0.8;
  }
  return {
    x: rack.x + inset,
    width: Math.max(1, rack.width - inset * 2)
  };
  ```
  This code artificially subtracted `1.6 * tileWidth` from the visible rack boundaries on mobile portrait.
  Then in `layoutRackTiles` (lines 10152–10156):
  ```typescript
  const bounds = this.getRackBounds();
  const halfW = tileWidth / 2;
  runtime.image.setVisible(
    targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width
  );
  ```
  Because `bounds.width` was artificially narrowed, the 14th tile was pushed outside `bounds.x + bounds.width`. Phaser evaluated this as `false` and explicitly called `setVisible(false)` on the 14th tile.
- **Solution:**
  Remove the artificial `0.8 * tileWidth` inset in `getRackBounds()` so that `bounds.x` and `bounds.width` use the full rack area. All 14 tiles will remain visible and centered in the rack.

---

## 2. Expected Behavior
1. **Visual Clarity:** Mobile portrait renders tiles using the `2x` atlas (`tiles_2x`), looking just as sharp, clear, and high-resolution as mobile landscape.
2. **Tile Count:** All 14 tiles are fully visible and centered on the rack in portrait mode (no hidden or missing 14th tile).
3. **Proportions:** The aspect ratio remains the authentic $1.369$ ($230/168 = 115/84$), eliminating vertical stretching.

---

## 3. Files to Modify
1. `src/app/module/business/game/service.ts`
2. `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/service.ts`
**Location:** Inside `selectTileAtlas()` (around lines 180–195)

#### BEFORE:
```typescript
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
```

#### AFTER:
```typescript
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Use high-resolution 2x atlas across all devices (mobile portrait, landscape, tablet, desktop)
        // for crisp lines, sharp text, and high visual clarity on Retina/OLED screens.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location:** Inside `getRackBounds()` (around lines 3278–3290)

#### BEFORE:
```typescript
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;
    let inset = 0;
    if (isMobilePortrait) {
      inset = this.layout.bottomTileLayout.width * 0.8;
    }
    return {
      x: rack.x + inset,
      width: Math.max(1, rack.width - inset * 2)
    };
  }
```

#### AFTER:
```typescript
  /* OLDCODE
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;
    let inset = 0;
    if (isMobilePortrait) {
      inset = this.layout.bottomTileLayout.width * 0.8;
    }
    return {
      x: rack.x + inset,
      width: Math.max(1, rack.width - inset * 2)
    };
  }
  OLDCODE */
  /* NEWCODE */
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    // Use full rack width so all 14 tiles fit and remain visible in mobile portrait
    return {
      x: rack.x,
      width: rack.width
    };
  }
  /* NEWCODE */
```

---

## 5. Verification Plan
1. **Compilation Check:**
   - Run `npx tsc -p tsconfig.app.json --noEmit` to ensure 0 TypeScript errors.
2. **Visual Check in Mobile Portrait (e.g., iPhone 16 / 393 x 852):**
   - Confirm all **14 tiles** are visible on the rack without any tile hidden or clipped.
   - Confirm tile artwork, suit shapes, and character numbers are sharp, crisp, and clear (matching landscape).
3. **Visual Check in Mobile Landscape (e.g., 852 x 393):**
   - Confirm landscape continues rendering all 14 tiles clearly with 0 regressions.

