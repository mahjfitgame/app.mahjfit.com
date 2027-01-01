# Phase 32 — Before / After Plan: Sync UserGamePreferences (`action_audio_off`, `background_audio_off`, `grule_id`, `botlvl_id`, `mode`, `allow_join`, `hint`)

## Goal
Update all modules to match the updated `@bfw/api-sdk` `UserGamePreferencesEntity`:
1. Replace removed `sound_off` with `action_audio_off` and `background_audio_off` across `user-game-preferences`, `profile/game-preference`, `game/state`, and `game/phaser`.
2. Add the 5 new game-start default fields (`grule_id`, `botlvl_id`, `mode`, `allow_join`, `hint`; `tilest_id` already exists) to `user-game-preferences` (`checkAndCreate` defaults) and `profile/game-preference`.
3. Pre-fill the `new-game` form from the user's `UserGamePreferences` (`grule_id`, `botlvl_id`, `tilest_id`, `mode`, `allow_join`, `hint`), falling back safely to existing defaults when any preference is null/unset.

---

## File 1: `src/app/module/business/user-game-preferences/service.ts`

### Before
```ts
        const resp = await this.api.sdk.graphql.userGamePreferences.find({
            filter: {
                take: 1,
                withDeleted: false,
                where: [{ u_id: { equal: String(userId) }, deleted: { nulls: true } }],
            },
            selection: { rows: { id: true, keyid: true, tilest_id: true, auto_pick: true, sound_off: true } },
        });
        return (resp.data.rows?.[0] as UserGamePreferencesEntity | undefined) ?? null;
    }

    /** sign in only: creates the default row when the user has none */
    public async checkAndCreate(userId: number): Promise<boolean> {
        if (await this.find(userId)) return true;

        // sdk type has no null hint
        const input = {
            u_id: userId,
            tilest_id: 1,
            auto_pick: null,
            sound_off: null,
        } as unknown as UserGamePreferencesCreateInputDto;
```

### After
```ts
        const resp = await this.api.sdk.graphql.userGamePreferences.find({
            filter: {
                take: 1,
                withDeleted: false,
                where: [{ u_id: { equal: String(userId) }, deleted: { nulls: true } }],
            },
            selection: {
                rows: {
                    id: true,
                    keyid: true,
                    tilest_id: true,
                    auto_pick: true,
                    action_audio_off: true,
                    background_audio_off: true,
                    grule_id: true,
                    botlvl_id: true,
                    mode: true,
                    allow_join: true,
                    hint: true,
                },
            },
        });
        return (resp.data.rows?.[0] as UserGamePreferencesEntity | undefined) ?? null;
    }

    /** sign in only: creates the default row when the user has none */
    public async checkAndCreate(userId: number): Promise<boolean> {
        if (await this.find(userId)) return true;

        // sdk type has no null hint
        const input = {
            u_id: userId,
            tilest_id: 1,
            auto_pick: null,
            action_audio_off: null,
            background_audio_off: null,
            grule_id: 5,
            botlvl_id: 2,
            mode: 1,
            allow_join: 4,
            hint: new Date().toISOString(),
        } as unknown as UserGamePreferencesCreateInputDto;
```

---

## File 2: `src/app/module/business/new-game/state.ts`

### 2A. Load user preferences on New Game open and apply defaults to form

#### Before
```ts
    public readonly gruleIdOptionResource = resource({
        loader: async ({ abortSignal }): Promise<Map<number, string>> => {
            const option = await (this.mutationFieldObj().grule_id.option_loader!({ abortSignal }) as Promise<Map<number, string>>)
                .catch((error: unknown) => {
                    this.log.error('[BMNewGameState] game rule load failed', error);
                    throw error;
                });

            if (this.mutationFormModel().grule_id === null) {
                const first = option.keys().next().value;
                if (first !== undefined) {
                    this.updateMutationFormModel({ grule_id: first });
                }
            }
            return option;
        },
    });
```

