// file: src/app/module/business/profile/game-preference/state.ts
import { computed, inject, resource, Service, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { TileStyle, UserGamePreferences } from '@bfw/api-sdk/graphql/endpoints/business';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { ContextProfileService } from '@libs/context-profile/service';
import { SignalStateService } from '@libs/signal-state/service';
import { UrlState } from '@libs/url/state';
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationRouteDefaultParamEnum } from '@libs/foundation/route/enum';
import { UiInputTypeEnum } from '@base/ui-input/form/enum';
import { UiInputFormValidation } from '@base/ui-input/form/validation';
import type { UiInputObjType } from '@base/ui-input/form/type';

import { BMProfileGamePreferenceRoute } from '@module/business/profile/game-preference/route';
import { BM_PROFILE_GAME_PREFERENCE_STATE_STORE_KEY } from '@module/business/profile/game-preference/const';
import type {
    BMProfileGamePreferenceFormKeyType,
    BMProfileGamePreferenceFormModelType,
    BMProfileGamePreferenceRecordType,
} from '@module/business/profile/game-preference/type';

@Service({ autoProvided: false })
export class BMProfileGamePreferenceState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    private readonly api = inject(BfwApiService);
    private readonly ctxp = inject(ContextProfileService);
    private readonly url = inject(UrlState);
    private readonly uiifValidation = inject(UiInputFormValidation);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_PROFILE_GAME_PREFERENCE_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
        this.api.sdk.graphql.initialize(UserGamePreferences);
        this.api.sdk.graphql.initialize(TileStyle);
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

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
                    sound_off: true,
                    fr_tile_style: { title: true },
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
            colspan: 6,
            flag: { label_only: true },
        },
        sound_off: {
            label: 'BM_PROFILE.GAME_PREFERENCE.FIELD.SOUND_OFF',
            type: UiInputTypeEnum.FLAG,
            colspan: 6,
            flag: { label_only: true },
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

    // ██████████████████████████████████████████████████████████████████
    // ████ url █████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly urlIsUpdate = computed<boolean>(() =>
        this.url.activatedRouteFirstSegment() === FoundationActionEnum.UPDATE,
    );

    public readonly urlIndex = this.url.getRouteParam(FoundationRouteDefaultParamEnum.INDEX);

    // ██████████████████████████████████████████████████████████████████
    // ████ view ████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly viewCanUpdate = BMProfileGamePreferenceRoute.hasPermittedAction(FoundationActionEnum.UPDATE);

    public readonly viewUpdateActionPath = computed<string | null>(() => {
        const keyid = this.record()?.keyid;
        return this.viewCanUpdate && keyid ? BMProfileGamePreferenceRoute.absolutePathUpdate(keyid) : null;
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

    /** update mode, but the url keyid is not my row (or the load ended empty) */
    public readonly formHasNoRecord = computed<boolean>(() => {
        if (!this.urlIsUpdate() || this.recordLoading()) return false;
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
}
