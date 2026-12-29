# Phase Play: After/Before Plan — Bottom Seat Discard Tile Animation & Failure Rollback

## Goal
Fix the bottom-seat discard animation (double-click & drag-and-drop) so the discarded tile smoothly traverses all the way to the discard area without being killed mid-flight by incoming WebSocket updates or hidden behind exposure/UI layers, while also safely rolling back to the rack if the WebSocket discard fails or is rejected by the server.

## Root Cause Summary
1. `snapTileToDiscard` starts a 900ms flight tween (`ANIMATION_SPEED`) and immediately sends `onLocalPlayerDiscard(numTileId)` over WebSocket.
2. When the server responds (~50–150ms later, while the tile is only over the bottom exposure panel), `rack:set` → `resize()` → `layoutDiscardTiles(false)` → `scrollToBottomDiscard(false)` → `updateDiscardTilePositions()` calls `this.tweens.killTweensOf(runtime.image)` and snaps `runtime.image` directly to the discard grid slot.
3. Moving `runtime.image` into `this.discardContainer` (depth `35`, Canvas-masked to `discardArea`) before the flight finishes causes it to pass behind exposure tiles (depth `42`) and instruction UI (depth `50`), or get clipped in Canvas mode.
4. If `publishDiscardTile` fails or the server returns an error via `subscribeError`, nothing rolls back `runtime.zone`, `rackOrder`, `discardedTileIds`, or `canDiscard`.

## Design Overview (Option 1 — Simple & Unbreakable)
- **Flight Isolation:** Track flying discard tile IDs in `animatingDiscardTileIds: Set<number>`. Keep the flying tile on the scene root at `depth = 190` during flight, and skip it in `layoutDiscardTiles` and `updateDiscardTilePositions`.
- **Tween-Driven Docking:** Pass `onComplete` and `onStop` callbacks to `animateDiscardDrop` (replacing `setTimeout`). When the flight completes, dock the tile into `discardContainer`, recalculate its final slot (in case of scroll/resize), reflow the rack, and clear the preview.
- **Error Rollback:** Track `lastOptimisticDiscardTileId` in `PhaserComponent` and `pendingLocalDiscard` in `PhaserScene`. If `publishDiscardTile` rejects or `play_action_error` fires, emit `"discard:failed"` and smoothly animate the tile back to its original rack slot.

---

## 1. `src/app/module/business/game/phaser/animation.ts`

### Change: Add optional `onComplete` and `onStop` callbacks to `animateDiscardDrop`

#### Before
```ts
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut"
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease,
    });
  }
```

#### After
```ts
  /* OLDCODE
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut"
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease,
    });
  }
  OLDCODE */
  /* NEWCODE */
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut",
    onComplete?: () => void,
    onStop?: () => void
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease,
      onComplete: () => {
        onComplete?.();
      },
      onStop: () => {
        onStop?.();
      },
    });
  }
  /* NEWCODE */
```

---

## 2. `src/app/module/business/game/phaser/component.ts`

### 2.1 Add `lastOptimisticDiscardTileId` state field

#### Before
```ts
export class PhaserComponent implements AfterViewInit {
  private pendingDiscardTileId: number | null = null;
```

#### After
```ts
export class PhaserComponent implements AfterViewInit {
  private pendingDiscardTileId: number | null = null;
  /* NEWCODE */
  private lastOptimisticDiscardTileId: number | null = null;
  /* NEWCODE */
```

### 2.2 Handle server-side errors in `play_action_error` effect

#### Before
```ts
    effect(() => {
      const err = this.gameState.play_action_error();
      if (!this.phaser || !this.sceneReady() || !err) return;
      /* NEWCODE */
      // Reset any pending discard if an action error occurred on the backend
      this.pendingDiscardTileId = null;
      /* NEWCODE */
      if (err.event === 'game.subscribe.action.charlestone' || err.event === 'game.subscribe.action.pass_round') {
        this.phaser.events.emit("pass:failed");
        this.notify.error(err.message || 'An error occurred during the pass.');
      }
    });
```

