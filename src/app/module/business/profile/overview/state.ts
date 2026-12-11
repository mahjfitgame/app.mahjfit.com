// file: src/app/module/business/profile/overview/state.ts
import { computed, inject, Service } from '@angular/core';
import { BMProfileState } from '@module/business/profile/state';
import { BM_PROFILE_SECTION_KEY, BM_PROFILE_UI } from '@module/business/profile/const';
import type { BMProfileOverviewCheckType } from '@module/business/profile/overview/type';

@Service({ autoProvided: false })
export class BMProfileOverviewState {
    public readonly profile = inject(BMProfileState);
    public readonly ui = BM_PROFILE_UI;

    /** absolute, so links work both routed and inline */
    private readonly linkAccount: string | null =
        this.profile.profileNavFind(BM_PROFILE_SECTION_KEY.ACCOUNT)?.url ?? null;

    public readonly checkList = computed<BMProfileOverviewCheckType[]>(() => {
        const user = this.profile.me();
        return [
            // NEWCODE
            { key: 'FNAME', label: 'BM_PROFILE.OVERVIEW.CHECK.FNAME', done: !!user?.fname?.trim() },
            { key: 'PHOTO', label: 'BM_PROFILE.OVERVIEW.CHECK.PHOTO', done: !!user?.file_profile_photo_url?.direct },
            // OLDCODE
            // { key: 'EMAIL', label: 'BM_PROFILE.OVERVIEW.CHECK.EMAIL', done: !!user?.pemail_verified },
            // { key: 'MOBILE', label: 'BM_PROFILE.OVERVIEW.CHECK.MOBILE', done: !!user?.pmobile_verified },
            // NEWCODE
            { key: 'ADD_MOBILE', label: 'BM_PROFILE.OVERVIEW.CHECK.ADD_MOBILE', done: !!user?.primary_mobile },
            { key: 'RECOVERY_EMAIL', label: 'BM_PROFILE.OVERVIEW.CHECK.RECOVERY_EMAIL', done: !!user?.recovery_email },
        ].map((check) => ({ ...check, url: this.linkAccount }));
    });

    public readonly checkDoneCount = computed<number>(() => this.checkList().filter((c) => c.done).length);
    public readonly checkTotalCount = computed<number>(() => this.checkList().length);
    public readonly checkPercentage = computed<number>(() =>
        Math.round((this.checkDoneCount() / (this.checkTotalCount() || 1)) * 100),
    );
}
