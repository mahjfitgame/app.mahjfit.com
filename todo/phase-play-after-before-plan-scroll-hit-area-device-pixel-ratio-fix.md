# Before & After Plan: Discard Area & Exposure Scroll Works Only Outside the Panel (Device Pixel Ratio Fix)

## 1. Problem & Root Cause

### The Problem
On mobile (most visible in landscape):
1. Scrolling **on** the discard area does nothing. Scrolling in the empty space **left of the left exposure** scrolls the discard area.
2. At game end, when exposures have more tiles than fit, scrolling **on** an exposure panel does nothing. Scrolling **outside** the panel scrolls it.

It looks like a safe-area / responsive layout problem, but it is not. The panel rectangles are correct.

### Why It Happens
The game canvas is drawn at device resolution so tiles look sharp:

- Canvas size = CSS size × device pixel ratio (`dpr`, up to 3) – `phaser/component.ts` → `syncGameViewport()`.
- The camera is zoomed by `dpr`, so all layout rectangles stay in **CSS pixels** – `scene.ts` → `resize()`:
  ```typescript
  this.cameras.main.setZoom(renderDpr);
  ```
- `layout.discardArea`, `layout.leftExposure`, `layout.rightExposure`, `layout.topExposure`, `layout.bottomExposure` are all **CSS pixels**.

In Phaser:
- `pointer.x` / `pointer.y` = **canvas pixels** (CSS pixels × `dpr`).
- `pointer.worldX` / `pointer.worldY` or `camera.getWorldPoint()` = **CSS pixels** (camera zoom removed).

The scroll handlers in `scene.ts` (lines ~570–715: `wheel`, `pointerdown`, `pointermove`) compare **`pointer.x` / `pointer.y`** with the CSS-pixel rectangles.
So on a `dpr = 3` phone, a touch at CSS point (x, y) is tested as (3x, 3y).
The only spot that "works" is the real panel position divided by 3 – near the top-left corner, outside the panel.

Example (iPhone-like landscape, numbers for illustration):

| Panel | Real position (CSS px) | Where touch actually works |
|---|---|---|
| Discard area | x 200–650, y 80–300 | x 67–217, y 27–100 → left of the left exposure |
| Left exposure | x 60–110, y 60–330 | x 20–37, y 20–110 → outside the panel |

### Why Other Things Work
- Every drag & drop check (drop on discard, pass area, rack, exposure) already uses `pointer.worldX / worldY` – e.g. `isInsidePlayableDiscardArea(pointer.worldX, pointer.worldY)`.
- Tile tap / drag uses Phaser's own hit test, which handles the camera zoom.
- The only raw `pointer.x / pointer.y` uses (27) are these scroll handlers.

### Who Is Affected
- `dpr = 1` (most desktop monitors): works – CSS and canvas pixels are the same.
- `dpr = 2` (Retina Mac, iPad, many Android phones): broken, also mouse wheel on desktop Retina.
- `dpr = 3` (iPhones): broken in portrait and landscape.

### Second Effect
Drag scroll uses `pointer.y` differences (canvas pixels). When a drag does start, the content moves `dpr` times faster than the finger (3× on iPhone).

---

## 2. Expected Behavior
- Scroll (touch drag or mouse wheel) **on** the discard area scrolls the discard area.
- Scroll **on** the left / right exposure scrolls it up and down. Top / bottom exposure scrolls sideways.
- Scrolling **outside** a panel does not scroll it.
- Content follows the finger 1:1.
- Same behavior on every device and screen (desktop, Retina, iPhone, iPad, Android, portrait and landscape).

---

## 3. Files to Modify
1. `src/app/module/business/game/phaser/scenes/scene.ts` (only the scroll handlers in `create()`)
2. `docs/ai/WORK_LOG.md`

**Do not touch:** `layout/game.ts` (rectangles are correct), `component.ts` (canvas / DPR setup is correct), the `pointerup` handler, drag & drop code.

---

## 4. The Simple Solution

