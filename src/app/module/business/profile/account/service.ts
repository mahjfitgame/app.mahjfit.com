// file: src/app/module/business/profile/account/service.ts
import { effect, inject, Service, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { BfwApiSdkDefaultRequestHeaders, BfwApiSdkError } from '@bfw/api-sdk/core';
import { UserUploadFileFieldEnum } from '@bfw/api-sdk/graphql/endpoints/shared';
import type { UserUpdateInputSetsDto } from '@bfw/api-sdk/graphql/endpoints/shared';
import { TranslocoService } from '@jsverse/transloco';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { LogService } from '@libs/log/service';
import { NotifyService } from '@base/notify/service';
import { ConfirmationDialogService } from '@base/confirmation-dialog/service';
import { GeoCountryPhoneCodeUtility } from '@module/shared/geo/country-phone-code/utility';

import { BM_PROFILE_UI } from '@module/business/profile/const';
import { BMProfileService } from '@module/business/profile/service';
import { BMProfileAccountState } from '@module/business/profile/account/state';
import type { BMProfileAccountFormModelType, BMProfileAccountUploadKeyType } from '@module/business/profile/account/type';

/** the form's upload keys → the sdk's file_field */
const UPLOAD_FILE_FIELD: Record<BMProfileAccountUploadKeyType, UserUploadFileFieldEnum> = {
    file_profile_photo: UserUploadFileFieldEnum.FILE_PROFILE_PHOTO,
};

@Service({ autoProvided: false })
export class BMProfileAccountService {
    public readonly state = inject(BMProfileAccountState);
    public readonly ui = BM_PROFILE_UI;
    public readonly profile = inject(BMProfileService);
    private readonly api = inject(BfwApiService);
    private readonly router = inject(Router);
    private readonly notify = inject(NotifyService);
    private readonly transloco = inject(TranslocoService);
    private readonly log = inject(LogService);
    private readonly confirmation = inject(ConfirmationDialogService);

    constructor() {
        // each opening of update starts from the saved row
        effect(() => {
            if (this.state.urlIsUpdate() && this.state.record()) {
                untracked(() => this.state.formReset());
            }
        });

        // each opening of upload starts from the saved file
        effect(() => {
            if (this.state.uploadIsReady()) {
                untracked(() => this.state.uploadReset());
            }
        });

        // an update or upload url that is not my record opens nothing
        effect(() => {
            if (this.state.formHasNoRecord()) {
                untracked(() => void this.closeForm());
            }
        });
    }

    public reset(): void {
        this.state.formReset();
    }

    public async copyKeyid(keyid: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(keyid);
            this.notify.info(this.transloco.translate('BM_PROFILE.ACCOUNT.COPIED_TO_CLIPBOARD'));
        } catch (error: unknown) {
            this.log.error('[BM PROFILE ACCOUNT COPY KEYID FAILED]', error);
        }
    }

    public async save(): Promise<void> {
        const record = this.state.record();
        if (!record) return;

        const formState = this.state.form();
        if (formState.invalid()) return;

        // '' -> null, so a cleared field is cleared on the server too
        const model = Object.fromEntries(
            Object.entries(formState.value()).map(([key, value]) => [
                key,
                value === '' ? null : key.endsWith('_cc') ? GeoCountryPhoneCodeUtility.normalize(value) : value,
            ]),
        ) as BMProfileAccountFormModelType;

        this.state.setFormIsSaving(true);

        try {
            const resp = await this.api.sdk.graphql.user.update({
                selection: { affected: true },
                input: {
                    where: [{ keyid: { equal: record.keyid } }],
                    sets: model as UserUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                this.notify.error(this.updateFailedMessage());
                return;
            }

            this.notify.success(this.transloco.translate('BM_PROFILE.ACCOUNT.SAVED_SUCCESS'));
            this.state.profile.meReload();
            await this.router.navigateByUrl(this.state.formCloseActionPath);
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM PROFILE ACCOUNT UPDATE FAILED]', error);
            this.notify.error(error.errors()[0] ?? this.updateFailedMessage());
        } finally {
            this.state.setFormIsSaving(false);
        }
    }

    public async upload(fkey: BMProfileAccountUploadKeyType): Promise<void> {
        const id = this.state.profile.meId();
        const file = this.state.uploadForm[fkey]().value();
        if (id === null || !(file instanceof File)) return;

        this.state.setUploadIsSaving(true);

        try {
            const resp = await this.api.sdk.graphql.user.upload({
                attachment: [file],
                input: {
                    // ⚠ the primary key, not the keyid
                    id: String(id),
                    ref_id: String(id),
                    file_field: UPLOAD_FILE_FIELD[fkey],
                },
                selection: { file_name: true },
                headers: {
                    // ⚠ multipart is refused without it
                    [BfwApiSdkDefaultRequestHeaders.APOLLO_REQUIRE_PREFLIGHT]: 'true',
                },
            });

            const fileName = resp.data[0]?.file_name ?? null;
            if (!fileName) {
                this.notify.error(this.transloco.translate('GL.CRUD.UPLOAD.FAILED'));
                return;
            }

            this.state.uploadSetFile(fkey, fileName);
            this.notify.success(this.transloco.translate('GL.CRUD.UPLOAD.SUCCESS'));
            this.state.profile.meReload();
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM PROFILE ACCOUNT UPLOAD FAILED]', error);
            this.notify.error(error.errors()[0] ?? this.transloco.translate('GL.CRUD.UPLOAD.FAILED'));
        } finally {
            this.state.setUploadIsSaving(false);
        }
    }

    public async uploadDelete(fkey: BMProfileAccountUploadKeyType): Promise<void> {
        const id = this.state.profile.meId();
        if (id === null) return;

        const confirmed = await this.confirmation.confirm({
            icon: 'delete',
            titleKey: 'GL.CRUD.UPLOAD.DELETE_CONFIRM_TITLE',
            messageKey: 'GL.CRUD.UPLOAD.DELETE_CONFIRM_MESSAGE',
            confirmLabelKey: 'GL.ACTION.UPLOAD_DELETE',
            danger: true,
        });
        if (!confirmed) return;

        this.state.setUploadIsSaving(true);

        try {
            const resp = await this.api.sdk.graphql.user.uploadDelete({
                input: [{
                    id: String(id),
                    ref_id: String(id),
                    file_field: UPLOAD_FILE_FIELD[fkey],
                    rmdir_record: false,
                }],
                selection: { affected: true },
            });

            if (!resp.data?.[0]?.affected) {
                this.notify.error(this.transloco.translate('GL.CRUD.UPLOAD.DELETE_FAILED'));
                return;
            }

            this.state.uploadSetFile(fkey, null);
            this.notify.success(this.transloco.translate('GL.CRUD.UPLOAD.DELETE_SUCCESS'));
            this.state.profile.meReload();
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM PROFILE ACCOUNT UPLOAD DELETE FAILED]', error);
            this.notify.error(error.errors()[0] ?? this.transloco.translate('GL.CRUD.UPLOAD.DELETE_FAILED'));
        } finally {
            this.state.setUploadIsSaving(false);
        }
    }

    private async closeForm(): Promise<void> {
        // a failed load is already reported by BMProfileService
        if (!this.state.recordError()) {
            this.notify.error(this.transloco.translate('GL.CRUD.RECORD_NOT_FOUND', {
                module: this.moduleLabel(),
                index: this.state.urlIndex() ?? '',
            }));
        }
        await this.router.navigateByUrl(this.state.formCloseActionPath);
    }

    private updateFailedMessage(): string {
        return this.transloco.translate('GL.CRUD.MUTATION.UPDATE_FAILED', { module: this.moduleLabel() });
    }

    private moduleLabel(): string {
        return this.transloco.translate('GL.MODULE.ONBOARDING.PROFILE_ACCOUNT');
    }
}
