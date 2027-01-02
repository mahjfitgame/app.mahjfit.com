// file: src/app/base/internationalization/server-loader.ts
/* OLDCODE
import { Injectable } from '@angular/core';
OLDCODE */
/* NEWCODE */
import { inject, Injectable, makeStateKey, TransferState } from '@angular/core';
/* NEWCODE */
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { catchError, from, map, Observable, of, timeout } from 'rxjs';
import {
  I18N_BUNDLES_DIR,
  I18N_DEFAULT_LANG,
  I18N_REMOTE_TIMEOUT_MS,
  I18N_RUNTIME_DIR,
  I18N_STATE_KEYS_PREFIX,
  I18N_STATE_KEY_PREFIX,
} from '@base/internationalization/const';
import { I18N_MODULE_OPTIONS, I18N_REMOTE_SOURCE } from '@base/internationalization/tokens';
import { I18nBundleManifest, I18nRegistry, I18nTranslationObject } from '@base/internationalization/type';

@Injectable()
export class ServerI18nLoader implements TranslocoLoader {
  private readonly transferState = inject(TransferState);
  private readonly options = inject(I18N_MODULE_OPTIONS);
  private readonly remoteSource = inject(I18N_REMOTE_SOURCE);

  public getTranslation(lang: string): Observable<Translation> {
    const safeLang = lang || I18N_DEFAULT_LANG;
    const baseDir = this.resolveI18nBaseDir();
    if (!baseDir) {
      return of({});
    }

    try {
      const manifestPath = join(baseDir, I18N_RUNTIME_DIR, I18N_BUNDLES_DIR, 'manifest.json');
      let merged: I18nTranslationObject = {};
      let coveredKeys: string[] = [];

      /* NEWCODE: Fast path — read single scope bundle when useBundle is enabled and bundle.i18n was run */
      if (this.options.useBundle && existsSync(manifestPath)) {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as I18nBundleManifest;
        const scope = manifest.scopes?.[this.options.bundleScope];
        const bundleFile = join(
          baseDir,
          I18N_RUNTIME_DIR,
          I18N_BUNDLES_DIR,
          this.options.bundleScope,
          `${safeLang}.json`,
        );

        if (scope && existsSync(bundleFile)) {
          merged = JSON.parse(readFileSync(bundleFile, 'utf-8')) as I18nTranslationObject;
          coveredKeys = [...scope.keys];
        }
      }
      /* NEWCODE */

      /* NEWCODE: Fallback (or when useBundle is false) — merge all registered bundles on SSR server */
      if (coveredKeys.length === 0) {
        const registryPath = join(baseDir, I18N_RUNTIME_DIR, 'registry.json');
        const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as I18nRegistry;

        for (const item of registry.items) {
          const relPath = item.path.replace(/^\/+/, '');
          const fallbackPath = join(baseDir, relPath, `${I18N_DEFAULT_LANG}.json`);
          if (existsSync(fallbackPath)) {
            this.mergeInto(merged, JSON.parse(readFileSync(fallbackPath, 'utf-8')) as I18nTranslationObject);
          }
          if (safeLang !== I18N_DEFAULT_LANG) {
            const filePath = join(baseDir, relPath, `${safeLang}.json`);
            if (existsSync(filePath)) {
              this.mergeInto(merged, JSON.parse(readFileSync(filePath, 'utf-8')) as I18nTranslationObject);
            }
          }
          coveredKeys.push(item.key);
        }
      }
      /* NEWCODE */

      const stateKey = makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`);
      const keysKey = makeStateKey<string[]>(`${I18N_STATE_KEYS_PREFIX}${safeLang}`);

      /* NEWCODE: Optional Layer 4 — merge remote API/server override before writing TransferState */
      if (this.options.useRemoteApi && this.remoteSource?.fetchGlobal) {
        return from(this.remoteSource.fetchGlobal(safeLang)).pipe(
          timeout(I18N_REMOTE_TIMEOUT_MS),
          map((remote) => {
            const combined: I18nTranslationObject = {};
            this.mergeInto(combined, merged);
            this.mergeInto(combined, remote);
            this.transferState.set(stateKey, combined);
            this.transferState.set(keysKey, coveredKeys);
            return combined;
          }),
          catchError(() => {
            this.transferState.set(stateKey, merged);
            this.transferState.set(keysKey, coveredKeys);
            return of(merged);
          }),
        );
      }
      /* NEWCODE */

      this.transferState.set(stateKey, merged);
      this.transferState.set(keysKey, coveredKeys);
      return of(merged);
    } catch {
      return of({});
    }
  }

  private resolveI18nBaseDir(): string | null {
    /* OLDCODE: depended only on the folder the server was started from
    const candidates = [
      join(process.cwd(), 'dist/mahjfit/browser'),
      join(process.cwd(), 'public'),
    ];
    OLDCODE */
    /* NEWCODE: look next to the server bundle first, so SSR text works from any folder (release/, dist/) */
    const candidates = [
      join(import.meta.dirname, '../browser'),
      join(process.cwd(), 'dist/mahjfit/browser'),
      join(process.cwd(), 'public'),
    ];
    /* NEWCODE */
    for (const dir of candidates) {
      if (existsSync(join(dir, I18N_RUNTIME_DIR, 'registry.json'))) {
        return dir;
      }
    }
    return null;
  }

  private mergeInto(target: I18nTranslationObject, source: I18nTranslationObject): void {
    if (!source || typeof source !== 'object') return;
    for (const key of Object.keys(source)) {
      const val = source[key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (!target[key] || typeof target[key] !== 'object' || Array.isArray(target[key])) {
          target[key] = {};
        }
        this.mergeInto(target[key] as I18nTranslationObject, val as I18nTranslationObject);
      } else {
        target[key] = val;
      }
    }
  }
}
