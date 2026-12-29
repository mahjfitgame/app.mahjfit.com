# Phase Game: Authoritative `play.seats` User Names (Option A)

## Goal
Remove the extra `game.find` round-trip (`hydrateSeatUsersIfMissing`) from `startGame()` so game startup and reconnect stay single-request, zero-blocking, and free of split-state race conditions.

All seat user names come directly from:
1. `play.seats[seatId].user` (returned by backend `gameEngine.publicStart` and `game.publish.play`).
2. `_seatUsersBySeatId` (updated in memory from live `game.publish.player.join` / `game.publish.player.disconnect` WebSocket events).

---

## Backend Prerequisite (`api.mahjfit.com`)
Ensure `epPublicStart` (for `owner_u_id`) and `epJoinOrTakeover` / `epHandleJoinDecision` (for joined players) attach `user: { id, username, fname, lname }` on each human seat in `state.personal.seats`, and that `derivePlaySeats()` preserves `seat.user` in `play.seats`.

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Remove `hydrateSeatUsersIfMissing` call in `startGame()` (Lines 2598–2603)

#### Before
```ts
                this.captureDevelopmentPayload(data);
                /* NEWCODE: ensure joined players see existing human seat names (e.g. Owner) if play.seats lacks user info */
                await this.hydrateSeatUsersIfMissing(keyid, data.play as GameStatePlayOutputDto);
                await this.afterGameStart();
                return startResp;
```

#### After
```ts
                this.captureDevelopmentPayload(data);
                /* OLDCODE: removed extra game.find query; play.seats carries user info directly
                await this.hydrateSeatUsersIfMissing(keyid, data.play as GameStatePlayOutputDto);
                OLDCODE */
                await this.afterGameStart();
                return startResp;
```

---

### Change 2 — Comment out `hydrateSeatUsersIfMissing()` (Lines 3062–3128)

#### Before
```ts
    // NEWCODE: fallback hydration of _seatUsersBySeatId when play.seats has u_id without embedded user info
    private async hydrateSeatUsersIfMissing(keyid: string, play?: GameStatePlayOutputDto | null): Promise<void> {
        const seatsObj = play?.seats as Record<string, any> | undefined;
        if (!seatsObj) return;

        const missingHumanSeat = Object.values(seatsObj).some((s: any) => {
            if (!s?.u_id) return false;
            const userObj = s.user || s.fr_user;
            return !(s.user_fullname || s.fullname || s.user_username || s.username || userObj?.username || userObj?.fname);
        });
        if (!missingHumanSeat) return;

        try {
            const resp = await this.api.sdk.graphql.game.find({
                selection: {
                    rows: {
                        id: true,
                        owner_u_id: true,
                        fr_owner_user: {
                            id: true,
                            username: true,
                            fname: true,
                            lname: true,
                        },
                        fr_game_seats: {
                            id: true,
                            u_id: true,
                            user_disconnected: true,
                            fr_user: {
                                id: true,
                                username: true,
                                fname: true,
                                lname: true,
                            },
                        },
                    },
                },
                input: {
                    where: { keyid: { _eq: keyid } },
                },
            });

            const row = (resp?.data as any)?.rows?.[0];
            if (!row) return;

            const seatList = Array.isArray(row.fr_game_seats) ? row.fr_game_seats : [];
            const updates: Record<number, { u_id?: number; user?: any; user_disconnected?: boolean }> = {};
            for (const seat of seatList) {
                const seatId = Number(seat?.id);
                if (!Number.isFinite(seatId) || !seat?.u_id) continue;
                const user = seat.fr_user ?? (seat.u_id === row.owner_u_id ? row.fr_owner_user : undefined);
                if (user) {
                    updates[seatId] = {
                        u_id: Number(seat.u_id),
                        user,
                        user_disconnected: Boolean(seat.user_disconnected),
                    };
                }
            }

            if (Object.keys(updates).length > 0) {
                this._seatUsersBySeatId.update((map) => ({ ...updates, ...map }));
            }
        } catch (error: unknown) {
            this.log.warn('[GameState] hydrateSeatUsersIfMissing failed', error);
        }
    }
```

#### After
```ts
    /* OLDCODE: removed extra game.find query; play.seats from publicStart / game.publish.play is the single source of truth
    private async hydrateSeatUsersIfMissing(keyid: string, play?: GameStatePlayOutputDto | null): Promise<void> {
        ...
    }
    OLDCODE */
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. With Backend Phase 1 active (`play.seats[seatId].user` populated in `epPublicStart`):
   - Open game as **Owner** and join from a second account (**Joined Player**).
   - Confirm Network tab shows **no** extra `game.find` query during `startGame()`.
   - Confirm **Joined Player** immediately sees **Owner's** real name on the Owner seat, and `Player 1 / 2 / 3` only on bot seats.
   - Confirm **Owner** sees **Joined Player's** real name on join, and `<username> (Bot)` if Joined Player disconnects.
