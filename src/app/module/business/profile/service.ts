// file: src/app/module/business/profile/service.ts
import { effect, inject, Service, untracked } from '@angular/core';
import { BfwApiSdkError } from '@bfw/api-sdk/core';
import { LogService } from '@libs/log/service';
import { I18nService } from '@base/internationalization/service';
import { NotifyService } from '@base/notify/service';
import { ImageSlideshowDialog } from '@base/image-slideshow/dialog';
import { FoundationModuleServiceType } from '@libs/foundation/module/type';
import { GeoCountryPhoneCodeUtility } from '@module/shared/geo/country-phone-code/utility';
import { OPEN_AREA_UI } from '@area/open/const';
import { BMDashboardRoute } from '@module/business/dashboard/route';

import { BM_PROFILE_I18N_KEY, BM_PROFILE_UI } from '@module/business/profile/const';
import { BMProfileState } from '@module/business/profile/state';
import type { BMProfileUserRecordType } from '@module/business/profile/type';

@Service({ autoProvided: false })
export class BMProfileService implements FoundationModuleServiceType {
    public readonly ui = BM_PROFILE_UI;
    public readonly openUi = OPEN_AREA_UI;
    public readonly dashboardUrl = BMDashboardRoute.absolutePath();

    private readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);
    private readonly notify = inject(NotifyService);
    public readonly slideshow = inject(ImageSlideshowDialog);

    public readonly state = inject(BMProfileState);

    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();

        // the sign-in cookie follows the latest User row (header name + avatar)
        effect(() => {
            const me = this.state.me();
            if (me) {
                untracked(() => this.syncContextProfile(me));
            }
        });

        effect(() => {
            const error = this.state.meError();
            if (error) {
                untracked(() => this.notifyMeLoadError(error));
            }
        });
    }

    public initI18n(): void {
        this.i18n.useModule(BM_PROFILE_I18N_KEY);
    }

    public setModuleInfo(): void {
        // the open layout has no module title bar
    }

    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }

    private notifyMeLoadError(error: Error): void {
        this.log.error('[BM PROFILE ME LOAD FAILED]', error);
        this.notify.error(
            error instanceof BfwApiSdkError ? (error.errors()[0] ?? error.message) : error.message,
        );
    }

    private syncContextProfile(me: BMProfileUserRecordType): void {
        const info = this.state.ctxp.state.statefulInfo();
        if (!info?.user) return;

        const next = {
            fname: me.fname,
            mname: me.mname,
            lname: me.lname,
            username: me.username,
            url_slug: me.url_slug,
            primary_email: me.primary_email,
            primary_mobile: me.primary_mobile,
            primary_mobile_cc: GeoCountryPhoneCodeUtility.normalize(me.primary_mobile_cc),
            whatsapp: me.whatsapp,
            whatsapp_cc: GeoCountryPhoneCodeUtility.normalize(me.whatsapp_cc),
        };
        const photo = {
            direct: me.file_profile_photo_url?.direct ?? null,
            secure: me.file_profile_photo_url?.secure ?? null,
            thumb: me.file_profile_photo_url?.thumb ?? null,
        };

        // field by field; url objects compare by their thumb string
        const current = info.user as Record<string, unknown>;
        const changed = Object.entries(next).some(([key, value]) => (current[key] ?? null) !== (value ?? null))
            || (info.user.file_profile_photo_url?.thumb ?? null) !== photo.thumb;

        if (changed) {
            this.state.ctxp.state.setStatefulInfo({
                ...info,
                user: { ...info.user, ...next, file_profile_photo_url: photo },
            });
        }
    }
}
