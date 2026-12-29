// file: src/app/base/crud/type.ts
import { Signal, WritableSignal } from "@angular/core";
import { FileAccessUrlType, FileAdvanceType, FileMediaDimensionResultType, FileSlideshowType } from '@base/ui-input/file/type';
import type { ScrollStrategy } from "@angular/cdk/overlay";
import { CrudDataLoadTypeEnum, CrudFieldUiTypeEnum, CrudFieldValidationEnum, CrudListOperationFieldsEnum, CrudViewOptionFieldsEnum, CrudFieldNormalizeModeEnum } from "@base/crud/enum";
import { Portal } from "@angular/cdk/portal";
import { FieldTree, SchemaPathTree } from "@angular/forms/signals";
import type {
    UiInputBaseInfoType,
    UiInputInfoType,
    UiInputObjType,
    UiInputObjInputType,
    UiInputOnChangeContextType,
    UiInputValueDependencyResultType,
    UiInputValueDependencyType,
    UiInputValidationType,
    UiInputValidationResultType,
    UiInputValidationInfoType,
    UiInputSelectType,
    UiInputRadioType,
    UiInputTextareaType,
    UiInputCheckboxType,
    UiInputAutosuggestType,
    UiInputFileType,
    UiInputSlideshowType,
    UiInputAdvanceType,
    UiInputRangeType,
    UiInputDatetimeType,
    UiInputFlagType,
    UiInputFlagLabelType,
    UiInputSliderType,
    UiInputNumType,
    UiInputColorType,
    UiInputPasswordType,
    UiInputValueLoaderResultType,
    UiInputValueLoaderType,
    UiInputOptionSourceType,
    UiInputOptionType,
} from '@base/ui-input/form/type';
import {
    UiInputAutosuggestCustomAddType,
    UiInputAutosuggestOptionGroupItemType,
    UiInputAutosuggestOptionGroupType,
    UiInputAutosuggestOptionItemType,
    UiInputAutosuggestOptionRecordType,
    UiInputAutosuggestResultType,
} from "@base/ui-input/autosuggest/type";
import type {
    UiInputDatetimeEventType,
    UiInputDatetimeFilterType,
    UiInputDatetimeValueType,
} from "@base/ui-input/datetime/type";
import {
    UiInputDatetimePickerModeEnum,
    UiInputDatetimeStartViewEnum,
} from "@base/ui-input/datetime/enum";
import type { UiInputFlagModeType } from "@base/ui-input/flag/type";
import type { UiInputOptionLoaderType } from "@base/ui-input/type";
import type { FoundationModuleRouteType } from "@libs/foundation/module/type";
import { FoundationActionEnum } from "@libs/foundation/action/enum";
import type { UrlTree } from "@angular/router";

export type CrudStateUiInputUpdaterType = (key: string, patch: Partial<CrudUiInputInfoType>) => void;

export type CrudFieldValueFormatterType = (
    v: any,
    fi: CrudFieldInfoType,
    r: Record<string, any>,
) => any;
export type CrudFieldValueFormatterLookUpType = Record<
    CrudFieldUiTypeEnum, 
    CrudFieldValueFormatterType
>;
export type CrudUiInputValueNormalizerLookUpType = Record<
    CrudFieldUiTypeEnum, 
    (v: any, fi: CrudUiInputInfoType, r: Record<string, any>, mode: CrudFieldNormalizeModeEnum) => any
>;
export type CrudUiInputValueValidatorLookUpType = Record<
    CrudFieldValidationEnum, 
    (v: any, finfo: CrudUiInputInfoType, r?: Record<string, any>) => any
>;
export type CrudUiInputValueAngularValidatorLookUpType = Record<
    CrudFieldValidationEnum, 
    <T>(
        sp: SchemaPathTree<T>,
        f: string,
        validationType: CrudFieldValidationEnum,
        rule: CrudFieldValidationInfoType,
        fi: CrudUiInputInfoType
    ) => any
>;





/** flat option bag: key => label. The shape most fields hold */
export type CrudFieldOptionRecordType = Record<string, string | number | boolean>;

/**
 * ONE option group: its heading data plus the options under it.
 * Same shape CrudFieldAutosuggestOptionGroupItemType uses, deliberately, so a
 * grouped SELECT and a grouped AUTOSUGGEST read the same way.
 */
export interface CrudFieldOptionGroupItemType {
    /** unique identifier for this group */
    key?: string | number;

    /** heading text, or an i18n key */
    label: string;

    /** material icon name for the heading, optional */
    icon?: string;

    /** the options in this group */
    option: CrudFieldOptionRecordType;
}

/** MANY groups: group key => group. Rendered as <mat-optgroup> */
export type CrudFieldOptionGroupType = Record<string, CrudFieldOptionGroupItemType>;

/**
 * The option DATA, in every shape a field may hold it.
 *
 * This is what every READER works with - validation, the url round trip, the
 * listing formatters, the templates. Nothing downstream ever meets the signal
 * form below, because CrudUtility.resolveOption() unwraps it at the entry of
 * every helper that consumes it.
 */
export type CrudFieldOptionSourceType = UiInputOptionSourceType;
export type CrudFieldOptionType = UiInputOptionType;

/** Every result shape accepted from the universal option loader. */
export type CrudFieldOptionLoaderResultType =
    | CrudFieldOptionSourceType
    | UiInputAutosuggestResultType;

