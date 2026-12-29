# Before & After Plan: Fix Missing Discarded Tiles & Exposures on Page Reload

## 1. Root Cause
When reloading an active game, `startGame` can populate game signals (`play_discards_tiles`, `all_seat_exposures`, etc.) **before** Phaser finishes booting and fires `"table:ready"`.
Two issues in `src/app/module/business/game/phaser/component.ts` prevent those tiles from rendering:
1. **`effect()` short-circuit skips `this.sceneReady()`:** Checking `if (!this.phaser || !this.sceneReady())` or `if (this.phaser && this.sceneReady())` before `this.phaser` is created skips reading `this.sceneReady()`. Angular therefore never tracks `sceneReady()`, so `this.sceneReady.set(true)` inside `"table:ready"` never re-runs those effects.
2. **Missing initial `"discards:set"` & `"exposures:update"` in `"table:ready"`:** `"table:ready"` emits rack, phase, and seat info, but never emits initial discards or exposures.

---

## 2. Mandatory Invariants
1. **Do NOT read or follow `todo/Frontend Development.txt`.**
2. **Do NOT remove existing code:** Wrap replaced blocks in `/* OLDCODE ... OLDCODE */` and new code in `/* NEWCODE ... NEWCODE */`.
3. **Keep code simple & maintainable** (plain variables and straightforward `if` checks).

---

## 3. File to Modify
- `src/app/module/business/game/phaser/component.ts`

---

## 4. Before & After Code Snippets

### Part A: Read `this.sceneReady()` Before `this.phaser` in Reactive Effects (`lines ~1243–1702`)

#### 1. Wall Count & Discards Effects (`lines ~1243–1266`)

##### BEFORE:
```typescript
    // Wall Count
    effect(() => {
      const count = this.gameState.play_wall_count();
      if (!this.phaser || !this.sceneReady()) {
        this.lastWallCount = count;
        return;
      }
      ...
    });

    effect(() => {
      const discards = this.gameState.play_discards_tiles();
      const count = discards.length;
      if (!this.phaser || !this.sceneReady()) {
        return;
      }
```

##### AFTER:
```typescript
    // Wall Count
    effect(() => {
      const isReady = this.sceneReady();
      const count = this.gameState.play_wall_count();
      if (!this.phaser || !isReady) {
        this.lastWallCount = count;
        return;
      }
      ...
    });

    effect(() => {
      const isReady = this.sceneReady();
      const discards = this.gameState.play_discards_tiles();
      const count = discards.length;
      if (!this.phaser || !isReady) {
        return;
      }
```

#### 2. Pick, Discard, Claim Offer, & Active Seat Effects (`lines ~1456–1499`)

##### BEFORE:
```typescript
    effect(() => {
      const canPick = this.gameState.canPickTile();
      if (!this.phaser || !this.sceneReady()) return;
      this.phaser.events.emit("wall:set-pick-mode", canPick);
    });

    effect(() => {
      const canDiscard = this.gameState.canDiscard();
      if (!this.phaser || !this.sceneReady()) return;
      this.phaser.events.emit("rack:set-discard-mode", canDiscard);
    });

    effect(() => {
      const phase = this.gameState.play_phase();
      const isClaimPhase = phase === GamePhaseEnum.CLAIM || phase === GamePhaseEnum.PLAYING;
      if (!this.phaser || !this.sceneReady()) return;
      ...
    });

    effect(() => {
      const activePosition = this.gameState.active_table_position();
      const isPersonalTurn = this.gameState.play_current_turn_seat_id() === this.gameState.personal_seat_id();
      if (this.phaser && this.sceneReady()) {
        this.phaser.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn: isPersonalTurn
        });
      }
    });
```

##### AFTER:
```typescript
    effect(() => {
      const isReady = this.sceneReady();
      const canPick = this.gameState.canPickTile();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("wall:set-pick-mode", canPick);
    });

    effect(() => {
      const isReady = this.sceneReady();
      const canDiscard = this.gameState.canDiscard();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("rack:set-discard-mode", canDiscard);
    });

    effect(() => {
      const isReady = this.sceneReady();
      const phase = this.gameState.play_phase();
      const isClaimPhase = phase === GamePhaseEnum.CLAIM || phase === GamePhaseEnum.PLAYING;
      if (!this.phaser || !isReady) return;
      ...
    });

    effect(() => {
      const isReady = this.sceneReady();
      const activePosition = this.gameState.active_table_position();
      const currentSeatId = this.gameState.play_current_turn_seat_id();
      const personalSeatId = this.gameState.personal_seat_id();
      const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
      if (this.phaser && isReady) {
        this.phaser.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn: isPersonalTurn
        });
      }
    });
```