1. Add one helper `toWorldPoint(pointer)` that converts the touch to CSS pixels with `this.cameras.main.getWorldPoint(pointer.x, pointer.y)`.
2. In `wheel`, `pointerdown` and `pointermove`, call it once and use `point.x` / `point.y` everywhere instead of `pointer.x` / `pointer.y`.
3. Change `isPointerInDiscardArea(pointer)` to `isPointInDiscardArea(x, y)` so it always gets CSS pixels.
4. Keep wheel `deltaX` / `deltaY` as they are – they are browser pixels already.

Why `getWorldPoint()` and not `pointer.worldX`:
it always uses the current camera zoom for every event type (including `wheel`), and gives the same result the working drag & drop code gets.

---

## 5. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location**: `create()`, from `const isPointerInDiscardArea` to the end of the `pointermove` handler (around lines 570–715).

**Important:** this block already has `/* ... */` comments inside it.
One big `/* OLDCODE ... OLDCODE */` would end early at the first inner `*/` and break the build.
So comment out **every line with `//`** (in VS Code: select the lines and press `Cmd + /`), then add the new block below it.

#### BEFORE:
```typescript
    const isPointerInDiscardArea = (pointer: Phaser.Input.Pointer): boolean => {
      if (!this.layout || !this.layout.discardArea) return false;
      const area = this.layout.discardArea;
      return (
        pointer.x >= area.x &&
        pointer.x <= area.x + area.width &&
        pointer.y >= area.y &&
        pointer.y <= area.y + area.height
      );
    };

    this.input.on('wheel', (pointer: Phaser.Input.Pointer, gameObjects: any[], deltaX: number, deltaY: number, deltaZ: number) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      /* OLDCODE
      if (isPointerInDiscardArea(pointer)) {
        this.discardScrollY = Phaser.Math.Clamp(this.discardScrollY + deltaY, 0, Math.max(0, this.discardMaxScroll));
        this.updateDiscardTilePositions();
      }
      OLDCODE */
      /* NEWCODE */
      // Smooth mouse wheel: update target position and let update loop smoothly glide to it
      if (isPointerInDiscardArea(pointer)) {
        const maxScroll = Math.max(0, this.discardMaxScroll);
        this.discardTargetScrollY = Phaser.Math.Clamp(this.discardTargetScrollY + deltaY * 0.8, 0, maxScroll);
        this.discardVelocityY = 0;
      }
      /* NEWCODE */
      // NEWCODE
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, pointer.x, pointer.y)) {
        this.leftExposureScrollY = Phaser.Math.Clamp(this.leftExposureScrollY + deltaY, 0, this.maxLeftExposureScroll());
        this.layoutCalledOpponentExposureTiles("left");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, pointer.x, pointer.y)) {
        this.rightExposureScrollY = Phaser.Math.Clamp(this.rightExposureScrollY + deltaY, 0, this.maxRightExposureScroll());
        this.layoutCalledOpponentExposureTiles("right");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, pointer.x, pointer.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.topExposureScrollX = Phaser.Math.Clamp(this.topExposureScrollX + delta, 0, this.maxTopExposureScroll());
        this.layoutCalledOpponentExposureTiles("top");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, pointer.x, pointer.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.bottomExposureScrollX = Phaser.Math.Clamp(this.bottomExposureScrollX + delta, 0, this.maxBottomExposureScroll());
        this.layoutCalledBottomExposureTiles();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      /* OLDCODE
      if (isPointerInDiscardArea(pointer)) {
        this.isScrollingDiscard = true;
        this.discardScrollStartY = pointer.y;
        this.discardScrollStartOffsetY = this.discardScrollY;
      }
      OLDCODE */
      /* NEWCODE */
      // Start drag: stop existing velocity and record starting points
      if (isPointerInDiscardArea(pointer)) {
        this.isScrollingDiscard = true;
        this.discardVelocityY = 0;
        this.discardScrollStartY = pointer.y;
        this.discardScrollStartOffsetY = this.discardScrollY;
        this.discardLastPointerY = pointer.y;
        this.discardLastPointerTime = this.time.now;
      }
      /* NEWCODE */
      // NEWCODE
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, pointer.x, pointer.y)) {
        this.isScrollingExposure = "left";
        this.exposureScrollStartVal = pointer.y;
        this.exposureScrollStartOffset = this.leftExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, pointer.x, pointer.y)) {
        this.isScrollingExposure = "right";
        this.exposureScrollStartVal = pointer.y;
        this.exposureScrollStartOffset = this.rightExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, pointer.x, pointer.y)) {
        this.isScrollingExposure = "top";
        this.exposureScrollStartVal = pointer.x;
        this.exposureScrollStartOffset = this.topExposureScrollX;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, pointer.x, pointer.y)) {
        this.isScrollingExposure = "bottom";
        this.exposureScrollStartVal = pointer.x;
        this.exposureScrollStartOffset = this.bottomExposureScrollX;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      /* OLDCODE
      if (this.isScrollingDiscard && pointer.isDown) {
        const deltaY = this.discardScrollStartY - pointer.y;
        this.discardScrollY = Phaser.Math.Clamp(this.discardScrollStartOffsetY + deltaY, 0, Math.max(0, this.discardMaxScroll));
        this.updateDiscardTilePositions();
      }
      OLDCODE */
      /* NEWCODE */
      // While dragging: track movement speed (velocity) for momentum release
      if (this.isScrollingDiscard && pointer.isDown) {
        const deltaY = this.discardScrollStartY - pointer.y;
        const maxScroll = Math.max(0, this.discardMaxScroll);

        // Apply slight resistance when pulling past edges (rubber-band feel)
        let newScrollY = this.discardScrollStartOffsetY + deltaY;
        if (newScrollY < 0) {
          newScrollY = newScrollY * 0.35;
        } else if (newScrollY > maxScroll) {
          newScrollY = maxScroll + (newScrollY - maxScroll) * 0.35;
        }
        this.discardScrollY = newScrollY;
        this.discardTargetScrollY = Phaser.Math.Clamp(newScrollY, 0, maxScroll);

        // Calculate drag speed for fling effect
        const timeDiff = Math.max(1, this.time.now - this.discardLastPointerTime);
        const distanceDiff = this.discardLastPointerY - pointer.y;
        this.discardVelocityY = (distanceDiff / timeDiff) * 16; // speed per frame

        this.discardLastPointerY = pointer.y;
        this.discardLastPointerTime = this.time.now;
        this.updateDiscardTilePositions();
      }
      /* NEWCODE */
      // NEWCODE
      else if (this.isScrollingExposure !== "none" && pointer.isDown) {
        if (this.isScrollingExposure === "left") {
          const delta = this.exposureScrollStartVal - pointer.y;
          this.leftExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxLeftExposureScroll());
          this.layoutCalledOpponentExposureTiles("left");
        } else if (this.isScrollingExposure === "right") {
          const delta = this.exposureScrollStartVal - pointer.y;
          this.rightExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxRightExposureScroll());
          this.layoutCalledOpponentExposureTiles("right");
        } else if (this.isScrollingExposure === "top") {
          const delta = this.exposureScrollStartVal - pointer.x;
          this.topExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxTopExposureScroll());
          this.layoutCalledOpponentExposureTiles("top");
        } else if (this.isScrollingExposure === "bottom") {
          const delta = this.exposureScrollStartVal - pointer.x;
          this.bottomExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxBottomExposureScroll());
          this.layoutCalledBottomExposureTiles();
        }
      }
    });
```

