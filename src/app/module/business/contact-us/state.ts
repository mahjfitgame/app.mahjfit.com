// file: src/app/module/business/contact-us/state.ts
import { inject, Service, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { Lead } from '@bfw/api-sdk/graphql/endpoints/shared';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { SignalStateService } from '@libs/signal-state/service';
import { UiInputTypeEnum } from '@base/ui-input/form/enum';
import { UiInputFormValidation } from '@base/ui-input/form/validation';
import type { UiInputObjType } from '@base/ui-input/form/type';
import { BM_CONTACT_US_STATE_STORE_KEY } from '@module/business/contact-us/const';
import type { BMContactUsFormModelType } from '@module/business/contact-us/type';

@Service({ autoProvided: false })
export class BMContactUsState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    private readonly uiifValidation = inject(UiInputFormValidation);
    private readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_CONTACT_US_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
        this.api.sdk.graphql.initialize(Lead);
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

    // ██████████████████████████████████████████████████████████████████
    // ████ FIELD_OBJ ███████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** colspan is out of 12: first/last name, email/phone share a row; comment uses the full row */
    public readonly FORM_FIELD_OBJ: UiInputObjType = {
        fname: {
            label: 'BM_CONTACT_US.FORM.FNAME',
            placeholder: 'BM_CONTACT_US.FORM.FNAME_PLACEHOLDER',
            type: UiInputTypeEnum.TEXT,
            mat_icon_prepend: 'person',
            colspan: 6,
            validation: {
                required: { value: true, message: 'GL.VALIDATION.REQUIRED' },
                max_length: { value: 32, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        lname: {
            label: 'BM_CONTACT_US.FORM.LNAME',
            placeholder: 'BM_CONTACT_US.FORM.LNAME_PLACEHOLDER',
            type: UiInputTypeEnum.TEXT,
            mat_icon_prepend: 'badge',
            colspan: 6,
            validation: {
                required: { value: true, message: 'GL.VALIDATION.REQUIRED' },
                max_length: { value: 32, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        email: {
            label: 'BM_CONTACT_US.FORM.EMAIL',
            placeholder: 'BM_CONTACT_US.FORM.EMAIL_PLACEHOLDER',
            type: UiInputTypeEnum.EMAIL,
            mat_icon_prepend: 'alternate_email',
            colspan: 12,
            validation: {
                required: { value: true, message: 'GL.VALIDATION.REQUIRED' },
                email: { value: true, message: 'GL.VALIDATION.EMAIL' },
                max_length: { value: 128, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
        /*phone: {
            label: 'BM_CONTACT_US.FORM.PHONE',
            placeholder: 'BM_CONTACT_US.FORM.PHONE_PLACEHOLDER',
            hint: 'BM_CONTACT_US.FORM.PHONE_HINT',
            type: UiInputTypeEnum.TEL,
            mat_icon_prepend: 'call',
            colspan: 6,
            validation: {
                max_length: { value: 16, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },*/
        comment: {
            label: 'BM_CONTACT_US.FORM.COMMENT',
            placeholder: 'BM_CONTACT_US.FORM.COMMENT_PLACEHOLDER',
            type: UiInputTypeEnum.TEXTAREA,
            colspan: 12,
            textarea: { min_rows: 6, max_rows: 12 },
            validation: {
                required: { value: true, message: 'GL.VALIDATION.REQUIRED' },
                min_length: { value: 10, message: 'GL.VALIDATION.MIN_LENGTH' },
                max_length: { value: 1000, message: 'GL.VALIDATION.MAX_LENGTH' },
            },
        },
    };

    // ██████████████████████████████████████████████████████████████████
    // ████ _form ███████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    private readonly _formModel = signal<BMContactUsFormModelType>(this.formModelBuild());

    public readonly form = form(this._formModel, (p) => {
        this.uiifValidation.setSignalFormValidation(p, this.FORM_FIELD_OBJ);
    });

    /** true from the click on Send until the answer is back: the button is disabled meanwhile */
    private readonly _formIsSaving = signal<boolean>(false);
    public readonly formIsSaving = this._formIsSaving.asReadonly();

    public setFormIsSaving(value: boolean): void {
        this._formIsSaving.set(value);
    }

    /** empty form, fields back to untouched */
    public formReset(): void {
        this.form().reset(this.formModelBuild());
    }

    /** the one empty form, used at start and by formReset() */
    private formModelBuild(): BMContactUsFormModelType {
        return { fname: '', lname: '', email: '', phone: '', comment: '' };
    }
}
