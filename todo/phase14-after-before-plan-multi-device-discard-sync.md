# Phase 14 Before/After Plan: Multi-Device Same-User Discard Sync

## Summary
Ensure discards made on one browser/device are never silently dropped on a second browser/device for the same player, while keeping single-browser discard animations unchanged:
1. When `seatPos` is `"bottom"` **or** `undefined` (`!seatPos`), always emit `"discards:set"` instead of silently skipping the tile while still adding it to `knownDiscardTileIds`.
2. When an `"opponent:discard"` animates the latest tile, pass `discards.slice(0, -1)` to `"discards:set"` so any previously missed earlier discard is reconciled immediately (no-op in single-browser play because `renderDiscardsSet` skips tiles already in `discardSlotOrder`).
3. When `count < this.lastDiscardCount` (e.g., after a claim), also emit `"discards:set"` so any unrendered discard is reconciled.

---

## 1. `src/app/module/business/game/phaser/component.ts`

### Before (`L1070-L1145`)
```ts
      // A resolved claim removes a tile from the authoritative discard rack.
      // Forget removed physical IDs so an approved reverse-CALL update can
      // render that same tile back into the discard area later.
      if (count < this.lastDiscardCount) {
        const currentDiscardIds = new Set(
          discards
            .map((tile) => tile.tile_id)
            .filter((tileId): tileId is number => tileId != null),
        );
        this.knownDiscardTileIds.clear();
        for (const tileId of currentDiscardIds) {
          this.knownDiscardTileIds.add(tileId);
        }
        this.lastDiscardCount = count;
        return;
      }

      if (count > this.lastDiscardCount) {
        if (count - this.lastDiscardCount > 1) {
          // Bulk load (e.g. from initial API fetch) - render them statically
          this.phaser.events.emit("discards:set", discards);
          for (const tile of discards) {
            if (tile.tile_id != null) {
              this.knownDiscardTileIds.add(tile.tile_id);
            }
          }
        } else {
          // Normal single discard - animate it
          const newTiles = discards.filter(t => t.tile_id != null && !this.knownDiscardTileIds.has(t.tile_id));
          for (const tile of newTiles) {
            this.knownDiscardTileIds.add(tile.tile_id as number);
            let seatPos: TableSeat | undefined | null = undefined;
            if (tile.gseat_id) {
              const seatPosFn = this.gameState.seat_position_by_gseat_id();
              seatPos = seatPosFn(tile.gseat_id);
            }

            // Try to infer seat from claim state first
            if (!seatPos) {
              const claimFromSeatId = this.gameState.play_claim_from_seat();
              if (claimFromSeatId) {
                const seatPosFn = this.gameState.seat_position_by_gseat_id();
                seatPos = seatPosFn(claimFromSeatId);
              }
            }

            // Fallback based on the NEW active turn. The discarder is always the player just before the new active turn.
            if (!seatPos) {
              const currentActiveSeat = this.gameState.active_table_position();
              if (currentActiveSeat) {
                const order: TableSeat[] = ["bottom", "right", "top", "left"];
                const currentIndex = order.indexOf(currentActiveSeat);
                seatPos = order[(currentIndex + 3) % 4];
              }
            }

            // Absolute fallback to last known turn if previous fallbacks fail
            if (!seatPos && this.lastKnownTurnSeatPos) {
              seatPos = this.lastKnownTurnSeatPos;
            }

            /* OLDCODE
            if (seatPos && seatPos !== "bottom") {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            OLDCODE */
            /* NEWCODE: sync bottom-seat discards made from another device of the same user */
            if (seatPos === "bottom") {
              this.phaser.events.emit("discards:set", discards);
            } else if (seatPos) {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            /* NEWCODE */
          }
        }
        this.lastDiscardCount = count;
      }
```

### After
```ts
      // A resolved claim removes a tile from the authoritative discard rack.
      // Forget removed physical IDs so an approved reverse-CALL update can
      // render that same tile back into the discard area later.
      if (count < this.lastDiscardCount) {
        const currentDiscardIds = new Set(
          discards
            .map((tile) => tile.tile_id)
            .filter((tileId): tileId is number => tileId != null),
        );
        this.knownDiscardTileIds.clear();
        for (const tileId of currentDiscardIds) {
          this.knownDiscardTileIds.add(tileId);
        }
        // NEWCODE: reconcile any remaining discards not yet rendered
        this.phaser.events.emit("discards:set", discards);
        // NEWCODE
        this.lastDiscardCount = count;
        return;
      }

      if (count > this.lastDiscardCount) {
        if (count - this.lastDiscardCount > 1) {
          // Bulk load (e.g. from initial API fetch) - render them statically
          this.phaser.events.emit("discards:set", discards);
          for (const tile of discards) {
            if (tile.tile_id != null) {
              this.knownDiscardTileIds.add(tile.tile_id);
            }
          }
        } else {
          // Normal single discard - animate it
          const newTiles = discards.filter(t => t.tile_id != null && !this.knownDiscardTileIds.has(t.tile_id));
          for (const tile of newTiles) {
            this.knownDiscardTileIds.add(tile.tile_id as number);
            let seatPos: TableSeat | undefined | null = undefined;
            if (tile.gseat_id) {
              const seatPosFn = this.gameState.seat_position_by_gseat_id();
              seatPos = seatPosFn(tile.gseat_id);
            }

            // Try to infer seat from claim state first
            if (!seatPos) {
              const claimFromSeatId = this.gameState.play_claim_from_seat();
              if (claimFromSeatId) {
                const seatPosFn = this.gameState.seat_position_by_gseat_id();
                seatPos = seatPosFn(claimFromSeatId);
              }
            }

            // Fallback based on the NEW active turn. The discarder is always the player just before the new active turn.
            if (!seatPos) {
              const currentActiveSeat = this.gameState.active_table_position();
              if (currentActiveSeat) {
                const order: TableSeat[] = ["bottom", "right", "top", "left"];
                const currentIndex = order.indexOf(currentActiveSeat);
                seatPos = order[(currentIndex + 3) % 4];
              }
            }

            // Absolute fallback to last known turn if previous fallbacks fail
            if (!seatPos && this.lastKnownTurnSeatPos) {
              seatPos = this.lastKnownTurnSeatPos;
            }

            /* OLDCODE
            if (seatPos && seatPos !== "bottom") {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            if (seatPos === "bottom") {
              this.phaser.events.emit("discards:set", discards);
            } else if (seatPos) {
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            OLDCODE */
            /* NEWCODE: never drop a discard when seatPos is unresolved, and reconcile any missed prior discards */
            if (seatPos === "bottom" || !seatPos) {
              this.phaser.events.emit("discards:set", discards);
            } else {
              if (discards.length > 1) {
                this.phaser.events.emit("discards:set", discards.slice(0, -1));
              }
              this.phaser.events.emit("opponent:discard", { seat: seatPos, tile });
            }
            /* NEWCODE */
          }
        }
        this.lastDiscardCount = count;
      }
```

---

## Verification Plan
1. Run `npx tsc -p tsconfig.app.json --noEmit`.
2. Test with 2 browsers signed in as the same player: discard `W` from Browser 1 and verify Browser 2 shows `W` as well as subsequent bot discards `S, S, E` in the exact same order.
3. Test with 1 browser to confirm discard animations and claim removals behave identically to before.
