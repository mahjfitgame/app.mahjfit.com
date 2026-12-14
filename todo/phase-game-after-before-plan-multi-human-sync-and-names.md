# Game Multi-Human Sync & Live Player Names — After / Before Plan

## Goal
1. **Live Player Names:** Ensure both the Owner and Joined Player see real usernames on all opponent exposure panels (`top`, `right`, `left`) as soon as a player joins or disconnects (`"<username> (Bot)"`), even if `play.seats` omits `user` or `playerLabelStates` initializes after `play_seats()`.
2. **Bot-Only Auto-Staging:** Only stage waiting-area pass tiles automatically for actual bot seats (`u_id == null || user_disconnected != null`), not for other connected human players.
3. **Human Opponent Staging & Round-Transition Animation:**
   - Stage a connected human opponent's waiting-area tiles only when their seat appears in `charlestonState.submitted_table_seats`.
   - When `setCharlestonState()` advances `round` or `stage`, mark `hasCompletedFirstCharlestonVisualPass = true`, animate both deferred local tiles and staged opponent/bot tiles to their destination racks, and schedule `tryAutoStageBotPassTilesForCurrentDirection()` for the new round on **both** Owner and Joined Player boards.

---

## 1. `src/app/module/business/game/state/state.ts`

### 1A. Imports & `seat_users_by_seat_id` Signal

#### Before
```ts
import { ..., WS_GAME_PUBLISH_JOIN_REQUEST, WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED, WS_GAME_SUBSCRIBE_JOIN_DECISION } from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
    private readonly _pendingJoinRequests = signal<Array<{ game_id: number; keyid: string; requester_u_id: number; requester_name: string }>>([]);
    public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();
```

#### After
```ts
import { ..., WS_GAME_PUBLISH_JOIN_REQUEST, WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED, WS_GAME_SUBSCRIBE_JOIN_DECISION, WS_PUB_GAME_PLAYER_DISCONNECT, WS_PUB_GAME_PLAYER_JOIN } from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
    private readonly _pendingJoinRequests = signal<Array<{ game_id: number; keyid: string; requester_u_id: number; requester_name: string }>>([]);
    public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();

    // NEWCODE: seat_id -> { u_id, user, user_disconnected } synced from WS_PUB_GAME_PLAYER_JOIN / DISCONNECT
    private readonly _seatUsersBySeatId = signal<Record<number, { u_id?: number; user?: any; user_disconnected?: boolean }>>({});
    public readonly seat_users_by_seat_id = this._seatUsersBySeatId.asReadonly();
```

### 1B. Expose `submitted_table_seats` in `charlestonState`

#### Before
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            // OLDCODE
            // count: this.play_pass_count() // Usually used to check blind pass logic
            // NEWCODE
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
        };
```

#### After
```ts
        // NEWCODE: map submitted seat IDs to TableSeat ('bottom' | 'right' | 'top' | 'left') for Phaser
        const posBySeatId = this.seat_position_by_gseat_id();
        const submittedTableSeats = this.play_pass_submitted_seat_ids()
            .map((seatId) => posBySeatId(seatId))
            .filter((pos): pos is TableSeat => pos !== undefined);

        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            // NEWCODE
            submitted_table_seats: submittedTableSeats,
        };
