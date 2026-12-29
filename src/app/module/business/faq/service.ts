// file: src/app/module/business/faq/service.ts
import { effect, inject, Service, untracked } from '@angular/core';
import { FoundationModuleServiceType } from '@libs/foundation/module/type';
import { I18nService } from '@base/internationalization/service';
import { NotifyService } from '@base/notify/service';
import { BMContactUsRoute } from '@module/business/contact-us/route';
import { BM_FAQ_I18N_KEY } from '@module/business/faq/const';
import { BMFaqState } from '@module/business/faq/state';

@Service({ autoProvided: false })
export class BMFaqService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly state = inject(BMFaqState);
    private readonly i18n = inject(I18nService);
    private readonly notify = inject(NotifyService);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████
    public readonly contactUrl = BMContactUsRoute.absolutePath();

    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();

        // a failed load shows a toast (the page also shows a retry card)
        effect(() => {
            const error = this.state.error();
            if (error) {
                untracked(() => this.notify.error(error.message));
            }
        });
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████
    public initI18n(): void {
        this.i18n.useModule(BM_FAQ_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }

    // ████ ACTIONS █████████████████████████████████████████████████████
    /** chip click: '' = All, otherwise show only that category */
    public selectCategory(keyid: string): void {
        this.state.activeCategoryKeyid.set(keyid);
        this.state.openFaqKeyid.set('');
    }

    /** open a question, clicking the open one closes it */
    public toggleFaq(keyid: string): void {
        this.state.openFaqKeyid.update((open) => (open === keyid ? '' : keyid));
    }
}
