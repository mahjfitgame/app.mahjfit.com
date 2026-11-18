# Implementation Plan: Fix iPhone 16 Pro Landscape Tile Blur (2x Atlas + 3x Native Canvas Buffer)

## 1. Problem Description & Root Cause Analysis

### Identified Problem:
In browser responsive emulation on desktop (Image 1), tiles in landscape look sharp. On physical iPhone 16 Pro hardware (Image 2), the tiles in landscape look blurry and soft.

### Root Causes:
1. **Texture Atlas Undersizing in Mobile Landscape:**
   - On iPhone 16 Pro, the screen has a 3.0x device pixel ratio ($2622 \times 1206$ hardware pixels).
   - In landscape, each rack tile has a display size of ~41px × 59px.
   - On the 3x Retina screen, that tile occupies **$123 \times 177$ physical pixels**.
   - The `84x115` (1x) atlas sprite only has **84 pixels** of texture width. Stretched onto 123 physical pixels, it undergoes a 146% bilinear upscale, resulting in blurry Chinese characters, numbers, and thin suit graphics.
   - The `168x230` (2x) atlas provides 168 pixels of texture width, cleanly downscaling onto 123 physical pixels with razor-sharp definition.
2. **DPR Capped at 2 on a 3x Screen:**
   - In `component.ts` and `scene.ts`, DPR was capped at `2`.
   - On a 3x Retina device, the canvas buffer was rendered at 2x resolution, then non-integer stretched by 1.5x by iOS Safari's GPU compositor to fit the 3x screen, introducing fractional bilinear blur across the entire canvas.
3. **Phaser Shadow Filter on Mobile Racks:**
   - Phaser's post-processing shadow filter blurs small mobile tiles. Skipping shadow filters on all mobile rack tiles (`isMobile || isSmallTile`) guarantees pure, unfiltered texture rendering.

---

## 2. File 1: `src/app/module/business/game/service.ts`

### Target Location
Lines 194–222 in `src/app/module/business/game/service.ts`.

### BEFORE (Existing Code to Comment Out)
```typescript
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

### AFTER (New Code to Introduce)
```typescript
    /* OLDCODE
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
    OLDCODE */
    /* NEWCODE */
    private isMobilePortrait(): boolean {
        if (typeof window === "undefined") {
            return false;
        }

        const width = window.innerWidth;
        const height = window.innerHeight;

        return width < 640 && height >= width;
    }

    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Only mobile portrait uses the 84x115 1x atlas where tiles are ~32px display width.
        // Mobile landscape (41px+ display width), tablets, and desktops use the 2x atlas (168x230)
        // so tiles remain razor-sharp on 2x and 3x Retina OLED screens.
        if (this.isMobilePortrait() || (tileDisplayWidth > 0 && tileDisplayWidth <= 35)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* NEWCODE */
```

---

## 3. File 2: `src/app/module/business/game/phaser/component.ts`

### Target Location
Lines 1431–1435 in `src/app/module/business/game/phaser/component.ts`.

### BEFORE (Existing Code to Comment Out)
```typescript
    // Use device pixel ratio (capped at 2 for optimal mobile performance) to render native Retina pixels
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bufferWidth = Math.round(width * dpr);
    const bufferHeight = Math.round(height * dpr);
```

### AFTER (New Code to Introduce)
```typescript
    /* OLDCODE
    // Use device pixel ratio (capped at 2 for optimal mobile performance) to render native Retina pixels
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bufferWidth = Math.round(width * dpr);
    const bufferHeight = Math.round(height * dpr);
    OLDCODE */
    /* NEWCODE */
    // Allow DPR up to 3 to natively match 3x Super Retina displays (iPhone 12/13/14/15/16 Pro)
    // with zero compositor scaling blur
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const bufferWidth = Math.round(width * dpr);
    const bufferHeight = Math.round(height * dpr);
    /* NEWCODE */
```

---

## 4. File 3: `src/app/module/business/game/phaser/scenes/scene.ts`

### Target Location A: `readableRenderDpr`
Lines 252–254 in `src/app/module/business/game/phaser/scenes/scene.ts`.

### BEFORE
```typescript
  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 2);
  }
```

### AFTER
```typescript
  /* OLDCODE
  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 2);
  }
  OLDCODE */
  /* NEWCODE */
  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 3);
  }
  /* NEWCODE */
```

### Target Location B: `applyTileTextureFilter`
Lines 10091–10100 in `src/app/module/business/game/phaser/scenes/scene.ts`.

### BEFORE
```typescript
      // On mobile portrait or small tiles (< 45px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs small tile faces on mobile.
      const isMobilePortrait = this.layout?.metrics?.isMobile && this.layout?.metrics?.isPortrait;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 45;

      if (isMobilePortrait || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }
```

### AFTER
```typescript
      /* OLDCODE
      // On mobile portrait or small tiles (< 45px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs small tile faces on mobile.
      const isMobilePortrait = this.layout?.metrics?.isMobile && this.layout?.metrics?.isPortrait;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 45;

      if (isMobilePortrait || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }
      OLDCODE */
      /* NEWCODE */
      // On any mobile device (portrait or landscape) or small tiles (< 50px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs tile faces on mobile screens.
      const isMobile = this.layout?.metrics?.isMobile;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 50;

      if (isMobile || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }
      /* NEWCODE */
```

---

## 5. Verification Plan
1. **Compilation Check**:
   - Run `PATH=$PATH:/usr/local/bin npx tsc -p tsconfig.app.json --noEmit` to verify zero errors.
2. **Invariant Verification**:
   - Zero lines removed; all modifications wrapped in `OLDCODE` and `NEWCODE`.
3. **Behavioral Verification**:
   - Mobile Landscape uses the 2x atlas (`168x230`), matching the 123 physical pixels needed on iPhone 16 Pro.
   - Canvas buffer renders at 3x on iPhone 16 Pro without compositor interpolation blur.
   - Drop shadow filter is disabled on mobile racks, eliminating blur.
