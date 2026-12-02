# Before & After Plan (Optimized): Unified Rack + Exposure Reveal (Mahjong, Dead Hand, Wall Game) with 13-Tile Limit & No Scroll Duplicates

## 1. Architectural Simplification (Zero Code Duplication)

Instead of maintaining separate hand-extraction loops in `component.ts` and separate sprite-creation reveal methods in `scene.ts` (`revealBottomHandToExposure`, `revealOpponentHands`, `revealAllSeatsHandsForWallGame`) that fight with `renderExposuresSet()`, **every seat already has `rack.exposures_meld` and `rack.hand` in `state.ts`**.

By combining `exposures_meld` + unique concealed `rack.hand` tiles **in ONE single place (`all_seat_exposures` in `state.ts`)**:
1. **`state.ts` (`all_seat_exposures`)** acts as the single source of truth for **Mahjong**, **Dead Hand**, and **Wall Game**:
   - **Wall Game (`WALL_EMPTY`)**: combines `exposures_meld` + concealed `rack.hand` for all 4 seats.
   - **Dead Hand (`rack.is_dead` or Dead Hand game-over)**: combines `exposures_meld` + concealed `rack.hand` for dead seat(s).
   - **Mahjong (`MAHJONG`)**: clears exposure `[]` for the winner seat (shown in the Mahjong Win Popup) and combines `exposures_meld` + concealed `rack.hand` for all non-winner seats.
   - **Strict 13-Tile Deduplicated Rule**: Uses one `Set<number>` of exposed `tile_id`s and appends unique concealed rack IDs up to a **maximum total of 13 tiles** (`exposed + concealed <= 13`).
2. **`component.ts`** removes ~110 lines of redundant `all_seat_rack_hands` / `play_seats` extraction loops and emits `"exposures:update"` normally (suppressing `"call"` SFX when finished or dead).
3. **`scene.ts` (`renderExposuresSet`)** is the single renderer:
   - Moves bottom's revealed rack tiles cleanly from `tileMap` (`zone: "rack"` $\rightarrow$ `"exposure"`) without creating duplicate sprites.
   - Deduplicates opponent sprites by `tile-id` and suppresses `"is-new-exposure"` flight animations on revealed hands.
   - Keeps `layoutRackTiles()` hidden when `isBottomHandRevealed` is true (so a 14th leftover tile or resize never reappears under the exposure).
   - Includes edge padding in `max*ExposureScroll()` so scrolling through 13 tiles never clips the last tile.

---

## 2. Invariants Followed

1. **Do NOT read or follow `todo/Frontend Development.txt`.**
2. **Do NOT remove existing code:** Wrap replaced blocks in `/* OLDCODE ... OLDCODE */` and new code in `/* NEWCODE ... NEWCODE */`.
3. **Keep code simple & maintainable** (plain loops, small helpers, zero duplicate loops).

---

## 3. Files to Modify

1. `src/app/module/business/game/state/state.ts`
2. `src/app/module/business/game/phaser/component.ts`
3. `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Before & After Code Snippets

---

### File 1: `src/app/module/business/game/state/state.ts`

#### Combine `exposures_meld` + Concealed `rack.hand` Once in `all_seat_exposures` (lines ~672–701)

##### BEFORE:
```typescript
    /* NEWCODE */
    public readonly all_seat_exposures = computed(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        const isWallGame = this.play_finished_reason() === "WALL_EMPTY";

        const result = { bottom: [], right: [], top: [], left: [] } as any;

        const getExposures = (seat: any, isOpponent: boolean) => {
            const melds = [...(seat?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.exposures_meld || [])];
            if (isWallGame && isOpponent && seat?.racks) {
                const rack = seat.racks[GameRackIDEnumAddon.RACK_FIRST] || seat.racks[1];
                if (rack?.hand) {
                    const tileIds = rack.hand_order?.length
                        ? rack.hand_order
                        : Object.keys(rack.hand).map(Number);
                    if (tileIds.length > 0) {
                        melds.push({ tiles: tileIds.map((id: number) => ({ tile_id: id })) });
                    }
                }
            }
            return melds;
        };

        if (seats[mapping.bottom]) result.bottom = getExposures(seats[mapping.bottom], false);
        if (seats[mapping.right]) result.right = getExposures(seats[mapping.right], true);
        if (seats[mapping.top]) result.top = getExposures(seats[mapping.top], true);
        if (seats[mapping.left]) result.left = getExposures(seats[mapping.left], true);

        return result;
    });
    /* NEWCODE */
