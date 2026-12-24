// file: src/app/module/business/profile/game-preference/service.ts
import { effect, inject, Service, untracked } from '@angular/core';
import { Router } from '@angular/router';
// OLDCODE
// import { BfwApiSdkError } from '@bfw/api-sdk/core';
// NEWCODE
import { BfwApiSdkDefaultRequestHeaders, BfwApiSdkError } from '@bfw/api-sdk/core';
// OLDCODE
// import { UserGamePreferencesUploadFileFieldEnum } from '@bfw/api-sdk/graphql/endpoints/business';
import type { UserGamePreferencesUpdateInputSetsDto } from '@bfw/api-sdk/graphql/endpoints/business';
import { TranslocoService } from '@jsverse/transloco';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { LogService } from '@libs/log/service';
import { NotifyService } from '@base/notify/service';
import { ImageSlideshowDialog } from '@base/image-slideshow/dialog';
import { ConfirmationDialogService } from '@base/confirmation-dialog/service';

import { BM_PROFILE_UI } from '@module/business/profile/const';
// NEWCODE
import { BM_PROFILE_GAME_PREFERENCE_UPLOAD_FILE_FIELD } from '@module/business/profile/game-preference/const';
import { BMProfileGamePreferenceState } from '@module/business/profile/game-preference/state';
import type { BMProfileGamePreferenceUploadKeyType } from '@module/business/profile/game-preference/type';

// OLDCODE
// /** NEWCODE: the form's upload keys → the sdk's file_field */
// const UPLOAD_FILE_FIELD: Record<BMProfileGamePreferenceUploadKeyType, UserGamePreferencesUploadFileFieldEnum> = {
//     file_rule_card_a: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_A,
//     file_rule_card_b: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_B,
//     file_rule_card_c: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_C,
// };

@Service({ autoProvided: false })
export class BMProfileGamePreferenceService {
    public readonly state = inject(BMProfileGamePreferenceState);
    public readonly ui = BM_PROFILE_UI;
    public readonly slideshow = inject(ImageSlideshowDialog);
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

        // each opening of upload starts from the saved files
        effect(() => {
            if (this.state.uploadIsReady()) {
                untracked(() => this.state.uploadReset());
            }
        });

        // an update url that is not my record opens nothing
        effect(() => {
            if (this.state.formHasNoRecord()) {
                untracked(() => void this.closeForm());
            }
        });

