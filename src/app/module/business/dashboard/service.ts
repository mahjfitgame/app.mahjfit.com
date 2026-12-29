// file: src/app/module/business/dashboard/service.ts
import { KeyValue } from "@angular/common";
import { DestroyRef, effect, inject, Injector, OnDestroy, Service, untracked } from "@angular/core";
// NEWCODE
import { Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { I18nService } from "@base/internationalization/service";
/* NEWCODE */
import { PullToRefreshService } from "@base/pull-to-refresh/service";
/* NEWCODE */
import { BREAKPOINT_WIDTH } from "@libs/breakpoint/const";
import { BreakpointSizeEnum } from "@libs/breakpoint/enum";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
// NEWCODE
import { BMGameInstanceRoute } from "@module/business/game/route";
import { BMNewGameRoute } from "@module/business/new-game/route";
import { BM_DASHBOARD_I18N_KEY } from "./const";
import { BMDashboardJoinDialogComponent } from "./join-dialog/component";
import { BMDashboardState } from "./state";
import { BMDashboardGameType } from "./type";

@Service({ autoProvided: false })
export class BMDashboardService implements FoundationModuleServiceType, OnDestroy {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly dialog = inject(MatDialog);
    // NEWCODE
    public readonly router = inject(Router);
    private readonly injector = inject(Injector);
    /* NEWCODE */
    private readonly destroyRef = inject(DestroyRef);
    private readonly ptr = inject(PullToRefreshService);
    /* NEWCODE */

    public readonly state = inject(BMDashboardState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████

    public readonly newGameUrl = BMNewGameRoute.absolutePathArr();

    // same labels and icons as the new-game speed toggle
    public readonly speedOption: Record<BotLevelModeEnum, { label: string, icon: string, chip: string }> = {
        // OLDCODE
        // [BotLevelModeEnum.EASY]: { label: 'BM_DASHBOARD.SPEED.EASY', icon: 'self_improvement', chip: 'tw:bg-tertiary/15 tw:text-tertiary' },
        // [BotLevelModeEnum.NORMAL]: { label: 'BM_DASHBOARD.SPEED.NORMAL', icon: 'directions_walk', chip: 'tw:bg-secondary/15 tw:text-secondary' },
        // [BotLevelModeEnum.FAST]: { label: 'BM_DASHBOARD.SPEED.FAST', icon: 'directions_run', chip: 'tw:bg-primary/15 tw:text-primary' },
        // NEWCODE
        [BotLevelModeEnum.BEGINNER]: { label: 'BM_DASHBOARD.SPEED.EASY', icon: 'self_improvement', chip: 'tw:bg-tertiary/15 tw:text-tertiary' },
        [BotLevelModeEnum.INTERMEDIATE]: { label: 'BM_DASHBOARD.SPEED.NORMAL', icon: 'directions_walk', chip: 'tw:bg-secondary/15 tw:text-secondary' },
        [BotLevelModeEnum.ADVANCED]: { label: 'BM_DASHBOARD.SPEED.FAST', icon: 'directions_run', chip: 'tw:bg-primary/15 tw:text-primary' },
        /* OLDCODE
        [BotLevelModeEnum.TEACHER]: { label: 'BM_DASHBOARD.SPEED.TEACHER', icon: 'school', chip: 'tw:bg-info/15 tw:text-info' },
        OLDCODE */
    };

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();

        // NEWCODE
        void this.state.initGamesWs();
        /* NEWCODE */
        this.ptr.register(() => this.state.initGamesWs(), this.destroyRef);
        /* NEWCODE */

        effect((onCleanup) => {
            const gruleId = this.state.selectedGruleId();
            const connected = this.state.wsConnected();
            /* NEWCODE: re-run game.find when searchQuery changes (debounced 300ms while typing) */
            const searchQuery = this.state.searchQuery();
            if (gruleId !== null && connected) {
                if (searchQuery.trim().length === 0) {
                    untracked(() => void this.state.publishGameFind(gruleId, searchQuery));
                    return;
                }
                const timer = setTimeout(() => {
                    untracked(() => void this.state.publishGameFind(gruleId, searchQuery));
                }, 300);
                onCleanup(() => clearTimeout(timer));
            }
            /* NEWCODE */
        });

        // NEWCODE: navigate to /game/<keyid> when host accepts join request
        effect(() => {
            const acceptedKeyid = this.state.joinAcceptedKeyid();
            if (acceptedKeyid) {
                untracked(() => {
                    /* NEWCODE */
                    const isRejoin = this.state.joinIsRejoin();
                    /* NEWCODE */
                    /* OLDCODE
                    this.dialog.closeAll();
                    this.state.resetJoinState();
                    OLDCODE */
                    /* NEWCODE: reset joinState before closeAll so afterClosed does not cancel an accepted join */
                    this.state.resetJoinState();
                    this.dialog.closeAll();
                    /* NEWCODE */
                    /* OLDCODE
                    void this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(acceptedKeyid));
                    OLDCODE */
                    /* NEWCODE */
                    void this.router.navigateByUrl(
                        BMGameInstanceRoute.absolutePath(acceptedKeyid),
                        { state: { isRejoin } },
                    );
                    /* NEWCODE */
                });
            }
        });
    }

    // NEWCODE
    public ngOnDestroy(): void {
        this.state.cleanupGamesWs();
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
        // NEWCODE
        if (game.ended) return;
        this.state.resetJoinState();
        this.state.setSelectedGame(game);
        this.dialog
            .open(BMDashboardJoinDialogComponent, {
                panelClass: 'bfw-safe-area-p',
                injector: this.injector,
                width: BREAKPOINT_WIDTH[BreakpointSizeEnum.XS],
                maxWidth: 'calc(100vw - 2rem)',
            })
            .afterClosed()
            .subscribe(() => {
                /* NEWCODE: cancel pending join request when requester closes the popup */
                const joinStatus = this.state.joinStatus();
                if (joinStatus === 'submitting' || joinStatus === 'pending') {
                    void this.state.cancelJoinRequest(game);
                }
                /* NEWCODE */
                this.state.setSelectedGame(null);
                // NEWCODE
                this.state.resetJoinState();
            });
    }
    // OLDCODE
    // public onAskToJoin(): void {
    //     // step 2
    // }
    // NEWCODE
    public onAskToJoin(): void {
        const game = this.state.selectedGame();
        if (!game) return;
        void this.state.sendJoinRequest(game);
    }

    // keyvalue pipe comparator: keep the API/map order
    public readonly keepOrder = (_a: KeyValue<any, any>, _b: KeyValue<any, any>): number => 0;

    public onGruleChange(gruleId: number | null): void {
        this.state.setSelectedGruleId(gruleId);
    }

    /* NEWCODE */
    public onSearchChange(query: string): void {
        this.state.setSearchQuery(query);
    }
    /* NEWCODE */
}