#### AFTER:
```typescript
    // OLDCODE: scroll handlers used pointer.x / pointer.y (canvas pixels) against css pixel rects
    // const isPointerInDiscardArea = (pointer: Phaser.Input.Pointer): boolean => {
    //   if (!this.layout || !this.layout.discardArea) return false;
    //   ...
    //   (every line of the BEFORE block above, prefixed with //)
    //   ...
    //       }
    //     }
    //   });
    // OLDCODE end

    /* NEWCODE */
    // touch position in css pixels, same units as the layout rects
    // pointer.x / pointer.y are canvas pixels (css pixels x device pixel ratio)
    const toWorldPoint = (pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 => {
      return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    };

    // x and y must be css pixels, use toWorldPoint() first
    const isPointInDiscardArea = (x: number, y: number): boolean => {
      if (!this.layout || !this.layout.discardArea) return false;
      const area = this.layout.discardArea;
      return (
        x >= area.x &&
        x <= area.x + area.width &&
        y >= area.y &&
        y <= area.y + area.height
      );
    };

    this.input.on('wheel', (pointer: Phaser.Input.Pointer, gameObjects: any[], deltaX: number, deltaY: number, deltaZ: number) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      const point = toWorldPoint(pointer);

      // smooth mouse wheel: set the target, the update loop glides to it
      if (isPointInDiscardArea(point.x, point.y)) {
        const maxScroll = Math.max(0, this.discardMaxScroll);
        this.discardTargetScrollY = Phaser.Math.Clamp(this.discardTargetScrollY + deltaY * 0.8, 0, maxScroll);
        this.discardVelocityY = 0;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, point.x, point.y)) {
        this.leftExposureScrollY = Phaser.Math.Clamp(this.leftExposureScrollY + deltaY, 0, this.maxLeftExposureScroll());
        this.layoutCalledOpponentExposureTiles("left");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, point.x, point.y)) {
        this.rightExposureScrollY = Phaser.Math.Clamp(this.rightExposureScrollY + deltaY, 0, this.maxRightExposureScroll());
        this.layoutCalledOpponentExposureTiles("right");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, point.x, point.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.topExposureScrollX = Phaser.Math.Clamp(this.topExposureScrollX + delta, 0, this.maxTopExposureScroll());
        this.layoutCalledOpponentExposureTiles("top");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, point.x, point.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.bottomExposureScrollX = Phaser.Math.Clamp(this.bottomExposureScrollX + delta, 0, this.maxBottomExposureScroll());
        this.layoutCalledBottomExposureTiles();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      const point = toWorldPoint(pointer);

      // start drag: stop old speed and save the start point
      if (isPointInDiscardArea(point.x, point.y)) {
        this.isScrollingDiscard = true;
        this.discardVelocityY = 0;
        this.discardScrollStartY = point.y;
        this.discardScrollStartOffsetY = this.discardScrollY;
        this.discardLastPointerY = point.y;
        this.discardLastPointerTime = this.time.now;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, point.x, point.y)) {
        this.isScrollingExposure = "left";
        this.exposureScrollStartVal = point.y;
        this.exposureScrollStartOffset = this.leftExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, point.x, point.y)) {
        this.isScrollingExposure = "right";
        this.exposureScrollStartVal = point.y;
        this.exposureScrollStartOffset = this.rightExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, point.x, point.y)) {
        this.isScrollingExposure = "top";
        this.exposureScrollStartVal = point.x;
        this.exposureScrollStartOffset = this.topExposureScrollX;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, point.x, point.y)) {
        this.isScrollingExposure = "bottom";
        this.exposureScrollStartVal = point.x;
        this.exposureScrollStartOffset = this.bottomExposureScrollX;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      // only scroll while the finger / mouse button is down
      if (!pointer.isDown) return;
      const point = toWorldPoint(pointer);

      // drag the discard area, keep the speed for the fling after release
      if (this.isScrollingDiscard) {
        const deltaY = this.discardScrollStartY - point.y;
        const maxScroll = Math.max(0, this.discardMaxScroll);

        // small resistance when pulling past the top or bottom edge
        let newScrollY = this.discardScrollStartOffsetY + deltaY;
        if (newScrollY < 0) {
          newScrollY = newScrollY * 0.35;
        } else if (newScrollY > maxScroll) {
          newScrollY = maxScroll + (newScrollY - maxScroll) * 0.35;
        }
        this.discardScrollY = newScrollY;
        this.discardTargetScrollY = Phaser.Math.Clamp(newScrollY, 0, maxScroll);

        // drag speed for the fling effect
        const timeDiff = Math.max(1, this.time.now - this.discardLastPointerTime);
        const distanceDiff = this.discardLastPointerY - point.y;
        this.discardVelocityY = (distanceDiff / timeDiff) * 16; // speed per frame

        this.discardLastPointerY = point.y;
        this.discardLastPointerTime = this.time.now;
        this.updateDiscardTilePositions();
      }
      // drag an exposure panel
      else if (this.isScrollingExposure !== "none") {
        if (this.isScrollingExposure === "left") {
          const delta = this.exposureScrollStartVal - point.y;
          this.leftExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxLeftExposureScroll());
          this.layoutCalledOpponentExposureTiles("left");
        } else if (this.isScrollingExposure === "right") {
          const delta = this.exposureScrollStartVal - point.y;
          this.rightExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxRightExposureScroll());
          this.layoutCalledOpponentExposureTiles("right");
        } else if (this.isScrollingExposure === "top") {
          const delta = this.exposureScrollStartVal - point.x;
          this.topExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxTopExposureScroll());
          this.layoutCalledOpponentExposureTiles("top");
        } else if (this.isScrollingExposure === "bottom") {
          const delta = this.exposureScrollStartVal - point.x;
          this.bottomExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxBottomExposureScroll());
          this.layoutCalledBottomExposureTiles();
        }
      }
    });
    /* NEWCODE */
```

