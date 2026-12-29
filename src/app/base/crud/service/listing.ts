// file: src/app/base/crud/service/listing.ts
import { CdkDragDrop, moveItemInArray } from "@angular/cdk/drag-drop";
import { inject } from "@angular/core";
import { AppPaginationEvent } from "@base/pagination/type";
import { FoundationActionEnum } from "@libs/foundation/action/enum";
import { CrudDataLoadTypeEnum } from "@base/crud/enum";
import {
    CrudFieldInfoType,
    CrudFindInputType,
    CrudRecordTargetInputType,
    CrudViewOptionInputType,
} from "@base/crud/type";
import { ImageSlideshowDialog } from "@base/image-slideshow/dialog";
import { ImageSlideshowItemType } from "@base/image-slideshow/type";
import { CrudRootService } from "./root";
import { CrudActionService } from "./action";
import { CrudSearchFilterService } from "./search.filter";

export class CrudListingService {

    // ████████████████████████████████████████████████████████████████████
    // ███ DEPENDENCIES ███████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    /**
     * A FIELD initializer, not a constructor param: this class is new-ed inside
     * CrudService's constructor (service/entry.ts), which IS an injection
     * context. @see CrudMutationService.mutationDialog for the same idiom.
     */
    private readonly imageSlideshowDialog = inject(ImageSlideshowDialog);

