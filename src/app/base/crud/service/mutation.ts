// file: src/app/base/crud/service/mutation.ts
import { inject, Type } from "@angular/core";
import { MatBottomSheet, MatBottomSheetRef } from "@angular/material/bottom-sheet";
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { submit } from "@angular/forms/signals";
import { FoundationActionEnum } from "@libs/foundation/action/enum";
import { CrudActionUiLayoutEnum, CrudEndSideBarTabEnum, CrudFieldNormalizeModeEnum, CrudFieldUiTypeEnum } from "@base/crud/enum";
import { BreakpointSizeEnum } from "@libs/breakpoint/enum";
import { BREAKPOINT_WIDTH } from "@libs/breakpoint/const";
import { CrudMutationBottomSheetComponent } from "src/app/base/crud/component/mutation/bottom-sheet/component";
import { CrudMutationDialogComponent } from "src/app/base/crud/component/mutation/dialog/component";
import { CrudMutationFormComponent } from "src/app/base/crud/component/mutation/form/component";
import { CrudMutationPageComponent } from "src/app/base/crud/component/mutation/page/component";
import { BfwApiSdkError } from "@bfw/api-sdk/core";
import {
    CrudCreateHandlerType,
    CrudUiInputInfoType,
    CrudMutationFieldErrorType,
    CrudMutationInputType,
    CrudMutationFormInputOptionsType,
} from "@base/crud/type";
import { CrudRootService } from "./root";
import { CrudActionService } from "./action";
import { CrudListingService } from "./listing";

export class CrudMutationService {

    // ████████████████████████████████████████████████████████████████████
    // ███ DEPENDENCIES ███████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public readonly mutationDialog = inject(MatDialog);
    public readonly mutationBottomSheet = inject(MatBottomSheet);

    private activeMutationDialogRef: MatDialogRef<CrudMutationDialogComponent> | null = null;
    private activeMutationBottomSheetRef: MatBottomSheetRef<CrudMutationBottomSheetComponent> | null = null;
    /** what openMutationOverlay() actually opened — NOT what the layout signal says now */
    private openedMutationLayout: CrudActionUiLayoutEnum | null = null;

    constructor(
        private readonly root: CrudRootService,
        private readonly action: CrudActionService,
        private readonly listing: CrudListingService,
    ) {}