/** CRUD name for the loader contract shared by every option-based control. */
export type CrudFieldOptionLoaderType = UiInputOptionLoaderType<CrudFieldOptionLoaderResultType>;

export interface CrudFieldSwitchOptionType extends Record<string, string | number | boolean> {
    // need to match CrudFieldOptionSourceType
    on: string | number | boolean,
    off: string | number | boolean,
}

/**
 * What valueLoader resolves to: option key => label, or key => the whole option row.
 *
 * The label form is deliberately the same shape [option] already holds, so CRUD merges
 * it straight in and every field type that reads [option] benefits without knowing
 * about it.
 *
 * The row form is for AUTOSUGGEST, which names its values itself: answer with the item
 * and <ui-input-autosuggest-component> also files it in its panel cache, so a value the
 * form opened on becomes a real suggestion again the moment it is deselected - with no
 * second request. Only that form can, because template.option() draws the row and a
 * bare label is not a row.
 */
export type CrudFieldValueLoaderResultType = Record<
    string | number,
    string | number | boolean | UiInputAutosuggestOptionItemType
>;

/**
 * valueLoader: (value, finfo) => option
 * Loads the label(s) for a value the field was handed but cannot name.
 *
 * The problem it solves: a filter restored from the URL carries ";region=3" and
 * nothing else - no record, no relation, no label - so the control would show the
 * raw key. This is asked to name it, and the answer is stamped into [option].
 *
 * Returns several keys at once if it likes. May be sync: a static map needs no request.
 *
 * NOT consulted when the key can already be named - [option] holds it, or fr_field
 * named it off a loaded record - so it costs nothing behind a static option bag.
 *
 * [value] is ALWAYS an ARRAY, holding the keys that still need naming and nothing
 * else - one key long for AUTOSUGGEST, as many as the chips for MULTIAUTOSUGGEST. So
 * one `id IN (…)` serves both, and switching a field between those types is not a
 * change to its loader.
 */
export type CrudFieldValueLoaderType = (
    value: any[],
) => CrudFieldValueLoaderResultType | Promise<CrudFieldValueLoaderResultType>;

export type CrudUiInputValueDependencyResultType<TValue = unknown> = UiInputValueDependencyResultType<TValue>;
export type CrudFieldValueDependencyResultType<TValue = unknown> = UiInputValueDependencyResultType<TValue>;

export type CrudFieldValueDependencyType<TValue = unknown> = (
    uiInputObj: CrudFieldObj,
) => CrudFieldValueDependencyResultType<TValue>;

export type CrudUiInputOnChangeContextType = UiInputOnChangeContextType;
export type CrudFieldOnChangeContextType = UiInputOnChangeContextType;

/**
 * █████████████████████████████████████████████████████████████████████
 * █ SELECT ████████████████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████████████
 * Used when [type = SELECT | MULTISELECT | BUTTON_SELECT | BUTTON_MULTISELECT]. Unlike
 * AUTOSUGGEST the options ARE held by the field, in [option] - everything below is only
 * about selection behaviour.
 *
 * CRUD does not draw this control either: <ui-input-select-component> does, and it is
 * standalone. Every key here is optional and every default matches the control's own,
 * so a field that declares no `select:` bag at all behaves exactly as it did before.
 */
export type CrudUiInputSelectType = UiInputSelectType;
export type CrudFieldSelectType = CrudUiInputSelectType;

export type CrudUiInputRadioType = UiInputRadioType;
export type CrudFieldRadioType = CrudUiInputRadioType;

export type CrudUiInputTextareaType = UiInputTextareaType;
export type CrudFieldTextareaType = CrudUiInputTextareaType;

export type CrudUiInputCheckboxType = UiInputCheckboxType;
export type CrudFieldCheckboxType = CrudUiInputCheckboxType;

/**
 * █████████████████████████████████████████████████████████████████████
 * █ AUTOSUGGEST ███████████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████████████
 * Used only when [type = AUTOSUGGEST]. The options are NOT held by the field:
 * they are fetched while the user types.
 *
 * CRUD does not draw this control - <ui-input-autosuggest-component> does, and it is
 * standalone: usable with no CRUD anywhere. So the shapes below are ALIASES of its
 * own, not copies. One definition, and a loader written for a hand-built form drops
 * into a CRUD field object unchanged.
 */

/** ONE option row: { label, …anything else template.option() wants } */
export type CrudFieldAutosuggestOptionItemType = UiInputAutosuggestOptionItemType;

/** MANY option rows: option key => item. This is what a flat loader returns */
export type CrudFieldAutosuggestOptionRecordType = UiInputAutosuggestOptionRecordType;

/** ONE group: its own heading data, plus the rows underneath it */
export type CrudFieldAutosuggestOptionGroupItemType = UiInputAutosuggestOptionGroupItemType;

/** MANY groups: group key => group. This is what a grouped loader returns */
export type CrudFieldAutosuggestOptionGroupType = UiInputAutosuggestOptionGroupType;

/**
 * what a loader resolves to.
 *
 * The Map arm is not decoration: a plain object with numeric keys iterates them
 * ASCENDING, so { 42:…, 7:… } comes back 7, 42 and a ranked search result loses
 * its ranking. Return a Map whenever the keys are numeric AND order carries meaning.
 */
export type CrudFieldAutosuggestResultType = UiInputAutosuggestResultType;

