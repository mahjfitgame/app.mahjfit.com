# Plan: Fix Landscape Orientation Layout in Mobile Viewports

## 1. Context & Objective
The user confirmed:
> "Okay now tiles look very nice, clear and sharpen. But when we rotate the device it not show the proper full width table it show the porate layout in landscap, now how we handle this."

## 2. Root Cause Analysis
In `src/app/module/business/game/phaser/scenes/scene.ts`:
The recent `resize()` method contained:
```typescript
if (this.cachedCssWidth > 0 && width > this.cachedCssWidth * 1.5) {
  cssWidth = this.cachedCssWidth;
  cssHeight = this.cachedCssHeight;
}
```
When rotating from portrait ($393 \times 852$) to landscape ($852 \times 393$):
- `width` became $852$.
- `this.cachedCssWidth` was $393$.
- `852 > 393 * 1.5` ($852 > 589.5$) evaluated to **true**.
- As a result, `cssWidth` was forced back to $393$ and `cssHeight` was forced back to $852$.
- The device layout solver evaluated `height >= width` as true and returned `"phone-portrait"` instead of `"phone-landscape"`, locking the table to portrait mode even when held in landscape.

## 3. Implementation Steps
1. In `src/app/module/business/game/phaser/scenes/scene.ts`:
   - Replace the faulty `width > this.cachedCssWidth * 1.5` condition with accurate buffer-versus-CSS detection:
     Only divide by `renderDpr` when `width === this.scale.width && height === this.scale.height`.
   - Update `this.cachedCssWidth = cssWidth` and `this.cachedCssHeight = cssHeight` on every incoming `table:resize`.
   - Allow `getDeviceLayout(cssWidth, cssHeight)` to detect `orientation: "landscape"` and switch to `computeMobileLandscape()`.
2. Verify TypeScript compilation (`tsc --noEmit`).
3. Update `docs/ai/WORK_LOG.md`.