        effect(() => {
            const error = this.state.recordError();
            if (error) {
                untracked(() => this.notifyLoadError(error));
            }
        });
    }

    public reset(): void {
        this.state.formReset();
    }

    public async save(): Promise<void> {
        const record = this.state.record();
        if (!record?.keyid) return;

        const formState = this.state.form();
        if (formState.invalid()) return;

        this.state.setFormIsSaving(true);

        try {
            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where: [{ keyid: { equal: record.keyid } }],
                    sets: formState.value() as UserGamePreferencesUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                this.notify.error(this.updateFailedMessage());
                return;
            }

            this.notify.success(this.transloco.translate('BM_PROFILE.GAME_PREFERENCE.SAVED_SUCCESS'));
            this.state.recordReload();
            await this.router.navigateByUrl(this.state.formCloseActionPath);
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM PROFILE GAME PREFERENCE UPDATE FAILED]', error);
            this.notify.error(error.errors()[0] ?? this.updateFailedMessage());
        } finally {
            this.state.setFormIsSaving(false);
        }
    }

    public async upload(): Promise<void> {
        const record = this.state.record();
        if (!record?.id || !this.state.uploadCanSave()) return;

        this.state.setUploadIsSaving(true);

        let uploaded = 0;
        const failed: BMProfileGamePreferenceUploadKeyType[] = [];

        try {
            // one sdk call per field, one after another
            for (const fkey of this.state.uploadPickedKeys()) {
                const file = this.state.uploadForm[fkey]().value();
                if (!(file instanceof File)) continue;

                try {
                    const resp = await this.api.sdk.graphql.userGamePreferences.upload({
                        attachment: [file],
                        input: {
                            // ⚠ the primary key, not the keyid
                            id: String(record.id),
                            ref_id: String(record.id),
                            file_field: BM_PROFILE_GAME_PREFERENCE_UPLOAD_FILE_FIELD[fkey], // NEWCODE
                        },
                        selection: { file_name: true },
                        headers: {
                            // ⚠ multipart is refused without it
                            [BfwApiSdkDefaultRequestHeaders.APOLLO_REQUIRE_PREFLIGHT]: 'true',
                        },
                    });

                    const fileName = resp.data[0]?.file_name ?? null;
                    if (!fileName) {
                        failed.push(fkey);
                        continue;
                    }
                    this.state.uploadSetFile(fkey, fileName);
                    uploaded++;
                } catch (error: unknown) {
                    if (!(error instanceof BfwApiSdkError)) throw error;

                    this.log.error('[BM PROFILE GAME PREFERENCE UPLOAD FAILED]', error);
                    this.notify.error(error.errors()[0] ?? this.transloco.translate('GL.CRUD.UPLOAD.FAILED'));
                    failed.push(fkey);
                }
            }
        } finally {
            this.state.setUploadIsSaving(false);
        }

        if (uploaded > 0) {
            this.notify.success(this.transloco.translate('GL.CRUD.UPLOAD.SUCCESS'));
            this.state.recordReload();
        }
        if (failed.length > 0 && uploaded === 0) {
            this.notify.error(this.transloco.translate('GL.CRUD.UPLOAD.FAILED'));
        }
    }

    public async uploadDelete(fkey: BMProfileGamePreferenceUploadKeyType): Promise<void> {
        const record = this.state.record();
        if (!record?.id) return;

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
            const resp = await this.api.sdk.graphql.userGamePreferences.uploadDelete({
                input: [{
                    id: String(record.id),
                    ref_id: String(record.id),
                    file_field: BM_PROFILE_GAME_PREFERENCE_UPLOAD_FILE_FIELD[fkey], // NEWCODE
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
            this.state.recordReload();
        } catch (error: unknown) {
            if (!(error instanceof BfwApiSdkError)) throw error;

            this.log.error('[BM PROFILE GAME PREFERENCE UPLOAD DELETE FAILED]', error);
            this.notify.error(error.errors()[0] ?? this.transloco.translate('GL.CRUD.UPLOAD.DELETE_FAILED'));
        } finally {
            this.state.setUploadIsSaving(false);
        }
    }

    public ruleCardOpen(fkey: BMProfileGamePreferenceUploadKeyType): void {
        const cards = this.state.viewRuleCard().filter((card) => card.url);
        void this.slideshow.open({
            items: cards.map((card) => ({ src: card.url!.direct || card.url!.thumb })),
            startIndex: Math.max(0, cards.findIndex((card) => card.key === fkey)),
        });
    }

    private async closeForm(): Promise<void> {
        // a failed load is already reported by notifyLoadError()
        if (!this.state.recordError()) {
            this.notify.error(this.transloco.translate('GL.CRUD.RECORD_NOT_FOUND', {
                module: this.moduleLabel(),
                index: this.state.urlIndex() ?? '',
            }));
        }
        await this.router.navigateByUrl(this.state.formCloseActionPath);
    }

    private notifyLoadError(error: Error): void {
        this.log.error('[BM PROFILE GAME PREFERENCE LOAD FAILED]', error);
        this.notify.error(
            error instanceof BfwApiSdkError ? (error.errors()[0] ?? error.message) : error.message,
        );
    }

    private updateFailedMessage(): string {
        return this.transloco.translate('GL.CRUD.MUTATION.UPDATE_FAILED', { module: this.moduleLabel() });
    }

    private moduleLabel(): string {
        return this.transloco.translate('GL.MODULE.ONBOARDING.PROFILE_GAME_PREFERENCE');
    }
}
