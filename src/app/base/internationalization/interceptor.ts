// file: src/app/base/internationalization/interceptor.ts

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { I18nService } from '@base/internationalization/service';
/* NEWCODE */
import { I18N_RUNTIME_DIR } from '@base/internationalization/const';
/* NEWCODE */

export const i18nInterceptor: HttpInterceptorFn = (req, next) => {
    /* NEWCODE: Do not attach API language headers (or inject I18nService) for static i18n JSON assets */
    if (req.url.includes(`/${I18N_RUNTIME_DIR}/`)) {
        return next(req);
    }
    /* NEWCODE */

    const i18n = inject(I18nService);

    const lang = i18n.currentLang();
    const bidi = i18n.state.bidi();

    const request = req.clone({
        setHeaders: {
            'Accept-Language': lang,
            'x-lang': lang,
            'x-bidi': bidi
        }
    });

    return next(request);
};