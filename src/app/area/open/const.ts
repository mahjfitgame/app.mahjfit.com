// file: src/app/area/open/const.ts

export const OPEN_AREA_STATE_STORE_KEY = 'oal' as const;

export const OPEN_AREA_UI = {
    mdAndDown: 'tw:lg:hidden',          // same as bos.isMdAndDown()
    lgAndUp: 'tw:max-lg:hidden',        // same as bos.isLgAndUp()
    mdAndDownWide: 'tw:max-lg:flex-3',
} as const;
