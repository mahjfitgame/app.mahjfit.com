# Before & After Plan: Remove Table Border from Mobile Portrait Only

## 1. Problem Description & Goal

### User Request:
"Remove the table border from the mobile portrait only"

### Goal & Benefits:
1. **Remove Table Border on Mobile Portrait:** On phones held in portrait mode, eliminate the outer dark table border and 3D bevel frames around the play area.
2. **Edge-to-Edge Playing Felt:** The pink felt texture will fill the screen edge-to-edge, maximizing usable area on mobile screens.
3. **Extra Room for Tiles:** Without the table side borders and insets, the bottom rack expands horizontally, giving the 14 tiles more breathing room and making them slightly larger and more legible.
4. **Desktop, Tablet & Mobile Landscape Preserved:** All other screen sizes (desktop monitors, tablets, and mobile landscape) keep their styled 3D table borders intact with zero regressions.

---

## 2. Files to Modify
1. `src/app/module/business/game/phaser/layout/game.ts` (Remove `tableOuterInset` in `computeMobilePortrait` so the table extends edge-to-edge)
2. `src/app/module/business/game/phaser/scenes/scene.ts` (Skip drawing table border graphics when `isMobilePortrait` is true)

---

## 3. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/game.ts`
**Location:** Inside `computeMobilePortrait()` (around lines 1364–1375)

#### BEFORE:
```typescript
    // Keep the outer blue gutter no larger than the visible black table edge.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      //y: safeTop + tableOuterInset, // For top boarder 
      //height: safeHeight - tableOuterInset * 2,  // For top boarder 
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
```

#### AFTER:
```typescript
    /* OLDCODE
    // Keep the outer blue gutter no larger than the visible black table edge.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      //y: safeTop + tableOuterInset, // For top boarder 
      //height: safeHeight - tableOuterInset * 2,  // For top boarder 
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
    OLDCODE */
    /* NEWCODE */
    // Remove outer table border insets on mobile portrait so the table spans edge-to-edge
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
**Location:** Inside `drawTable()` (around lines 3474–3535)

#### BEFORE:
```typescript
    const borderSize = this.layout.metrics.isMobile
      ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
      : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));
    // Every inset layer reduces its radius by the same inset.
    // The user requested removing rounded corners, so this is 0 for a sharp rectangular table.
    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    gBg.fillStyle(tableBorderDark, 1);
    gBg.fillRoundedRect(
      table.x,
      table.y,
      table.width,
      table.height,
      tableCornerRadius,
    );


    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    // Top and Left borders using the requested #051630 color.
    // This polygon interlocks perfectly with the bottom/right polygon using 45-degree miters.
    gBg.fillStyle(0x051630, 1);
    gBg.beginPath();
    gBg.moveTo(feltX + feltWidth, feltY); // Start at inner top-right
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize); // Miter to outer top-right
    gBg.lineTo(feltX - borderSize, feltY - borderSize); // Left to outer top-left
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize); // Down to outer bottom-left
    gBg.lineTo(feltX, feltY + feltHeight); // Miter to inner bottom-left
    gBg.lineTo(feltX, feltY); // Up to inner top-left
    gBg.lineTo(feltX + feltWidth, feltY); // Right back to start
    gBg.closePath();
    gBg.fill();

    // Apply the specified color to the bottom and right borders of the game table
    // We draw this as a single polygon with 45-degree mitered ends at the top-right and bottom-left
    // to perfectly match the 3D depth perspective against the dark background.
    gBg.fillStyle(0x303845, 1);
    gBg.beginPath();

    // 1. Start at the top-right corner of the inner felt
    gBg.moveTo(feltX + feltWidth, feltY);
    // 2. 45-degree miter up-right to the outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
    // 3. Straight down to the bottom-right outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
    // 4. Straight left to the bottom-left outer table bounds
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
    // 5. 45-degree miter up-right back to the bottom-left corner of the inner felt
    gBg.lineTo(feltX, feltY + feltHeight);
    // 6. Straight right to the bottom-right corner of the inner felt
    gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
    // 7. Straight up back to the starting point
    gBg.lineTo(feltX + feltWidth, feltY);

    gBg.closePath();
    gBg.fill();
```

#### AFTER:
```typescript
    /* OLDCODE
    const borderSize = this.layout.metrics.isMobile
      ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
      : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));
    // Every inset layer reduces its radius by the same inset.
    // The user requested removing rounded corners, so this is 0 for a sharp rectangular table.
    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    gBg.fillStyle(tableBorderDark, 1);
    gBg.fillRoundedRect(
      table.x,
      table.y,
      table.width,
      table.height,
      tableCornerRadius,
    );


    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    // Top and Left borders using the requested #051630 color.
    // This polygon interlocks perfectly with the bottom/right polygon using 45-degree miters.
    gBg.fillStyle(0x051630, 1);
    gBg.beginPath();
    gBg.moveTo(feltX + feltWidth, feltY); // Start at inner top-right
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize); // Miter to outer top-right
    gBg.lineTo(feltX - borderSize, feltY - borderSize); // Left to outer top-left
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize); // Down to outer bottom-left
    gBg.lineTo(feltX, feltY + feltHeight); // Miter to inner bottom-left
    gBg.lineTo(feltX, feltY); // Up to inner top-left
    gBg.lineTo(feltX + feltWidth, feltY); // Right back to start
    gBg.closePath();
    gBg.fill();

    // Apply the specified color to the bottom and right borders of the game table
    // We draw this as a single polygon with 45-degree mitered ends at the top-right and bottom-left
    // to perfectly match the 3D depth perspective against the dark background.
    gBg.fillStyle(0x303845, 1);
    gBg.beginPath();

    // 1. Start at the top-right corner of the inner felt
    gBg.moveTo(feltX + feltWidth, feltY);
    // 2. 45-degree miter up-right to the outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
    // 3. Straight down to the bottom-right outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
    // 4. Straight left to the bottom-left outer table bounds
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
    // 5. 45-degree miter up-right back to the bottom-left corner of the inner felt
    gBg.lineTo(feltX, feltY + feltHeight);
    // 6. Straight right to the bottom-right corner of the inner felt
    gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
    // 7. Straight up back to the starting point
    gBg.lineTo(feltX + feltWidth, feltY);

    gBg.closePath();
    gBg.fill();
    OLDCODE */
    /* NEWCODE */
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
    /* NEWCODE */
```

---

## 4. Verification Checklist
1. **Mobile Portrait:** Open on phone. Confirm the table border is removed and the felt extends edge-to-edge.
2. **Mobile Landscape:** Switch to landscape. Confirm the 3D table border remains visible.
3. **Desktop / Tablet:** Verify borders and margins remain identical to before.
4. **Build Check:** Run `npx tsc -p tsconfig.app.json --noEmit` to verify 0 errors.
