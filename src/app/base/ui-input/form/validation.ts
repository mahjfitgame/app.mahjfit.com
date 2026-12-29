import { computed, inject, resource, Service } from "@angular/core";
import {
    SchemaPathTree,
    email,
    maxLength,
    minLength,
    pattern,
    required,
    validate,
    validateAsync,
} from "@angular/forms/signals";
import { UiInputTypeEnum, UiInputValidationEnum } from "./enum";
import {
    UiInputInfoType,
    UiInputMediaDimensionValidationResult,
    UiInputObjType,
    UiInputOptionType,
    UiInputValidationInfoType,
    UiInputValueAngularValidatorLookUpType,
} from "./type";
import { UiInputFormUtility } from "./utility";
// NEWCODE
import { UI_INPUT_FORM_EMAIL_PATTERN } from "./const";
import { UiInputFileUtility } from "@base/ui-input/file/utility";
import { ConfService } from "@libs/conf/service";
import { I18nService } from "@base/internationalization/service";

@Service()
export class UiInputFormValidation {
    public static readonly URL_PATTERN = /^(https?|ftp):\/\/[^\s$.?#].[^\s]*$/i;
    public static readonly TIME_PATTERN = /^([01]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?(\s?[AP]M)?$/i;
    public static readonly DATETIME_TIME_PATTERN = /[0-9]:[0-9]/;
    public static readonly COLOR_PATTERN = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    public static readonly DIGIT_PATTERN = /^\d+$/;
    public static readonly DECIMAL_PATTERN = /^[+-]?([0-9]*[.])?[0-9]+$/;
    public static readonly TEXT_PATTERN = /^[a-zA-Z\s\u00C0-\u017F,.'-]+$/;

    protected readonly utility = inject(UiInputFormUtility);
    protected readonly fileUtility = inject(UiInputFileUtility);
    protected readonly conf = inject(ConfService);
    protected readonly i18n = inject(I18nService);

    /** Dimensions decoded per-File by MEDIA_DIMENSION's async check - read back for the {{current_dimension}} message placeholder. */
    protected readonly mediaDimensionCache = new WeakMap<File, { width: number; height: number }>();

    protected readonly signalUiInputValidator: UiInputValueAngularValidatorLookUpType = {
        // REQUIRED
        [UiInputValidationEnum.REQUIRED]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            required((sp as any)[f], { message: rule.message });
        },

        // MIN_LENGTH
        [UiInputValidationEnum.MIN_LENGTH]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            minLength((sp as any)[f], rule.value as number, { message: rule.message });
        },

        // MAX_LENGTH
        [UiInputValidationEnum.MAX_LENGTH]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            maxLength((sp as any)[f], rule.value as number, { message: rule.message });
        },

        // MIN
        [UiInputValidationEnum.MIN]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (val === null || val === undefined || val === '') return null;

                const isNumericField =
                    fi.type === UiInputTypeEnum.NUMBER ||
                    fi.type === UiInputTypeEnum.SLIDER ||
                    fi.type === UiInputTypeEnum.RANGE;

                if (isNumericField) {
                    return Number(val) >= Number(rule.value)
                        ? null
                        : { kind: 'min', message: rule.message };
                }

                const dateVal = new Date(val as any).getTime();
                const minVal = new Date(rule.value as any).getTime();

                if (!isNaN(dateVal) && !isNaN(minVal)) {
                    return dateVal >= minVal
                        ? null
                        : { kind: 'min', message: rule.message };
                }

                return Number(val) >= Number(rule.value)
                    ? null
                    : { kind: 'min', message: rule.message };
            });
        },

        // MAX
        [UiInputValidationEnum.MAX]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (val === null || val === undefined || val === '') return null;

                const isNumericField =
                    fi.type === UiInputTypeEnum.NUMBER ||
                    fi.type === UiInputTypeEnum.SLIDER ||
                    fi.type === UiInputTypeEnum.RANGE;

                if (isNumericField) {
                    return Number(val) <= Number(rule.value)
                        ? null
                        : { kind: 'max', message: rule.message };
                }

                const dateVal = new Date(val as any).getTime();
                const maxVal = new Date(rule.value as any).getTime();

                if (!isNaN(dateVal) && !isNaN(maxVal)) {
                    return dateVal <= maxVal
                        ? null
                        : { kind: 'max', message: rule.message };
                }

                return Number(val) <= Number(rule.value)
                    ? null
                    : { kind: 'max', message: rule.message };
            });
        },

        // PATTERN
        [UiInputValidationEnum.PATTERN]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            pattern((sp as any)[f], rule.value as any, { message: rule.message });
        },

        // EMAIL
        [UiInputValidationEnum.EMAIL]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            // OLDCODE
            // email((sp as any)[f], { message: rule.message });

            // NEWCODE
            email((sp as any)[f], { message: rule.message });
            pattern((sp as any)[f], UI_INPUT_FORM_EMAIL_PATTERN, { message: rule.message });
        },

        // DATE
        [UiInputValidationEnum.DATE]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (!val) return null;
                return this.utility.toValidDate(val) !== null
                    ? null
                    : { kind: 'date', message: rule.message };
            });
        },

        // TIME
        [UiInputValidationEnum.TIME]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (!val) return null;
                return this.isTimeValueValid(val)
                    ? null
                    : { kind: 'time', message: rule.message };
            });
        },

        // DATETIME
        [UiInputValidationEnum.DATETIME]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (!val) return null;

                return this.isDatetimeValueValid(val)
                    ? null
                    : { kind: 'datetime', message: rule.message };
            });
        },

        // URL
        [UiInputValidationEnum.URL]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            pattern((sp as any)[f], UiInputFormValidation.URL_PATTERN, { message: rule.message });
        },

        // MATCH_FIELD
        [UiInputValidationEnum.MATCH_FIELD]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const currentVal = ctx.value();
                const otherVal = ctx.valueOf((sp as any)[rule.value as string]);
                return currentVal === otherVal
                    ? null
                    : { kind: 'mismatch', message: rule.message };
            });
        },

        // COLOR
        [UiInputValidationEnum.COLOR]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            pattern((sp as any)[f], UiInputFormValidation.COLOR_PATTERN, { message: rule.message });
        },

        // DIGIT
        [UiInputValidationEnum.DIGIT]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            pattern((sp as any)[f], UiInputFormValidation.DIGIT_PATTERN, { message: rule.message });
        },

        // DECIMAL
        [UiInputValidationEnum.DECIMAL]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (val === null || val === undefined || val === '') return null;

                return this.isDecimalValueValid(val)
                    ? null
                    : { kind: 'decimal', message: rule.message };
            });
        },

        // TEXT
        [UiInputValidationEnum.TEXT]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const val = ctx.value();
                if (val === null || val === undefined || val === '') return null;

                return this.isTextValueValid(val, true)
                    ? null
                    : { kind: 'text', message: rule.message };
            });
        },

        // FILE_EXTENSION
        [UiInputValidationEnum.FILE_EXTENSION]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const value = ctx.value();
                if (this.utility.isValidationEmpty(value)) return null;

                const files = Array.isArray(value) ? value : [value];
                const allowedExt = this.fileUtility.getAllowedFileExtensions(rule.value);
                const allowedMimeTypes = this.fileUtility.getAllowedMimeTypes(rule.value);
                const isValid = files.every((item) => {
                    const fileName =
                        item instanceof File ? item.name : this.utility.toStringValue(item);
                    return (
                        this.fileUtility.hasAllowedExtension(fileName, allowedExt) &&
                        this.fileUtility.hasAllowedMimeType(item, allowedMimeTypes)
                    );
                });

                return isValid ? null : { kind: 'extension', message: rule.message };
            });
        },

        // FILE_SIZE
        [UiInputValidationEnum.FILE_SIZE]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const value = ctx.value();
                if (this.utility.isValidationEmpty(value)) return null;

                const maxSize = this.fileUtility.getMaxFileSize(rule.value);
                if (maxSize === null) return null;

                const files = Array.isArray(value) ? value : [value];
                const isValid = files.every(
                    (file) => !(file instanceof File) || file.size <= maxSize,
                );

                return isValid ? null : { kind: 'file_size', message: rule.message };
            });
        },

        // MEDIA_DIMENSION
        [UiInputValidationEnum.MEDIA_DIMENSION]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validateAsync((sp as any)[f], {
                params: (ctx) => {
                    const value = ctx.value();
                    if (this.utility.isValidationEmpty(value)) return undefined;

                    const files = (Array.isArray(value) ? value : [value]).filter(
                        (item): item is File => item instanceof File,
                    );
                    return files.length > 0 ? files : undefined;
                },
                factory: (params) => {
                    const stableFiles = computed(() => params(), {
                        equal: (a, b) =>
                            a === b ||
                            (!!a &&
                                !!b &&
                                a.length === b.length &&
                                a.every((file, i) => file === b[i])),
                    });

                    return resource({
                        params: () => stableFiles(),
                        loader: ({ params: files }) =>
                            Promise.all(files.map((file) => this.readMediaDimensionResult(file))),
                    });
                },
                onSuccess: (results) => {
                    const readable = results.filter((r) => r.status === 'ok');
                    if (readable.length !== results.length) {
                        return {
                            kind: 'media_dimension_unsupported',
                            message: 'GL.VALIDATION.MEDIA_DIMENSION_UNSUPPORTED',
                        };
                    }

                    const isValid = readable.every((r) =>
                        this.fileUtility.isMediaDimensionValid(r, rule.value),
                    );
                    return isValid ? null : { kind: 'media_dimension', message: rule.message };
                },
                onError: () => ({
                    kind: 'media_dimension_unsupported',
                    message: 'GL.VALIDATION.MEDIA_DIMENSION_UNSUPPORTED',
                }),
            });
        },

        // MAX_FILES
        [UiInputValidationEnum.MAX_FILES]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            _fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const value = ctx.value();
                if (this.utility.isValidationEmpty(value)) return null;

                const maxFiles = this.fileUtility.getMaxFiles(rule.value);
                if (maxFiles === null) return null;

                return this.fileUtility.countFiles(value) <= maxFiles
                    ? null
                    : { kind: 'max_files', message: rule.message };
            });
        },

        // OPTION_RANGE
        [UiInputValidationEnum.OPTION_RANGE]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                const value = ctx.value();
                if (this.utility.isValidationEmpty(value)) return null;

                if (!fi.option) return null;

                const options = this.utility.getOptionValues(fi.option);
                if (options.length === 0) return null;

                const isValid = this.isOptionValueAllowed(value, fi.option);

                return isValid ? null : { kind: 'option_range', message: rule.message };
            });
        },

        // FN
        [UiInputValidationEnum.FN]: <T>(
            sp: SchemaPathTree<T>,
            f: string,
            _type: UiInputValidationEnum,
            rule: UiInputValidationInfoType,
            fi: UiInputInfoType,
        ) => {
            validate((sp as any)[f], (ctx) => {
                if (typeof rule.value === 'function') {
                    const record: any = ctx.valueOf(sp as any);
                    const fv = record[f];
                    const result = rule.value(fv, fi, record);
                    const valid =
                        typeof result === 'boolean' ? result : result?.valid !== false;

                    return valid ? null : { kind: 'custom', message: rule.message };
                }
                return null;
            });
        },
    };

    public isTimeValueValid(value: any): boolean {
        return UiInputFormValidation.TIME_PATTERN.test(this.utility.toStringValue(value));
    }

    public isDatetimeValueValid(value: any): boolean {
        return (
            this.utility.toValidDate(value) !== null &&
            UiInputFormValidation.DATETIME_TIME_PATTERN.test(this.utility.toStringValue(value))
        );
    }

    public isDecimalValueValid(value: any): boolean {
        return UiInputFormValidation.DECIMAL_PATTERN.test(this.utility.toStringValue(value));
    }

    public isTextValueValid(value: any, requireString: boolean = false): boolean {
        if (requireString && typeof value !== 'string') {
            return false;
        }

        return UiInputFormValidation.TEXT_PATTERN.test(this.utility.toStringValue(value));
    }

    public async readMediaDimensionResult(
        file: File,
    ): Promise<UiInputMediaDimensionValidationResult> {
        const result = await this.fileUtility.readMediaDimensions(
            file,
            file.name,
            this.conf.fileFormatImage,
            this.conf.fileFormatVideo,
        );

        if (result.status === 'ok') {
            this.mediaDimensionCache.set(file, { width: result.width, height: result.height });
        }

        return result;
    }

    public formatCurrentMediaDimension(value: unknown): string | undefined {
        const files = (Array.isArray(value) ? value : [value]).filter(
            (item): item is File => item instanceof File,
        );
        const sizes = files
            .map((file) => this.mediaDimensionCache.get(file))
            .filter((dim): dim is { width: number; height: number } => !!dim)
            .map((dim) => `${dim.width}x${dim.height}px`);

        return sizes.length > 0 ? sizes.join(', ') : undefined;
    }

    public isOptionValueAllowed(value: any, option: UiInputOptionType): boolean {
        return Array.isArray(value)
            ? value.every((item) => this.utility.hasOptionValue(option, item))
            : this.utility.hasOptionValue(option, value);
    }

    public validationMessageParams(fi: UiInputInfoType, value?: unknown): Record<string, any> {
        const validation = fi.validation;
        const allowed = validation?.[UiInputValidationEnum.FILE_EXTENSION]?.value;
        const maxSize = validation?.[UiInputValidationEnum.FILE_SIZE]?.value;
        const mediaDimension = validation?.[UiInputValidationEnum.MEDIA_DIMENSION]?.value;
        const maxFiles = validation?.[UiInputValidationEnum.MAX_FILES]?.value;

        return {
            min_length: validation?.[UiInputValidationEnum.MIN_LENGTH]?.value,
            max_length: validation?.[UiInputValidationEnum.MAX_LENGTH]?.value,
            min: validation?.[UiInputValidationEnum.MIN]?.value,
            max: validation?.[UiInputValidationEnum.MAX]?.value,
            expected: validation?.[UiInputValidationEnum.MATCH_FIELD]?.value,
            allowed:
                allowed === undefined
                    ? undefined
                    : this.fileUtility.getAllowedFileExtensions(allowed).join(', '),
            max_size:
                maxSize === undefined
                    ? undefined
                    : this.fileUtility.formatFileSize(Number(maxSize)),
            current_size:
                maxSize === undefined
                    ? undefined
                    : this.fileUtility.formatCurrentFileSize(value),
            dimension:
                mediaDimension === undefined
                    ? undefined
                    : this.fileUtility.formatMediaDimensionRule(mediaDimension),
            current_dimension:
                mediaDimension === undefined
                    ? undefined
                    : this.formatCurrentMediaDimension(value),
            max_files: maxFiles,
            current_files:
                maxFiles === undefined ? undefined : this.fileUtility.countFiles(value),
        };
    }

    public setSignalFormValidation<T>(
        sp: SchemaPathTree<T>,
        uiInputObj: UiInputObjType,
    ): void {
        const keys = Object.keys(uiInputObj);
        for (let i = 0; i < keys.length; i++) {
            const f = keys[i];
            const fi = uiInputObj[f];

            if (fi?.validation) {
                const rules = Object.entries(fi.validation) as [
                    UiInputValidationEnum,
                    UiInputValidationInfoType,
                ][];

                for (const [validationType, rule] of rules) {
                    const apply = this.signalUiInputValidator[validationType];
                    if (!apply) continue;
                    apply(sp, f, validationType, rule, fi);
                }
            }
        }
    }
}
