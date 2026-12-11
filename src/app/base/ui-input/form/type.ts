// file: src/app/base/ui-input/form/type.ts
import type { SchemaPathTree } from '@angular/forms/signals';
import type { ScrollStrategy } from '@angular/cdk/overlay';
import type {
    FileAccessUrlType,
    FileAdvanceType,
    FileMediaDimensionResultType,
    FileSlideshowType,
} from '@base/ui-input/file/type';
import type {
    UiInputOptionItemType,
    UiInputOptionRecordType,
    UiInputOptionGroupItemType,
    UiInputOptionGroupType,
    UiInputOptionSourceType,
    UiInputOptionType,
    UiInputOptionLoaderType,
    UiInputOptionTemplateType,
} from '@base/ui-input/type';
export type {
    UiInputOptionItemType,
    UiInputOptionRecordType,
    UiInputOptionGroupItemType,
    UiInputOptionGroupType,
    UiInputOptionSourceType,
    UiInputOptionType,
    UiInputOptionLoaderType,
    UiInputOptionTemplateType,
};
import type {
    UiInputAutosuggestCustomAddType,
    UiInputAutosuggestOptionItemType,
    UiInputAutosuggestOptionRecordType,
    UiInputAutosuggestOptionGroupItemType,
    UiInputAutosuggestOptionGroupType,
    UiInputAutosuggestResultType,
} from '@base/ui-input/autosuggest/type';
import type {
    UiInputDatetimeEventType,
    UiInputDatetimeFilterType,
    UiInputDatetimeValueType,
} from '@base/ui-input/datetime/type';
import type {
    UiInputDatetimePickerModeEnum,
    UiInputDatetimeStartViewEnum,
} from '@base/ui-input/datetime/enum';
import type { UiInputFlagModeType } from '@base/ui-input/flag/type';
import { UiInputTypeEnum, UiInputValidationEnum } from './enum';

// PER-CONTROL CONFIGURATION BAGS ---------------------------------------

export interface UiInputSelectType {
    clearable?: boolean;
    max_selection?: number;
    select_all?: boolean;
    chips?: boolean;
    searchable?: boolean;
}

export interface UiInputRadioType {
    columns?: number;
    clearable?: boolean;
}

export interface UiInputTextareaType {
    min_rows?: number;
    max_rows?: number;
}

export interface UiInputCheckboxType {
    columns?: number;
    select_all?: boolean;
    max_selection?: number;
}

export type UiInputAutosuggestOnCustomAddType = (
    event: UiInputAutosuggestCustomAddType,
    fkey: string,
    finfo: any,
) => void | any | Promise<void | any>;

export interface UiInputAutosuggestType {
    min_length?: number;
    debounce?: number;
    require_selection?: boolean;
    max_selection?: number;
    custom_value?: boolean;
    on_custom_add?: UiInputAutosuggestOnCustomAddType;
}

export type UiInputFileShapeType = FileAccessUrlType;
export type UiInputSlideshowType = FileSlideshowType;
export type UiInputAdvanceType = FileAdvanceType;

export interface UiInputFileType {
    is_image?: boolean;
    monogram_field?: string;
    multiple?: boolean;
    advance?: boolean | UiInputAdvanceType;
}

export interface UiInputRangeType {
    from: string;
    to: string;
}

export interface UiInputDatetimeType {
    readonly_input?: boolean;
    clearable?: boolean;
    range_separator?: string;
    filter?: UiInputDatetimeFilterType;

    picker_mode?: UiInputDatetimePickerModeEnum;
    start_view?: UiInputDatetimeStartViewEnum;
    start_at?: UiInputDatetimeValueType;
    end_at?: UiInputDatetimeValueType;

    show_calendar_weeks?: boolean;
    year_only?: boolean;
    multiyear_only?: boolean;
    first_day_of_week?: number;
    hide_other_months?: boolean;

    hour12_timer?: boolean;
    show_seconds_timer?: boolean;
    step_hour?: number;
    step_minute?: number;
    step_second?: number;

    opened?: boolean;
    backdrop_class?: string | string[];
    panel_class?: string | string[];
    scroll_strategy?: ScrollStrategy;

    on_input?: (
        event: UiInputDatetimeEventType,
        fkey: string,
        finfo: UiInputInfoType,
    ) => void;
    on_before_open?: (fkey: string, finfo: UiInputInfoType) => void;
    on_after_open?: (fkey: string, finfo: UiInputInfoType) => void;
    on_after_close?: (fkey: string, finfo: UiInputInfoType) => void;
    on_year_selected?: (value: Date, fkey: string, finfo: UiInputInfoType) => void;
    on_month_selected?: (value: Date, fkey: string, finfo: UiInputInfoType) => void;
    on_date_selected?: (value: Date, fkey: string, finfo: UiInputInfoType) => void;
}

