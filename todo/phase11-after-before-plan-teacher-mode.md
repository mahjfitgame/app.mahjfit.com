# Phase 11 Before/After Plan: Teacher Mode (`BotLevelModeEnum.TEACHER`)

## Summary
Add `BotLevelModeEnum.TEACHER` support to `new-game`, `dashboard`, and `game` modules:
- **New Game (`new-game/state.ts` + `i18n/*.json`):** Expose `Teacher` option under `botlvl_id`.
- **Dashboard (`dashboard/service.ts`, `dashboard/state.ts` + `i18n/*.json`):** Add `BotLevelModeEnum.TEACHER` to `speedOption` (fixes `TS2741`) and `normalizeBotLevelMode()`.
- **Gameplay (`game/state/state.ts`, `game/phaser/component.ts`, `game/phaser/scenes/scene.ts`):**
  - Reveal all 4 rack hands via `all_seat_rack_hands()` and `"debug:opponent-hands"` when `environment.DEBUG || this.game_botlvl_id() === BotLevelModeEnum.TEACHER`. (Backend exposes all 4 players' `hand` and `hand_order` in `play.seats` during Teacher Mode while keeping Wall hidden, so `subscribeDebug()`/`_development` is not required.)
  - Set Teacher Mode bot animation duration to `1000` ms (`EASY` speed) in `setBotLevelAnimationSpeed()`.

---

## 1. `src/app/module/business/new-game/state.ts`

### Before (`L54-L64`)
```ts
        botlvl_id: {
            type: CrudFieldUiTypeEnum.BUTTON_SELECT,
            label: 'BM_NEW_GAME.FIELD_LABEL.BOTLVL_ID',
            hint: 'BM_NEW_GAME.FIELD_HINT.BOTLVL_ID',
            mat_icon_prepend: 'speed',
            value: BotLevelModeEnum.NORMAL,
            option: {
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
            },
```

### After
```ts
        botlvl_id: {
            type: CrudFieldUiTypeEnum.BUTTON_SELECT,
            label: 'BM_NEW_GAME.FIELD_LABEL.BOTLVL_ID',
            hint: 'BM_NEW_GAME.FIELD_HINT.BOTLVL_ID',
            mat_icon_prepend: 'speed',
            value: BotLevelModeEnum.NORMAL,
            option: {
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
                // NEWCODE
                [BotLevelModeEnum.TEACHER]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.TEACHER', icon: 'school' },
                // NEWCODE
            },
```

---

## 2. `src/app/module/business/new-game/i18n/{en,ar,es,fr,gu,hi}.json`

### Before (`OPTION.BOTLVL_ID`)
```json
      "BOTLVL_ID": {
        "EASY": "Easy",
        "NORMAL": "Normal",
        "FAST": "Fast"
      },
```

### After
Add `"TEACHER"` key in all 6 locale files:
- `en.json`: `"TEACHER": "Teacher"`
- `ar.json`: `"TEACHER": "معلم"`
- `es.json`: `"TEACHER": "Profesor"`
- `fr.json`: `"TEACHER": "Professeur"`
- `gu.json`: `"TEACHER": "શિક્ષક"`
- `hi.json`: `"TEACHER": "शिक्षक"`

---

## 3. `src/app/module/business/dashboard/service.ts`

### Before (`L44-L48`)
```ts
    public readonly speedOption: Record<BotLevelModeEnum, { label: string, icon: string, chip: string }> = {
        [BotLevelModeEnum.EASY]: { label: 'BM_DASHBOARD.SPEED.EASY', icon: 'self_improvement', chip: 'tw:bg-tertiary/15 tw:text-tertiary' },
        [BotLevelModeEnum.NORMAL]: { label: 'BM_DASHBOARD.SPEED.NORMAL', icon: 'directions_walk', chip: 'tw:bg-secondary/15 tw:text-secondary' },
        [BotLevelModeEnum.FAST]: { label: 'BM_DASHBOARD.SPEED.FAST', icon: 'directions_run', chip: 'tw:bg-primary/15 tw:text-primary' },
    };
```

### After
```ts
    public readonly speedOption: Record<BotLevelModeEnum, { label: string, icon: string, chip: string }> = {
        [BotLevelModeEnum.EASY]: { label: 'BM_DASHBOARD.SPEED.EASY', icon: 'self_improvement', chip: 'tw:bg-tertiary/15 tw:text-tertiary' },
        [BotLevelModeEnum.NORMAL]: { label: 'BM_DASHBOARD.SPEED.NORMAL', icon: 'directions_walk', chip: 'tw:bg-secondary/15 tw:text-secondary' },
        [BotLevelModeEnum.FAST]: { label: 'BM_DASHBOARD.SPEED.FAST', icon: 'directions_run', chip: 'tw:bg-primary/15 tw:text-primary' },
        // NEWCODE
        [BotLevelModeEnum.TEACHER]: { label: 'BM_DASHBOARD.SPEED.TEACHER', icon: 'school', chip: 'tw:bg-info/15 tw:text-info' },
        // NEWCODE
    };
```

---

## 4. `src/app/module/business/dashboard/state.ts`

### Before (`L730-L739`)
```ts
    private normalizeBotLevelMode(raw: unknown): BotLevelModeEnum {
        if (raw === BotLevelModeEnum.EASY || raw === BotLevelModeEnum.NORMAL || raw === BotLevelModeEnum.FAST) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (mapped === BotLevelModeEnum.EASY || mapped === BotLevelModeEnum.NORMAL || mapped === BotLevelModeEnum.FAST) {
            return mapped;
        }
        return BotLevelModeEnum.NORMAL;
    }
```

### After
```ts
    private normalizeBotLevelMode(raw: unknown): BotLevelModeEnum {
        /* OLDCODE
        if (raw === BotLevelModeEnum.EASY || raw === BotLevelModeEnum.NORMAL || raw === BotLevelModeEnum.FAST) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (mapped === BotLevelModeEnum.EASY || mapped === BotLevelModeEnum.NORMAL || mapped === BotLevelModeEnum.FAST) {
            return mapped;
        }
        OLDCODE */
        // NEWCODE
        if (
            raw === BotLevelModeEnum.EASY ||
            raw === BotLevelModeEnum.NORMAL ||
            raw === BotLevelModeEnum.FAST ||
            raw === BotLevelModeEnum.TEACHER
        ) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (
            mapped === BotLevelModeEnum.EASY ||
            mapped === BotLevelModeEnum.NORMAL ||
            mapped === BotLevelModeEnum.FAST ||
            mapped === BotLevelModeEnum.TEACHER
        ) {
            return mapped;
        }
        // NEWCODE
        return BotLevelModeEnum.NORMAL;
    }
```

---

## 5. `src/app/module/business/dashboard/i18n/{en,ar,es,fr,gu,hi}.json`

### Before (`SPEED`)
```json
    "SPEED": {
      "EASY": "Easy",
      "NORMAL": "Normal",
      "FAST": "Fast"
    }
```

### After
Add `"TEACHER"` key in all 6 locale files:
- `en.json`: `"TEACHER": "Teacher"`
- `ar.json`: `"TEACHER": "معلم"`
- `es.json`: `"TEACHER": "Profesor"`
- `fr.json`: `"TEACHER": "Professeur"`
- `gu.json`: `"TEACHER": "શિક્ષક"`
- `hi.json`: `"TEACHER": "शिक्षक"`

---

## 6. `src/app/module/business/game/state/state.ts`

### Before (`L799-L804`)
```ts
    public readonly all_seat_rack_hands = computed(() => {
        const result = { bottom: [] as any[], right: [] as any[], top: [] as any[], left: [] as any[] };
        if (!environment.DEBUG) {
            return result;
        }
```

### After
```ts
    public readonly all_seat_rack_hands = computed(() => {
        const result = { bottom: [] as any[], right: [] as any[], top: [] as any[], left: [] as any[] };
        /* OLDCODE
        if (!environment.DEBUG) {
            return result;
        }
        OLDCODE */
        // NEWCODE
        if (!environment.DEBUG && this.game_botlvl_id() !== BotLevelModeEnum.TEACHER) {
            return result;
        }
        // NEWCODE
```

---

## 7. `src/app/module/business/game/phaser/component.ts`

### Before (`L1409-L1419`)
```ts
    // Send bot hand tiles to Phaser when in debug mode
    effect(() => {
      const isReady = this.sceneReady();
      if (!environment.DEBUG) return;
      const hands = this.gameState.all_seat_rack_hands();
      if (this.phaser && isReady) {
        this.phaser.events.emit("debug:opponent-hands", hands);
      }
    });
```

### After
```ts
    // Send bot hand tiles to Phaser when in debug or teacher mode
    effect(() => {
      const isReady = this.sceneReady();
      /* OLDCODE
      if (!environment.DEBUG) return;
      OLDCODE */
      // NEWCODE
      if (!environment.DEBUG && this.gameState.game_botlvl_id() !== BotLevelModeEnum.TEACHER) return;
      // NEWCODE
      const hands = this.gameState.all_seat_rack_hands();
      if (this.phaser && isReady) {
        this.phaser.events.emit("debug:opponent-hands", hands);
      }
    });
```

---

## 8. `src/app/module/business/game/phaser/scenes/scene.ts`

### Before (`L9478-L9490`)
```ts
  private setBotLevelAnimationSpeed(botLevel: BotLevelModeEnum): void {
    switch (botLevel) {
      case BotLevelModeEnum.EASY:
        this.animationDuration = 1000;
        break;
      case BotLevelModeEnum.NORMAL:
        this.animationDuration = 650;
        break;
      case BotLevelModeEnum.FAST:
      default:
        this.animationDuration = 400;
        break;
    }
  }
```

### After
```ts
  private setBotLevelAnimationSpeed(botLevel: BotLevelModeEnum): void {
    switch (botLevel) {
      case BotLevelModeEnum.EASY:
      // NEWCODE
      case BotLevelModeEnum.TEACHER:
      // NEWCODE
        this.animationDuration = 1000;
        break;
      case BotLevelModeEnum.NORMAL:
        this.animationDuration = 650;
        break;
      case BotLevelModeEnum.FAST:
      default:
        this.animationDuration = 400;
        break;
    }
  }
```

---

## Verification Plan
1. Run `npx tsc -p tsconfig.app.json --noEmit` to verify `TS2741` in `dashboard/service.ts` is resolved and zero TypeScript errors remain.
2. Run relevant unit tests (`npx vitest run` on affected specs if present).
3. Inspect `git diff` to verify all replaced code is preserved under `OLDCODE` / `NEWCODE` comments.
