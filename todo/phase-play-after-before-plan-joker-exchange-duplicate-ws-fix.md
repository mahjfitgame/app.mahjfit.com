# Phase Play: Fix Duplicate Joker Exchange Events & "Tile not in hand." Errors (Before / After Plan)

## 1. Root Cause Analysis

When the local player clicks an exposed Joker to swap it with a matching tile in hand, the swap **succeeds on the first server request**, yet the client fires **dozens of duplicate `publishActionExchangeJoker` WebSocket events** within milliseconds (`1796474819811`..`1796474819816`), causing the backend to reject all subsequent duplicates with:

```text
[WS Error] state.ts:2100 game.subscribe.action.exchange.joker Tile not in hand.
```

Three bugs combine to produce this behavior:

1. **Duplicate `"pointerup"` Listeners Stack on Reused Bottom Exposure Images (`scene.ts`)**:
   - In `renderExposuresSet()`, bottom-player exposure tiles reuse the existing `Phaser.GameObjects.Image` from `this.tileMap.get(tile.tile_id)` instead of recreating the sprite.
   - `runtime.image.disableInteractive()` disables hit-testing, **not** previously attached event listeners.
   - Because `setupJokerInteraction()` is called on every `exposures:update` without calling `image.off("pointerup")` first, the same Joker sprite accumulates a new `"pointerup"` listener on every turn/state update (~100+ listeners by mid/late game).
   - One click on that Joker fires every stacked `"pointerup"` listener synchronously in the same frame.

2. **No In-Flight Swap Lock in Phaser (`scene.ts`)**:
   - `executeJokerSwap()` checks `this.turnStage !== GameTurnStageEnum.NEED_DISCARD`, which stays `NEED_DISCARD` even during/after a Joker swap.
   - It never checks `this.pendingLocalJokerSwap` or an `isJokerSwapInFlight` boolean before starting a new swap, so every stacked listener (or rapid click/drop) proceeds to call `onLocalPlayerJokerExchange()`.

3. **`ws.busy.*` Clears `pending_ws_action` Back to `null` (`state.ts` + `component.ts`)**:
   - In `state.ts:executeWsAction()`, when Call #2 enters while Call #1 is pending, it calls `this.emitActionFailure({ event: 'ws.busy.joker_exchange', ... })`.
   - `emitActionFailure()` unconditionally calls `this.clearWsActionWatchdog()` and `this.pending_ws_action.set(null)`.
   - Because Call #2 wipes `pending_ws_action` back to `null`, Call #3 sees no pending action and sends another `publishActionExchangeJoker` request to the server; Call #4 clears the lock; Call #5 sends again — repeating across all stacked callbacks (~66 requests sent).
   - Call #1 swaps the tile cleanly on the server, while Requests #2..#66 fail with `Tile not in hand.` and repeatedly trigger `joker-exchange:failed` + `resyncSceneFromAuthoritativeState()` in `component.ts`.

---

## 2. Files to Modify
- [src/app/module/business/game/phaser/scenes/scene.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts)
- [src/app/module/business/game/state/ws-action-coordinator.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/state/ws-action-coordinator.ts)
- [src/app/module/business/game/state/state.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/state/state.ts)
- [src/app/module/business/game/phaser/component.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts)

*(Plan only — no source files modified yet.)*

---

## 3. Before / After Code Changes

### File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change 1A — Add simple in-flight lock and fallback timer fields
**Location**: around line `156`

##### BEFORE
```ts
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
```

##### AFTER
```ts
  /* OLDCODE
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
  OLDCODE */
  /* NEWCODE */
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
  // Lock prevents starting a second Joker swap while one request/animation is already running
  private isJokerSwapInFlight: boolean = false;
  private jokerSwapFallbackTimer?: ReturnType<typeof setTimeout>;
  /* NEWCODE */
```

---

#### Change 1B — Add one shared helper to clear the Joker swap lock (`handleJokerExchangeFailed`, `resetOpponentJokerExchangeState`, `handleLocalBottomJokerExchange`)
**Location**: around lines `2197`, `10769`, and `11557`

##### BEFORE
```ts
  // Around line 2197
  private handleJokerExchangeFailed(): void {
    const pending = this.pendingLocalJokerSwap;
    this.pendingLocalJokerSwap = undefined;
```
```ts
  // Around line 10769
  private resetOpponentJokerExchangeState(): void {
    this.opponentJokerPickWaitTimer?.remove(false);
    this.opponentJokerPickWaitTimer = undefined;
    this.opponentDiscardWaitTimer?.remove(false);
    this.opponentDiscardWaitTimer = undefined;
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.activeOpponentJokerCleanup?.();
    this.activeOpponentJokerCleanup = undefined;
    this.opponentJokerExchangeQueue = [];
    this.isOpponentJokerExchangeAnimating = false;
    this.pendingPostJokerExposures = undefined;
    this.recentExchangeNaturalTileIds.clear();
  }
```
```ts
  // Around line 11557
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.pendingLocalJokerSwap = undefined;
          }
```