#### After
```ts
    effect(() => {
      const err = this.gameState.play_action_error();
      if (!this.phaser || !this.sceneReady() || !err) return;
      /* OLDCODE
      // Reset any pending discard if an action error occurred on the backend
      this.pendingDiscardTileId = null;
      if (err.event === 'game.subscribe.action.charlestone' || err.event === 'game.subscribe.action.pass_round') {
        this.phaser.events.emit("pass:failed");
        this.notify.error(err.message || 'An error occurred during the pass.');
      }
      OLDCODE */
      /* NEWCODE */
      this.pendingDiscardTileId = null;
      if (err.event === 'game.subscribe.action.charlestone' || err.event === 'game.subscribe.action.pass_round') {
        this.phaser.events.emit("pass:failed");
        this.notify.error(err.message || 'An error occurred during the pass.');
      } else if (this.lastOptimisticDiscardTileId !== null) {
        const failedTileId = this.lastOptimisticDiscardTileId;
        this.lastOptimisticDiscardTileId = null;
        this.knownDiscardTileIds.delete(failedTileId);
        this.phaser.events.emit("discard:failed", { tileId: failedTileId });
        this.notify.error(err.message || 'Unable to discard tile.');
      }
      /* NEWCODE */
    });
```

### 2.3 Catch rejected WebSocket promises on discard & clear tracking on success

#### Before (in `play_turn_stage` effect)
```ts
      if (turnStage === GameTurnStageEnum.NEED_DISCARD && this.pendingDiscardTileId !== null) {
        // console.log(`[Component] Automatically firing pending discard tile ${this.pendingDiscardTileId}...`);
        this.gameState.publishDiscardTile(this.pendingDiscardTileId);
        this.pendingDiscardTileId = null;
      }
```

#### After (in `play_turn_stage` effect)
```ts
      if (turnStage === GameTurnStageEnum.NEED_DISCARD && this.pendingDiscardTileId !== null) {
        /* OLDCODE
        // console.log(`[Component] Automatically firing pending discard tile ${this.pendingDiscardTileId}...`);
        this.gameState.publishDiscardTile(this.pendingDiscardTileId);
        this.pendingDiscardTileId = null;
        OLDCODE */
        /* NEWCODE */
        const tileIdToDiscard = this.pendingDiscardTileId;
        this.pendingDiscardTileId = null;
        this.lastOptimisticDiscardTileId = tileIdToDiscard;
        this.gameState.publishDiscardTile(tileIdToDiscard).catch((err) => {
          console.warn("publishDiscardTile failed:", err);
          if (this.lastOptimisticDiscardTileId === tileIdToDiscard) {
            this.lastOptimisticDiscardTileId = null;
            this.knownDiscardTileIds.delete(tileIdToDiscard);
            this.phaser?.events.emit("discard:failed", { tileId: tileIdToDiscard });
            this.notify.error('Failed to discard tile. Please try again.');
          }
        });
        /* NEWCODE */
      }
```

#### Before (in `onLocalPlayerDiscard` callback)
```ts
          onLocalPlayerDiscard: (tileId) => {
            if (this.gameState.play_turn_stage() === GameTurnStageEnum.NEED_EXPOSURE) {
              this.pendingDiscardTileId = tileId;
              // console.log(`[Component] Saved pending discard tile ${tileId} while waiting for exposure API...`);
            } else {
              this.gameState.publishDiscardTile(tileId);
            }
            this.knownDiscardTileIds.add(tileId);
          },
```

