# Phase Play: Order-Independent End-of-Game Finish Reveal (After / Before Plan)

## Goal
Make **Mahjong** and **Wall Game** end-of-game opponent hand reveals **order-independent** and **idempotent** across WebSocket frames:
1. Decouple one-shot popup/SFX (`lastFinishedRevealKey`) from opponent tile reveal (`lastOpponentHandsRevealKey`).
2. Share one simple `getOpponentHandsFromSeats()` helper for both Mahjong and Wall Game.
3. Suppress call SFX in `exposures:update` whenever the game is finished (`play_phase() === GamePhaseEnum.FINISHED` or `WALL_EMPTY`).
4. Reset both finish keys on `game_keyid()` change or when `play_phase()` leaves `GamePhaseEnum.FINISHED`.
5. Keep `scene.ts` idempotent via `"mahjong:reveal-opponents"` + existing `tile-id` deduplication.

---

## Files to Update
- [src/app/module/business/game/phaser/component.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts)
- [src/app/module/business/game/phaser/scenes/scene.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts)

---

## 1. `component.ts` — Add `lastOpponentHandsRevealKey` & Reset Keys Cleanly

### Before
```ts
  private lastFinishedRevealKey: string | null = null;
```
*(and reset in `game_keyid` effect)*
```ts
    effect(() => {
      const gameKey = this.gameState.game_keyid();
      if (gameKey === this.claimPresentationGameKey) return;
      this.claimPresentationGameKey = gameKey;
      /* NEWCODE */
      this.lastFinishedRevealKey = null;
      /* NEWCODE */
      this.claimPresentationInitialized = false;
      this.lastResolvedClaimPresentationKey = null;
      this.exposurePresentationInitialized = false;
      this.knownExposurePresentationKeys.clear();
      this.lastSeenJokerSeq = -1;
      this.lastProcessedExchange = null;
      this.phaser?.events.emit("claim:presentation:reset");
      this.phaser?.events.emit("joker:exchange:reset");
    });
```

### After
```ts
  private lastFinishedRevealKey: string | null = null;
  private lastOpponentHandsRevealKey: string | null = null;
```
*(reset on `game_keyid` change AND whenever `play_phase` leaves `FINISHED`)*
```ts
    effect(() => {
      if (this.gameState.play_phase() !== GamePhaseEnum.FINISHED) {
        this.lastFinishedRevealKey = null;
        this.lastOpponentHandsRevealKey = null;
      }
    });

    effect(() => {
      const gameKey = this.gameState.game_keyid();
      if (gameKey === this.claimPresentationGameKey) return;
      this.claimPresentationGameKey = gameKey;
      this.lastFinishedRevealKey = null;
      this.lastOpponentHandsRevealKey = null;
      this.claimPresentationInitialized = false;
      this.lastResolvedClaimPresentationKey = null;
      this.exposurePresentationInitialized = false;
      this.knownExposurePresentationKeys.clear();
      this.lastSeenJokerSeq = -1;
      this.lastProcessedExchange = null;
      this.phaser?.events.emit("claim:presentation:reset");
      this.phaser?.events.emit("joker:exchange:reset");
    });
```

---

## 2. `component.ts` — Suppress Call SFX on `exposures:update` Whenever Game Is Finished

### Before
```ts
        const isWallGame = this.gameState.play_finished_reason() === "WALL_EMPTY";
        this.phaser.events.emit("exposures:update", isWallGame ? { ...exposures, suppressCallSound: true } : exposures);
```

### After
```ts
        const isGameFinished =
          this.gameState.play_phase() === GamePhaseEnum.FINISHED ||
          this.gameState.play_finished_reason() === "WALL_EMPTY" ||
          this.gameState.play_finished_reason() === "MAHJONG";
        this.phaser.events.emit(
          "exposures:update",
          isGameFinished ? { ...exposures, suppressCallSound: true } : exposures,
        );
```

---

## 3. `component.ts` — Shared Simple Helper `getOpponentHandsFromSeats()`

### Before
*(Duplicated `play_seats()` extraction in Mahjong branch, and commented-out extraction in Wall Game branch.)*

### After
```ts
  private getOpponentHandsFromSeats(skipSeat?: TableSeat): Record<string, number[]> {
    const opponentHands: Record<string, number[]> = {};
    const seats = this.gameState.play_seats();
    if (!seats || typeof seats !== "object") {
      return opponentHands;
    }

    const getSeatPos = this.gameState.seat_position_by_gseat_id();

    for (const [seatId, seatData] of Object.entries(seats) as Array<[string, any]>) {
      const seatPos = getSeatPos(Number(seatId));
      if (!seatPos || seatPos === "bottom" || seatPos === skipSeat) {
        continue;
      }

      const racks = seatData?.racks;
      if (!racks || typeof racks !== "object") {
        continue;
      }

      const tileIds: number[] = [];
      for (const rack of Object.values(racks) as any[]) {
        if (Array.isArray(rack?.hand_order) && rack.hand_order.length > 0) {
          for (const rawId of rack.hand_order) {
            const id = Number(rawId);
            if (!isNaN(id) && !tileIds.includes(id)) {
              tileIds.push(id);
            }
          }
        } else if (rack?.hand && typeof rack.hand === "object") {
          for (const [handKey, tileObj] of Object.entries(rack.hand) as Array<[string, any]>) {
            const id = Number(tileObj?.tile_id ?? tileObj?.id ?? handKey);
            if (!isNaN(id) && !tileIds.includes(id)) {
              tileIds.push(id);
            }
          }
        }
      }

      if (tileIds.length > 0) {
        opponentHands[seatPos] = tileIds;
      }
    }

    return opponentHands;
  }
```

