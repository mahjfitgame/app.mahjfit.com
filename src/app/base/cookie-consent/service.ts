// file: src/app/base/cookie-consent/service.ts
import { computed, inject, Service } from '@angular/core';
import { PlatformService } from '@libs/platform/service';
import { I18nService } from '@base/internationalization/service';
import { BMCookiePolicyRoute } from '@module/business/cookie-policy/route';
import { COOKIE_CONSENT_I18N_KEY } from '@base/cookie-consent/const';
import { CookieConsentChoiceEnum } from '@base/cookie-consent/enum';
import { CookieConsentState } from '@base/cookie-consent/state';

@Service()
export class CookieConsentService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly state = inject(CookieConsentState);
    private readonly i18n = inject(I18nService);
    private readonly platform = inject(PlatformService);

    // ████ PROPERTIES ██████████████████████████████████████████████████
    /** link to the Cookie Policy page */
    public readonly policyUrl = BMCookiePolicyRoute.absolutePath();

    /** the banner is for the website only, the store apps do not use browser cookie banners */
    public readonly visible = computed<boolean>(() => this.platform.isWeb && this.state.needsChoice());

    constructor() {
        this.i18n.useModule(COOKIE_CONSENT_I18N_KEY);
    }

    // ████ ACTIONS █████████████████████████████████████████████████████
    public acceptAll(): void {
        this.state.setChoice(CookieConsentChoiceEnum.ALL);
    }

    public essentialOnly(): void {
        this.state.setChoice(CookieConsentChoiceEnum.ESSENTIAL);
    }
}
