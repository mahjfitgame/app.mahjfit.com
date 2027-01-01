// file: libs/src/captcha/cloudflare-turnstile.ts
// The only file that knows Cloudflare. To change the captcha vendor, add a file like this one.
import { Service } from '@angular/core';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

@Service()
export class CaptchaCloudflareTurnstile {
    private widgetId?: string;
    private script?: Promise<void>;

    /** draws the widget inside the element, onToken gets '' when the token is no longer usable */
    public async render(element: HTMLElement, siteKey: string, onToken: (token: string) => void): Promise<void> {
        await this.loadScript();

        // user already left the page
        if (!element.isConnected) return;

        this.widgetId = this.api().render(element, {
            sitekey: siteKey,
            callback: onToken,
            'expired-callback': () => onToken(''),
            'error-callback': () => onToken(''),
        });
    }

    /** a token works only once, this asks for a new one */
    public reset(): void {
        if (this.widgetId) this.api().reset(this.widgetId);
    }

    public remove(): void {
        if (this.widgetId) this.api().remove(this.widgetId);
        this.widgetId = undefined;
    }

    private api(): any {
        return (window as any).turnstile;
    }

    /** adds the Cloudflare script tag, only once */
    private loadScript(): Promise<void> {
        return this.script ??= new Promise<void>((resolve, reject) => {
            const tag = document.createElement('script');
            tag.src = SCRIPT_URL;
            tag.onload = () => resolve();
            tag.onerror = () => {
                tag.remove();
                this.script = undefined; // try again next time
                reject(new Error('captcha script failed to load'));
            };
            document.head.appendChild(tag);
        });
    }
}