```

##### AFTER:
```typescript
    /* OLDCODE
    public readonly all_seat_exposures = computed(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        const isWallGame = this.play_finished_reason() === "WALL_EMPTY";

        const result = { bottom: [], right: [], top: [], left: [] } as any;

        const getExposures = (seat: any, isOpponent: boolean) => {
            const melds = [...(seat?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.exposures_meld || [])];
            if (isWallGame && isOpponent && seat?.racks) {
                const rack = seat.racks[GameRackIDEnumAddon.RACK_FIRST] || seat.racks[1];
                if (rack?.hand) {
                    const tileIds = rack.hand_order?.length
                        ? rack.hand_order
                        : Object.keys(rack.hand).map(Number);
                    if (tileIds.length > 0) {
                        melds.push({ tiles: tileIds.map((id: number) => ({ tile_id: id })) });
                    }
                }
            }
            return melds;
        };

        if (seats[mapping.bottom]) result.bottom = getExposures(seats[mapping.bottom], false);
        if (seats[mapping.right]) result.right = getExposures(seats[mapping.right], true);
        if (seats[mapping.top]) result.top = getExposures(seats[mapping.top], true);
        if (seats[mapping.left]) result.left = getExposures(seats[mapping.left], true);

        return result;
    });
    OLDCODE */
    /* NEWCODE */
    public readonly all_seat_exposures = computed(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        const reason = this.play_finished_reason();
        const isFinished = this.play_phase() === GamePhaseEnum.FINISHED;
        const winnerSeatIds = this.play_winner_seat_ids() ?? [];
        const isWallGame = reason === "WALL_EMPTY";
        const isMahjong = isFinished && reason === "MAHJONG";
        const isDeadHandGameOver = isFinished && !isMahjong && !isWallGame;

        const result = { bottom: [], right: [], top: [], left: [] } as any;

        const getExposures = (seat: any, isBottom: boolean) => {
            const rack = seat?.racks?.[GameRackIDEnumAddon.RACK_FIRST] || seat?.racks?.[1];
            const melds = [...(rack?.exposures_meld || [])];

            const isWinner = isMahjong && (Boolean(rack?.is_mahjong) || winnerSeatIds.includes(Number(seat?.id)));
            if (isWinner) {
                // Winner's full hand is shown in the Mahjong popup, not on the table exposure bar
                return [];
            }

            const isDead = Boolean(rack?.is_dead);
            const shouldRevealHand = isWallGame || isDeadHandGameOver || isDead || isMahjong;
            if (!shouldRevealHand) {
                return melds;
            }

            // Collect exposed tile IDs first so concealed tiles never duplicate or exceed 13 total
            const usedIds = new Set<number>();
            for (const meld of melds) {
                const meldTiles = Array.isArray(meld?.tiles)
                    ? meld.tiles
                    : (meld?.tiles && typeof meld.tiles === "object" ? Object.values(meld.tiles) : []);
                for (const t of meldTiles as any[]) {
                    const id = Number(t?.tile_id ?? t?.id);
                    if (!isNaN(id)) usedIds.add(id);
                }
            }

            // Read concealed hand tiles (fallback to personal rack order for local bottom seat)
            let rawHandIds: number[] = [];
            if (Array.isArray(rack?.hand_order) && rack.hand_order.length > 0) {
                rawHandIds = rack.hand_order.map(Number);
            } else if (rack?.hand && typeof rack.hand === "object") {
                rawHandIds = Object.keys(rack.hand).map(Number);
            } else if (isBottom) {
                const personalOrder = this.personal_seat_rack_first_hand_order();
                rawHandIds = personalOrder.length > 0
                    ? personalOrder.map(Number)
                    : Object.keys(this.personal_seat_rack_first_hand() || {}).map(Number);
            }

            const remainingSlots = Math.max(0, 13 - usedIds.size);
            const revealTiles: { tile_id: number }[] = [];
            for (const id of rawHandIds) {
                if (isNaN(id) || usedIds.has(id)) continue;
                usedIds.add(id);
                revealTiles.push({ tile_id: id });
                if (revealTiles.length >= remainingSlots) break;
            }

            if (revealTiles.length > 0) {
                melds.push({ tiles: revealTiles, isRevealedHand: true, isWallGameReveal: true });
            }

            return melds;
        };

        if (seats[mapping.bottom]) result.bottom = getExposures(seats[mapping.bottom], true);
        if (seats[mapping.right]) result.right = getExposures(seats[mapping.right], false);
        if (seats[mapping.top]) result.top = getExposures(seats[mapping.top], false);
        if (seats[mapping.left]) result.left = getExposures(seats[mapping.left], false);

        return result;
    });
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/component.ts`

#### Part A: Suppress Call Sound on Reveal States (`lines ~1471–1478`) & Remove Redundant `opponentHands` Loops (`lines ~1600–1780`)

##### BEFORE:
```typescript
        /* NEWCODE */
        const isWallGame = this.gameState.play_finished_reason() === "WALL_EMPTY";
        this.phaser.events.emit("exposures:update", isWallGame ? { ...exposures, suppressCallSound: true } : exposures);
        /* NEWCODE */
