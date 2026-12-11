// file: src/app/module/business/dashboard/state.ts
import { inject, Service, signal } from "@angular/core";
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { BM_DASHBOARD_STATE_STORE_KEY } from "./const";
import { BMDashboardGameType } from "./type";

@Service({ autoProvided: false })
export class BMDashboardState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = BM_DASHBOARD_STATE_STORE_KEY;

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████

    private readonly _selectedGame = signal<BMDashboardGameType | null>(null);
    public readonly selectedGame = this._selectedGame.asReadonly();

    // temp: replaced by the live games resource in step 2
    public readonly mockGames: BMDashboardGameType[] = [
        { id: 1, botlvl_id: BotLevelModeEnum.FAST, card: '2026', ago: 'a few seconds ago', players: [{ name: 'miminm', points: 16270 }] },
        { id: 2, botlvl_id: BotLevelModeEnum.EASY, card: '2026', ago: 'a few seconds ago', players: [{ name: 'twinkie68', points: 10665 }, { name: 'watergirl2', points: 12530 }, { name: 'dragonchaser', points: 17495 }] },
        { id: 3, botlvl_id: BotLevelModeEnum.NORMAL, card: '2026', ago: 'a minute ago', players: [{ name: 'lorizs', points: 27170 }, { name: 'hezg', points: 19265 }] },
        { id: 4, botlvl_id: BotLevelModeEnum.FAST, card: '2026', ago: 'a minute ago', players: [{ name: 'fern1836', points: 46720 }] },
        { id: 5, botlvl_id: BotLevelModeEnum.NORMAL, card: '2026', ago: 'a minute ago', players: [{ name: 'mstlouis', points: 74895 }, { name: 'lsaruya', points: 172880 }, { name: 'tellico', points: 63665 }, { name: 'mahjrani', points: 44025 }] },
        { id: 6, botlvl_id: BotLevelModeEnum.EASY, card: '2026', ago: '2 minutes ago', players: [{ name: 'mollyfish', points: 3870 }] },
        { id: 7, botlvl_id: BotLevelModeEnum.FAST, card: '2026', ago: '2 minutes ago', players: [{ name: 'sharflax', points: 95700 }, { name: 'jensara', points: 16665 }] },
        { id: 8, botlvl_id: BotLevelModeEnum.NORMAL, card: '2026', ago: '2 minutes ago', players: [{ name: 'deborahwiesenfelder', points: 10630 }] },
        { id: 9, botlvl_id: BotLevelModeEnum.FAST, card: '2026', ago: '3 minutes ago', players: [{ name: 'mahjlover18', points: 2075 }, { name: 'suzymosh', points: 23620 }, { name: 'lovemycatace', points: 75385 }] },
        { id: 10, botlvl_id: BotLevelModeEnum.EASY, card: '2026', ago: '3 minutes ago', players: [{ name: 'melgold', points: 2150 }, { name: 'calimon', points: 128770 }] },
        { id: 11, botlvl_id: BotLevelModeEnum.NORMAL, card: '2026', ago: '4 minutes ago', players: [{ name: 'heike', points: 216410 }] },
        { id: 12, botlvl_id: BotLevelModeEnum.FAST, card: '2026', ago: '5 minutes ago', players: [{ name: 'kurtz354', points: 8940 }, { name: 'jaclynkorman', points: 28715 }, { name: 'carolyn5880', points: 31520 }] },
    ];

    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████

    public setSelectedGame(game: BMDashboardGameType | null): void {
        this._selectedGame.set(game);
    }

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // n/a

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    // n/a
}
