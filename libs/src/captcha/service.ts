// file: libs/src/captcha/service.ts
import { computed, inject, Service, signal } from '@angular/core';
import { CaptchaCloudflareTurnstile } from '@libs/captcha/cloudflare-turnstile';
import { ConfService } from '@libs/conf/service';
import { LogService } from '@libs/log/service';

/** must be the same as CONFPR_HEADER_KEY_CAPTCHA on the API */
const HEADER_KEY_CAPTCHA = 'captcha-token';

@Service()
export class CaptchaService {
    private readonly vendor = inject(CaptchaCloudflareTurnstile); // change the vendor here only
    private readonly conf = inject(ConfService);
    private readonly log = inject(LogService);

    private readonly token = signal('');

    /** empty site key switches captcha off */
    private readonly enabled = !!this.conf.captchaSiteKey;

    /** use it to disable the submit button */
    public readonly isReady = computed(() => !this.enabled || !!this.token());

    public async show(element: HTMLElement): Promise<void> {
        if (!this.enabled) return;

        try {
            await this.vendor.render(element, this.conf.captchaSiteKey, (token) => this.token.set(token));
        } catch (error: unknown) {
            this.log.error('[CaptchaService] widget failed', error);
        }
    }

    /** pass it as `headers` of the API call */
    public headers(): Record<string, string> {
        return this.enabled ? { [HEADER_KEY_CAPTCHA]: this.token() } : {};
    }

    /** call after every API call, a token works only once */
    public reset(): void {
        this.token.set('');
        this.vendor.reset();
    }

    public remove(): void {
        this.token.set('');
        this.vendor.remove();
    }
}
