# Before & After Plan: Remove Table Borders for Mobile Landscape

## 1. Problem Description & Goal

### User Request:
> "I would like to remove the table borders for the mobile landscap, same like we did for mobile portrait. Do not change in the code directly, first create the after before planing"

### Goal & Summary:
1. **Edge-to-Edge Playing Felt on Mobile Landscape:**
   - Remove the outer dark perimeter border (`#051630` / `#303845`) and the 3D perimeter bevel shadow on mobile devices held horizontally (mobile landscape).
   - The pink felt surface will extend edge-to-edge without a dark margin gutter or border lines, exactly matching the behavior of mobile portrait.
2. **Desktop & Tablet Preserved:**
   - Desktop monitors and tablets (`tablet-portrait` and `tablet-landscape`) will keep their styled 3D table borders, bevel frame polygons, and inner perimeter depth shadows.
3. **Simple, Maintainable Code:**
   - The logic is straightforward and easy to follow: on any mobile viewport (`this.layout.metrics.isMobile`), `borderSize` is `0`, outer border polygons are skipped, and perimeter shadows are skipped.

---

## 2. Affected Files

1. `src/app/module/business/game/phaser/layout/game.ts`
   - In `computeMobileLandscape()`: Set `tableOuterInset = 0` so the table rectangle spans the safe area edge-to-edge.
2. `src/app/module/business/game/phaser/scenes/scene.ts`
   - In `drawTable()`: Update the border check from `isMobilePortrait` to `isMobile` (`this.layout.metrics.isMobile`) so outer bevel borders and 3D perimeter shadows are skipped on mobile landscape as well.

---

## 3. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/game.ts`
**Location:** Inside `computeMobileLandscape()` (around lines 1010–1020)

#### BEFORE:
```typescript
    // Match the mobile page-blue gutter to the table's black edge thickness.
    // Use the shorter viewport side so portrait and landscape stay consistent.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
```

#### AFTER:
```typescript
    /* OLDCODE
    // Match the mobile page-blue gutter to the table's black edge thickness.
    // Use the shorter viewport side so portrait and landscape stay consistent.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
    OLDCODE */
    /* NEWCODE */
    // Remove outer table border insets on mobile landscape so the table spans edge-to-edge
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Snippet 2A: Border size calculation and outer bevel border drawing
**Location:** Inside `drawTable()` (around lines 3818–3872)

#### BEFORE:
```typescript
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;

    // In mobile portrait, remove table border completely (borderSize = 0)
    const borderSize = isMobilePortrait
      ? 0
      : this.layout.metrics.isMobile
        ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
        : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));

    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    const feltX = isMobilePortrait ? table.x : table.x + borderSize;
    const feltY = isMobilePortrait ? table.y : table.y + borderSize;
    const feltWidth = isMobilePortrait ? table.width : table.width - borderSize * 2;
    const feltHeight = isMobilePortrait ? table.height : table.height - borderSize * 2;

    // Draw borders only for desktop, tablet, and mobile landscape
    if (!isMobilePortrait) {
      gBg.fillStyle(tableBorderDark, 1);
      gBg.fillRoundedRect(
        table.x,
        table.y,
        table.width,
        table.height,
        tableCornerRadius,
      );

      // Top and Left borders using the requested #051630 color.
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right borders using #303845
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
```

#### AFTER:
```typescript
    /* OLDCODE
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;

    // In mobile portrait, remove table border completely (borderSize = 0)
    const borderSize = isMobilePortrait
      ? 0
      : this.layout.metrics.isMobile
        ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
        : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));

    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    const feltX = isMobilePortrait ? table.x : table.x + borderSize;
    const feltY = isMobilePortrait ? table.y : table.y + borderSize;
    const feltWidth = isMobilePortrait ? table.width : table.width - borderSize * 2;
    const feltHeight = isMobilePortrait ? table.height : table.height - borderSize * 2;

    // Draw borders only for desktop, tablet, and mobile landscape
    if (!isMobilePortrait) {
      gBg.fillStyle(tableBorderDark, 1);
      gBg.fillRoundedRect(
        table.x,
        table.y,
        table.width,
        table.height,
        tableCornerRadius,
      );

      // Top and Left borders using the requested #051630 color.
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right borders using #303845
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
    OLDCODE */
    /* NEWCODE */
    // On all mobile screens (portrait and landscape), remove the table border completely (borderSize = 0)
    const isMobile = this.layout.metrics.isMobile;

    const borderSize = isMobile
      ? 0
      : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));

    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    const feltX = isMobile ? table.x : table.x + borderSize;
    const feltY = isMobile ? table.y : table.y + borderSize;
    const feltWidth = isMobile ? table.width : table.width - borderSize * 2;
    const feltHeight = isMobile ? table.height : table.height - borderSize * 2;

    // Draw borders only for desktop and tablet
    if (!isMobile) {
      gBg.fillStyle(tableBorderDark, 1);
      gBg.fillRoundedRect(
        table.x,
        table.y,
        table.width,
        table.height,
        tableCornerRadius,
      );

      // Top and Left borders using the requested #051630 color.
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right borders using #303845
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
    /* NEWCODE */
```

---

#### Snippet 2B: 3D Perimeter Inner Shadow and Lift Border
**Location:** Inside `drawTable()` (around lines 3982–4028)

#### BEFORE:
```typescript
    // Draw the 3D perimeter shadow border only for desktop, tablet, and mobile landscape.
    // In mobile portrait, remove the black shadow border completely so the table extends edge-to-edge cleanly.
    if (!isMobilePortrait) {
      const innerShadowTopLeft = 0x01050a;     // Matches the #030d1c border
      const innerShadowBottomRight = 0x1e2430; // Matches the #303845 border
      const isMobileTable = table.width < 640;
      const maxSpread = isMobileTable ? 10 : 22; // Inward shadow spread in pixels

      for (let i = 0; i < maxSpread; i++) {
        const progress = i / maxSpread;
        const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);
        const inset = i + 0.5;

        // 1. Top and Left inner shadow
        g.lineStyle(1, innerShadowTopLeft, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + inset);
        g.strokePath();

        // 2. Bottom and Right inner shadow
        g.lineStyle(1, innerShadowBottomRight, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + feltWidth - inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + feltHeight - inset);
        g.strokePath();
      }

      const liftWidth = Math.max(1, Math.round(borderSize * 0.10));
      g.lineStyle(liftWidth, 0xffffff, 0.03);
      g.strokeRoundedRect(
        feltX + liftWidth / 2,
        feltY + liftWidth / 2,
        feltWidth - liftWidth,
        feltHeight - liftWidth,
        Math.max(0, feltCornerRadius - liftWidth / 2),
      );
    }
