# Implementation Plan: Temporary Mobile Portrait Exact Atlas Dimensions (84px × 115px)

## 1. Overview & Objective
For temporary testing purposes in **mobile portrait only**:
- Load and render the player rack tiles at the **exact native dimensions of the tile atlas frame**: **84px width × 115px height** (1:1 unscaled pixel resolution).
- Adjust `rackHeight` to 120px in mobile portrait so the 115px tall tiles fit cleanly within the rack bounds.
- Distribute all 14 tiles across the available portrait rack width with continuous stepping so all 14 tiles remain visible and on-screen.
- Keep desktop, tablet, and mobile landscape layouts completely unchanged.

---

## 2. File: `src/app/module/business/game/phaser/layout/game.ts`

### Target Location 1: `rackHeight` in `computeMobilePortrait`
Lines 1402–1406 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    const rackHeight = this.clamp(safeHeight * 0.086, 54, 70);
    const bottomRackBottomInset = Math.max(
      4,
      this.tableEdgeInset(tableOuter) - 4,
    );
```

#### AFTER
```typescript
    /* OLDCODE
    const rackHeight = this.clamp(safeHeight * 0.086, 54, 70);
    OLDCODE */
    /* NEWCODE */
    // Temporary testing: expand rack height to 120px to fit the exact 115px atlas tile height
    const rackHeight = 120;
    /* NEWCODE */
    const bottomRackBottomInset = Math.max(
      4,
      this.tableEdgeInset(tableOuter) - 4,
    );
```

---

### Target Location 2: `computeTileLayout`
Lines 1835–1868 in `src/app/module/business/game/phaser/layout/game.ts`.

#### BEFORE
```typescript
    /* OLDCODE */
    const fitByWidth = (rack.width - gap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
```

#### AFTER
```typescript
    /* OLDCODE
    const fitByWidth = (rack.width - gap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
    OLDCODE */
    /* NEWCODE */
    if (isMobile && isPortrait) {
      // Temporary testing: load actual tile atlas with exact width (84px) and height (115px)
      const tileWidth = 84;
      const tileHeight = 115;
      const stepX = count > 1 ? (rack.width - tileWidth) / (count - 1) : tileWidth;
      const startX = rack.x + tileWidth / 2;
      const y = rack.y + rackTopPadding + tileHeight / 2;

      return {
        width: tileWidth,
        height: tileHeight,
        gap: Math.round(stepX - tileWidth),
        slots: Array.from({ length: count }, (_, index) => ({
          x: Math.round(startX + index * stepX),
          y: Math.round(y),
        })),
      };
    }

    const fitByWidth = (rack.width - gap * (count - 1)) / count;
    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);
    const finalGap = Math.round(gap);
    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
    /* NEWCODE */
```

---

## 3. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to verify zero errors.
2. **Invariant Verification**:
   - Zero lines removed; all code wrapped in `OLDCODE` and `NEWCODE`.
3. **Behavioral Verification**:
   - In mobile portrait: Rack tiles render at exact native 84px × 115px size without scaling down.
   - All 14 tiles fit within the portrait rack.
   - Mobile landscape, tablets, and desktop remain unaffected.
