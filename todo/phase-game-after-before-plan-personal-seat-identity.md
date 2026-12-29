# Phase Game: Anchor `personal_seat_id` and `personal_seat_u_id` to Authenticated User (`ctxp.state.user_id`)

## Goal
Prevent the Joined Player's `personal_seat_id` and `seat_mapping` from flipping to Owner's seat (`13909`) or fallback (`-1`) after Round 1 (`game.publish.personal` / `game.publish.play`).

### Expected Seat Mapping
- **Owner (`SPENCER`, `u_id: 74`, `13909`):**
  `bottom = SPENCER (13909)`, `right = TEST2AK56 (13910)`, `top = PLAYER 2 (13913)`, `left = PLAYER 3 (13914)`
- **Joined User (`TEST2AK56`, `u_id: 97`, `13910`):**
  `bottom = TEST2AK56 (13910)`, `right = PLAYER 1 (13913)`, `top = PLAYER 2 (13914)`, `left = SPENCER (13909)`

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Anchor `personal_seat_u_id` and `personal_seat_id` to `this.ctxp.state.user_id` (Lines 1064–1085)

#### Before
```ts
    // ████ personal_seat_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_id = computed<number>(() => {
        const seats = this.personal()?.seats;
        if (seats === undefined) return 0;
        const keys = Object.keys(seats);
        // this is new planning so need to add these keys in object
        return Number(keys[0]);
    });

    // ████ personal_seats SIGNAL ███████████████████████████████████████████
    public readonly personal_seat = computed<GamePersonalSeatEntityGSDto | undefined>(() => {
        // this is new planning so need to add these keys in object
        return this.personal()?.seats?.[this.personal_seat_id()];
    });


    // ████ personal_seat_u_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_u_id = computed<number>(() => {
        // this is new planning so need to add these keys in object
        return this.personal_seat()?.u_id ?? 0;
    });
```

#### After
```ts
    // ████ personal_seat_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_id = computed<number>(() => {
        /* OLDCODE
        const seats = this.personal()?.seats;
        if (seats === undefined) return 0;
        const keys = Object.keys(seats);
        // this is new planning so need to add these keys in object
        return Number(keys[0]);
        OLDCODE */
        /* NEWCODE: match the authenticated user's seat instead of assuming Object.keys(seats)[0] */
        const authUid = Number(this.ctxp.state.user_id);
        const personalSeats = this.personal()?.seats as Record<string, any> | undefined;
        if (personalSeats) {
            if (Number.isFinite(authUid) && authUid > 0) {
                const matched = Object.values(personalSeats).find((s: any) => Number(s?.u_id) === authUid);
                if (matched?.id != null) return Number(matched.id);
            }
            const firstKey = Object.keys(personalSeats)[0];
            if (firstKey !== undefined) return Number(firstKey);
        }

        if (Number.isFinite(authUid) && authUid > 0) {
            const playSeat = Object.values(this.play_seats() ?? {}).find((s: any) => Number(s?.u_id) === authUid);
            if (playSeat?.id != null) return Number(playSeat.id);
        }
        return 0;
        /* NEWCODE */
    });

    // ████ personal_seats SIGNAL ███████████████████████████████████████████
    public readonly personal_seat = computed<GamePersonalSeatEntityGSDto | undefined>(() => {
        // this is new planning so need to add these keys in object
        return this.personal()?.seats?.[this.personal_seat_id()];
    });


    // ████ personal_seat_u_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_u_id = computed<number>(() => {
        /* OLDCODE
        // this is new planning so need to add these keys in object
        return this.personal_seat()?.u_id ?? 0;
        OLDCODE */
        /* NEWCODE */
        const authUid = Number(this.ctxp.state.user_id);
        if (Number.isFinite(authUid) && authUid > 0) return authUid;
        return this.personal_seat()?.u_id ?? 0;
        /* NEWCODE */
    });
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. Start a game as Owner (`SPENCER`, `13909`) and join as Joined Player (`TEST2AK56`, `13910`).
3. Complete Round 1 (First Right):
   - **Joined Player (`TEST2AK56`)** keeps `bottom = TEST2AK56`, `left = SPENCER`, and keeps their own 14 rack tiles (`rackTilesIds.length === 14`) without reverting to `TEST2AK56` on `right`.