```

### 1C. Listen to `WS_PUB_GAME_PLAYER_JOIN` & `WS_PUB_GAME_PLAYER_DISCONNECT`
Subscribe inside `subscribeJoinRequests()` (or a sibling `subscribePlayerPresence()`) and register cleanup via `this.registerAsyncCleanup(...)`:
```ts
    // NEWCODE
    private subscribePlayerPresence(): void {
        const unsubJoin = this.api.sdk.graphql.ws.subscribe(
            WS_PUB_GAME_PLAYER_JOIN,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                const gameKeyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
                if (gameKeyid && this.game_keyid() && gameKeyid !== this.game_keyid()) return;

                const seatId = Number(data['seat_id'] ?? data['gseat_id']);
                const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
                const user = data['user'] ?? data['fr_user'];
                if (!Number.isFinite(seatId)) return;

                this._seatUsersBySeatId.update((map) => ({
                    ...map,
                    [seatId]: { u_id: uId, user, user_disconnected: false },
                }));
            },
        );

        const unsubDisconnect = this.api.sdk.graphql.ws.subscribe(
            WS_PUB_GAME_PLAYER_DISCONNECT,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                const gameKeyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
                if (gameKeyid && this.game_keyid() && gameKeyid !== this.game_keyid()) return;

                const seatId = Number(data['seat_id'] ?? data['gseat_id']);
                if (!Number.isFinite(seatId)) return;

                this._seatUsersBySeatId.update((map) => {
                    const existing = map[seatId] ?? {};
                    return {
                        ...map,
                        [seatId]: { ...existing, user_disconnected: true },
                    };
                });
            },
        );

        this.registerAsyncCleanup(async () => {
            unsubJoin();
            unsubDisconnect();
        }, 'subscribe player presence listeners');
    }
```

---

## 2. `src/app/module/business/game/phaser/scenes/type.ts`

### Before
```ts
  readonly getPlayerName?: (seat: TableSeat) => string;
  // NEWCODE: returns true when 2+ real humans are connected (used to defer Charleston animation until round resolves)
  readonly isMultiHumanGame?: () => boolean;
```

### After
```ts
  readonly getPlayerName?: (seat: TableSeat) => string;
  // NEWCODE: returns true when 2+ real humans are connected (used to defer Charleston animation until round resolves)
  readonly isMultiHumanGame?: () => boolean;
  // NEWCODE: returns true when the given seat is controlled by a bot (u_id == null or user_disconnected != null)
  readonly isBotSeat?: (seat: TableSeat) => boolean;
```

---

## 3. `src/app/module/business/game/phaser/component.ts`

### 3A. Refresh `playerLabelStates` on `play_seats`, `seat_users_by_seat_id`, `seat_mapping`, or label overlay creation

#### Before
```ts
    /* NEWCODE: refresh player label overlays when play_seats or seat_mapping updates */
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

#### After
```ts
    /* NEWCODE: refresh player label overlays when play_seats, seat_users_by_seat_id, or seat_mapping updates */
    effect(() => {
      const seatsObj = this.gameState.play_seats();
      const seatUsers = this.gameState.seat_users_by_seat_id();
      const seatMapping = this.gameState.seat_mapping();
      const ready = this.sceneReady();
      const labelCount = this.playerLabelStates().length;
      if (!ready || !seatsObj || !seatMapping || labelCount === 0) return;

      void seatUsers;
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

### 3B. Pass `isBotSeat` callback & use `seat_users_by_seat_id()` fallback in `getPlayerName(seat)`

#### Before
```ts
          getPlayerName: (seat: TableSeat) => this.getPlayerName(seat),
          isMultiHumanGame: () => this.gameState.connected_human_count() > 1,
```
```ts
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
              /* OLDCODE
              return candidate.trim();
              OLDCODE */
              /* NEWCODE: show (Bot) suffix when a human disconnected and a bot took over */
              return s?.user_disconnected != null ? `${candidate.trim()} (Bot)` : candidate.trim();
            }
          }
```

#### After
```ts
          getPlayerName: (seat: TableSeat) => this.getPlayerName(seat),
          isMultiHumanGame: () => this.gameState.connected_human_count() > 1,
          // NEWCODE
          isBotSeat: (seat: TableSeat) => this.isBotSeat(seat),
