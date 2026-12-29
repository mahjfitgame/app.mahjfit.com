# Phase Play: Desktop & iPad Action Bar Layout (After / Before Plan)

## Goal
In **desktop and iPad** devices (`!this.isCompactHud(layout)`), update the area directly above `bottomExposure`:
1. Move the header menu action icons (`settings`, `dead-hand`, `hint`, `help`) to the **left side above `bottomExposure`**.
2. Move the **`sort` icon** to the **right side above `bottomExposure`**, placed **after the `PICK` button**.
3. Move **`MAHJONG`, `CALL`, `SKIP`, `PICK`** buttons to the **right side above `bottomExposure`** (ordered left-to-right: `MAHJONG`, `CALL`, `SKIP`, `PICK`, followed by the `sort` icon).
4. Move the **claim / discarded tile** (`latestDiscardTileDataUrl || claimTileDataUrl`) directly **above the `PICK` button** (the last text button on the right).
5. Keep tooltips and dropdowns opening **upward** above the icons so they do not cover `bottomExposure` or `bottomRack`.
6. Keep compact/phone screens (`this.isCompactHud(layout)`) unchanged.

---

## Files to Update
- [src/app/module/business/game/phaser/layout/ui.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/layout/ui.ts)

---

## 1. Keep `hudActionsContainer` Visible When Top Header Is Collapsed (`setMobileHeaderVisible`)

### Before
```ts
    this.hudActionsContainer?.setVisible(false);
```

### After
```ts
    // On desktop & iPad, hudActionsContainer lives above bottomExposure (outside the collapsible top header).
    // Only hide it on compact/mobile screens when the top header is collapsed.
    if (!this.lastLayout || this.isCompactHud(this.lastLayout)) {
      this.hudActionsContainer?.setVisible(false);
    }
```

---

## 2. Right-Align `MAHJONG`, `CALL`, `SKIP`, `PICK` + Reserve Space for `Sort` Icon + Place Tile Above `PICK` (`getActionButtonsConfig`)