##### AFTER
```ts
  /* OLDCODE
  private handleJokerExchangeFailed(): void {
    const pending = this.pendingLocalJokerSwap;
    this.pendingLocalJokerSwap = undefined;
  OLDCODE */
  /* NEWCODE */
  private clearJokerSwapLock(): void {
    if (this.jokerSwapFallbackTimer) {
      clearTimeout(this.jokerSwapFallbackTimer);
      this.jokerSwapFallbackTimer = undefined;
    }
    this.isJokerSwapInFlight = false;
    this.pendingLocalJokerSwap = undefined;
  }

  private handleJokerExchangeFailed(): void {
    const pending = this.pendingLocalJokerSwap;
    this.clearJokerSwapLock();
  /* NEWCODE */
```
```ts
  private resetOpponentJokerExchangeState(): void {
    this.opponentJokerPickWaitTimer?.remove(false);
    this.opponentJokerPickWaitTimer = undefined;
    this.opponentDiscardWaitTimer?.remove(false);
    this.opponentDiscardWaitTimer = undefined;
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.activeOpponentJokerCleanup?.();
    this.activeOpponentJokerCleanup = undefined;
    this.opponentJokerExchangeQueue = [];
    this.isOpponentJokerExchangeAnimating = false;
    this.pendingPostJokerExposures = undefined;
    this.recentExchangeNaturalTileIds.clear();
    /* NEWCODE */
    this.clearJokerSwapLock();
    /* NEWCODE */
  }
```
```ts
          /* OLDCODE
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.pendingLocalJokerSwap = undefined;
          }
          OLDCODE */
          /* NEWCODE */
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.clearJokerSwapLock();
          }
          /* NEWCODE */
```

---

#### Change 1C — Remove old `"pointerup"` listeners before binding in `renderExposuresSet()` and `setupJokerInteraction()`
**Location**: around lines `6606-6610` and `8719-8765`

##### BEFORE
```ts
        // Inside renderExposuresSet() (around line 6606)
        runtime.image.disableInteractive();

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        }
```
```ts
  // Around line 8719
  private setupJokerInteraction(image: Phaser.GameObjects.Image, jokerTileId: number, targetSeat: TableSeat): void {
    image.setInteractive({ useHandCursor: true, draggable: false });
    this.input.setDraggable(image, false);

    // Store metadata on the image for drag-and-drop overlap detection
    image.setData("joker-swap-enabled", true);
    image.setData("joker-tile-id", jokerTileId);
    image.setData("joker-seat", targetSeat);

    // Simple single-click: if player has the matching tile in hand, swap immediately
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.executeJokerSwapForDoubleTap(image);
    });
  }

  private async executeJokerSwapForDoubleTap(jokerImage: Phaser.GameObjects.Image): Promise<void> {
    // Joker exchange is only legally permitted during your turn after picking a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;
```

##### AFTER
```ts
        /* OLDCODE
        runtime.image.disableInteractive();

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        }
        OLDCODE */
        /* NEWCODE */
        runtime.image.disableInteractive();
        runtime.image.off("pointerup");

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        } else {
          runtime.image.setData("joker-swap-enabled", false);
          runtime.image.setData("joker-tile-id", undefined);
          runtime.image.setData("joker-seat", undefined);
        }
        /* NEWCODE */
```
```ts
  private setupJokerInteraction(image: Phaser.GameObjects.Image, jokerTileId: number, targetSeat: TableSeat): void {
    image.setInteractive({ useHandCursor: true, draggable: false });
    this.input.setDraggable(image, false);

    // Store metadata on the image for drag-and-drop overlap detection
    image.setData("joker-swap-enabled", true);
    image.setData("joker-tile-id", jokerTileId);
    image.setData("joker-seat", targetSeat);

    /* OLDCODE
    // Simple single-click: if player has the matching tile in hand, swap immediately
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.executeJokerSwapForDoubleTap(image);
    });
    OLDCODE */
    /* NEWCODE */
    // Remove previous listener first because bottom exposure images are reused on every update
    image.off("pointerup");
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
      void this.executeJokerSwapForDoubleTap(image);
    });
    /* NEWCODE */
  }

  private async executeJokerSwapForDoubleTap(jokerImage: Phaser.GameObjects.Image): Promise<void> {
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
    /* NEWCODE */
    // Joker exchange is only legally permitted during your turn after picking a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;
```

