# Before & After Plan: Mobile Landscape Layout & Exposure Size Tuning

## 1. Problem Description & Objectives

### User Request:
> "I think in mobile landscap device we have to reduce the gap between the top exposure and table, so it also reduce the space between the bottom rack and tanble.
> Also need to recude the gap between the bottom exposure and rack.
> Also I think we have reduce the all exosire size, for top and bottom height should be reduce and for left and right horizontal width should be reduce. Might this changes effect on tile size as well becuase when we move tile to the exposure then it will be properly placed in the exposure.
> In exposure we sllight reduce the player lable size as well.
> So we get the proper discard area.
> Do not change in the code first do proper analyes and give the after before code"

---

## 2. Technical Analysis & Solution Details

### A. Reducing Gaps Around Table & Racks
1. **Top Exposure Gap to Table Top:**
   - **Current:** `y: tableOuter.y + tablePadTop` where `tablePadTop = 12px–16px`. Combined with iOS safe area (~10px), the top exposure is pushed ~24px down from the top edge.
   - **Proposed:** Use `mobileTopExposureGap = 4px`. `topExposure.y = tableOuter.y + 4px`. Moves the top exposure up by ~10px–12px.
2. **Bottom Rack Gap to Table Bottom:**
   - **Current:** `mobileRackBottomInset = Math.max(4, tablePadBottom - 4)` (~8px–10px inset from bottom safe area).
   - **Proposed:** Set `mobileRackBottomInset = 3px`. Moves the player rack ~6px–8px closer to the bottom edge.
3. **Gap Between Bottom Exposure and Bottom Rack:**
   - **Current:** `y: bottomRack.y - bottomExposureHeight - tablePadX` where `tablePadX` adds an extra 12px–16px empty gap.
   - **Proposed:** Use a compact `mobileRackExposureGap = 4px`. `bottomExposure.y = bottomRack.y - bottomExposureHeight - 4px`. Moves the bottom exposure down by ~10px–12px.

### B. Reducing Exposure Tray Thickness & Auto-Scaling Tiles
1. **Exposure Thickness:**
   - **Current:** Calculated to fit a full rack-tile height (`~50px` tile height &rarr; `~70px` exposure thickness). Top, bottom, left, and right exposures take ~70px each, crowding out the discard area.
   - **Proposed:** Target exposure tile height at ~72% of rack tile height (`~30px`–`32px`). This brings `exposureThickness` and `bottomExposureThickness` down from **~70px to ~46px** (~24px thinner).
2. **Tile Placement in Exposure:**
   - `scene.ts` dynamically calculates exposure tile size using:
     `contentThickness = thickness * (1 - lipRatio - nameStripRatio)`
     `height = Math.round(contentThickness - 2)` (or `- 4` for bottom)
   - When exposure thickness drops to ~46px, exposure tiles **automatically scale down** to ~21px x 30px and land centered in the tray without overflowing or touching the name strip or lip.
3. **Overall Gain for Discard Area:**
   - **Vertical Height Gained:** ~12px (top gap) + ~24px (top exposure height) + ~24px (bottom exposure height) + ~16px (bottom exposure move down) = **~76px extra vertical height** (an increase of over 65%!).
   - **Horizontal Width Gained:** ~24px (left exposure) + ~24px (right exposure) = **~48px extra width**.

### C. Reducing Player Label Font Size in Exposures
- In `src/app/module/business/game/phaser/layout/ui.ts`:
  - **Current:** `playerFont` and `usernameFont` in mobile landscape are clamped between `12px` and `15px`.
  - **Proposed:** Clamp between `10px` and `12px` (`layout.hud.height * 0.22, 10, 12`).
  - This keeps the text crisp, legible, and comfortably proportioned inside the thinner ~46px exposure name strip.

---

## 3. Files to Modify

1. `src/app/module/business/game/phaser/layout/game.ts`
   - In `computeMobileLandscape()`:
     - Reduce top exposure gap to table top (`4px`).
     - Reduce bottom rack bottom inset (`3px`).
     - Reduce gap between bottom exposure and rack (`4px`).
     - Scale exposure thickness based on 72% tile height so top/bottom heights and left/right widths decrease.
2. `src/app/module/business/game/phaser/layout/ui.ts`
   - In `layoutStaticUi()`:
     - Slightly reduce `playerFont` and `usernameFont` clamp from `(12, 15)` to `(10, 12)` in mobile landscape.

---

## 4. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/game.ts`
**Location:** Inside `computeMobileLandscape()` (around lines 1040–1110)

