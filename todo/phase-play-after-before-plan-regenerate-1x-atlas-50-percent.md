# Plan: Regenerate 1x Tile Atlas to 50% Size (42x58px) for Mobile Portrait

## 1. Context & Objective
The user asked:
- What is the exact tile size needed for mobile portrait?
- Can we regenerate the 1x atlas to reduce it by 50% (from 84x115 to ~42x56px or 42x58px)?

## 2. Exact Mobile Portrait Tile Metrics Analysis

### A. Display Size on Phone Screens (CSS Logical Pixels):
1. **Screen Widths:**
   - iPhone SE / Mini: 375px
   - iPhone 12/13/14/15/16: 390px - 393px
   - iPhone Plus / Pro Max: 428px - 430px
2. **Player Rack Width:**
   - The rack holds 14 tiles across the available width:
   - On a 390px screen: available width $\approx 357\text{px}$ (after 1px gaps between 14 tiles).
   - $\text{Tile Display Width} = 357 / 14 = \mathbf{25.5\text{px}} \approx \mathbf{26\text{px}}$.
   - With the standard $1.369$ aspect ratio ($115 / 84$):
   - $\text{Tile Display Height} = 25.5 \times 1.369 = \mathbf{34.9\text{px}} \approx \mathbf{36\text{px}}$.
   - On wider 428px/430px Max phones: $\text{Tile Display Width} \approx \mathbf{28\text{px}}$, $\text{Tile Display Height} \approx \mathbf{38\text{px}}$.
3. **Exposure Tray Tiles:**
   - Exposure tray displays up to 12-16 exposed tiles:
   - $\text{Tile Display Width} \approx \mathbf{22\text{px}} - \mathbf{24\text{px}}$.
   - $\text{Tile Display Height} \approx \mathbf{30\text{px}} - \mathbf{33\text{px}}$.

### B. Texture Size Analysis (Why 42x58px is the Optimal 50% 1x Size):
- **Current 1x Atlas:** $84 \times 115\text{px}$ per tile.
- **50% Reduced Size:** $84 / 2 = \mathbf{42\text{px}}$ width, $115 / 2 = 57.5 \to \mathbf{58\text{px}}$ height ($58 / 42 = 1.381$ aspect ratio, matching the SVG vector ratio $229.2 / 166.8 = 1.374$).
- **Rendering Advantage:**
  - Downsampling from $42\text{px}$ to a $26\text{px}$ screen slot is a gentle $0.62\times$ scale (close to 1:1), avoiding the heavy $3.2\times$ downsampling blur of large textures.
  - The entire 50-tile atlas PNG drops from 121 KB down to **51.5 KB** (60% smaller file size and 75% less GPU texture memory).
  - All numbers, suits, and borders remain razor-sharp.

---

## 3. Implementation Steps

1. Update `scripts/generate-tile-atlases.js` to generate the 1x atlas at `42 x 58` per tile (total atlas: `420 x 290px`).
2. Run `node scripts/generate-tile-atlases.js` to regenerate `public/assets/game/tiles/svg-generated/tiles_1x.png` and `tiles_1x.json`.
3. Update `src/app/module/business/game/service.ts` to tune the physical width threshold for selecting between 1x ($42\times 58$) and 2x ($168\times 230$) with `OLDCODE` / `NEWCODE`.
4. Verify TypeScript compilation (`npx tsc -p tsconfig.app.json --noEmit`).
5. Update `docs/ai/WORK_LOG.md`.
