# Before & After Plan: Mobile Portrait Option A - Full-Width Rack (~28.5px × 39px Tiles)

## 1. Problem Description & Goal

### User Request:
"In mobile device portrati we removed the border
Apply the - Option A: Full-Width Rack (Quick)
Remove the side table margins so the rack uses the entire screen width edge-to-edge.
So increase the tile size ~28.5px × 39px (~10% bigger)"

### Goal & Implementation:
1. **Full-Width Bottom Rack:** Set the bottom rack width to 100% of `tableOuter.width` (which now spans the full screen width from edge to edge without margins).
2. **Increase Tile Size to ~28.5px × 39px:** With the full width available across all 14 tiles ($393\text{px} \div 14 \approx 28.1\text{px}$ to $402\text{px} \div 14 \approx 28.7\text{px}$), each tile width expands to $\sim 28.5\text{px}$ and height expands to $\sim 39\text{px}$ ($28.5 \times 1.369 \approx 39\text{px}$).
3. **Keep 1.0 Mobile Portrait Scale:** Remove the `0.99` reduction in `computeTileLayout` for mobile portrait so the tiles utilize 100% of the available width.
4. **Preserve Other Screen Sizes:** Desktop, tablet, and mobile landscape layouts remain 100% untouched.

---

## 2. Files to Modify
1. `src/app/module/business/game/phaser/layout/game.ts`
   - In `computeMobilePortrait()`: set `bottomRack.x = tableOuter.x` and `bottomRack.width = tableOuter.width` (100% edge-to-edge).
   - In `computeTileLayout()`: set `mobileTileScale = 1` for mobile portrait.

---

## 3. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/game.ts`
**Location 1:** Inside `computeMobilePortrait()` (around lines 1407–1414)

#### BEFORE:
```typescript
    const bottomRack: Rect = {
      // A slightly wider phone-portrait rack lets adjacent tiles separate
      // without making the tile images smaller or leaving the table bounds.
      x: tableOuter.x + tableOuter.width * 0.010,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width * 0.980,
      height: rackHeight,
    };
```

#### AFTER:
```typescript
    /* OLDCODE
    const bottomRack: Rect = {
      // A slightly wider phone-portrait rack lets adjacent tiles separate
      // without making the tile images smaller or leaving the table bounds.
      x: tableOuter.x + tableOuter.width * 0.010,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width * 0.980,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Option A: Full-width rack spanning 100% of the screen width edge-to-edge
    const bottomRack: Rect = {
      x: tableOuter.x,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width,
      height: rackHeight,
    };
    /* NEWCODE */
```

---

**Location 2:** Inside `computeTileLayout()` (around lines 1820–1825)

#### BEFORE:
```typescript
    // A mobile-only reduction gives the rack tiles breathing room while
    // keeping their high-resolution atlas and tablet/desktop sizes unchanged.
    const mobileTileScale = isMobile ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
```

#### AFTER:
```typescript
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
```

---

## 4. Verification Checklist
1. **Mobile Portrait:** Open on phone. Confirm tiles span edge-to-edge across the screen and render noticeably larger ($\sim 28.5\text{px} \times 39\text{px}$).
2. **All 14 Tiles Visible:** Confirm all 14 tiles remain visible and touch/drag interactions work accurately.
3. **Mobile Landscape & Desktop:** Confirm desktop and landscape racks are completely unaffected.
4. **Build Check:** Run `npx tsc -p tsconfig.app.json --noEmit` to verify 0 errors.
