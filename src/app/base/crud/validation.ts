import { inject, Service } from "@angular/core";
import { formatDate } from '@angular/common';
import { SchemaPathTree } from "@angular/forms/signals";
import {
    CrudFieldInfoType,
    CrudFieldOptionType,
    CrudFieldValidationResultType,
    CrudUiInputInfoType,
    CrudUiInputValueNormalizerLookUpType,
    CrudUiInputValueValidatorLookUpType,
    CrudFieldValueFormatterLookUpType,
    CrudStateMutationFieldObjType,
    CrudFieldValidationInfoType,
    CrudModuleContextType,
} from "@base/crud/type";
import { CrudFieldNormalizeModeEnum, CrudFieldUiTypeEnum, CrudFieldValidationEnum } from "@base/crud/enum";
import { CrudUtility } from "@base/crud/utility";
import { UiInputFormValidation } from "@base/ui-input/form/validation";
import { ConfService } from "@libs/conf/service";
import { I18nService } from "@base/internationalization/service";
import { UiInputFileUtility } from "@base/ui-input/file/utility";

@Service({ autoProvided: false })
export class CrudValidation {
    public static readonly URL_PATTERN = UiInputFormValidation.URL_PATTERN;
    public static readonly TIME_PATTERN = UiInputFormValidation.TIME_PATTERN;
    public static readonly DATETIME_TIME_PATTERN = UiInputFormValidation.DATETIME_TIME_PATTERN;
    public static readonly COLOR_PATTERN = UiInputFormValidation.COLOR_PATTERN;
    public static readonly DIGIT_PATTERN = UiInputFormValidation.DIGIT_PATTERN;
    public static readonly DECIMAL_PATTERN = UiInputFormValidation.DECIMAL_PATTERN;
    public static readonly TEXT_PATTERN = UiInputFormValidation.TEXT_PATTERN;

    public readonly utility = inject(CrudUtility);
    public readonly uiInputValidation = inject(UiInputFormValidation);
    private readonly conf = inject(ConfService);
    private readonly i18n = inject(I18nService);
    private readonly fileUtility = inject(UiInputFileUtility);

