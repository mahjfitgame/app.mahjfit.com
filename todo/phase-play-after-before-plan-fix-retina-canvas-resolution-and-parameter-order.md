# Plan: Fix Retina Canvas Resolution & Event Parameter Mismatch on Mobile Devices

## 1. Problem Statement & Root Cause
On high-DPI mobile devices (e.g. iPhone 16 Pro, DPR = 3), the entire Phaser canvas—including table felt, modal text, and all tiles—appeared blurry while Angular HTML overlays (`TEST1AK56`, `99 LEFT`) appeared razor-sharp.

Inspection of the event pipeline revealed the exact bug:
1. In `component.ts`:
   ```typescript
   this.phaser.events.emit("table:resize", width, height, dpr);
   ```
   Emits `dpr` (value `3`) as the 3rd argument.
2. In `scene.ts`:
   ```typescript
   this.game.events.on("table:resize", this.resize, this);
   ```
   The `resize` method signature was:
   ```typescript
   private resize(width: number, height: number, animateRack: boolean = false, dpr: number = 1): void
   ```
   The 3rd argument (`dpr = 3`) was received by `animateRack` (truthy boolean).
   The 4th argument was `undefined`, which fell back to the default `dpr = 1`!
3. Because `dpr` defaulted to `1`:
   - `renderDpr` was locked to `1`.
   - `this.cameras.main.setZoom(renderDpr)` executed `setZoom(1)` instead of `setZoom(3)`.
   - The canvas viewport was set to `393 x 852` instead of the physical `1179 x 2556`.
   - The iOS compositor was forced to upscale a 1x canvas by 300% on the OLED screen, causing universal blur across all Phaser objects.

---

## 2. Solution & Implementation Steps

### Step 1: Fix Event Listener & Parameter Order in `scene.ts`
Wrap the `"table:resize"` listener:
```typescript
/* OLDCODE
this.game.events.on("table:resize", this.resize, this);
OLDCODE */
/* NEWCODE */
this.game.events.on("table:resize", (width: number, height: number, dpr?: number) => {
  this.resize(width, height, false, dpr || this.readableRenderDpr() || 1);
}, this);
/* NEWCODE */
```

### Step 2: Track CSS Layout Dimensions & Protect Against Scale Buffer Mismatches
In `scene.ts`:
- Store `cssWidth` and `cssHeight` so that internal calls to `this.resize(this.scale.width, this.scale.height)` do not pass physical buffer pixels ($1179$) as CSS width ($393$).
- Apply `this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight)`.
- Apply `this.cameras.main.setZoom(renderDpr)` with the real `renderDpr` ($3$ on iPhone 16 Pro).

### Step 3: Verify GameService Atlas Threshold
In `service.ts`:
- For iPhone 16 Pro (physical width $28 \times 3 = 84\text{px}$), enable crisp high-resolution textures matching native screen density.

### Step 4: Verification
- Compile TypeScript (`tsc --noEmit`).
- Update `docs/ai/WORK_LOG.md`.
