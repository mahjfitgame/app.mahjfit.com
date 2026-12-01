# Before & After Plan: Exposure Panel Gaps Across All Layouts

## 1. Requirement & Architecture Analysis

### User Request:
> *Need small adjustment in exposure need some space (Gap) between the exposure.*
> *We have two type of layout for exposure panel. In mobile we have full width exposure panel top and bottom and adjust the side exposure (left and right) between that exposure and in some device its opposite.*
> *Space between the side exposure and top and bottom exposure need to adjust size (width) of top and bottom exposure, where side exposure (Left and right) have full height.*
> *Need to adjust the size (height) of side exposure (left and right), where top and bottom exposure have full width.*
> *This should work proper in all devices so adjust the code accordingly.*
> *Do not change in the code, first do analyses.*

### Layout Analysis:

The game engine implements two layout patterns across its 5 device modes:

#### Pattern A: Side Exposure Full Height (Top & Bottom Fit Between Them)
- **Applicable Modes:**
  1. `computeDesktopLandscape`
  2. `computeTabletPortrait`
  3. `computeTabletLandscape`
  4. `computeMobileLandscape`
- **Current Behavior:**
  - `leftExposure` and `rightExposure` run the full height from `tableOuter.y` down to `bottomRack.y`.
  - `topExposure` and `bottomExposure` touch `leftExposure` and `rightExposure` directly with **0px gap**:
    - `x: leftExposure.x + leftExposure.width`
    - `width: rightExposure.x - (leftExposure.x + leftExposure.width)`
- **Solution:**
  - Create a responsive gap between the side exposure rails and the top/bottom exposure trays.
  - Adjust the **width** and starting **X** of `topExposure` and `bottomExposure`:
    - `gap = this.exposurePanelGap(tableOuter)`
    - `x: leftExposure.x + leftExposure.width + gap`
    - `width: Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - gap * 2)`

#### Pattern B: Top & Bottom Exposure Full Width (Side Exposures Fit Between Them)
- **Applicable Mode:**
  1. `computeMobilePortrait`
- **Current Behavior:**
  - `topExposure` and `bottomExposure` span the full width of the table (`tableOuter.width`).
  - `leftExposure` and `rightExposure` touch `topExposure` and `bottomExposure` directly with **0px gap**:
    - `sideExposureY = topExposure.y + topExposure.height`
    - `sideExposureHeight = bottomExposure.y - sideExposureY`
- **Solution:**
  - Create a responsive gap between the top/bottom exposure trays and the side rails.
  - Adjust the **height** and starting **Y** of `leftExposure` and `rightExposure`:
    - `gap = this.exposurePanelGap(tableOuter, true)`
    - `sideExposureY = topExposure.y + topExposure.height + gap`
    - `sideExposureHeight = Math.max(1, bottomExposure.y - gap - sideExposureY)`

---

## 2. Responsive Gap Calculation Helper

In `PhaserLayoutGame`:
```typescript
/** Keeps a clean, responsive space (gap) between adjacent exposure panels. */
private exposurePanelGap(table: Rect, isMobilePortrait = false): number {
  if (isMobilePortrait) {
    // In mobile portrait, vertical gap between horizontal exposures and side rails
    return this.clamp(Math.round(table.height * 0.010), 6, 12);
  }
  // In landscape / tablet modes, horizontal gap between side rails and top/bottom exposures
  return this.clamp(Math.round(table.width * 0.008), 6, 14);
}
```

---

## 3. Detailed Before & After Code Snippets

### File: `src/app/module/business/game/phaser/layout/game.ts`

---

#### 1. `computeDesktopLandscape` (lines ~315–338)

##### BEFORE:
```typescript
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));

    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = topExposureHeight;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
```

##### AFTER:
```typescript
    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));

    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = topExposureHeight;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);

    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = topExposureHeight;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

#### 2. `computeTabletPortrait` (lines ~614–633)

##### BEFORE:
```typescript
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
```

##### AFTER:
```typescript
    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

#### 3. `computeTabletLandscape` (lines ~948–967)

##### BEFORE:
```typescript
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
```

##### AFTER:
```typescript
    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

#### 4. `computeMobileLandscape` (lines ~1276–1295)

##### BEFORE:
```typescript
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
```

##### AFTER:
```typescript
    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

#### 5. `computeMobilePortrait` (lines ~1679–1696)

##### BEFORE:
```typescript
    const sideExposureWidth = exposureThickness;
    const sideExposureY = topExposure.y + topExposure.height;
    const sideExposureHeight = Math.max(1, bottomExposure.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
```

##### AFTER:
```typescript
    /* OLDCODE
    const sideExposureWidth = exposureThickness;
    const sideExposureY = topExposure.y + topExposure.height;
    const sideExposureHeight = Math.max(1, bottomExposure.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter, true);
    const sideExposureWidth = exposureThickness;
    const sideExposureY = topExposure.y + topExposure.height + exposureGap;
    const sideExposureHeight = Math.max(1, bottomExposure.y - exposureGap - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */
```

---

## 4. Verification & Consistency Checks

1. **Center Alignment:**
   - In Pattern A: `topExposure.x = leftExposure.x + leftExposure.width + gap` and `width = available - 2 * gap`. The horizontal center `x + width / 2` remains identical to the table center! `topLabel` and bottom `username` remain perfectly centered.
   - In Pattern B: `sideExposureY = topExposure.y + topExposure.height + gap` and `height = available - 2 * gap`. The vertical center `y + height / 2` remains identical! `leftLabel` and `rightLabel` remain perfectly centered.
2. **Discard Area:**
   - Not affected because `discardArea` uses the outer bounds of `leftExposure` (inner edge) and `topExposure` (bottom edge), which are unchanged.
3. **Tile Scrolling & Interaction:**
   - Automatically adapts since all scroll boundaries and hit-tests use `layout.topExposure.width` and `layout.leftExposure.height`.