    private readonly fieldFormatter: CrudFieldValueFormatterLookUpType = {
        [CrudFieldUiTypeEnum.NONE]: (value) => value,
        [CrudFieldUiTypeEnum.HIDDEN]: (value) => value,
        [CrudFieldUiTypeEnum.TEXT]: (value) => value,
        [CrudFieldUiTypeEnum.TEXTAREA]: (value) => value,
        [CrudFieldUiTypeEnum.SELECT]: (value, fieldInfo, row) => {
            return this.lookupSingleListingValue(value, fieldInfo, row);
        },
        [CrudFieldUiTypeEnum.BUTTON_SELECT]: (value, fieldInfo, row) => {
            return this.lookupSingleListingValue(value, fieldInfo, row);
        },
        [CrudFieldUiTypeEnum.AUTOSUGGEST]: (value, fieldInfo, row) => {
            return this.lookupSingleListingValue(value, fieldInfo, row);
        },
        [CrudFieldUiTypeEnum.MULTISELECTAUTOSUGGEST]: (value, fieldInfo, row) => {
            return this.lookupMultiListingValues(value, fieldInfo, row).join(', ');
        },
        [CrudFieldUiTypeEnum.MULTISELECT]: (value, fieldInfo, row) => {
            return this.lookupMultiListingValues(value, fieldInfo, row).join(', ');
        },
        [CrudFieldUiTypeEnum.BUTTON_MULTISELECT]: (value, fieldInfo, row) => {
            return this.lookupMultiListingValues(value, fieldInfo, row).join(', ');
        },
        [CrudFieldUiTypeEnum.RADIO]: (value, fieldInfo, row) => {
            return this.lookupSingleListingValue(value, fieldInfo, row);
        },
        [CrudFieldUiTypeEnum.CHECKBOX]: (value, fieldInfo, row) => {
            return this.lookupMultiListingValues(value, fieldInfo, row).join(', ');
        },
        [CrudFieldUiTypeEnum.NUMBER]: (value) => value,
        [CrudFieldUiTypeEnum.FLAG]: (value, fieldInfo) => {
            const flagLabel = fieldInfo.flag?.label;

            if (!flagLabel) {
                return value;
            }

            if (value === null || value === undefined) {
                return flagLabel.is_null
                    ? this.i18n.translate(flagLabel.is_null)
                    : '';
            }

            if (value === '') {
                return flagLabel.is_datetime
                    ? this.i18n.translate(flagLabel.is_datetime)
                    : '';
            }

            const dateTimeLabel = flagLabel.is_datetime
                ? this.i18n.translate(flagLabel.is_datetime)
                : '';
            const formattedDate = this.formatListingDate(
                value,
                this.conf.formatDateTime,
                fieldInfo.default,
            );

            return dateTimeLabel ? `${dateTimeLabel} ${formattedDate}` : formattedDate;
        },
        [CrudFieldUiTypeEnum.SWITCH]: (value, fieldInfo) => {
            if (this.utility.isSwitchOptionType(fieldInfo.option)) {
                if (value === fieldInfo.option.on) {
                    return this.i18n.translate('GL.FIELD.SWITCH.ON');
                }

                if (value === fieldInfo.option.off) {
                    return this.i18n.translate('GL.FIELD.SWITCH.OFF');
                }
            }

            return value;
        },
        [CrudFieldUiTypeEnum.DATE]: (value, fieldInfo) => {
            return this.formatListingDate(value, this.conf.formatDate, fieldInfo.default);
        },
        [CrudFieldUiTypeEnum.TIME]: (value, fieldInfo) => {
            return this.formatListingDate(value, this.conf.formatTime, fieldInfo.default);
        },
        [CrudFieldUiTypeEnum.DATETIME]: (value, fieldInfo) => {
            return this.formatListingDate(value, this.conf.formatDateTime, fieldInfo.default);
        },
        [CrudFieldUiTypeEnum.DATETIME_RANGE]: (value, fieldInfo) => {
            return this.formatListingDate(value, this.conf.formatDateTime, fieldInfo.default);
        },
        [CrudFieldUiTypeEnum.PASSWORD]: (value, fieldInfo) => {
            return this.utility.isBlankValue(value) ? (fieldInfo.default ?? value) : '••••••••';
        },
        [CrudFieldUiTypeEnum.EMAIL]: (value) => value,
        [CrudFieldUiTypeEnum.URL]: (value) => value,
        [CrudFieldUiTypeEnum.TEL]: (value) => value,
        [CrudFieldUiTypeEnum.SLIDER]: (value) => value,
        [CrudFieldUiTypeEnum.RANGE]: (value) => value,
        [CrudFieldUiTypeEnum.FILE]: (value) => value,
        [CrudFieldUiTypeEnum.COLOR]: (value) => value,
        [CrudFieldUiTypeEnum.HTML]: (value) => value,
        [CrudFieldUiTypeEnum.ARRAY]: (value, fieldInfo, row) => {
            return this.lookupMultiListingValues(value, fieldInfo, row).join(', ');
        },
        [CrudFieldUiTypeEnum.JSON]: (value, fieldInfo) => {
            if (this.utility.isBlankValue(value)) {
                return fieldInfo.default ?? value;
            }

            return JSON.stringify(value, null, 2);
        },
    };