```

#### AFTER:
```typescript
    /* OLDCODE
    // Draw the 3D perimeter shadow border only for desktop, tablet, and mobile landscape.
    // In mobile portrait, remove the black shadow border completely so the table extends edge-to-edge cleanly.
    if (!isMobilePortrait) {
      const innerShadowTopLeft = 0x01050a;     // Matches the #030d1c border
      const innerShadowBottomRight = 0x1e2430; // Matches the #303845 border
      const isMobileTable = table.width < 640;
      const maxSpread = isMobileTable ? 10 : 22; // Inward shadow spread in pixels

      for (let i = 0; i < maxSpread; i++) {
        const progress = i / maxSpread;
        const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);
        const inset = i + 0.5;

        // 1. Top and Left inner shadow
        g.lineStyle(1, innerShadowTopLeft, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + inset);
        g.strokePath();

        // 2. Bottom and Right inner shadow
        g.lineStyle(1, innerShadowBottomRight, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + feltWidth - inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + feltHeight - inset);
        g.strokePath();
      }

      const liftWidth = Math.max(1, Math.round(borderSize * 0.10));
      g.lineStyle(liftWidth, 0xffffff, 0.03);
      g.strokeRoundedRect(
        feltX + liftWidth / 2,
        feltY + liftWidth / 2,
        feltWidth - liftWidth,
        feltHeight - liftWidth,
        Math.max(0, feltCornerRadius - liftWidth / 2),
      );
    }
    OLDCODE */
    /* NEWCODE */
    // Draw the 3D perimeter shadow border only for desktop and tablet.
    // On all mobile screens (portrait and landscape), remove the shadow border completely so the table extends edge-to-edge cleanly.
    if (!isMobile) {
      const innerShadowTopLeft = 0x01050a;     // Matches the #030d1c border
      const innerShadowBottomRight = 0x1e2430; // Matches the #303845 border
      const isMobileTable = table.width < 640;
      const maxSpread = isMobileTable ? 10 : 22; // Inward shadow spread in pixels

      for (let i = 0; i < maxSpread; i++) {
        const progress = i / maxSpread;
        const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);
        const inset = i + 0.5;

        // 1. Top and Left inner shadow
        g.lineStyle(1, innerShadowTopLeft, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + inset);
        g.strokePath();

        // 2. Bottom and Right inner shadow
        g.lineStyle(1, innerShadowBottomRight, currentAlpha);
        g.beginPath();
        g.moveTo(feltX + feltWidth - inset, feltY + inset);
        g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
        g.lineTo(feltX + inset, feltY + feltHeight - inset);
        g.strokePath();
      }

      const liftWidth = Math.max(1, Math.round(borderSize * 0.10));
      g.lineStyle(liftWidth, 0xffffff, 0.03);
      g.strokeRoundedRect(
        feltX + liftWidth / 2,
        feltY + liftWidth / 2,
        feltWidth - liftWidth,
        feltHeight - liftWidth,
        Math.max(0, feltCornerRadius - liftWidth / 2),
      );
    }
    /* NEWCODE */
```

---

## 4. Verification Plan

1. **Compilation Check:**
   - Execute: `export PATH=$PATH:/usr/local/bin && npx tsc -p tsconfig.app.json --noEmit`
   - Verify 0 errors.
2. **Visual Checks:**
   - **Mobile Landscape (`phone-landscape`):** Table border is completely gone; pink felt surface reaches the edges without the dark perimeter borders or inner perimeter shadow.
   - **Mobile Portrait (`phone-portrait`):** Continues to have no table border (remains edge-to-edge).
   - **Desktop / Tablet:** Borders, 3D bevel frames, and perimeter depth shadows remain active and identical to before.
3. **No Side Effects:**
   - No tile drag/drop, animations, or discard behaviors are touched. Only table background dimensions and border drawing are affected.
