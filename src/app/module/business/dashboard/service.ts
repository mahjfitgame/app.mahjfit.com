// file: src/app/module/business/dashboard/service.ts
import { inject, Injector, Service } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { I18nService } from "@base/internationalization/service";
import { BREAKPOINT_WIDTH } from "@libs/breakpoint/const";
import { BreakpointSizeEnum } from "@libs/breakpoint/enum";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
import { BMNewGameRoute } from "@module/business/new-game/route";
import { BM_DASHBOARD_I18N_KEY } from "./const";
import { BMDashboardJoinDialogComponent } from "./join-dialog/component";
import { BMDashboardState } from "./state";
import { BMDashboardGameType } from "./type";

@Service({ autoProvided: false })
export class BMDashboardService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly dialog = inject(MatDialog);
    private readonly injector = inject(Injector);

    public readonly state = inject(BMDashboardState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████

    public readonly newGameUrl = BMNewGameRoute.absolutePathArr();

    // same labels and icons as the new-game speed toggle
    public readonly speedOption: Record<BotLevelModeEnum, { label: string, icon: string, chip: string }> = {
        [BotLevelModeEnum.EASY]: { label: 'BM_DASHBOARD.SPEED.EASY', icon: 'self_improvement', chip: 'tw:bg-tertiary/15 tw:text-tertiary' },
        [BotLevelModeEnum.NORMAL]: { label: 'BM_DASHBOARD.SPEED.NORMAL', icon: 'directions_walk', chip: 'tw:bg-secondary/15 tw:text-secondary' },
        [BotLevelModeEnum.FAST]: { label: 'BM_DASHBOARD.SPEED.FAST', icon: 'directions_run', chip: 'tw:bg-primary/15 tw:text-primary' },
    };

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████

    public initI18n(): void {
        this.i18n.useModule(BM_DASHBOARD_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }

    public onGameOpen(game: BMDashboardGameType): void {
        this.state.setSelectedGame(game);
        this.dialog
            .open(BMDashboardJoinDialogComponent, {
                panelClass: 'bfw-safe-area-p',
                injector: this.injector,
                width: BREAKPOINT_WIDTH[BreakpointSizeEnum.XS],
                maxWidth: 'calc(100vw - 2rem)',
            })
            .afterClosed()
            .subscribe(() => this.state.setSelectedGame(null));
    }
    public onAskToJoin(): void {
        // step 2
    }
}
