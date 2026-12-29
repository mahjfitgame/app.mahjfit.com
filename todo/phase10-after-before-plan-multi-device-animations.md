# Phase 10 Before/After Plan: Multi-Device Same-User Animations (Pick, Discard, Charleston Pass)

## Goal
When the same user is connected from multiple browsers/devices to the same game, align the **Pick**, **Discard**, and **Charleston Pass** animations on the secondary browser without altering any single-browser / single-device behavior.

---

## 1. `src/app/module/business/game/phaser/component.ts`

### 1a. Track Local Pick In-Flight (`~L191`, `L866`, `L1813`)

#### Before (`~L190`)
```ts
  private knownDiscardTileIds = new Set<number>();
  private lastKnownTurnSeatPos: TableSeat | undefined = undefined;
```

#### After
```ts
  private knownDiscardTileIds = new Set<number>();
  private lastKnownTurnSeatPos: TableSeat | undefined = undefined;
  /* NEWCODE: distinguishes local wall pick from a pick initiated on another device */
  private isLocalPickInFlight = false;
  /* NEWCODE */
```

#### Before (`L866–871` in `pick` error handler)
```ts
          case 'pick': {
            phaser.events.emit("pick:failed");
```

#### After
```ts
          case 'pick': {
            /* NEWCODE */
            this.isLocalPickInFlight = false;
            /* NEWCODE */
            phaser.events.emit("pick:failed");
```

#### Before (`L1813–1815`)
```ts
          onLocalPlayerPick: () => {
            void this.gameState.publishPickTile();
          },
```

#### After
```ts
          onLocalPlayerPick: () => {
            /* NEWCODE */
            this.isLocalPickInFlight = true;
            /* NEWCODE */
            void this.gameState.publishPickTile();
          },
```

### 1b. Emit `"bottom:remote-pick"` When Another Device Picks (`L993–999`)

#### Before
```ts
      if (this.lastWallCount !== -1 && count < this.lastWallCount) {
        const currentTurnPos = this.gameState.active_table_position();
        if (currentTurnPos && currentTurnPos !== "bottom") {
          this.phaser.events.emit("opponent:pick", { seat: currentTurnPos });
        }
      }
```

#### After
```ts
      if (this.lastWallCount !== -1 && count < this.lastWallCount) {
        const currentTurnPos = this.gameState.active_table_position();
        if (currentTurnPos && currentTurnPos !== "bottom") {
          this.phaser.events.emit("opponent:pick", { seat: currentTurnPos });
        /* NEWCODE: animate wall pick on secondary device (or auto-pick) when local browser did not initiate it */
        } else if (currentTurnPos === "bottom") {
          if (this.isLocalPickInFlight) {
            this.isLocalPickInFlight = false;
          } else {
            const rack = this.getSortedRack();
            const pickedTile = rack.length > 0 ? rack[rack.length - 1] : undefined;
            this.phaser.events.emit("bottom:remote-pick", { tile: pickedTile });
          }
        }
        /* NEWCODE */
      }
```

### 1c. Animate Bottom-Seat Discard From Another Device (`L1082–1094`)

#### Before
```ts
            /* NEWCODE: sync bottom-seat discards made from another device of the same user */
            if (seatPos === "bottom") {
              this.phaser.events.emit("discards:set", discards);
            } else if (seatPos) {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            /* NEWCODE */
```

#### After
```ts
            /* OLDCODE
            if (seatPos === "bottom") {
              this.phaser.events.emit("discards:set", discards);
            } else if (seatPos) {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            OLDCODE */
            /* NEWCODE: animate bottom-seat discards made from another device via processOpponentDiscard */
            if (seatPos) {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            /* NEWCODE */
```

---

## 2. `src/app/module/business/game/phaser/scenes/scene.ts`

### 2a. Register & Clean Up `"bottom:remote-pick"` (`create()` & `SHUTDOWN`)

- In `create()` (near `"opponent:pick"`):
  `this.game.events.on("bottom:remote-pick", this.handleBottomRemotePick, this);`
- In `SHUTDOWN`:
  `this.game.events.off("bottom:remote-pick", this.handleBottomRemotePick, this);`

### 2b. Implement `handleBottomRemotePick()`

Handles both WS arrival orders (`game.publish.play` before `game.publish.personal`, or `game.publish.personal` before `game.publish.play`):
- If `this.isPickAnimating || this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout`, return early.
- Resolve the picked tile (from `payload?.tile`, or the newest tile in `this.rackTiles` if `rack:set` already arrived).
- If the tile is already rendered in `this.tileMap` (`existingRuntime`), hide `existingRuntime.image.setAlpha(0)` during the flight and restore `setAlpha(1)` in `onComplete`.
- Set `this.isPickAnimating = true`, play `this.playSfx("pick-tile")`, and call `this.animateWallTileToSeat("bottom", pickedTile as any, targetSlot, () => { ... })`:
  - Inside `onComplete`: `this.isPickAnimating = false`, restore `existingRuntime.image.setAlpha(1)` if hidden, and call `this.reconcileRackTiles(false)`.

### 2c. Animate Synced Charleston Waiting Tiles on Secondary Browser (`L6913–6916`)

#### Before
```ts
      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
```

#### After
```ts
      /* OLDCODE
      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      OLDCODE */
      /* NEWCODE: animate waiting tiles on round advance (covers both multi-human and same-user secondary device) */
      const deferredIds = !this.isPassAnimating && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      /* NEWCODE */
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc -p tsconfig.app.json --noEmit` -> exit code `0`.
2. **Single Browser / Single Device:** Pick, Discard, and Charleston Pass behave identically with no double animations.
3. **Two Browsers (Same User):**
   - Pick on Browser A -> Browser B animates the picked tile flying from the wall into the rack.
   - Discard on Browser A -> Browser B animates the discarded tile flying from the bottom seat to the discard area.
   - Pass on Browser A -> Browser B animates the synced waiting tiles into the target seat rack.
