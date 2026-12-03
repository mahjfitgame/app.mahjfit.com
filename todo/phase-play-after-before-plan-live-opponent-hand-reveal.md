# Phase Play: Live Opponent Hand Reveal on Mahjong & Wall Game (After / Before Plan)

## Goal
Ensure opponent hands are revealed in their exposure panels on **Mahjong** and **Wall Game** in **live** (`environment.DEBUG === false`) as well as local, without changing `all_seat_rack_hands()` in `state.ts` and without re-triggering popups or sound effects if `play_seats()` arrives in a later WebSocket update.

---

## Root Causes
1. **Wall Game (`isWallGame`)**: `component.ts` emits `"table:wall-game"` without passing `opponentHands`, so `revealAllSeatsHandsForWallGame()` only reveals the bottom player's hand.
2. **Signal-timing race (`lastFinishedRevealKey`)**: `component.ts` locks `this.lastFinishedRevealKey = finishKey` on the first `effect()` run even when `opponentHands` is still empty. If `play_seats()` receives the revealed opponent hands in a subsequent WebSocket frame, the `effect()` returns early and skips the reveal.

---

## Files to Update
- [src/app/module/business/game/phaser/component.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts)
- [src/app/module/business/game/phaser/scenes/scene.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts)

---

## 1. `component.ts` — Track Opponent Reveal Separately & Reset on New Game

### Before
```ts
  private lastFinishedRevealKey: string | null = null;
```
*(and where it resets on new game)*
```ts
      this.lastFinishedRevealKey = null;
```

### After
```ts
  private lastFinishedRevealKey: string | null = null;
  private lastOpponentHandsRevealKey: string | null = null;
```
*(and where it resets on new game)*
```ts
      this.lastFinishedRevealKey = null;
      this.lastOpponentHandsRevealKey = null;
```

---

## 2. `component.ts` — Simple Shared Helper to Read Opponent Hands from `play_seats()`

### Before
*(Inline `play_seats()` loop inside Mahjong branch, and commented-out loop inside Wall Game branch.)*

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

## 3. `component.ts` — Finish `effect()` Handling for Mahjong & Wall Game (Safe Against Late Signals)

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

          const opponentHands = this.getOpponentHandsForFinish(tableSeat);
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
*(Where `getOpponentHandsForFinish(skipSeat)` checks `all_seat_rack_hands()` first when `environment.DEBUG` is true, and fills any missing opponent seats from `getOpponentHandsFromSeats(skipSeat)`.)*

---

## 4. `scene.ts` — Listen for Late `"mahjong:reveal-opponents"` Without Re-Playing Sound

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
