// file: src/app/base/internationalization/server-loader.ts
import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Observable, of } from 'rxjs';
import { I18N_DEFAULT_LANG, I18N_RUNTIME_DIR } from '@base/internationalization/const';
import { I18nRegistry, I18nTranslationObject } from '@base/internationalization/type';

@Injectable()
export class ServerI18nLoader implements TranslocoLoader {
  public getTranslation(lang: string): Observable<Translation> {
    const safeLang = lang || I18N_DEFAULT_LANG;
    const baseDir = this.resolveI18nBaseDir();
    if (!baseDir) {
      return of({});
    }

    try {
      const registryPath = join(baseDir, I18N_RUNTIME_DIR, 'registry.json');
      const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as I18nRegistry;
      /* OLDCODE
      const globalItems = registry.items.filter((item) => item.global);
      OLDCODE */
      /* NEWCODE: Load all registered i18n bundles on SSR server so module keys (e.g. BM_HOME.*) render in HTML */
      const items = registry.items;
      /* NEWCODE */

      const merged: I18nTranslationObject = {};
      for (const item of items) {
        const relPath = item.path.replace(/^\/+/, '');
        const filePath = join(baseDir, relPath, `${safeLang}.json`);
        if (existsSync(filePath)) {
          const json = JSON.parse(readFileSync(filePath, 'utf-8')) as I18nTranslationObject;
          this.mergeInto(merged, json);
        }
      }

      return of(merged);
    } catch {
      return of({});
    }
  }

  private resolveI18nBaseDir(): string | null {
    const candidates = [
      /* OLDCODE
      join(process.cwd(), 'dist/bfw-angular-pwa/browser'),
      OLDCODE */
      /* NEWCODE */
      join(process.cwd(), 'dist/mahjfit/browser'),
      /* NEWCODE */
      join(process.cwd(), 'public'),
    ];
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
