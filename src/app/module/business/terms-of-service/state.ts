// file: src/app/module/business/terms-of-service/state.ts
import { inject, Service } from '@angular/core';
import { ConfService } from '@libs/conf/service';
import { LogService } from '@libs/log/service';
import { SignalStateService } from '@libs/signal-state/service';
import { GlobalProgressBarService } from '@base/global-progress-bar/service';
import { ContextProfileService } from '@libs/context-profile/service';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { FoundationModuleStateType } from '@libs/foundation/module/type';
import { BM_TERMS_OF_SERVICE_STATE_STORE_KEY } from '@module/business/terms-of-service/const';

/** static page, nothing to keep. the state exists only because the module standard asks for one */
@Service({ autoProvided: false })
export class BMTermsOfServiceState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    /** ⚠ all five are REQUIRED by FoundationModuleStateType */
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_TERMS_OF_SERVICE_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}
    public override onDeactivate(): void {}
}
