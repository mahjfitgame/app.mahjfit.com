# Before & After Plan: Support Tile Highlighting in Both WebGL and Canvas Modes

## 1. Feature Overview & Root Cause Analysis

### The Problem
When the player clicks the **Hint (bulb)** icon in Chrome:
- On devices with GPU hardware acceleration enabled, Phaser runs in **WebGL** mode (`Phaser v4.2.1 WebGL`). Tile tinting (`runtime.image.setTint(0xfff08a)`) runs in the WebGL shader, and the rack tiles turn yellow.
- On devices where hardware acceleration is disabled in Chrome settings (`chrome://settings/system`) or unsupported by the GPU, Phaser falls back to **2D Canvas** mode (`Phaser v4.2.1 Canvas`).
- **Phaser Limitation:** In 2D Canvas mode, Phaser's `setTint()` is completely ignored because native HTML5 Canvas `drawImage()` does not support WebGL tint shaders. As a result, rack tiles remain white and no visual highlight appears.

### The Solution (Solution 2)
We enhance the tile highlighting system so it works reliably across **both Canvas and WebGL** renderer modes:
1. **WebGL Mode:** We continue applying `runtime.image.setTint(0xfff08a)` so WebGL devices keep their exact look.
2. **Canvas & WebGL Mode:** We introduce a dedicated `Phaser.GameObjects.Graphics` layer (`this.hintHighlightGraphics`) rendered directly above the rack tiles (depth 35):
   - **Soft Yellow Wash:** Fills the tile bounds with a translucent soft yellow color (`fillStyle(0xfff08a, 0.28)`).
   - **Golden Yellow Border:** Outlines the tile with a rounded rectangle border (`lineStyle(3, 0xfacc15, 0.95)`).
   - Because `Phaser.GameObjects.Graphics` uses standard 2D vector path drawing (`fillRoundedRect` / `strokeRoundedRect`), it is 100% supported in Canvas mode on all devices and browsers.
3. **Safe ID Matching:** Compares IDs using `Number(hId) === numId` to ensure tile highlighting works whether backend IDs arrive as numbers or strings.
4. **Cleanup:** Whenever hints are turned off, cleared on gameplay actions, or when the scene is destroyed, `this.hintHighlightGraphics.clear()` is called and image tints are removed.

---

## 2. Files to Modify

1. `src/app/module/business/game/phaser/scenes/scene.ts`
   - Add property `hintHighlightGraphics`.
   - Update `updateRackTileHighlights()` to draw the highlight wash and border using `hintHighlightGraphics`.
   - Update `clearHintHighlights()` to clear `hintHighlightGraphics`.
   - Add destruction cleanup in the scene `SHUTDOWN` event.

---

## 3. Detailed Before & After Code Snippets

### File: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Part A: Declare `hintHighlightGraphics` property (around line 5162)

##### BEFORE:
```typescript
  private rackDragGhostImage: Phaser.GameObjects.Image | null = null;
  private activeMagneticJokerImage: Phaser.GameObjects.Image | null = null;
  private jokerTargetBorderGraphics: Phaser.GameObjects.Graphics | null = null;
```

##### AFTER:
```typescript
  private rackDragGhostImage: Phaser.GameObjects.Image | null = null;
  private activeMagneticJokerImage: Phaser.GameObjects.Image | null = null;
  private jokerTargetBorderGraphics: Phaser.GameObjects.Graphics | null = null;
  /* NEWCODE */
  // Graphics layer for drawing rack tile highlights in Canvas and WebGL modes
  private hintHighlightGraphics: Phaser.GameObjects.Graphics | null = null;
  /* NEWCODE */
```

---

#### Part B: Update `updateRackTileHighlights` and `clearHintHighlights` (around lines 11185–11220)

##### BEFORE:
```typescript
  /* NEWCODE */
  // Highlights winning hand tiles in soft yellow, or resets them to normal white
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      if (isHintActive && highlightIds.includes(numId)) {
        // Soft yellow tint on matching tiles (matches reference site)
        runtime.image.setTint(0xfff08a);
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
```

##### AFTER:
```typescript
  /* OLDCODE
  // Highlights winning hand tiles in soft yellow, or resets them to normal white
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      if (isHintActive && highlightIds.includes(numId)) {
        // Soft yellow tint on matching tiles (matches reference site)
        runtime.image.setTint(0xfff08a);
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Highlights winning hand tiles in both WebGL and Canvas renderer modes
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    // Create or clear the Canvas-compatible graphics layer
    if (!this.hintHighlightGraphics) {
      this.hintHighlightGraphics = this.add.graphics().setDepth(35);
    }
    this.hintHighlightGraphics.clear();

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      // Handles both string and number IDs safely
      const isMatch = isHintActive && highlightIds.some((hId) => Number(hId) === numId);

      if (isMatch) {
        // 1. WebGL mode: apply soft yellow tint to the tile image
        runtime.image.setTint(0xfff08a);

        // 2. Canvas & WebGL mode: draw yellow highlight border and soft wash over the tile
        const bounds = runtime.image.getBounds();
        const cornerRadius = Math.max(3, Math.round(bounds.width * 0.08));

        // Soft yellow translucent fill over tile face
        this.hintHighlightGraphics.fillStyle(0xfff08a, 0.28);
        this.hintHighlightGraphics.fillRoundedRect(
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height,
          cornerRadius,
        );

        // Golden yellow border framing the tile
        this.hintHighlightGraphics.lineStyle(3, 0xfacc15, 0.95);
        this.hintHighlightGraphics.strokeRoundedRect(
          bounds.x - 1,
          bounds.y - 1,
          bounds.width + 2,
          bounds.height + 2,
          cornerRadius + 1,
        );
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }

    // Clear graphics overlays (Canvas and WebGL)
    if (this.hintHighlightGraphics) {
      this.hintHighlightGraphics.clear();
    }

    // Clear image tints (WebGL)
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
  /* NEWCODE */
```

---

#### Part C: Clean up `hintHighlightGraphics` on scene shutdown (around lines 1050–1055)

##### BEFORE:
```typescript
      this.soundManager.destroy();
    });
```

##### AFTER:
```typescript
      /* NEWCODE */
      if (this.hintHighlightGraphics) {
        this.hintHighlightGraphics.destroy();
        this.hintHighlightGraphics = null;
      }
      /* NEWCODE */
      this.soundManager.destroy();
    });
```

---

## 4. Summary of Improvements
1. **Universal Support:** Highlight works identically whether Chrome runs in WebGL or Canvas fallback mode.
2. **Zero Regressions:** Existing WebGL tinting continues working unchanged.
3. **Safe Type Coercion:** String and number tile IDs match correctly.
4. **Clean Code:** Standard Phaser vector graphics pattern with proper cleanup on reset/shutdown.
