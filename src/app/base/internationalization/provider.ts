// file: src/app/base/internationalization/provider.ts
import { inject, isDevMode, provideAppInitializer } from '@angular/core';
/* OLDCODE
import { provideTransloco } from '@jsverse/transloco';
OLDCODE */
/* NEWCODE */
import { provideTransloco, TRANSLOCO_MISSING_HANDLER } from '@jsverse/transloco';
import { SilentMissingHandler } from '@base/internationalization/missing-handler';
/* NEWCODE */
import { I18N_ALLOWED_LANG, I18N_DEFAULT_LANG, I18N_USE_API } from '@base/internationalization/const';
import { I18nLoader } from '@base/internationalization/loader';
import { I18nService } from '@base/internationalization/service';
/* NEWCODE */
import { I18N_MODULE_OPTIONS } from '@base/internationalization/tokens';
import { I18nModuleOptions } from '@base/internationalization/type';
/* NEWCODE */

/* OLDCODE
export function provideI18nModule() {
OLDCODE */
/* NEWCODE: Configurable across projects — bundling, scope, remote API overrides, and silent missing handler */
export function provideI18nModule(options: I18nModuleOptions = {}) {
    const resolved: Required<I18nModuleOptions> = {
        useBundle: options.useBundle ?? false,
        bundleScope: options.bundleScope ?? 'public',
        useRemoteApi: options.useRemoteApi ?? I18N_USE_API,
        silentMissing: options.silentMissing ?? true,
    };
/* NEWCODE */
    return [
        /* NEWCODE */
        { provide: I18N_MODULE_OPTIONS, useValue: resolved },
        /* NEWCODE */
        provideTransloco({
            config: {
                availableLangs: I18N_ALLOWED_LANG,
                defaultLang: I18N_DEFAULT_LANG,
                fallbackLang: I18N_DEFAULT_LANG,
                reRenderOnLangChange: true,
                prodMode: !isDevMode(),
                missingHandler: {
                    /* OLDCODE
                    logMissingKey: !isDevMode()
                    OLDCODE */
                    /* NEWCODE: Log missing keys in dev mode, never spam production console */
                    logMissingKey: isDevMode()
                    /* NEWCODE */
                }
            },
            loader: I18nLoader
        }),
        /* NEWCODE: Global safety net — never echo raw translation keys into UI or document.title */
        ...(resolved.silentMissing
            ? [{ provide: TRANSLOCO_MISSING_HANDLER, useClass: SilentMissingHandler }]
            : []),
        /* NEWCODE */
        provideAppInitializer(() => {
            const i18n = inject(I18nService);
            return i18n.init();
        })
    ];
}