#### After (in `onLocalPlayerDiscard` callback)
```ts
          /* OLDCODE
          onLocalPlayerDiscard: (tileId) => {
            if (this.gameState.play_turn_stage() === GameTurnStageEnum.NEED_EXPOSURE) {
              this.pendingDiscardTileId = tileId;
              // console.log(`[Component] Saved pending discard tile ${tileId} while waiting for exposure API...`);
            } else {
              this.gameState.publishDiscardTile(tileId);
            }
            this.knownDiscardTileIds.add(tileId);
          },
          OLDCODE */
          /* NEWCODE */
          onLocalPlayerDiscard: (tileId) => {
            this.lastOptimisticDiscardTileId = tileId;
            this.knownDiscardTileIds.add(tileId);

            if (this.gameState.play_turn_stage() === GameTurnStageEnum.NEED_EXPOSURE) {
              this.pendingDiscardTileId = tileId;
            } else {
              this.gameState.publishDiscardTile(tileId).catch((err) => {
                console.warn("publishDiscardTile failed:", err);
                if (this.lastOptimisticDiscardTileId === tileId) {
                  this.lastOptimisticDiscardTileId = null;
                  this.knownDiscardTileIds.delete(tileId);
                  this.phaser?.events.emit("discard:failed", { tileId });
                  this.notify.error('Failed to discard tile. Please try again.');
                }
              });
            }
          },
          /* NEWCODE */
```

#### Clear `lastOptimisticDiscardTileId` when `play_discards_tiles` confirms the tile (in `play_discards_tiles` effect)
```ts
      // Inside play_discards_tiles effect, when count > this.lastDiscardCount:
      if (this.lastOptimisticDiscardTileId !== null) {
        const isConfirmed = discards.some(t => Number(t.tile_id) === this.lastOptimisticDiscardTileId);
        if (isConfirmed) {
          this.lastOptimisticDiscardTileId = null;
        }
      }
```

---

## 3. `src/app/module/business/game/phaser/scenes/scene.ts`

### 3.1 Add flight tracking and rollback state fields

#### Before
```ts
  private animatingPickTileId?: number;
```

#### After
```ts
  private animatingPickTileId?: number;
  /* NEWCODE */
  private readonly animatingDiscardTileIds = new Set<number>();
  private pendingLocalDiscard?: { tileId: number; originalRackIndex: number };
  /* NEWCODE */
```

### 3.2 Register `"discard:failed"` event listener (next to `"pass:failed"`)

#### Before
```ts
    this.game.events.on("pass:failed", this.handlePassFailed, this);
```

#### After
```ts
    this.game.events.on("pass:failed", this.handlePassFailed, this);
    /* NEWCODE */
    this.game.events.on("discard:failed", this.handleDiscardFailed, this);
    /* NEWCODE */
```
*(Also remove it in scene shutdown cleanup alongside `pass:failed`: `this.game.events.off("discard:failed", this.handleDiscardFailed, this);`)*

### 3.3 Clean up `animatingDiscardTileIds` if a tile is claimed mid-flight

#### Before (in `handleResolvedClaimPresentation`)
```ts
    if (existingImage) {
      this.tweens.killTweensOf(existingImage);
```

#### After (in `handleResolvedClaimPresentation`)
```ts
    if (existingImage) {
      /* NEWCODE */
      this.animatingDiscardTileIds.delete(tileId);
      /* NEWCODE */
      this.tweens.killTweensOf(existingImage);
```

### 3.4 Isolate flying discard tile in `snapTileToDiscard`

#### Before
```ts
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);

    this.removeFromRackOrder(numTileId);

    if (!this.discardedTileIds.includes(numTileId)) {
      this.discardedTileIds.push(numTileId);
    }
    this.addDiscardSlot(numTileId);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(numTileId);

    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", numTileId);

    const grid = this.discardGrid();
    let slotIndex = this.discardSlotIndex(
      numTileId,
      this.discardedTileIds.indexOf(numTileId),
    );
    // Prevent negative slot indices from placing tiles above the discard grid
    if (slotIndex < 0) {
      slotIndex = Math.max(0, this.discardedTileIds.length - 1);
    }
    const slot = this.discardSlotFor(slotIndex, grid);
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }

    this.tweens.killTweensOf(runtime.image);

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );

    this.playHaptic("tile-discard");
    try {
      this.playTileDiscardVoice(runtime.vm);
    } catch (e) {
      console.warn("[PhaserScene] Could not play tile discard voice:", e);
    }

    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, duration);

    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    // Display enlarged visual of local player's discarded tile at center of buttons
    this.updateLatestDiscardVisual(runtime.vm);
    this.callbacks.onLocalPlayerDiscard(numTileId);
```

