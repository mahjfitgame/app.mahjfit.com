// file: src/app/area/open/service.ts
import { inject, Service } from "@angular/core";
import type { LeadCreateInputDto } from "@bfw/api-sdk/graphql/endpoints/shared";
import { BfwApiSdkError } from "@bfw/api-sdk/core";
import { TranslocoService } from "@jsverse/transloco";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { I18nService } from "@base/internationalization/service";
import { NotifyService } from "@base/notify/service";
import { NotifyBannerService } from "@base/notify-banner/service"; // NEWCODE
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { UtilityService } from "@libs/utility/service";
import { FoundationNavPositionEnum } from "@libs/foundation/nav/enum";
import { OpenAreaLayoutState } from "@area/open/state";
import { OPEN_AREA_I18N_KEY, OPEN_AREA_NEWSLETTER_LEAD_SUBJECT, OPEN_AREA_UI } from "@area/open/const";
import { BMHomeRoute } from "@module/business/home/route";
import { SigninRoute } from "@module/shared/preboarding/signin/route";
import { SignupRoute } from "@module/shared/preboarding/signup/route";

@Service({ autoProvided: false })
export class OpenAreaLayoutService {

    public FoundationNavPositionEnum = FoundationNavPositionEnum;
    public readonly ui = OPEN_AREA_UI;

    public readonly state = inject(OpenAreaLayoutState);

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly utility = inject(UtilityService);

    /**
     * logo + auth links. menu urls live in nav/state.ts
     * ⚠ class fields are safe (Rule 7): DI builds this after AreaRoute.routes() filled FoundationModulePath
     */
    public readonly homeUrl = BMHomeRoute.absolutePathArr();
    public readonly signinUrl = SigninRoute.absolutePathArr();
    public readonly signupUrl = SignupRoute.absolutePathArr();

    private readonly api = inject(BfwApiService);
    private readonly i18n = inject(I18nService);
    private readonly transloco = inject(TranslocoService);
    private readonly notify = inject(NotifyService);
    // NEWCODE: footer newsletter messages show in a scoped banner under the form
    private readonly banner = inject(NotifyBannerService);
    public readonly newsletterScope = 'newsletter';
    // NEWCODE

    // ████ FOOTER NEWSLETTER ███████████████████████████████████████████
    /** Subscribe button: saves the email as a Lead with subject "Newsletter" */
    public async subscribe(): Promise<void> {
        if (this.state.newsletterIsSaving()) return;

        this.state.newsletterForm().markAsTouched();
        if (this.state.newsletterForm().invalid()) return;

        // NEWCODE: remove the previous newsletter message before a new attempt
        this.banner.state.clearScope(this.newsletterScope);
        // NEWCODE
        this.state.setNewsletterIsSaving(true);
        try {
            const input: LeadCreateInputDto = {
                email: this.state.newsletterForm().value().email.trim(),
                subject: OPEN_AREA_NEWSLETTER_LEAD_SUBJECT,
                to_uar_id: 0,
            };
            const created = await this.api.sdk.graphql.lead.create({ input: [input], selection: { id: true } });
            if (!created.data[0]?.id) throw new Error('lead create returned no id');

            /* OLDCODE
            this.notify.success(this.transloco.translate('OPEN_AREA.NEWSLETTER.SUCCESS'));
            OLDCODE */
            /* NEWCODE */
            this.banner.success(this.transloco.translate('OPEN_AREA.NEWSLETTER.SUCCESS'), 30, false, this.newsletterScope);
            /* NEWCODE */
            this.state.newsletterReset();
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[OPEN NEWSLETTER FAILED]', error);
            /* OLDCODE
            this.notify.error(error.errors()[0] ?? this.transloco.translate('OPEN_AREA.NEWSLETTER.FAILED'));
            OLDCODE */
            /* NEWCODE */
            this.banner.error(error.errors()[0] ?? this.transloco.translate('OPEN_AREA.NEWSLETTER.FAILED'), 0, false, this.newsletterScope);
            /* NEWCODE */
        } finally {
            this.state.setNewsletterIsSaving(false);
        }
    }

    constructor() {
        this.i18n.useModule(OPEN_AREA_I18N_KEY);
    }
}