---

#### Change 1D — Lock `executeJokerSwap()` and `handleJokerSwapDrop()` while a swap is in progress
**Location**: around lines `9059-9160`

##### BEFORE
```ts
  private async executeJokerSwap(
    jokerImage: Phaser.GameObjects.Image,
    replacement: TileRuntime,
    mode: "double-tap" | "drag-and-drop" = "double-tap"
  ): Promise<void> {
    // Clear active hint highlights on Joker exchange
    this.clearHintHighlights();
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;

    const numReplacementId = Number(rackReplacementTileId);
    const numJokerId = Number(targetJokerTileId);
    let rackIndex = this.rackOrder.findIndex((id) => Number(id) === numReplacementId);
    if (rackIndex === -1 && replacement.slotIndex !== undefined) {
      rackIndex = replacement.slotIndex;
    }
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: numReplacementId,
        jokerTileId: numJokerId,
        rackIndex: rackIndex,
        mode: mode,
      };
    }

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Fallback timer to return tile if server never confirms
    const fallbackTimer = setTimeout(() => {
      if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
        this.callbacks.onWsBlockedAction?.("swap Joker");
        return;
      }
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return false;
```

##### AFTER
```ts
  private async executeJokerSwap(
    jokerImage: Phaser.GameObjects.Image,
    replacement: TileRuntime,
    mode: "double-tap" | "drag-and-drop" = "double-tap"
  ): Promise<void> {
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
    /* NEWCODE */
    // Clear active hint highlights on Joker exchange
    this.clearHintHighlights();
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;

    /* OLDCODE
    const numReplacementId = Number(rackReplacementTileId);
    const numJokerId = Number(targetJokerTileId);
    let rackIndex = this.rackOrder.findIndex((id) => Number(id) === numReplacementId);
    if (rackIndex === -1 && replacement.slotIndex !== undefined) {
      rackIndex = replacement.slotIndex;
    }
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: numReplacementId,
        jokerTileId: numJokerId,
        rackIndex: rackIndex,
        mode: mode,
      };
    }

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Fallback timer to return tile if server never confirms
    const fallbackTimer = setTimeout(() => {
      if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
        this.callbacks.onWsBlockedAction?.("swap Joker");
        return;
      }
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }
    OLDCODE */
    /* NEWCODE */
    const numReplacementId = Number(rackReplacementTileId);
    const numJokerId = Number(targetJokerTileId);
    let rackIndex = this.rackOrder.findIndex((id) => Number(id) === numReplacementId);
    if (rackIndex === -1 && replacement.slotIndex !== undefined) {
      rackIndex = replacement.slotIndex;
    }

    // Lock before starting any async work or WS call
    this.isJokerSwapInFlight = true;
    this.pendingLocalJokerSwap = {
      fromTileId: numReplacementId,
      jokerTileId: numJokerId,
      rackIndex: Math.max(0, rackIndex),
      mode: mode,
    };

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    if (this.jokerSwapFallbackTimer) {
      clearTimeout(this.jokerSwapFallbackTimer);
    }
    // Fallback timer to unlock and return tile if server never confirms
    this.jokerSwapFallbackTimer = setTimeout(() => {
      if (this.isJokerSwapInFlight && this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
        this.callbacks.onWsBlockedAction?.("swap Joker");
        return;
      }
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
      }
    } else {
      this.clearJokerSwapLock();
    }
    /* NEWCODE */
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return false;
    /* NEWCODE */
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return false;
```

---

### File 2: `src/app/module/business/game/state/ws-action-coordinator.ts`

**Location**: around lines `46-56`

#### BEFORE
```ts
export interface GameActionErrorPayload {
    readonly id: number;
    readonly event: string;
    readonly message: string;
    readonly actionType?: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly isConnectionError?: boolean;
}
```

#### AFTER
```ts
/* OLDCODE
export interface GameActionErrorPayload {
    readonly id: number;
    readonly event: string;
    readonly message: string;
    readonly actionType?: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly isConnectionError?: boolean;
}
OLDCODE */
/* NEWCODE */
export interface GameActionErrorPayload {
    readonly id: number;
    readonly event: string;
    readonly message: string;
    readonly actionType?: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly isConnectionError?: boolean;
    readonly isBusy?: boolean;
}
/* NEWCODE */
```

---

### File 3: `src/app/module/business/game/state/state.ts`

**Location**: around lines `1826-1864` and `1979-1991`

