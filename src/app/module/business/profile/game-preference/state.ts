// file: src/app/module/business/profile/game-preference/state.ts
import { computed, inject, resource, Service, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { BotLevelModeEnumAddon, GameAllowJoinEnumAddon, GameModeEnumAddon, GameRule, GameRuleTypeEnumAddon, TileStyle, UserGamePreferences } from '@bfw/api-sdk/graphql/endpoints/business';
import { RecordSortDirectionEnum, RecordSortNullPositionEnum } from '@bfw/api-sdk/graphql/libs/crud.enum';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { ConfService } from '@libs/conf/service';
import { ContextProfileService } from '@libs/context-profile/service';
import { SignalStateService } from '@libs/signal-state/service';
import { UrlState } from '@libs/url/state';
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationRouteDefaultParamEnum } from '@libs/foundation/route/enum';
import { UiInputTypeEnum } from '@base/ui-input/form/enum';
import { UiInputFormValidation } from '@base/ui-input/form/validation';
import type { UiInputInfoType, UiInputObjType } from '@base/ui-input/form/type';

import { BMProfileGamePreferenceRoute } from '@module/business/profile/game-preference/route';
import { BM_PROFILE_GAME_PREFERENCE_STATE_STORE_KEY } from '@module/business/profile/game-preference/const';
import type {
    BMProfileGamePreferenceFormKeyType,
    BMProfileGamePreferenceFormModelType,
    BMProfileGamePreferenceRecordType,
    BMProfileGamePreferenceRuleCardType,
    BMProfileGamePreferenceUploadKeyType,
    BMProfileGamePreferenceUploadModelType,
} from '@module/business/profile/game-preference/type';

