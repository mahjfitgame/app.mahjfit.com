// file: src/app/base/internationalization/runtime-cache.ts
import { Injectable } from '@angular/core';

/**
 * Root-scoped registry of which module keys are already loaded per language
 * (via public bundle, SSR TransferState, or prior route loads).
 * Avoids circular DI (I18nService -> TranslocoService -> I18nLoader).
 */
@Injectable({ providedIn: 'root' })
export class I18nRuntimeCache {
    private readonly loadedKeysByLang = new Map<string, Set<string>>();

    public markModulesLoaded(lang: string, moduleKeys: Iterable<string>): void {
        let set = this.loadedKeysByLang.get(lang);
        if (!set) {
            set = new Set<string>();
            this.loadedKeysByLang.set(lang, set);
        }
        for (const key of moduleKeys) {
            set.add(key);
        }
    }

    public hasModule(lang: string, moduleKey: string): boolean {
        return this.loadedKeysByLang.get(lang)?.has(moduleKey) ?? false;
    }

    public clear(): void {
        this.loadedKeysByLang.clear();
    }
}
