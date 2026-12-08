// file: src/app/module/business/home/state.ts
/* OLDCODE
import { inject, Service } from "@angular/core";
OLDCODE */
/* NEWCODE */
import { computed, inject, Service } from "@angular/core";
import { SignupRoute } from "@module/shared/preboarding/signup/route";
// OLDCODE: import { BMGameRoute } from "@module/business/game/route";
import { BMNewGameRoute } from "@module/business/new-game/route"; // NEWCODE
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { BM_HOME_STATE_STORE_KEY } from "./const";

@Service({ autoProvided: false })
export class BMHomeState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    /** ⚠ all five are REQUIRED by FoundationModuleStateType */
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = BM_HOME_STATE_STORE_KEY;

    /**
     * "Start New Game" CTA link for signed in users.
     * ⚠ placeholder: `[]` keeps the user on the current page (acts like "#").
     * when the start game page exists, swap to `<StartGameRoute>.absolutePathArr()`, no template change needed.
     */
    
    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████
    /**
     * both home CTAs: signed out -> "Create Your Free Account", signed in -> play icon + "Start New Game".
     * `label` is a transloco key (home/i18n/*.json), `icon` is a material symbol name or null for no icon.
     * ⚠ must stay below `startGameUrl` and `ctxp`
     */
    public readonly cta = computed<{ label: string; icon: string | null; url: string[] }>(() =>
        this.ctxp.state.authenticated()
            // OLDCODE: ? { label: 'BM_HOME.CTA.START_NEW_GAME', icon: 'play_arrow', url: BMGameRoute.absolutePathArr() }
            ? { label: 'BM_HOME.CTA.START_NEW_GAME', icon: 'play_arrow', url: BMNewGameRoute.absolutePathArr() } // NEWCODE
            : { label: 'BM_HOME.CTA.CREATE_ACCOUNT', icon: null, url: SignupRoute.absolutePathArr() }
    );

    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████
    // n/a

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // n/a

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    // n/a
}
