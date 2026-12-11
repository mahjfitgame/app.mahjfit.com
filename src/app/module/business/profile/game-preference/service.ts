// file: src/app/module/business/profile/game-preference/service.ts
import { effect, inject, Service, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { BfwApiSdkError } from '@bfw/api-sdk/core';
import type { UserGamePreferencesUpdateInputSetsDto } from '@bfw/api-sdk/graphql/endpoints/business';
import { TranslocoService } from '@jsverse/transloco';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { LogService } from '@libs/log/service';
import { NotifyService } from '@base/notify/service';
import { ImageSlideshowDialog } from '@base/image-slideshow/dialog';

import { BM_PROFILE_UI } from '@module/business/profile/const';
import { BMProfileGamePreferenceState } from '@module/business/profile/game-preference/state';
import type { BMProfileGamePreferenceUploadKeyType } from '@module/business/profile/game-preference/type';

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

    /** TODO: wire once the sdk has a game preferences upload (file_rule_card_a/b/c) */
    public async upload(): Promise<void> {
        if (!this.state.uploadCanSave()) return;
        this.notify.error(this.transloco.translate('BM_PROFILE.GAME_PREFERENCE.UPLOAD_UNAVAILABLE'));
    }

    /** TODO: wire once the sdk has a game preferences upload delete */
    public async uploadDelete(_fkey: BMProfileGamePreferenceUploadKeyType): Promise<void> {
        this.notify.error(this.transloco.translate('BM_PROFILE.GAME_PREFERENCE.UPLOAD_UNAVAILABLE'));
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
