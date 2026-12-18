# Phase 4 Before/After Plan: Charleston Reload Safeguard (After Human Submit)

## Goal
When 2+ real human players are in a game during `GamePhaseEnum.PASSING`, if a human submits their Charleston pass and **reloads the page** before the other human(s) submit:
- `play.pass.submitted_seat_ids` still contains `mySeatId` (because the backend keeps a human's own submission, unlike a bot submission cleared on reconnect).
- The frontend must lock Charleston pass selection/submission for that player and show `"Waiting for other players to pass..."` instead of prompting `"Select 3 tiles to pass (...)"` and letting them click **PASS** again (which fails with `"Already submitted"`).

---

## 1. `src/app/module/business/game/state/state.ts`

Expose `is_waiting_other_humans_pass` (already computed at L622–627) inside `charlestonState` so Phaser receives it reactively.

### Before (`charlestonState`, L671–684)
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            submitted_table_seats: submittedTableSeats,
            submitted_table_seat_counts: submittedTableSeatCounts,
        };
```

### After
```ts
        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            submitted_table_seats: submittedTableSeats,
            submitted_table_seat_counts: submittedTableSeatCounts,
            /* NEWCODE */
            is_waiting_other_humans_pass: this.is_waiting_other_humans_pass(),
            /* NEWCODE */
        };
```

---

## 2. `src/app/module/business/game/phaser/scenes/scene.ts`

Track `isWaitingOtherHumansPass` from `charlestonState`, gate `isPassPhaseAllowed` so the player cannot move tiles or re-submit `PASS`, and forward the flag to `uiLayoutManager.updateInstruction(...)`.

### 2a. Class Field (near L109)

#### Before
```ts
  // NEWCODE: true while an opponent claim window is open (hides active-seat highlight and shows Waiting for callers...)
  private isWaitingForCallers: boolean = false;
```

#### After
```ts
  // NEWCODE: true while an opponent claim window is open (hides active-seat highlight and shows Waiting for callers...)
  private isWaitingForCallers: boolean = false;
  // NEWCODE: true when 2+ humans are in Charleston and local player already submitted (e.g. after reload)
  private isWaitingOtherHumansPass: boolean = false;
```

### 2b. `passFlowManager` Gate (`L377`)

#### Before
```ts
        isPassPhaseAllowed: () => this.tablePhase === GamePhaseEnum.PASSING,
```

#### After
```ts
        /* OLDCODE
        isPassPhaseAllowed: () => this.tablePhase === GamePhaseEnum.PASSING,
        OLDCODE */
        /* NEWCODE */
        isPassPhaseAllowed: () => this.tablePhase === GamePhaseEnum.PASSING && !this.isWaitingOtherHumansPass,
        /* NEWCODE */
```

### 2c. `updateInstructionText()` (`L6807–6820`)

#### Before
```ts
    this.uiLayoutManager.updateInstruction(
      this.tablePhase,
      this.charlestonState?.stage,
      this.stateManager.isPersonalTurn,
      this.passDirection,
      this.canDiscard,
      isBlindPassAllowed,
      isOptionalPassAllowed,
      this.activeSeat,
      this.activeCallPresentationSeat ?? null,
      this.getLocalExposureStatus(),
      this.isWaitingForCallers
    );
```

#### After
```ts
    this.uiLayoutManager.updateInstruction(
      this.tablePhase,
      this.charlestonState?.stage,
      this.stateManager.isPersonalTurn,
      this.passDirection,
      this.canDiscard,
      isBlindPassAllowed,
      isOptionalPassAllowed,
      this.activeSeat,
      this.activeCallPresentationSeat ?? null,
      this.getLocalExposureStatus(),
      this.isWaitingForCallers,
      /* NEWCODE */
      this.isWaitingOtherHumansPass
      /* NEWCODE */
    );
```

### 2d. `setCharlestonState(state)` (`L6827–6829`)

#### Before
```ts
    this.charlestonState = state;
```

#### After
```ts
    this.charlestonState = state;
    /* NEWCODE */
    this.isWaitingOtherHumansPass = Boolean(state?.is_waiting_other_humans_pass);
    /* NEWCODE */
```

---

## 3. `src/app/module/business/game/phaser/layout/ui.ts`

Display `"Waiting for other players to pass..."` in the instruction bar when `isWaitingOtherHumansPass` is `true`.

### 3a. `updateInstruction(...)` Signature (`L2949–2961`)

#### Before
```ts
  updateInstruction(
    phase: GamePhaseEnum,
    charlestonStage: GameCharlestoneStageEnum | undefined,
    isPersonalTurn: boolean,
    passDirection: PassDirection,
    canDiscard: boolean,
    isBlindPassAllowed: boolean = false,
    isOptionalPassAllowed: boolean = false,
    activeSeat?: TableSeat | null,
    calledSeat?: TableSeat | null,
    exposureStatus?: "building" | "complete" | null,
    isWaitingForCallers: boolean = false,
  ): void {
```

#### After
```ts
  updateInstruction(
    phase: GamePhaseEnum,
    charlestonStage: GameCharlestoneStageEnum | undefined,
    isPersonalTurn: boolean,
    passDirection: PassDirection,
    canDiscard: boolean,
    isBlindPassAllowed: boolean = false,
    isOptionalPassAllowed: boolean = false,
    activeSeat?: TableSeat | null,
    calledSeat?: TableSeat | null,
    exposureStatus?: "building" | "complete" | null,
    isWaitingForCallers: boolean = false,
    /* NEWCODE */
    isWaitingOtherHumansPass: boolean = false,
    /* NEWCODE */
  ): void {
```

### 3b. `PASSING` Instruction Message (`L3186–3189`)

#### Before
```ts
    if (charlestonStage === GameCharlestoneStageEnum.SECOND_DECISION) {
      this.instructionMessage = "Would you like to \nstop the Charleston?";
    } else {
```

#### After
```ts
    /* NEWCODE */
    if (isWaitingOtherHumansPass) {
      this.instructionMessage = "Waiting for other players to pass...";
    } else if (charlestonStage === GameCharlestoneStageEnum.SECOND_DECISION) {
    /* NEWCODE */
      this.instructionMessage = "Would you like to \nstop the Charleston?";
    } else {
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc --noEmit` -> exit code `0`.
2. **2 Humans + 2 Bots (Reload after submit):** Human 1 submits Charleston pass, then reloads before Human 2 submits -> Human 1 sees `"Waiting for other players to pass..."`, cannot move tiles to the pass area or click **PASS** again. Once Human 2 submits, the round resolves normally.
3. **Human reconnect after bot takeover (with backend Option 2):** Backend clears the bot's submission, so `is_waiting_other_humans_pass` is `false` and the reconnecting human can select & pass their 3 tiles normally.