### Before
```ts
  getActionButtonsConfig(layout: TableLayout, hasTile: boolean = true) {
    const exposure = layout.bottomExposure;
    const isSmallMobile = layout.metrics.isMobile && !layout.metrics.isTablet;

    // Use smaller ratios for narrow mobile screens, original ratios for tablet/desktop
    let buttonWidth = isSmallMobile
      ? Math.round(Phaser.Math.Clamp(exposure.width * 0.17, 38, 80))
      : Math.round(Phaser.Math.Clamp(exposure.width * 0.22, 50, 110));

    let mahjongButtonWidth = Math.round(buttonWidth * 1.35); // 35% wider for the long text
    const buttonHeight = Math.round(Phaser.Math.Clamp(layout.canvas.height * 0.045, 24, 36));

    const panelHeight = Math.round(Phaser.Math.Clamp(layout.metrics.passButtonHeight * 3.5, 90, 160));
    const tileHeight = Math.round(panelHeight * 0.7);
    const tileWidth = hasTile ? Math.round(tileHeight * (layout.bottomTileLayout.width / layout.bottomTileLayout.height)) : 0;

    // Apply the proportional tight gap for ALL devices, as requested
    let gap = Math.round(buttonWidth * 0.12);
    const tileGap = hasTile ? gap : 0;

    // Prevent horizontal overflow on small screens and narrow tablet portraits
    const availableSpace = layout.rightExposure.x - (layout.leftExposure.x + layout.leftExposure.width);
    const maxWidth = Math.min(layout.canvas.width, availableSpace) - 24; // 12px padding on each side
    let totalWidth = 3 * buttonWidth + mahjongButtonWidth + tileWidth + 3 * gap + tileGap;

    if (totalWidth > maxWidth) {
      const excess = totalWidth - maxWidth;
      const gapReduction = Math.min(gap - 2, excess / (3 + (hasTile ? 1 : 0)));
      gap -= gapReduction;
      totalWidth -= gapReduction * (3 + (hasTile ? 1 : 0));

      if (totalWidth > maxWidth) {
        const fixedWidth = tileWidth + 3 * gap + tileGap;
        buttonWidth = (maxWidth - fixedWidth) / 4.35; // 3 normal + 1.35 for mahjong
        mahjongButtonWidth = buttonWidth * 1.35;
        totalWidth = 3 * buttonWidth + mahjongButtonWidth + fixedWidth;
      }
    }

    const startX = layout.canvas.x + layout.canvas.width / 2 - totalWidth / 2;

    // Guarantee that the bottom of the buttons and tile sits completely above the yellow strip on ALL devices
    const bottomEdge = exposure.y - 8;
    const tileY = bottomEdge - tileHeight;
    const buttonY = bottomEdge - buttonHeight;

    return {
      buttonWidth,
      mahjongButtonWidth,
      buttonHeight,
      tileWidth,
      tileHeight,
      gap,
      buttonY,
      tileY,
      // Expected Order: CALL, SKIP, [TILE], PICK, MAHJONG
      claimX: startX,
      skipX: startX + buttonWidth + gap,
      tileX: startX + 2 * buttonWidth + 2 * gap,
      pickX: startX + 2 * buttonWidth + tileWidth + 2 * gap + tileGap,
      mahjongX: startX + 3 * buttonWidth + tileWidth + 3 * gap + tileGap,
      radius: Math.round(buttonHeight * 0.25),
      // Scale font down if buttonWidth becomes very small
      fontSize: Math.round(Math.min(buttonHeight * 0.4, buttonWidth * 0.19)),
      mahjongFontSize: Math.round(Math.min(buttonHeight * 0.4, mahjongButtonWidth * 0.17)),
      shadowY: Math.max(1, Math.round(buttonHeight * 0.05)),
      shadowBlur: Math.max(1, Math.round(buttonHeight * 0.1)),
    };
  }
```

