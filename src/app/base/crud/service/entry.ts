// file: src/app/base/crud/service/entry.ts
import { effect, Service, untracked } from "@angular/core";
import { CrudActionUiLayoutEnum, CrudFieldNormalizeModeEnum, CrudFieldUiTypeEnum } from "@base/crud/enum";
import {
    CrudFieldObj,
    CrudFieldOptionLoaderType,
    CrudFieldOptionType,
    CrudFieldValueLoaderType,
    CrudUiInputInfoType,
    CrudSetFieldObjType,
    CrudSubModuleScopeType,
} from "@base/crud/type";
import { CrudRootService } from "./root";
import { CrudActionService } from "./action";
import { CrudSearchFilterService } from "./search.filter";
import { CrudListingService } from "./listing";
import { CrudMutationService } from "./mutation";
import { CrudUploadService } from "./upload";
import { CrudViewService } from "./view";

@Service({ autoProvided: false })
export class CrudService extends CrudRootService {
    public readonly action: CrudActionService;
    public readonly searchFilter: CrudSearchFilterService;
    public readonly listing: CrudListingService;
    public readonly mutation: CrudMutationService;
    public readonly upload: CrudUploadService;
    public readonly view: CrudViewService;

    constructor() {
        super();

        // load the crud translations first, before anything below can render a label.
        // constructor, not CrudComponent.ngOnInit - see I18nService.useModule() for why
        this.initI18n();

        this.action = new CrudActionService(this);
        this.searchFilter = new CrudSearchFilterService(this, this.action);
        this.listing = new CrudListingService(this, this.action, this.searchFilter);
        this.mutation = new CrudMutationService(this, this.action, this.listing);
        this.upload = new CrudUploadService(this, this.action, this.listing);
        this.view = new CrudViewService(this, this.action, this.listing);

        /**
         * Overlay UI follows the action, which follows the route.
         * This is the UI half of the deleted initCrudActionFromUrl(); the
         * state half (setCrudAction / setCrudActionRecordIndex) is now
         * the linkedSignal's job. Branch order is unchanged from that method.
         *
         * Runs at tier 3 (effect flush, after NavigationEnd), which is what
         * makes reading the signal safe here and what guarantees
         * CrudComponent has already called setComponentInjector().
         */
        effect(() => {
            const action = this.state.crudAction();
            const recordKey = this.action.getCrudActionRecordIndex();
            // tracked on purpose: a direct-url action load races the listing's
            // own fetch, so this effect must re-run once listingDataSource
            // actually lands, not just once on the initial (empty) value
            const listingDataSource = this.state.listing.listingDataSource();

            untracked(() => {
                /**
                 * Route left the action URL. Was the
                 * `if (!action) clearCrudActionAndRecordIndex()` branch.
                 */
                if (!action) {
                    this.mutation.closeMutationOverlay();
                    this.upload.closeUploadOverlay();
                    this.view.closeViewOverlay();
                    this.state.clearActionListingRecord();
                    return;
                }

                /**
                 * The record-action menu already captured this row on click
                 * (setActionListingRecord in the menu template). A direct url
                 * load never clicked anything, so resolve it here instead -
                 * from whatever listingDataSource holds right now, and again
                 * on every rerun this effect gets from the tracked read above
                 * once the listing's own fetch actually lands. Silent no-op
                 * when the row isn't loaded (yet, or ever - a deep link past
                 * page one): never CLEARS an already-captured record over a
                 * miss, only ever improves on it.
                 */
                if (recordKey !== null) {
                    const row = this.state.listing.findListingDataSourceByIndexColumn(recordKey);

                    if (row) {
                        this.state.setActionListingRecord(row);
                    }
                }

                if (this.mutation.isMutationActionActive()) {
                    this.upload.closeUploadOverlay();
                    this.view.closeViewOverlay();
                    void this.mutation.initMutationActionFromUrl(recordKey);
                    return;
                }

                if (this.upload.isUploadActionActive()) {
                    this.mutation.closeMutationOverlay();
                    this.view.closeViewOverlay();
                    void this.upload.initUploadActionFromUrl(recordKey);
                    return;
                }

                // shares the upload dialog, so no upload close here
                if (this.upload.isMultiUploadActionActive()) {
                    this.mutation.closeMutationOverlay();
                    this.view.closeViewOverlay();
                    void this.upload.initMultiUploadActionFromUrl();
                    return;
                }

                if (this.view.isViewActionActive()) {
                    this.mutation.closeMutationOverlay();
                    this.upload.closeUploadOverlay();
                    void this.view.initViewActionFromUrl(recordKey);
                    return;
                }

                if (this.view.isPrintActionActive()) {
                    this.mutation.closeMutationOverlay();
                    this.upload.closeUploadOverlay();
                    this.view.closeViewOverlay();
                    void this.view.initPrintActionFromUrl(recordKey);
                    return;
                }

                /**
                 * Future:
                 * if (this.isImportActionActive()) this.initImportActionFromUrl();
                 * if (this.isExportActionActive()) this.initExportActionFromUrl();
                 */
            });
        });
    }

