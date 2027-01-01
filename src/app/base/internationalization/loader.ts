// file: src/app/base/internationalization/loader.ts

import { Service, TransferState, inject, makeStateKey } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { TranslocoLoader, Translation } from '@jsverse/transloco';

import { catchError, forkJoin, from, map, Observable, of, shareReplay, switchMap, timeout } from 'rxjs';

import { LogService } from '@libs/log/service';

import { I18nBundleManifest, I18nRegistry, I18nRegistryItem, I18nTranslationObject } from '@base/internationalization/type';
import { I18nRuntimeCache } from '@base/internationalization/runtime-cache';
import { I18N_MODULE_OPTIONS, I18N_REMOTE_SOURCE } from '@base/internationalization/tokens';
import {
    I18N_ALLOWED_LANG,
    I18N_BUNDLES_MANIFEST_URL,
    I18N_DEFAULT_LANG,
    I18N_REMOTE_TIMEOUT_MS,
    I18N_RUNTIME_DIR,
    I18N_STATE_KEYS_PREFIX,
    I18N_STATE_KEY_PREFIX,
} from '@base/internationalization/const';

@Service()
export class I18nLoader implements TranslocoLoader {
    private readonly log = inject(LogService);
    private readonly http = inject(HttpClient);
    private readonly transferState = inject(TransferState);
    private readonly runtimeCache = inject(I18nRuntimeCache);
    private readonly options = inject(I18N_MODULE_OPTIONS);
    private readonly remoteSource = inject(I18N_REMOTE_SOURCE);

    private registry$: Observable<I18nRegistry> | null = null;
    private manifest$: Observable<I18nBundleManifest | null> | null = null;