### After
```ts
  getActionButtonsConfig(layout: TableLayout, hasTile: boolean = true) {
    const exposure = layout.bottomExposure;
    const compact = this.isCompactHud(layout);
    const isSmallMobile = layout.metrics.isMobile && !layout.metrics.isTablet;

    let buttonWidth = isSmallMobile
      ? Math.round(Phaser.Math.Clamp(exposure.width * 0.17, 38, 80))
      : Math.round(Phaser.Math.Clamp(exposure.width * 0.14, 52, 100));

    let mahjongButtonWidth = Math.round(buttonWidth * 1.35); // 35% wider for MAHJONG text
    const buttonHeight = Math.round(Phaser.Math.Clamp(layout.canvas.height * 0.045, 24, 36));

    const panelHeight = Math.round(Phaser.Math.Clamp(layout.metrics.passButtonHeight * 3.5, 90, 160));
    const tileHeight = Math.round(panelHeight * 0.7);
    const tileWidth = hasTile
      ? Math.round(tileHeight * (layout.bottomTileLayout.width / layout.bottomTileLayout.height))
      : 0;

    let gap = Math.round(buttonWidth * 0.12);
    const bottomEdge = exposure.y - 8;
    const buttonY = bottomEdge - buttonHeight;

    // Desktop & iPad layout:
    // Left side: action icons (4 icons)
    // Right side: MAHJONG | CALL | SKIP | PICK | [Sort icon]
    // Above PICK: claim / discarded tile
    if (!compact) {
      const iconSize = Math.round(Phaser.Math.Clamp(layout.hud.height * 0.46, 30, 44));
      const iconGap = Math.round(Phaser.Math.Clamp(layout.hud.height * 0.58, 38, 54));
      const leftActionCount = Math.max(0, this.hudActionButtons.length - 1); // exclude "sort"
      const leftIconsWidth = leftActionCount > 0 ? (leftActionCount - 1) * iconGap + iconSize : 0;
      const sortReserveWidth = iconSize + gap;
      const minCenterGap = 16;

      const maxButtonsWidth = Math.max(
        180,
        exposure.width - leftIconsWidth - sortReserveWidth - minCenterGap,
      );

      let buttonsTotalWidth = 3 * buttonWidth + mahjongButtonWidth + 3 * gap;
      if (buttonsTotalWidth > maxButtonsWidth) {
        gap = Math.max(4, Math.round(gap * 0.7));
        const fixedGaps = 3 * gap;
        buttonWidth = Math.max(42, (maxButtonsWidth - fixedGaps) / 4.35);
        mahjongButtonWidth = buttonWidth * 1.35;
        buttonsTotalWidth = 3 * buttonWidth + mahjongButtonWidth + fixedGaps;
      }

      const rightEdge = exposure.x + exposure.width - sortReserveWidth;
      const startX = rightEdge - buttonsTotalWidth;

      const mahjongX = startX;
      const claimX = mahjongX + mahjongButtonWidth + gap;
      const skipX = claimX + buttonWidth + gap;
      const pickX = skipX + buttonWidth + gap;

      // Place claim / discarded tile centered directly above the PICK button
      const tileX = pickX + (buttonWidth - tileWidth) / 2;
      const tileY = buttonY - tileHeight - 8;

      return {
        buttonWidth,
        mahjongButtonWidth,
        buttonHeight,
        tileWidth,
        tileHeight,
        gap,
        buttonY,
        tileY,
        mahjongX,
        claimX,
        skipX,
        pickX,
        tileX,
        radius: Math.round(buttonHeight * 0.25),
        fontSize: Math.round(Math.min(buttonHeight * 0.4, buttonWidth * 0.19)),
        mahjongFontSize: Math.round(Math.min(buttonHeight * 0.4, mahjongButtonWidth * 0.17)),
        shadowY: Math.max(1, Math.round(buttonHeight * 0.05)),
        shadowBlur: Math.max(1, Math.round(buttonHeight * 0.1)),
      };
    }

    // Compact / mobile phone layout (unchanged)
    const tileGap = hasTile ? gap : 0;
    const availableSpace = layout.rightExposure.x - (layout.leftExposure.x + layout.leftExposure.width);
    const maxWidth = Math.min(layout.canvas.width, availableSpace) - 24;
    let totalWidth = 3 * buttonWidth + mahjongButtonWidth + tileWidth + 3 * gap + tileGap;

    if (totalWidth > maxWidth) {
      const excess = totalWidth - maxWidth;
      const gapReduction = Math.min(gap - 2, excess / (3 + (hasTile ? 1 : 0)));
      gap -= gapReduction;
      totalWidth -= gapReduction * (3 + (hasTile ? 1 : 0));

      if (totalWidth > maxWidth) {
        const fixedWidth = tileWidth + 3 * gap + tileGap;
        buttonWidth = (maxWidth - fixedWidth) / 4.35;
        mahjongButtonWidth = buttonWidth * 1.35;
        totalWidth = 3 * buttonWidth + mahjongButtonWidth + fixedWidth;
      }
    }

    const startX = layout.canvas.x + layout.canvas.width / 2 - totalWidth / 2;
    const tileY = bottomEdge - tileHeight;

    return {
      buttonWidth,
      mahjongButtonWidth,
      buttonHeight,
      tileWidth,
      tileHeight,
      gap,
      buttonY,
      tileY,
      claimX: startX,
      skipX: startX + buttonWidth + gap,
      tileX: startX + 2 * buttonWidth + 2 * gap,
      pickX: startX + 2 * buttonWidth + tileWidth + 2 * gap + tileGap,
      mahjongX: startX + 3 * buttonWidth + tileWidth + 3 * gap + tileGap,
      radius: Math.round(buttonHeight * 0.25),
      fontSize: Math.round(Math.min(buttonHeight * 0.4, buttonWidth * 0.19)),
      mahjongFontSize: Math.round(Math.min(buttonHeight * 0.4, mahjongButtonWidth * 0.17)),
      shadowY: Math.max(1, Math.round(buttonHeight * 0.05)),
      shadowBlur: Math.max(1, Math.round(buttonHeight * 0.1)),
    };
  }
```