    // ████████████████████████████████████████████████████████████████████
    // ███ SLOT FIELD █████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public getMutationFieldSlotPortalKey(key: string): string {
        return `${this.root.CrudFieldSlotPortalKeyPrefixEnum.MUTATION}${key}`;
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ MUTATION OPERATION █████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public async initMutationActionFromUrl(
        value: string | number | null = this.action.getCrudActionRecordIndex(),
    ): Promise<void> {
        if (
            (this.isMutationCreate() && !this.action.ensureActionPermitted(this.root.state.action.hasCreate()))
            || (this.isMutationUpdate() && !this.action.ensureActionPermitted(this.root.state.action.hasUpdate()))
            || (this.isMutationDuplicate() && !this.action.ensureActionPermitted(this.root.state.action.hasDuplicate()))
        ) {
            // the url named an action this user may not run - notifying alone
            // would leave the browser on it with no form AND crudAction() set,
            // which freezes the listing via
            // shouldSkipListingLoadForActiveCrudAction()
            await this.closeMutationAction();
            return;
        }

        if (!await this.loadMutationUiInputValues(value)) {
            return;
        }

        if (this.root.state.mutation.mutationActionUiLayout() === CrudActionUiLayoutEnum.PAGE) {
            return;
        }

        /**
         * Defer so <crud-mutation-component-component> can render first.
         * Required for END_SIDE_BAR portal registration.
         */
        setTimeout(() => {
            this.openMutationOverlay();
        });
    }
    public isMutationActionActive(): boolean {
        return this.action.isMutationActionType(this.root.state.crudAction());
    }
    public isMutationCreate(): boolean {
        return this.root.state.crudAction() === FoundationActionEnum.CREATE;
    }
    public isMutationUpdate(): boolean {
        return this.root.state.crudAction() === FoundationActionEnum.UPDATE;
    }
    public isMutationDuplicate(): boolean {
        return this.root.state.crudAction() === FoundationActionEnum.DUPLICATE;
    }
    public getMutationIcon(): string {
        switch (this.root.state.crudAction()) {
            case FoundationActionEnum.UPDATE:
                return 'edit_document';
            case FoundationActionEnum.DUPLICATE:
                return 'content_copy';
            default:
                return 'add_circle';
        }
    }
    public getMutationTitle(): string {
        switch (this.root.state.crudAction()) {
            case FoundationActionEnum.UPDATE:
                return 'GL.ACTION.UPDATE';
            case FoundationActionEnum.DUPLICATE:
                return 'GL.ACTION.DUPLICATE';
            default:
                return 'GL.COMMON.ADD_NEW';
        }
    }
    public getMutationFormComponent(): Type<any> {
        return this.root.state.mutation.mutationFormCustomComponent() ?? CrudMutationFormComponent;
    }
    public getMutationPageComponent(): Type<any> {
        return this.root.state.mutation.mutationPageCustomComponent() ?? CrudMutationPageComponent;
    }
    public toggleMutationEndDrawer(callback?: () => void): void {
        this.root.state.mutation.setMutationEndDrawerIsOpen(!this.root.state.mutation.mutationEndDrawerIsOpen());

        if (callback)
            callback();
    }
    public resolveMutationActionUiLayout(): void {
        // after need to develop something like how src/app/base/crud/default/mutation/form can be take over by child
        // but remain things stay as it is with bottom sheet, dialoug and end side bar wrapper
        // in short Child takeover is pending

        const fields = this.root.state.mutation.mutationFieldObj();
        const fieldCount = Object.keys(fields).length;
        const columnCount = Math.max(1, ...Object.values(fields).map((field) => field.colspan ?? 1));

        if (columnCount > 1 && this.root.bos.isLgAndUp()) {
            this.root.state.mutation.setMutationActionUiLayout(CrudActionUiLayoutEnum.DIALOG);
        } else if (this.root.bos.isMdAndDown() || fieldCount < 4) {
            this.root.state.mutation.setMutationActionUiLayout(CrudActionUiLayoutEnum.BOTTOM_SHEET);
        } else if (fieldCount > 4 && fieldCount < 12) {
            this.root.state.mutation.setMutationActionUiLayout(CrudActionUiLayoutEnum.END_SIDE_BAR);
        } else {
            this.root.state.mutation.setMutationActionUiLayout(CrudActionUiLayoutEnum.DIALOG);
        }
    }
    public openMutationOverlay(): void {
        /**
         * ⚠ ALL FIVE LAYOUTS, which is why the guard sits here and not inside
         * the DIALOG branch: this runs from a setTimeout and does not merely
         * open a dialog - it also flips the END_DRAWER and END_SIDE_BAR flags,
         * so a late timer could open any of four layouts for an action the
         * route has already left. openViewOverlay() already does this.
         */
        if (!this.isMutationActionActive()) {
            return;
        }

        const layout = this.root.state.mutation.mutationActionUiLayout();

        /**
         * Remembered so closeMutationOverlay() can dismiss WHAT WAS OPENED
         * rather than infer it from mutationActionUiLayout(), which a module
         * may re-set and resolveMutationActionUiLayout() derives from
         * breakpoints - see the note there.
         */
        this.openedMutationLayout = layout;

        if (layout === CrudActionUiLayoutEnum.DIALOG) {
            if (this.activeMutationDialogRef) {
                return;
            }

            const size = this.root.state.mutation.mutationActionUiSize();
            const fullscreen = size === BreakpointSizeEnum.FULL;

            this.activeMutationDialogRef = this.mutationDialog.open(
                CrudMutationDialogComponent,
                {
                    panelClass: [
                        ...(fullscreen ? [] : ['bfw-safe-area-p']),
                        ...(fullscreen ? ['tw:[--mat-dialog-container-shape:0px]'] : []),
                    ],
                    injector: this.root.getComponentInjector(),
                    disableClose: true,
                    width: BREAKPOINT_WIDTH[size],
                    maxWidth: fullscreen ? '100vw' : 'calc(100vw - 2rem)',
                    height: fullscreen ? '100dvh' : undefined,
                    maxHeight: fullscreen ? '100dvh' : undefined,
                },
            );

            this.activeMutationDialogRef.afterClosed().subscribe(() => {
                this.activeMutationDialogRef = null;
            });

            return;
        }
        else if (layout === CrudActionUiLayoutEnum.BOTTOM_SHEET) {
            if (this.activeMutationBottomSheetRef) {
                return;
            }

            this.activeMutationBottomSheetRef = this.mutationBottomSheet.open(
                CrudMutationBottomSheetComponent,
                {
                    // panelClass lands on the overlay pane, so it targets the sheet inside it. Material sets only a
                    // min / max-width per breakpoint; w-screen lets that max-width win instead of the content's width
                    panelClass: 'tw:[&_.mat-bottom-sheet-container]:w-screen',
                    injector: this.root.getComponentInjector(),
                    disableClose: true,
                },
            );

            this.activeMutationBottomSheetRef.afterDismissed().subscribe(() => {
                this.activeMutationBottomSheetRef = null;
            });

            return;
        }
        else if (layout === CrudActionUiLayoutEnum.END_DRAWER) {
            this.root.state.mutation.setMutationEndDrawerIsOpen(true);
            return;
        }
        else if (layout === CrudActionUiLayoutEnum.END_SIDE_BAR) {
            if (!this.root.paLayout) return;

            this.root.paLayout.state.setEndSideBarIsOpen(true);

            // same thing can be done using 3 different way but behaviour will be different in case of timing
            // setTimeout(() => {
            //     this.paLayout.switchEndSideBarTab(CrudEndSideBarTabEnum.MUTATION);
            // }, 100);

            queueMicrotask(() => {
                this.root.paLayout.switchEndSideBarTab(CrudEndSideBarTabEnum.MUTATION);
            });

            // afterNextRender(() => {
            //     this.paLayout.switchEndSideBarTab(CrudEndSideBarTabEnum.MUTATION);
            // }, { injector: this.getComponentInjector() });

            return;
        }
    }
    public closeMutationOverlay(): void {
        const opened = this.openedMutationLayout;
        this.openedMutationLayout = null;

        if (this.activeMutationDialogRef) {
            this.activeMutationDialogRef.close();
            this.activeMutationDialogRef = null;
        }

        if (this.activeMutationBottomSheetRef) {
            this.activeMutationBottomSheetRef.dismiss();
            this.activeMutationBottomSheetRef = null;
        }

        /**
         * ⚠ KEYED ON WHAT WAS OPENED, and no longer an `else if` chain. The two
         * refs above are facts; these two flags used to be inferred from
         * mutationActionUiLayout(), which a module may re-set and
         * resolveMutationActionUiLayout() derives from breakpoints - so a
         * layout change between open and close left the drawer or the side bar
         * open with no action behind it. closeViewOverlay() already avoids this
         * for its own drawer flag.
         *
         * ⚠ END_SIDE_BAR stays conditional rather than being cleared outright:
         * that panel is SHARED (paLayout, tabbed), so closing it unasked would
         * tear down a panel this action never opened.
         */
        if (opened === CrudActionUiLayoutEnum.END_DRAWER) {
            this.root.state.mutation.setMutationEndDrawerIsOpen(false);
        }

        if (opened === CrudActionUiLayoutEnum.END_SIDE_BAR && this.root.paLayout) {
            this.root.paLayout.state.setEndSideBarIsOpen(false);
        }
    }
    public async closeMutationAction(): Promise<void> {
        const action = this.root.state.crudAction();
        /**
         * ⚠ PAGE-layout mutation tears the listing down while active (unlike
         * the four overlay layouts, which keep it mounted underneath) and
         * shouldLoadListingOnRouteEnter() answered false on the way in, so
         * closing one needs a real reload or it renders EMPTY - regardless of
         * setReloadListingAfterAction(), which answers a different question
         * ("after this action succeeds, is the local patch enough?") and so
         * says nothing about a listing that was never loaded. Same term
         * closeViewAction() uses for PAGE View and Print.
         */
        const listingWasHidden = this.root.state.mutation.mutationActionUiLayout()
            === CrudActionUiLayoutEnum.PAGE;

        await this.action.closeCrudAction(
            listingWasHidden
            || (action !== null && this.root.state.listing.shouldReloadListingAfterAction(action)),
        );
    }
    public addEndDrawerOnCloseCallBack(): void {
        /**
         * perform required actions when end-side-bar close by registering callback
         * list all call back process this could be as per crud action wise or common
         */
        this.root.state.mutation.addMutationEndDrawerOnCloseCallback('on_mutation_close', () => {
            if (
                this.isMutationActionActive() &&
                this.root.state.mutation.mutationActionUiLayout() === CrudActionUiLayoutEnum.END_DRAWER
            ) {
                void this.closeMutationAction();
            }
        });

        // add more call back
    }
    private async loadMutationUiInputValues(
        value: string | number | null,
    ): Promise<boolean> {
        // this method is called only for update to fill up the form with existing values from database using api
        if (this.isMutationCreate()) {
            this.root.state.mutation.setMutationFormValues();
            return true;
        }

        if (value === null) {
            this.root.notify.error(this.action.getMutationFormMessage('key_missing'));
            await this.closeMutationAction();
            return false;
        }

        this.root.state.mutation.setMutationFormProcessing(true);

        try {
            /**
             * ⚠ ONE call where this used to be four steps - labelField
             * force-add, fetch, not-found, stale-route.
             * CrudActionService.loadRecordForUrlAction() owns all of them now;
             * see the long note there for why the rule could not stay
             * per-action.
             *
             * PAGE layout never loads the listing (shouldLoadListingOnRouteEnter()),
             * so listingDataSource() stays empty on a direct url load and
             * actionListingRecord() has nothing to resolve from - the fetch
             * inside the guard is the only record PAGE mode ever gets. NO
             * fastPathRecord is passed for exactly that reason, and because a
             * listing row only carries the columns Display Fields ticked while
             * this form needs its own full selection.
             *
             * A null answer means the guard already notified and closed, or
             * the route moved on - which is not ours to report.
             */
            const record = await this.action.loadRecordForUrlAction(
                value,
                this.root.state.mutation.mutationFieldObj(),
                () => this.isMutationUpdate() || this.isMutationDuplicate(),
                () => this.closeMutationAction(),
            );

            if (!record) {
                return false;
            }

            /**
             * Verify the record we got back really is the one the url asked
             * for — against the column the url ADDRESSED it by. Comparing to a
             * fixed column would report a bogus key_mismatch on every load for
             * any module not indexed by that one.
             */
            const indexColumn = this.root.state.indexColumn();

            if (
                indexColumn
                && Object.prototype.hasOwnProperty.call(
                    this.root.state.mutation.mutationFieldObj(),
                    indexColumn,
                )
                && String(record[indexColumn]) !== String(value)
            ) {
                this.root.notify.error(
                    this.action.getMutationFormMessage('key_mismatch'),
                );
                return false;
            }

            // verified against value/indexColumn above - safe to publish as the
            // action's record even before the entry.ts effect's own resolution
            this.root.state.setActionListingRecord(record);

            const mutationValues = this.normalizeMutationFormLoadValues(record);

            if (this.isMutationDuplicate()) {
                const mutationFieldObj = this.root.state.mutation.mutationFieldObj();
                /**
                 * ⚠ the index column belongs here too, and ADDS to the pair
                 * rather than replacing it: it is unique by definition, so
                 * carrying it into the duplicate would violate that constraint.
                 * The Set keeps this correct when the index IS one of the two.
                 */
                const identityFields = [...new Set([
                    this.root.state.primaryKey(),
                    this.root.state.secondaryKey(),
                    this.root.state.indexColumn(),
                ])];

                for (const fieldName of identityFields) {
                    if (
                        fieldName
                        && Object.prototype.hasOwnProperty.call(mutationFieldObj, fieldName)
                    ) {
                        mutationValues[fieldName] = null;
                    }
                }
            }

            this.root.state.mutation.setMutationFormValues(mutationValues);
            return true;
        } catch (error: unknown) {
            /**
             * ⚠ POST-LOAD ONLY now - loadRecordForUrlAction() owns every error
             * the fetch itself can raise. What is left is the normalise /
             * duplicate-blank work above, so an exception here really is a
             * bug, and getMutationFormMessage('failed') is the honest message
             * for it: by this point the record WAS found and the form
             * genuinely failed to build.
             */
            this.root.log.error('[UPDATE MUTATION FORM LOAD FAILED]', error);

            const fallbackMessage = this.action.getMutationFormMessage('failed');
            const message = error instanceof BfwApiSdkError
                ? error.errors()[0] ?? fallbackMessage
                : error instanceof Error
                    ? error.message
                    : fallbackMessage;

            this.root.notify.error(message);
            await this.closeMutationAction();
            return false;
        } finally {
            this.root.state.mutation.setMutationFormProcessing(false);
        }
    }
    /**
     * Build a module API input from the dynamic mutation field definition.
     * Field-type and custom normalizers use the same CTOS path as the rest of CRUD.
     */
    public mutationFormInputValues<TOutput extends object = CrudMutationInputType>(
        input: CrudMutationInputType = {
            ...this.root.state.mutation.mutationForm().value(),
        },
        options: CrudMutationFormInputOptionsType = {},
    ): TOutput {
        const exclude = new Set(options.exclude ?? []);
        const output: CrudMutationInputType = {};
        const fieldObj = this.root.state.mutation.mutationFieldObj();
        const context = this.root.state.getCrudModuleContext();

        for (const [key, fieldInfo] of Object.entries(fieldObj)) {
            if (
                fieldInfo.type === CrudFieldUiTypeEnum.NONE
                || exclude.has(key)
                || !Object.prototype.hasOwnProperty.call(input, key)
            ) {
                continue;
            }

            const result = this.root.validation.normalizeAndValidateCrudUiInputValue(
                input[key],
                fieldInfo,
                input,
                undefined,
                context,
            );

            if (!result.valid) {
                this.root.log.error('[MUTATION SUBMIT] invalid field value coerced to default', { key, raw: input[key] });
            }

            const value = result.value instanceof Date
                ? result.value.toISOString()
                : result.value;

            if (options.omitEmpty && this.shouldOmitMutationFormValue(value, fieldInfo)) {
                continue;
            }

            output[key] = value;
        }

        return output as TOutput;
    }
    private normalizeMutationFormLoadValues(
        input: CrudMutationInputType,
    ): CrudMutationInputType {
        const output: CrudMutationInputType = {};
        const fieldObj = this.root.state.mutation.mutationFieldObj();
        const context = this.root.state.getCrudModuleContext();

        for (const [key, fieldInfo] of Object.entries(fieldObj)) {
            if (
                fieldInfo.type === CrudFieldUiTypeEnum.NONE
                || !Object.prototype.hasOwnProperty.call(input, key)
            ) {
                continue;
            }

            // A present null is an explicit server value, not a missing value
            // that should fall back to the field's previous/default state.
            if (input[key] === null || input[key] === undefined) {
                output[key] = null;
                continue;
            }

            const result = this.root.validation.normalizeAndValidateCrudUiInputValue(
                input[key],
                fieldInfo,
                input,
                CrudFieldNormalizeModeEnum.STOC,
                context,
            );

            if (result.valid) {
                output[key] = result.value;
            } else {
                output[key] = this.root.validation.normalizeCrudUiInputValue(
                    input[key],
                    fieldInfo,
                    input,
                    CrudFieldNormalizeModeEnum.STOC,
                    context,
                );
            }
        }

        return output;
    }
    private shouldOmitMutationFormValue(
        value: unknown,
        fieldInfo: CrudUiInputInfoType,
    ): boolean {
        switch (fieldInfo.type) {
            // Empty values for these types represent an explicit state/clear action.
            case CrudFieldUiTypeEnum.FLAG:
            case CrudFieldUiTypeEnum.MULTISELECT:
            case CrudFieldUiTypeEnum.BUTTON_MULTISELECT:
            case CrudFieldUiTypeEnum.MULTISELECTAUTOSUGGEST:
            case CrudFieldUiTypeEnum.CHECKBOX:
            case CrudFieldUiTypeEnum.ARRAY:
            case CrudFieldUiTypeEnum.JSON:
                return false;

            default:
                return value === null || value === undefined || value === '';
        }
    }
    public mutationUiInputErrors(
        error: unknown,
    ): CrudMutationFieldErrorType | undefined {
        if (!(error instanceof BfwApiSdkError)) {
            return undefined;
        }

        const fields = Object.entries(this.root.state.mutation.mutationFieldObj())
            .filter(([, fieldInfo]) =>
                fieldInfo.type !== CrudFieldUiTypeEnum.NONE
                && fieldInfo.type !== CrudFieldUiTypeEnum.HIDDEN,
            )
            .map(([key]) => ({
                key,
                search: this.mutationErrorSearchText(key),
            }))
            // Match currency_name before the shorter name field.
            .sort((a, b) => b.search.length - a.search.length);
        const fieldErrors: CrudMutationFieldErrorType = {};

        for (const message of error.errors()) {
            const searchMessage = ` ${this.mutationErrorSearchText(message)} `;
            const field = fields.find(({ search }) =>
                searchMessage.includes(` ${search} `),
            );

            if (field) {
                fieldErrors[field.key] = message;
            }
        }

        return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
    }
    private mutationErrorSearchText(value: string): string {
        return value
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ EXECUTION ██████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public async submitMutationForm(): Promise<void> {
        if (this.root.state.mutation.mutationFormProcessing()) {
            return;
        }

        if (!this.isMutationActionActive()) {
            this.root.notify.error('No CRUD mutation action is active.');
            return;
        }

        const mutationForm = this.root.state.mutation.mutationForm;
        const isCreate = this.isMutationCreate();
        const isUpdate = this.isMutationUpdate();
        const isDuplicate = this.isMutationDuplicate();
        let handler: CrudCreateHandlerType;

        if (isUpdate) {
            if (!this.action.ensureActionPermitted(this.root.state.action.hasUpdate())) return;

            const value = this.action.getCrudActionRecordIndex();

            if (value === null) {
                this.root.notify.error(
                    this.action.getMutationFormMessage('key_missing'),
                );
                return;
            }

            handler = async (input: CrudMutationInputType) => {
                // the column the url addressed this record by, not a fixed one
                const indexColumn = this.root.state.indexColumn();

                if (
                    indexColumn
                    && Object.prototype.hasOwnProperty.call(
                        this.root.state.mutation.mutationFieldObj(),
                        indexColumn,
                    )
                    && String(input[indexColumn]) !== String(value)
                ) {
                    return {
                        success: false,
                        message: this.action.getMutationFormMessage('key_mismatch'),
                    };
                }

                return this.action.runUpdate(value, input);
            };
        } else {
            const permitted = isDuplicate
                ? this.root.state.action.hasDuplicate()
                : this.root.state.action.hasCreate();

            if (!this.action.ensureActionPermitted(permitted)) return;

            handler = (input) => this.action.runCreate(input);
        }

        let successMessage: string | undefined;
        let resultData: Record<string, unknown> | undefined;

        const succeeded = await submit(mutationForm, {
            action: async (field) => {
                this.root.state.mutation.setMutationFormProcessing(true);
                this.root.gpbs.start();
                this.root.gpbs.stream = 20;

                try {
                    const input: CrudMutationInputType = { ...field().value() };
                    const result = await handler(input);

                    this.root.gpbs.stream = 80;

                    if (result.success) {
                        successMessage = result.message;
                        resultData = result.data;
                        return undefined;
                    }

                    if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
                        const values = field().value();

                        return Object.entries(result.fieldErrors).map(([key, message]) => ({
                            fieldTree: Object.prototype.hasOwnProperty.call(values, key)
                                ? (field as any)[key]
                                : field,
                            kind: 'server',
                            message,
                        }));
                    }

                    const message = result.message
                        ?? this.action.getMutationFormMessage('failed');
                    this.root.notify.error(message);

                    return {
                        kind: 'server',
                        message,
                    };
                } catch (error: unknown) {
                    this.root.log.error('[MUTATION FAILED]', error);

                    const fallbackMessage = this.action.getMutationFormMessage('failed');
                    const message = error instanceof BfwApiSdkError
                        ? error.errors()[0] ?? fallbackMessage
                        : error instanceof Error
                            ? error.message
                            : fallbackMessage;

                    this.root.notify.error(message);

                    return {
                        kind: 'server',
                        message,
                    };
                } finally {
                    this.root.gpbs.stream = 100;
                    this.root.gpbs.stop();
                    this.root.state.mutation.setMutationFormProcessing(false);
                }
            },
            onInvalid: (field) => {
                field().errorSummary()[0]?.fieldTree().focusBoundControl();
            },
            ignoreValidators: 'none',
        });

        if (!succeeded) {
            return;
        }

        this.root.notify.success(
            successMessage
                ?? this.action.getMutationFormMessage('success'),
        );

        // only reset if its create otherwise form load with default values so no reset required
        if(isCreate){
            this.root.state.mutation.resetMutationForm();
        }
        
        if (resultData) {
            if (isUpdate) {
                const index = this.action.getCrudActionRecordIndex();
                if (index !== null) {
                    this.root.state.listing.patchListingData(index, resultData);
                }
            } else {
                // CREATE and DUPLICATE share this branch already (see the
                // isUpdate check above) — a duplicated record is a new row,
                // same as CREATE.
                this.root.state.listing.prependListingData(resultData);
            }
        }

        await this.closeMutationAction();
    }
}
