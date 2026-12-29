# Before & After Plan: Mobile Portrait Rack Side Padding (Breathing Room at Start & End)

## 1. Problem Description & Goal

### User Request:
"Need slight space from the start and end of the rack in mobile portrait"

### Goal & Implementation:
1. **Breathing Room at Start and End:** Add a slight horizontal inset (`rackSidePadding = 6px`) to the left and right ends of the bottom rack on mobile portrait so tiles do not touch the screen glass edge.
2. **Proportional Tile Fit:** With `rackSidePadding = 6px` ($12\text{px}$ total horizontal padding), the 14 overlapping tiles remain large and legible ($\sim 32\text{px} \times 44\text{px}$) while being neatly centered with elegant margins.
3. **Automatic Bounds Alignment:** `getRackBounds()` in `scene.ts` reads `layout.bottomRack.x` and `layout.bottomRack.width`, so tile visibility and clipping bounds automatically adapt with zero extra changes.
4. **Desktop & Landscape Intact:** Desktop, tablet, and mobile landscape layouts are completely unaffected.

---

## 2. Files to Modify
1. `src/app/module/business/game/phaser/layout/game.ts` (Add `rackSidePadding = 6px` to `bottomRack` in `computeMobilePortrait`)

---

## 3. Detailed Before & After Code Snippets

### File: `src/app/module/business/game/phaser/layout/game.ts`
**Location:** Inside `computeMobilePortrait()` (around lines 1417–1425)

#### BEFORE:
```typescript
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

#### AFTER:
```typescript
    /* OLDCODE
    // Option A: Full-width rack spanning 100% of the screen width edge-to-edge
    const bottomRack: Rect = {
      x: tableOuter.x,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Add slight space (6px padding) from the start and end of the rack on mobile portrait
    const rackSidePadding = 6;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };
    /* NEWCODE */
```

---

## 4. Verification Checklist
1. **Mobile Portrait:** Open on phone. Confirm a neat 6px breathing margin exists between the screen edges and the first/last tiles in the rack.
2. **All 14 Tiles Visible:** Confirm all 14 tiles fit neatly inside the padded rack and remain 100% visible and interactive.
3. **Mobile Landscape & Desktop:** Verify desktop, tablet, and mobile landscape racks remain completely unaffected.
4. **Build Check:** Run `npx tsc -p tsconfig.app.json --noEmit` to verify 0 errors.
