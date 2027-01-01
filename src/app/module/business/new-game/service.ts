// file: src/app/module/business/new-game/service.ts
// OLDCODE
// import { inject, Service } from "@angular/core";
// NEWCODE
import { effect, inject, Service } from "@angular/core";
import { BotLevelModeEnum, GameAllowJoinEnum } from "@bfw/api-sdk/graphql/endpoints/business";
// OLDCODE
// import { KeyValue } from "@angular/common";
// NEWCODE
import { DOCUMENT, KeyValue } from "@angular/common";
import { Router } from "@angular/router";
import { BMGameInstanceRoute } from "@module/business/game/route";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { I18nService } from "@base/internationalization/service";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
import { BMNewGameState } from "./state";
import { BM_NEW_GAME_I18N_KEY } from "./const";
import { OPEN_AREA_UI } from "@area/open/const";
import { BMDashboardRoute } from '@module/business/dashboard/route';

@Service({ autoProvided: false })
export class BMNewGameService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly i18n = inject(I18nService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly router = inject(Router);
    private readonly document = inject(DOCUMENT); // NEWCODE
    public readonly openUi = OPEN_AREA_UI;
    public readonly backUrl = BMDashboardRoute.absolutePath();

    public readonly state = inject(BMNewGameState);

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();

        /* OLDCODE: Teacher mode moved to GameAllowJoinEnum.TEACHER
        effect(() => {
            const model = this.state.mutationFormModel();
            if (
                model.botlvl_id === BotLevelModeEnum.TEACHER &&
                model.allow_join !== GameAllowJoinEnum.ONLY_BOT
            ) {
                this.state.updateMutationFormModel({ allow_join: GameAllowJoinEnum.ONLY_BOT });
            }
        });
        OLDCODE */
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████

    public initI18n(): void {
        this.i18n.useModule(BM_NEW_GAME_I18N_KEY);
    }
    public setModuleInfo(): void {}
    public alterBreadcrumb(): void {}

    // ████ FORM HELPERS ████████████████████████████████████████████████

    // keyvalue pipe comparator: keep the field object's option order
    public readonly keepOrder = (_a: KeyValue<any, any>, _b: KeyValue<any, any>): number => 0;

    public fieldErrorMessage(fieldState: { errors?: () => Array<{ message?: string }> }): string | null {
        return fieldState.errors?.()?.[0]?.message ?? null;
    }

    // flag field: on = datetime, off = null
    public onHintChange(checked: boolean): void {
        this.state.updateMutationFormModel({ hint: checked ? new Date().toISOString() : null });
    }

    /* OLDCODE: Teacher mode moved to GameAllowJoinEnum.TEACHER
    public isAllowJoinOptionDisabled(key: unknown): boolean {
        return (
            this.state.mutationFormModel().botlvl_id === BotLevelModeEnum.TEACHER &&
            key !== GameAllowJoinEnum.ONLY_BOT
        );
    }
    OLDCODE */
    /* NEWCODE */
    public isAllowJoinOptionDisabled(_key: unknown): boolean {
        return false;
    }
    /* NEWCODE */

    // NEWCODE: a banner click picks Practice Mode (FitBots) with hand suggestions, then shows Start.
    // It does not create a game: the player still picks the card and presses Start.
    public onAdPlay(): void {
        if (this.state.mutationFormProcessing()) return;

        this.state.updateMutationFormModel({
            allow_join: GameAllowJoinEnum.ONLY_BOT,
            hint: new Date().toISOString(),
        });
        this.document.getElementById('ng-game-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.document.getElementById('ng-start')?.focus({ preventScroll: true });
    }
    // NEWCODE

    // ████ SUBMIT ██████████████████████████████████████████████████████

    public async onSubmit(): Promise<void> {
        if (this.state.mutationFormProcessing()) return;

        const mutationForm = this.state.mutationForm;
        mutationForm().markAsTouched();
        if (mutationForm().invalid()) return;

        this.gpbs.start();
        this.state.setMutationFormProcessing(true);
        this.state.setError(null);

        try {
            const model = this.state.mutationFormModel();
            const game = await this.state.createGame({
                // non-null here: required validation passed
                grule_id: model.grule_id!,
                botlvl_id: model.botlvl_id,
                mode: model.mode,
                allow_join: model.allow_join,
                hint: model.hint ? new Date().toISOString() : null,
                tilest_id: model.tilest_id,
            });

            if (game && game.keyid) {
                /* OLDCODE
                await this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(game.keyid));
                OLDCODE */
                /* NEWCODE: mark fresh game start so Shuffle plays only on new game creation */
                await this.router.navigateByUrl(
                    BMGameInstanceRoute.absolutePath(game.keyid),
                    { state: { isNewGameStart: true } },
                );
                /* NEWCODE */
                return;
            }
            this.state.setError(this.i18n.translate('BM_NEW_GAME.MESSAGE.ERROR'));
        } catch (error: unknown) {
            this.log.error('[BMNewGameService] game start failed', error);
            this.state.setError(this.i18n.translate('BM_NEW_GAME.MESSAGE.ERROR'));
        } finally {
            this.gpbs.stop();
            this.state.setMutationFormProcessing(false);
        }
    }
}
