# Plan: Regenerate 1x Tile Atlas to 84x115px for 1:1 Retina OLED Mobile Display

## 1. Context & Objective
The user noted that 28x38px raster tiles appeared blurry because 28 pixels are insufficient to represent detailed Chinese characters and bird artwork without anti-aliasing smudges, and because modern mobile phone screens physically allocate ~84 hardware pixels (DPR = 3) to that slot.

Following the user's approval ("Okay process"), the 1x mobile atlas is restored to **84x115px** per tile, which directly maps 1:1 to the hardware subpixels on Retina mobile screens.

## 2. Technical Details
- Tile dimensions: `84 x 115 px` per tile.
- Aspect ratio: `115 / 84 = 1.369` (matching `tileAspect`).
- Sheet dimensions: `840 x 575 px` (10 columns $\times$ 5 rows).
- Total file size: **121 KB** (50 tiles in a single HTTP request).
- Resolution alignment:
  - On iPhone (DPR = 3, CSS width 28px): $28 \times 3 = 84$ physical hardware pixels. Texture is 84px $\rightarrow$ **Exact 1:1 hardware pixel mapping**.
  - On DPR = 2 phones: 84px downscaled to 56px ($0.66\times$ mild scale) $\rightarrow$ vector sharpness without aliasing.

## 3. Implementation Changes
- `scripts/generate-tile-atlases.js`: Updated 1x atlas generation to `84 x 115`.
- Regenerated `public/assets/game/tiles/svg-generated/tiles_1x.png` and `tiles_1x.json`.
- `src/app/module/business/game/service.ts`: Updated `selectTileAtlas` with `OLDCODE` / `NEWCODE`.
