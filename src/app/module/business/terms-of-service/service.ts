// file: src/app/module/business/terms-of-service/service.ts
import { inject, Service } from '@angular/core';
import { FoundationModuleServiceType } from '@libs/foundation/module/type';
import { BMContactUsRoute } from '@module/business/contact-us/route';
import { BMTermsOfServiceState } from '@module/business/terms-of-service/state';

@Service({ autoProvided: false })
export class BMTermsOfServiceService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly state = inject(BMTermsOfServiceState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████
    public readonly contactUrl = BMContactUsRoute.absolutePath();

    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████
    public initI18n(): void {
        // the page text is written directly in template.html, there is no i18n bundle
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }

    // ████ ACTIONS █████████████████████████████████████████████████████
    /** table of contents click: smooth scroll to the section */
    public goTo(id: string): void {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}
