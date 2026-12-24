// file: src/app/area/open/const.ts

export const OPEN_AREA_STATE_STORE_KEY = 'oal' as const;
export const OPEN_AREA_I18N_KEY = 'app.area.open' as const;

export const OPEN_AREA_UI = {
    mdAndDown: 'tw:lg:hidden',          // same as bos.isMdAndDown()
    lgAndUp: 'tw:max-lg:hidden',        // same as bos.isLgAndUp()
    mdAndDownWide: 'tw:max-lg:flex-3',
} as const;

/** footer newsletter form: saved in the Lead module with this subject (contact-us uses its own subject, so leads can be split by subject) */
export const OPEN_AREA_NEWSLETTER_LEAD_SUBJECT = 'Newsletter' as const;