/** @see UiInputAutosuggestCustomAddType */
export type CrudFieldAutosuggestCustomAddType = UiInputAutosuggestCustomAddType;

/**
 * on_custom_add: (event, fkey, finfo) => nothing, or a value_loader answer
 *
 * Named like the loaders beside it, so a module declares it as one arrow property.
 */
export type CrudFieldAutosuggestOnCustomAddType = (
    event: CrudFieldAutosuggestCustomAddType,
    fkey: string,
    finfo: CrudUiInputInfoType,
) => void
    | CrudFieldValueLoaderResultType
    | Promise<void | CrudFieldValueLoaderResultType>;

export type CrudUiInputAutosuggestType = UiInputAutosuggestType;
export type CrudFieldAutosuggestType = CrudUiInputAutosuggestType;

/**
 * Markup builders for a field's option list. Both members return a real HTML
 * string EVERY time - there is no fallback behind them and no per-row branch in
 * the loop, so returning '' renders an empty row and that is the template's bug,
 * not the control's.
 *
 * Rendered through Angular's sanitizer: style with class (tailwind works), NOT
 * with a style attribute; <script>, <style>, <svg> and on* handlers are stripped.
 * The template interpolates api data, so the template owns its own escaping.
 */
export interface CrudFieldTemplateType {
    /**
     * option: (item, key, finfo?) => string
     * One option row.
     *  - AUTOSUGGEST : item is CrudFieldAutosuggestOptionItemType, key is the result key
     *  - SELECT / MULTISELECT (option as Record) : item is the label, key is the option key
     *  - SELECT / MULTISELECT (option as Array)  : item is the entry, key is its index
     */
    option: (item: any, key: any, finfo?: any) => string;

    /**
     * group: (group, key, finfo?) => string
     * One group heading, receiving CrudFieldAutosuggestOptionGroupItemType. Its
     * PRESENCE is what declares the result grouped - nothing sniffs the payload
     * shape. Set it only when the loader returns group key => group.
     */
    group?: (group: any, key: any, finfo?: any) => string;
}
export type CrudUiInputValidationResultType = UiInputValidationResultType;
export type CrudFieldValidationResultType = UiInputValidationResultType;
export type CrudUiInputValidationInfoType = UiInputValidationInfoType;
export type CrudFieldValidationInfoType = UiInputValidationInfoType;
export type CrudUiInputValidationType = UiInputValidationType;
export type CrudFieldValidationType = UiInputValidationType;
export type CrudMediaDimensionValidationResult = FileMediaDimensionResultType;

export type CrudFieldFlagLabelType = UiInputFlagLabelType;
export type CrudUiInputFlagType = UiInputFlagType;
export type CrudFieldFlagType = UiInputFlagType;

export type CrudFieldFileShapeType = FileAccessUrlType;
export type CrudUiInputFileType = UiInputFileType;
export type CrudFieldFileType = UiInputFileType;
export type CrudUiInputSlideshowType = UiInputSlideshowType;
export type CrudFieldSlideshowType = UiInputSlideshowType;
export type CrudUiInputAdvanceType = UiInputAdvanceType;
export type CrudFieldAdvanceType = UiInputAdvanceType;

export type CrudUiInputRangeType = UiInputRangeType;
export type CrudFieldRangeType = UiInputRangeType;

export type CrudUiInputDatetimeType = UiInputDatetimeType;
export type CrudFieldDatetimeType = UiInputDatetimeType;

export type CrudUiInputSliderType = UiInputSliderType;
export type CrudUiInputNumType = UiInputNumType;
export type CrudUiInputColorType = UiInputColorType;
export type CrudUiInputPasswordType = UiInputPasswordType;

export interface CrudFieldInfoType {
    /**
     * label: string;
     * Field label to show in UI
     *
     * ALWAYS a real i18n key - this is the field's NAME, not just the text drawn
     * next to its value. `formatListingFieldObj` feeds it to the Display Fields
     * picker, the Sort Fields picker, the column header and the Column Position
     * picker, none of which have anything else to print. A blank label leaves
     * those toggles unnamed, which is why suppressing the DRAWN label is a
     * separate switch - see `hide_label`.
     */
    label: string;

    /**
     * hide_label: boolean
     * Draw the VALUE only - the framework skips the label text it would
     * otherwise put around this field. `label` stays a real key and keeps
     * naming the field everywhere it is an identifier (Display Fields / Sort
     * Fields / Column Position pickers, column header).
     *
     * Honoured where the framework draws a label around a value:
     * - listing sub - the "Label:" prefix in front of the value is dropped;
     * - view record - an ordinary field drops its <h4> (an icon with no label
     *   keeps it, icon-only), and a NONE field draws a <mat-divider> instead of
     *   its heading.
     *
     * Use it where the column header, an icon, or the value itself already says
     * what the field is - a listing `slot` sub that prints its own line is the
     * usual case (ApiAuth.is_main: a star plus the FLAG's own "Since <date>").
     *
     * ⚠ NOT the same as a blank `flag.label.is_datetime`: that one level down is
     * pure text with no picker reading it, so '' stays the spelling there.
     */
    hide_label?: boolean;

    /**
     * type: CrudFieldUiTypeEnum;
     * This is used to show value of the field.
     * This types are based on UI component types. 
     * 
     * If [type = NONE], then will be consideed as fieldset or header and will generate header/label of layout 
     */
    type: CrudFieldUiTypeEnum,