#### 3. Exposures, Debug Hands, Dead States, & Finished Effects (`lines ~1551–1702`)

##### BEFORE:
```typescript
    effect(() => {
      const exposures = this.gameState.all_seat_exposures();
      if (this.phaser && this.sceneReady()) {
        ...
      }
    });

    effect(() => {
      if (!environment.DEBUG) return;
      const hands = this.gameState.all_seat_rack_hands();
      if (this.phaser && this.sceneReady()) {
        this.phaser.events.emit("debug:opponent-hands", hands);
      }
    });

    effect(() => {
      const deadStates = this.gameState.all_seat_dead_states();
      if (this.phaser && this.sceneReady()) {
        ...
      }
    });
```
*(And inside the `FINISHED` `effect()` at line ~1701:)*
```typescript
      if (this.phaser && this.sceneReady() && (isFinished || isWallGame)) {
```

##### AFTER:
```typescript
    effect(() => {
      const isReady = this.sceneReady();
      const exposures = this.gameState.all_seat_exposures();
      if (this.phaser && isReady) {
        ...
      }
    });

    effect(() => {
      const isReady = this.sceneReady();
      if (!environment.DEBUG) return;
      const hands = this.gameState.all_seat_rack_hands();
      if (this.phaser && isReady) {
        this.phaser.events.emit("debug:opponent-hands", hands);
      }
    });

    effect(() => {
      const isReady = this.sceneReady();
      const deadStates = this.gameState.all_seat_dead_states();
      if (this.phaser && isReady) {
        ...
      }
    });
```
*(And at the top of the `FINISHED` `effect()`: `const isReady = this.sceneReady();`, checking `if (this.phaser && isReady && (isFinished || isWallGame)) {`.)*

---

### Part B: Emit Initial Discards & Exposures + Safe Turn Check in `"table:ready"` (`lines ~2343–2405`)

##### BEFORE:
```typescript
        const rack = this.getSortedRack();
        this.phaser?.events.emit("allTiles:set", this.gameState.game_all_tiles());
        this.phaser?.events.emit("rack:set", rack);
        this.phaser?.events.emit("tile-call:offer", this.tileCallOffer());
        this.phaser?.events.emit("wall:set-pick-mode", this.gameState.canPickTile());
        this.phaser?.events.emit("rack:set-discard-mode", this.gameState.canDiscard());
        ...
        const activePosition = this.gameState.active_table_position();
        const isPersonalTurn = this.gameState.play_current_turn_seat_id() === this.gameState.personal_seat_id();
        this.phaser?.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn,
        });
```

##### AFTER:
```typescript
        const rack = this.getSortedRack();
        this.phaser?.events.emit("allTiles:set", this.gameState.game_all_tiles());
        this.phaser?.events.emit("rack:set", rack);
        /* NEWCODE */
        const initialDiscards = this.gameState.play_discards_tiles();
        this.lastDiscardCount = initialDiscards.length;
        this.knownDiscardTileIds.clear();
        for (const tile of initialDiscards) {
          if (tile.tile_id != null) {
            this.knownDiscardTileIds.add(tile.tile_id);
          }
        }
        this.phaser?.events.emit("discards:set", initialDiscards);

        const initialExposures = this.gameState.all_seat_exposures();
        this.phaser?.events.emit("exposures:update", {
          ...initialExposures,
          suppressCallSound: true,
        });
        /* NEWCODE */
        this.phaser?.events.emit("tile-call:offer", this.tileCallOffer());
        this.phaser?.events.emit("wall:set-pick-mode", this.gameState.canPickTile());
        this.phaser?.events.emit("rack:set-discard-mode", this.gameState.canDiscard());
        ...
        const activePosition = this.gameState.active_table_position();
        /* OLDCODE
        const isPersonalTurn = this.gameState.play_current_turn_seat_id() === this.gameState.personal_seat_id();
        OLDCODE */
        /* NEWCODE */
        const currentSeatId = this.gameState.play_current_turn_seat_id();
        const personalSeatId = this.gameState.personal_seat_id();
        const isPersonalTurn = currentSeatId != null && personalSeatId != null && currentSeatId === personalSeatId;
        /* NEWCODE */
        this.phaser?.events.emit("table:active-seat", {
          seat: activePosition,
          isPersonalTurn,
        });
```

---

## 5. Verification Plan (Once Approved)
1. Apply the edits in `src/app/module/business/game/phaser/component.ts` using `/* OLDCODE ... OLDCODE */` and `/* NEWCODE ... NEWCODE */`.
2. Run `ngc -p tsconfig.app.json --noEmit` (must exit 0).
3. Reload an active game in the browser and verify discarded tiles, all 4 seats' exposures, rack tiles, and instruction text/buttons all appear immediately without console errors.
