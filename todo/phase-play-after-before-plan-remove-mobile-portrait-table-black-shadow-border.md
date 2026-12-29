# Implementation Plan: Remove Table Black Shadow Border in Mobile Portrait

## 1. Overview & Objective
In mobile portrait, the outer table border was previously removed (`borderSize = 0`). However, an inner 3D dark shadow gradient (`innerShadowTopLeft = 0x01050a`, `innerShadowBottomRight = 0x1e2430`) is still drawn around the perimeter of the table felt with up to 0.8 alpha. This creates a visible dark/black shadow border along the edges in mobile portrait.

The objective is to skip drawing this perimeter shadow gradient and the edge stroke in **mobile portrait**, ensuring the pink table surface extends cleanly and seamlessly edge-to-edge. Desktop, tablet, and mobile landscape will retain their 3D depth shadows.

---

## 2. File: `src/app/module/business/game/phaser/scenes/scene.ts`

### Target Location
Lines 3833–3887 in `src/app/module/business/game/phaser/scenes/scene.ts` inside `drawTable()`.

#### BEFORE
```typescript
    // Deep 3D inner shadow around the entire perimeter of the felt
    // We use a high-resolution loop to create a perfectly smooth, seamless gradient
    // so it looks like a real 3D shadow rather than distinct rectangles.
    const innerShadowTopLeft = 0x01050a;     // Matches the new #030d1c border
    const innerShadowBottomRight = 0x1e2430; // Matches the new #303845 border
    const isMobileTable = table.width < 640;
    const maxSpread = isMobileTable ? 10 : 22; // How far the shadow extends inward (in pixels)

    for (let i = 0; i < maxSpread; i++) {
      const progress = i / maxSpread;
      // Exponential decay for a realistic shadow falloff
      const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);

      // lineWidth = 1, so offset by 0.5 to keep it exactly inside the pixel boundary
      const inset = i + 0.5;

      // 1. Top and Left inner shadow
      g.lineStyle(1, innerShadowTopLeft, currentAlpha);
      g.beginPath();
      // Start from bottom-left corner
      g.moveTo(feltX + inset, feltY + feltHeight - inset);
      // Up to top-left corner
      g.lineTo(feltX + inset, feltY + inset);
      // Right to top-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + inset);
      g.strokePath();

      // 2. Bottom and Right inner shadow
      g.lineStyle(1, innerShadowBottomRight, currentAlpha);
      g.beginPath();
      // Start from top-right corner
      g.moveTo(feltX + feltWidth - inset, feltY + inset);
      // Down to bottom-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
      // Left to bottom-left corner
      g.lineTo(feltX + inset, feltY + feltHeight - inset);
      g.strokePath();
    }

    const liftWidth = Math.max(1, Math.round(borderSize * 0.10));

    g.lineStyle(
      liftWidth,
      0xffffff,
      0.03,
    );

    g.strokeRoundedRect(
      feltX + liftWidth / 2,
      feltY + liftWidth / 2,
      feltWidth - liftWidth,
      feltHeight - liftWidth,
      Math.max(0, feltCornerRadius - liftWidth / 2),
    );
```

#### AFTER
```typescript
    /* OLDCODE
    // Deep 3D inner shadow around the entire perimeter of the felt
    // We use a high-resolution loop to create a perfectly smooth, seamless gradient
    // so it looks like a real 3D shadow rather than distinct rectangles.
    const innerShadowTopLeft = 0x01050a;     // Matches the new #030d1c border
    const innerShadowBottomRight = 0x1e2430; // Matches the new #303845 border
    const isMobileTable = table.width < 640;
    const maxSpread = isMobileTable ? 10 : 22; // How far the shadow extends inward (in pixels)

    for (let i = 0; i < maxSpread; i++) {
      const progress = i / maxSpread;
      // Exponential decay for a realistic shadow falloff
      const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);

      // lineWidth = 1, so offset by 0.5 to keep it exactly inside the pixel boundary
      const inset = i + 0.5;

      // 1. Top and Left inner shadow
      g.lineStyle(1, innerShadowTopLeft, currentAlpha);
      g.beginPath();
      // Start from bottom-left corner
      g.moveTo(feltX + inset, feltY + feltHeight - inset);
      // Up to top-left corner
      g.lineTo(feltX + inset, feltY + inset);
      // Right to top-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + inset);
      g.strokePath();

      // 2. Bottom and Right inner shadow
      g.lineStyle(1, innerShadowBottomRight, currentAlpha);
      g.beginPath();
      // Start from top-right corner
      g.moveTo(feltX + feltWidth - inset, feltY + inset);
      // Down to bottom-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
      // Left to bottom-left corner
      g.lineTo(feltX + inset, feltY + feltHeight - inset);
      g.strokePath();
    }

    const liftWidth = Math.max(1, Math.round(borderSize * 0.10));

    g.lineStyle(
      liftWidth,
      0xffffff,
      0.03,
    );

    g.strokeRoundedRect(
      feltX + liftWidth / 2,
      feltY + liftWidth / 2,
      feltWidth - liftWidth,
      feltHeight - liftWidth,
      Math.max(0, feltCornerRadius - liftWidth / 2),
    );
    OLDCODE */
    /* NEWCODE */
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
    /* NEWCODE */
```

---

## 3. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to verify zero errors.
2. **Invariant Verification**:
   - Retain all prior code in `OLDCODE` comments, wrap new code in `NEWCODE`, zero line deletions.
3. **Visual Verification**:
   - In mobile portrait: Table has no dark/black shadow gradients along any edge.
   - In landscape/desktop: 3D perimeter depth shadows remain active.
