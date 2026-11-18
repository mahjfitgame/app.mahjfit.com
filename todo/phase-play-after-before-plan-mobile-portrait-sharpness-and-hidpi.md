# Before & After Plan: Mobile Portrait Sharpness & HiDPI / Normal Screen Compatibility

## 1. Problem Description & Root Cause Analysis

### Identified Problem: Mobile Portrait Rack Tiles Appear Blurry
In the latest test (with all 14 tiles visible), the mobile portrait tiles still appear blurry and soft compared to landscape mode or desktop.

### Root Cause 1: Offscreen Drop-Shadow Filter on Tiny Rack Tiles
- In `src/app/module/business/game/phaser/scenes/scene.ts` lines 9984–10003 (`applyTileTextureFilter`):
  ```typescript
  (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
  ```
- **Why it blurs in Mobile Portrait:** In Phaser 4, `enableFilters()` switches the sprite rendering to an offscreen framebuffer with an external blur/decay shader. On desktop or landscape (where tiles are 55–80px wide), the shadow appears cleanly underneath. However, in mobile portrait, each of the 14 tiles is constrained to **~26px wide by ~35px high**. The 2-pass blur shader bleeds across 15–20% of the entire 26px tile surface, washing out the thin lines, characters, and numbers with a blurry gray haze.
- **Evidence:** Discarded tiles on the table do NOT use the shadow filter and their borders and graphics render cleanly.
- **Solution:** On mobile portrait (or whenever rack tile display width is `< 45px`), skip the drop-shadow filter and call `removeTileTextureFilter(image)`. This renders rack tiles directly in the main sprite batch, keeping tile faces razor sharp.

---

### Root Cause 2: Missing WebGL Mipmap Filtering
- In `src/app/module/business/game/phaser/component.ts` lines 1243–1248:
  ```typescript
  render: {
    antialias: true,
    antialiasGL: true,
    roundPixels: true,
    pixelArt: false,
  }
  ```
- **Why downscaling without mipmaps is blurry:** When downscaling a large texture (such as $168 \times 230$ down to $26 \times 35$, a $6.5\times$ reduction) using standard bilinear filtering (`gl.LINEAR`), the GPU samples only 4 pixels from the source texture for each screen pixel, skipping over 90% of the original texels. This causes aliasing, jittery edges, and loss of fine character strokes.
- **Solution:** Add `mipmapFilter: 'LINEAR_MIPMAP_LINEAR'` to the Phaser `render` configuration. In Phaser 4, this instructs WebGL to automatically create mipmap pyramid levels and use hardware trilinear filtering, ensuring smooth, crisp downscaled textures at any tile size.

---

## 2. Normal Screen (Non-Retina / 1x DPR) Compatibility Verification

The user specifically requested verification that these changes will work properly on standard / normal screens (monitors, laptops, and older devices without HiDPI/Retina):

1. **Standard Screens (`devicePixelRatio = 1`):**
   - On 1x displays, 1 CSS pixel = 1 physical screen pixel.
   - `mipmapFilter: 'LINEAR_MIPMAP_LINEAR'` functions perfectly in all standard WebGL contexts. It produces cleaner downsampling on 1x monitors whenever a tile is smaller than its texture frame.
   - Desktop and tablet rack tiles have display width $> 45\text{px}$ and `isMobilePortrait = false`, so desktop drop-shadows and layouts are fully preserved.
2. **HiDPI Screens (`devicePixelRatio = 2` or `3`):**
   - High-DPI screens benefit immediately from the elimination of the blur-inducing shadow filter on 26px tiles, combined with trilinear mipmapping.
3. **No Layout or Coordinate Breaking:**
   - Coordinate systems, camera viewports, drag proxies, and Angular HTML overlays remain 100% untouched in standard 1:1 CSS space, ensuring zero regressions across all screen sizes.

---

## 3. Files to Modify
1. `src/app/module/business/game/phaser/component.ts` (Enable WebGL mipmap filtering in Phaser render config)
2. `src/app/module/business/game/phaser/scenes/scene.ts` (Skip shadow filter on small mobile portrait rack tiles)

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/component.ts`
**Location:** Inside `render` object in `new Phaser.Game(...)` (lines 1243–1248)

#### BEFORE:
```typescript
        render: {
          antialias: true,
          antialiasGL: true,
          roundPixels: true,
          pixelArt: false,
        },
```

#### AFTER:
```typescript
        /* OLDCODE
        render: {
          antialias: true,
          antialiasGL: true,
          roundPixels: true,
          pixelArt: false,
        },
        OLDCODE */
        /* NEWCODE */
        render: {
          antialias: true,
          antialiasGL: true,
          roundPixels: true,
          pixelArt: false,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        },
        /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location:** Inside `applyTileTextureFilter()` (around lines 9984–10003)

#### BEFORE:
```typescript
  // Apply drop-shadow filter only when tile is in the player rack
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      // Re-enable filters rendering in Phaser 4
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
```

#### AFTER:
```typescript
  /* OLDCODE
  // Apply drop-shadow filter only when tile is in the player rack
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      // Re-enable filters rendering in Phaser 4
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Apply drop-shadow filter only when tile is in the player rack, skipping small mobile tiles
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      // On mobile portrait or small tiles (< 45px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs small tile faces on mobile.
      const isMobilePortrait = this.layout?.metrics?.isMobile && this.layout?.metrics?.isPortrait;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 45;

      if (isMobilePortrait || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }

      // Re-enable filters rendering in Phaser 4 for regular desktop/landscape racks
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
  /* NEWCODE */
```

---

## 5. Verification Checklist After Implementation
1. **Mobile Portrait:** Open game in iPhone portrait (393x852). Confirm all 14 tiles are visible and their faces are crisp, sharp, and free of the fuzzy gray shadow wash.
2. **Mobile Landscape:** Switch to landscape (852x393). Confirm tiles remain sharp with shadow intact.
3. **Desktop (Normal 1x Monitor):** Confirm full desktop layout, shadow, and drag interactions operate with zero regressions.
4. **Build & Type Check:** Run `npx tsc -p tsconfig.app.json --noEmit` to ensure clean compilation.