#### After
```ts
    private hasAppliedUserPreferences = false;

    public readonly userPreferencesResource = resource({
        params: () => this.ctxp.state.user_id ?? undefined,
        loader: async ({ params }) => {
            const pref = await this.userGamePreferences.find(params).catch((error: unknown) => {
                this.log.error('[BMNewGameState] game preferences load failed', error);
                return null;
            });
            if (pref && !this.hasAppliedUserPreferences) {
                this.hasAppliedUserPreferences = true;
                this.applyUserPreferencesToForm(pref);
            }
            return pref;
        },
    });

    private applyUserPreferencesToForm(pref: UserGamePreferencesEntity): void {
        const fo = this.mutationFieldObj();
        const patch: Partial<BMNewGameMutationFormModelType> = {};

        if (pref.grule_id != null) {
            patch.grule_id = pref.grule_id;
        }
        if (pref.botlvl_id != null && fo.botlvl_id.option && pref.botlvl_id in fo.botlvl_id.option) {
            patch.botlvl_id = pref.botlvl_id as BotLevelModeEnum;
        }
        if (pref.mode != null && fo.mode.option && pref.mode in fo.mode.option) {
            patch.mode = pref.mode as GameModeEnum;
        }
        if (pref.allow_join != null && fo.allow_join.option && pref.allow_join in fo.allow_join.option) {
            patch.allow_join = pref.allow_join as GameAllowJoinEnum;
        }
        if (pref.hint !== undefined) {
            patch.hint = pref.hint;
        }
        if (pref.tilest_id != null) {
            patch.tilest_id = pref.tilest_id;
        }

        if (Object.keys(patch).length > 0) {
            this.updateMutationFormModel(patch);
        }
    }
```

### 2B. `createGame()` tile style fallback

#### Before
```ts
        const gameCreateInput = {
            ...input,
            tilest_id: preference?.tilest_id ?? input.tilest_id,
            owner_u_id: currentUserId,
            dealer_u_id: currentUserId,
            current_turn_u_id: currentUserId,
        } as GameCreateInputDto;
```

#### After
```ts
        const gameCreateInput = {
            ...input,
            tilest_id: input.tilest_id ?? preference?.tilest_id,
            owner_u_id: currentUserId,
            dealer_u_id: currentUserId,
            current_turn_u_id: currentUserId,
        } as GameCreateInputDto;
```

---

## File 3: `src/app/module/business/profile/game-preference/type.ts`

### Before
```ts
/** the columns the form edits; each must exist on UserGamePreferencesUpdateInputSetsDto */
export type BMProfileGamePreferenceFormKeyType = 'tilest_id' | 'auto_pick' | 'sound_off';
```

### After
```ts
/** the columns the form edits; each must exist on UserGamePreferencesUpdateInputSetsDto */
export type BMProfileGamePreferenceFormKeyType =
    | 'tilest_id'
    | 'auto_pick'
    | 'action_audio_off'
    | 'background_audio_off'
    | 'grule_id'
    | 'botlvl_id'
    | 'mode'
    | 'allow_join'
    | 'hint';
```

---

## File 4: `src/app/module/business/profile/game-preference/state.ts`

### 4A. `recordFind()` selection

#### Before
```ts
            selection: {
                rows: {
                    id: true,
                    keyid: true,
                    tilest_id: true,
                    auto_pick: true,
                    sound_off: true,
                    fr_tile_style: { title: true },
                    ...
```

#### After
```ts
            selection: {
                rows: {
                    id: true,
                    keyid: true,
                    tilest_id: true,
                    auto_pick: true,
                    action_audio_off: true,
                    background_audio_off: true,
                    grule_id: true,
                    botlvl_id: true,
                    mode: true,
                    allow_join: true,
                    hint: true,
                    fr_tile_style: { title: true },
                    ...
```

### 4B. `FIELD_OBJ` fields

#### Before
```ts
        auto_pick: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.AUTO_PICK',
            type: UiInputTypeEnum.FLAG,
            colspan: 6,
            flag: { label_only: true },
        },
        sound_off: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.SOUND_OFF',
            type: UiInputTypeEnum.FLAG,
            colspan: 6,
            flag: { label_only: true },
        },
```

#### After
```ts
        auto_pick: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.AUTO_PICK',
            type: UiInputTypeEnum.FLAG,
            colspan: 4,
            flag: { label_only: true },
        },
        action_audio_off: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.ACTION_AUDIO_OFF',
            type: UiInputTypeEnum.FLAG,
            colspan: 4,
            flag: { label_only: true },
        },
        background_audio_off: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.BACKGROUND_AUDIO_OFF',
            type: UiInputTypeEnum.FLAG,
            colspan: 4,
            flag: { label_only: true },
        },
        grule_id: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.GRULE_ID',
            placeholder: 'BM_PROFILE.GAME_PREFERENCE.FIELD.GRULE_ID_PH',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option_loader: ({ abortSignal }) => this.loadGameRuleOption(abortSignal),
        },
        botlvl_id: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.BOTLVL_ID',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option: {
                [BotLevelModeEnum.BEGINNER]: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY',
                [BotLevelModeEnum.INTERMEDIATE]: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL',
                [BotLevelModeEnum.ADVANCED]: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST',
            },
        },
        mode: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.MODE',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option: {
                [GameModeEnum.FOUR_PLAYERS]: 'BM_NEW_GAME.OPTION.MODE.FOUR_PLAYERS',
            },
        },
        allow_join: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.ALLOW_JOIN',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option: {
                [GameAllowJoinEnum.ONLY_BOT]: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.ONLY_BOT',
                [GameAllowJoinEnum.PUBLIC]: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.PUBLIC',
                [GameAllowJoinEnum.TEACHER]: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.TEACHER',
            },
        },
        hint: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.HINT',
            type: UiInputTypeEnum.FLAG,
            colspan: 6,
            flag: { label_only: true },
        },
```