    /**
     * mat_icon_prepend: string
     * Show material icon at the end of the filed
     */
    mat_icon_prepend?: string;

    /**
     * mat_icon_append: string
     * Show material icon at the end of the field.
     */
    mat_icon_append?: string;

    /**
     * slot: boolean | string
     * If set to true, then slot name will be used as per field name prefixed as per type.
     * Otherwise provided string will be used as slot name.
     * Possible prefix types: CrudSlotFieldPortalKeyPrefixEnum
     */
    slot?: boolean | string;

    /**
     * select_option: CrudFieldOptionType 
     * if [type = select | checkbo | radio kind of], it is static data and with speific type this filed is required to show value of that select option. 
     * This attribute requird to set if OPTION_RANGE validation is used in form validation attribute, and possible values for this option should be provided in this attribute.
     * if [type = switch] then option type must be CrudFieldSwitchOptionType
     */
    option?: CrudFieldOptionType;

    /**
     * template: CrudFieldTemplateType
     * Custom markup for the option rows / group headings of this field.
     * REQUIRED when [type = AUTOSUGGEST] - that control has no built-in row
     * rendering at all, so a missing template is a TypeError on first render.
     * Optional everywhere else, where a field with no template keeps the plain
     * "{{ value | transloco }}" row.
     */
    template?: CrudFieldTemplateType;

    /**
     * fr_field: string
     * if [type = select | checkbo | radio kind of], then this filed will be checked to see if it has data from foreign relation. Then this filed is required to show value of that select option.
     * pass the field relation name here such as [fr_user.id] or [fr_user.fr_device.id] etc
     *
     * if [type = FILE], it names the relation holding the upload ACCESS-URL
     * OBJECT rather than a label - e.g. [file_profile_photo_url]. What that
     * object looks like inside is CRUD_FIELD_FILE_SHAPE.
     */
    fr_field?: string;

    /** FLAG labels and editable-control options. */
    flag?: CrudFieldFlagType;

    /** FILE url shape and monogram fallback, used by the image cell. */
    file?: CrudFieldFileType;

    /**
     * slideshow: CrudFieldSlideshowType
     * OPT-IN by PRESENCE, and absent by default - same stance [file.is_image]
     * takes: a picture is a picture until a module says otherwise. Declaring the
     * object turns the listing's image cell into a <button> that opens the
     * fullscreen image-slideshow over every VISIBLE row's image in this column,
     * starting on the row clicked. Visible means
     * listingDataSource().filteredData, so an active quick search narrows the
     * slideshow the same way it narrows the table.
     *
     * `slideshow: {}` is on at the default size; absent is off, and the cell
     * stays a plain picture.
     *
     * ⚠ read only when [file.is_image] is true - a download cell already does
     * the useful thing with a click. It sits beside [file] rather than inside it
     * because it configures the VIEWER, not the url the cell resolves.
     *
     * The slide draws the DIRECT variant with a THUMB fallback, the strip draws
     * THUMB. Both live inside the object [fr_field] already points at, so this
     * needs NO extra row selection.
     *
     * ONE declaration, THREE readers, and only the GROUP differs. In an UPLOAD
     * field object the same object is handed STRAIGHT to the FILE form control
     * (CRUD_FT_FILE passes it through untouched), which opens a one-item viewer
     * over its own existing-file preview - there is no row group to gather, and
     * so no crud opener for that half at all.
     *
     * In a VIEW field object the group is the ONE record on screen. ⚠ that half
     * needs its own opener rather than the listing's: the listing one gathers
     * listingDataSource().filteredData, and a PAGE-layout view never loads the
     * listing at all (shouldLoadListingOnRouteEnter() is false), so the group
     * would be permanently empty on exactly the layout with the largest picture.
     * @see CrudListingService.openImageFileFieldSlideshow
     * @see UiInputFileRegularService.openSlideshow
     * @see CrudViewService.openImageFileFieldSlideshow
     */
    slideshow?: CrudFieldSlideshowType;

    /**
     * range_field: CrudFieldRangeType
     * Used when [type = RANGE | DATETIME_RANGE].
     * Names the two sibling field keys this one control writes into.
     * Both keys keep their own url_matrix_param, validation and value, so the URL
     * and the API still see two independent fields. The key that is not rendering
     * the control must set [skip: true] so it does not draw a second control.
     */
    range_field?: CrudFieldRangeType,

    /**
     * default: any
     * Default value for field, this is used when creating new record or display some value when fields value is not set.
     */
    default?: any;

    /**
     * apply_enc: boolean;
     * If set to true then this filed will be encrypted using set algorithm before it is sent to UI.
     */
    apply_enc?: boolean;

    /**
     * skip: boolean;
     * If set to true field will be ignored and processed none, no effect on UI
     * This is used when some fileds are used for internally while in UI it has no effect or combined effect or dependent effect or etc
     */
    skip?: boolean;

    /** Optional final display formatter shared by listing and read-only views. */
    format_val?: CrudFieldValueFormatterType;

    /** Responsive grid column count for editable and read-only field layouts. */
    colspan?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
}
export interface CrudListingFieldInfoType extends CrudFieldInfoType {
    /**
     * sort: boolean
     * if [type = none] then this filed will be ignored 
     */
    sort: boolean;