#### What changed (line by line)
| Old | New | Why |
|---|---|---|
| `isPointerInDiscardArea(pointer)` | `isPointInDiscardArea(point.x, point.y)` | always checks css pixels |
| `isPointInsideRect(rect, pointer.x, pointer.y)` | `isPointInsideRect(rect, point.x, point.y)` | same units as the exposure rects |
| `discardScrollStartY = pointer.y`, `discardLastPointerY = pointer.y` | `= point.y` | drag moves 1:1 with the finger |
| `exposureScrollStartVal = pointer.x / pointer.y` | `= point.x / point.y` | same as above |
| `pointermove`: `... && pointer.isDown` in each branch | one `if (!pointer.isDown) return;` at the top | same logic, simpler to read |
| wheel `deltaX` / `deltaY` | unchanged | already browser pixels |

> Note: the `pointerup` handler right after this block is **not** changed.

---

### File 2: `docs/ai/WORK_LOG.md`
**Location**: end of file (add a new entry)

#### AFTER (new entry):
```markdown
---

## [YYYY-MM-DD] Fix: Discard & Exposure Scroll Works Only Outside the Panel

- **Problem**: On mobile / Retina screens, scrolling on the discard area or an exposure panel did nothing; scrolling outside the panel (top-left side) scrolled it.
- **Root Cause**: The camera is zoomed by the device pixel ratio and layout rects are in CSS pixels, but the scroll handlers used `pointer.x / pointer.y` (canvas pixels = CSS × dpr). On dpr 3 a touch was tested at 3× its position. Drag scroll also moved dpr× faster than the finger.
- **Solution**: Added `toWorldPoint()` (`cameras.main.getWorldPoint`) in `scene.ts` `create()` and used CSS-pixel `point.x / point.y` in the `wheel`, `pointerdown` and `pointermove` scroll handlers.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
```

