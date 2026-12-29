# Phase Play — After / Before Plan: Dynamic Joker Swap Tile Scale on Mobile

## Problem Summary
When swapping a Joker between the bottom player's own rack and exposure (`from_seat === "bottom"` and `to_seat === "bottom"`) on a real mobile device (e.g., iPhone 16 Pro with high DPR):
1. `jokerKey` / `jokerFrame` is resolved at `50 * dpr` (selecting the `2x` atlas), while `oldJokerPos.scale` came from `bottomJokerImg.scaleX`.
2. `destJokerPos.scale` is hardcoded to `1` (`{ x: slot.x, y: slot.y, scale: 1 }`).
3. During the flight animation, `jokerClone` scales to `1` (the full unscaled `2x` atlas frame width), appearing much larger than the rack tile before snapping down to `setDisplaySize(tileWidth, tileHeight)` at `onComplete`.

## Plan
- Keep all existing logic (`rackOrder`, `tileMap`, `calledBottomExposureTiles`, opponent swaps, and `animation.ts`) untouched.
- After `jokerClone` is created in `handleJokerExchange()` inside `src/app/module/business/game/phaser/scenes/scene.ts`, compute both the start scale (when `to_seat === "bottom"`) and destination scale (when `from_seat === "bottom"`) dynamically from the actual display tile widths.
- Keep the code simple, readable, and wrapped with `OLDCODE` / `NEWCODE` comments.

---

## File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

### Before (around lines 11630–11634)
```ts
    const naturalClone = this.add.image(oldNaturalPos.x, oldNaturalPos.y, naturalKey, naturalFrame)
      .setScale(oldNaturalPos.scale).setDepth(150);
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);
```

### After
```ts
    const naturalClone = this.add.image(oldNaturalPos.x, oldNaturalPos.y, naturalKey, naturalFrame)
      .setScale(oldNaturalPos.scale).setDepth(150);
    /* OLDCODE
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);
    OLDCODE */
    /* NEWCODE */
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);

    // Match jokerClone start and end scales to the actual tile sizes on screen (works for 1x/2x atlases and all devices)
    if (jokerClone.width > 0) {
      if (to_seat === "bottom" && foundJokerInExposure) {
        const exposureTileWidth = this.calledBottomExposureTileSize().width;
        jokerClone.setScale(exposureTileWidth / jokerClone.width);
      }
      if (from_seat === "bottom") {
        const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
        destJokerPos = {
          x: destJokerPos.x,
          y: destJokerPos.y,
          scale: rackTileWidth / jokerClone.width,
        };
      }
    }
    /* NEWCODE */
```

---

## Verification Checklist
- [ ] Run `tsc -p tsconfig.app.json --noEmit` with zero errors.
- [ ] Test same-seat Joker swap (bottom rack ↔ bottom exposure) on desktop and real iPhone 16 Pro (both double-tap and drag-and-drop).
- [ ] Confirm opponent Joker swaps (`from_seat !== "bottom"` or `to_seat !== "bottom"`) behave identically to before.