    /**
     * sub: Record<string, CrudListingFieldInfoType>;
     * If field has [slot: true] then sub will be ingored and full control will be given to slot.
     */
    sub?: Record<string, Omit<CrudListingFieldInfoType, 'sub'>>;    
}
export interface CrudUiInputInfoType extends UiInputInfoType, CrudFieldInfoType {
    format_val?: CrudFieldValueFormatterType;
    template?: CrudFieldTemplateType;
}

export interface CrudStateListingFieldObjType {
    [key: string]: CrudListingFieldInfoType;
}
export interface CrudListingFormattedFieldObjType {
    schema: Record<string, any>;     // field_key => field_info (only for fields with type != none)
    labels: Record<string, string>;  // field_key => label (only for fields with type != none)
    sortable: Record<string, string> // field_key => label (only if sort: true and type != none)
    columns: Record<string, string>; // field_key => column name in schema (only first level of fields are considered as column, nested fields are ignored)
}
export interface CrudStateUiInputObjType {
    [key: string]: CrudUiInputInfoType;
}
/** Fields required to read and render one record without form-only metadata. */
export type CrudStateRecordFieldObjType = Record<string, CrudFieldInfoType>;
export type CrudStateViewFieldObjType = CrudStateRecordFieldObjType;
export type CrudStateSearchFilterFieldObjType = CrudStateUiInputObjType;
export interface CrudStateMutationUiInputObjType extends CrudStateUiInputObjType {
}
export type CrudStateMutationFieldObjType = CrudStateMutationUiInputObjType;
export type CrudStateViewOptionFieldObjType = Partial<Record<CrudViewOptionFieldsEnum, CrudUiInputInfoType>> & {
    view_option: CrudUiInputInfoType; // this is just a label field
};
export type CrudStateListOperationFieldObjType = Record<CrudListOperationFieldsEnum, CrudUiInputInfoType>;
export type CrudStateListingSearchFieldObjType = CrudStateUiInputObjType;

/**
 * Options bag for {@link CrudService.setFieldObj}. Every key is optional so a
 * module wires only the concerns it actually has (an upload-only module skips
 * mutation, a mutation-only module skips upload, etc.) - each key is applied
 * only when present, nothing is cleared when a key is left out.
 */
export interface CrudSetFieldObjType {
    listing?: CrudStateListingFieldObjType;
    searchFilter?: CrudStateSearchFilterFieldObjType;
    mutation?: CrudStateMutationFieldObjType;
    upload?: CrudStateMutationFieldObjType;
    multiUpload?: CrudStateMutationFieldObjType;
    view?: CrudStateViewFieldObjType;
    listOperation?: CrudStateListOperationFieldObjType;
    viewOption?: CrudStateViewOptionFieldObjType;
}




export interface CrudStateListingDataType {
    [key: string]: any;
}

export interface CrudModuleContextType {
    primaryKey: string | null;
    secondaryKey: string | null;
    uniqueKey: CrudUniqueKeyType | null;
    urlSlugField: string | null;
    isMainField: string | null;
    isMainFieldRefGroupRelationField: string | null;
    recordPositionField: string | null;
    activeField: string | null;
    deletedField: string | null;
    rows: readonly any[];
    getRecordPrimaryKeyValue: (
        row: any,
        rowPkField?: string,
    ) => string | null;
    getRecordSecondaryKeyValue: (
        row: any,
        rowSkField?: string,
    ) => string | null;
    getRecordFieldValue: (
        row: any,
        field?: string | null,
    ) => string | null;
    getIsMainFieldRefGroupRelationFieldValue: (
        row: any,
        rowRefField?: string,
    ) => string | null;
}



export type CrudUniqueKeyType = (string | string[])[];
export type CrudSlotFieldPortalType = Portal<any>;
export type CrudSlotFieldsType = Record<string, CrudSlotFieldPortalType>;
/**
 * The ':index' route segment's parsed value — scalar, or an array for the
 * comma-separated multi-record form.
 *
 * ONE type where there were two identical ones (…PrimaryKeyValueType /
 * …SecondaryKeyValueType). They existed so a shape classifier could route a
 * url value to one finder or the other; with a single addressing column there
 * is nothing to classify.
 */
export type CrudActionRecordIndexType = string | number | string[] | number[] | null;

/** a module opened as a sub-module: :frk, the FK field it maps to, and the decoded :frv */
export interface CrudSubModuleScopeType {
    frk: string;
    field: string;
    frv: string;
    // where ✕ goes: the parent url it was opened from, null = the module's own listing
    returnUrl: UrlTree | null;
}

/** parent side: a child module the ⋮ opens, scoped to the row's primary key */
export interface CrudSubModuleType {
    route: FoundationModuleRouteType;   // the child *Route class
    frk: string;                        // a key of the child's subModule()
    label?: string;                     // default: child nav().label
    icon?: string;                      // default: child nav().icon
}

/** router state the parent ⋮ sends, so the child's ✕ can come back */
export interface CrudSubModuleNavigationStateType {
    subModuleReturnUrl: string;         // own key, never crudReturnUrl
}

/**
 * The explicit route API every CRUD child supplies.
 *
 * FoundationModuleRoute owns the generic path construction; the child route
 * names the actions it exposes so CRUD and application callers never pass an
 * action enum or route-placeholder object.
 */
