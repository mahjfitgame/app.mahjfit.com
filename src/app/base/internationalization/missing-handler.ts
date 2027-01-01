// file: src/app/base/internationalization/missing-handler.ts
import { Injectable, isDevMode } from '@angular/core';
import { TranslocoConfig, TranslocoMissingHandler } from '@jsverse/transloco';

/**
 * Prevents raw i18n keys (e.g. "BM_HOME.TITLE" or "GL.APP.TITLE") from ever flashing
 * or leaking into the UI, attributes, or document.title.
 * Logs a warning in dev mode so real typos remain easy to catch.
 */
@Injectable({ providedIn: 'root' })
export class SilentMissingHandler implements TranslocoMissingHandler {
    public handle(key: string, _config: TranslocoConfig): string {
        if (isDevMode()) {
            console.warn(`[i18n] Missing translation key: "${key}"`);
        }
        return '';
    }
}