---

## 3. Position Action Icons at Bottom-Left & `Sort` Icon After `PICK` (`layoutHudActions`)

### Before
```ts
    const hud = layout.hud;

    const iconSize = Math.round(
      Phaser.Math.Clamp(hud.height * 0.46, 30, 44),
    );

    const gap = Math.round(
      Phaser.Math.Clamp(hud.height * 0.58, 38, 54),
    );

    let x = 0;

    for (const button of this.hudActionButtons) {
      button.image
        .setVisible(true)
        .setActive(true)
        .setPosition(Math.round(x), 0)
        .setDisplaySize(iconSize, iconSize)
        .setInteractive({ useHandCursor: true });

      x += gap;
    }

    const totalWidth = gap * Math.max(0, this.hudActionButtons.length - 1);

    this.hudActionsContainer.setPosition(
      Math.round(
        hud.x +
        hud.width -
        Math.max(26, hud.height * 0.38) -
        totalWidth,
      ),
      Math.round(hud.y + hud.height / 2),
    );
```

### After
```ts
    const hud = layout.hud;
    const exposure = layout.bottomExposure;

    const iconSize = Math.round(
      Phaser.Math.Clamp(hud.height * 0.46, 30, 44),
    );

    const gap = Math.round(
      Phaser.Math.Clamp(hud.height * 0.58, 38, 54),
    );

    const containerX = Math.round(exposure.x + iconSize / 2);
    const containerY = Math.round(exposure.y - 8 - iconSize / 2);

    let x = 0;
    for (const button of this.hudActionButtons) {
      if (button.key === "sort") continue;

      button.image
        .setVisible(true)
        .setActive(true)
        .setPosition(Math.round(x), 0)
        .setDisplaySize(iconSize, iconSize)
        .setInteractive({ useHandCursor: true });

      x += gap;
    }

    // Place the sort icon on the right side, right after the PICK button
    const sortButton = this.hudActionButtons.find((button) => button.key === "sort");
    if (sortButton) {
      const sortWorldX = exposure.x + exposure.width - iconSize / 2;
      sortButton.image
        .setVisible(true)
        .setActive(true)
        .setPosition(Math.round(sortWorldX - containerX), 0)
        .setDisplaySize(iconSize, iconSize)
        .setInteractive({ useHandCursor: true });
    }

    this.hudActionsContainer.setPosition(containerX, containerY);
```

---

## 4. Open Tooltip & Dropdown Upward Above Bottom Action Icons (`layoutHudActionTooltip` & `layoutHudDropdown`)

### Before (`layoutHudActionTooltip`)
```ts
    const tooltipY = Math.round(iconWorldY + hud.height * 0.45);
```

### After (`layoutHudActionTooltip`)
```ts
    // Icons sit above bottomExposure, so open the tooltip above the icon
    const iconHalf = Math.round((button.image.displayHeight || 36) / 2);
    const tooltipY = Math.round(iconWorldY - iconHalf - tooltipHeight - 8);
```

### Before (`layoutHudDropdown`)
```ts
    const y = Math.round(iconWorldY + hud.height * 0.54);
```

### After (`layoutHudDropdown`)
```ts
    // Icons sit above bottomExposure, so open the dropdown above the icon
    const iconHalf = Math.round((button.image.displayHeight || 36) / 2);
    const y = Math.round(
      Math.max(8, iconWorldY - iconHalf - height - pointerHeight - 6),
    );
```
*(And in `layoutHudDropdown`, update `this.callbacks.onMobileDrawerOverlay` `y` to `y` so the HTML drawer aligns cleanly above the icon.)*