#### BEFORE
```ts
    private emitActionFailure(options: {
        event: string;
        rawMessage: string;
        actionType?: WsGameActionType;
        tileId?: number;
        tileIds?: readonly number[];
        vote?: boolean;
        claimAction?: string;
        isConnectionError?: boolean;
    }): void {
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        this.clearWsActionWatchdog();
        this.pending_ws_action.set(null);

        const friendlyMessage = formatGameActionErrorMessage(
            actionType,
            options.rawMessage,
            options.isConnectionError === true,
        );

        this.wsErrorSeq += 1;
        this.play_action_error.set({
            id: this.wsErrorSeq,
            event: options.event,
            message: friendlyMessage,
            actionType,
            tileId,
            tileIds,
            vote,
            claimAction,
            isConnectionError: options.isConnectionError === true,
        });
    }
```
```ts
        const existingPending = this.pending_ws_action();
        if (existingPending && type !== 'order_tiles') {
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
            });
            return false;
        }
```

#### AFTER
```ts
    /* OLDCODE
    private emitActionFailure(options: {
        event: string;
        rawMessage: string;
        actionType?: WsGameActionType;
        tileId?: number;
        tileIds?: readonly number[];
        vote?: boolean;
        claimAction?: string;
        isConnectionError?: boolean;
    }): void {
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        this.clearWsActionWatchdog();
        this.pending_ws_action.set(null);

        const friendlyMessage = formatGameActionErrorMessage(
            actionType,
            options.rawMessage,
            options.isConnectionError === true,
        );

        this.wsErrorSeq += 1;
        this.play_action_error.set({
            id: this.wsErrorSeq,
            event: options.event,
            message: friendlyMessage,
            actionType,
            tileId,
            tileIds,
            vote,
            claimAction,
            isConnectionError: options.isConnectionError === true,
        });
    }
    OLDCODE */
    /* NEWCODE */
    private emitActionFailure(options: {
        event: string;
        rawMessage: string;
        actionType?: WsGameActionType;
        tileId?: number;
        tileIds?: readonly number[];
        vote?: boolean;
        claimAction?: string;
        isConnectionError?: boolean;
        preservePendingAction?: boolean;
    }): void {
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        // Do not clear pending_ws_action when rejecting a duplicate click (ws.busy.*)
        if (!options.preservePendingAction) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }

        const friendlyMessage = formatGameActionErrorMessage(
            actionType,
            options.rawMessage,
            options.isConnectionError === true,
        );

        this.wsErrorSeq += 1;
        this.play_action_error.set({
            id: this.wsErrorSeq,
            event: options.event,
            message: friendlyMessage,
            actionType,
            tileId,
            tileIds,
            vote,
            claimAction,
            isConnectionError: options.isConnectionError === true,
            isBusy: options.preservePendingAction === true,
        });
    }
    /* NEWCODE */
```
```ts
        const existingPending = this.pending_ws_action();
        if (existingPending && type !== 'order_tiles') {
            /* OLDCODE
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
            });
            OLDCODE */
            /* NEWCODE */
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                preservePendingAction: true,
            });
            /* NEWCODE */
            return false;
        }
```

---

### File 4: `src/app/module/business/game/phaser/component.ts`

**Location**: around lines `1250-1255`

#### BEFORE
```ts
      untracked(() => {
        const phaser = this.phaser!;
        this.pendingDiscardTileId = null;

        switch (err.actionType) {
```

#### AFTER
```ts
      untracked(() => {
        const phaser = this.phaser!;
        /* NEWCODE */
        // If rejected locally because another action is already syncing, do not roll back the active move
        if (err.isBusy) {
          this.showActionErrorToast(err.message || 'Previous move is still syncing.');
          return;
        }
        /* NEWCODE */
        this.pendingDiscardTileId = null;

        switch (err.actionType) {
```

---

## 4. Verification Plan (Once Applied)

1. Run TypeScript & Angular compilation checks:
   - `npx tsc --noEmit`
   - `npx ngc -p tsconfig.app.json --noEmit`
2. Run existing unit tests:
   - `npx vitest run`
3. Manual browser verification:
   - Play until late game (30+ discards / many `exposures:update` cycles) with an exposed Joker in the bottom exposure tray and a matching natural tile in hand.
   - Single-click (or drag-and-drop) the Joker once → confirm only **1** `publishActionExchangeJoker` WS message is emitted, the swap animates smoothly, and **0** `Tile not in hand.` errors appear in console.
   - Rapidly double-click / multi-tap an exposed Joker → confirm only **1** swap request hits the server and no rollback errors occur.