export interface CrudModuleActionRouteType extends FoundationModuleRouteType {
    absolutePathCreate(): string;
    absolutePathCreateArr(): string[];
    // params: optional, fills a future parent placeholder in the module path
    absolutePathMultiUpload(params?: Record<string, string | number>): string;
    absolutePathMultiUploadArr(params?: Record<string, string | number>): string[];
    absolutePathUpdate(index: string | number): string;
    absolutePathUpdateArr(index: string | number): string[];
    absolutePathDuplicate(index: string | number): string;
    absolutePathDuplicateArr(index: string | number): string[];
    absolutePathView(index: string | number): string;
    absolutePathViewArr(index: string | number): string[];
    absolutePathPrint(index: string | number): string;
    absolutePathPrintArr(index: string | number): string[];
    absolutePathUpload(index: string | number): string;
    absolutePathUploadArr(index: string | number): string[];
}
export type CrudEndDrawerOnCloseType = Record<string, (() => void) | null> | null;

export type CrudSearchFilterInputType = Partial<Record<keyof CrudStateSearchFilterFieldObjType, any>>;
export type CrudViewOptionInputType = Partial<Record<CrudViewOptionFieldsEnum, any>>;
export type CrudListOperationInputType = Partial<Record<CrudListOperationFieldsEnum, any>>;

/** Normalized listing options produced from the shared view-option form. */
export interface CrudListingViewOptionResultType<
    TColumns extends object = object,
    TOrder extends object = object,
> {
    columns: TColumns;
    order: TOrder;
}

export interface CrudFindInputType {
    SEARCH_FILTER_INPUT: CrudSearchFilterInputType;
    VIEW_OPTION_INPUT: CrudViewOptionInputType;
    LIST_OPERATION_INPUT: CrudListOperationInputType;
    SKIP: number;
}

export type CrudFindHandlerType = (
    input: CrudFindInputType,
    type: CrudDataLoadTypeEnum,
) => Promise<boolean>;

export type CrudMutationInputType = Record<string, unknown>;
export type CrudMutationFieldErrorType = Record<string, string>;
export type CrudMutationFormErrorType = Partial<Record<string, string | null>>;

export interface CrudMutationFormInputOptionsType {
    exclude?: readonly string[];
    omitEmpty?: boolean;
}

export interface CrudMutationResultType {
    success: boolean;
    message?: string;
    fieldErrors?: CrudMutationFieldErrorType;
    /** Optional payload a handler hands back for the caller to patch local state with. */
    data?: Record<string, unknown>;
}

export type CrudCreateHandlerType = (
    input: CrudMutationInputType,
) => Promise<CrudMutationResultType>;

export type CrudUpdateHandlerType = (
    target: CrudRecordTargetType,
    input: CrudMutationInputType,
) => Promise<CrudMutationResultType>;

/**
 * Upload is where addressing and querying visibly disagree: the slug carries
 * :index, whatever column setIndexColumn() names, while an upload mutation
 * keys on the entity PRIMARY key (UploadInputDto.ref_id). It reads target.pk,
 * which is why the target carries pk and sk alongside the index.
 *
 * It used to take pk/sk/record as three positional arguments while every other
 * handler took a bare key — the shape this whole contract generalised FROM.
 */
export type CrudUploadHandlerType = (
    target: CrudRecordTargetType,
    input: CrudMutationInputType,
) => Promise<CrudMutationResultType>;

/**
 * Same addressing reasons as CrudUploadHandlerType, but BULK-CAPABLE — scalar
 * OR array, like the five record actions, and the child derives its own arity
 * with Array.isArray().
 *
 * ⚠ The array form is not a convenience. The api's uploadDelete takes an ARRAY
 * of input entries and fans them out itself, so clearing the files of 50
 * deleted records is ONE call, not 50. A single-target signature made that
 * impossible to express.
 *
 * The interactive path (CrudUploadService.uploadDelete, one file in an open
 * dialog) still passes a scalar — that is what scalar-or-array is for.
 */
export type CrudUploadDeleteHandlerType = (
    targets: CrudRecordTargetInputType,
    fkey: string,
) => Promise<CrudMutationResultType>;

/**
 * Same shape as CrudUploadHandlerType — the child reads whatever it needs out
 * of `input`, so it alone decides which sdk relocation mode to use.
 *
 * ⚠ NOT a record action. No menu, no url, no confirmation. Today the owning
 * child calls it from its own update() when the column naming the storage
 * folder changes.
 */
export type CrudFileRelocationHandlerType = (
    target: CrudRecordTargetType,
    input: CrudMutationInputType,
) => Promise<CrudMutationResultType>;

/** MULTI_UPLOAD answer: the new rows, ready to prepend. */
export interface CrudMultiUploadResultType extends CrudMutationResultType {
    rows?: CrudRecordType[];
}

/** Module action, so no target - the parent travels inside `input`. */
export type CrudMultiUploadHandlerType = (
    input: CrudMutationInputType,
) => Promise<CrudMultiUploadResultType>;

export type CrudRecordKeyType = string | number;

export type CrudRecordKeyInputType =
    | CrudRecordKeyType
    | CrudRecordKeyType[];

export type CrudRecordType = Record<string, unknown>;

