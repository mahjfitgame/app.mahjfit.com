# Before / After Plan: Winning Hand Tile Sharpness and Size Increase

## 1. Problem Description
1. **Slightly Blurry Visuals**:
   - In `scene.ts:getTileDataUrl()`, texture resolution was computed using the table rack tile width (`layout.bottomTileLayout.width` ≈ 46px).
   - In `service.ts:selectTileAtlas()`, when physical width is $\le 60\text{px}$, it selects the **1x atlas** (`84x115px`), rather than the lossless **2x atlas** (`168x230px`).
   - Extracting an 84px sub-image and scaling it via CSS results in soft, anti-aliased edges on high-DPI and desktop displays.
   - `.atlas-tile-img` lacked CSS `image-rendering` hints (`-webkit-optimize-contrast` / `crisp-edges`).

2. **Excessive Empty Space & Small Tile Size**:
   - In `style.scss`, `.atlas-tile-img` was strictly clamped: `width: clamp(20px, 3vw, 36px)`.
   - On Desktop (where the popup card is 720px–900px wide), 14 tiles at only 36px occupy ~500px, leaving large empty navy areas above, below, and beside the winning hand.

---

## 2. Proposed Changes

### A. Ensure 2x High-Resolution Vector Atlas in `scene.ts`
In `getTileDataUrl()`, resolve using the 2x atlas (`TILE_ATLAS_2X_KEY` / display width `120px`) so that the generated PNG Data URL has 168x230px source resolution (4x the pixel density of 1x).

### B. Increase Responsive Tile Size & Contrast in `style.scss`
- On Desktop: Increase width from `36px` to `clamp(42px, 3.4vw, 50px)`.
  - 14 tiles at ~48px = ~672px + gaps ≈ 715px (perfectly fills the 720px–900px popup card).
- On Tablet: `clamp(28px, 3.8vw, 40px)`.
- On Mobile: `clamp(18px, 5.2vw, 26px)`.
- Add `image-rendering: -webkit-optimize-contrast` and `image-rendering: crisp-edges` for razor-sharp artwork edges.
- Aspect ratio tuned to exact vector atlas proportion `0.73` (168px / 230px).

---

## 3. Before / After Code Snippets

### File 1: `src/app/module/business/game/phaser/scenes/scene.ts` (around line 5290)

#### BEFORE:
```typescript
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      const texture = this.resolveTileTexture(tile);
      if (!texture) return undefined;
      const cacheKey = `${texture.atlasKey}:${texture.frameKey}`;
      let dataUrl = this.tileDataUrlCache.get(cacheKey);
      if (!dataUrl) {
        dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
        if (dataUrl) this.tileDataUrlCache.set(cacheKey, dataUrl);
      }
      return dataUrl;
    } catch {
      return undefined;
    }
  }
```

#### AFTER:
```typescript
  /* OLDCODE
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      const texture = this.resolveTileTexture(tile);
  OLDCODE */
  /* NEWCODE */
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      // Force high-resolution 2x atlas (168x230px) for crisp rendering in popups
      const tileObj = (tile && (tile as any).tile_id != null ? this.allTiles[(tile as any).tile_id] : undefined) ?? tile;
      const texture = this.gameService.resolve(tileObj as TileEntityGSDto, 120);
  /* NEWCODE */
      if (!texture) return undefined;
      const cacheKey = `${texture.atlasKey}:${texture.frameKey}`;
      let dataUrl = this.tileDataUrlCache.get(cacheKey);
      if (!dataUrl) {
        dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
        if (dataUrl) this.tileDataUrlCache.set(cacheKey, dataUrl);
      }
      return dataUrl;
    } catch {
      return undefined;
    }
  }
```

---

### File 2: `src/app/module/business/game/phaser/style.scss` (around line 1803)

#### BEFORE:
```scss
// Responsive tile image: fits cleanly across mobile, tablet, and desktop
.atlas-tile-img {
  width: clamp(20px, 3vw, 36px);
  aspect-ratio: 0.72;
  height: auto;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
  display: block;
  object-fit: contain;

  @media (max-width: 480px) {
    width: clamp(16px, 4.2vw, 24px);
  }
}
```

#### AFTER:
```scss
/* OLDCODE
// Responsive tile image: fits cleanly across mobile, tablet, and desktop
.atlas-tile-img {
  width: clamp(20px, 3vw, 36px);
  aspect-ratio: 0.72;
  height: auto;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
  display: block;
  object-fit: contain;

  @media (max-width: 480px) {
    width: clamp(16px, 4.2vw, 24px);
  }
}
OLDCODE */
/* NEWCODE */
// Responsive tile image: enlarged to fill space with crisp edges across all screens
.atlas-tile-img {
  width: clamp(26px, 3.5vw, 44px);
  aspect-ratio: 0.73;
  height: auto;
  border-radius: 6px;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.45);
  display: block;
  object-fit: contain;
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;

  @media (min-width: 1024px) {
    width: clamp(42px, 3.4vw, 50px);
    border-radius: 6px;
  }

  @media (max-width: 640px) {
    width: clamp(18px, 5.2vw, 26px);
    border-radius: 4px;
  }
}
/* NEWCODE */
```