```
```typescript
        if (winnerId) {
          const tableSeat = this.gameState.seat_position_by_gseat_id()(winnerId);

          if (tableSeat) {
            const opponentHands: Record<string, number[]> = {};
            const allHands = this.gameState.all_seat_rack_hands();
            const opponentSeatList: Array<'top' | 'left' | 'right'> = ['top', 'left', 'right'];
            // ... 85 lines of duplicate all_seat_rack_hands + play_seats loops ...

            this.setMahjongWinPopup({
              winner: tableSeat,
              requestId: 0,
              opponentHands
            });
          }
        } else if (isWallGame) {
          ...
          this.phaser?.events.emit("ui:wall-game-sound");
          this.phaser?.events.emit("table:wall-game");
        }
```

##### AFTER:
```typescript
        /* OLDCODE
        const isWallGame = this.gameState.play_finished_reason() === "WALL_EMPTY";
        this.phaser.events.emit("exposures:update", isWallGame ? { ...exposures, suppressCallSound: true } : exposures);
        OLDCODE */
        /* NEWCODE */
        const isFinished = this.gameState.play_phase() === GamePhaseEnum.FINISHED;
        const deadStates = this.gameState.all_seat_dead_states();
        const hasDeadSeat = Boolean(deadStates.bottom || deadStates.right || deadStates.top || deadStates.left);
        const suppressCallSound = isFinished || hasDeadSeat;
        this.phaser.events.emit("exposures:update", suppressCallSound ? { ...exposures, suppressCallSound: true } : exposures);
        /* NEWCODE */
```
*(In the `FINISHED` `effect()`:)*
```typescript
        /* NEWCODE */
        // Guard so repeated signal ticks after FINISHED do not re-trigger popups/SFX
        const gameKey = this.gameState.game_keyid() ?? "";
        const finishKey = `${gameKey}:${reason ?? ""}:${winnerId ?? ""}`;
        if (this.lastFinishedRevealKey === finishKey) return;
        this.lastFinishedRevealKey = finishKey;
        /* NEWCODE */

        if (winnerId) {
          const tableSeat = this.gameState.seat_position_by_gseat_id()(winnerId);
          if (tableSeat) {
            /* OLDCODE
            ... 85 lines of manual opponentHands extraction loops ...
            OLDCODE */
            /* NEWCODE */
            // Revealed non-winner exposures are already combined in all_seat_exposures
            this.setMahjongWinPopup({
              winner: tableSeat,
              requestId: 0,
            });
            /* NEWCODE */
          }
        } else if (isWallGame) {
          ...
          /* OLDCODE
          this.phaser?.events.emit("ui:wall-game-sound");
          this.phaser?.events.emit("table:wall-game");
          OLDCODE */
          /* NEWCODE */
          // Revealed hands come from all_seat_exposures; only trigger wall-game sound & cleanup
          this.phaser?.events.emit("ui:wall-game-sound");
          this.phaser?.events.emit("table:wall-game");
          /* NEWCODE */
        }
```
*(Also reset `this.lastFinishedRevealKey = null;` inside the `gameKey` reset effect at line ~1450.)*

---

### File 3: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Part A: Render Combined Revealed Melds Cleanly in `renderExposuresSet()` (lines ~5724–6118)

##### BEFORE:
```typescript
    const countRealExposures = (melds?: any[]) => (melds ?? []).filter((meld) => !meld?.isWallGameReveal).length;
```
```typescript
      for (const tile of tilesToProcess) {
        if (!tile || tile.tile_id == null) continue;
        ...
        // Prevent rendering tiles that are actually in our rack (compensates for backend sync lag/bugs where swapped jokers remain in exposures)
        if (this.rackOrder.includes(tile.tile_id)) continue;
        ...
      }