/**
 * What an action resolved about ONE record before handing it to a child.
 *
 * Every record carries two identifiers — sk (public, a string, what travels in
 * urls) and pk (internal, a number, what the sdk's upload mutations key on) —
 * so every handler receives both plus the row, and the child reads whichever
 * its api wants. Today's children use sk for update/active/delete/restore/
 * markAsMain and pk for upload, but that is a default, not a constraint.
 *
 * pk and sk are both NULLABLE because they are read off the ROW: an unresolved
 * record must reach the child as null so it can refuse with its own message,
 * rather than posting the literal "null" to the api.
 */
export type CrudRecordTargetType = {
    /**
     * The value this module ADDRESSED the record by — the contents of
     * CrudState.indexColumn() for this row. What the seven record mutations
     * key their where clause on.
     *
     * Unlike pk and sk it also carries the URL value as a fallback when no row
     * resolved, because it is the identifier the action was actually invoked
     * with. Still nullable: a row with a null index column has none.
     */
    index: CrudRecordKeyType | null;
    pk: CrudRecordKeyType | null;
    sk: CrudRecordKeyType | null;
    record: CrudRecordType | null;
};

/**
 * Scalar or array, mirroring CrudRecordKeyType / CrudRecordKeyInputType.
 *
 * ⚠ NOT always-array. isBulk is ARITY-based — `Array.isArray(targets)` — and a
 * bulk action on a SINGLE row is still bulk: it suppresses the per-record
 * message via toAffectedResult(data, isBulk) AND drops the
 * `deleted: { nulls: true }` clause from the where. Deriving isBulk from
 * `length > 1` would silently change both.
 */
export type CrudRecordTargetInputType =
    | CrudRecordTargetType
    | CrudRecordTargetType[];

/**
 * Module-owned record lookup, BY COLUMN. CRUD normalizes scalar/array input
 * into a non-empty, de-duplicated value array and supplies the action's
 * required record-field schema before invoking the handler.
 *
 * `field` is normally CrudState.indexColumn(), but the handler must not assume
 * that: it is any unique column on the entity, and the child's implementation
 * puts it straight into the where clause rather than mapping it.
 *
 * ONE handler, not the find-by-primary/find-by-secondary pair this replaced.
 * Both children's findRecordsBy() already took a column name, so that pair was
 * two thin wrappers feeding one column-parameterised method — and its only
 * consumer was the pk/sk dispatch that indexColumn() removes.
 */
export type CrudFindByIndexColumnHandlerType = (
    field: string,
    indexes: readonly CrudRecordKeyType[],
    fieldObj: CrudStateRecordFieldObjType,
) => Promise<CrudRecordType[]>;

export type CrudActiveHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

export type CrudInactiveHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

/**
 * SINGLE record only — hence CrudRecordTargetType, not CrudRecordTargetInputType
 * like every other record-action handler. The api marks exactly one row main per
 * group, so there is no bulk form of this action and no
 * GL.CRUD.SELECTED_RECORD_ACTION.MARK_AS_MAIN message set to reach.
 *
 * markAsMain is per-COLUMN in the api, so the handler is told WHICH marker
 * column to set and the clicked row's value of the column that scopes that
 * marker's uniqueness group — null when the marker declares no group, and then
 * the api ignores it.
 */
export type CrudMarkAsMainHandlerType = (
    target: CrudRecordTargetType,
    markAsMainField: string,
    refGroupRelationFieldValue: string | null,
) => Promise<CrudMutationResultType>;

/**
 * SINGLE pair: move `from` onto `to`'s slot. The api keys on the PRIMARY key
 * plus both rows' current position, read off target.record.
 */
export type CrudRecordPositionHandlerType = (
    from: CrudRecordTargetType,
    to: CrudRecordTargetType,
    recordPositionField: string,
) => Promise<CrudMutationResultType>;

export type CrudSoftDeleteHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

export type CrudRestoreHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

export type CrudDeleteHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

/**
 * Deletes the rows that OTHER entities hang off this record — the `fr_`
 * relations — before this record's own row goes.
 *
 * ⚠ NOT this module's own FILE fields. CrudActionService.deleteRecordUploads()
 * already clears those generically off UPLOAD_FIELD_OBJ. This handler exists
 * because the base has no typed accessor for another module's sdk and no way
 * to know the foreign key column, so only the owning child can do it.
 *
 * Bulk-capable like every other record handler, and for the same reason as
 * CrudUploadDeleteHandlerType: one call, N entries.
 */
export type CrudDeleteFrRelationHandlerType = (
    targets: CrudRecordTargetInputType,
) => Promise<CrudMutationResultType>;

export type CrudUiInputObj = Record<string, CrudUiInputInfoType>;
export type CrudUiInputObjType = CrudUiInputObj;
export type CrudUiInputObjInput = CrudUiInputObj | CrudUiInputObj[] | null | undefined;
export type CrudUiInputObjInputType = CrudUiInputObjInput;

export type CrudFieldObj = Record<string, any>;
export type CrudFieldObjInput = CrudFieldObj | CrudFieldObj[] | null | undefined;


/**
 * █████████████████████████████████████████████████████████████████████
 * █ CRUD STATE ████████████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████████████
 */

export type CrudReloadListingAfterActionType = Partial<Record<FoundationActionEnum, boolean>>;

/** Runtime contract implemented by {@link CrudListingState}. */
export interface CrudListingStateType {
    _listingSearchFieldObj: WritableSignal<CrudStateListingSearchFieldObjType>;
    listingSearchFieldObj: Signal<CrudStateListingSearchFieldObjType>;

