# Before & After Plan: Mobile Portrait Option B - Tile Overlap (33px × 45px Tiles)

## 1. Problem Description & Goal

### User Request:
"Also apply the
Option B: Slight Overlap (5–6px) (Recommended)
Tiles overlap slightly on their right edge (like playing cards). Because numbers and suit icons are on the left, nothing is hidden.
~33px × 45px (~25% to 30% bigger!)"

### Goal & Implementation:
1. **Slight Tile Overlap (5px):** In mobile portrait, allow tiles in the rack to overlap by 5px on their right edge (like playing cards in hand).
2. **~25% to 30% Larger Tiles:** With a 5px overlap across 14 tiles ($13 \times 5 = 65\text{px}$ saved), each tile's dimensions expand from $\sim 26\text{px} \times 35\text{px}$ to **$\sim 33\text{px} \times 45\text{px}$** (over 60% more graphic area!).
3. **No Information Hidden:** In Mahjong tiles, all suit numbers, letters, and characters are aligned on the left. Overlapping the blank right 5px keeps 100% of the numbers, suits, and characters clearly visible.
4. **Layering / Z-Index Depth:** In `layoutRackTiles()`, set depth to `10 + index` (and `50 + index` when selected) so that each tile sits cleanly above the right edge of its predecessor.
5. **Desktop & Landscape Intact:** Overlap only applies when `isMobile && isPortrait` is true. Desktop, tablet, and mobile landscape remain non-overlapping.

---

## 2. Files to Modify
1. `src/app/module/business/game/phaser/layout/game.ts` (Calculate slot positions and tile size with 5px overlap in `computeTileLayout`)
2. `src/app/module/business/game/phaser/scenes/scene.ts` (Set progressive tile depth in `layoutRackTiles`)

---

## 3. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/game.ts`
**Location:** Inside `computeTileLayout()` (around lines 1820–1865)

#### BEFORE:
```typescript
    const fitByWidth = (rack.width - gap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    /* OLDCODE
    // A mobile-only reduction gives the rack tiles breathing room while
    // keeping their high-resolution atlas and tablet/desktop sizes unchanged.
    const mobileTileScale = isMobile ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    OLDCODE */
    /* NEWCODE */
    // In mobile portrait, use 1.0 full scale to maximize tile size to ~28.5px x 39px
    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    /* NEWCODE */
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
```

#### AFTER:
```typescript
    /* OLDCODE
    const fitByWidth = (rack.width - gap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
    OLDCODE */
    /* NEWCODE */
    // Option B: In mobile portrait, overlap tiles slightly (5px) to achieve ~33px x 45px tile size
    const overlap = (isMobile && isPortrait) ? 5 : 0;
    const fitByWidth = (rack.width - gap * (count - 1) + overlap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = (isMobile && isPortrait) ? -overlap : Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location:** Inside `layoutRackTiles()` (around lines 10260–10275)

#### BEFORE:
```typescript
      if (runtime.isDragging) {
        runtime.slotIndex = index;
        runtime.image.setDepth(100);
        runtime.image.setVisible(true);
        return;
      }

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
```

#### AFTER:
```typescript
      if (runtime.isDragging) {
        runtime.slotIndex = index;
        runtime.image.setDepth(100);
        runtime.image.setVisible(true);
        return;
      }

      /* OLDCODE
      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      OLDCODE */
      /* NEWCODE */
      // Layer overlapping tiles cleanly from left to right (selected tiles pop higher)
      runtime.image.setDepth(runtime.selected ? 50 + index : 10 + index);

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      /* NEWCODE */
```

---

## 4. Verification Checklist
1. **Mobile Portrait:** Open on phone. Confirm tiles are noticeably bigger ($\sim 33\text{px} \times 45\text{px}$) with a clean 5px overlap on the right edge.
2. **Number & Suit Visibility:** Verify all numbers and suit symbols remain 100% visible on the left side of every tile.
3. **Tile Selection:** Tap a tile to select it; verify it rises up cleanly in front of its neighbors.
4. **Desktop / Landscape:** Verify desktop and landscape racks are completely unaffected with 0 overlap.
5. **Build Check:** Run `npx tsc -p tsconfig.app.json --noEmit` to verify 0 compilation errors.