```
```typescript
    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      ...
      for (const tile of tilesToProcess) {
        if (!tile || tile.tile_id == null) continue;
        ...
        if (!this.calledOpponentExposureTileIds.has(tile.tile_id)) {
          image.setData("is-new-exposure", true);
          ...
        }
        ...
        this.calledOpponentExposureTiles[seat].push(image);
      }
    }
```

##### AFTER:
1. Update `countRealExposures` to ignore both `isRevealedHand` and `isWallGameReveal`:
```typescript
    /* OLDCODE
    const countRealExposures = (melds?: any[]) => (melds ?? []).filter((meld) => !meld?.isWallGameReveal).length;
    OLDCODE */
    /* NEWCODE */
    const countRealExposures = (melds?: any[]) =>
      (melds ?? []).filter((meld) => !meld?.isRevealedHand && !meld?.isWallGameReveal).length;
    /* NEWCODE */
```
2. Track `seenBottomIds = new Set<number>()` and `hasBottomReveal`:
   - Allow `meld.isRevealedHand` tiles to move directly from `this.tileMap` (`zone: "rack"` $\rightarrow$ `"exposure"`) without skipping at line `if (!meld.isRevealedHand && this.rackOrder.includes(tile.tile_id)) continue;`.
   - Skip duplicate `tile_id`s using `seenBottomIds`, and when `hasBottomReveal` is true stop at `orderedBottomTiles.length >= 13` and set `this.isBottomHandRevealed = true`.
   - Remove shadow (`removeTileTextureFilter(runtime.image)`) and disable joker swap interaction when `meld.isRevealedHand === true`.
3. Inside the opponent loop (`for (const seat of ["top", "left", "right"] as const)`):
   - Track `seenOpponentIds = new Set<number>()` per seat (skip duplicates).
   - If `meld.isRevealedHand`, cap `this.calledOpponentExposureTiles[seat].length < 13` and do **not** mark `"is-new-exposure"` (mark `this.calledOpponentExposureTileIds.add(tile.tile_id)` so revealed tiles don't slide from the discard box).

---

#### Part B: Deduplicated Mock-Test Fallback for `revealOpponentHands` / `revealAllSeatsHandsForWallGame` & Keep Rack Hidden When Revealed (`lines ~8585–8770`, `~11995`)

1. **`revealBottomHandToExposure()`, `revealOpponentHands()`, `revealAllSeatsHandsForWallGame()`**:
   - In real gameplay, `all_seat_exposures` $\rightarrow$ `renderExposuresSet()` already renders everything once!
   - When `revealOpponentHands(result)` receives no `result.opponentHands` (real game), it only clears winner's tray (`winnerSeat`) if needed and returns without re-adding sprites!
   - When `testMahjongWin()` or `testWallGame()` passes explicit `result.opponentHands` / `seatsData`, share one small `appendRevealedHandSprites(..., maxTotal = 13)` helper (deduplicated by `tile-id`, removes old `"revealed-hand"` sprites first, fixes `left = -90`, `right = 90` angles).
2. **`layoutRackTiles()` (line ~11995)**:
   - Keep `runtime.image.setVisible(false)` whenever `this.isBottomHandRevealed === true` (so a 14th leftover tile or resize never unhides rack tiles underneath the exposure).
3. **`maxLeftExposureScroll()`, `maxRightExposureScroll()`, `maxTopExposureScroll()`, `maxBottomExposureScroll()` (lines ~6836–6899)**:
   - Include `edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2` in scrollable content size so scrolling through 13 tiles reaches the last tile cleanly without clipping.
4. **`resetClaimPresentation()` (line ~9340)**:
   - Reset `this.isBottomHandRevealed = false;` on game reset.

---

## 5. Verification Plan (Once Approved)
1. Apply edits cleanly using `/* OLDCODE ... OLDCODE */` and `/* NEWCODE ... NEWCODE */`.
2. Run `npx ngc -p tsconfig.app.json --noEmit` (0 errors).
3. Verify **Mahjong**, **Dead Hand**, and **Wall Game**:
   - All revealed seats show their exposed melds + concealed rack tiles = **13 tiles max**.
   - Scrolling any exposure tray shows zero duplicate tiles and reaches the 13th tile cleanly.
   - Mid-game calls, Joker swaps, reverse calls, and `testMahjongWin()` / `testWallGame()` continue working unchanged.
