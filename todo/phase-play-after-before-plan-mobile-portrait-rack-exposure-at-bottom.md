# Implementation Plan: Anchor Rack and Exposure to Bottom in Mobile Portrait

## 1. Problem Description & Objective

### Identified Problem:
In mobile portrait, the bottom player's rack and exposure tray are currently floating high above the bottom of the screen with excessive empty space below them. This occurred because:
1. `tableOuter.height` was restricted to `safeHeight` (`height - safeTop - safeBottom`), leaving the bottom 34px as empty blue page gutter.
2. `rackHeight` was set to `120px` (a temporary test value), ballooning the rack box and pushing `bottomExposure` up into the middle of the screen.
3. `bottomRackBottomInset` added extra padding.
4. `tablePaddingTop` (10–14px) added a wide gap between `bottomExposure` and `bottomRack`.

### Objective:
- Move the bottom rack directly to the bottom of the screen in mobile portrait (with just enough margin to comfortably clear the mobile home indicator).
- Position `bottomExposure` snugly directly above `bottomRack` (with a compact 3px gap).
- Re-tighten `rackHeight` to `58px` to wrap the tiles cleanly.
- Allow `tableOuter` in mobile portrait to extend to the bottom edge (`height - safeTop`), eliminating the dead blue gutter at the bottom.
- Free up ~140px of vertical space in the center for the discard area.

---

## 2. File: `src/app/module/business/game/phaser/layout/game.ts`

### Target Location 1: `tableOuter` in `computeMobilePortrait`
Lines 1378–1386 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    // Remove outer table border insets on mobile portrait so the table spans edge-to-edge
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
```

#### AFTER
```typescript
    /* OLDCODE
    // Remove outer table border insets on mobile portrait so the table spans edge-to-edge
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Remove outer table border insets and extend table to bottom edge so felt spans full screen
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: Math.max(1, height - safeTop),
    };
    /* NEWCODE */
```

---

### Target Location 2: `rackHeight` and `bottomRack` in `computeMobilePortrait`
Lines 1405–1440 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    /* NEWCODE */
    // Temporary testing: expand rack height to 120px to fit the exact 115px atlas tile height
    const rackHeight = 120;
    const bottomRackBottomInset = Math.max(
      4,
      this.tableEdgeInset(tableOuter) - 4,
    );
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
    /* OLDCODE
    // Option A: Full-width rack spanning 100% of the screen width edge-to-edge
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight
    }
    OLDCODE */
    /* NEWCODE */
    // Slight side breathing room (6px) at the start and end of the mobile portrait rack
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };
    /* NEWCODE */
```

#### AFTER
```typescript
    /* OLDCODE
    // Temporary testing: expand rack height to 120px to fit the exact 115px atlas tile height
    const rackHeight = 120;
    const bottomRackBottomInset = Math.max(
      4,
      this.tableEdgeInset(tableOuter) - 4,
    );
    // Slight side breathing room (6px) at the start and end of the mobile portrait rack
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = this.clamp(safeHeight * 0.076, 52, 60);
    // Small bottom margin clearing the mobile home bar (10-12px on iOS, 4px on Android/web)
    const bottomRackBottomInset = Math.max(4, Math.round(safeBottom * 0.35));
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };
    /* NEWCODE */
```

---

### Target Location 3: `bottomExposure` in `computeMobilePortrait`
Lines 1523–1528 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePaddingTop,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
```

#### AFTER
```typescript
    /* OLDCODE
    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePaddingTop,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Position bottom exposure snugly directly above the bottom rack with a compact 3px gap
    const rackToExposureGap = 3;
    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - rackToExposureGap,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

## 3. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to verify zero errors.
2. **Invariant Verification**:
   - All old code preserved in `OLDCODE`, all new code wrapped in `NEWCODE`, zero code deletions.
3. **Visual Verification**:
   - In mobile portrait: `bottomRack` sits directly near the bottom edge.
   - `bottomExposure` sits immediately above `bottomRack` with a tight 3px gap.
   - Discard area center has significantly more vertical space.
   - Desktop and landscape viewports remain completely unaffected.