*(With `loadGameRuleOption(abortSignal)` querying `GameRule` where `active: { nulls: true }, deleted: { nulls: true }`, matching `new-game/state.ts`.)*

---

## File 5: `src/app/module/business/profile/game-preference/template.html` & `src/app/module/business/profile/i18n/en.json`

### `template.html` (view mode)

#### Before
```html
        <div>
          <dt class="{{ service.ui.dt }}">{{ 'BM_PROFILE.GAME_PREFERENCE.FIELD.SOUND_OFF' | transloco }}</dt>
          <dd class="{{ service.ui.dd }}">
            <ng-container *ngTemplateOutlet="flagChip; context: { $implicit: !!record?.sound_off }" />
          </dd>
        </div>
```

#### After
Replace `SOUND_OFF` with `ACTION_AUDIO_OFF` (`!!record?.action_audio_off`) and `BACKGROUND_AUDIO_OFF` (`!!record?.background_audio_off`), and add a **New Game Defaults** summary card showing `grule_id`, `botlvl_id`, `mode`, `allow_join`, and `hint`.

---

## File 6: `src/app/module/business/game/state/state.ts`

### 6A. `user_preferences` GraphQL selection

#### Before
```ts
                user_preferences: {
                    id: true,
                    u_id: true,
                    tilest_id: true,
                    auto_pick: true,
                    file_rule_card_a_url: true,
                    file_rule_card_b_url: true,
                    file_rule_card_c_url: true,
                    sound_off: true,
                },
```

#### After
```ts
                user_preferences: {
                    id: true,
                    u_id: true,
                    tilest_id: true,
                    auto_pick: true,
                    file_rule_card_a_url: true,
                    file_rule_card_b_url: true,
                    file_rule_card_c_url: true,
                    action_audio_off: true,
                    background_audio_off: true,
                },
```

### 6B. `game_audio_enabled`, `background_audio_enabled`, and `setGameAudio()`

#### Before
```ts
    public readonly game_audio_enabled = computed<boolean>(() => {
        const override = this._soundOffOverride();
        if (override !== null) return !override;
        return !Boolean(this.personal_user_preferences()?.sound_off);
    });
```
```ts
            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { sound_off: soundOffValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });
            ...
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        sound_off: soundOffValue,
                    },
```

#### After
```ts
    public readonly game_audio_enabled = computed<boolean>(() => {
        const override = this._soundOffOverride();
        if (override !== null) return !override;
        return !Boolean(this.personal_user_preferences()?.action_audio_off);
    });

    public readonly background_audio_enabled = computed<boolean>(() => {
        return !Boolean(this.personal_user_preferences()?.background_audio_off);
    });
```
```ts
            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { action_audio_off: soundOffValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });
            ...
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        action_audio_off: soundOffValue,
                    },
```

---

## File 7: `src/app/module/business/game/phaser/component.ts`

### Background Music initialization from `background_audio_off`

#### Before
```ts
    /* initialize local session Background Music state from global User Preferences once on load/reload */
    effect(() => {
      const prefs = this.gameState.personal_user_preferences();
      if (!this.backgroundMusicInitializedFromPrefs && prefs !== undefined) {
        this.backgroundMusicInitializedFromPrefs = true;
        this.localBackgroundMusicEnabled.set(!Boolean(prefs.sound_off));
      }
    });
```

#### After
```ts
    /* initialize local session Background Music state from global User Preferences once on load/reload */
    effect(() => {
      const prefs = this.gameState.personal_user_preferences();
      if (!this.backgroundMusicInitializedFromPrefs && prefs !== undefined) {
        this.backgroundMusicInitializedFromPrefs = true;
        this.localBackgroundMusicEnabled.set(!Boolean(prefs.background_audio_off));
      }
    });
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` and `vitest run src/app/module/business/new-game/component.spec.ts` to confirm zero TypeScript / template / unit-test errors.
2. Verify in UI:
   - Profile → Game Preferences loads, displays, and saves `action_audio_off`, `background_audio_off`, `tilest_id`, `grule_id`, `botlvl_id`, `mode`, `allow_join`, and `hint`.
   - New Game pre-fills from `UserGamePreferences` (and falls back cleanly when unset).
   - Game Board audio & background music toggles initialize from `action_audio_off` and `background_audio_off`.