@Service({ autoProvided: false })
export class BMProfileGamePreferenceState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    private readonly api = inject(BfwApiService);
    private readonly ctxp = inject(ContextProfileService);
    private readonly url = inject(UrlState);
    private readonly uiifValidation = inject(UiInputFormValidation);
    private readonly conf = inject(ConfService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_PROFILE_GAME_PREFERENCE_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
        this.api.sdk.graphql.initialize(UserGamePreferences);
        this.api.sdk.graphql.initialize(TileStyle);
        this.api.sdk.graphql.initialize(GameRule);
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void { }

    public override onDeactivate(): void { }

    // ██████████████████████████████████████████████████████████████████
    // ████ _record █████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly _record = resource({
        params: () => this.ctxp.state.user_id ?? undefined,
        loader: ({ params, abortSignal }) => this.recordFind(params, abortSignal),
    });

    public readonly record = computed<BMProfileGamePreferenceRecordType | null>(() =>
        this._record.hasValue() ? this._record.value() : null,
    );
    public readonly recordLoading = computed<boolean>(() => this._record.isLoading());
    public readonly recordError = computed(() => this._record.error() ?? null);

    public recordReload(): void {
        this._record.reload();
    }

    private async recordFind(userId: number, abortSignal: AbortSignal): Promise<BMProfileGamePreferenceRecordType | null> {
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
                    fr_tile_style: { title: true },
                    file_rule_card_a: true,
                    file_rule_card_a_url: { direct: true, secure: true, thumb: true },
                    file_rule_card_b: true,
                    file_rule_card_b_url: { direct: true, secure: true, thumb: true },
                    file_rule_card_c: true,
                    file_rule_card_c_url: { direct: true, secure: true, thumb: true },
                },
            },
            signal: abortSignal,
        });
        return (resp.data.rows?.[0] as BMProfileGamePreferenceRecordType | undefined) ?? null;
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ FIELD_OBJ ███████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly FIELD_OBJ: UiInputObjType = {
        tilest_id: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.TILEST_ID',
            placeholder: 'BM_PROFILE.GAME_PREFERENCE.FIELD.TILEST_ID_PH',
            type: UiInputTypeEnum.SELECT,
            colspan: 12,
            option_loader: ({ abortSignal }) => this.loadTileStyleOption(abortSignal),
            validation: {
                required: { value: true, message: 'GL.VALIDATION.REQUIRED' },
            },
        },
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
                [BotLevelModeEnumAddon.BEGINNER]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.BOTLVL_ID.BEGINNER',
                [BotLevelModeEnumAddon.INTERMEDIATE]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.BOTLVL_ID.INTERMEDIATE',
                [BotLevelModeEnumAddon.ADVANCED]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.BOTLVL_ID.ADVANCED',
            },
        },
        mode: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.MODE',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option: {
                [GameModeEnumAddon.FOUR_PLAYERS]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.MODE.FOUR_PLAYERS',
            },
        },
        allow_join: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.ALLOW_JOIN',
            type: UiInputTypeEnum.SELECT,
            colspan: 6,
            option: {
                [GameAllowJoinEnumAddon.ONLY_BOT]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.ALLOW_JOIN.ONLY_BOT',
                [GameAllowJoinEnumAddon.PUBLIC]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.ALLOW_JOIN.PUBLIC',
                [GameAllowJoinEnumAddon.TEACHER]: 'BM_PROFILE.GAME_PREFERENCE.OPTION.ALLOW_JOIN.TEACHER',
            },
        },
        hint: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.HINT',
            type: UiInputTypeEnum.FLAG,
            colspan: 6,
            flag: { label_only: true },
        },
    };

    public readonly RULE_CARD_FIELD_OBJ: UiInputObjType = {
        file_rule_card_a: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.RULE_CARD_A',
            type: UiInputTypeEnum.FILE,
            colspan: 4,
            fr_field: 'file_rule_card_a_url',
            validation: {
                file_extension: { value: this.conf.fileFormatImage, message: 'GL.VALIDATION.FILE_EXTENSION' },
                file_size: { value: 5 * 1024 * 1024, message: 'GL.VALIDATION.FILE_SIZE' },
                max_files: { value: 1, message: 'GL.VALIDATION.MAX_FILES' },
            },
            file: {
                is_image: true,
                advance: { image_editor: true, compressor: true },
            },
            slideshow: {},
        },
        file_rule_card_b: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.RULE_CARD_B',
            type: UiInputTypeEnum.FILE,
            colspan: 4,
            fr_field: 'file_rule_card_b_url',
            validation: {
                file_extension: { value: this.conf.fileFormatImage, message: 'GL.VALIDATION.FILE_EXTENSION' },
                file_size: { value: 5 * 1024 * 1024, message: 'GL.VALIDATION.FILE_SIZE' },
                max_files: { value: 1, message: 'GL.VALIDATION.MAX_FILES' },
            },
            file: {
                is_image: true,
                advance: { image_editor: true, compressor: true },
            },
            slideshow: {},
        },
        file_rule_card_c: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.RULE_CARD_C',
            type: UiInputTypeEnum.FILE,
            colspan: 4,
            fr_field: 'file_rule_card_c_url',
            validation: {
                file_extension: { value: this.conf.fileFormatImage, message: 'GL.VALIDATION.FILE_EXTENSION' },
                file_size: { value: 5 * 1024 * 1024, message: 'GL.VALIDATION.FILE_SIZE' },
                max_files: { value: 1, message: 'GL.VALIDATION.MAX_FILES' },
            },
            file: {
                is_image: true,
                advance: { image_editor: true, compressor: true },
            },
            slideshow: {},
        },
    };

    /** active and not deleted, id → title */
    public async loadTileStyleOption(abortSignal?: AbortSignal): Promise<Map<number, string>> {
        const resp = await this.api.sdk.graphql.tileStyle.find({
            filter: {
                take: 100,
                withDeleted: false,
                where: [{ active: { nulls: true }, deleted: { nulls: true } }],
            },
            selection: { rows: { id: true, title: true } },
            signal: abortSignal,
        });

        const option = new Map<number, string>();
        for (const row of resp.data.rows ?? []) {
            if (row.id !== undefined) {
                option.set(row.id, row.title ?? String(row.id));
            }
        }
        return option;
    }

    /* NEWCODE: active game rules for default grule_id preference */
    public async loadGameRuleOption(abortSignal?: AbortSignal): Promise<Map<number, string>> {
        const resp = await this.api.sdk.graphql.gameRule.find({
            filter: {
                take: 100,
                withDeleted: false,
                order: {
                    default: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                    year: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                },
                where: [{
                    active: { nulls: true },
                    deleted: { nulls: true },
                    type: { equal: String(GameRuleTypeEnumAddon.OFFICIAL) },
                }],
            },
            selection: { rows: { id: true, title: true, year: true } },
            signal: abortSignal,
        });

        const option = new Map<number, string>();
        for (const row of resp.data.rows ?? []) {
            if (row.id !== undefined) {
                const label = [row.title, row.year].filter((v) => v !== null && v !== undefined && v !== '').join(' ');
                option.set(row.id, label || String(row.id));
            }
        }
        return option;
    }

    private readonly _gameRuleOptions = resource({
        loader: ({ abortSignal }) => this.loadGameRuleOption(abortSignal),
    });

    public readonly viewGameRuleTitle = computed<string>(() => {
        const id = this.record()?.grule_id;
        if (id == null) return '—';
        const map = this._gameRuleOptions.hasValue() ? this._gameRuleOptions.value() : null;
        return map?.get(id) ?? String(id);
    });

    public readonly viewBotLevelKey = computed<string | null>(() => {
        const id = this.record()?.botlvl_id;
        if (id == null) return null;
        return (this.FIELD_OBJ['botlvl_id']?.option as Record<number, string> | undefined)?.[id] ?? null;
    });

    public readonly viewModeKey = computed<string | null>(() => {
        const id = this.record()?.mode;
        if (id == null) return null;
        return (this.FIELD_OBJ['mode']?.option as Record<number, string> | undefined)?.[id] ?? null;
    });

    public readonly viewAllowJoinKey = computed<string | null>(() => {
        const id = this.record()?.allow_join;
        if (id == null) return null;
        return (this.FIELD_OBJ['allow_join']?.option as Record<number, string> | undefined)?.[id] ?? null;
    });
    /* NEWCODE */

    // ██████████████████████████████████████████████████████████████████
    // ████ url █████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly urlIsUpdate = computed<boolean>(() =>
        this.url.activatedRouteFirstSegment() === FoundationActionEnum.UPDATE,
    );

    public readonly urlIsUpload = computed<boolean>(() =>
        this.url.activatedRouteFirstSegment() === FoundationActionEnum.UPLOAD,
    );

    public readonly urlIndex = this.url.getRouteParam(FoundationRouteDefaultParamEnum.INDEX);

    // ██████████████████████████████████████████████████████████████████
    // ████ view ████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly viewCanUpdate = BMProfileGamePreferenceRoute.hasPermittedAction(FoundationActionEnum.UPDATE);
    private readonly viewCanUpload = BMProfileGamePreferenceRoute.hasPermittedAction(FoundationActionEnum.UPLOAD);
    private readonly viewCanUploadDelete = BMProfileGamePreferenceRoute.hasPermittedAction(FoundationActionEnum.UPLOAD_DELETE);

    public readonly viewUpdateActionPath = computed<string | null>(() => {
        const keyid = this.record()?.keyid;
        return this.viewCanUpdate && keyid ? BMProfileGamePreferenceRoute.absolutePathUpdate(keyid) : null;
    });

    public readonly viewUploadActionPath = computed<string | null>(() => {
        const keyid = this.record()?.keyid;
        return this.viewCanUpload && keyid ? BMProfileGamePreferenceRoute.absolutePathUpload(keyid) : null;
    });

    public readonly viewRuleCard = computed<BMProfileGamePreferenceRuleCardType[]>(() => {
        const record = this.record();
        return this.uploadKeys.map((key) => {
            // OLDCODE
            // return { key, label: this.RULE_CARD_FIELD_OBJ[key].label, url: record?.[`${key}_url`] ?? null };
            // NEWCODE: like profile's heroPhotoUrl, test the url strings, not the object (it can be set with empty strings)
            const url = record?.[`${key}_url`];
            return {
                key,
                label: this.RULE_CARD_FIELD_OBJ[key].label,
                url: url && (url.thumb || url.direct) ? url : null,
            };
        });
    });

    // ██████████████████████████████████████████████████████████████████
    // ████ _form ███████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly formKeys = Object.keys(this.FIELD_OBJ) as BMProfileGamePreferenceFormKeyType[];

    /** filled by formReset() only (service effect) */
    private readonly _formModel = signal<BMProfileGamePreferenceFormModelType>(this.formModelBuild(null));

    public readonly form = form(this._formModel, (p) => {
        this.uiifValidation.setSignalFormValidation(p, this.FIELD_OBJ);
    });

    private readonly _formIsSaving = signal<boolean>(false);
    public readonly formIsSaving = this._formIsSaving.asReadonly();

    /** Cancel, and where the form goes after a save or a missing record */
    public readonly formCloseActionPath: string = BMProfileGamePreferenceRoute.absolutePath();

    /** update or upload mode, but the url keyid is not my row (or the load ended empty) */
    public readonly formHasNoRecord = computed<boolean>(() => {
        // OLDCODE
        // if (!this.urlIsUpdate() || this.recordLoading()) return false;
        if ((!this.urlIsUpdate() && !this.urlIsUpload()) || this.recordLoading()) return false;
        const record = this.record();
        return !record || this.urlIndex() !== record.keyid;
    });

    public setFormIsSaving(value: boolean): void {
        this._formIsSaving.set(value);
    }

    public formReset(): void {
        this.form().reset(this.formModelBuild(this.record()));
    }

    private formModelBuild(record: BMProfileGamePreferenceRecordType | null): BMProfileGamePreferenceFormModelType {
        return Object.fromEntries(
            this.formKeys.map((key) => [key, record?.[key] ?? null]),
        ) as BMProfileGamePreferenceFormModelType;
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _upload █████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly uploadKeys = Object.keys(this.RULE_CARD_FIELD_OBJ) as BMProfileGamePreferenceUploadKeyType[];

    private readonly _uploadModel = signal<BMProfileGamePreferenceUploadModelType>(this.uploadModelBuild(null));

    public readonly uploadForm = form(this._uploadModel, (p) => {
        this.uiifValidation.setSignalFormValidation(p, this.RULE_CARD_FIELD_OBJ);
    });

    private readonly _uploadIsSaving = signal<boolean>(false);
    public readonly uploadIsSaving = this._uploadIsSaving.asReadonly();

    /** flips only on open, so a reload after a save never resets the picker */
    public readonly uploadIsReady = computed<boolean>(() => this.urlIsUpload() && this.record() !== null);

    public readonly uploadCanDelete = computed<boolean>(() => this.viewCanUploadDelete && !this._uploadIsSaving());

    /** at least one NEW File (a string is the saved name), all valid, and nothing running */
    public readonly uploadCanSave = computed<boolean>(() =>
        this.uploadPickedKeys().length > 0 && this.uploadForm().valid() && !this._uploadIsSaving(),
    );

    public setUploadIsSaving(value: boolean): void {
        this._uploadIsSaving.set(value);
    }

    public uploadPickedKeys(): BMProfileGamePreferenceUploadKeyType[] {
        return this.uploadKeys.filter((key) => this.uploadForm[key]().value() instanceof File);
    }

    /** ⚠ reset to the file NAME, never null: the picker hides the current image and its 🗑 without one */
    public uploadReset(): void {
        this.uploadForm().reset(this.uploadModelBuild(this.record()));
    }

    public uploadSetFile(fkey: BMProfileGamePreferenceUploadKeyType, fileName: string | null): void {
        this.uploadForm[fkey]().value.set(fileName);
    }

    private uploadModelBuild(record: BMProfileGamePreferenceRecordType | null): BMProfileGamePreferenceUploadModelType {
        return {
            file_rule_card_a: record?.file_rule_card_a ?? null,
            file_rule_card_b: record?.file_rule_card_b ?? null,
            file_rule_card_c: record?.file_rule_card_c ?? null,
        };
    }
}
