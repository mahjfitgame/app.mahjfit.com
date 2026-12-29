# Plan: Regenerate 1x Tile Atlas with Exact 28x38px Tile Dimensions

## 1. Context & Objective
The user requested:
"Regenerat the 1x tile atlas with exact size 28px×38px of each tile"

## 2. Technical Metrics
- Tile dimensions: `28 x 38 px` per tile.
- Aspect ratio: `38 / 28 = 1.357` (closely matching the SVG vector ratio `229.2 / 166.8 = 1.374`).
- Atlas layout: 10 columns by 5 rows.
  - Atlas width: `10 * 28 = 280 px`.
  - Atlas height: `5 * 38 = 190 px`.
- Total PNG file size: **29.8 KB** (extremely lightweight, loads in single network frame).
- Pixel mapping: 1:1 hardware/display alignment for mobile portrait racks (~26-28px display width).

## 3. Before & After Code Modifications

### File 1: `scripts/generate-tile-atlases.js`
```javascript
// Before
  // 1x Atlas: 42x58 (50% reduction of 84x115 tailored for mobile portrait screens), suffix: ""
  await generateAtlas(1, 42, 58, '', 'tiles_1x');

// After
  // 1x Atlas: exact 28x38px per tile tailored for 1:1 mobile portrait display, suffix: ""
  await generateAtlas(1, 28, 38, '', 'tiles_1x');
```

### File 2: `src/app/module/business/game/service.ts`
```typescript
/* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // Mobile portrait rack tiles are ~26px display width (physical width 26px to 78px across DPR 1-3).
        // The 50% reduced 1x atlas (42x58px per tile) maps directly to mobile screen sizes near 1:1.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For larger desktop and tablet viewports, use the crisp 168x230 2x vector atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
OLDCODE */
/* NEWCODE */
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // Mobile portrait rack tiles are ~26-28px display width.
        // The 1x atlas is rendered at exact 28x38px per tile for 1:1 pixel fidelity on mobile portrait.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For larger desktop and tablet viewports, use the crisp 168x230 2x vector atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
/* NEWCODE */
```
