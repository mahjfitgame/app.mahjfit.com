# Phase 28 — Before / After Plan: Dead-Seat-Aware Opponent & Bot Discard Animation

## Goal
Ensure that in every multiplayer/bot combination (all bots, 2 humans + 2 bots, 3 humans + 1 bot, 4 humans, with or without dead seats), when any opponent or bot discards a tile:
1. The tile animates from the **actual discarding seat** (never from a skipped dead seat, and never placed statically on a dead user's screen).
2. Queued `opponent:discard` animations are not cancelled by an intervening `discards:set` / resync.

---

## File 1: `src/app/module/business/game/phaser/component.ts`

### 1A. Track `previousTurnSeatPos` and `lastPickedSeatPos`

#### Before
```ts
  private lastKnownTurnSeatPos: TableSeat | undefined = undefined;
```

And in the turn-tracking & wall-count effects:
```ts
    // Track active turn for fallback in discards
    effect(() => {
      const activeSeat = this.gameState.active_table_position();
      if (activeSeat) {
        this.lastKnownTurnSeatPos = activeSeat;
      }
    });
```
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
  private lastKnownTurnSeatPos: TableSeat | undefined = undefined;
  private previousTurnSeatPos: TableSeat | undefined = undefined;
  private lastPickedSeatPos: TableSeat | undefined = undefined;
```

```ts
    // Track active + previous turn for fallback in discards
    effect(() => {
      const activeSeat = this.gameState.active_table_position();
      if (activeSeat) {
        if (this.lastKnownTurnSeatPos && this.lastKnownTurnSeatPos !== activeSeat) {
          this.previousTurnSeatPos = this.lastKnownTurnSeatPos;
        }
        this.lastKnownTurnSeatPos = activeSeat;
      }
    });
```
```ts
      if (this.lastWallCount !== -1 && count < this.lastWallCount) {
        const currentTurnPos = this.gameState.active_table_position();
        if (currentTurnPos && currentTurnPos !== "bottom") {
          this.lastPickedSeatPos = currentTurnPos;
          this.phaser.events.emit("opponent:pick", { seat: currentTurnPos });
        }
      }
```

### 1B. Resolve discarder seat using `resolveDiscardSourceSeat(tile)` (dead-seat-aware)

#### Before
```ts
      if (addedTiles.length === 1 && count >= this.lastDiscardCount) {
        const tile = addedTiles[0];
        let seatPos: TableSeat | undefined | null = undefined;
        if (tile.gseat_id) {
          seatPos = this.gameState.seat_position_by_gseat_id()(tile.gseat_id);
        }
        if (!seatPos) {
          const claimFromSeatId = this.gameState.play_claim_from_seat();
          if (claimFromSeatId) {
            seatPos = this.gameState.seat_position_by_gseat_id()(claimFromSeatId);
          }
        }
        if (!seatPos) {
          const currentActiveSeat = this.gameState.active_table_position();
          if (currentActiveSeat) {
            const order: TableSeat[] = ["bottom", "right", "top", "left"];
            seatPos = order[(order.indexOf(currentActiveSeat) + 3) % 4];
          }
        }
        if (!seatPos && this.lastKnownTurnSeatPos) {
          seatPos = this.lastKnownTurnSeatPos;
        }

        if (seatPos && seatPos !== "bottom") {
          const priorDiscards = discards.filter(
            (t) => Number(t.tile_id) !== Number(tile.tile_id),
          );
          this.phaser.events.emit("discards:set", priorDiscards);
          this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
        } else {
          this.phaser.events.emit("discards:set", discards);
        }
      } else {
        this.phaser.events.emit("discards:set", discards);
      }
```

#### After
```ts
      if (addedTiles.length === 1 && count >= this.lastDiscardCount) {
        const tile = addedTiles[0];
        const seatPos = this.resolveDiscardSourceSeat(tile);
        this.lastPickedSeatPos = undefined;

        if (seatPos && seatPos !== "bottom") {
          const priorDiscards = discards.filter(
            (t) => Number(t.tile_id) !== Number(tile.tile_id),
          );
          this.phaser.events.emit("discards:set", priorDiscards);
          this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
        } else {
          this.phaser.events.emit("discards:set", discards);
        }
      } else {
        this.phaser.events.emit("discards:set", discards);
      }
```

With helper method:
```ts
  private resolveDiscardSourceSeat(tile: GameTileEntityGSDto): TableSeat | undefined {
    const deadStates = this.gameState.all_seat_dead_states();

    if (tile.gseat_id) {
      const fromTile = this.gameState.seat_position_by_gseat_id()(tile.gseat_id);
      if (fromTile) return fromTile;
    }

    const claimFromSeatId = this.gameState.play_claim_from_seat();
    if (claimFromSeatId) {
      const fromClaim = this.gameState.seat_position_by_gseat_id()(claimFromSeatId);
      if (fromClaim) return fromClaim;
    }

    if (this.lastPickedSeatPos && !deadStates[this.lastPickedSeatPos]) {
      return this.lastPickedSeatPos;
    }

    const currentActiveSeat = this.gameState.active_table_position();
    if (
      this.previousTurnSeatPos &&
      this.previousTurnSeatPos !== currentActiveSeat &&
      !deadStates[this.previousTurnSeatPos]
    ) {
      return this.previousTurnSeatPos;
    }

    // Walk backwards counter-clockwise while skipping any dead seats
    if (currentActiveSeat) {
      const order: TableSeat[] = ["bottom", "right", "top", "left"];
      const currentIndex = order.indexOf(currentActiveSeat);
      for (let offset = 3; offset >= 1; offset -= 1) {
        const candidate = order[(currentIndex + offset) % 4];
        if (!deadStates[candidate]) {
          return candidate;
        }
      }
    }

    return this.lastKnownTurnSeatPos;
  }
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### `renderDiscardsSet()` — skip static placement for tiles queued to animate in `pendingOpponentDiscardQueue`

#### Before
```ts
    // Add any missing discard tiles from authoritative list
    for (const discardId of authoritativeIds) {
      const existingSprite = this.findDiscardImage(discardId);
      if (existingSprite) continue;
```

#### After
```ts
    const queuedOpponentDiscardIds = new Set<number>(
      this.pendingOpponentDiscardQueue
        .map((item) => item.tile?.tile_id)
        .filter((id): id is number => id != null)
        .map((id) => Number(id)),
    );

    // Add any missing discard tiles from authoritative list
    for (const discardId of authoritativeIds) {
      if (queuedOpponentDiscardIds.has(discardId)) continue;
      const existingSprite = this.findDiscardImage(discardId);
      if (existingSprite) continue;
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero TypeScript / Angular template errors.
2. Test 3 human players + 1 bot where 1 human is declared dead:
   - When the bot picks and discards, verify on **both** living human devices AND the **dead** human's device that the tile animates smoothly from the **bot seat** to the discard area.
   - Verify 4-bot, 2+2, and 4-human games continue animating every discard from the correct seat.
