// file: src/app/base/internationalization/tokens.ts
import { InjectionToken } from '@angular/core';
import { I18nModuleOptions, I18nRemoteSource } from '@base/internationalization/type';

export const I18N_MODULE_OPTIONS = new InjectionToken<Required<I18nModuleOptions>>(
    'I18N_MODULE_OPTIONS',
    {
        providedIn: 'root',
        factory: () => ({
            useBundle: false,
            bundleScope: 'public',
            useRemoteApi: false,
            silentMissing: true,
        }),
    },
);

/**
 * Optional adapter for future API/server dynamic translations.
 * Provide a concrete implementation in any project without modifying loaders, services, or routes.
 */
export const I18N_REMOTE_SOURCE = new InjectionToken<I18nRemoteSource | null>(
    'I18N_REMOTE_SOURCE',
    {
        providedIn: 'root',
        factory: () => null,
    },
);