    private readonly uiInputValidator: CrudUiInputValueValidatorLookUpType = {
        [CrudFieldValidationEnum.REQUIRED]: (v: any) => {
            return this.utility.isValidationEmpty(v)
                ? this.validationFailure(v, 'GL.VALIDATION.REQUIRED')
                : this.validationSuccess(v);
        },

        [CrudFieldValidationEnum.MIN_LENGTH]: (v: any, fi: CrudUiInputInfoType) => {
            const minLength = fi.validation?.[CrudFieldValidationEnum.MIN_LENGTH]?.value as number | undefined;
            if (minLength === undefined || minLength === null) return this.validationSuccess(v);
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const value = this.utility.toStringValue(v);
            return value.length >= Number(minLength)
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MIN_LENGTH', { min_length: minLength }));
        },

        [CrudFieldValidationEnum.MAX_LENGTH]: (v: any, fi: CrudUiInputInfoType) => {
            const maxLength = fi.validation?.[CrudFieldValidationEnum.MAX_LENGTH]?.value as number | undefined;
            if (maxLength === undefined || maxLength === null) return this.validationSuccess(v);
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const value = this.utility.toStringValue(v);
            return value.length <= Number(maxLength)
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MAX_LENGTH', { max_length: maxLength }));
        },

        [CrudFieldValidationEnum.MIN]: (v: any, fi: CrudUiInputInfoType) => {
            const minValue = fi.validation?.[CrudFieldValidationEnum.MIN]?.value;
            if (minValue === undefined || minValue === null) return this.validationSuccess(v);
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const n = this.utility.toFiniteNumber(v);
            const min = this.utility.toFiniteNumber(minValue);

            if (n !== null && min !== null) {
                return n >= min ? this.validationSuccess(v) : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MIN', { min: minValue }));
            }

            // fallback: date compare
            const dt = new Date(v as any).getTime();
            const minDt = new Date(minValue as any).getTime();
            if (!Number.isNaN(dt) && !Number.isNaN(minDt)) {
                return dt >= minDt ? this.validationSuccess(v) : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MIN', { min: minValue }));
            }

            return this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MIN', { min: minValue }));
        },

        [CrudFieldValidationEnum.MAX]: (v: any, fi: CrudUiInputInfoType) => {
            const maxValue = fi.validation?.[CrudFieldValidationEnum.MAX]?.value;
            if (maxValue === undefined || maxValue === null) return this.validationSuccess(v);
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const n = this.utility.toFiniteNumber(v);
            const max = this.utility.toFiniteNumber(maxValue);

            if (n !== null && max !== null) {
                return n <= max ? this.validationSuccess(v) : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MAX', { max: maxValue }));
            }

            // fallback: date compare
            const dt = new Date(v as any).getTime();
            const maxDt = new Date(maxValue as any).getTime();
            if (!Number.isNaN(dt) && !Number.isNaN(maxDt)) {
                return dt <= maxDt ? this.validationSuccess(v) : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MAX', { max: maxValue }));
            }

            return this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MAX', { max: maxValue }));
        },

        [CrudFieldValidationEnum.PATTERN]: (v: any, fi: CrudUiInputInfoType) => {
            const patternValue = fi.validation?.[CrudFieldValidationEnum.PATTERN]?.value;
            if (!patternValue) return this.validationSuccess(v);
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const regex = patternValue instanceof RegExp ? patternValue : new RegExp(String(patternValue));
            regex.lastIndex = 0;
            return regex.test(this.utility.toStringValue(v))
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.PATTERN');
        },

        [CrudFieldValidationEnum.EMAIL]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return emailRegex.test(this.utility.toStringValue(v))
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.EMAIL');
        },

