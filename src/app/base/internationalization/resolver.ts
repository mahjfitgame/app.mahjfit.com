// file: src/app/base/internationalization/resolver.ts
import { inject } from '@angular/core';
import { FoundationModuleRouteResolveType } from '@libs/foundation/module/type';
import { I18nService } from '@base/internationalization/service';

/**
 * Route-level i18n resolver for non-bundled / private / auth modules.
 * Loads the module's translations before the component renders.
 * Returns instantly (of(true), 0 HTTP requests) if the module is already covered
 * by a pre-merged bundle (e.g. 'public' / 'all') or SSR TransferState.
 *
 * Pass a pure string key (do NOT import module const.ts in eager route.ts files,
 * since const.ts may import API SDK enums).
 */
export function i18nResolve(moduleKey: string): FoundationModuleRouteResolveType {
    return {
        i18n: () => inject(I18nService).loadModule(moduleKey),
    };
}
