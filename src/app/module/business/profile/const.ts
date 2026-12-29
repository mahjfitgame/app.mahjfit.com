// file: src/app/module/business/profile/const.ts
import { BMProfileAccountStatusEnum } from '@module/business/profile/enum';

export const BM_PROFILE_STATE_STORE_KEY = 'bmpro' as const;
export const BM_PROFILE_I18N_KEY = 'app.module.business.profile' as const;

/** section registry keys; plain strings, so the shell never imports a section folder */
export const BM_PROFILE_SECTION_KEY = {
    OVERVIEW: 'BM_PROFILE_OVERVIEW',
    ACCOUNT: 'BM_PROFILE_ACCOUNT',
    GAME_PREFERENCE: 'BM_PROFILE_GAME_PREFERENCE',
} as const;

const TONE = {
    ok: 'tw:bg-green-700/10 tw:text-green-700 tw:dark:bg-green-300/15 tw:dark:text-green-300',
    warn: 'tw:bg-tertiary/35 tw:text-secondary',
    muted: 'tw:bg-on-surface/8 tw:text-on-surface/70',
} as const;

/** open-theme class tokens shared by every section */
export const BM_PROFILE_UI = {
    card: 'tw:flex tw:flex-col tw:overflow-hidden tw:rounded-3xl tw:border tw:border-primary/20 tw:bg-surface tw:text-on-surface tw:shadow-md',
    head: 'tw:flex tw:min-h-14 tw:items-center tw:gap-3 tw:border-b tw:border-primary/10 tw:px-3 tw:py-1.5 tw:sm:px-4',
    icon: 'material-symbols-rounded tw:size-5! tw:text-[20px]! tw:leading-none!',
    headIcon: 'material-symbols-rounded tw:size-5! tw:text-[20px]! tw:leading-none! tw:text-primary',
    headTitle: 'tw:m-0 tw:min-w-0 tw:flex-1 tw:truncate tw:text-base tw:font-semibold tw:text-secondary',
    body: 'tw:p-3 tw:sm:p-4',
    dt: 'tw:text-xs tw:font-medium tw:text-on-surface/60',
    dd: 'tw:m-0 tw:mt-1 tw:text-sm tw:text-on-surface tw:wrap-break-word',
    chip: 'tw:inline-flex tw:items-center tw:gap-1 tw:whitespace-nowrap tw:rounded-full tw:px-2 tw:py-0.5 tw:text-xs tw:font-medium',
    ...TONE,
    status: {
        [BMProfileAccountStatusEnum.ACTIVE]: { label: 'BM_PROFILE.STATUS.ACTIVE', icon: 'check_circle', tone: TONE.ok },
        [BMProfileAccountStatusEnum.INACTIVE]: { label: 'BM_PROFILE.STATUS.INACTIVE', icon: 'pause_circle', tone: TONE.muted },
        [BMProfileAccountStatusEnum.SUSPENDED]: { label: 'BM_PROFILE.STATUS.SUSPENDED', icon: 'block', tone: TONE.warn },
    },
} as const;
