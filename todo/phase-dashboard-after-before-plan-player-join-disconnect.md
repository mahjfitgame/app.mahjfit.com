# Dashboard Live Player Join & Disconnect — After / Before Plan

## Goal
Update a game's `players` list in the Dashboard Active Games grid (and an open Join Dialog) in real time without reloading or re-emitting `game.subscribe.find`:
- **`game.publish.player.join`** (`GameWs.subscribePlayerJoin`): add or update the player in that game's `players` list.
- **`game.publish.player.disconnect`** (`GameWs.subscribePlayerDisconnect`): remove the disconnected player from that game's `players` list (freeing the visual seat dot).

## Compatibility & Safety
- All new fields (`u_id`, `seat_id`) on `BMDashboardGameType['players']` are optional, so `mockGames` and existing templates continue working with zero breaking changes.
- Existing `game.publish.find`, `game.publish.start`, and `game.publish.end` flows remain untouched.
- Code is kept simple and readable with explicit types and early returns.

---

## 1. `src/app/module/business/dashboard/type.ts`

### Before
```ts
// file: src/app/module/business/dashboard/type.ts
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";

export interface BMDashboardGameType {
    id: number,
    keyid?: string,
    botlvl_id: BotLevelModeEnum,
    botlvl_title?: string,
    card: string,
    ago: string,
    players: { name: string, points?: number }[],
    ended?: boolean
}
```

### After
```ts
// file: src/app/module/business/dashboard/type.ts
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";

// NEWCODE: shared player item type so u_id / seat_id can be matched on join & disconnect
export interface BMDashboardPlayerType {
    u_id?: number;
    seat_id?: number;
    name: string;
    points?: number;
}

export interface BMDashboardGameType {
    id: number,
    keyid?: string,
    botlvl_id: BotLevelModeEnum,
    botlvl_title?: string,
    card: string,
    ago: string,
    // OLDCODE
    // players: { name: string, points?: number }[],
    // NEWCODE
    players: BMDashboardPlayerType[],
    ended?: boolean
}
```

---

## 2. `src/app/module/business/dashboard/state.ts`

### 2A. Imports & Unsubscribe Fields

#### Before
```ts
import { BM_DASHBOARD_STATE_STORE_KEY } from "./const";
import { BMDashboardGameType } from "./type";
```
```ts
    private unsubscribeGameFind: (() => void) | null = null;
    // NEWCODE
    private unsubscribeGameStart: (() => void) | null = null;
    private unsubscribeGameEnd: (() => void) | null = null;
    private unsubscribeWsError: (() => void) | null = null;
```

#### After
```ts
import { BM_DASHBOARD_STATE_STORE_KEY } from "./const";
// OLDCODE
// import { BMDashboardGameType } from "./type";
// NEWCODE
import { BMDashboardGameType, BMDashboardPlayerType } from "./type";
```
```ts
    private unsubscribeGameFind: (() => void) | null = null;
    // NEWCODE
    private unsubscribeGameStart: (() => void) | null = null;
    private unsubscribeGameEnd: (() => void) | null = null;
    // NEWCODE
    private unsubscribePlayerJoin: (() => void) | null = null;
    private unsubscribePlayerDisconnect: (() => void) | null = null;
    private unsubscribeWsError: (() => void) | null = null;
```

---

### 2B. Subscribe & Cleanup in `initGamesWs()` / `cleanupGamesWs()`

#### Before
```ts
            // NEWCODE
            this.unsubscribeGameEnd = await this.api.sdk.graphql.ws.game.subscribeEnd({
                response: (data: GameEntity) => {
                    this.handleGameEndEvent(data);
                },
            });

            this.unsubscribeWsError = this.api.sdk.graphql.ws.subscribeError({
```
```ts
        if (this.unsubscribeGameEnd) {
            this.unsubscribeGameEnd();
            this.unsubscribeGameEnd = null;
        }
        if (this.unsubscribeWsError) {
            this.unsubscribeWsError();
            this.unsubscribeWsError = null;
        }
```

#### After
```ts
            // NEWCODE
            this.unsubscribeGameEnd = await this.api.sdk.graphql.ws.game.subscribeEnd({
                response: (data: GameEntity) => {
                    this.handleGameEndEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribePlayerJoin = await this.api.sdk.graphql.ws.game.subscribePlayerJoin({
                response: (data: GameEntity) => {
                    this.handlePlayerJoinEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribePlayerDisconnect = await this.api.sdk.graphql.ws.game.subscribePlayerDisconnect({
                response: (data: GameEntity) => {
                    this.handlePlayerDisconnectEvent(data);
                },
            });

            this.unsubscribeWsError = this.api.sdk.graphql.ws.subscribeError({
```
```ts
        if (this.unsubscribeGameEnd) {
            this.unsubscribeGameEnd();
            this.unsubscribeGameEnd = null;
        }
        // NEWCODE
        if (this.unsubscribePlayerJoin) {
            this.unsubscribePlayerJoin();
            this.unsubscribePlayerJoin = null;
        }
        if (this.unsubscribePlayerDisconnect) {
            this.unsubscribePlayerDisconnect();
            this.unsubscribePlayerDisconnect = null;
        }
        if (this.unsubscribeWsError) {
            this.unsubscribeWsError();
            this.unsubscribeWsError = null;
        }
```