---

## 4. `component.ts` — Order-Independent Finish `effect()` for Mahjong & Wall Game

### Before
```ts
      if (this.phaser && this.sceneReady() && (isFinished || isWallGame)) {
        const gameKey = this.gameState.game_keyid() ?? "";
        const finishKey = `${gameKey}:${reason ?? ""}:${winnerId ?? ""}`;
        if (this.lastFinishedRevealKey === finishKey) return;
        this.lastFinishedRevealKey = finishKey;
        if (winnerId) {
          const tableSeat = this.gameState.seat_position_by_gseat_id()(winnerId);
          if (tableSeat) {
            ...
            this.setMahjongWinPopup({
              winner: tableSeat,
              requestId: 0,
              opponentHands
            });
          }
        } else if (isWallGame) {
          this.gameOverState.set({
            isVisible: true,
            title: 'Wall Game',
            message: 'That means no one win the game.',
            reason: 'WALL_EMPTY'
          });
          this.wallGameOver.set(true);
          this.phaser?.events.emit("ui:wall-game-sound");
          this.phaser?.events.emit("table:wall-game");
        } else {
          ...
        }
      }
```

### After
```ts
      if (this.phaser && this.sceneReady() && (isFinished || isWallGame)) {
        const gameKey = this.gameState.game_keyid() ?? "";
        const finishKey = `${gameKey}:${reason ?? ""}:${winnerId ?? ""}`;
        const alreadyOpenedPopup = this.lastFinishedRevealKey === finishKey;
        const alreadyRevealedOpponents = this.lastOpponentHandsRevealKey === finishKey;

        if (alreadyOpenedPopup && alreadyRevealedOpponents) {
          return;
        }

        if (winnerId) {
          const tableSeat = this.gameState.seat_position_by_gseat_id()(winnerId);
          if (!tableSeat) return;

          const opponentHands = this.getOpponentHandsFromSeats(tableSeat);
          const hasOpponentHands = Object.keys(opponentHands).length > 0;

          if (!alreadyOpenedPopup) {
            this.lastFinishedRevealKey = finishKey;
            if (hasOpponentHands) {
              this.lastOpponentHandsRevealKey = finishKey;
            }
            this.setMahjongWinPopup({
              winner: tableSeat,
              requestId: 0,
              opponentHands,
            });
          } else if (!alreadyRevealedOpponents && hasOpponentHands) {
            this.lastOpponentHandsRevealKey = finishKey;
            this.phaser.events.emit("mahjong:reveal-opponents", {
              winner: tableSeat,
              requestId: 0,
              opponentHands,
            });
          }
        } else if (isWallGame) {
          const opponentHands = this.getOpponentHandsFromSeats();
          const hasOpponentHands = Object.keys(opponentHands).length > 0;

          if (!alreadyOpenedPopup) {
            this.lastFinishedRevealKey = finishKey;
            if (hasOpponentHands) {
              this.lastOpponentHandsRevealKey = finishKey;
            }
            this.gameOverState.set({
              isVisible: true,
              title: 'Wall Game',
              message: 'That means no one win the game.',
              reason: 'WALL_EMPTY'
            });
            this.wallGameOver.set(true);
            this.phaser?.events.emit("ui:wall-game-sound");
            this.phaser?.events.emit("table:wall-game", hasOpponentHands ? opponentHands : undefined);
          } else if (!alreadyRevealedOpponents && hasOpponentHands) {
            this.lastOpponentHandsRevealKey = finishKey;
            this.phaser?.events.emit("table:wall-game", opponentHands, true);
          }
        } else if (!alreadyOpenedPopup) {
          this.lastFinishedRevealKey = finishKey;
          // Dead Hand / No Active Racks Game Over (unchanged)
          ...
        }
      }
```

---

## 5. `scene.ts` — Handle Late `"mahjong:reveal-opponents"` Silently

### Before
```ts
    this.game.events.on("mahjong:win", this.showMahjongWinCelebration, this);
    this.game.events.on("table:wall-game", this.revealAllSeatsHandsForWallGame, this);
```

### After
```ts
    this.game.events.on("mahjong:win", this.showMahjongWinCelebration, this);
    this.game.events.on("mahjong:reveal-opponents", (result: MahjongWinCelebration) => {
      if (!this.layout) return;
      this.revealOpponentHands(result);
    }, this);
    this.game.events.on("table:wall-game", this.revealAllSeatsHandsForWallGame, this);
```