#### After
```ts
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    /* NEWCODE */
    const originalRackIndex = this.rackOrder.indexOf(numTileId);
    this.pendingLocalDiscard = { tileId: numTileId, originalRackIndex };
    this.animatingDiscardTileIds.add(numTileId);
    /* NEWCODE */

    this.removeFromRackOrder(numTileId);

    if (!this.discardedTileIds.includes(numTileId)) {
      this.discardedTileIds.push(numTileId);
    }
    this.addDiscardSlot(numTileId);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(numTileId);

    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", numTileId);

    /* NEWCODE */
    // Scroll discard grid before computing slot so the tile flies to the exact final Y position
    this.scrollToBottomDiscard(false);
    /* NEWCODE */

    const grid = this.discardGrid();
    let slotIndex = this.discardSlotIndex(
      numTileId,
      this.discardedTileIds.indexOf(numTileId),
    );
    // Prevent negative slot indices from placing tiles above the discard grid
    if (slotIndex < 0) {
      slotIndex = Math.max(0, this.discardedTileIds.length - 1);
    }
    const slot = this.discardSlotFor(slotIndex, grid);
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);

    /* OLDCODE
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }
    OLDCODE */
    /* NEWCODE */
    // Keep the flying tile at scene root with high depth so it flies above exposures/UI and is not masked
    if (runtime.image.parentContainer) {
      runtime.image.parentContainer.remove(runtime.image, false);
    }
    runtime.image.setDepth(190).setVisible(true).setAlpha(1);
    /* NEWCODE */

    this.tweens.killTweensOf(runtime.image);

    /* OLDCODE
    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );
    OLDCODE */
    /* NEWCODE */
    const dockDiscardTile = () => {
      if (!this.animatingDiscardTileIds.has(numTileId)) return;
      this.animatingDiscardTileIds.delete(numTileId);

      // If the tile was destroyed or claimed during flight, do not dock it
      if (!runtime.image.active || runtime.zone !== "discard") return;

      if (runtime.image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(runtime.image);
      }

      // Recompute final slot in case the window resized or scrolled during flight
      const latestGrid = this.discardGrid();
      const latestIndex = this.discardedTileIds.indexOf(numTileId);
      let latestSlotIdx = this.discardSlotIndex(numTileId, latestIndex);
      if (latestSlotIdx < 0) {
        latestSlotIdx = Math.max(0, this.discardedTileIds.length - 1);
      }
      const latestSlot = this.discardSlotFor(latestSlotIdx, latestGrid);

      runtime.image.setDisplaySize(latestGrid.tileWidth, latestGrid.tileHeight);
      runtime.image.setPosition(Math.round(latestSlot.x), Math.round(latestSlot.y));

      const area = this.layout.discardArea;
      const tileTop = latestSlot.y - latestGrid.tileHeight / 2;
      const tileBottom = latestSlot.y + latestGrid.tileHeight / 2;
      runtime.image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);

      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    };

    const safetyTimer = this.time.delayedCall(flightDuration + 150, () => {
      dockDiscardTile();
    });

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease,
      () => {
        safetyTimer.remove(false);
        dockDiscardTile();
      },
      () => {
        safetyTimer.remove(false);
        this.animatingDiscardTileIds.delete(numTileId);
      }
    );
    /* NEWCODE */

    this.playHaptic("tile-discard");
    try {
      this.playTileDiscardVoice(runtime.vm);
    } catch (e) {
      console.warn("[PhaserScene] Could not play tile discard voice:", e);
    }

    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    /* OLDCODE
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, duration);
    OLDCODE */

    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    // Display enlarged visual of local player's discarded tile at center of buttons
    this.updateLatestDiscardVisual(runtime.vm);
    this.callbacks.onLocalPlayerDiscard(numTileId);
```

### 3.5 Skip flying tiles in `updateDiscardTilePositions` and `layoutDiscardTiles`

