// file: src/app/module/business/contact-us/service.ts
import { inject, Service } from '@angular/core';
import { BfwApiSdkError } from '@bfw/api-sdk/core';
import type { LeadCreateInputDto } from '@bfw/api-sdk/graphql/endpoints/shared';
import { TranslocoService } from '@jsverse/transloco';
import { FoundationModuleServiceType } from '@libs/foundation/module/type';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { LogService } from '@libs/log/service';
import { I18nService } from '@base/internationalization/service';
import { NotifyService } from '@base/notify/service';
// NEWCODE: all contact-us messages show as an inline banner above the form
import { NotifyBannerService } from '@base/notify-banner/service';
// NEWCODE
import { BM_CONTACT_US_I18N_KEY, BM_CONTACT_US_LEAD_SUBJECT } from '@module/business/contact-us/const';
import { BMContactUsState } from '@module/business/contact-us/state';
import type { BMContactUsFormModelType } from '@module/business/contact-us/type';
// NEWCODE
import { CaptchaService } from '@libs/captcha/service';

@Service({ autoProvided: false })
export class BMContactUsService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly state = inject(BMContactUsState);
    private readonly i18n = inject(I18nService);
    private readonly transloco = inject(TranslocoService);
    private readonly notify = inject(NotifyService);
    // NEWCODE
    private readonly banner = inject(NotifyBannerService);
    // NEWCODE
    private readonly api = inject(BfwApiService);
    private readonly log = inject(LogService);
    public readonly captcha = inject(CaptchaService); // NEWCODE

    constructor() {
        // NEWCODE: banner state is global, drop alerts left by another page
        this.banner.state.clearAlert();
        // NEWCODE
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████
    public initI18n(): void {
        this.i18n.useModule(BM_CONTACT_US_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }

    // ████ ACTIONS █████████████████████████████████████████████████████
    /** Send button: disabled while sending, enabled again when the answer is back */
    public async submit(): Promise<void> {
        if (this.state.formIsSaving()) return;

        if (this.state.form().invalid()) return;

        // NEWCODE: remove the previous message before a new attempt
        this.banner.state.clearAlert();
        // NEWCODE
        this.state.setFormIsSaving(true);

        try {
            await this.sendMessage(this.state.form().value());

            /* OLDCODE
            this.notify.success(this.transloco.translate('BM_CONTACT_US.MESSAGE.SENT_SUCCESS'));
            OLDCODE */
            /* NEWCODE */
            this.banner.success(this.transloco.translate('BM_CONTACT_US.MESSAGE.SENT_SUCCESS'));
            /* NEWCODE */
            this.state.formReset();
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM CONTACT US SEND FAILED]', error);
            /* OLDCODE
            this.notify.error(error.errors()[0] ?? this.transloco.translate('BM_CONTACT_US.MESSAGE.SEND_FAILED'));
            OLDCODE */
            /* NEWCODE */
            this.banner.error(error.errors()[0] ?? this.transloco.translate('BM_CONTACT_US.MESSAGE.SEND_FAILED'));
            /* NEWCODE */
        } finally {
            this.state.setFormIsSaving(false);
            this.captcha.reset(); // NEWCODE
        }
    }

    /** saves the message as a Lead */
    private async sendMessage(message: BMContactUsFormModelType): Promise<void> {
        const input: LeadCreateInputDto = {
            fname: message.fname.trim(),
            lname: message.lname.trim(),
            email: message.email.trim(),
            subject: BM_CONTACT_US_LEAD_SUBJECT,
            comment: message.comment.trim(),
            to_uar_id: 0,
        };

        const created = await this.api.sdk.graphql.lead.create({
            input: [input],
            selection: { id: true },
            headers: this.captcha.headers(), // NEWCODE
        });

        if (!created.data[0]?.id) {
            throw new Error('lead create returned no id');
        }
    }
}
