# Implementation Plan: Mobile Shared Tile Atlas (84x115) & Mobile Portrait Rack Side Padding

## 1. Overview & Objective
1. **Shared Tile Atlas for Mobile Devices (Portrait & Landscape):**
   - Use the crisp `84x115` tile atlas (`TILE_ATLAS_1X_KEY`) on both **mobile portrait** and **mobile landscape** viewports.
   - On mobile screens, rack tiles are rendered at ~32–42px display width. With a 2x Retina canvas buffer, this maps to ~64–84 physical pixels, giving 1:1 pixel perfection when using the `84x115` atlas.
   - Desktops and tablets continue using the high-resolution `168x230` atlas (`TILE_ATLAS_2X_KEY`).
2. **Mobile Portrait Rack Side Padding:**
   - Add a 6px breathing inset (`rackSidePadding = 6`) at the start and end of the bottom rack in mobile portrait so tiles do not sit flush against the physical glass screen edges.

---

## 2. File 1: `src/app/module/business/game/service.ts`

### Target Location
Lines 181–193 in `src/app/module/business/game/service.ts`.

### BEFORE (Existing Code to Comment Out)
```typescript
    /* NEWCODE */
    // OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    // OLDCODE
```

### AFTER (New Code to Introduce)
```typescript
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    private isMobileDevice(): boolean {
        if (typeof window === "undefined") {
            return false;
        }

        const width = window.innerWidth;
        const height = window.innerHeight;

        // Mobile portrait: narrow width (< 640px) and vertical orientation
        const isPhonePortrait = width < 640 && height >= width;

        // Mobile landscape: compact height (<= 520px), phone width (<= 980px), and horizontal orientation
        const isPhoneLandscape = height <= 520 && width <= 980 && width > height;

        return isPhonePortrait || isPhoneLandscape;
    }

    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile devices (both portrait and landscape) use the 84x115 1x atlas
        // for 1:1 pixel fidelity with zero downsampling blur on Retina screens.
        if (this.isMobileDevice()) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens have larger tile display dimensions and use the 2x atlas (168x230)
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* NEWCODE */
```

---

## 3. File 2: `src/app/module/business/game/phaser/layout/game.ts`

### Target Location
Lines 1417–1426 in `src/app/module/business/game/phaser/layout/game.ts`.

### BEFORE (Existing Code to Comment Out)
```typescript
    /* NEWCODE */
    // Option A: Full-width rack spanning 100% of the screen width edge-to-edge
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight
    }
    /* NEWCODE */
```

### AFTER (New Code to Introduce)
```typescript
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

## 4. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to ensure zero compilation or type errors.
2. **Invariant Verification**:
   - Verify that all previous code blocks are commented with `/* OLDCODE ... OLDCODE */` and new blocks wrapped in `/* NEWCODE ... NEWCODE */` without removing any lines.
3. **Behavioral Verification**:
   - In mobile portrait (e.g., 390x844): Rack has 6px side padding; atlas selected is `TILE_ATLAS_1X_KEY` (`84x115`).
   - In mobile landscape (e.g., 844x390): Atlas selected is `TILE_ATLAS_1X_KEY` (`84x115`).
   - On tablet/desktop (e.g., 1024x768, 1920x1080): Atlas selected is `TILE_ATLAS_2X_KEY` (`168x230`).
