// file: src/app/base/crud/type.ts
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { UiInputTypeEnum, UiInputValidationEnum } from '@base/ui-input/form/enum';

export enum CrudListOperationFieldsEnum {
    QUICK_SEARCH = 'quick_search',
    LISTING_COLUMN_POSITION = 'listing_column_position',
    ROWS_PER_PAGE = 'rows_per_page',
    CURRENT_PAGE = 'current_page',
    LISTING_SELECTED_ROWS = 'listing_selected_rows',
}

export enum CrudViewOptionFieldsEnum {
    DISPLAY_FIELDS = 'display_fields',
    SORT_FIELDS = 'sort_fields',
    SORT_DIRECTION = 'sort_direction',
}

export enum CrudUiInputSlotPortalKeyPrefixEnum {
    LISTING = 'listing.',
    MUTATION = 'mutation.',
    FILTER = 'filter.',
}
export { CrudUiInputSlotPortalKeyPrefixEnum as CrudFieldSlotPortalKeyPrefixEnum };

export {
    UiInputTypeEnum as CrudUiInputTypeEnum,
    UiInputTypeEnum as CrudFieldUiTypeEnum,
    UiInputValidationEnum as CrudUiInputValidationEnum,
    UiInputValidationEnum as CrudFieldValidationEnum,
};

export enum CrudUrlFieldFlagValueEnum {
    NULL = 'false',
    NOT_NULL = 'true',
}

export enum CrudListingAdditionalColumnsEnum {
    RECORD_SELECT = 'rs',
    RECORD_ACTION = 'ra',
    RECORD_POSITION = 'rp', // render-only drag handle, never stored in `lcp`
}

export enum CrudListingItemPerPageOptionEnum {
    FIVE = 5,
    TEN = 10,
    FIFTEEN = 15,
    TWENTY = 20,
    TWENTY_FIVE = 25,
    THIRTY = 30,
    FIFTY = 50,
    SEVENTY = 70,
    ONE_HUNDRED = 100,
    ONE_HUNDRED_FIFTY = 150,
    TWO_HUNDRED = 200,
}

/**
 * ctos = client to server
 * - incoming value may be encrypted
 * - decrypt first
 * - normalize to raw value
 *
 * stoc = server to client
 * - incoming value is raw DB/server value
 * - normalize first
 * - encrypt before sending to client
 */
export enum CrudFieldNormalizeModeEnum {
    CTOS = 'ctos',
    STOC = 'stoc',
}

export enum CrudDataLoadTypeEnum {
    INITIAL = 'initial',
    ACTION = 'action',
}

export enum CrudActionUiLayoutEnum {
    BOTTOM_SHEET = 'bottom_sheet',
    DIALOG = 'dialog',
    END_SIDE_BAR = 'end_side_bar',
    END_DRAWER = 'end_drawer',
    PAGE = 'page',
}

export enum CrudEndSideBarTabEnum {
    MUTATION = 'crud-mutation-tab',
    VIEW = 'crud-view-tab',
    FILTER = 'crud-filter-tab',
}

export enum CrudListingSearchFormGroupKeyEnum {
    VIEW_OPTION = 'view_option',
    SEARCH_FILTER = 'search_filter',
};