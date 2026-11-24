# Implementation Plan: Match Bottom Spacing to Top Exposure in Mobile Portrait

## 1. Overview & Objective
In mobile portrait, the top exposure is placed with a small, clean space from the top of the table/screen (`tablePaddingTop` ~8px).

The user requested:
> *"Still need at bottom same like top exposure we just need small space in the moebile portarait"*

To make the bottom match the top exposure:
1. Set the bottom margin below the rack to the exact same small space (`tablePaddingTop` ~8px) instead of the larger home-bar inset + floating padding.
2. Tighten `rackHeight` to `48px` so it snugly hugs the ~39px portrait tiles without leaving empty space inside the rack.
3. Center the tiles vertically within `bottomRack` in mobile portrait (`rack.y + rack.height / 2`).
4. Keep `bottomExposure` snugly positioned directly above `bottomRack` with a 3px gap.
5. This mirrors the top exposure's small 8px top margin with an identical small 8px bottom margin.

---

## 2. File: `src/app/module/business/game/phaser/layout/game.ts`

### Target Location 1: `rackHeight` and `bottomRackBottomInset`
Lines 1423–1428 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = this.clamp(safeHeight * 0.076, 52, 60);
    // Small bottom margin clearing the mobile home bar (10-12px on iOS, 4px on Android/web)
    const bottomRackBottomInset = Math.max(4, Math.round(safeBottom * 0.35));
```

#### AFTER
```typescript
    /* OLDCODE
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = this.clamp(safeHeight * 0.076, 52, 60);
    // Small bottom margin clearing the mobile home bar (10-12px on iOS, 4px on Android/web)
    const bottomRackBottomInset = Math.max(4, Math.round(safeBottom * 0.35));
    OLDCODE */
    /* NEWCODE */
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = 48;
    // Match the exact same small space at the bottom as top exposure (tablePaddingTop, ~8px)
    const bottomRackBottomInset = tablePaddingTop;
    /* NEWCODE */
```

---

### Target Location 2: Vertical Tile Alignment in `computeTileLayout`
Lines 1902–1904 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;
```

#### AFTER
```typescript
    /* OLDCODE
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;
    OLDCODE */
    /* NEWCODE */
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    // In mobile portrait, center tiles vertically inside the rack so they sit close to the bottom
    const y = (isMobile && isPortrait)
      ? rack.y + rack.height / 2
      : rack.y + rackTopPadding + tileHeight / 2;
    /* NEWCODE */
```

---

## 3. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to verify zero errors.
2. **Invariant Verification**:
   - All old code preserved inside `OLDCODE`, all new code wrapped in `NEWCODE`, zero code deletions.
3. **Visual Alignment Verification**:
   - In mobile portrait: Bottom space below the rack equals top space above `topExposure` (~8px).
   - Bottom exposure sits directly above the rack with a 3px gap.
   - Desktop and landscape layouts remain 100% untouched.
