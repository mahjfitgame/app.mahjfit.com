# Before & After Plan: Remove Table Black Border and Add 2px Inset from All Sides (Exclude Mobile Portrait)

## 1. Context & User Goal
- **User Request:** "Okay now remove the table black border and make the 2 px space from all the side (exclude mobile portrait)"
- **Goal:**
  1. Remove the black outer border (`tableBorderDark = 0x0b1228`, mitred `#051630` / `#303845` borders) and the 3D perimeter shadow border from the table across all devices.
  2. Set a clean 2px margin/space (`tableOuterInset = 2`) on all 4 sides (top, bottom, left, right) for Desktop Landscape, Tablet Landscape, Tablet Portrait, and Mobile Landscape.
  3. Exclude Mobile Portrait (remains 0 inset / edge-to-edge).

---

## 2. Invariants & Rules
1. **Strictly DO NOT read or follow `todo/Frontend Development.txt`**.
2. **Strictly NEVER remove existing code**: Comment out existing code with `/* OLDCODE ... OLDCODE */` and wrap new code with `/* NEWCODE ... NEWCODE */`.
3. Code must be simple, clear, and easy to maintain by a 6-month developer.
4. Verify with `npx tsc -p tsconfig.app.json --noEmit`.

---

## 3. Analysis: Before vs. After

### Area 1: Remove Table Black Border (`src/app/module/business/game/phaser/scenes/scene.ts`)
#### Before:
- `borderSize` was calculated on desktop and tablet as `Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009))` (6-12px).
- A black border (`0x0b1228`) and mitred borders (`#051630` and `#303845`) were drawn around the table perimeter.
- An inward 3D perimeter shadow gradient was drawn into the felt.
- Felt dimensions were inset by `borderSize * 2`.

#### After:
- `borderSize = 0` for all devices.
- Black border drawing and 3D perimeter shadow border are removed (commented out).
- Felt spans the full table area (`feltX = table.x`, `feltY = table.y`, `feltWidth = table.width`, `feltHeight = table.height`).

---

### Area 2: 2px Space from All Sides (`src/app/module/business/game/phaser/layout/game.ts`)
#### Before:
- `computeDesktopLandscape`: `tableOuterInset = 0`, `y = safeTop`, `height = safeHeight`.
- `computeTabletPortrait`: `tableOuterInset = 0` or legacy inset.
- `computeTabletLandscape`: `tableOuterInset = 0` or legacy inset.
- `computeMobileLandscape`: `tableOuterInset = 0`.
- `computeMobilePortrait`: `tableOuterInset = 0`.

#### After:
- `computeDesktopLandscape`:
  - `tableOuterInset = 2`
  - `x = safeLeft + tableOuterInset`
  - `y = safeTop + tableOuterInset`
  - `width = safeWidth - tableOuterInset * 2`
  - `height = safeHeight - tableOuterInset * 2`
- `computeTabletLandscape`:
  - Same 2px inset on all 4 sides.
- `computeTabletPortrait`:
  - Same 2px inset on all 4 sides.
- `computeMobileLandscape`:
  - Same 2px inset on all 4 sides.
- `computeMobilePortrait`:
  - Excluded! Keeps `tableOuterInset = 0` (edge-to-edge).

---

## 4. Verification Plan
- Run `npx tsc -p tsconfig.app.json --noEmit` to verify type safety.