---

### 2C. Include `u_id` and `seat_id` in `mapGameRow()`

#### Before
```ts
        const players = seats
            .filter((seat) => !seat?.deleted && !seat?.active && !seat?.user_disconnected && seat?.u_id != null)
            .map((seat) => ({ name: this.formatUserName(seat?.fr_user, seat.u_id) }));

        if (players.length === 0 && (row.fr_owner_user || row.owner_u_id != null)) {
            players.push({ name: this.formatUserName(row.fr_owner_user, row.owner_u_id ?? row.fr_owner_user?.id) });
        }
```

#### After
```ts
        // OLDCODE
        // const players = seats
        //     .filter((seat) => !seat?.deleted && !seat?.active && !seat?.user_disconnected && seat?.u_id != null)
        //     .map((seat) => ({ name: this.formatUserName(seat?.fr_user, seat.u_id) }));
        //
        // if (players.length === 0 && (row.fr_owner_user || row.owner_u_id != null)) {
        //     players.push({ name: this.formatUserName(row.fr_owner_user, row.owner_u_id ?? row.fr_owner_user?.id) });
        // }
        // NEWCODE
        const players: BMDashboardPlayerType[] = seats
            .filter((seat) => !seat?.deleted && !seat?.active && !seat?.user_disconnected && seat?.u_id != null)
            .map((seat) => ({
                u_id: Number(seat.u_id),
                seat_id: seat.id != null ? Number(seat.id) : undefined,
                name: this.formatUserName(seat?.fr_user, seat.u_id),
            }));

        if (players.length === 0 && (row.fr_owner_user || row.owner_u_id != null)) {
            const ownerId = row.owner_u_id ?? row.fr_owner_user?.id;
            players.push({
                u_id: ownerId != null ? Number(ownerId) : undefined,
                name: this.formatUserName(row.fr_owner_user, ownerId),
            });
        }
```

---

### 2D. Add `handlePlayerJoinEvent()` & `handlePlayerDisconnectEvent()`

#### Before
*(No player join / disconnect handlers exist yet in `state.ts`.)*

#### After
```ts
    // NEWCODE
    private handlePlayerJoinEvent(payload: GameEntity): void {
        const data = ((payload as unknown as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;

        const gameId = data['game_id'] ?? data['id'];
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
        const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
        const seatIdRaw = data['seat_id'] ?? data['gseat_id'];
        const seatId = seatIdRaw != null ? Number(seatIdRaw) : undefined;
        const user = (data['user'] ?? data['fr_user']) as { username?: string | null; fname?: string | null; lname?: string | null } | undefined;

        if (uId == null && seatId == null) return;

        const joinedPlayer: BMDashboardPlayerType = {
            u_id: uId,
            seat_id: seatId,
            name: this.formatUserName(user, uId ?? seatId),
        };

        this.updateGamePlayers(gameId, keyid, (players) => {
            const index = players.findIndex((p) =>
                (uId != null && p.u_id === uId) || (seatId != null && p.seat_id === seatId),
            );
            if (index >= 0) {
                return players.map((p, i) => (i === index ? { ...p, ...joinedPlayer } : p));
            }
            return [...players, joinedPlayer];
        });
    }

    // NEWCODE
    private handlePlayerDisconnectEvent(payload: GameEntity): void {
        const data = ((payload as unknown as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;

        const gameId = data['game_id'] ?? data['id'];
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
        const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
        const seatIdRaw = data['seat_id'] ?? data['gseat_id'];
        const seatId = seatIdRaw != null ? Number(seatIdRaw) : undefined;

        if (uId == null && seatId == null) return;

        this.updateGamePlayers(gameId, keyid, (players) =>
            players.filter((p) => !((uId != null && p.u_id === uId) || (seatId != null && p.seat_id === seatId))),
        );
    }

    // NEWCODE: shared helper to update a game in _games and keep an open Join Dialog in sync
    private updateGamePlayers(
        rawGameId: unknown,
        keyid: string | null,
        updater: (players: BMDashboardPlayerType[]) => BMDashboardPlayerType[],
    ): void {
        const gameId = rawGameId != null ? Number(rawGameId) : null;
        const isMatch = (g: BMDashboardGameType): boolean =>
            (gameId !== null && g.id === gameId) || (keyid !== null && g.keyid === keyid);

        this._games.update((current) =>
            current.map((g) => (isMatch(g) ? { ...g, players: updater(g.players) } : g)),
        );

        const openGame = this._selectedGame();
        if (openGame && isMatch(openGame)) {
            this._selectedGame.set({ ...openGame, players: updater(openGame.players) });
        }
    }
```
