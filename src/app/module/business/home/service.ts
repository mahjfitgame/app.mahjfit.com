// file: src/app/module/business/home/service.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { I18nService } from "@base/internationalization/service";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
import { SignupRoute } from "@module/shared/preboarding/signup/route";
import { BM_HOME_I18N_KEY } from "./const";
import { BMHomeState } from "./state";

@Service({ autoProvided: false })
export class BMHomeService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);

    public readonly state = inject(BMHomeState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████

    /** both "Create Your Free Account" CTAs. ⚠ class field is safe (Rule 7) */
    public readonly signupUrl = SignupRoute.absolutePathArr();

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████

    public initI18n(): void {
        this.i18n.useModule(BM_HOME_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }
}
