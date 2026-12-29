# Charleston Cancel Pass Tile Interactivity Fix - Before & After Plan

## 1. Problem Summary
During the Charleston round:
1. The user selects a tile from their rack to pass, and it moves to the pass waiting area.
2. When the user cancels that tile (by clicking the `×` button or clicking the tile), it returns to the rack.
3. Sometime, after returning to the rack, the tile becomes unclickable:
   - Hovering over it shows the default arrow cursor instead of the pointer / hand cursor.
   - Clicking or double-tapping it does not add it back to the pass waiting area.
   - Manually arranging other tiles in the rack moves this tile properly, but it remains unclickable.
   - Clicking the "Sort" button from the top toolbar resolves the issue and makes the tile clickable again.

---

## 2. Root Cause Analysis
1. **Interactivity Disabled Asynchronously**:
   In `returnPassTileToRack()` (`src/app/module/business/game/phaser/scenes/scene.ts`), the code calls:
   ```typescript
   runtime.image.disableInteractive();
   ```
   It then dispatches a 320ms tween to move the tile into the rack and defers re-enabling interactivity to the tween's `onComplete` callback:
   ```typescript
   onComplete: () => {
     runtime.image.setInteractive({
       useHandCursor: true,
       draggable: true,
       pixelPerfect: false,
     });
     this.layoutRackTiles(false);
   }
   ```
2. **Premature Tween Termination by Concurrent Rack Layout**:
   Before the 320ms tween finishes, the tile is already added to `this.rackOrder` with `runtime.zone = "rack"`.
   If any call to `this.layoutRackTiles()` occurs during this 320ms window (e.g., cancelling two tiles in rapid succession, selecting another tile, dragging another rack tile, or receiving a WebSocket update):
   - `layoutRackTiles()` loops through `this.rackOrder`.
   - It calls `this.animationManager.layoutRackTile(runtime.image, ...)`.
   - `layoutRackTile()` calls `this.scene.tweens.killTweensOf(image)`.
   - In Phaser 3, killing a tween **cancels it immediately without triggering its `onComplete` callback**.
3. **Permanent Non-Interactive State**:
   Because `onComplete` was cancelled, `runtime.image.setInteractive()` was never executed. The tile remains in `disableInteractive()`.
   - Since input is disabled, Phaser does not show a hand cursor (shows the default arrow cursor).
   - The tile cannot receive `pointerdown`, `pointerup`, or `drag` events.
   - When other rack tiles are rearranged, `layoutRackTiles()` calculates new slot coordinates and moves the sprite visually, but input remains disabled.
   - When the user clicks the "Sort" button, the server responds with updated hand data, which triggers `reconcileRackTiles()`. That function calls `this.registerTileInput()` and `setInteractive()`, which resurrects the tile.

---

## 3. Solution Overview
1. **Immediate & Synchronous Interactivity Restoration**:
   In `returnPassTileToRack()`, do not leave the tile non-interactive. Ensure it is set to interactive with `useHandCursor: true` and `draggable: true` immediately, matching the reliable pattern already used by `returnExposureTileToRack()`.
2. **Defensive Safety Net in `layoutRackTiles()`**:
   In `layoutRackTiles()`, ensure that every tile with `zone === "rack"` has active interaction enabled. If any tile in the rack ever has its input disabled, re-enable it immediately so no tile can ever be left in an unclickable or arrow-cursor state.

---

## 4. File Changes: Before & After Code Snippet

### File: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Modification 1: In `returnPassTileToRack()` (around lines 11005–11050)

##### Before Code:
```typescript
    runtime.image.setDepth(140);
    runtime.image.disableInteractive();

    const progress = { value: 0 };

    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 320,
      ease: "Cubic.easeInOut",
      onUpdate: () => {

        const growProgress = Phaser.Math.Clamp((progress.value - 0.55) / 0.45, 0, 1);
        const easedGrow = Phaser.Math.Easing.Sine.Out(growProgress);

        const width = Phaser.Math.Linear(startWidth, rackWidth, easedGrow);
        const height = Phaser.Math.Linear(startHeight, rackHeight, easedGrow);

        runtime.image.setDisplaySize(width, height);
      },
    });

    this.tweens.add({
      targets: runtime.image,
      x: Math.round(targetSlot.x),
      y: Math.round(targetSlot.y),
      angle: 0,
      duration: 320,
      ease: "Cubic.easeInOut",
      onComplete: () => {

        runtime.image.setAlpha(1);
        runtime.image.setDepth(30);
        runtime.image.setAngle(0);
        runtime.image.setDisplaySize(rackWidth, rackHeight);
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });

        this.layoutRackTiles(false);
      },
    });
```