```
```ts
    const seatsObj = this.gameState.play_seats();
    const seatUsers = this.gameState.seat_users_by_seat_id();
    if (seatsObj) {
      for (const [id, s] of Object.entries(seatsObj)) {
        if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
          const seatUserEntry = seatUsers[Number(id)];
          const effectiveUid = s?.u_id ?? seatUserEntry?.u_id;
          const isDisconnected = s?.user_disconnected != null || Boolean(seatUserEntry?.user_disconnected);

          if (effectiveUid) {
            const userObj = s?.user || s?.fr_user || seatUserEntry?.user;
            const fullName = s?.user_fullname || (userObj?.fname ? `${userObj.fname} ${userObj.lname ?? ""}`.trim() : null) || s?.fullname;
            const candidate = fullName || s?.user_username || s?.username || s?.fname || s?.name || userObj?.username;
            if (candidate && typeof candidate === "string" && candidate.trim().length > 0) {
              return isDisconnected ? `${candidate.trim()} (Bot)` : candidate.trim();
            }
          }
```
And add `isBotSeat(seat: TableSeat): boolean`:
```ts
  // NEWCODE
  public isBotSeat(seat: TableSeat): boolean {
    if (seat === "bottom") return false;
    const seatsObj = this.gameState.play_seats();
    if (!seatsObj) return true;
    for (const [id, s] of Object.entries(seatsObj)) {
      if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
        return !s?.u_id || s?.user_disconnected != null;
      }
    }
    return true;
  }
```

---

## 4. `src/app/module/business/game/phaser/scenes/scene.ts`

### 4A. Track staged human opponent seats & only auto-stage bot seats

Add field on `PhaserScene`:
```ts
  // NEWCODE: tracks connected human opponent seats already staged into waiting area for current round
  private stagedHumanOpponentSeats = new Set<TableSeat>();
```

#### Before (`stageBotPassTilesToWaitingAreaForCurrentDirection`)
```ts
  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) => transfer.from !== "bottom");
```

#### After (`stageBotPassTilesToWaitingAreaForCurrentDirection`)
```ts
  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    // OLDCODE
    // const transfers = this.charlestonTransfersForCurrentDirection()
    //   .filter((transfer) => transfer.from !== "bottom");
    // NEWCODE: only auto-stage actual bot seats; connected human opponents stage when submitted_table_seats includes them
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) => transfer.from !== "bottom" && (this.callbacks.isBotSeat ? this.callbacks.isBotSeat(transfer.from) : true));
```

### 4B. Stage human opponents when they submit & run synchronized transition on `roundChanged || stageChanged` in `setCharlestonState()`

#### Before (`setCharlestonState`)
```ts
    if (stageChanged || roundChanged) {
      // NEWCODE: if tiles were held in the waiting area for multi-human sync, animate them out now
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }

      /* NEWCODE */
      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
```
```ts
    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();
```

#### After (`setCharlestonState`)
```ts
    if (stageChanged || roundChanged) {
      // NEWCODE: at least one round/stage transition occurred; enable bot staging for subsequent rounds on all clients
      this.hasCompletedFirstCharlestonVisualPass = true;
      this.stagedHumanOpponentSeats.clear();

      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      if (this.botPassVisualTiles.length > 0) {
        this.animateBotPassVisualsForSubmit(() => {});
      }

      /* NEWCODE */
      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
```
And right after `this.playCharlestonSoundIfNeeded();` in `setCharlestonState()`:
```ts
    // NEWCODE: stage bot tiles for the new round on both Owner and Joined Player boards,
    // and stage any connected human opponent whose seat is already in submitted_table_seats
    if (stageChanged || roundChanged) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
```
With helper `stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[])`:
```ts
  // NEWCODE: animates a connected human opponent's 3 tiles into the waiting area once they submit
  private stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[]): void {
    if (!Array.isArray(submittedSeats) || submittedSeats.length === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;

    const transfers = this.charlestonTransfersForCurrentDirection();
    for (const transfer of transfers) {
      if (transfer.from === "bottom") continue;
      if (this.callbacks.isBotSeat?.(transfer.from)) continue;
      if (!submittedSeats.includes(transfer.from)) continue;
      if (this.stagedHumanOpponentSeats.has(transfer.from)) continue;

      this.stagedHumanOpponentSeats.add(transfer.from);
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => {});
    }
  }
```
