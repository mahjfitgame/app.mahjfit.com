// file: src/app/module/business/dashboard/service.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { I18nService } from "@base/internationalization/service";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
import { BMGameRoute } from "@module/business/game/route";
import { BM_DASHBOARD_I18N_KEY } from "./const";
import { BMDashboardState } from "./state";

@Service({ autoProvided: false })
export class BMDashboardService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);
    public readonly ctxp = inject(ContextProfileService);

    public readonly state = inject(BMDashboardState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████

    public readonly gameUrl = BMGameRoute.absolutePathArr();

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████

    public initI18n(): void {
        this.i18n.useModule(BM_DASHBOARD_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }
}