        [CrudFieldValidationEnum.DATE]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return this.utility.toValidDate(v) !== null
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.DATE');
        },

        [CrudFieldValidationEnum.TIME]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return this.isTimeValueValid(v)
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.TIME');
        },

        [CrudFieldValidationEnum.DATETIME]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return this.isDatetimeValueValid(v)
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.DATETIME');
        },

        [CrudFieldValidationEnum.URL]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return CrudValidation.URL_PATTERN.test(this.utility.toStringValue(v))
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.URL');
        },

        [CrudFieldValidationEnum.MATCH_FIELD]: (v: any, fi: CrudUiInputInfoType, r?: Record<string, any>) => {
            const matchField = fi.validation?.[CrudFieldValidationEnum.MATCH_FIELD]?.value as string | undefined;
            if (!matchField || !r) return this.validationSuccess(v);
            return v === r[matchField]
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MATCH_FIELD', { expected: matchField }));
        },

        [CrudFieldValidationEnum.COLOR]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return CrudValidation.COLOR_PATTERN.test(this.utility.toStringValue(v))
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.COLOR');
        },

        [CrudFieldValidationEnum.DIGIT]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return CrudValidation.DIGIT_PATTERN.test(this.utility.toStringValue(v))
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.DIGIT');
        },

        [CrudFieldValidationEnum.DECIMAL]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return this.isDecimalValueValid(v)
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.DECIMAL');
        },

        [CrudFieldValidationEnum.TEXT]: (v: any) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            return this.isTextValueValid(v)
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.TEXT');
        },

        [CrudFieldValidationEnum.FILE_EXTENSION]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const extensionMimeMap = fi.validation?.[CrudFieldValidationEnum.FILE_EXTENSION]?.value;
            const allowed = this.fileUtility.getAllowedFileExtensions(extensionMimeMap);
            if (allowed.length === 0) return this.validationSuccess(v);

            const fileName = this.utility.toStringValue(v);
            const dotIndex = fileName.lastIndexOf('.');
            if (dotIndex < 0) return this.validationFailure(v, this.i18n.translate('GL.VALIDATION.EXTENSION', { allowed: allowed.join(', ') }));

            const extensionAllowed = this.fileUtility.hasAllowedExtension(fileName, allowed);
            const mimeTypeAllowed = this.fileUtility.hasAllowedMimeType(v, this.fileUtility.getAllowedMimeTypes(extensionMimeMap));

            return (extensionAllowed && mimeTypeAllowed)
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.EXTENSION', { allowed: allowed.join(', ') }));
        },

        [CrudFieldValidationEnum.FILE_SIZE]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const maxSize = this.fileUtility.getMaxFileSize(fi.validation?.[CrudFieldValidationEnum.FILE_SIZE]?.value);
            if (maxSize === null) return this.validationSuccess(v);

            // nothing to measure on a bare filename (eg. a url-matrix-restored value) -
            // only a real File carries a byte size.
            if (!(v instanceof File)) return this.validationSuccess(v);

            return v.size <= maxSize
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.FILE_SIZE', { max_size: this.fileUtility.formatFileSize(maxSize), current_size: this.fileUtility.formatFileSize(v.size) }));
        },

        [CrudFieldValidationEnum.MEDIA_DIMENSION]: (v: any) => {
            // pixel dimensions require decoding the file (async) - this plain-value
            // path is synchronous, so real enforcement happens on the signals-form
            // path (setCrudSignalFormValidation) via validateAsync below.
            return this.validationSuccess(v);
        },

        [CrudFieldValidationEnum.MAX_FILES]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);

            const maxFiles = this.fileUtility.getMaxFiles(fi.validation?.[CrudFieldValidationEnum.MAX_FILES]?.value);
            if (maxFiles === null) return this.validationSuccess(v);

            const count = this.fileUtility.countFiles(v);
            return count <= maxFiles
                ? this.validationSuccess(v)
                : this.validationFailure(v, this.i18n.translate('GL.VALIDATION.MAX_FILES', { max_files: maxFiles, current_files: count }));
        },

        [CrudFieldValidationEnum.OPTION_RANGE]: (v: any, fi: CrudUiInputInfoType) => {
            if (this.utility.isValidationEmpty(v)) return this.validationSuccess(v);
            if (!fi.option) return this.validationSuccess(v);

            const isValid = this.isOptionValueAllowed(v, fi.option);

            return isValid
                ? this.validationSuccess(v)
                : this.validationFailure(v, 'GL.VALIDATION.OPTION_RANGE');
        },

        [CrudFieldValidationEnum.FN]: (v: any, fi: CrudUiInputInfoType, r?: Record<string, any>) => {
            const fn = fi.validation?.[CrudFieldValidationEnum.FN]?.value;
            if (typeof fn !== 'function') {
                return this.validationSuccess(v);
            }

            const result = fn(v, fi, r);

            if (typeof result === 'boolean') {
                return result ? this.validationSuccess(v) : this.validationFailure(v, 'GL.VALIDATION.FN');
            }

            if (
                result &&
                typeof result === 'object' &&
                'valid' in result &&
                'value' in result &&
                'errors' in result
            ) {
                return result as CrudFieldValidationResultType;
            }

            return this.validationSuccess(v);
        },
    };

    constructor() {}

    private encryptFieldValueIfNeeded(
        value: any,
        fieldInfo: CrudFieldInfoType,
        context?: CrudModuleContextType,
    ): any {
        if (!fieldInfo.apply_enc || this.utility.isBlankValue(value)) {
            return value;
        }

        const moduleContext = this.utility.requireModuleContext(context);

        if (Array.isArray(value)) {
            return value.map((item) => this.utility.encPrimaryKey(item, moduleContext));
        }

        return this.utility.encPrimaryKey(value, moduleContext);
    }

    private lookupListingOption(
        value: any,
        source?: CrudFieldOptionType,
    ): any {
        const option = this.utility.resolveOption(source);

        if (!option || this.utility.isBlankValue(value)) {
            return value;
        }

        if (Array.isArray(option)) {
            const index = Number(value);

            if (Number.isInteger(index) && index >= 0) {
                return option[index] ?? value;
            }

            return value;
        }

        const optionRecord = this.utility.flatOption(option);

        return optionRecord[String(value)] ?? value;
    }

    private lookupSingleListingValue(
        value: any,
        fieldInfo: CrudFieldInfoType,
        row: Record<string, any>,
    ): any {
        if (fieldInfo.fr_field) {
            const relationValue = this.utility.getByPath(row, fieldInfo.fr_field);

            if (!this.utility.isBlankValue(relationValue)) {
                return relationValue;
            }
        }

        return fieldInfo.option
            ? this.lookupListingOption(value, fieldInfo.option)
            : value;
    }

    private lookupMultiListingValues(
        value: any,
        fieldInfo: CrudFieldInfoType,
        row: Record<string, any>,
    ): any[] {
        if (fieldInfo.fr_field) {
            const relationValue = this.utility.getByPath(row, fieldInfo.fr_field);

            if (!this.utility.isBlankValue(relationValue)) {
                return Array.isArray(relationValue)
                    ? relationValue.map((item) => this.getRelationItemLabel(item))
                    : [relationValue];
            }
        }

        const values = this.utility.toArrayValue(value);

        return fieldInfo.option
            ? values.map((item) => this.lookupListingOption(item, fieldInfo.option))
            : values;
    }

    private getRelationItemLabel(item: any): any {
        if (!item || typeof item !== 'object') {
            return item;
        }

        if ('label' in item) {
            return item.label;
        }

        if ('name' in item) {
            return item.name;
        }

        if ('title' in item) {
            return item.title;
        }

        return item;
    }

    private formatListingDate(
        value: any,
        format: string,
        fallback: any,
    ): any {
        if (this.utility.isBlankValue(value)) {
            return fallback ?? value;
        }

        try {
            return formatDate(String(value), format, this.conf.languageCode);
        } catch {
            return value;
        }
    }

    /**
     * Normalize a form value according to its CRUD field type.
     */
    public normalizeCrudUiInputValue(
        v: unknown,
        fi: CrudUiInputInfoType,
        r: Record<string, any> = {},
        mode: CrudFieldNormalizeModeEnum = CrudFieldNormalizeModeEnum.CTOS,
        context?: CrudModuleContextType,
    ): any {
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

        const normalizer: CrudUiInputValueNormalizerLookUpType = {
            [CrudFieldUiTypeEnum.NONE]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return v;
            },

            [CrudFieldUiTypeEnum.HIDDEN]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.getUiInputSourceValue(v, fi) ?? null;
            },

            [CrudFieldUiTypeEnum.TEXT]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.TEXTAREA]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.SELECT]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const a = this.normalizeSingleOptionValue(v, fi, mode, context);

                return a;
            },

            [CrudFieldUiTypeEnum.BUTTON_SELECT]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.normalizeSingleOptionValue(v, fi, mode, context);
            },

            /**
             * NOT normalizeSingleOptionValue(): suggestions are remote, so [option] is no
             * allowed-set and fieldOptionHasValue() would throw every real key away as soon
             * as the field also declares [option_default].
             *
             * ⚠ It is not EMPTY any more - UiInputAutosuggestState.publishLearnedOption()
             * stamps the labels the control has named into it - and that changes nothing
             * here: what it holds is what this session happened to browse, never the set of
             * keys the api would accept. Still not something to validate or filter against.
             */
            [CrudFieldUiTypeEnum.AUTOSUGGEST]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                return this.utility.isBlankValue(src) ? null : src;
            },

            /**
             * The array arm of AUTOSUGGEST above, and NOT normalizeMultiOptionValue():
             * that runs every entry through normalizeSingleOptionValue, whose
             * fieldOptionHasValue() would throw real keys away for the same reason the single
             * arm avoids it - suggestions are remote, so [option] is a label bag and never
             * an allowed-set (see the note on the single arm above).
             *
             * CrudUtility.toArrayValue() does the work that matters here: the URL carries
             * ";test_autosuggest=2,3" as ONE string, and without the split it reaches
             * the control as the single key "2,3" - one chip, named after nothing.
             */
            [CrudFieldUiTypeEnum.MULTISELECTAUTOSUGGEST]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isBlankValue(src)) {
                    return [];
                }

                const out: any[] = [];
                const seen = new Set<string>();

                this.utility.toArrayValue(src).forEach((key) => {
                    if (this.utility.isBlankValue(key) || seen.has(String(key))) {
                        return;
                    }

                    seen.add(String(key));
                    out.push(key);
                });

                return out;
            },

            [CrudFieldUiTypeEnum.MULTISELECT]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.normalizeMultiOptionValue(v, fi, mode, context);
            },

            [CrudFieldUiTypeEnum.BUTTON_MULTISELECT]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.normalizeMultiOptionValue(v, fi, mode, context);
            },

            [CrudFieldUiTypeEnum.RADIO]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.normalizeSingleOptionValue(v, fi, mode, context);
            },

            [CrudFieldUiTypeEnum.CHECKBOX]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.normalizeMultiOptionValue(v, fi, mode, context);
            },

            [CrudFieldUiTypeEnum.NUMBER]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toFiniteNumber(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.FLAG]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                // Unlike ordinary blank fields, a FLAG's null is an explicit off value.
                const src = v === null ? null : this.getUiInputSourceValue(v, fi);

                if (src === null) {
                    return null;
                }

                if (src instanceof Date) {
                    return Number.isNaN(src.getTime()) ? null : src;
                }

                if (typeof src === 'string') {
                    const s = src.trim();

                    if (!s) {
                        return '';
                    }

                    const sl = s.toLowerCase();

                    if (
                        sl === 'true' ||
                        sl === '1' ||
                        sl === 'yes' ||
                        sl === 'on'
                    ) {
                        return new Date();
                    }

                    if (
                        sl === 'false' ||
                        sl === '0' ||
                        sl === 'no' ||
                        sl === 'off'
                    ) {
                        return null;
                    }

                    const d = new Date(s);

                    return Number.isNaN(d.getTime()) ? null : d;
                }

                if (typeof src === 'number') {
                    if (src === 1) {
                        return new Date();
                    }

                    if (src === 0) {
                        return null;
                    }

                    const d = new Date(src);

                    return Number.isNaN(d.getTime()) ? null : d;
                }

                return src ? new Date() : null;
            },

            [CrudFieldUiTypeEnum.SWITCH]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isSwitchOptionType(fi.option)) {
                    /**
                     * Matched against the field's OWN option pair, never against
                     * the translated words displayed for the switch.
                     *
                     * Those two literals used to be accepted here as a second
                     * chance at a match. They could not be translated (the
                     * stored value must not shift with the active language) and
                     * they were unreachable anyway: only the SWITCH *formatter*
                     * produces them, and its output goes to the listing cell and
                     * quick search, never back into normalization.
                     *
                     * Compared as strings because the URL hands every matrix
                     * param over as text: `enabled=1` arrives as "1" while option.on
                     * is the number 1, which strict === missed. Works the same
                     * for a boolean pair { on: true, off: false }.
                     */
                    const srcText = String(src);

                    if (srcText === String(fi.option.on)) {
                        return fi.option.on;
                    }

                    if (srcText === String(fi.option.off)) {
                        return fi.option.off;
                    }

                    return src;
                }

                return src;
            },

            [CrudFieldUiTypeEnum.DATE]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toValidDate(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.TIME]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.normalizeTimeString(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.DATETIME]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toValidDate(this.getUiInputSourceValue(v, fi));
            },

            // DATETIME_RANGE holds one half of the pair; each key normalizes as a datetime
            [CrudFieldUiTypeEnum.DATETIME_RANGE]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toValidDate(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.PASSWORD]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.EMAIL]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.URL]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.TEL]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.SLIDER]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toFiniteNumber(this.getUiInputSourceValue(v, fi));
            },

            // RANGE holds one half of the pair; each key normalizes as a plain number
            [CrudFieldUiTypeEnum.RANGE]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toFiniteNumber(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.FILE]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                return this.utility.isBlankValue(src) ? null : src;
            },

            [CrudFieldUiTypeEnum.COLOR]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src).toLowerCase();
            },

            [CrudFieldUiTypeEnum.HTML]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                const src = this.getUiInputSourceValue(v, fi);

                if (this.utility.isNil(src)) {
                    return '';
                }

                return this.utility.toStringValue(src);
            },

            [CrudFieldUiTypeEnum.ARRAY]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toArrayValue(this.getUiInputSourceValue(v, fi));
            },

            [CrudFieldUiTypeEnum.JSON]: (
                v: any,
                fi: CrudUiInputInfoType,
                r: any,
                mode: CrudFieldNormalizeModeEnum,
            ) => {
                return this.utility.toJsonValue(this.getUiInputSourceValue(v, fi));
            },
        };

        /**
         * ctos:
         * encrypted client/url/form value -> decrypt -> normalize
         *
         * stoc:
         * raw server value -> normalize -> encrypt
         */
        const inputValue = this.decryptInputByMode(v, fi, mode, context);
        let normalizedValue = normalizer[fi.type](inputValue, fi, r, mode);

        // apply custom normalizer
        if(fi.normalize_val) {
            normalizedValue = fi.normalize_val(normalizedValue, fi, r, mode);
        }

        const encVal = this.encryptOutputByMode(normalizedValue, fi, mode, context);
        return encVal;
    }

    private getUiInputSourceValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
    ): any {
        if (!this.utility.isNil(value)) {
            return value;
        }

        if (!this.utility.isNil(fieldInfo.value)) {
            return fieldInfo.value;
        }

        if (!this.utility.isNil(fieldInfo.default)) {
            return fieldInfo.default;
        }

        return value;
    }

    private decryptConfiguredFieldValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        context?: CrudModuleContextType,
    ): any {
        if (!fieldInfo.apply_enc || this.utility.isBlankValue(value)) {
            return value;
        }

        const moduleContext = this.utility.requireModuleContext(context);
        const decrypted = this.utility.descPrimaryKey(value, moduleContext);

        return decrypted ?? value;
    }

    private encryptConfiguredFieldValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        context?: CrudModuleContextType,
    ): any {
        if (!fieldInfo.apply_enc || this.utility.isBlankValue(value)) {
            return value;
        }

        const moduleContext = this.utility.requireModuleContext(context);

        return this.utility.encPrimaryKey(value, moduleContext);
    }

    private decryptInputByMode(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        mode: CrudFieldNormalizeModeEnum,
        context?: CrudModuleContextType,
    ): any {
        if (mode !== CrudFieldNormalizeModeEnum.CTOS || !fieldInfo.apply_enc) {
            return value;
        }

        if (Array.isArray(value)) {
            return value.map((item) => {
                return this.decryptConfiguredFieldValue(item, fieldInfo, context);
            });
        }

        if (
            typeof value === 'string'
            && value.includes(',')
            && (
                fieldInfo.type === CrudFieldUiTypeEnum.MULTISELECT
                || fieldInfo.type === CrudFieldUiTypeEnum.BUTTON_MULTISELECT
                || fieldInfo.type === CrudFieldUiTypeEnum.CHECKBOX
                || fieldInfo.type === CrudFieldUiTypeEnum.ARRAY
            )
        ) {
            return value
                .split(',')
                .map((item) => {
                    return this.decryptConfiguredFieldValue(item.trim(), fieldInfo, context);
                })
                .filter((item) => !this.utility.isBlankValue(item));
        }

        return this.decryptConfiguredFieldValue(value, fieldInfo, context);
    }

    private encryptOutputByMode(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        mode: CrudFieldNormalizeModeEnum,
        context?: CrudModuleContextType,
    ): any {
        if (mode !== CrudFieldNormalizeModeEnum.STOC || !fieldInfo.apply_enc) {
            return value;
        }

        if (Array.isArray(value)) {
            return value.map((item) => {
                return this.encryptConfiguredFieldValue(item, fieldInfo, context);
            });
        }

        return this.encryptConfiguredFieldValue(value, fieldInfo, context);
    }

    private fieldOptionHasValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
    ): boolean {
        if (this.utility.isNil(value)) {
            return false;
        }

        const option = this.utility.resolveOption(fieldInfo.option);
        const hasDefaultOptions = !!fieldInfo.option_default
            && typeof fieldInfo.option_default === 'object'
            && Object.keys(fieldInfo.option_default).length > 0;
        const hasOptions = Array.isArray(option)
            ? option.length > 0
            : !!option && typeof option === 'object' && Object.keys(option).length > 0;

        if (!hasDefaultOptions && !hasOptions) {
            return true;
        }

        return this.utility.hasOptionValue(fieldInfo.option_default, value)
            || this.utility.hasOptionValue(fieldInfo.option, value);
    }

    private getDefaultOptionValue(fieldInfo: CrudUiInputInfoType): any {
        const defaultOption = this.utility.getFirstOptionValue(fieldInfo.option_default);

        if (defaultOption !== null) {
            return defaultOption;
        }

        return this.utility.getFirstOptionValue(fieldInfo.option);
    }

    private normalizeSingleOptionValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        mode: CrudFieldNormalizeModeEnum,
        context?: CrudModuleContextType,
    ): any {
        if (this.utility.isBlankValue(value)) {
            if (!this.utility.isBlankValue(fieldInfo.value)) {
                return mode === CrudFieldNormalizeModeEnum.CTOS
                    ? this.decryptInputByMode(fieldInfo.value, fieldInfo, mode, context)
                    : fieldInfo.value;
            }

            if (!this.utility.isBlankValue(fieldInfo.default)) {
                return mode === CrudFieldNormalizeModeEnum.CTOS
                    ? this.decryptInputByMode(fieldInfo.default, fieldInfo, mode, context)
                    : fieldInfo.default;
            }

            return this.getDefaultOptionValue(fieldInfo);
        }

        let key = value;

        if (typeof value === 'object') {
            if (!this.utility.isNil(value.id)) {
                key = value.id;
            } else if (!this.utility.isNil(value.value)) {
                key = value.value;
            } else if (!this.utility.isNil(value.key)) {
                key = value.key;
            } else {
                key = this.utility.toStringValue(value);
            }
        }

        if (
            typeof key === 'string'
            || typeof key === 'number'
            || typeof key === 'boolean'
        ) {
            key = this.utility.parseKey(key);
        }

        if (!this.fieldOptionHasValue(key, fieldInfo)) {
            if (!this.utility.isBlankValue(fieldInfo.value)) {
                return mode === CrudFieldNormalizeModeEnum.CTOS
                    ? this.decryptInputByMode(fieldInfo.value, fieldInfo, mode, context)
                    : fieldInfo.value;
            }

            if (!this.utility.isBlankValue(fieldInfo.default)) {
                return mode === CrudFieldNormalizeModeEnum.CTOS
                    ? this.decryptInputByMode(fieldInfo.default, fieldInfo, mode, context)
                    : fieldInfo.default;
            }

            return this.getDefaultOptionValue(fieldInfo);
        }

        return key;
    }

    private normalizeMultiOptionValue(
        value: any,
        fieldInfo: CrudUiInputInfoType,
        mode: CrudFieldNormalizeModeEnum,
        context?: CrudModuleContextType,
    ): any[] {
        const normalizedValues = this.utility.toArrayValue(value)
            .map((item) => {
                return this.normalizeSingleOptionValue(item, fieldInfo, mode, context);
            })
            .filter((item) => !this.utility.isBlankValue(item));

        const seen = new Set<string>();
        const output: any[] = [];

        for (const item of normalizedValues) {
            const key = typeof item === 'string'
                ? item
                : JSON.stringify(item);

            if (seen.has(key)) {
                continue;
            }

            seen.add(key);
            output.push(item);
        }

        return output;
    }

    private validationSuccess(value: any): CrudFieldValidationResultType {
        return {
            valid: true,
            value,
            errors: [],
        };
    }

    private validationFailure(
        value: any,
        message: string,
    ): CrudFieldValidationResultType {
        return {
            valid: false,
            value,
            errors: [message],
        };
    }

    private isTimeValueValid(value: any): boolean {
        return this.uiInputValidation.isTimeValueValid(value);
    }

    private isDatetimeValueValid(value: any): boolean {
        return this.uiInputValidation.isDatetimeValueValid(value);
    }

    private isDecimalValueValid(value: any): boolean {
        return this.uiInputValidation.isDecimalValueValid(value);
    }

    private isTextValueValid(
        value: any,
        requireString: boolean = false,
    ): boolean {
        return this.uiInputValidation.isTextValueValid(value, requireString);
    }

    private isOptionValueAllowed(
        value: any,
        option?: CrudFieldOptionType,
    ): boolean {
        return option ? this.uiInputValidation.isOptionValueAllowed(value, option as any) : true;
    }

    /**
     * Validate one already-normalized CRUD form value.
     */
    private validateCrudUiInputValue(
        v: unknown,
        fi: CrudUiInputInfoType,
        r?: Record<string, any>
    ): CrudFieldValidationResultType {
        const errors: string[] = [];

        const validationEntries = Object.entries(fi.validation ?? {}) as [CrudFieldValidationEnum, CrudFieldValidationInfoType][];

        for (const [validationType, rule] of validationEntries) {
            const validate = this.uiInputValidator[validationType];
            if (!validate) continue;

            const result = validate(v, fi, r);

            if (!result.valid) {
                errors.push(rule?.message || result.errors[0]);
            }
        }

        return {
            valid: errors.length === 0,
            value: v,
            errors,
        };
    }

    /**
     * @normalizeAndValidateCrudUiInputValue
     * Normalize and validate a CRUD form field value.
     */
    public normalizeAndValidateCrudUiInputValue(
        v: unknown,
        fi: CrudUiInputInfoType,
        r?: Record<string, any>,
        mode: CrudFieldNormalizeModeEnum = CrudFieldNormalizeModeEnum.CTOS,
        context?: CrudModuleContextType,
    ): CrudFieldValidationResultType {
        const nv = this.normalizeCrudUiInputValue(v, fi, r, mode, context);

        const vr = this.validateCrudUiInputValue(nv, fi, r);

        const resp: CrudFieldValidationResultType = {
            valid: vr.valid,
            value: (vr.valid ? nv : fi.default) ?? null,
            errors: vr.errors,
        };

        return resp;
    }

    /**
     * Format a configured field value for listing, quick-search and read-only views.
     */
    public formatCrudFieldValue(
        v: any,
        fi: CrudFieldInfoType,
        r: Record<string, any>,
        context?: CrudModuleContextType,
    ): any {
        const formattedValue = this.fieldFormatter[fi.type](v, fi, r);
        const encryptedValue = this.encryptFieldValueIfNeeded(
            formattedValue,
            fi,
            context,
        );

        if (fi.format_val) {
            return fi.format_val(encryptedValue, fi, r);
        }

        return encryptedValue;
    }

    /**
     *  @setCrudSignalFormValidation
     */
    public setCrudSignalFormValidation<T>(
        sp: SchemaPathTree<T>, // schema path
        fObj: CrudStateMutationFieldObjType, // fields info
    ): void {
        this.uiInputValidation.setSignalFormValidation(sp, fObj as any);
    }
}
