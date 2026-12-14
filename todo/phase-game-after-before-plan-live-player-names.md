# Game Phase 1: Live Player Names & Bot-Takeover Labels — After / Before Plan

## Goal
Ensure both the game owner and any newly joined player see real player usernames on all opponent exposure panels (`top`, `right`, `left`) as soon as `game.publish.play` updates `play.seats`, and show `"<username> (Bot)"` when a connected human disconnects and a bot takes over.

## Why This Approach (Single Source of Truth)
- Backend Phase 1 attaches `user: { id, username, fname, lname }` directly onto `play.seats` in `game.publish.play` (`INV-001` authoritative game state).
- Updating `getPlayerName(seat)` to check `s.user_disconnected != null` and adding an `effect()` in `phaser/component.ts` that refreshes `playerLabelStates` whenever `play_seats()` or `seat_mapping()` changes avoids maintaining a separate duplicate `seatUserMap` in `game/state/state.ts`.
- **Trade-off / Edge Case:** If `play.seats[seatId].user` is absent on an older cached game, `getPlayerName(seat)` safely falls back to `game_bot_profile` or `defaultNames` (`Player 1`, `Player 2`, `Player 3`) — zero breaking impact on 1-human vs bot games.

---

## 1. `src/app/module/business/game/phaser/component.ts`

### 1A. Refresh `playerLabelStates` when `play_seats()` or `seat_mapping()` changes

#### Before
*(No `effect()` refreshes `playerLabelStates` when `play_seats()` updates after initial layout.)*

#### After
Add inside `PhaserComponent` constructor (alongside the existing `play_seats` / `seat_mapping` effects):
```ts
    /* NEWCODE */
    effect(() => {
      const seatsObj = this.gameState.play_seats();
      const seatMapping = this.gameState.seat_mapping();
      const ready = this.sceneReady();
      if (!ready || !seatsObj || !seatMapping) return;

      untracked(() => {
        this.playerLabelStates.update((states) =>
          states.map((st) => ({
            ...st,
            text: this.getPlayerName(st.key).toUpperCase(),
          })),
        );
      });
    });
```

---

### 1B. Show `"<username> (Bot)"` when `user_disconnected != null` in `getPlayerName(seat)`

#### Before
```ts
  /* NEWCODE */
  public getPlayerName(seat: TableSeat): string {
    if (seat === "bottom") {
      return this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "You";
    }

    const defaultNames: Record<Exclude<TableSeat, "bottom">, string> = {
      right: "Player 1",
      top: "Player 2",
      left: "Player 3",
    };

    const seatsObj = this.gameState.play_seats();
    if (seatsObj) {
      for (const [id, s] of Object.entries(seatsObj)) {
        if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
          // If real user (u_id is present and valid number > 0)
          if (s?.u_id) {
            const userObj = s?.user || s?.fr_user;
            const fullName = s?.user_fullname || (userObj?.fname ? `${userObj.fname} ${userObj.lname ?? ""}`.trim() : null) || s?.fullname;
            const candidate = fullName || s?.user_username || s?.username || s?.fname || s?.name || userObj?.username;
            if (candidate && typeof candidate === "string" && candidate.trim().length > 0) {
              return candidate.trim();
            }
          }
          // If bot profile has a specific name
          const profile = this.gameState.game_bot_profile() as any;
          if (profile && profile[Number(id)]?.name) {
            return profile[Number(id)].name;
          }
          break;
        }
      }
    }

    return defaultNames[seat];
  }
```

#### After
```ts
  /* NEWCODE */
  public getPlayerName(seat: TableSeat): string {
    if (seat === "bottom") {
      return this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "You";
    }

    const defaultNames: Record<Exclude<TableSeat, "bottom">, string> = {
      right: "Player 1",
      top: "Player 2",
      left: "Player 3",
    };

    const seatsObj = this.gameState.play_seats();
    if (seatsObj) {
      for (const [id, s] of Object.entries(seatsObj)) {
        if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
          // If real user (u_id is present and valid number > 0)
          if (s?.u_id) {
            const userObj = s?.user || s?.fr_user;
            const fullName = s?.user_fullname || (userObj?.fname ? `${userObj.fname} ${userObj.lname ?? ""}`.trim() : null) || s?.fullname;
            const candidate = fullName || s?.user_username || s?.username || s?.fname || s?.name || userObj?.username;
            if (candidate && typeof candidate === "string" && candidate.trim().length > 0) {
              // OLDCODE
              // return candidate.trim();
              // NEWCODE: show (Bot) suffix when a human disconnected and a bot took over
              return s?.user_disconnected != null ? `${candidate.trim()} (Bot)` : candidate.trim();
            }
          }
          // If bot profile has a specific name
          const profile = this.gameState.game_bot_profile() as any;
          if (profile && profile[Number(id)]?.name) {
            return profile[Number(id)].name;
          }
          break;
        }
      }
    }

    return defaultNames[seat];
  }
```
