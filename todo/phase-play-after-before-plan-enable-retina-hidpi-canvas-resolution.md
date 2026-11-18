# Before & After Plan: Enable Retina (HiDPI) Canvas Resolution for Crystal-Clear Sharpness

## 1. Problem Description & Root Cause Analysis

### Identified Problem:
Even with high-resolution tile assets ($84 \times 115$ or $168 \times 230$) and mipmapping enabled, tiles on high-DPI devices (such as iPhone 16 Pro Retina screens) still appear slightly soft because the underlying HTML5 `<canvas>` element is created at standard 1x CSS resolution ($393 \times 852$).

### Root Cause:
1. In `src/app/module/business/game/phaser/component.ts` lines 1412–1434 (`syncGameViewport`):
   ```typescript
   const width = Math.max(1, Math.round(host.clientWidth));
   const height = Math.max(1, Math.round(host.clientHeight));
   this.phaser.scale.resize(width, height);
   ```
2. When `host.clientWidth` is $393\text{px}$, Phaser resizes the `<canvas>` buffer to $393 \times 852$ pixels.
3. The iPhone 16 Pro OLED display has a hardware resolution of **$1179 \times 2556$ pixels** (`devicePixelRatio = 3`).
4. The mobile browser takes the 393px canvas and stretches it across 1179 physical pixels (a 300% hardware upscale), causing bilinear smoothing blur across all tile graphics, numbers, and text.

---

## 2. Solution: High-DPI Canvas Buffer + Scaled Camera Viewport

To achieve native, razor-sharp rendering on Retina screens without breaking game coordinates or HTML overlays:
1. **Canvas Buffer Size:** In `syncGameViewport()`, scale the Phaser canvas internal buffer size by `dpr` (clamped to 2 for optimal mobile GPU performance and battery efficiency, which gives a $4\times$ pixel boost):
   $$\text{bufferWidth} = \text{width} \times \text{dpr}, \quad \text{bufferHeight} = \text{height} \times \text{dpr}$$
   The canvas style remains standard CSS size (`width: 100%`, `height: 100%` or `${width}px`, `${height}px`).
2. **Camera Configuration:** In `scene.ts` (`resize`), set the camera viewport to the full canvas buffer size and zoom by `dpr` with `setOrigin(0, 0)`:
   ```typescript
   this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight);
   this.cameras.main.setOrigin(0, 0);
   this.cameras.main.setZoom(renderDpr);
   ```
3. **World Coordinates Preserved:**
   - All layout math in `gameLayout.compute` continues to use standard CSS pixels (`width`, `height`).
   - Phaser automatically maps pointer touch coordinates (`worldX`, `worldY`) back into CSS pixels, so tile dragging and hit testing remain 100% accurate.
   - All DOM overlays (`dragProxy`, player labels, wall counter, popups) continue to receive 1:1 CSS pixel coordinates.

---

## 3. Files to Modify
1. `src/app/module/business/game/phaser/component.ts` (Resize canvas buffer using DPR in `syncGameViewport`)
2. `src/app/module/business/game/phaser/scenes/scene.ts` (Set camera viewport and zoom to match DPR)

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/component.ts`
**Location:** Inside `syncGameViewport()` (lines 1412–1434)

#### BEFORE:
```typescript
    const host = this.hostRef.nativeElement;
    const width = Math.max(1, Math.round(host.clientWidth));
    const height = Math.max(1, Math.round(host.clientHeight));

    const safeArea = this.readSafeAreaInsets();
    // Keep DOM header assets aligned with Phaser's resolved iOS fallback inset.
    host.style.setProperty("--game-safe-top", `${safeArea.top}px`);

    this.phaser.scale.resize(width, height);
    const canvas = this.phaser.canvas;
    if (canvas) {
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height);
```

#### AFTER:
```typescript
    const host = this.hostRef.nativeElement;
    const width = Math.max(1, Math.round(host.clientWidth));
    const height = Math.max(1, Math.round(host.clientHeight));

    const safeArea = this.readSafeAreaInsets();
    // Keep DOM header assets aligned with Phaser's resolved iOS fallback inset.
    host.style.setProperty("--game-safe-top", `${safeArea.top}px`);

    /* OLDCODE
    this.phaser.scale.resize(width, height);
    const canvas = this.phaser.canvas;
    if (canvas) {
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height);
    OLDCODE */
    /* NEWCODE */
    // Use device pixel ratio (capped at 2 for mobile performance) to render native Retina pixels
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bufferWidth = Math.round(width * dpr);
    const bufferHeight = Math.round(height * dpr);

    this.phaser.scale.resize(bufferWidth, bufferHeight);
    const canvas = this.phaser.canvas;
    if (canvas) {
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
    this.phaser.events.emit("table:safe-area", safeArea);
    this.phaser.events.emit("table:resize", width, height, dpr);
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location:** Inside `resize()` (around lines 1405–1417)

#### BEFORE:
```typescript
  private resize(width: number, height: number, animateRack: boolean = false): void {
    this.renderDpr = this.readableRenderDpr();

    this.cameras.main.setViewport(0, 0, width, height);
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
```

#### AFTER:
```typescript
  /* OLDCODE
  private resize(width: number, height: number, animateRack: boolean = false): void {
    this.renderDpr = this.readableRenderDpr();

    this.cameras.main.setViewport(0, 0, width, height);
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
  OLDCODE */
  /* NEWCODE */
  private resize(width: number, height: number, animateRack: boolean = false, dpr: number = 1): void {
    const renderDpr = dpr || this.readableRenderDpr() || 1;
    this.renderDpr = renderDpr;

    const bufferWidth = Math.round(width * renderDpr);
    const bufferHeight = Math.round(height * renderDpr);

    // Scale camera viewport to cover the full Retina canvas buffer, while world coordinates remain 1:1 CSS pixels
    this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight);
    this.cameras.main.setOrigin(0, 0);
    this.cameras.main.setZoom(renderDpr);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
  /* NEWCODE */
```

---

## 5. Verification Checklist
1. **Retina Sharpness:** Open on iPhone 16 Pro. Verify tile edges, Chinese characters, and suit numbers are razor sharp with no upscaling blur.
2. **Touch & Drag Controls:** Drag tiles on the rack. Verify tiles remain directly under the finger.
3. **HTML Overlays:** Verify Angular overlays (player labels, wall counter, game buttons) remain aligned.
4. **Desktop Compatibility:** Test on standard 1x desktop monitor to ensure `dpr = 1` operates identically.
5. **Compilation:** Verify `npx tsc -p tsconfig.app.json --noEmit` exits with 0 errors.