    public getTranslation(lang: string): Observable<Translation> {
        const safeLang = this.safeLang(lang);

        /* NEWCODE: Layer 3 — reuse SSR TransferState synchronously (0 HTTP requests, 0 hydration flash) */
        const stateKey = makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`);
        if (this.transferState.hasKey(stateKey)) {
            const transferred = this.transferState.get(stateKey, {});
            const keysKey = makeStateKey<string[]>(`${I18N_STATE_KEYS_PREFIX}${safeLang}`);
            const coveredKeys = this.transferState.get(keysKey, []);
            this.transferState.remove(stateKey);
            this.transferState.remove(keysKey);

            if (coveredKeys.length > 0) {
                this.runtimeCache.markModulesLoaded(safeLang, coveredKeys);
            }
            return of(transferred);
        }
        /* NEWCODE */

        /* NEWCODE: Layer 2a — optional pre-merged scope bundle (when useBundle: true and bundle.i18n was run) */
        if (this.options.useBundle) {
            return this.loadBundleManifest().pipe(
                switchMap((manifest) => {
                    const scope = manifest?.scopes?.[this.options.bundleScope];
                    const entry = scope?.files?.[safeLang];

                    if (!scope || !entry) {
                        return this.loadGlobalFromRegistry$(safeLang);
                    }

                    return this.http.get<I18nTranslationObject>(entry.url).pipe(
                        map((bundle) => {
                            this.runtimeCache.markModulesLoaded(safeLang, scope.keys);
                            return bundle;
                        }),
                        catchError((error) => {
                            this.log.warn?.(`[i18n] Bundle "${this.options.bundleScope}/${safeLang}" failed; falling back to registry`, error);
                            return this.loadGlobalFromRegistry$(safeLang);
                        }),
                    );
                }),
                switchMap((base) => this.mergeRemoteGlobal$(safeLang, base)),
                catchError((error) => {
                    this.log.error?.('I18nLoader failed', error);
                    return of({});
                }),
            );
        }
        /* NEWCODE */

        /* NEWCODE: Layer 2b — useBundle: false loads global items via sync.i18n registry.json */
        return this.loadGlobalFromRegistry$(safeLang).pipe(
            switchMap((base) => this.mergeRemoteGlobal$(safeLang, base)),
            catchError((error) => {
                this.log.error?.('I18nLoader failed', error);
                return of({});
            }),
        );
        /* NEWCODE */
    }

    public loadRegistry(): Observable<I18nRegistry> {
        this.registry$ ??= this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError((error) => {
                // Reset cache so a transient network failure is retried on the next call
                this.registry$ = null;
                this.log.warn?.('I18nLoader registry load failed; will retry on next request', error);
                return of({ generated_at: '', items: [] });
            }),
            shareReplay(1),
        );
        return this.registry$;
    }

    private loadBundleManifest(): Observable<I18nBundleManifest | null> {
        this.manifest$ ??= this.http.get<I18nBundleManifest>(I18N_BUNDLES_MANIFEST_URL).pipe(
            catchError((error) => {
                this.manifest$ = null;
                this.log.warn?.('I18nLoader bundle manifest unavailable; falling back to sync.i18n registry', error);
                return of(null);
            }),
            shareReplay(1),
        );
        return this.manifest$;
    }

    private loadGlobalFromRegistry$(safeLang: string): Observable<I18nTranslationObject> {
        return this.loadRegistry().pipe(
            switchMap((registry) => {
                const globalItems = registry.items.filter((item) => item.global);
                if (globalItems.length === 0) {
                    return of([]);
                }

                return forkJoin(globalItems.map((item) => this.loadItemTranslation(item, safeLang))).pipe(
                    map((translations) => {
                        this.runtimeCache.markModulesLoaded(safeLang, globalItems.map((item) => item.key));
                        return translations;
                    }),
                );
            }),
            map((translations) => this.deepMerge(...translations)),
        );
    }

    /* NEWCODE: Layer 4 — optional future API/server global overrides with timeout & non-fatal fallback */
    private mergeRemoteGlobal$(lang: string, base: I18nTranslationObject): Observable<I18nTranslationObject> {
        if (!this.options.useRemoteApi || !this.remoteSource?.fetchGlobal) {
            return of(base);
        }

        return from(this.remoteSource.fetchGlobal(lang)).pipe(
            timeout(I18N_REMOTE_TIMEOUT_MS),
            map((remote) => this.deepMerge(base, remote)),
            catchError((error) => {
                this.log.warn?.(`[i18n] Remote global override failed for "${lang}", using static`, error);
                return of(base);
            }),
        );
    }
    /* NEWCODE */

    private loadItemTranslation(
        item: I18nRegistryItem,
        lang: string
    ): Observable<I18nTranslationObject> {
        const fallbackUrl = `${item.path}/${I18N_DEFAULT_LANG}.json`;
        const langUrl = `${item.path}/${lang}.json`;

        if (lang === I18N_DEFAULT_LANG) {
            return this.http.get<I18nTranslationObject>(fallbackUrl).pipe(
                catchError(() => of({}))
            );
        }

        return forkJoin({
            fallback: this.http.get<I18nTranslationObject>(fallbackUrl).pipe(
                catchError(() => of({}))
            ),
            current: this.http.get<I18nTranslationObject>(langUrl).pipe(
                catchError(() => of({}))
            )
        }).pipe(
            map(({ fallback, current }) => {
                return this.deepMerge(fallback, current);
            })
        );
    }

    private safeLang(lang: string): string {
        return I18N_ALLOWED_LANG.includes(lang)
            ? lang
            : I18N_DEFAULT_LANG;
    }

    private deepMerge(...objects: I18nTranslationObject[]): I18nTranslationObject {
        const output: I18nTranslationObject = {};

        let objIndex = 0;
        const objLen = objects.length;

        while (objIndex < objLen) {
            const source = objects[objIndex];
            objIndex++;

            this.mergeInto(output, source);
        }

        return output;
    }

    private mergeInto(target: I18nTranslationObject, source: I18nTranslationObject): void {
        if (!source || typeof source !== 'object') {
            return;
        }

        const keys = Object.keys(source);

        let index = 0;
        const len = keys.length;

        while (index < len) {
            const key = keys[index];
            index++;

            const sourceValue = source[key];
            const targetValue = target[key];

            if (
                sourceValue &&
                typeof sourceValue === 'object' &&
                !Array.isArray(sourceValue)
            ) {
                target[key] = this.isPlainObject(targetValue)
                    ? targetValue
                    : {};

                this.mergeInto(target[key], sourceValue);
            } else {
                target[key] = sourceValue;
            }
        }
    }

    private isPlainObject(value: unknown): value is I18nTranslationObject {
        return !!value && typeof value === 'object' && !Array.isArray(value);
    }
}