---

## 6. Things to Watch After the Fix
1. **Fling feel on phones**: before the fix, the fling speed on a `dpr = 3` phone was 3× too big and was often capped at `±25` in `pointerup`.
   After the fix the speed is the real finger speed, so the fling may feel a bit softer.
   If it feels too weak, tune the `* 16` multiplier in `pointermove` (for example `* 20`). Do not bring back the `dpr` factor.
2. **Desktop (`dpr = 1`)**: `getWorldPoint()` returns the same values as before, so nothing changes there.

---

## 7. Testing Checklist
1. `npx tsc --noEmit -p tsconfig.app.json` → no errors.
2. `npm run build.dev` → build passes.
3. Manual, on each device:
   - **Desktop, normal monitor (`dpr = 1`)**: mouse wheel and drag on the discard area and all 4 exposures still work as before.
   - **Desktop Retina / MacBook (`dpr = 2`)**: mouse wheel **on** the discard area now scrolls it.
   - **iPhone (`dpr = 3`) – landscape and portrait**:
     - Drag on the discard area → it scrolls, and follows the finger 1:1.
     - Drag left of the left exposure (empty area) → discard area does **not** scroll.
     - Finish a game so exposures overflow → drag **on** the left / right exposure scrolls up and down.
     - Drag **on** the top / bottom exposure scrolls sideways.
     - Drag outside a panel → that panel does **not** scroll.
   - **Android phone and iPad**: same checks as iPhone.
   - **Rotate the device during a game** and repeat one discard scroll check.
4. Make sure normal play still works: tap / double-tap a tile to discard, drag a tile to the discard area, drag to the pass area in Charleston, rack reorder.