    /**
     * This methos needs to be called in child component with ngOnInit or similar.
     * It is similar to ngOnInit after setting all states like primary key, unique key, listing fields, mutation fields etc.
     * Because this method will prepare search filter fields state based on default view option fields.
     * Also apply breadcrumb if breadcrumb alias is set in route data.
     */
    public defaultInit(): void {
        // register end-side-bar close callback
        this.addEndSideBarOnCloseCallBack();
        this.mutation.addEndDrawerOnCloseCallBack();
        this.view.addViewEndDrawerOnCloseCallBack();
    }
    /**
     * Every key is optional - only set what this child actually has. Nothing
     * is cleared when a key is left out, so a module can also call this again
     * later to patch in one more field object without disturbing the rest.
     */
    public setFieldObj(fieldObj: CrudSetFieldObjType): void {
        if (fieldObj.listing) {
            this.state.listing.setListingFieldObj(fieldObj.listing);
        }
        if (fieldObj.searchFilter) {
            this.state.searchFilter.setSearchFilterFieldObj(fieldObj.searchFilter);
        }
        if (fieldObj.mutation) {
            this.state.mutation.setMutationFieldObj(fieldObj.mutation);
        }
        if (fieldObj.upload) {
            this.state.upload.setUploadFieldObj(fieldObj.upload);
        }
        if (fieldObj.multiUpload) {
            this.state.multiUpload.setUploadFieldObj(fieldObj.multiUpload);
        }
        if (fieldObj.view) {
            this.state.view.setViewFieldObj(fieldObj.view);
        }

        if (fieldObj.listOperation) {
            // use complete new field object
            // no need to process for options and default values as its already included
            this.state.listing.setListOperationFieldObj(fieldObj.listOperation);
        } else {
            // use default field object
            this.state.listing.setListOperationFieldObj(this.state.listing.DEFAULT_LIST_OPERATION_FIELD_OBJ);
            this.state.listing.initListOperationFieldObj(); // process for options and default values
        }

        if (fieldObj.viewOption) {
            // use complete new field object
            // no need to process for options and default values as its already included
            this.state.listing.setViewOptionFieldObj(fieldObj.viewOption);
        } else {
            // use default field object
            this.state.listing.setViewOptionFieldObj(this.state.listing.DEFAULT_VIEW_OPTION_FIELD_OBJ);
            this.state.listing.initViewOptionFieldObj(); // process for options and default values
        }

        // resolve mutation form wrapper automatically, must keep this call here as it need MutationFieldObj
        this.mutation.resolveMutationActionUiLayout();
    }
    /**
     * …/sub/:frk/:frv - lock the FK field to frv. Does nothing on the module's own url.
     * Call right after setFieldObj(), before initCrudStateFromUrl().
     */
    public initSubModuleFromRoute(): void {
        const scope = this.getSubModuleScopeFromRoute();
        this.state.setSubModuleScope(scope);

        if (scope === null) {
            return;
        }

        this.lockSubModuleUiInput(scope);
        // the title waits for the label load, then reuses the shared loaders - no 2nd request
        void this.lockSubModuleSearchFilterField(scope).then(() => this.setSubModuleTitle(scope));
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ SUB MODULE █████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    /** { frk, field, frv } from the url, or null when not opened as a sub-module */
    private getSubModuleScopeFromRoute(): CrudSubModuleScopeType | null {
        const fromRoute = this.route.readSubModuleFromRoute();
        if (fromRoute === null) {
            return null;
        }

        // frk -> FK field, from the module's subModule() map
        const field = this.state.getModuleRoute().subModule()[fromRoute.frk];
        if (!field) {
            return null;
        }

        return {
            frk: fromRoute.frk,
            field: field,
            frv: fromRoute.frv,
            returnUrl: this.url.readSubModuleReturnUrl(),
        };
    }

    /** search filter: fixed to frv, disabled, kept on reset, left out of the url matrix */
    private lockSubModuleSearchFilterField(scope: CrudSubModuleScopeType): Promise<void> {
        const fieldInfo = this.state.searchFilter.searchFilterFieldObj()[scope.field];

        if (!fieldInfo) {
            this.log.error(`[crud] sub-module field "${scope.field}" is missing in the search filter`);
            return Promise.resolve();
        }

        const value = this.toSubModuleFieldValue(scope.frv, fieldInfo);

        // one request per loader, shared by the title and the field's own control:
        // the locked field only ever holds frv, so one answer serves both
        const valueLoader = fieldInfo.value_loader;
        // autosuggest's option_loader needs a typed query - its control names frv by value_loader
        const optionLoader = this.isAutosuggestField(fieldInfo) ? undefined : fieldInfo.option_loader;
        let parentLabel: ReturnType<CrudFieldValueLoaderType> | undefined;
        let parentOptions: ReturnType<CrudFieldOptionLoaderType> | undefined;

        this.state.searchFilter.updateSearchFilterFieldObj(scope.field, {
            value: value,
            default: value,          // reset goes back to it
            disabled: true,
            url_matrix_param: null,  // the path already carries it
            // lazy: the first caller (label load, title or control) sends it, the rest reuse it
            ...(valueLoader ? { value_loader: () => (parentLabel ??= valueLoader([scope.frv])) } : {}),
            ...(optionLoader
                ? { option_loader: () => (parentOptions ??= optionLoader({ abortSignal: new AbortController().signal })) }
                : {}),
        });

        // the patched field, so this label load uses the shared loaders too (autosuggest loads its own)
        const lockedFieldInfo = this.state.searchFilter.searchFilterFieldObj()[scope.field];
        return this.url.loadValueLabelFromUrlState(
            [{ fieldKey: scope.field, fieldInfo: lockedFieldInfo, value: value }],
            (key, patch) => this.state.searchFilter.updateSearchFilterFieldObj(key, patch),
        );
    }

    /** create / update / multi-upload: preset to frv and disabled */
    private lockSubModuleUiInput(scope: CrudSubModuleScopeType): void {
        // set*, not update*: rebuilds the form so it picks up the new default
        const mutationFieldObj = this.state.mutation.mutationFieldObj();
        const mutationFieldInfo = mutationFieldObj[scope.field];
        if (mutationFieldInfo) {
            this.state.mutation.setMutationFieldObj({
                ...mutationFieldObj,
                [scope.field]: {
                    ...mutationFieldInfo,
                    default: this.toSubModuleFieldValue(scope.frv, mutationFieldInfo),
                    disabled: true,
                },
            });
        }

        const multiUploadFieldObj = this.state.multiUpload.uploadFieldObj();
        const multiUploadFieldInfo = multiUploadFieldObj[scope.field];
        if (multiUploadFieldInfo) {
            this.state.multiUpload.setUploadFieldObj({
                ...multiUploadFieldObj,
                [scope.field]: {
                    ...multiUploadFieldInfo,
                    default: this.toSubModuleFieldValue(scope.frv, multiUploadFieldInfo),
                    disabled: true,
                },
            });
        }
    }

    /** parent record's label -> module subTitle + its breadcrumb crumb */
    private async setSubModuleTitle(scope: CrudSubModuleScopeType): Promise<void> {
        const fieldInfo = this.state.searchFilter.searchFilterFieldObj()[scope.field];
        const subTitle = await this.getSubModuleParentLabel(scope.frv, fieldInfo);

        // async: write only while this scope is still the live route and the header is still ours
        const live = this.route.readSubModuleFromRoute();
        const info = this.paLayout.state.moduleInfo();
        if (live?.frk !== scope.frk || live.frv !== scope.frv || !info || info.url !== this.state.getModuleRoute().absolutePath()) {
            return;
        }

        const subUrl = this.url.getCrudBaseUrl();
        this.paLayout.state.setModuleInfo({ ...info, url: subUrl, subTitle });
        // keyed by this sub url, so the unscoped page's crumbs are never touched
        // raw: a record value, not an i18n key - the crumb template skips transloco for it
        this.breadcrumb.set(subUrl, { label: subTitle, info: { raw: true } });
    }

    /**
     * frv -> its display label, from the first source the field declares:
     * option + option_default in hand -> value_loader -> option_loader -> the raw frv
     */
    private async getSubModuleParentLabel(frv: string, fieldInfo?: CrudUiInputInfoType): Promise<string> {
        if (!fieldInfo) {
            return frv;
        }

        try {
            // 1. options already in hand - flatOption() unwraps signals and groups; option_default rides along
            const known: Record<string, any> = {
                ...this.utility.flatOption(fieldInfo.option),
                ...(fieldInfo.option_default ?? {}),
            };
            let found = known[frv];

            // 2. value_loader - names a given key (autosuggest fields)
            if (found === undefined && fieldInfo.value_loader) {
                found = (await fieldInfo.value_loader([frv]))?.[frv];
            }

            // 3. option_loader - the complete list (select fields); autosuggest needs a typed query, so skip it
            if (found === undefined && fieldInfo.option_loader && !this.isAutosuggestField(fieldInfo)) {
                const options = await fieldInfo.option_loader({ abortSignal: new AbortController().signal });
                found = this.utility.flatOption(options as CrudFieldOptionType)[frv];
            }

            // an option is a plain label, or an item carrying .label
            const label = typeof found === 'object' && found !== null ? found.label : found;
            return label === undefined || label === null || label === '' ? frv : String(label);
        } catch {
            return frv; // cosmetic only - never block the page on it
        }
    }

    /** autosuggest names values by value_loader; its option_loader needs a typed query */
    private isAutosuggestField(fieldInfo: CrudUiInputInfoType): boolean {
        return fieldInfo.type === CrudFieldUiTypeEnum.AUTOSUGGEST
            || fieldInfo.type === CrudFieldUiTypeEnum.MULTISELECTAUTOSUGGEST;
    }

    /** frv converted the way a url value is, e.g. '42' -> ['42'] for a multi-select */
    private toSubModuleFieldValue(frv: string, fieldInfo: CrudUiInputInfoType): unknown {
        return this.validation.normalizeAndValidateCrudUiInputValue(
            frv,
            fieldInfo,
            undefined,
            CrudFieldNormalizeModeEnum.CTOS,
            this.state.getCrudModuleContext(),
        ).value;
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ HELPER █████████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public addEndSideBarOnCloseCallBack(): void {
        if (!this.paLayout) return;
        /**
         * perform required actions when end-side-bar close by registering callback
         * list all call back process this could be as per crud action wise or common
         */
        this.paLayout.state.addEndSideBarOnCloseCallback('on_mutation_close', () => {
            if (
                this.mutation.isMutationActionActive() &&
                this.state.mutation.mutationActionUiLayout() === CrudActionUiLayoutEnum.END_SIDE_BAR
            ) {
                void this.mutation.closeMutationAction();
            }
        });

        this.paLayout.state.addEndSideBarOnCloseCallback('on_view_close', () => {
            if (
                this.view.isViewActionActive() &&
                this.state.view.viewActionUiLayout() === CrudActionUiLayoutEnum.END_SIDE_BAR
            ) {
                void this.view.closeViewAction();
            }
        });

        // add more call back
    }
    /** One change path for every CRUD-rendered form control. */
    public onCrudFieldValueChange(
        uiInputObj: CrudFieldObj,
        fkey: string,
        finfo: CrudUiInputInfoType,
        value: any,
    ): void {
        const previousValue = finfo.value;

        const syncMutationFormValue = (
            field: string,
            fieldValue: any,
            markAsDirty = false,
        ): void => {
            if (!Object.is(uiInputObj, this.state.mutation.mutationFieldObj())) return;

            const fieldTree = (this.state.mutation.mutationForm as any)?.[field];
            if (typeof fieldTree !== 'function') return;

            const fieldState = fieldTree();
            fieldState.value.set(fieldValue);

            if (markAsDirty) {
                fieldState.markAsDirty();
            }
        };

        const syncListingSearchFormValue = (
            field: string,
            fieldValue: any,
            markAsDirty = false,
        ): void => {
            const belongsToSearchForm = this.state.listing
                .listingSearchFormLayout()
                .some((fieldObj) => Object.is(uiInputObj, fieldObj));

            if (!belongsToSearchForm) return;

            const fieldTree = (this.state.listing.listingSearchForm as any)?.[field];
            if (typeof fieldTree !== 'function') return;

            const fieldState = fieldTree();
            fieldState.value.set(fieldValue);

            if (markAsDirty) {
                fieldState.markAsDirty();
            }
        };

        const syncUploadFormValue = (
            field: string,
            fieldValue: any,
            markAsDirty = false,
        ): void => {
            // upload and multi upload share one form shape
            const slice = [this.state.upload, this.state.multiUpload]
                .find((s) => Object.is(uiInputObj, s.uploadFieldObj()));
            if (!slice) return;

            const fieldTree = (slice.uploadForm as any)?.[field];
            if (typeof fieldTree !== 'function') return;

            const fieldState = fieldTree();
            fieldState.value.set(fieldValue);

            if (markAsDirty) {
                fieldState.markAsDirty();
            }
        };

        const syncFormValue = (
            field: string,
            fieldValue: any,
            markAsDirty = false,
        ): void => {
            syncMutationFormValue(field, fieldValue, markAsDirty);
            syncListingSearchFormValue(field, fieldValue, markAsDirty);
            syncUploadFormValue(field, fieldValue, markAsDirty);
        };

        finfo.value = value;
        syncFormValue(fkey, value, true);

        const patchDependentFieldInfo = (
            targetField: string,
            changes: Partial<CrudUiInputInfoType>,
        ): void => {
            const dependentField = uiInputObj[targetField] as CrudUiInputInfoType | undefined;

            if (!dependentField) return;

            Object.assign(dependentField, changes);
        };

        const setDependentFieldValue = (
            targetField: string,
            dependentValue: any,
            options?: { emitChange?: boolean },
        ): void => {
            const dependentField = uiInputObj[targetField] as CrudUiInputInfoType | undefined;

            if (!dependentField) return;

            if (options?.emitChange) {
                this.onCrudFieldValueChange(
                    uiInputObj,
                    targetField,
                    dependentField,
                    dependentValue,
                );
                return;
            }

            dependentField.value = dependentValue;
            syncFormValue(targetField, dependentValue);
        };

        void finfo.on_change?.({
            value,
            previousValue,
            fkey,
            finfo,
            uiInputObj,
            setDependentFieldValue,
            patchDependentFieldInfo,
        });
    }
}
