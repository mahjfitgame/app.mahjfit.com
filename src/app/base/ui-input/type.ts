import type { Signal, WritableSignal } from '@angular/core';

/** Context supplied to a field's complete-list or query-driven option loader. */
export interface UiInputOptionLoaderContextType {
    /** Search text supplied by query-driven controls such as autosuggest. */
    query?: string;
    dependentFieldValue?: unknown;
    abortSignal: AbortSignal;
}

/** Option loader shared by every option-based form control. */
export type UiInputOptionLoaderType<TOptionSource> = (
    context: UiInputOptionLoaderContextType,
) => Promise<TOptionSource>;

/** Pending loader work shared by complete-list option controls. */
export interface UiInputOptionRequestType<TOptionSource> {
    loader: UiInputOptionLoaderType<TOptionSource>;
    dependentFieldValue?: unknown;
}

/** Keys supported by option records and maps. */
export type UiInputOptionKeyType = string | number;

/** A primitive option label/value. */
export type UiInputOptionPrimitiveType = string | number | boolean;

/** One rich option row used by checkbox, radio and select controls. */
export interface UiInputOptionItemType {
    /** The containing record or map key remains authoritative. */
    key?: UiInputOptionKeyType;
    label: string;
    [extra: string]: any;
}

/** What one option key maps to. */
export type UiInputOptionValueType =
    | UiInputOptionPrimitiveType
    | UiInputOptionItemType;

/** A flat key-to-option collection. */
export type UiInputOptionRecordType = Record<
    UiInputOptionKeyType,
    UiInputOptionValueType
>;

/** One option group and its child rows. */
export interface UiInputOptionGroupItemType {
    key?: UiInputOptionKeyType;
    label: string;
    icon?: string;
    option:
        | UiInputOptionRecordType
        | Map<UiInputOptionKeyType, UiInputOptionValueType>;
    [extra: string]: any;
}

/** A key-to-group collection. */
export type UiInputOptionGroupType = Record<
    UiInputOptionKeyType,
    UiInputOptionGroupItemType
>;

/** Option data accepted by checkbox, radio and select controls. */
export type UiInputOptionSourceType =
    | UiInputOptionPrimitiveType[]
    | UiInputOptionRecordType
    | UiInputOptionGroupType
    | Map<
        UiInputOptionKeyType,
        UiInputOptionValueType | UiInputOptionGroupItemType
    >
    | null
    | undefined;

/** Direct option data or a signal that supplies it. */
export type UiInputOptionType =
    | UiInputOptionSourceType
    | Signal<UiInputOptionSourceType>;

/** Shared option-loading inputs for checkbox, radio and select state. */
export interface UiInputCollectionOptionConfigType {
    option: WritableSignal<UiInputOptionType>;
    optionLoader: Signal<UiInputOptionLoaderType<UiInputOptionSourceType> | null>;
    dependentFieldValue: Signal<any>;
    disabledByDependency: Signal<boolean>;
    optionDefault: Signal<Record<UiInputOptionKeyType, any>>;
}

/** Optional HTML renderers shared by option-based controls. */
export interface UiInputOptionTemplateType {
    option: (item: any, key: any, finfo?: any) => string;
    group?: (group: any, key: any, finfo?: any) => string;
}

/** One normalized option row. */
export interface UiInputOptionEntryType {
    key: any;
    label: string;
    item: any;
}

/** One normalized option group. */
export interface UiInputOptionGroupEntryType {
    key: any;
    item: UiInputOptionGroupItemType;
    option: UiInputOptionEntryType[];
}
