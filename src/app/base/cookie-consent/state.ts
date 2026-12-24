// file: src/app/base/cookie-consent/state.ts
import { computed, Service } from '@angular/core';
import { SignalStateService } from '@libs/signal-state/service';
import { CookieConsentChoiceEnum } from '@base/cookie-consent/enum';
import { COOKIE_CONSENT_FIELD_CHOICE, COOKIE_CONSENT_STATE_STORE_KEY } from '@base/cookie-consent/const';

@Service()
export class CookieConsentState extends SignalStateService {

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = COOKIE_CONSENT_STATE_STORE_KEY;

    // ████ SAVED CHOICE ████████████████████████████████████████████████
    /** null = the user has not chosen yet. kept in this browser, so the banner shows once */
    private readonly _choice = this.localStoragePersistSignal<CookieConsentChoiceEnum | null>(
        COOKIE_CONSENT_FIELD_CHOICE,
        null,
        {
            debounceMs: 0,
            crossTab: true,
            deleteOnNull: true,
            validate: (value: unknown): value is CookieConsentChoiceEnum | null =>
                value === null || Object.values(CookieConsentChoiceEnum).includes(value as CookieConsentChoiceEnum),
        },
    );
    public readonly choice = this._choice.asReadonly();

    /**
     * ⚠ the saved value loads a moment after start. wait for ready(), otherwise
     * a returning user would see the banner flash for a split second
     */
    public readonly needsChoice = computed<boolean>(() => this.ready() && this._choice() === null);

    /** for future use: true only when the user accepted everything (analytics etc. must check this) */
    public readonly optionalAllowed = computed<boolean>(() => this._choice() === CookieConsentChoiceEnum.ALL);

    constructor() {
        super();
        // persisted signals must be declared first, then initialised
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

    // ████ ACTIONS █████████████████████████████████████████████████████
    public setChoice(choice: CookieConsentChoiceEnum): void {
        this._choice.set(choice);
    }
}
