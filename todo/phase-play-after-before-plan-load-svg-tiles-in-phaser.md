# Implementation Plan: Load High-Resolution SVG Tiles into Phaser (Retina & Mobile Portrait Sharpness)

## 1. Context & Objective
The user has added 50 vector SVG files into `public/assets/game/tiles/Tiles_svgs/`.
Following the **Immediate / Short-Term Pragmatic Path (Without Rewriting)**:
1. Load high-resolution SVG-generated PNGs directly into Phaser's texture manager at 2x/3x display size.
2. Keep canvas resolution matching `window.devicePixelRatio` exactly (no artificial DPR capping).
3. Ensure tiles are rendered at near 1:1 pixel ratios rather than downscaling 168px textures into 27px slots.

---

## 2. Technical Findings & Asset Analysis

### SVG Asset Verification (`public/assets/game/tiles/Tiles_svgs/`):
- 50 SVG files exist covering all suits, winds, dragons, flowers, and jokers:
  - `bam_1.svg` - `bam_9.svg`
  - `char_1.svg` - `char_9.svg`
  - `dot_1.svg` - `dot_9.svg`
  - `wind_e.svg`, `wind_s.svg`, `wind_w.svg`, `wind_n.svg`
  - `dragon_red.svg`, `dragon_green.svg`, `dragon_white.svg`
  - `flower_1.svg` - `flower_8.svg`
  - `joker_1.svg` - `joker_8.svg`
- Every file name matches the internal `GameService.assetBaseName(tile)` mapping exactly.

### Critical SVG ViewBox Finding:
- The SVG files are exported inside a `viewBox="0 0 256 256"` square artboard.
- The actual tile shell inside each SVG is defined as:
  - `transform="translate(44.45 13.4) scale(1.2)"` with `<symbol id="tile_shell" viewBox="0 0 139 191">`
  - Width: `139 * 1.2 = 166.8`
  - Height: `191 * 1.2 = 229.2`
  - Aspect ratio: `229.2 / 166.8 = 1.374` (matching the standard `115 / 84 = 1.369` Mahjong ratio).
- **Essential Requirement:** When converting/rasterizing these SVGs, the viewBox must be adjusted to `viewBox="44.45 13.4 166.8 229.2"`. Otherwise, each tile texture will contain 35% empty transparent padding on the sides, making the tiles look tiny and square.

---

## 3. Architecture & Implementation Steps

### Step 1: Atlas Generation Script (`scripts/generate-tile-atlases.js`)
We use `sharp` (already present in `package.json` dependencies) to build high-resolution, lossless PNG atlases:
1. **1x Atlas (`tiles_1x.png`, `tiles_1x.json`)**:
   - Tile dimensions: `84 x 115` (for 1x screens and mobile portrait near 1:1 density).
2. **2x Atlas (`tiles_2x.png`, `tiles_2x.json`)**:
   - Tile dimensions: `168 x 230` (for 2x Retina desktop, tablets, and mobile landscape).
3. **3x Atlas (`tiles_3x.png`, `tiles_3x.json`)**:
   - Tile dimensions: `252 x 345` (for 3x Super Retina OLED mobile screens like iPhone 14/15/16 Pro).

The script stitches all 50 tiles into a clean texture atlas and generates the exact JSON frame dictionary expected by Phaser (`this.load.atlas`).

### Step 2: Canvas Resolution & Device Pixel Ratio (`component.ts` & `scene.ts`)
- Canvas buffer size matches `window.innerWidth * window.devicePixelRatio` and `window.innerHeight * window.devicePixelRatio`.
- Camera zoom matches `window.devicePixelRatio`:
  ```ts
  this.cameras.main.setZoom(renderDpr);
  ```
- CSS canvas size is locked to `width: 100%`, `height: 100%`.
- This ensures 1 physical canvas buffer pixel per physical device subpixel, with zero browser compositor blur or bilinear scaling.

### Step 3: Atlas Selection Logic in `service.ts`
- Match the atlas to the physical pixels needed on screen:
  `physicalTileWidth = tileDisplayWidth * (window.devicePixelRatio || 1)`.
- If `physicalTileWidth <= 90`: use crisp 1x atlas (`84 x 115`) -> near 1:1 pixel mapping.
- If `physicalTileWidth > 90`: use high-res 2x atlas (`168 x 230`).
- Because textures are generated from pure vector SVGs without prior JPEG/lossy compression, edges and lines remain razor-sharp.

---

## 4. Before & After Code Modifications

### File 1: `scripts/generate-tile-atlases.js` (NEW FILE)
A Node.js script that rasterizes `public/assets/game/tiles/Tiles_svgs/*.svg` into:
- `public/assets/game/tiles/svg-generated/tiles_1x.png` + `.json`
- `public/assets/game/tiles/svg-generated/tiles_2x.png` + `.json`
- `public/assets/game/tiles/svg-generated/tiles_3x.png` + `.json`

### File 2: `src/app/module/business/game/const.ts`
```typescript
/* OLDCODE
export const TILE_ATLAS_1X_KEY = "mahjong-tiles-1x";
export const TILE_ATLAS_2X_KEY = "mahjong-tiles-2x";
OLDCODE */
/* NEWCODE */
export const TILE_ATLAS_1X_KEY = "mahjong-tiles-1x";
export const TILE_ATLAS_2X_KEY = "mahjong-tiles-2x";
export const TILE_ATLAS_3X_KEY = "mahjong-tiles-3x";
/* NEWCODE */
```

### File 3: `src/app/module/business/game/phaser/scenes/scene.ts`
Preload the newly generated vector-based atlases:
```typescript
/* OLDCODE
    if (!this.textures.exists(TILE_ATLAS_1X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.png",
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.json",
      );
    }
    if (!this.textures.exists(TILE_ATLAS_2X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        "assets/game/tiles/2xnew/tiles_2x.png",
        "assets/game/tiles/2xnew/tiles_2x.json",
      );
    }
OLDCODE */
/* NEWCODE */
    if (!this.textures.exists(TILE_ATLAS_1X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/svg-generated/tiles_1x.png",
        "assets/game/tiles/svg-generated/tiles_1x.json",
      );
    }
    if (!this.textures.exists(TILE_ATLAS_2X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        "assets/game/tiles/svg-generated/tiles_2x.png",
        "assets/game/tiles/svg-generated/tiles_2x.json",
      );
    }
/* NEWCODE */
```

### File 4: `src/app/module/business/game/service.ts`
Update `selectTileAtlas` to dynamically choose the optimal atlas matching physical device subpixels:
```typescript
/* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        if (this.isMobilePortrait() || (tileDisplayWidth > 0 && tileDisplayWidth <= 35)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
OLDCODE */
/* NEWCODE */
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
        const physicalWidth = (tileDisplayWidth > 0 ? tileDisplayWidth : 33) * dpr;

        // Use 1x atlas when physical display width is near 84px (near 1:1 pixel ratio)
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Use 2x high-resolution atlas for Retina screens (168x230 physical pixels)
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
/* NEWCODE */
```