#### BEFORE:
```typescript
    const tablePadX = this.tableEdgeInset(tableOuter);
    const tablePadTop = tablePadX;
    const tablePadBottom = tablePadX;
    const mobileRackBottomInset = Math.max(4, tablePadBottom - 4);

    //const rackHeight = this.clamp(safeHeight * 0.135, 44, 58); //OLDCODE
    const rackHeight = this.clamp(safeHeight * 0.16, 54, 70);
    const bottomRack: Rect = {
      //x: tableOuter.x + tableOuter.width * 0.180, //OLDCODE
      x: tableOuter.x + tableOuter.width * 0.15,
      y: tableOuter.y + tableOuter.height - rackHeight - mobileRackBottomInset,
      //width: tableOuter.width * 0.640, //OLDCODE
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);
    const bottomPanelRatios =
      this.bottomExposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );

    const normalPanelRatios =
      this.exposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    // The rendered inner horizontal tray is exactly one rack-tile high.
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );

    /**
    * Top exposure:
    * Smaller and lower than before, with clear gap from table border.
    */
    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width - 2 * (tablePadX + exposureThickness + 4),
      0.36,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePadTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    /**
    * Bottom exposure / username panel:
    * Above rack, smaller than desktop, no overlap with instruction.
    */
    const bottomExposureWidth = topExposureWidth;

    // Keep the bottom tray the same thickness as the top/side exposures.
    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePadX,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
```

#### AFTER:
```typescript
    /* OLDCODE
    const tablePadX = this.tableEdgeInset(tableOuter);
    const tablePadTop = tablePadX;
    const tablePadBottom = tablePadX;
    const mobileRackBottomInset = Math.max(4, tablePadBottom - 4);

    //const rackHeight = this.clamp(safeHeight * 0.135, 44, 58); //OLDCODE
    const rackHeight = this.clamp(safeHeight * 0.16, 54, 70);
    const bottomRack: Rect = {
      //x: tableOuter.x + tableOuter.width * 0.180, //OLDCODE
      x: tableOuter.x + tableOuter.width * 0.15,
      y: tableOuter.y + tableOuter.height - rackHeight - mobileRackBottomInset,
      //width: tableOuter.width * 0.640, //OLDCODE
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);
    const bottomPanelRatios =
      this.bottomExposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );

    const normalPanelRatios =
      this.exposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    // The rendered inner horizontal tray is exactly one rack-tile high.
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );

    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width - 2 * (tablePadX + exposureThickness + 4),
      0.36,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePadTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePadX,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const tablePadX = this.tableEdgeInset(tableOuter);
    // Compact top gap so top exposure sits closer to the top table edge
    const mobileTopExposureGap = 4;
    // Compact bottom inset so bottom rack sits closer to the bottom table edge
    const mobileRackBottomInset = 3;
    // Compact gap between player rack and bottom exposure tray
    const mobileRackExposureGap = 4;

    const rackHeight = this.clamp(safeHeight * 0.16, 54, 70);
    const bottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.15,
      y: tableOuter.y + tableOuter.height - rackHeight - mobileRackBottomInset,
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);

    // Scale exposure tile target height to ~72% of rack tile height to reduce exposure thickness
    // and provide a significantly larger discard area in the center
    const exposureTargetTileHeight = Math.round(bottomTileLayout.height * 0.72);

    const bottomPanelRatios =
      this.bottomExposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    const bottomExposureThickness = Math.ceil(
      (exposureTargetTileHeight + 2) / (1 - bottomPanelRatios),
    );

    const normalPanelRatios =
      this.exposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    const exposureThickness = Math.ceil(
      (exposureTargetTileHeight + 2) / (1 - normalPanelRatios),
    );

    /**
    * Top exposure:
    * Compact height, placed with minimal gap from top table boundary.
    */
    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width - 2 * (tablePadX + exposureThickness + 4),
      0.36,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + mobileTopExposureGap,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    /**
    * Bottom exposure / username panel:
    * Snugly positioned above bottom rack with reduced gap.
    */
    const bottomExposureWidth = topExposureWidth;
    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - mobileRackExposureGap,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/layout/ui.ts`
**Location:** Inside `layoutStaticUi()` (around lines 2816–2832)

#### BEFORE:
```typescript
    const playerFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.30, 12, 15))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.playerLabelFont);


    const usernameFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.30, 12, 15))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.usernameFont);
```

#### AFTER:
```typescript
    /* OLDCODE
    const playerFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.30, 12, 15))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.playerLabelFont);


    const usernameFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.30, 12, 15))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.usernameFont);
    OLDCODE */
    /* NEWCODE */
    // Slightly reduced font sizes for mobile landscape so player labels fit the compact exposure strip
    const playerFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.23, 10, 12))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.playerLabelFont);

    const usernameFont = isMobileLandscape
      ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.23, 10, 12))
      : isMobilePortrait
        ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.22, 11, 14))
        : compact
          ? Math.round(Phaser.Math.Clamp(layout.hud.height * 0.18, 9, 12))
          : Math.round(metrics.usernameFont);
    /* NEWCODE */
```

---

## 5. Verification Plan

1. **Compilation Check:**
   - Execute: `export PATH=$PATH:/usr/local/bin && npx tsc -p tsconfig.app.json --noEmit`
   - Verify 0 errors.
2. **Visual & Gameplay Checks:**
   - Top exposure sits close to the top table boundary.
   - Bottom rack sits close to the bottom table boundary.
   - Gap between bottom rack and bottom exposure is tight (4px).
   - Top & bottom exposure heights and left & right exposure widths are reduced by ~24px.
   - Discard area in the center expands by ~76px vertically and ~48px horizontally.
   - Player labels fit within the exposure name strip at 10px–12px font size.
   - Claimed tiles and finished hand tiles scale automatically and center inside the exposure tray without clipping.
