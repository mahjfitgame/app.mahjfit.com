# Phase 20 — Migrate Teacher Mode from `BotLevelModeEnum.TEACHER` to `GameAllowJoinEnum.TEACHER`

## Goal
Align the frontend with the updated `@bfw/api-sdk` where `BotLevelModeEnum.TEACHER` has been permanently removed and Teacher Mode is controlled via `allow_join: GameAllowJoinEnum.TEACHER`, allowing players to play Teacher Mode (bots-only with all 4 racks visible) at any chosen Game Speed (`EASY`, `NORMAL`, `FAST`) without breaking any existing gameplay.

---

## 1. `src/app/module/business/new-game/state.ts`

### Why
- `BotLevelModeEnum.TEACHER` no longer exists in `@bfw/api-sdk`.
- `allow_join.option` already includes `[GameAllowJoinEnum.TEACHER]` with all `i18n` labels and hints.

### Before (`L60-L80`)
```ts
            option: {
                [BotLevelModeEnum.TEACHER]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.TEACHER', icon: 'school' },
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
            },
```

### After
```ts
            option: {
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
            },
```

---

## 2. `src/app/module/business/new-game/service.ts`

### Why
- Previously, selecting `BotLevelModeEnum.TEACHER` forced `allow_join = GameAllowJoinEnum.ONLY_BOT` and disabled other `allow_join` radio buttons.
- Now `TEACHER` is its own `allow_join` option and works independently with `EASY`, `NORMAL`, or `FAST` speed.

### Before (`L43-L55` & `L78-L86`)
```ts
        // NEWCODE: Teacher mode is bots-only; reset allow_join if Friends/Open was selected first
        effect(() => {
            const model = this.state.mutationFormModel();
            if (
                model.botlvl_id === BotLevelModeEnum.TEACHER &&
                model.allow_join !== GameAllowJoinEnum.ONLY_BOT
            ) {
                this.state.updateMutationFormModel({ allow_join: GameAllowJoinEnum.ONLY_BOT });
            }
        });
```
```ts
    // NEWCODE: disable Friends Only and Open Table options when Teacher speed is selected
    public isAllowJoinOptionDisabled(key: unknown): boolean {
        return (
            this.state.mutationFormModel().botlvl_id === BotLevelModeEnum.TEACHER &&
            key !== GameAllowJoinEnum.ONLY_BOT
        );
    }
```

### After
- Comment out (`OLDCODE`) the `effect()` forcing `allow_join = ONLY_BOT`.
- Comment out (`OLDCODE`) the `BotLevelModeEnum.TEACHER` check in `isAllowJoinOptionDisabled` (or return `false`).

---

## 3. `src/app/module/business/game/state/state.ts`

### Why
- Provide `game_allow_join` and `is_teacher_mode` signals from `this.game()?.allow_join` (`allow_join: true` is already selected in `commonSelectionFields`).
- Update `all_seat_rack_hands` (`L835`) to check `!this.is_teacher_mode()` instead of `this.game_botlvl_id() !== BotLevelModeEnum.TEACHER`.

### Before (`L315-L319` & `L835`)
```ts
    public readonly game_botlvl_id = computed<BotLevelModeEnum>(() => {
        return this.game().botlvl_id;
    });
```
```ts
        if (!environment.DEBUG && this.game_botlvl_id() !== BotLevelModeEnum.TEACHER) {
            return result;
        }
```

### After
```ts
    public readonly game_botlvl_id = computed<BotLevelModeEnum>(() => {
        return this.game().botlvl_id;
    });

    /* NEWCODE */
    public readonly game_allow_join = computed<GameAllowJoinEnum | undefined>(() => {
        return this.game()?.allow_join;
    });

    public readonly is_teacher_mode = computed<boolean>(() => {
        return this.game_allow_join() === GameAllowJoinEnum.TEACHER;
    });
    /* NEWCODE */
```
```ts
        /* OLDCODE
        if (!environment.DEBUG && this.game_botlvl_id() !== BotLevelModeEnum.TEACHER) {
        OLDCODE */
        /* NEWCODE */
        if (!environment.DEBUG && !this.is_teacher_mode()) {
        /* NEWCODE */
            return result;
        }
```

---

## 4. `src/app/module/business/game/phaser/component.ts`

### Why
- Emit `debug:opponent-hands` to Phaser when in `environment.DEBUG` or `this.gameState.is_teacher_mode()`.

### Before (`L1666`)
```ts
      if (!environment.DEBUG && this.gameState.game_botlvl_id() !== BotLevelModeEnum.TEACHER) return;
```

### After
```ts
      /* OLDCODE
      if (!environment.DEBUG && this.gameState.game_botlvl_id() !== BotLevelModeEnum.TEACHER) return;
      OLDCODE */
      /* NEWCODE */
      if (!environment.DEBUG && !this.gameState.is_teacher_mode()) return;
      /* NEWCODE */
```

---

## 5. `src/app/module/business/game/phaser/scenes/scene.ts`

### Why
- Remove `case BotLevelModeEnum.TEACHER:` from `setBotLevelAnimationSpeed(botLevel)`. Teacher mode games now use whichever `EASY` (1000ms), `NORMAL` (650ms), or `FAST` (400ms) speed the player selected.

### Before (`L9692-L9706`)
```ts
    switch (botLevel) {
      case BotLevelModeEnum.EASY:
      // NEWCODE
      case BotLevelModeEnum.TEACHER:
      // NEWCODE
        this.animationDuration = 1000;
        break;
```

### After
```ts
    switch (botLevel) {
      case BotLevelModeEnum.EASY:
      /* OLDCODE
      case BotLevelModeEnum.TEACHER:
      OLDCODE */
        this.animationDuration = 1000;
        break;
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors across the app.
2. Open `/new-game`:
   - Confirm **Game Speed** shows `Easy`, `Normal`, `Fast`.
   - Confirm **Playing with Other Members** shows `Bots Only`, `Friends Only` (Coming soon), `Open Table`, `Teacher`.
3. Start a **Teacher** game with `Easy` and with `Fast` speed:
   - Confirm bots play at the selected speed and all 4 racks' tiles are visible on the board.
4. Start a **Bots Only** / **Open Table** game (non-Teacher, non-Debug):
   - Confirm opponent racks remain hidden.