#### Before (in `updateDiscardTilePositions`)
```ts
    // Scroll personal discards
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
      this.tweens.killTweensOf(runtime.image);
      runtime.image.setPosition(Math.round(slot.x), Math.round(slot.y));
    });
```

#### After (in `updateDiscardTilePositions`)
```ts
    // Scroll personal discards
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);
      /* NEWCODE */
      // Do not interrupt a tile currently flying from the rack to the discard area
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
      this.tweens.killTweensOf(runtime.image);
      runtime.image.setPosition(Math.round(slot.x), Math.round(slot.y));
    });
```

#### Before (in `layoutDiscardTiles`)
```ts
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;

      const numericId = Number(id);
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
```
*(and in the visibility loop at the bottom of `layoutDiscardTiles`)*
```ts
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);
```

#### After (in `layoutDiscardTiles`)
```ts
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;

      const numericId = Number(id);
      /* NEWCODE */
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
```
*(and in the visibility loop at the bottom of `layoutDiscardTiles`)*
```ts
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);
      /* NEWCODE */
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
```

### 3.6 Add `handleDiscardFailed` rollback method in `PhaserScene`

#### New Method
```ts
  /* NEWCODE */
  /** Rolls back an optimistic local discard if the WebSocket call fails or is rejected by the server. */
  private handleDiscardFailed(payload?: { tileId?: number }): void {
    const tileId = payload?.tileId ?? this.pendingLocalDiscard?.tileId;
    if (tileId == null) return;

    const originalIndex = this.pendingLocalDiscard?.tileId === tileId
      ? this.pendingLocalDiscard.originalRackIndex
      : this.rackOrder.length;
    this.pendingLocalDiscard = undefined;
    this.animatingDiscardTileIds.delete(tileId);

    // Remove from discard tracking lists
    const discardedIdx = this.discardedTileIds.indexOf(tileId);
    if (discardedIdx !== -1) {
      this.discardedTileIds.splice(discardedIdx, 1);
    }
    this.removeFromDiscardOrder(tileId);

    const runtime = this.tileMap.get(tileId);
    if (runtime && runtime.image.active) {
      this.tweens.killTweensOf(runtime.image);

      if (runtime.image.parentContainer === this.discardContainer) {
        this.discardContainer.remove(runtime.image, false);
      }

      runtime.zone = "rack";
      runtime.selected = false;
      runtime.isDragging = false;
      runtime.image.setData("discard-id", undefined);
      runtime.image.setDepth(30);
      runtime.image.setVisible(true).setAlpha(1);
      this.applyTileTextureFilter(runtime.image, true);

      runtime.image.removeAllListeners();
      this.registerTileInput(runtime);

      if (!this.rackOrder.includes(tileId)) {
        const safeIdx = Phaser.Math.Clamp(originalIndex, 0, this.rackOrder.length);
        this.rackOrder.splice(safeIdx, 0, tileId);
      }
      this.reindexRackRuntimeSlots();
    }

    // Re-enable discard if it is still the local player's turn
    if (this.tablePhase === GamePhaseEnum.PLAYING && this.stateManager.isPersonalTurn) {
      this.canDiscard = true;
    }

    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.layoutRackTiles(true);
    this.layoutDiscardTiles(false);
    this.updateInstructionText();
    this.updatePassButtonState();
  }
  /* NEWCODE */
```

---

## Verification Checklist
1. **Double-click discard:** Tile flies smoothly from rack slot at `depth = 190` over the bottom exposure panel and lands in the discard grid; `rack:set` / `rack:order` arriving mid-flight does not interrupt the tween.
2. **Drag-and-drop discard:** Tile flies smoothly from release point into the discard grid and docks into `discardContainer`.
3. **Canvas & WebGL:** Tile remains visible throughout the entire flight in both Canvas and WebGL modes.
4. **WebSocket failure / server error:** Tile animates smoothly back to its original rack slot, becomes interactive/draggable again, and `canDiscard` is restored.
5. **Mid-flight opponent claim:** `animatingDiscardTileIds` is cleared in `handleResolvedClaimPresentation`, and the claim animation proceeds normally.
