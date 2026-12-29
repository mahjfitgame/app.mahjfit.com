# Game Phase 2: Multi-Human Charleston Confirmation & `submitted_seat_ids` — After / Before Plan

## Goal
Prevent false Charleston pass rollbacks (`"Unable to pass tiles. Tiles returned to your hand."`) when one human player submits tiles and the server waits for other connected human players before advancing the round.

## Why This Approach
- Backend Phase 2 now exposes `play.pass.submitted_seat_ids: number[]` in `game.publish.play`.
- Selecting `submitted_seat_ids: true` in `commonSelectionFields.play.pass` and checking `snapshot.passSubmittedSeatIds?.includes(mySeatId)` inside `isPendingActionConfirmed` confirms the local player's submission from **both** `game.publish.play` (`submitted_seat_ids`) and `game.publish.personal` (`pass.submissions`).
- **Safety / Regression Check:** Single-player games immediately advance `passDirection`/`passRound` (or include `mySeatId` in `submitted_seat_ids`), so single-player behavior is unchanged.

---

## 1. `src/app/module/business/game/state/ws-action-coordinator.ts`

### 1A. Add `passSubmittedSeatIds` to `ConfirmStateSnapshot`

#### Before
```ts
    readonly passDirection?: unknown;
    readonly passRound?: unknown;
    readonly passSubmissions?: Record<number, unknown>;
    readonly passSecondVotes?: Record<string, boolean>;
```

#### After
```ts
    readonly passDirection?: unknown;
    readonly passRound?: unknown;
    readonly passSubmissions?: Record<number, unknown>;
    // NEWCODE
    readonly passSubmittedSeatIds?: readonly number[];
    readonly passSecondVotes?: Record<string, boolean>;
```

---

### 1B. Confirm `'charleston'` when `mySeatId` is in `passSubmittedSeatIds`

#### Before
```ts
            if (mySeatId != null) {
                const sub = snapshot.passSubmissions?.[mySeatId];
                if (Array.isArray(sub) ? sub.length > 0 : Boolean(sub)) {
                    return true;
                }
            }
```

#### After
```ts
            if (mySeatId != null) {
                // NEWCODE: server play.pass.submitted_seat_ids confirms submission while waiting for other humans
                if (snapshot.passSubmittedSeatIds?.includes(mySeatId)) {
                    return true;
                }
                const sub = snapshot.passSubmissions?.[mySeatId];
                if (Array.isArray(sub) ? sub.length > 0 : Boolean(sub)) {
                    return true;
                }
            }
```

---

## 2. `src/app/module/business/game/state/state.ts`

### 2A. Add `play_pass_submitted_seat_ids` and expose it in `charlestonState`

#### Before
```ts
    // ████ play_pass_round SIGNAL ███████████████████████████████████████████
    public readonly play_pass_round = computed<number | undefined>(() => {
        return this.play()?.pass?.round;
    });
```
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count() // Usually used to check blind pass logic
        };
```

#### After
```ts
    // ████ play_pass_round SIGNAL ███████████████████████████████████████████
    public readonly play_pass_round = computed<number | undefined>(() => {
        return this.play()?.pass?.round;
    });

    // NEWCODE: seat IDs that have already submitted in the current Charleston round
    public readonly play_pass_submitted_seat_ids = computed<number[]>(() => {
        const ids = this.play()?.pass?.submitted_seat_ids;
        return Array.isArray(ids) ? ids.map(Number) : [];
    });
```
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count(), // Usually used to check blind pass logic
            // NEWCODE
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
        };
```

---

### 2B. Select `submitted_seat_ids: true` in `commonSelectionFields.play.pass`

#### Before
```ts
                pass: {
                    stage: true,
                    round: true,
                    direction: true,
                    count: true
                },
```

#### After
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

---

### 2C. Pass `passSubmittedSeatIds` in `buildConfirmStateSnapshot()`

#### Before
```ts
            passRound: this.play_pass_round(),
            passSubmissions: this.personal_pass_submissions(),
            passSecondVotes: this.personal_pass_second_votes(),
```

#### After
```ts
            passRound: this.play_pass_round(),
            passSubmissions: this.personal_pass_submissions(),
            // NEWCODE
            passSubmittedSeatIds: this.play_pass_submitted_seat_ids(),
            passSecondVotes: this.personal_pass_second_votes(),
```
