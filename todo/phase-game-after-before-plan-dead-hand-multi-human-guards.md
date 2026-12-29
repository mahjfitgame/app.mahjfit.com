# Phase Game: Multi-Human Dead Hand Guards & Visual `(Dead)` Seat Indicator

## Goal
1. Prevent a dead local player (`personal_seat_rack_first_is_dead() === true`) from picking, discarding, or receiving claim offers while remaining live human/bot players continue the game.
2. Show `(Dead)` on any seat whose rack is dead (`all_seat_dead_states()[seat] === true`) so all players can immediately see who is dead.

> **Backend Prerequisite (`api.mahjfit.com`):**
> Ensure the backend skips dead seats in turn rotation/claim windows and only sets `play.phase = FINISHED` when **0 non-dead human seats** remain (continuing the game when at least 1 non-dead human seat is still alive).

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Block `canDiscard` and `canPickTile` when local rack is dead (Lines 559–577)

#### Before
```ts
    public readonly canDiscard = computed(() => {
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD || stage === GameTurnStageEnum.NEED_EXPOSURE;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsDiscard && isPlayingPhase;
    });
    /* NEWCODE */

    // ████ canPickTile SIGNAL ███████████████████████████████████████████
    public readonly canPickTile = computed(() => {
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsPick = stage === GameTurnStageEnum.NEED_PICK;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsPick && isPlayingPhase;
    });
```

#### After
```ts
    public readonly canDiscard = computed(() => {
        /* NEWCODE: a dead rack cannot discard */
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD || stage === GameTurnStageEnum.NEED_EXPOSURE;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsDiscard && isPlayingPhase;
    });
    /* NEWCODE */

    // ████ canPickTile SIGNAL ███████████████████████████████████████████
    public readonly canPickTile = computed(() => {
        /* NEWCODE: a dead rack cannot pick from the wall */
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsPick = stage === GameTurnStageEnum.NEED_PICK;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsPick && isPlayingPhase;
    });
```

---

## File 2: `src/app/module/business/game/phaser/component.ts`

### Change 1 — Refresh `playerLabelStates` when `all_seat_dead_states()` changes (Lines 1382–1403)

#### Before
```ts
    /* NEWCODE: refresh player label overlays when play_seats, seat_users_by_seat_id, or seat_mapping updates */
    effect(() => {
      const seatsObj = this.gameState.play_seats();
      const seatUsers = this.gameState.seat_users_by_seat_id();
      const seatMapping = this.gameState.seat_mapping();
      const ready = this.sceneReady();
      if (!ready || !seatsObj || !seatMapping) return;

      void seatUsers;
```

#### After
```ts
    /* NEWCODE: refresh player label overlays when play_seats, seat_users_by_seat_id, seat_mapping, or dead states update */
    effect(() => {
      const seatsObj = this.gameState.play_seats();
      const seatUsers = this.gameState.seat_users_by_seat_id();
      const seatMapping = this.gameState.seat_mapping();
      const deadStates = this.gameState.all_seat_dead_states();
      const ready = this.sceneReady();
      if (!ready || !seatsObj || !seatMapping) return;

      void seatUsers;
      void deadStates;
```

---

### Change 2 — Suppress claim offers (`tile-call:offer`) when local rack is dead (Lines 2174–2179 & Line 2549)

#### Before
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const offer = this.tileCallOffer();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("tile-call:offer", offer);
    });
```
*(And in `table:ready` at line 2549:)*
```ts
        this.phaser?.events.emit("tile-call:offer", this.tileCallOffer());
```

#### After
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const offer = this.tileCallOffer();
      const isLocalDead = this.gameState.personal_seat_rack_first_is_dead();
      if (!this.phaser || !isReady) return;
      /* OLDCODE
      this.phaser.events.emit("tile-call:offer", offer);
      OLDCODE */
      /* NEWCODE: dead rack must not receive claim offers */
      this.phaser.events.emit("tile-call:offer", isLocalDead ? null : offer);
    });
```
*(And in `table:ready`:)*
```ts
        this.phaser?.events.emit(
          "tile-call:offer",
          this.gameState.personal_seat_rack_first_is_dead() ? null : this.tileCallOffer(),
        );
```

---

### Change 3 — Show `(Dead)` in `getPlayerName(seat)` when a seat is dead (Lines 3108–3153)

#### Before
```ts
  public getPlayerName(seat: TableSeat): string {
    if (seat === "bottom") {
      return this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "You";
    }
    ...
    return defaultNames[seat];
  }
```

#### After
```ts
  public getPlayerName(seat: TableSeat): string {
    const isDead = Boolean(this.gameState.all_seat_dead_states()[seat]);
    const withDeadSuffix = (name: string): string => (isDead ? `${name} (Dead)` : name);

    if (seat === "bottom") {
      const ownName = this.gameState.ctxp.state.user_fullname || this.gameState.ctxp.state.user_username || "You";
      return withDeadSuffix(ownName);
    }
    ...
    // (Wrap each returned name for human/bot/defaultNames with withDeadSuffix(...))
  }
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. Start a 2-human game (`Owner` + `Joined Player`):
   - Make `Player 1`'s hand dead (e.g. wrong exposure).
   - Confirm `Player 1`'s label updates to `<NAME> (Dead)`, pick/discard/claim are blocked for `Player 1`, and the game **continues** with `Player 2` and bots.
   - Make `Player 2`'s hand dead as well → confirm the game ends (`play.phase === FINISHED`).
