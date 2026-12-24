# Phase 19 — Charleston Opponent Waiting Area: Sync Exact Submitted Tile Count (`0–3`)

## Goal
When multiple human players are in Charleston rounds where `0–3` tiles can be passed (Optional Across / `COURTESY`, First Left, Second Right) and Player 1 submits `N` tiles (e.g. `2` or `0`), all other connected players should see **`N` face-down tiles** (instead of always `3`) in Player 1's pass waiting area.

---

## 1. `src/app/module/business/game/state/state.ts`

### Why
- The updated `@bfw/api-sdk` (`GamePlayPassOutputGSDto` / `GamePlayPassOutputGSSelectionSchema`) now provides `submitted_seat_counts?: Record<number, number>` on `play.pass`.
- `commonSelectionFields.play.pass` (`L1747-L1755`) does not yet select `submitted_seat_counts: true`, so GraphQL/WS responses omit it and `resolveOpponentPassCount(seat)` in `scene.ts` falls back to `3`.
- Updating `charlestonState` (`L684-L693`) to use the strongly typed `this.play()?.pass?.submitted_seat_counts` (with a fallback to `this.personal_pass_submissions()`) populates `submitted_table_seat_counts` for `scene.ts`.

### Before (`L684-L693` & `L1747-L1756`)
```ts
        /* NEWCODE: map per-seat submitted tile counts (when provided by backend) to TableSeat */
        const rawSeatCounts = (this.play()?.pass as any)?.submitted_seat_counts as Record<string, number> | undefined;
        const submittedTableSeatCounts: Partial<Record<'bottom' | 'right' | 'top' | 'left', number>> = {};
        if (rawSeatCounts && typeof rawSeatCounts === 'object') {
            for (const [seatIdStr, count] of Object.entries(rawSeatCounts)) {
                const pos = posBySeatId(Number(seatIdStr));
                if (pos) submittedTableSeatCounts[pos] = Number(count);
            }
        }
```
```ts
                pass: {
                    stage: true,
                    round: true,
                    direction: true,
                    count: true,
                    // NEWCODE
                    submitted_seat_ids: true,
                },
```

### After
```ts
        /* OLDCODE
        const rawSeatCounts = (this.play()?.pass as any)?.submitted_seat_counts as Record<string, number> | undefined;
        OLDCODE */
        /* NEWCODE: map per-seat submitted tile counts (0-3) from play.pass.submitted_seat_counts (with personal_pass_submissions fallback) */
        const rawSeatCounts = this.play()?.pass?.submitted_seat_counts;
        const submittedTableSeatCounts: Partial<Record<'bottom' | 'right' | 'top' | 'left', number>> = {};
        if (rawSeatCounts && typeof rawSeatCounts === 'object') {
            for (const [seatIdStr, count] of Object.entries(rawSeatCounts)) {
                const pos = posBySeatId(Number(seatIdStr));
                if (pos && typeof count === 'number') {
                    submittedTableSeatCounts[pos] = Number(count);
                }
            }
        }
        const submissions = this.personal_pass_submissions();
        for (const seatId of this.play_pass_submitted_seat_ids()) {
            const pos = posBySeatId(seatId);
            if (!pos || typeof submittedTableSeatCounts[pos] === 'number') continue;
            const seatTiles = submissions?.[seatId];
            if (Array.isArray(seatTiles)) {
                submittedTableSeatCounts[pos] = seatTiles.length;
            }
        }
        /* NEWCODE */
```
```ts
                pass: {
                    stage: true,
                    round: true,
                    direction: true,
                    count: true,
                    // NEWCODE
                    submitted_seat_ids: true,
                    submitted_seat_counts: true,
                },
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. Start a multi-human game and test **First Left**, **Second Right**, and **Optional Across (`COURTESY`)**:
   - Have Player 1 select **2** tiles and click **Pass** -> Player 2 sees **2** face-down tiles in Player 1's waiting area.
   - Have Player 1 select **0** tiles and click **Pass** -> Player 2 sees **0** face-down tiles in Player 1's waiting area.
   - Have Player 1 select **3** tiles and click **Pass** -> Player 2 sees **3** face-down tiles in Player 1's waiting area.
