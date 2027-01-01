// file: src/app/module/business/new-game/state.ts
import { effect, inject, resource, Service, signal } from "@angular/core";
import { disabled, form, required, validate } from "@angular/forms/signals";
/* OLDCODE
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameCreateInputDto, GameCreateOutputDto, GameModeEnum, GameRule, GameRuleFindInputDto, GameRuleFindOutputSelectionSchema, GameRuleTypeEnumAddon } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* OLDCODE
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameCreateInputDto, GameCreateOutputDto, GameModeEnum, GameRule, GameRuleFindInputDto, GameRuleFindOutputSelectionSchema, GameRuleTypeEnumAddon, UserGamePreferencesEntity } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { BotLevelModeEnum, BotLevelModeEnumAddon, Game, GameAllowJoinEnum, GameAllowJoinEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameModeEnum, GameModeEnumAddon, GameRule, GameRuleFindInputDto, GameRuleFindOutputSelectionSchema, GameRuleTypeEnumAddon, UserGamePreferencesEntity } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
import { RecordSortDirectionEnum, RecordSortNullPositionEnum } from "@bfw/api-sdk/graphql/libs/crud.enum";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { BMUserGamePreferencesService } from "@module/business/user-game-preferences/service";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { CrudFieldUiTypeEnum } from "@base/crud/enum";
import { CrudChildStateType } from "src/app/base/crud/child/type/state";
import { CrudMutationStateType } from "src/app/base/crud/type";
import { BM_NEW_GAME_STATE_STORE_KEY } from "./const";
import { BMNewGameCreateInputType, BMNewGameMutationFormErrorType, BMNewGameMutationFormModelType, BMNewGameMutationUiInputObjType } from "./type";

@Service({ autoProvided: false })
export class BMNewGameState extends SignalStateService implements FoundationModuleStateType, CrudChildStateType, CrudMutationStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);
    public readonly userGamePreferences = inject(BMUserGamePreferencesService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = BM_NEW_GAME_STATE_STORE_KEY;

    // ████ CRUD OBJECTS ████████████████████████████████████████████████

    public readonly MUTATION_FIELD_OBJ: BMNewGameMutationUiInputObjType = {
        grule_id: {
            type: CrudFieldUiTypeEnum.SELECT,
            label: 'BM_NEW_GAME.FIELD_LABEL.GRULE_ID',
            placeholder: 'BM_NEW_GAME.FIELD_PLACEHOLDER.GRULE_ID',
            hint: 'BM_NEW_GAME.FIELD_HINT.GRULE_ID',
            mat_icon_prepend: 'style',
            value: null,
            option_loader: ({ abortSignal }) => this.loadGameRuleOption(abortSignal),
            validation: {
                required: {
                    message: 'BM_NEW_GAME.VALIDATION.GRULE_ID',
                    value: true,
                }
            }
        },
        botlvl_id: {
            type: CrudFieldUiTypeEnum.BUTTON_SELECT,
            label: 'BM_NEW_GAME.FIELD_LABEL.BOTLVL_ID',
            hint: 'BM_NEW_GAME.FIELD_HINT.BOTLVL_ID',
            mat_icon_prepend: 'speed',
            // OLDCODE
            // value: BotLevelModeEnum.NORMAL,
            // NEWCODE
            value: BotLevelModeEnum.INTERMEDIATE,
            /* OLDCODE
            option: {
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
                // NEWCODE
                [BotLevelModeEnum.TEACHER]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.TEACHER', icon: 'school' },
                // NEWCODE
            },
            OLDCODE */
            /* OLDCODE
            option: {
                [BotLevelModeEnum.TEACHER]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.TEACHER', icon: 'school' },
                [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
            },
            OLDCODE */
            /* NEWCODE */
            option: {
                // OLDCODE
                // [BotLevelModeEnum.EASY]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                // [BotLevelModeEnum.NORMAL]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                // [BotLevelModeEnum.FAST]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
                // NEWCODE
                [BotLevelModeEnum.BEGINNER]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.EASY', icon: 'self_improvement' },
                [BotLevelModeEnum.INTERMEDIATE]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.NORMAL', icon: 'directions_walk' },
                [BotLevelModeEnum.ADVANCED]: { label: 'BM_NEW_GAME.OPTION.BOTLVL_ID.FAST', icon: 'directions_run' },
            },
            /* NEWCODE */
            validation: {
                required: {
                    message: 'BM_NEW_GAME.VALIDATION.BOTLVL_ID',
                    value: true,
                }
            }
        },
        mode: {
            type: CrudFieldUiTypeEnum.BUTTON_SELECT,
            label: 'BM_NEW_GAME.FIELD_LABEL.MODE',
            hint: 'BM_NEW_GAME.FIELD_HINT.MODE',
            mat_icon_prepend: 'grid_view',
            value: GameModeEnum.FOUR_PLAYERS,
            option: {
                [GameModeEnum.FOUR_PLAYERS]: { label: 'BM_NEW_GAME.OPTION.MODE.FOUR_PLAYERS', icon: 'groups' },
                [GameModeEnum.SIAMESE]: { label: 'BM_NEW_GAME.OPTION.MODE.SIAMESE', icon: 'group', disabled: true, badge: 'BM_NEW_GAME.BADGE.COMING_SOON' },
            },
            validation: {
                required: {
                    message: 'BM_NEW_GAME.VALIDATION.MODE',
                    value: true,
                }
            }
        },
        allow_join: {
            type: CrudFieldUiTypeEnum.RADIO,
            label: 'BM_NEW_GAME.FIELD_LABEL.ALLOW_JOIN',
            mat_icon_prepend: 'diversity_3',
            value: GameAllowJoinEnum.ONLY_BOT,
            option: {
                [GameAllowJoinEnum.ONLY_BOT]: { label: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.ONLY_BOT', hint: 'BM_NEW_GAME.OPTION_HINT.ALLOW_JOIN.ONLY_BOT' },
                /* OLDCODE
                [GameAllowJoinEnum.ONLY_FRIEND]: { label: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.ONLY_FRIEND', hint: 'BM_NEW_GAME.OPTION_HINT.ALLOW_JOIN.ONLY_FRIEND' },
                OLDCODE */
                /* NEWCODE: Friends only is disabled for now, shows a Coming soon badge (same as Siamese) */
                [GameAllowJoinEnum.ONLY_FRIEND]: { label: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.ONLY_FRIEND', hint: 'BM_NEW_GAME.OPTION_HINT.ALLOW_JOIN.ONLY_FRIEND', disabled: true, badge: 'BM_NEW_GAME.BADGE.COMING_SOON' },
                /* NEWCODE */
                [GameAllowJoinEnum.PUBLIC]: { label: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.PUBLIC', hint: 'BM_NEW_GAME.OPTION_HINT.ALLOW_JOIN.PUBLIC' },
                /* NEWCODE: Teacher mode block */
                [GameAllowJoinEnum.TEACHER]: { label: 'BM_NEW_GAME.OPTION.ALLOW_JOIN.TEACHER', hint: 'BM_NEW_GAME.OPTION_HINT.ALLOW_JOIN.TEACHER' },
                /* NEWCODE */
            },
            validation: {
                required: {
                    message: 'BM_NEW_GAME.VALIDATION.ALLOW_JOIN',
                    value: true,
                }
            }
        },
        hint: {
            type: CrudFieldUiTypeEnum.FLAG,
            label: 'BM_NEW_GAME.FIELD_LABEL.HINT',
            hint: 'BM_NEW_GAME.FIELD_HINT.HINT',
            mat_icon_prepend: 'lightbulb',
            // flag: datetime = on, null = off; starts on
            value: new Date().toISOString(),
        },
        tilest_id: {
            type: CrudFieldUiTypeEnum.HIDDEN,
            label: 'BM_NEW_GAME.FIELD_LABEL.TILEST_ID',
            value: 1,
        },
    };

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████

    public readonly _mutationFieldObj = signal<BMNewGameMutationUiInputObjType>(this.MUTATION_FIELD_OBJ);
    public readonly mutationFieldObj = this._mutationFieldObj.asReadonly();

    public readonly _mutationFormError = signal<BMNewGameMutationFormErrorType>(this.emptyMutationFormError());
    public readonly mutationFormError = this._mutationFormError.asReadonly();

    public readonly _mutationFormModel = signal<BMNewGameMutationFormModelType>(this.defaultMutationFormModel());
    public readonly mutationFormModel = this._mutationFormModel.asReadonly();

    public readonly _mutationFormProcessing = signal(false);
    public readonly mutationFormProcessing = this._mutationFormProcessing.asReadonly();

    public readonly mutationForm = form(this._mutationFormModel, (sp) => {
        const fo = this.mutationFieldObj();

        disabled(sp, { when: () => this.mutationFormProcessing() });

        // ─── FIELD: grule_id ──────────────────────────────────────────────────
        required(sp.grule_id, { message: fo.grule_id.validation?.required?.message });
        validate(sp.grule_id, () => {
            const mfError = this.mutationFormError().grule_id;
            return mfError ? { kind: 'mf_error', message: mfError } : null;
        });

        // ─── FIELD: botlvl_id ─────────────────────────────────────────────────
        required(sp.botlvl_id, { message: fo.botlvl_id.validation?.required?.message });

        // ─── FIELD: mode ──────────────────────────────────────────────────────
        required(sp.mode, { message: fo.mode.validation?.required?.message });

        // ─── FIELD: allow_join ────────────────────────────────────────────────
        required(sp.allow_join, { message: fo.allow_join.validation?.required?.message });
    });

    // ████ MASTER DATA ███████████████████████████████████████████████████

    // runs the field object's option_loader; first row (default rule) is preselected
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

    /* NEWCODE: load user game preferences and apply saved New Game defaults */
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
        /* OLDCODE
        if (pref.botlvl_id != null && fo.botlvl_id.option && pref.botlvl_id in fo.botlvl_id.option) {
            patch.botlvl_id = pref.botlvl_id as unknown as BotLevelModeEnum;
        }
        if (pref.mode != null && fo.mode.option && pref.mode in fo.mode.option) {
            patch.mode = pref.mode as unknown as GameModeEnum;
        }
        if (pref.allow_join != null && fo.allow_join.option && pref.allow_join in fo.allow_join.option) {
            patch.allow_join = pref.allow_join as unknown as GameAllowJoinEnum;
        }
        OLDCODE */
        /* NEWCODE: UserGamePreferences stores numeric *EnumAddon IDs (1, 2, 3...) while New Game uses string enum keys */
        if (pref.botlvl_id != null) {
            const botlvlKey = BotLevelModeEnumAddon[pref.botlvl_id] as BotLevelModeEnum | undefined;
            if (botlvlKey && fo.botlvl_id.option && botlvlKey in fo.botlvl_id.option) {
                patch.botlvl_id = botlvlKey;
            }
        }
        if (pref.mode != null) {
            const modeKey = GameModeEnumAddon[pref.mode] as GameModeEnum | undefined;
            if (modeKey && fo.mode.option && modeKey in fo.mode.option) {
                patch.mode = modeKey;
            }
        }
        if (pref.allow_join != null) {
            const allowJoinKey = GameAllowJoinEnumAddon[pref.allow_join] as GameAllowJoinEnum | undefined;
            if (allowJoinKey && fo.allow_join.option && allowJoinKey in fo.allow_join.option) {
                patch.allow_join = allowJoinKey;
            }
        }
        /* NEWCODE */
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
    /* NEWCODE */

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████

    private readonly _error = signal<string | null>(null);
    public readonly error = this._error.asReadonly();

    constructor() {
        super();
        this.initializeSignalState();
        /* NEWCODE: trigger userPreferencesResource so New Game pre-fills from saved preferences */
        effect(() => {
            this.userPreferencesResource.value();
        });
        /* NEWCODE */
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████

    public setError(error: string | null): void {
        this._error.set(error);
    }

    // ████ SIGNAL FORM METHODS █████████████████████████████████████████

    public setMutationFieldObj(mutationFieldObj: BMNewGameMutationUiInputObjType): void {
        this._mutationFieldObj.set(mutationFieldObj);
    }
    public setMutationFormError(error: BMNewGameMutationFormErrorType): void {
        this._mutationFormError.set(error);
    }
    public updateMutationFormError(error: Partial<BMNewGameMutationFormErrorType>): void {
        this._mutationFormError.update(current => ({ ...current, ...error }));
    }
    public clearMutationFormError(): void {
        this._mutationFormError.set(this.emptyMutationFormError());
    }
    public setMutationFormModel(input: BMNewGameMutationFormModelType): void {
        this._mutationFormModel.set(input);
    }
    public updateMutationFormModel(input: Partial<BMNewGameMutationFormModelType>): void {
        this._mutationFormModel.update(current => ({ ...current, ...input }));
    }
    public clearMutationFormModel(): void {
        this._mutationFormModel.set(this.defaultMutationFormModel());
    }
    public setMutationFormProcessing(processing: boolean): void {
        this._mutationFormProcessing.set(processing);
    }
    public setMutationFormValues(input?: BMNewGameMutationFormModelType): void {
        // not in use but required to satisfy the interface
    }
    public resetMutationForm(): void {
        this.clearMutationFormError();
        this.clearMutationFormModel();
        this.mutationForm().reset();
    }

    private emptyMutationFormError(): BMNewGameMutationFormErrorType {
        return { grule_id: null, botlvl_id: null, mode: null, allow_join: null, hint: null, tilest_id: null };
    }
    // defaults come from the field object
    private defaultMutationFormModel(): BMNewGameMutationFormModelType {
        const fo = this.MUTATION_FIELD_OBJ;
        return {
            grule_id: fo.grule_id.value,
            botlvl_id: fo.botlvl_id.value,
            mode: fo.mode.value,
            allow_join: fo.allow_join.value,
            hint: fo.hint.value,
            tilest_id: fo.tilest_id.value,
        };
    }

    // ████ API CALLS ███████████████████████████████████████████████████

    // official rules, not deleted, active null; default rule first, then newest year
    public async loadGameRuleOption(abortSignal?: AbortSignal): Promise<Map<number, string>> {
        this.api.sdk.graphql.initialize(GameRule);

        const selection: GameRuleFindOutputSelectionSchema = {
            rows: {
                id: true,
                title: true,
                // NEWCODE
                year: true,
            }
        };
        const filter: GameRuleFindInputDto = {
            take: 100,
            withDeleted: false,
            order: {
                default: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                year: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
            },
            where: [
                {
                    deleted: { nulls: true },
                    active: { nulls: true },
                    type: { equal: String(GameRuleTypeEnumAddon.OFFICIAL) },
                }
            ]
        };

        const http = await this.api.sdk.graphql.gameRule.find({
            selection: selection,
            filter: filter,
            signal: abortSignal,
        });

        const option = new Map<number, string>();
        for (const row of http.data.rows ?? []) {
            if (row.id !== undefined) {
                // OLDCODE
                // option.set(row.id, row.title ?? String(row.id));
                // NEWCODE
                const label = [row.title, row.year].filter((v) => v !== null && v !== undefined && v !== '').join(' ');
                option.set(row.id, label || String(row.id));
            }
        }
        return option;
    }

    public async createGame(input: BMNewGameCreateInputType): Promise<GameCreateOutputDto | false> {
        const currentUserId = this.ctxp.state.user_id;
        if (!currentUserId || currentUserId <= 0) {
            this.log.error('[BMNewGameState] no signed-in user id, game not created');
            return false;
        }

        // the user's tile style; the field default if it can't be read
        const preference = await this.userGamePreferences.find(currentUserId).catch((error: unknown) => {
            this.log.error('[BMNewGameState] game preferences load failed', error);
            return null;
        });

        this.api.sdk.graphql.initialize(Game);

        // sdk type has no null hint
        /* OLDCODE
        const gameCreateInput = {
            ...input,
            tilest_id: preference?.tilest_id ?? input.tilest_id,
            owner_u_id: currentUserId,
            dealer_u_id: currentUserId,
            current_turn_u_id: currentUserId,
        } as GameCreateInputDto;
        OLDCODE */
        /* NEWCODE */
        const gameCreateInput = {
            ...input,
            tilest_id: input.tilest_id ?? preference?.tilest_id,
            owner_u_id: currentUserId,
            dealer_u_id: currentUserId,
            current_turn_u_id: currentUserId,
        } as GameCreateInputDto;
        /* NEWCODE */

        try {
            const http = await this.api.sdk.graphql.game.create({
                selection: {
                    id: true,
                    keyid: true,
                },
                input: [gameCreateInput],
            });
            return http.data[0] ?? false;
        } catch (error: unknown) {
            this.log.error('[BMNewGameState] game create failed', error);
            return false;
        }
    }
}
