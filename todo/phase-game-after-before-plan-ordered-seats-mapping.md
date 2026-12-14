# Phase Game: Filter `ordered_seats` to Player Seats (`1..4`) & Reliable `personal_seat_index`

## Goal
Ensure `ordered_seats` only contains the 4 table player seats (`gseattype_id` `1..4`) and excludes non-player seats (`5` = Wall, `6` = Discard Area), and ensure `personal_seat_index` matches by `seat.id` first (falling back to `seat.u_id`).

This guarantees:
- `seat_mapping` always rotates over the 4 table seats (`% 4`), so Joined Player (`P2`, `gseattype_id: 2`) sees Owner (`P1`, `gseattype_id: 1`) on the **left** seat, Bot `P3` on **right**, and Bot `P4` on **top**.
- Reload and live WebSocket updates produce the exact same seat positions and player names.
- Wall (`5`) and Discard Area (`6`) remain untouched in `play_seats()` (where `play_discards_tiles` reads `gseattype_id === 6`).

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Import `GameSeatTypeEnumAddon` from `@bfw/api-sdk/graphql/endpoints/business` (Line 27)

#### Before
```ts
import { BotLevelModeEnum, ..., GameRuleTypeEnumAddon, ... } from "@bfw/api-sdk/graphql/endpoints/business";
```

#### After
```ts
import { BotLevelModeEnum, ..., GameRuleTypeEnumAddon, GameSeatTypeEnumAddon, ... } from "@bfw/api-sdk/graphql/endpoints/business";
```

---

### Change 2 — Whitelist player seats (`GameSeatTypeEnumAddon.P1..P4`) in `ordered_seats` and match by `seat.id` in `personal_seat_index` (Lines 941–955)

#### Before
```ts
    // ████ ordered_seats SIGNAL ███████████████████████████████████████████
    public readonly ordered_seats = computed<any[]>(() => {
        const seatsObj = this.play_seats();
        if (!seatsObj) return [];
        return Object.values(seatsObj).sort((a: any, b: any) => {
            return (a.gseattype_id || 0) - (b.gseattype_id || 0);
        });
    });

    // ████ personal_seat_index SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_index = computed<number>(() => {
        const myUid = this.personal_seat_u_id();
        const seats = this.ordered_seats();
        return seats.findIndex(seat => seat.u_id === myUid);
    });
```

#### After
```ts
    // NEWCODE: only player seats (P1..P4) belong in the table rotation ring; exclude WL (5) & DA (6)
    private readonly playerSeatTypeIds = new Set<number>([
        GameSeatTypeEnumAddon.P1,
        GameSeatTypeEnumAddon.P2,
        GameSeatTypeEnumAddon.P3,
        GameSeatTypeEnumAddon.P4,
    ]);

    // ████ ordered_seats SIGNAL ███████████████████████████████████████████
    public readonly ordered_seats = computed<any[]>(() => {
        const seatsObj = this.play_seats();
        if (!seatsObj) return [];
        /* OLDCODE
        return Object.values(seatsObj).sort((a: any, b: any) => {
            return (a.gseattype_id || 0) - (b.gseattype_id || 0);
        });
        OLDCODE */
        /* NEWCODE */
        return Object.values(seatsObj)
            .filter((seat: any) => this.playerSeatTypeIds.has(Number(seat?.gseattype_id)))
            .sort((a: any, b: any) => (a.gseattype_id || 0) - (b.gseattype_id || 0));
        /* NEWCODE */
    });

    // ████ personal_seat_index SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_index = computed<number>(() => {
        /* OLDCODE
        const myUid = this.personal_seat_u_id();
        const seats = this.ordered_seats();
        return seats.findIndex(seat => seat.u_id === myUid);
        OLDCODE */
        /* NEWCODE: match by seat.id first (always present in personal.seats), then u_id */
        const mySeatId = this.personal_seat_id();
        const myUid = this.personal_seat_u_id();
        const seats = this.ordered_seats();
        return seats.findIndex((seat) =>
            (mySeatId != null && seat.id === mySeatId) ||
            (myUid != null && seat.u_id === myUid),
        );
        /* NEWCODE */
    });
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. Start a game as **Owner** (`P1`) and join from a second account (**Joined Player**, `P2`):
   - **Owner (`P1`):** `bottom` = Owner, `right` = Joined Player, `top` = `PLAYER 2` (`P3`), `left` = `PLAYER 3` (`P4`).
   - **Joined Player (`P2`):** `bottom` = Joined Player, `right` = `PLAYER 1` (`P3`), `top` = `PLAYER 2` (`P4`), `left` = **Owner's name** (`P1`).
3. Reload both Owner and Joined Player tabs:
   - Both tabs keep the exact same seat positions, rack tiles, and player names.
