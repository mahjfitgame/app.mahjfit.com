// file: src/app/module/business/profile/account/state.ts
import { computed, inject, Service, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { ConfService } from '@libs/conf/service';
import { SignalStateService } from '@libs/signal-state/service';
import { UrlState } from '@libs/url/state';
import { FoundationActionEnum } from '@libs/foundation/action/enum';
import { FoundationRouteDefaultParamEnum } from '@libs/foundation/route/enum';
import { UiInputTypeEnum } from '@base/ui-input/form/enum';
import { UiInputFormValidation } from '@base/ui-input/form/validation';
import type { UiInputObjType, UiInputValidationInfoType } from '@base/ui-input/form/type';
import { GeoCountryPhoneCodeUtility } from '@module/shared/geo/country-phone-code/utility';

import { BMProfileState } from '@module/business/profile/state';
import { BMProfileUtility } from '@module/business/profile/utility';
import { BMProfileAccountStatusEnum } from '@module/business/profile/enum';
import type { BMProfilePhoneType, BMProfileUserRecordType } from '@module/business/profile/type';
import { BMProfileAccountRoute } from '@module/business/profile/account/route';
import { BM_PROFILE_ACCOUNT_STATE_STORE_KEY } from '@module/business/profile/account/const';
import type {
    BMProfileAccountFormKeyType,
    BMProfileAccountFormModelType,
    BMProfileAccountUploadKeyType,
    BMProfileAccountUploadModelType,
} from '@module/business/profile/account/type';

@Service({ autoProvided: false })
export class BMProfileAccountState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly profile = inject(BMProfileState);
    private readonly url = inject(UrlState);
    private readonly profileUtility = inject(BMProfileUtility);
    private readonly uiifValidation = inject(UiInputFormValidation);
    private readonly phoneCode = inject(GeoCountryPhoneCodeUtility);
    private readonly conf = inject(ConfService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_PROFILE_ACCOUNT_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

    // ██████████████████████████████████████████████████████████████████
    // ████ record ██████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** the shell's User row; Account has no loader of its own */
    public readonly record = this.profile.me;
    public readonly recordError = this.profile.meError;

    // ██████████████████████████████████████████████████████████████████
    // ████ FIELD_OBJ ███████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** username, primary email or primary mobile: at least one (the api's AnyOneRequired) */
    private readonly anyOneRequired: UiInputValidationInfoType = {
        value: (_value: unknown, _fi: unknown, record: BMProfileAccountFormModelType) =>
            !!record.username || !!record.primary_email || !!record.primary_mobile,
        message: 'BM_PROFILE.ACCOUNT.ERROR.ANY_ONE_REQUIRED',
    };

    /** the api rejects a number without its dial code */
    private ccRequiredWith(numberKey: 'primary_mobile' | 'whatsapp' | 'recovery_mobile'): UiInputValidationInfoType {
        return {
            value: (code: unknown, _fi: unknown, record: BMProfileAccountFormModelType) =>
                !record[numberKey] || code != null,
            message: 'GL.VALIDATION.REQUIRED',
        };
    }

    public readonly BASIC_DETAILS_FIELD_OBJ: UiInputObjType = {
        fname: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.FNAME',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.FNAME_PH',
            type: UiInputTypeEnum.TEXT,
            colspan: 4,
            validation: {
                max_length: { value: 32, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        mname: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.MNAME',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.MNAME_PH',
            type: UiInputTypeEnum.TEXT,
            colspan: 4,
            validation: {
                max_length: { value: 32, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        lname: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.LNAME',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.LNAME_PH',
            type: UiInputTypeEnum.TEXT,
            colspan: 4,
            validation: {
                max_length: { value: 32, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        username: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.USERNAME',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.USERNAME_PH',
            type: UiInputTypeEnum.TEXT,
            colspan: 6,
            validation: {
                fn: this.anyOneRequired,
                min_length: { value: 5, message: 'GL.VALIDATION.MIN_LENGTH' },
                max_length: { value: 128, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        url_slug: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.URL_SLUG',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.URL_SLUG_PH',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.URL_SLUG_HINT',
            type: UiInputTypeEnum.TEXT,
            colspan: 6,
            validation: {
                max_length: { value: 255, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
    };

    public readonly EMAIL_FIELD_OBJ: UiInputObjType = {
        primary_email: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.PRIMARY_EMAIL',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.PRIMARY_EMAIL_PH',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.PRIMARY_EMAIL_HINT',
            type: UiInputTypeEnum.EMAIL,
            colspan: 6,
            validation: {
                fn: this.anyOneRequired,
                email: { value: true, message: 'GL.VALIDATION.EMAIL' },
                max_length: { value: 128, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        recovery_email: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.RECOVERY_EMAIL',
            placeholder: 'BM_PROFILE.ACCOUNT.FIELD.RECOVERY_EMAIL_PH',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.RECOVERY_EMAIL_HINT',
            type: UiInputTypeEnum.EMAIL,
            colspan: 6,
            validation: {
                email: { value: true, message: 'GL.VALIDATION.EMAIL' },
                max_length: { value: 128, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
    };

    public readonly PHONE_FIELD_OBJ: UiInputObjType = {
        primary_mobile_cc: {
            ...this.phoneCode.field('BM_PROFILE.ACCOUNT.FIELD.PRIMARY_MOBILE_CC'),
            validation: { fn: this.ccRequiredWith('primary_mobile') },
        },
        primary_mobile: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.PRIMARY_MOBILE',
            placeholder: '2025550143',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.PRIMARY_MOBILE_HINT',
            type: UiInputTypeEnum.TEL,
            colspan: 8,
            validation: {
                fn: this.anyOneRequired,
                max_length: { value: 16, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        whatsapp_cc: {
            ...this.phoneCode.field('BM_PROFILE.ACCOUNT.FIELD.WHATSAPP_CC'),
            validation: { fn: this.ccRequiredWith('whatsapp') },
        },
        whatsapp: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.WHATSAPP',
            placeholder: '2025550143',
            type: UiInputTypeEnum.TEL,
            colspan: 8,
            validation: {
                max_length: { value: 16, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        recovery_mobile_cc: {
            ...this.phoneCode.field('BM_PROFILE.ACCOUNT.FIELD.RECOVERY_MOBILE_CC'),
            validation: { fn: this.ccRequiredWith('recovery_mobile') },
        },
        recovery_mobile: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.RECOVERY_MOBILE',
            placeholder: '2025550143',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.RECOVERY_MOBILE_HINT',
            type: UiInputTypeEnum.TEL,
            colspan: 8,
            validation: {
                max_length: { value: 16, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
    };

    /** sizes and count mirror the sdk's UserUploadFileFieldEnum.FILE_PROFILE_PHOTO */
    public readonly PHOTO_FIELD_OBJ: UiInputObjType = {
        file_profile_photo: {
            label: 'BM_PROFILE.ACCOUNT.FIELD.PHOTO',
            hint: 'BM_PROFILE.ACCOUNT.FIELD.PHOTO_HINT',
            type: UiInputTypeEnum.FILE,
            colspan: 12,
            fr_field: 'file_profile_photo_url',
            validation: {
                file_extension: { value: this.conf.fileFormatImage, message: 'GL.VALIDATION.FILE_EXTENSION' },
                file_size: { value: 5 * 1024 * 1024, message: 'GL.VALIDATION.FILE_SIZE' },
                max_files: { value: 1, message: 'GL.VALIDATION.MAX_FILES' },
            },
            file: {
                is_image: true,
                advance: { image_editor: true, webcam: true, compressor: true },
            },
            slideshow: {},
        },
    };

    // ██████████████████████████████████████████████████████████████████
    // ████ url █████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly urlIsUpdate = computed<boolean>(() =>
        this.url.activatedRouteFirstSegment() === FoundationActionEnum.UPDATE,
    );

    public readonly urlIsUpload = computed<boolean>(() =>
        this.url.activatedRouteFirstSegment() === FoundationActionEnum.UPLOAD,
    );

    public readonly urlIndex = this.url.getRouteParam(FoundationRouteDefaultParamEnum.INDEX);

    // ██████████████████████████████████████████████████████████████████
    // ████ view ████████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    public readonly viewStatus = computed<BMProfileAccountStatusEnum>(() =>
        this.profileUtility.getAccountStatus(this.record()),
    );

    public readonly viewPrimaryMobile = computed<BMProfilePhoneType | null>(() =>
        this.profile.phone(this.record()?.primary_mobile, this.record()?.primary_mobile_cc),
    );
    public readonly viewWhatsapp = computed<BMProfilePhoneType | null>(() =>
        this.profile.phone(this.record()?.whatsapp, this.record()?.whatsapp_cc),
    );
    public readonly viewRecoveryMobile = computed<BMProfilePhoneType | null>(() =>
        this.profile.phone(this.record()?.recovery_mobile, this.record()?.recovery_mobile_cc),
    );

    public readonly viewIsEmailPending = computed<boolean>(() => {
        const record = this.record();
        return !!record?.primary_email && !record.pemail_verified;
    });

    public readonly viewIsMobilePending = computed<boolean>(() => {
        const record = this.record();
        return !!record?.primary_mobile && !record.pmobile_verified;
    });

    private readonly viewCanUpdate = BMProfileAccountRoute.hasPermittedAction(FoundationActionEnum.UPDATE);
    private readonly viewCanUpload = BMProfileAccountRoute.hasPermittedAction(FoundationActionEnum.UPLOAD);
    private readonly viewCanUploadDelete = BMProfileAccountRoute.hasPermittedAction(FoundationActionEnum.UPLOAD_DELETE);

    public readonly viewUpdateActionPath = computed<string | null>(() => {
        const keyid = this.record()?.keyid;
        return this.viewCanUpdate && keyid ? BMProfileAccountRoute.absolutePathUpdate(keyid) : null;
    });

    public readonly viewUploadActionPath = computed<string | null>(() => {
        const keyid = this.record()?.keyid;
        return this.viewCanUpload && keyid ? BMProfileAccountRoute.absolutePathUpload(keyid) : null;
    });

    // ██████████████████████████████████████████████████████████████████
    // ████ _form ███████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly formKeys = Object.keys({
        ...this.BASIC_DETAILS_FIELD_OBJ,
        ...this.EMAIL_FIELD_OBJ,
        ...this.PHONE_FIELD_OBJ,
    }) as BMProfileAccountFormKeyType[];

    /** filled by formReset() only (service effect) */
    private readonly _formModel = signal<BMProfileAccountFormModelType>(this.formModelBuild(null));

    public readonly form = form(this._formModel, (p) => {
        this.uiifValidation.setSignalFormValidation(p, this.BASIC_DETAILS_FIELD_OBJ);
        this.uiifValidation.setSignalFormValidation(p, this.EMAIL_FIELD_OBJ);
        this.uiifValidation.setSignalFormValidation(p, this.PHONE_FIELD_OBJ);
    });

    private readonly _formIsSaving = signal<boolean>(false);
    public readonly formIsSaving = this._formIsSaving.asReadonly();

    /** Cancel, and where the form goes after a save or a missing record */
    public readonly formCloseActionPath: string = BMProfileAccountRoute.absolutePath();

    /** update or upload mode, but not my record (another keyid in the url, or the load ended empty) */
    public readonly formHasNoRecord = computed<boolean>(() => {
        if (!this.urlIsUpdate() && !this.urlIsUpload()) return false;
        const index = this.urlIndex();
        const mine = this.profile.meKeyid();
        if (index !== null && mine !== null && index !== mine) return true;
        return !this.profile.meLoading() && this.record() === null;
    });

    public setFormIsSaving(value: boolean): void {
        this._formIsSaving.set(value);
    }

    public formReset(): void {
        this.form().reset(this.formModelBuild(this.record()));
    }

    /** dial codes are normalized to the picker's key ("91") */
    private formModelBuild(record: BMProfileUserRecordType | null): BMProfileAccountFormModelType {
        return Object.fromEntries(this.formKeys.map((key) => [
            key,
            key.endsWith('_cc') ? GeoCountryPhoneCodeUtility.normalize(record?.[key]) : (record?.[key] ?? null),
        ])) as BMProfileAccountFormModelType;
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _upload █████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly _uploadModel = signal<BMProfileAccountUploadModelType>({ file_profile_photo: null });

    public readonly uploadForm = form(this._uploadModel, (p) => {
        this.uiifValidation.setSignalFormValidation(p, this.PHOTO_FIELD_OBJ);
    });

    private readonly _uploadIsSaving = signal<boolean>(false);

    /** flips only on open, so a reload after a save never resets the picker */
    public readonly uploadIsReady = computed<boolean>(() => this.urlIsUpload() && this.record() !== null);

    public readonly uploadCanDelete = computed<boolean>(() => this.viewCanUploadDelete && !this._uploadIsSaving());

    public setUploadIsSaving(value: boolean): void {
        this._uploadIsSaving.set(value);
    }

    /** a NEW File (a string is the saved name), valid, and nothing running */
    public uploadCanSave(fkey: BMProfileAccountUploadKeyType): boolean {
        const field = this.uploadForm[fkey]();
        return field.value() instanceof File && field.valid() && !this._uploadIsSaving();
    }

    /** ⚠ reset to the file NAME, never null: the picker hides the current image and its 🗑 without one */
    public uploadReset(): void {
        this.uploadForm().reset({ file_profile_photo: this.record()?.file_profile_photo ?? null });
    }

    public uploadSetFile(fkey: BMProfileAccountUploadKeyType, fileName: string | null): void {
        this.uploadForm[fkey]().value.set(fileName);
    }
}
