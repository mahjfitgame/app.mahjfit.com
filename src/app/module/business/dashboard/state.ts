// file: src/app/module/business/dashboard/state.ts
import { inject, resource, Service, signal } from "@angular/core";
import {
    BotLevelModeEnum,
    BotLevelModeEnumAddon,
    GameAllowJoinEnum,
    GameAllowJoinEnumAddon,
    GameEngineWsToken,
    GameEntity,
    GameFindInputDto,
    /* NEWCODE */
    GameFindInputWhereDto,
    /* NEWCODE */
    GameFindOutputDto,
    GameFindOutputRowsDto,
    GameFindOutputSelectionSchema,
    GameRule,
    GameRuleFindInputDto,
    GameRuleFindOutputSelectionSchema,
    GameRuleTypeEnumAddon,
    GameWsToken,
    WorkStatusEnum,
    WS_GAME_PUBLISH_JOIN_DECISION,
    WS_GAME_PUBLISH_JOIN_PENDING,
} from "@bfw/api-sdk/graphql/endpoints/business";
import { RecordSortDirectionEnum, RecordSortNullPositionEnum } from "@bfw/api-sdk/graphql/libs/crud.enum";

import { WorkStatusEnumAddon } from "@bfw/api-sdk/graphql/endpoints/shared";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { BM_DASHBOARD_STATE_STORE_KEY } from "./const";
import { BMDashboardGameType, BMDashboardJoinStatusType, BMDashboardPlayerType } from "./type";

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

    // NEWCODE
    private readonly _selectedGruleId = signal<number | null>(null);
    public readonly selectedGruleId = this._selectedGruleId.asReadonly();

    // NEWCODE
    private readonly _games = signal<BMDashboardGameType[]>([]);
    public readonly games = this._games.asReadonly();

    /* NEWCODE: dashboard "Find a player" search query */
    private readonly _searchQuery = signal<string>('');
    public readonly searchQuery = this._searchQuery.asReadonly();
    /* NEWCODE */

    private readonly _wsConnected = signal<boolean>(false);
    public readonly wsConnected = this._wsConnected.asReadonly();

    // NEWCODE: join request state for join-dialog
    private readonly _joinStatus = signal<BMDashboardJoinStatusType>('idle');
    public readonly joinStatus = this._joinStatus.asReadonly();

    private readonly _joinMessage = signal<string | null>(null);
    public readonly joinMessage = this._joinMessage.asReadonly();

    private readonly _joinAcceptedKeyid = signal<string | null>(null);
    public readonly joinAcceptedKeyid = this._joinAcceptedKeyid.asReadonly();

    /* NEWCODE: true when the player reconnected directly via player.join rather than a new join acceptance */
    private readonly _joinIsRejoin = signal<boolean>(false);
    public readonly joinIsRejoin = this._joinIsRejoin.asReadonly();
    /* NEWCODE */

    private unsubscribeGameFind: (() => void) | null = null;
    private unsubscribeGameStart: (() => void) | null = null;
    private unsubscribeGameEnd: (() => void) | null = null;
    private unsubscribePlayerJoin: (() => void) | null = null;
    private unsubscribePlayerDisconnect: (() => void) | null = null;
    private unsubscribeJoinPending: (() => void) | null = null;
    private unsubscribeJoinDecision: (() => void) | null = null;
    private unsubscribeWsError: (() => void) | null = null;

    // ████ MASTER DATA ███████████████████████████████████████████████████
    // official rules, not deleted, active null; first row (default rule) is preselected
    public readonly gruleIdOptionResource = resource({
        loader: async ({ abortSignal }): Promise<Map<number, string>> => {
            const option = await this.loadGameRuleOption(abortSignal)
                .catch((error: unknown) => {
                    this.log.error('[BMDashboardState] game rule load failed', error);
                    throw error;
                });

            if (this.selectedGruleId() === null) {
                const first = option.keys().next().value;
                if (first !== undefined) {
                    this.setSelectedGruleId(first);
                }
            }
            return option;
        },
    });


    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void { }
    public override onDeactivate(): void { }

    // ████ SIGNAL METHODS ██████████████████████████████████████████████

    public setSelectedGame(game: BMDashboardGameType | null): void {
        this._selectedGame.set(game);
    }

    // NEWCODE
    public setSelectedGruleId(gruleId: number | null): void {
        this._selectedGruleId.set(gruleId);
    }

    /* NEWCODE */
    public setSearchQuery(query: string): void {
        this._searchQuery.set(query);
    }
    /* NEWCODE */

    // NEWCODE
    public setGames(games: BMDashboardGameType[]): void {
        this._games.set(games);
    }

    public setWsConnected(connected: boolean): void {
        this._wsConnected.set(connected);
    }

    // NEWCODE
    public resetJoinState(): void {
        this._joinStatus.set('idle');
        this._joinMessage.set(null);
        this._joinAcceptedKeyid.set(null);
        /* NEWCODE */
        this._joinIsRejoin.set(false);
        /* NEWCODE */
    }

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // official rules, not deleted, active null; default rule first, then newest year
    public async loadGameRuleOption(abortSignal?: AbortSignal): Promise<Map<number, string>> {
        this.api.sdk.graphql.initialize(GameRule);

        const selection: GameRuleFindOutputSelectionSchema = {
            rows: {
                id: true,
                title: true,
                year: true,
            }
        };
        const filter: GameRuleFindInputDto = {
            take: 100,
            withDeleted: false,
            order: {
                default: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                year: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
            },
            where: [
                {
                    deleted: { nulls: true },
                    active: { nulls: true },
                    type: { equal: String(GameRuleTypeEnumAddon.OFFICIAL) },
                }
            ]
        };

        const http = await this.api.sdk.graphql.gameRule.find({
            selection: selection,
            filter: filter,
            signal: abortSignal,
        });

        const option = new Map<number, string>();
        for (const row of http.data.rows ?? []) {
            if (row.id !== undefined) {
                const label = [row.title, row.year].filter((v) => v !== null && v !== undefined && v !== '').join(' ');
                option.set(row.id, label || String(row.id));
            }
        }
        return option;
    }

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    public async initGamesWs(): Promise<void> {
        try {
            this.api.sdk.graphql.ws.initialize(GameWsToken);
            // NEWCODE
            this.api.sdk.graphql.ws.initialize(GameEngineWsToken);
            this.cleanupGamesWs();
            this.unsubscribeGameFind = await this.api.sdk.graphql.ws.game.subscribeFind({
                response: (data: GameFindOutputDto) => {
                    this.handleGamesFindResponse(data);
                },
            });

            // NEWCODE
            this.unsubscribeGameStart = await this.api.sdk.graphql.ws.game.subscribeStart({
                response: (data: GameEntity) => {
                    this.handleGameStartEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribeGameEnd = await this.api.sdk.graphql.ws.game.subscribeEnd({
                response: (data: GameEntity) => {
                    this.handleGameEndEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribePlayerJoin = await this.api.sdk.graphql.ws.game.subscribePlayerJoin({
                response: (data: GameEntity) => {
                    this.handlePlayerJoinEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribePlayerDisconnect = await this.api.sdk.graphql.ws.game.subscribePlayerDisconnect({
                response: (data: GameEntity) => {
                    this.handlePlayerDisconnectEvent(data);
                },
            });

            // NEWCODE
            this.unsubscribeJoinPending = this.api.sdk.graphql.ws.subscribe(
                WS_GAME_PUBLISH_JOIN_PENDING,
                (payload: unknown) => this.handleJoinPendingEvent(payload),
            );

            // NEWCODE
            this.unsubscribeJoinDecision = this.api.sdk.graphql.ws.subscribe(
                WS_GAME_PUBLISH_JOIN_DECISION,
                (payload: unknown) => this.handleJoinDecisionEvent(payload),
            );

            this.unsubscribeWsError = this.api.sdk.graphql.ws.subscribeError({
                response: (err) => {
                    this.log.error('[BMDashboardState] WS error', err);
                    // NEWCODE: if a join request was in flight, surface the server error in join-dialog
                    if (err.event === 'game.subscribe.join' && (this._joinStatus() === 'submitting' || this._joinStatus() === 'pending')) {
                        this._joinStatus.set('error');
                        this._joinMessage.set(err.message);
                    }
                },
            });

            await this.api.sdk.graphql.ws.connect();
            this.setWsConnected(true);
        } catch (error: unknown) {
            this.log.error('[BMDashboardState] WS connect failed', error);
            this.setWsConnected(false);
        }
    }

    /* OLDCODE
    public async publishGameFind(gruleId: number): Promise<void> {
    OLDCODE */
    /* NEWCODE */
    public async publishGameFind(gruleId: number, searchQuery: string = this._searchQuery()): Promise<void> {
    /* NEWCODE */
        if (!this.wsConnected()) return;

        /* NEWCODE: only fetch active games added within the last 3 hours */
        const threeHoursAgoIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();

        /* NEWCODE: build where clause and apply player name filter when searchQuery is non-empty */
        const trimmedSearch = searchQuery.trim();
        const whereClause: GameFindInputWhereDto = {
            grule_id: { equal: String(gruleId) },
            ended: { nulls: true },
            active: { nulls: true },
            suspended: { nulls: true },
            deleted: { nulls: true },
            created: { mte: threeHoursAgoIso },
            allow_join: { into: [String(GameAllowJoinEnumAddon.ONLY_FRIEND), String(GameAllowJoinEnumAddon.PUBLIC)] },
        };
        if (trimmedSearch) {
            const pattern = `%${trimmedSearch}%`;
            whereClause.fr_game_seats = [
                {
                    deleted: { nulls: true },
                    user_disconnected: { nulls: true },
                    fr_user: [
                        { username: { like: pattern } },
                        { fname: { like: pattern } },
                        { lname: { like: pattern } },
                    ],
                },
            ];
        }
        /* NEWCODE */

        const filter: GameFindInputDto = {
            take: 100,
            withDeleted: false,
            order: {
                started: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                created: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
            },
            /* OLDCODE
            where: [
                {
                    grule_id: { equal: String(gruleId) },
                    ended: { nulls: true },
                    active: { nulls: true },
                    suspended: { nulls: true },
                    deleted: { nulls: true },
                    created: { mte: threeHoursAgoIso },
                    // allow_join: { into: [GameAllowJoinEnum.ONLY_FRIEND, GameAllowJoinEnum.PUBLIC] },
                    allow_join: { into: [String(GameAllowJoinEnumAddon.ONLY_FRIEND), String(GameAllowJoinEnumAddon.PUBLIC)] },
                },
            ],
            OLDCODE */
            /* NEWCODE */
            where: [whereClause],
            /* NEWCODE */
        };

        const selections: GameFindOutputSelectionSchema = {
            rows: {
                id: true,
                keyid: true,
                botlvl_id: true,
                grule_id: true,
                allow_join: true,
                started: true,
                created: true,
                // OLDCODE: backend GameEntity.fr_bot_level has no @JoinColumn; botlvl_id already holds BotLevelModeEnum
                // fr_bot_level: {
                //     id: true,
                //     title: true,
                //     mode: true,
                // },
                fr_game_rule: {
                    id: true,
                    title: true,
                    year: true,
                },
                fr_game_seats: {
                    id: true,
                    u_id: true,
                    user_disconnected: true,
                    active: true,
                    deleted: true,
                    fr_user: {
                        id: true,
                        username: true,
                        fname: true,
                        lname: true,
                    },
                },
            },
        };

        try {
            await this.api.sdk.graphql.ws.game.publishFind({
                filter,
                selections,
            });
        } catch (error: unknown) {
            this.log.error('[BMDashboardState] WS_GAME_FIND publish failed', error);
        }
    }

    public cleanupGamesWs(): void {
        if (this.unsubscribeGameFind) {
            this.unsubscribeGameFind();
            this.unsubscribeGameFind = null;
        }
        if (this.unsubscribeGameStart) {
            this.unsubscribeGameStart();
            this.unsubscribeGameStart = null;
        }
        if (this.unsubscribeGameEnd) {
            this.unsubscribeGameEnd();
            this.unsubscribeGameEnd = null;
        }
        if (this.unsubscribePlayerJoin) {
            this.unsubscribePlayerJoin();
            this.unsubscribePlayerJoin = null;
        }
        if (this.unsubscribePlayerDisconnect) {
            this.unsubscribePlayerDisconnect();
            this.unsubscribePlayerDisconnect = null;
        }
        if (this.unsubscribeJoinPending) {
            this.unsubscribeJoinPending();
            this.unsubscribeJoinPending = null;
        }
        if (this.unsubscribeJoinDecision) {
            this.unsubscribeJoinDecision();
            this.unsubscribeJoinDecision = null;
        }
        if (this.unsubscribeWsError) {
            this.unsubscribeWsError();
            this.unsubscribeWsError = null;
        }
    }


    private handleGamesFindResponse(payload: GameFindOutputDto): void {
        const envelope = payload as unknown as {
            rows?: GameFindOutputRowsDto[];
            data?: GameFindOutputRowsDto[] | { rows?: GameFindOutputRowsDto[] };
        } | GameFindOutputRowsDto[] | null;

        const rows: GameFindOutputRowsDto[] = Array.isArray(envelope)
            ? envelope
            : Array.isArray(envelope?.rows)
                ? envelope.rows
                : Array.isArray(envelope?.data)
                    ? envelope.data
                    : (envelope?.data?.rows ?? []);

        const mapped = rows
            .filter((row) => row.id !== undefined)
            .map((row) => this.mapGameRow(row));

        this.setGames(mapped);
    }

    // NEWCODE
    private handleGameStartEvent(payload: GameEntity): void {
        const row = (payload as unknown as { data?: GameEntity })?.data ?? payload;
        if (!row || row.id === undefined) return;
        if (row.ended || row.active || row.suspended || row.deleted) return;

        const selectedGruleId = this.selectedGruleId();
        if (selectedGruleId !== null && row.grule_id !== undefined && Number(row.grule_id) !== Number(selectedGruleId)) {
            return;
        }

        if (!this.isJoinableAllowJoin(row.allow_join)) return;

        const nextGame = this.mapGameRow(row as GameFindOutputRowsDto);

        /* NEWCODE: when a player search is active, only prepend newly started games matching the search */
        const activeSearch = this._searchQuery().trim().toLowerCase();
        if (activeSearch) {
            const matches = nextGame.players.some((p) => p.name.toLowerCase().includes(activeSearch));
            if (!matches) return;
        }
        /* NEWCODE */
        this._games.update((current) => {
            const exists = current.some((g) => g.id === nextGame.id || (!!nextGame.keyid && g.keyid === nextGame.keyid));
            // NEWCODE: prepend so newly started games appear first, matching DESC order
            return exists ? current : [nextGame, ...current];
        });
    }

    private handleGameEndEvent(payload: GameEntity): void {
        const row = (payload as unknown as { data?: GameEntity })?.data ?? payload;
        if (!row || (row.id === undefined && !row.keyid)) return;

        const endedId = row.id !== undefined ? Number(row.id) : null;
        const endedKeyid = row.keyid ?? null;


        // NEWCODE: keep the ended game in the list and mark it disabled/non-clickable
        this._games.update((current) =>
            current.map((g) =>
                (endedId !== null && g.id === endedId) || (endedKeyid !== null && g.keyid === endedKeyid)
                    ? { ...g, ended: true }
                    : g,
            ),
        );
    }

    private handlePlayerJoinEvent(payload: GameEntity): void {
        const data = ((payload as unknown as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;

        const gameId = data['game_id'] ?? data['id'];
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
        const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
        const seatIdRaw = data['seat_id'] ?? data['gseat_id'];
        const seatId = seatIdRaw != null ? Number(seatIdRaw) : undefined;
        const user = (data['user'] ?? data['fr_user']) as { username?: string | null; fname?: string | null; lname?: string | null } | undefined;

        if (uId == null && seatId == null) return;

        const joinedPlayer: BMDashboardPlayerType = {
            u_id: uId,
            seat_id: seatId,
            name: this.formatUserName(user, uId ?? seatId),
        };

        this.updateGamePlayers(gameId, keyid, (players) => {
            const index = players.findIndex((p) =>
                (uId != null && p.u_id === uId) || (seatId != null && p.seat_id === seatId),
            );
            if (index >= 0) {
                return players.map((p, i) => (i === index ? { ...p, ...joinedPlayer } : p));
            }
            return [...players, joinedPlayer];
        });

        /* NEWCODE: navigate into the game when the current user reconnects/joins directly via player.join */
        const selectedGame = this._selectedGame();
        const joinStatus = this._joinStatus();
        if (
            uId != null &&
            uId === this.ctxp.state.user_id &&
            keyid &&
            selectedGame?.keyid === keyid &&
            (joinStatus === 'submitting' || joinStatus === 'pending')
        ) {
            /* NEWCODE */
            this._joinIsRejoin.set(true);
            /* NEWCODE */
            this._joinAcceptedKeyid.set(keyid);
        }
    }

    private handlePlayerDisconnectEvent(payload: GameEntity): void {
        const data = ((payload as unknown as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;

        const gameId = data['game_id'] ?? data['id'];
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
        const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
        const seatIdRaw = data['seat_id'] ?? data['gseat_id'];
        const seatId = seatIdRaw != null ? Number(seatIdRaw) : undefined;

        if (uId == null && seatId == null) return;

        this.updateGamePlayers(gameId, keyid, (players) =>
            players.filter((p) => !((uId != null && p.u_id === uId) || (seatId != null && p.seat_id === seatId))),
        );
    }

    // NEWCODE: shared helper to update a game in _games and keep an open Join Dialog in sync
    private updateGamePlayers(
        rawGameId: unknown,
        keyid: string | null,
        updater: (players: BMDashboardPlayerType[]) => BMDashboardPlayerType[],
    ): void {
        const gameId = rawGameId != null ? Number(rawGameId) : null;
        const isMatch = (g: BMDashboardGameType): boolean =>
            (gameId !== null && g.id === gameId) || (keyid !== null && g.keyid === keyid);

        this._games.update((current) =>
            current.map((g) => (isMatch(g) ? { ...g, players: updater(g.players) } : g)),
        );

        const openGame = this._selectedGame();
        if (openGame && isMatch(openGame)) {
            this._selectedGame.set({ ...openGame, players: updater(openGame.players) });
        }
    }

    public async sendJoinRequest(game: BMDashboardGameType): Promise<void> {
        const userId = this.ctxp.state.user_id;
        if (!userId || !game.keyid) {
            this._joinStatus.set('error');
            return;
        }

        if (!this.wsConnected()) {
            await this.initGamesWs();
        }
        if (!this.wsConnected()) {
            this._joinStatus.set('error');
            return;
        }

        this._joinStatus.set('submitting');
        this._joinMessage.set(null);

        try {
            await this.api.sdk.graphql.ws.gameEngine.publishJoin({
                input: {
                    keyid: game.keyid,
                    u_id: userId,
                },
                selections: {
                    play: { phase: true },
                },
            });
        } catch (error: unknown) {
            this.log.error('[BMDashboardState] publishJoin failed', error);
            this._joinStatus.set('error');
        }
    }

    private handleJoinPendingEvent(payload: unknown): void {
        const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        this._joinStatus.set('pending');
        this._joinMessage.set(typeof data?.['message'] === 'string' ? data['message'] : null);
    }

    private handleJoinDecisionEvent(payload: unknown): void {
        const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;


        const status = String(data['status'] ?? data['decision'] ?? '').toUpperCase();
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : this._selectedGame()?.keyid ?? null;

        if ((status === 'ACCEPTED' || status === 'ACCEPT') && keyid) {
            this._joinAcceptedKeyid.set(keyid);
            return;
        }

        this._joinStatus.set('declined');

        const reason = data['reason'] ?? data['message'];
        this._joinMessage.set(typeof reason === 'string' ? reason : null);
    }

    /* NEWCODE: cancel an active join request when the requester closes the join dialog */
    public async cancelJoinRequest(game: BMDashboardGameType): Promise<void> {
        const userId = this.ctxp.state.user_id;
        if (!userId || !game.keyid || !game.id) return;
        if (!this.wsConnected()) return;

        try {
            await this.api.sdk.graphql.ws.gameEngine.publishJoinDecision({
                input: {
                    keyid: game.keyid,
                    game_id: game.id,
                    from_u_id: userId,
                    to_u_id: userId, // must equal from_u_id when requester cancels
                    wrkstatus_id: WorkStatusEnumAddon.CANCELLED as unknown as WorkStatusEnum,
                },
            });
        } catch (error: unknown) {
            this.log.error('[BMDashboardState] cancelJoinRequest failed', error);
        }
    }
    private isJoinableAllowJoin(raw: unknown): boolean {
        if (raw == null) return true;
        return (
            raw === GameAllowJoinEnum.ONLY_FRIEND ||
            raw === GameAllowJoinEnum.PUBLIC ||
            Number(raw) === GameAllowJoinEnumAddon.ONLY_FRIEND ||
            Number(raw) === GameAllowJoinEnumAddon.PUBLIC
        );
    }

    private mapGameRow(row: GameFindOutputRowsDto): BMDashboardGameType {

        const botMode: BotLevelModeEnum = this.normalizeBotLevelMode(row.botlvl_id);
        const botTitle: string | undefined = undefined;

        const seats = Array.isArray(row.fr_game_seats) ? row.fr_game_seats : [];

        const players: BMDashboardPlayerType[] = seats
            .filter((seat) => !seat?.deleted && !seat?.active && !seat?.user_disconnected && seat?.u_id != null)
            .map((seat) => ({
                u_id: Number(seat.u_id),
                seat_id: seat.id != null ? Number(seat.id) : undefined,
                name: this.formatUserName(seat?.fr_user, seat.u_id),
            }));

        if (players.length === 0 && (row.fr_owner_user || row.owner_u_id != null)) {
            const ownerId = row.owner_u_id ?? row.fr_owner_user?.id;
            players.push({
                u_id: ownerId != null ? Number(ownerId) : undefined,
                name: this.formatUserName(row.fr_owner_user, ownerId),
            });
        }

        const rule = row.fr_game_rule;

        const selectedRuleLabel = this.gruleIdOptionResource.hasValue() && row.grule_id != null
            ? (this.gruleIdOptionResource.value().get(Number(row.grule_id)) ?? '')
            : '';
        const card = rule?.year ? String(rule.year) : (rule?.title ?? selectedRuleLabel);

        return {
            id: Number(row.id),
            keyid: row.keyid ?? undefined,
            botlvl_id: botMode,
            botlvl_title: botTitle,
            card,
            ago: this.formatTimeAgo(row.started ?? row.created),
            players,
            ended: !!row.ended,
        };
    }

    private formatUserName(
        user: { username?: string | null; fname?: string | null; lname?: string | null } | null | undefined,
        fallbackId: number | string | null | undefined,
    ): string {
        const fullName = `${user?.fname ?? ''} ${user?.lname ?? ''}`.trim();
        return user?.username || fullName || `Player ${fallbackId ?? ''}`;
    }

    private normalizeBotLevelMode(raw: unknown): BotLevelModeEnum {
        /* OLDCODE
        if (raw === BotLevelModeEnum.EASY || raw === BotLevelModeEnum.NORMAL || raw === BotLevelModeEnum.FAST) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (mapped === BotLevelModeEnum.EASY || mapped === BotLevelModeEnum.NORMAL || mapped === BotLevelModeEnum.FAST) {
            return mapped;
        }
        OLDCODE */
        /* OLDCODE
        if (
            raw === BotLevelModeEnum.EASY ||
            raw === BotLevelModeEnum.NORMAL ||
            raw === BotLevelModeEnum.FAST ||
            raw === BotLevelModeEnum.TEACHER
        ) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (
            mapped === BotLevelModeEnum.EASY ||
            mapped === BotLevelModeEnum.NORMAL ||
            mapped === BotLevelModeEnum.FAST ||
            mapped === BotLevelModeEnum.TEACHER
        ) {
            return mapped;
        }
        OLDCODE */
        /* NEWCODE */
        if (
            // OLDCODE
            // raw === BotLevelModeEnum.EASY ||
            // raw === BotLevelModeEnum.NORMAL ||
            // raw === BotLevelModeEnum.FAST
            // NEWCODE
            raw === BotLevelModeEnum.BEGINNER ||
            raw === BotLevelModeEnum.INTERMEDIATE ||
            raw === BotLevelModeEnum.ADVANCED
        ) {
            return raw;
        }
        const mapped: unknown = raw != null ? BotLevelModeEnumAddon[Number(raw)] : undefined;
        if (
            // OLDCODE
            // mapped === BotLevelModeEnum.EASY ||
            // mapped === BotLevelModeEnum.NORMAL ||
            // mapped === BotLevelModeEnum.FAST
            // NEWCODE
            mapped === BotLevelModeEnum.BEGINNER ||
            mapped === BotLevelModeEnum.INTERMEDIATE ||
            mapped === BotLevelModeEnum.ADVANCED
        ) {
            return mapped;
        }
        /* NEWCODE */
        // OLDCODE
        // return BotLevelModeEnum.NORMAL;
        // NEWCODE
        return BotLevelModeEnum.INTERMEDIATE;
    }

    private formatTimeAgo(isoDate: string | null | undefined): string {
        if (!isoDate) return '';
        const timestamp = Date.parse(isoDate);
        if (Number.isNaN(timestamp)) return '';

        const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
        if (diffSec < 45) return 'a few seconds ago';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin === 1) return 'a minute ago';
        if (diffMin < 60) return `${diffMin} minutes ago`;
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr === 1) return 'an hour ago';
        if (diffHr < 24) return `${diffHr} hours ago`;
        const diffDays = Math.floor(diffHr / 24);
        return diffDays === 1 ? 'a day ago' : `${diffDays} days ago`;
    }
}