    _listingSearchFormError: WritableSignal<Record<string, any>>;
    listingSearchFormError: Signal<Record<string, any>>;

    _listingSearchFormModel: WritableSignal<Record<string, any>>;
    listingSearchFormModel: Signal<Record<string, any>>;

    _listingSearchFormProcessing: WritableSignal<boolean>;
    listingSearchFormProcessing: Signal<boolean>;

    listingSearchForm: FieldTree<Record<string, any>>;

    setListingSearchFieldObj(fieldObj: CrudStateListingSearchFieldObjType): void;
    setListingSearchFormError(error: Record<string, any>): void;
    updateListingSearchFormError(error: Partial<Record<string, any>>): void;
    clearListingSearchFormError(): void;
    setListingSearchFormModel(input: Record<string, any>): void;
    updateListingSearchFormModel(input: Partial<Record<string, any>>): void;
    clearListingSearchFormModel(): void;
    setListingSearchFormProcessing(processing: boolean): void;
    resetListingSearchForm(): void;
}

/** Runtime contract implemented by {@link CrudMutationState}. */
export interface CrudMutationStateType {
    _mutationFieldObj: WritableSignal<CrudStateMutationFieldObjType>;
    mutationFieldObj: Signal<CrudStateMutationFieldObjType>;

    _mutationFormError: WritableSignal<CrudMutationFormErrorType>;
    mutationFormError: Signal<CrudMutationFormErrorType>;

    _mutationFormModel: WritableSignal<Record<string, any>>;
    mutationFormModel: Signal<Record<string, any>>;

    _mutationFormProcessing: WritableSignal<boolean>;
    mutationFormProcessing: Signal<boolean>;

    mutationForm: FieldTree<Record<string, any>>;

    setMutationFieldObj(fieldObj: CrudStateMutationFieldObjType): void;
    setMutationFormError(error: CrudMutationFormErrorType): void;
    updateMutationFormError(error: Partial<CrudMutationFormErrorType>): void;
    clearMutationFormError(): void;
    setMutationFormModel(input: Record<string, any>): void;
    updateMutationFormModel(input: Partial<Record<string, any>>): void;
    clearMutationFormModel(): void;
    setMutationFormProcessing(processing: boolean): void;
    setMutationFormValues(input?: Record<string, any>): void;
    resetMutationForm(): void;
}

/**
 * Runtime contract implemented by {@link CrudUploadState}.
 *
 * Same as CrudMutationStateType: the UI-config signals (size, custom form
 * component) are implementation details of the concrete class, not part of
 * this contract - CrudMutationStateType leaves its own layout/size/custom
 * component signals out for the same reason.
 */
export interface CrudUploadStateType {
    _uploadFieldObj: WritableSignal<CrudStateMutationFieldObjType>;
    uploadFieldObj: Signal<CrudStateMutationFieldObjType>;

    _uploadFormError: WritableSignal<CrudMutationFormErrorType>;
    uploadFormError: Signal<CrudMutationFormErrorType>;

    _uploadFormModel: WritableSignal<Record<string, any>>;
    uploadFormModel: Signal<Record<string, any>>;

    _uploadFormProcessing: WritableSignal<boolean>;
    uploadFormProcessing: Signal<boolean>;

    uploadForm: FieldTree<Record<string, any>>;

    setUploadFieldObj(fieldObj: CrudStateMutationFieldObjType): void;
    setUploadFormError(error: CrudMutationFormErrorType): void;
    updateUploadFormError(error: Partial<CrudMutationFormErrorType>): void;
    clearUploadFormError(): void;
    setUploadFormModel(input: Record<string, any>): void;
    updateUploadFormModel(input: Partial<Record<string, any>>): void;
    clearUploadFormModel(): void;
    setUploadFormProcessing(processing: boolean): void;
    setUploadFormValues(input?: Record<string, any>): void;
    resetUploadForm(): void;

    _uploadRecord: WritableSignal<CrudRecordType | null>;
    uploadRecord: Signal<CrudRecordType | null>;
    setUploadRecord(record: CrudRecordType | null): void;

    /** fkeys of every FILE field actually wired (fr_field set) to a stored file */
    uploadableFileFkeys: Signal<string[]>;

    /** at least one FILE field is actually wired (fr_field set) to read/preview an existing file */
    hasUploadableField: Signal<boolean>;
}

/** Runtime contract implemented by {@link CrudSearchFilterState}. */
export interface CrudSearchFilterStateType {
    _searchFilterFieldObj: WritableSignal<CrudStateSearchFilterFieldObjType>;
    searchFilterFieldObj: Signal<CrudStateSearchFilterFieldObjType>;

    setSearchFilterFieldObj(fieldObj: CrudStateSearchFilterFieldObjType): void;
    updateSearchFilterFieldObj(
        key: string,
        updates: Partial<CrudUiInputInfoType>,
    ): void;
}

/** Runtime contract implemented by {@link CrudViewState}. */
export interface CrudViewStateType {
    _viewFieldObj: WritableSignal<CrudStateViewFieldObjType>;
    viewFieldObj: Signal<CrudStateViewFieldObjType>;

    setViewFieldObj(fieldObj: CrudStateViewFieldObjType): void;
    updateViewFieldObj(
        key: string,
        updates: Partial<CrudFieldInfoType>,
    ): void;
}
