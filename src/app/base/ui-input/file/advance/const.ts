// file: src/app/base/ui-input/file/advance/const.ts
import en_US from '@uppy/locales/lib/en_US.js';
import hi_IN from '@uppy/locales/lib/hi_IN.js';
import es_ES from '@uppy/locales/lib/es_ES.js';
import fr_FR from '@uppy/locales/lib/fr_FR.js';
import ar_SA from '@uppy/locales/lib/ar_SA.js';
import { I18nLanguageEnum } from '@base/internationalization/enum';
import { FileAdvanceType } from '@base/ui-input/file/type';

/** `advance: true` resolves to this one frozen object - never a fresh {} per read. */
export const UI_INPUT_FILE_ADVANCE_DEFAULT: FileAdvanceType = Object.freeze({});

/** No Uppy `gu` locale - state falls back to en_US. */
export const UI_INPUT_FILE_ADVANCE_LOCALE: Partial<Record<I18nLanguageEnum, typeof en_US>> = {
    [I18nLanguageEnum.EN]: en_US,
    [I18nLanguageEnum.HI]: hi_IN,
    [I18nLanguageEnum.ES]: es_ES,
    [I18nLanguageEnum.FR]: fr_FR,
    [I18nLanguageEnum.AR]: ar_SA,
};
export const UI_INPUT_FILE_ADVANCE_LOCALE_FALLBACK = en_US;