##### After Code:
```typescript
    /* OLDCODE
    runtime.image.setDepth(140);
    runtime.image.disableInteractive();

    const progress = { value: 0 };

    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 320,
      ease: "Cubic.easeInOut",
      onUpdate: () => {

        const growProgress = Phaser.Math.Clamp((progress.value - 0.55) / 0.45, 0, 1);
        const easedGrow = Phaser.Math.Easing.Sine.Out(growProgress);

        const width = Phaser.Math.Linear(startWidth, rackWidth, easedGrow);
        const height = Phaser.Math.Linear(startHeight, rackHeight, easedGrow);

        runtime.image.setDisplaySize(width, height);
      },
    });

    this.tweens.add({
      targets: runtime.image,
      x: Math.round(targetSlot.x),
      y: Math.round(targetSlot.y),
      angle: 0,
      duration: 320,
      ease: "Cubic.easeInOut",
      onComplete: () => {

        runtime.image.setAlpha(1);
        runtime.image.setDepth(30);
        runtime.image.setAngle(0);
        runtime.image.setDisplaySize(rackWidth, rackHeight);
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });

        this.layoutRackTiles(false);
      },
    });
    OLDCODE */
    /* NEWCODE */
    runtime.image.setDepth(140);

    // Keep tile interactive immediately so it never gets stuck in a disabled state if tween is interrupted
    runtime.image.setInteractive({
      useHandCursor: true,
      draggable: true,
      pixelPerfect: false,
    });
    this.input.setDraggable(runtime.image, true);

    const progress = { value: 0 };

    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 320,
      ease: "Cubic.easeInOut",
      onUpdate: () => {
        const growProgress = Phaser.Math.Clamp((progress.value - 0.55) / 0.45, 0, 1);
        const easedGrow = Phaser.Math.Easing.Sine.Out(growProgress);

        const width = Phaser.Math.Linear(startWidth, rackWidth, easedGrow);
        const height = Phaser.Math.Linear(startHeight, rackHeight, easedGrow);

        runtime.image.setDisplaySize(width, height);
      },
    });

    this.tweens.add({
      targets: runtime.image,
      x: Math.round(targetSlot.x),
      y: Math.round(targetSlot.y),
      angle: 0,
      duration: 320,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        runtime.image.setAlpha(1);
        runtime.image.setDepth(30);
        runtime.image.setAngle(0);
        runtime.image.setDisplaySize(rackWidth, rackHeight);
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });
        this.input.setDraggable(runtime.image, true);

        this.layoutRackTiles(false);
      },
    });
    /* NEWCODE */
```

---

#### Modification 2: In `layoutRackTiles()` (around lines 10615–10630)

##### Before Code:
```typescript
      // Layer overlapping tiles cleanly from left to right (selected tiles pop higher)
      runtime.image.setDepth(runtime.selected ? 50 + index : 10 + index);

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
```

##### After Code:
```typescript
      /* OLDCODE
      // Layer overlapping tiles cleanly from left to right (selected tiles pop higher)
      runtime.image.setDepth(runtime.selected ? 50 + index : 10 + index);

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      OLDCODE */
      /* NEWCODE */
      // Layer overlapping tiles cleanly from left to right (selected tiles pop higher)
      runtime.image.setDepth(runtime.selected ? 50 + index : 10 + index);

      // Safety check: Ensure every active rack tile is interactive with hand cursor and draggable
      if (!runtime.image.input || !runtime.image.input.enabled) {
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });
        this.input.setDraggable(runtime.image, true);
      }

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      /* NEWCODE */
```

---

## 5. Risk Assessment & Verification
* **Simplicity**: Code uses standard Phaser API (`setInteractive({ useHandCursor: true, draggable: true })` and `setDraggable(runtime.image, true)`), easily maintained by any junior developer.
* **Non-Breaking**: Does not modify event listeners, game state, or server communication. Only guarantees that rack tiles always have their Phaser input enabled and hand cursor active.
* **Edge Cases Protected**:
  1. Cancelling multiple pass tiles in rapid succession.
  2. Cancelling a pass tile and immediately selecting or dragging another tile.
  3. Dragging/reordering rack tiles while a cancelled tile is flying back.
  4. Resizing browser window or receiving table state updates while a cancelled tile is flying back.
