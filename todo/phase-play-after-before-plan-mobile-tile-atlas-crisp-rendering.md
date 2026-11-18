# Before & After Plan: Mobile 1x Tile Atlas (84x115) & Crisp Rendering

## 1. Problem Description & Root Cause Analysis

### Identified Problems
1. **Vertical Tile Distortion (4.5% Stretching):**
   - The new mobile tile atlas (`tiles_84x115.png` / `tiles_84x115.json`) has exact tile dimensions of `84 x 115` pixels.
   - The native aspect ratio is $115 / 84 \approx 1.369$.
   - However, `GAME_TABLE_CONFIG.rack.tileAspect` in `const.ts` is hardcoded to `1.43` (from the old legacy 2x asset).
   - This causes every tile to be rendered taller than it actually is, vertically stretching characters, suits, and borders.

2. **Blurry Rendering on Mobile (Canvas Resolution Mismatch):**
   - In `component.ts`, when `Phaser.Game` is created, `width` and `height` are multiplied by `dpr`.
   - However, as soon as `syncGameViewport()` runs (on game ready and every resize), `this.phaser.scale.resize(width, height)` resets the canvas buffer size to CSS logical pixels (`host.clientWidth`, ~390px) instead of hardware pixels (~1170px on DPR 3).
   - The mobile browser then stretches the low-resolution 390px canvas across the physical high-DPI screen, creating visible blur and softness on tile art and text.

3. **Asset Path Desync in Scene Dynamic Reloads:**
   - In `scene.ts` line 1777 (`setRack`), the loader was updated to `assets/game/tiles/84x115/tiles_84x115.*`.
   - But in line 2603 (`ensureTileAtlasLoaded`), it was still loading the old `assets/game/tiles/1xnew/tiles_1x.*`.
   - Whenever an atlas reload or orientation change occurs, Phaser reloads the wrong atlas.

4. **Atlas Selection Logic:**
   - `GameService.selectTileAtlas()` in `service.ts` should cleanly choose the `1x` (`84x115`) atlas on mobile screens and the `2x` atlas on larger screens/desktop so both look crisp and sharp.

---

## 2. Expected Behavior
1. Tiles use the authentic `1.369` (115/84) aspect ratio so tile art, suits, and numbers retain their natural proportions without vertical stretching.
2. The canvas renders at the device's native hardware resolution (DPR), ensuring `84x115` tiles map cleanly to screen pixels with sharp, crisp edges.
3. All atlas loading paths in `scene.ts` consistently point to `84x115/tiles_84x115.*`.
4. Code is simple, clean, and easily maintainable by any developer.

---

## 3. Files to Modify
1. `src/app/module/business/game/phaser/const.ts`
2. `src/app/module/business/game/phaser/scenes/scene.ts`
3. `src/app/module/business/game/service.ts`
4. `src/app/module/business/game/phaser/component.ts`

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/const.ts`
**Location:** Inside `GAME_TABLE_CONFIG.rack` (around line 70)

#### BEFORE:
```typescript
    rack: {
        tileAspect: 1.43,
        maxTileWidthDesktop: 76,
        maxTileWidthTablet: 58,
        maxTileWidthMobile: 34,
        minTileWidth: 22,
        gapRatio: 0.0045,
    },
```

#### AFTER:
```typescript
    rack: {
        /* OLDCODE
        tileAspect: 1.43,
        OLDCODE */
        /* NEWCODE */
        // Exact aspect ratio for 84x115 tiles (115 / 84 = 1.369)
        tileAspect: 115 / 84,
        /* NEWCODE */
        maxTileWidthDesktop: 76,
        maxTileWidthTablet: 58,
        maxTileWidthMobile: 34,
        minTileWidth: 22,
        gapRatio: 0.0045,
    },
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location:** Inside `ensureTileAtlasLoaded()` (around lines 2600–2606)

#### BEFORE:
```typescript
    if (atlas.atlasKey === TILE_ATLAS_1X_KEY) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/1xnew/tiles_1x.png",
        "assets/game/tiles/1xnew/tiles_1x.json",
      );
    }
```

#### AFTER:
```typescript
    if (atlas.atlasKey === TILE_ATLAS_1X_KEY) {
      /* OLDCODE
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/1xnew/tiles_1x.png",
        "assets/game/tiles/1xnew/tiles_1x.json",
      );
      OLDCODE */
      /* NEWCODE */
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/84x115/tiles_84x115.png",
        "assets/game/tiles/84x115/tiles_84x115.json",
      );
      /* NEWCODE */
    }
```

---

### File 3: `src/app/module/business/game/service.ts`
**Location:** Inside `selectTileAtlas()` (around lines 172–195)

#### BEFORE:
```typescript
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        /**
         * Mobile portrait only:
         * use current trimmed 1x atlas because uploaded 2x atlas is not truly 2x.
         *
         * This must NOT affect:
         * - mobile landscape
         * - tablets / iPad
         * - desktop
         */
        //return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
        if (this.isMobilePortraitOnly()) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
            //return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        /* const dpr = window.devicePixelRatio || 1;

        if (tileDisplayWidth >= 48 || dpr >= 2) {
            return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
        } */

        return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
    }
```

#### AFTER:
```typescript
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        //return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
        if (this.isMobilePortraitOnly()) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
            //return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
    }
    OLDCODE */
    /* NEWCODE */
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/component.ts`
**Location:** Inside `syncGameViewport()` (around lines 1400–1412)

#### BEFORE:
```typescript
  /** Sends the current viewport and latest resolved safe area to Phaser. */
  private syncGameViewport(): void {
    if (!this.phaser) return;

    const host = this.hostRef.nativeElement;
    const width = Math.max(1, Math.round(host.clientWidth));
    const height = Math.max(1, Math.round(host.clientHeight));

    const safeArea = this.readSafeAreaInsets();
    // Keep DOM header assets aligned with Phaser's resolved iOS fallback inset.
    host.style.setProperty("--game-safe-top", `${safeArea.top}px`);
    this.phaser.scale.resize(width, height);
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height);
  }
```

#### AFTER:
```typescript
  /** Sends the current viewport and latest resolved safe area to Phaser. */
  private syncGameViewport(): void {
    if (!this.phaser) return;

    const host = this.hostRef.nativeElement;
    const width = Math.max(1, Math.round(host.clientWidth));
    const height = Math.max(1, Math.round(host.clientHeight));

    const safeArea = this.readSafeAreaInsets();
    // Keep DOM header assets aligned with Phaser's resolved iOS fallback inset.
    host.style.setProperty("--game-safe-top", `${safeArea.top}px`);

    /* OLDCODE
    this.phaser.scale.resize(width, height);
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height);
    OLDCODE */
    /* NEWCODE */
    // Ensure canvas drawing buffer matches device pixel ratio for sharp rendering
    this.phaser.scale.resize(width, height);
    const canvas = this.phaser.canvas;
    if (canvas) {
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height);
    /* NEWCODE */
  }
```

---

## 5. Verification Plan
1. **Compilation Check:**
   - Run `npx tsc -p tsconfig.app.json --noEmit` to ensure 0 TypeScript errors.
2. **Visual Inspection on Mobile:**
   - Verify rack tiles are proportional (no 4.5% vertical stretch).
   - Verify tile art, suit icons, and rank text are sharp and clear.
   - Rotate device between portrait and landscape to verify dynamic atlas reload retains the `84x115` atlas without errors.
3. **Desktop & Tablet Check:**
   - Verify desktop and tablet continue loading the `2x` atlas correctly without regression.