    constructor(
        private readonly root: CrudRootService,
        private readonly action: CrudActionService,
        private readonly searchFilter: CrudSearchFilterService,
    ) {
        // action executes active/inactive/soft-delete/restore/delete but the
        // listing-row patch/reload after a successful one is listing's job —
        // see CrudActionService.afterRecordActionSuccess for why this is a
        // registered callback instead of a constructor dependency.
        this.action.registerAfterRecordActionSuccess(
            (action, targets) => this.updateListingAfterRecordAction(action, targets),
        );
        // same idiom — runFind() needs listing's pagination/search-filter/
        // view-option assembly before it can call the registered find handler,
        // and needs the quick-search filter reapplied after a successful load.
        this.action.registerFindInputPreparer((input) => this.prepareFindInput(input));
        this.action.registerAfterFindSuccess(() => {
            if (this.root.state.listing.getQuickSearchValue()) {
                this.applyQuickSearch();
            }
        });
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ SLOT FIELD █████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public getListingFieldSlotPortalKey(key: string): string {
        return `${this.root.CrudFieldSlotPortalKeyPrefixEnum.LISTING}${key}`;
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ FILE FIELD SLIDESHOW ███████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    /**
     * Opens the fullscreen image slideshow over one FILE column.
     */
    public openImageFileFieldSlideshow(
        row: Record<string, any>,
        finfo: CrudFieldInfoType,
    ): void {
        if (!finfo.file?.is_image || !finfo.slideshow) return;

        const rows = this.root.state.listing.listingDataSource().filteredData ?? [];
        const items: ImageSlideshowItemType[] = [];
        let startIndex = 0;

        for (const record of rows) {
            const thumb = this.root.utility.getFileFieldUrl(record, finfo, 'thumb');
            const src = this.root.utility.getFileFieldUrl(record, finfo, 'direct') ?? thumb;

            if (!src) continue;

            if (record === row) {
                startIndex = items.length;
            }

            items.push({
                src,
                thumb: thumb ?? src,
                alt: this.root.utility.getFileFieldMonogram(record, finfo),
            });
        }

        if (!items.length) return;

        // size is left undefined when the module did not set one, so the
        // slideshow applies its own FULL default rather than this file guessing
        //
        // ⚠ .catch() and not void: open() awaits an import() of the slideshow
        // chunk, which rejects offline or against a hash that a deploy has
        // moved. void leaves that as an unhandled rejection.
        this.imageSlideshowDialog
            .open({
                items,
                startIndex,
                size: finfo.slideshow.size,
                // already resolved against the module's PRINT action by the
                // field object, not re-checked here - @see FileSlideshowType.print
                showPrint: finfo.slideshow.print,
            })
            .catch((error) => this.root.log.error?.('image slideshow open failed', error));
    }

    // ████████████████████████████████████████████████████████████████████
    // ███ EXECUTION ██████████████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    public async submitListingSearchForm(): Promise<void> {
        if (
            !this.root.state.action.hasAdvanceSearch()
            && !this.root.state.action.hasViewOption()
        ) {
            return;
        }

        const formState = this.root.state.listing.listingSearchForm();

        if (formState.invalid()) {
            formState.errorSummary()[0]?.fieldTree().focusBoundControl();
            return;
        }

        if (this.root.state.listing.listingSearchFormProcessing()) return;

        this.root.state.listing.setListingSearchFormProcessing(true);

        try {
              const loaded = await this.action.runFind({
                SEARCH_FILTER_INPUT: this.searchFilter.searchFilterInputValues(),
                VIEW_OPTION_INPUT: this.viewOptionInputValues(),
                LIST_OPERATION_INPUT: {
                    current_page: 1,
                    listing_selected_rows: [],
                },
            });
            // close the end-side-bar when user data load finish
            if (loaded) {
                this.root.paLayout.state.setEndSideBarIsOpen(false);
            }
        } finally {
            this.root.state.listing.setListingSearchFormProcessing(false);
        }
    }
    
    // ████████████████████████████████████████████████████████████████████
    // ███ LISTING OPERATION ██████████████████████████████████████████████
    // ████████████████████████████████████████████████████████████████████
    /** Registered into CrudActionService.afterRecordActionSuccess — see this.action.registerAfterRecordActionSuccess() in the constructor above. */
    private async updateListingAfterRecordAction(
        action: FoundationActionEnum,
        targets: CrudRecordTargetInputType,
    ): Promise<void> {
        const activeField = this.root.state.activeField();
        const isMainField = this.root.state.isMainField();
        const deletedField = this.root.state.deletedField();
        const list = Array.isArray(targets) ? targets : [targets];
        const actionTimestamp = new Date().toISOString();

        /**
         * No conversion here any more. The three patchers below match rows on
         * the INDEX COLUMN — the same column the action was invoked with — so
         * the value passes straight through.
         *
         * A target with no index has nothing local to patch: either the row was
         * never loaded, or its index column is null and it could not have been
         * acted on in the first place.
         */
        for (const target of list) {
            if (target.index === null) {
                continue;
            }

            const recordKey = target.index;

            if (action === FoundationActionEnum.ACTIVE && activeField) {
                this.root.state.listing.patchListingData(recordKey, {
                    [activeField]: null,
                });
            }

            if (action === FoundationActionEnum.INACTIVE && activeField) {
                this.root.state.listing.patchListingData(recordKey, {
                    [activeField]: actionTimestamp,
                });
            }

            /**
             * Only one row may be main PER GROUP, and the api clears the
             * previously-main one itself — so the clicked row is set and every
             * other LOADED row in the SAME group is cleared in the same pass.
             * A marker column with no group relation field is table-wide.
             */
            if (action === FoundationActionEnum.MARK_AS_MAIN && isMainField) {
                this.root.state.listing.patchAllListingData(
                    recordKey,
                    { [isMainField]: actionTimestamp },
                    { [isMainField]: null },
                    this.root.state.isMainFieldRefGroupRelationField(),
                );
            }

            if (action === FoundationActionEnum.SOFT_DELETE && deletedField) {
                this.root.state.listing.patchListingData(recordKey, {
                    [deletedField]: actionTimestamp,
                });
            }

            if (action === FoundationActionEnum.RESTORE && deletedField) {
                this.root.state.listing.patchListingData(recordKey, {
                    [deletedField]: null,
                });
            }

            if (action === FoundationActionEnum.DELETE) {
                this.root.state.listing.removeListingData(recordKey);
            }
        }

        this.root.state.listing.setListingSelectedRowsValue([]);

        if (this.root.state.listing.shouldReloadListingAfterAction(action)) {
            await this.action.runFind({}, CrudDataLoadTypeEnum.ACTION);
        }
    }
    /**
     * The index of every selected row, or null if the selection is empty or
     * any row cannot be addressed.
     *
     * The all-or-nothing null is a BACKSTOP rather than a live path: a row with
     * no index gets no checkbox and is skipped by select-all, so it should
     * never reach here. Kept because refusing the whole action is the right
     * answer if one ever does — a bulk delete that half-matched is not
     * recoverable.
     */
    public getSelectedRecordIndexes(): string[] | null {
        const selectedRows = this.root.state.listing
            .getListingSelectedRowsValue<Record<string, any>>()
            .selected;
        const indexes = selectedRows.map((row) => {
            const index = this.root.state.getRecordIndexColumnValue(row)?.trim();

            return index || null;
        });

        if (indexes.length === 0 || indexes.some((index) => index === null)) {
            return null;
        }

        return [...new Set(indexes as string[])];
    }
    public isRecordSelected(row: any): boolean {
        return this.root.state.listing.getListingSelectedRowsValue().isSelected(row);
    }
    public isAllRowsSelected(): boolean {
        const { numRows, selectedCount } = this.root.state.listing.rowSelectionSummary();
        return numRows > 0 && selectedCount === numRows;
    }
    public isPartiallyRowsSelected(): boolean {
        const { numRows, selectedCount } = this.root.state.listing.rowSelectionSummary();
        return selectedCount > 0 && selectedCount < numRows;
    }
    public toggleAllRows(): void {
        if (!this.root.state.action.hasBulkAction()) return;

        if (this.isAllRowsSelected()) {
            this.root.state.listing.setListingSelectedRowsValue([]);
            return;
        }

        // only rows that can actually be acted on
        this.root.state.listing.setListingSelectedRowsValue([
            ...this.root.state.listing.indexedListingRows(),
        ]);
    }
    public toggleRowSelection(row: any): void {
        if (!this.root.state.action.hasBulkAction()) return;
        // backstop for a programmatic call - no checkbox is rendered for one
        if (!this.root.state.hasRecordIndex(row)) return;

        const selectedRows = this.root.state.listing.getListingSelectedRowsValue().selected;

        const nextSelectedRows = this.root.state.listing.getListingSelectedRowsValue().isSelected(row)
            ? selectedRows.filter((selectedRow) => selectedRow !== row)
            : [...selectedRows, row];

        this.root.state.listing.setListingSelectedRowsValue(nextSelectedRows);
    }
    public async onPageChange(event: AppPaginationEvent): Promise<boolean> {

        const findInput: Partial<CrudFindInputType> = {
            LIST_OPERATION_INPUT: {
                current_page: event.pageIndex,
                rows_per_page: event.pageSize,
            },
        }

        const loaded = await this.action.runFind(findInput, CrudDataLoadTypeEnum.ACTION);
        if (loaded) {
            /**
             * Page/page size change means current record selection is no longer fully visible
             * Clear it so old selected IDs are also removed from URL lsr
             */
            this.root.state.listing.setListingSelectedRowsValue([]);
        }

        return loaded;
    }
    public getLastPage(totalRecords: number, pageSize: number): number {
        if (!Number.isFinite(totalRecords) || totalRecords <= 0) {
            return 1;
        }

        if (!Number.isInteger(pageSize) || pageSize <= 0) {
            return 1;
        }

        return Math.max(1, Math.ceil(totalRecords / pageSize));
    }
    public normalizeFindInputAfterFind(
        input: CrudFindInputType,
        totalRecords: number
    ): CrudFindInputType {
        const lObj = input.LIST_OPERATION_INPUT ?? {};
        const currentPage = Number(lObj.current_page ?? 1);
        const pageSize = Number(lObj.rows_per_page);
        const lastPage = this.getLastPage(totalRecords, pageSize);

        if (currentPage <= lastPage) {
            return input;
        }

        return this.prepareFindInput({
            ...input,
            LIST_OPERATION_INPUT: {
                ...lObj,
                current_page: lastPage,
            }
        });
    }
    public dragAndDropColumn(event: CdkDragDrop<string[]>): void {
        if (!this.root.state.action.hasColumnPosition()) return;

        const selectableColumn = this.root.CrudListingAdditionalColumnsEnum.RECORD_SELECT;

        const draggableColumns = this.root.state.listing.getListingColumnPositionValue()
            .filter((column) => column !== selectableColumn);

        moveItemInArray(draggableColumns, event.previousIndex, event.currentIndex);

        this.root.state.listing.setListingColumnPositionValue([
            selectableColumn,
            ...draggableColumns,
        ]);
    }
    public dragAndDropRecord(event: CdkDragDrop<unknown>): void {
        if (event.previousIndex === event.currentIndex) return;

        // the row list holds only row handles; DOM order is unchanged at drop time
        const fromRow = event.item.data;
        const toRow = event.container.getSortedItems()[event.currentIndex]?.data;

        if (!fromRow || !toRow) return;

        void this.action.runRecordPosition(fromRow, toRow);
    }
    public applyQuickSearch(): void {
        if (!this.root.state.action.hasQuickSearch()) return;

        const dataSource = this.root.state.listing.listingDataSource();

        const formattedFields = this.root.state.listing.formattedListingFields();
        const allFields = formattedFields?.schema ?? {};

        dataSource.filterPredicate = (record: any, filter: string): boolean => {
            const searchTerms = String(filter ?? '').trim().toLowerCase();

            // Empty search => show all records
            if (!searchTerms) return true;

            const keys = Object.keys(allFields);
            for (let i = 0; i < keys.length; i++) {
                const fKey = keys[i];
                const fInfo = allFields[fKey];
                if (!fInfo) continue;

                const rawValue = record?.[fKey];
                const formattedValue = this.root.validation.formatCrudFieldValue(
                    rawValue,
                    fInfo,
                    record,
                    this.root.state.getCrudModuleContext(),
                );

                const cleanValue = String(formattedValue ?? '')
                    .replace(/<[^>]*>?/gm, '') // strip html if any
                    .toLowerCase();

                if (cleanValue.includes(searchTerms)) {
                    return true; // match found, stop early (same as .some())
                }
            }

            return false; // no fields matched
        };

        dataSource.filter = String(this.root.state.listing.getQuickSearchValue() ?? '')
            .trim()
            .toLowerCase();
    }
    public async setQuickSearchKeyword(event: Event): Promise<void> {
        if (!this.root.state.action.hasQuickSearch()) return;

        const value = (event.target as HTMLInputElement).value;

        // 1. Update the local variable
        this.root.state.listing.setQuickSearchValue(value.trim().toLowerCase());

        // 2. Apply the filter to the MatTableDataSource
        this.applyQuickSearch();
    }
    public async clearQuickSearchKeyword(searchInput: HTMLInputElement): Promise<void> {
        if (!this.root.state.action.hasQuickSearch()) return;

        this.root.state.listing.setQuickSearchValue(null);
        searchInput.value = '';

        const dataSource = this.root.state.listing.listingDataSource();
        if (dataSource) {
            dataSource.filter = '';
        }
    }
    public openListingSearchForm(): void {
        if (
            !this.root.state.action.hasAdvanceSearch()
            && !this.root.state.action.hasViewOption()
        ) {
            return;
        }

        if (this.root.paLayout) {
            this.root.paLayout.toogleEndSideBarAndSwitchTab(this.root.CrudEndSideBarTabEnum.FILTER)
        }
    }
    public prepareFindInput(input: Partial<CrudFindInputType> = {}): CrudFindInputType {
        const sfIn = input.SEARCH_FILTER_INPUT ?? this.searchFilter.searchFilterInputValues();
        const voIn = input.VIEW_OPTION_INPUT ?? this.viewOptionInputValues();
        const loIn = input.LIST_OPERATION_INPUT ?? {};
        let skip = input.SKIP ?? 0;

        // normalize current page and rows per page
        loIn.current_page = Number(loIn.current_page ?? this.root.state.listing.getCurrentPageValue());
        loIn.rows_per_page = Number(loIn.rows_per_page ?? this.root.state.listing.getRowsPerPageValue());

        // get rows per page options
        const rowsPerPageOptions = this.root.state.listing.getRowsPerPageOption();

        // check valid current page
        if (!Number.isInteger(loIn.current_page) || loIn.current_page <= 0) {
            loIn.current_page = 1;
        }

        // check valid rows per page
        if (
            !Number.isInteger(loIn.rows_per_page) ||
            loIn.rows_per_page <= 0 ||
            !rowsPerPageOptions.includes(loIn.rows_per_page)
        ) {
            loIn.rows_per_page = this.root.state.listing.getRowsPerPageDefault();
        }

        skip = this.root.state.listing.getPageSkipIndex(loIn.current_page, loIn.rows_per_page);

        // keep selected rows in the same normalized input lifecycle.
        // if not provided explicitly, use current state selection.
        loIn.listing_selected_rows = loIn.listing_selected_rows
            ?? this.root.state.listing.getListingSelectedRowsValue();

        // club all together as object with all validation process
        const out: CrudFindInputType = {
            SEARCH_FILTER_INPUT: sfIn,
            VIEW_OPTION_INPUT: voIn,
            LIST_OPERATION_INPUT: loIn,
            SKIP: skip,
        };

        return out;
    }

    /** Current view-option values, including defaults required by listing calls. */
    public viewOptionInputValues(): CrudViewOptionInputType {
        return this.root.uiInputValues(
            this.root.state.listing.viewOptionFieldObj(),
            false,
        ) as CrudViewOptionInputType;
    }
}