export interface UiInputFlagLabelType {
    is_null: string;
    is_datetime: string;
}

export interface UiInputFlagType {
    label?: UiInputFlagLabelType;
    clearable?: boolean;
    mode?: UiInputFlagModeType;
    /** show label only; on = current date-time, no picker */
    label_only?: boolean;
}

export interface UiInputSliderType {
    min?: number;
    max?: number;
    step?: number;
}

export interface UiInputNumType {
    min?: number;
    max?: number;
    step?: number | string;
}

export interface UiInputColorType {
    clearable?: boolean;
}

export interface UiInputPasswordType {
    toggle_visibility?: boolean;
}

// VALIDATION -----------------------------------------------------------

export interface UiInputValidationResultType {
    valid: boolean;
    value: any;
    errors: string[];
}

export interface UiInputValidationInfoType {
    message: string;
    value:
        | any
        | ((
              value: any,
              finfo: UiInputInfoType,
              record: any,
          ) => UiInputValidationResultType);
}

export type UiInputValidationType = Partial<
    Record<UiInputValidationEnum, UiInputValidationInfoType>
>;

// DEPENDENCIES & DYNAMIC CHANGE ----------------------------------------

export interface UiInputValueDependencyResultType<TValue = unknown> {
    dependentFieldValue: TValue;
    disabledByDependency?: boolean;
}

export type UiInputValueDependencyType<TValue = unknown> = (
    uiInputObj: Record<string, UiInputInfoType>,
) => UiInputValueDependencyResultType<TValue>;

export interface UiInputOnChangeContextType {
    value: any;
    previousValue: any;
    fkey: string;
    finfo: UiInputInfoType;
    uiInputObj: Record<string, UiInputInfoType>;

    /** Set one dependent field's value. Its on_change is opt-in to prevent cycles. */
    setDependentFieldValue: (
        targetField: string,
        value: any,
        options?: { emitChange?: boolean },
    ) => void;

    /** Patch any declaration on a dependent field, not only its value. */
    patchDependentFieldInfo: (
        targetField: string,
        changes: Partial<UiInputInfoType>,
    ) => void;
}

export type UiInputValueLoaderResultType =
    | Record<string | number, any>
    | Map<string | number, any>
    | null
    | undefined;

export type UiInputValueLoaderType = (
    value: any,
    context?: any,
) => any;

// CANONICAL FORM FIELD DECLARATIONS ------------------------------------

export interface UiInputBaseInfoType {
    label: string;
    type: UiInputTypeEnum;
    hide_label?: boolean;
    format_val?: (v: any, fi: any, r?: any) => any;
    colspan?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
    default?: any;
    skip?: boolean;
    slot?: boolean | string;
    mat_icon_prepend?: string;
    mat_icon_append?: string;
    option?: UiInputOptionType;
    template?: UiInputOptionTemplateType;
    apply_enc?: boolean;
    fr_field?: string;
}

export interface UiInputInfoType extends UiInputBaseInfoType {
    value?: any;
    placeholder?: string;
    hint?: string;
    disabled?: boolean | ((record?: any) => boolean);
    validation?: UiInputValidationType;
    on_change?: (context: UiInputOnChangeContextType) => void | Promise<void>;
    value_dependency?: UiInputValueDependencyType;
    url_matrix_param?: string | null;
    url_matrix_param_silent?: boolean;
    normalize_val?: (
        v: any,
        fi: any,
        r: Record<string, any>,
        mode?: any,
    ) => any;
    value_loader?: UiInputValueLoaderType;
    option_loader?: UiInputOptionLoaderType<any>;
    option_default?: [] | Record<string, string | number | boolean> | null;
    step?: number | string;

    // Per-control bags
    select?: UiInputSelectType;
    radio?: UiInputRadioType;
    textarea?: UiInputTextareaType;
    checkbox?: UiInputCheckboxType;
    autosuggest?: UiInputAutosuggestType;
    file?: UiInputFileType;
    slideshow?: UiInputSlideshowType;
    range_field?: UiInputRangeType;
    datetime?: UiInputDatetimeType;
    flag?: UiInputFlagType;
    slider?: UiInputSliderType;
    number?: UiInputNumType;
    color?: UiInputColorType;
    password?: UiInputPasswordType;
}

export type UiInputObjType = Record<string, UiInputInfoType>;
export type UiInputObjInputType =
    | UiInputObjType
    | UiInputObjType[]
    | null
    | undefined;

export type UiInputMediaDimensionValidationResult = FileMediaDimensionResultType;

export type UiInputValueAngularValidatorLookUpType = Record<
    UiInputValidationEnum,
    <T>(
        sp: SchemaPathTree<T>,
        f: string,
        validationType: UiInputValidationEnum,
        rule: UiInputValidationInfoType,
        fi: UiInputInfoType,
    ) => any
>;
