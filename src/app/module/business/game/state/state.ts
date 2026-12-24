// file: src/app/module/business/game/state.ts

import { computed, effect, inject, Service, signal } from "@angular/core";
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameSeatTypeEnumAddon, GameService, GameStateGameOutputDto, GameStateJoinDecisionInputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePlayerInactiveAlertOutputDto, GameStatePlayerRemovedOutputDto, GameStateCharlestonSelectionOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto, UserGamePreferences, UserGamePreferencesEntityGSDto, UserGamePreferencesUpdateInputSetsDto, WorkStatusEnum, WS_GAME_PUBLISH_JOIN_REQUEST, WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED, WS_GAME_SUBSCRIBE_JOIN_DECISION, WS_PUB_GAME_PLAYER_DISCONNECT, WS_PUB_GAME_PLAYER_JOIN } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
import { WorkStatusEnumAddon } from "@bfw/api-sdk/graphql/endpoints/shared";
/* NEWCODE */
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { GlobalProgressBarService } from "src/app/base/global-progress-bar/service";
import { BM_GAME_STATE_STORE_KEY } from "../const";
import { ContextProfileService } from "@libs/context-profile/service";
import { BMGameStateFieldEnum } from "../enum";
import { BfwApiSdkError, BfwApiSdkResponse } from "@bfw/api-sdk/core";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { Router } from "@angular/router";
import { environment } from "../../../../../../env/env";
import {
    ConfirmStateSnapshot,
    formatGameActionErrorMessage,
    GameActionErrorPayload,
    GameWsConnectionState,
    isPendingActionConfirmed,
    PendingWsAction,
    resolveActionTypeFromWsEvent,
    WsGameActionType,
} from "./ws-action-coordinator";
import { BMHomeRoute } from "@module/business/home/route";
@Service({ autoProvided: false })
export class BMGameState extends SignalStateService implements FoundationModuleStateType {

    private initializationPromise: Promise<boolean> | null = null;

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);
    private readonly router = inject(Router);


    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_GAME_STATE_STORE_KEY;

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a


    // ████ _urlGkeyid SIGNAL ███████████████████████████████████████████
    private readonly _urlGkeyid = this.cookiePersistSignal<string | null>(
        BMGameStateFieldEnum.GAME_KEYID,
        null,
        {
            debounceMs: 0,
            crossTab: true,
            validate: this.validateUrlGkeyid,
            deleteOnNull: true,
            source: {
                path: '/',
            }
        }
    );

    public readonly url_gkeyid = this._urlGkeyid.asReadonly();


    // Store unsubscribe callbacks for websocket listeners
    private unsubscribePlay: unknown = null;
    private unsubscribePersonal: unknown = null;
    private unsubscribeDebug: unknown = null;
    private unsubscribeError: unknown = null;
    private unsubscribeWsState: (() => void) | null = null;
    private wsActionWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
    private wsActionSeq = 0;
    private wsErrorSeq = 0;
    private hasJoinedRoomsOnce = false;
    private isResyncingAfterReconnect = false;
    private reconnectAttemptInFlight = false;
    /* NEWCODE */
    private isExitingGame = false;
    public is_exiting_game(): boolean {
        return this.isExitingGame;
    }
    /* NEWCODE */
    private readonly WS_ACTION_TIMEOUT_MS = 7000;


    private validateUrlGkeyid(value: unknown): value is string | null {
        return typeof value === 'string' || value === null;
    }

    public setUrlGkeyid(value: string | null | undefined): void {
        if (value) {
            this._urlGkeyid.set(value);
            return;
        }
        this.clearUrlGkeyid();
    }

    public clearUrlGkeyid(): void {
        this._urlGkeyid.set(null);
    }


    // ████ _createdGame SIGNAL ███████████████████████████████████████████


    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ [1] _game SIGNAL ███████████████████████████████████████████
    private readonly _game = signal<GameStateGameOutputDto>({} as GameStateGameOutputDto);
    public readonly game = this._game.asReadonly();


    public setGame(value: GameStateGameOutputDto): void {
        this._game.set(value);
    }

    // ████ [2] _play SIGNAL ███████████████████████████████████████████
    private readonly _play = signal<any>({} as any); // change any with respected type
    public readonly play = this._play.asReadonly();

    private readonly _playRevision = signal(0);
    public readonly play_revision = this._playRevision.asReadonly();

    /* OLDCODE
    public setPlay(value: GameStatePlayOutputDto): void {
        this._play.set(value);
        this._playRevision.update((revision) => revision + 1);
    }
    OLDCODE */

    public setPlay(value: GameStatePlayOutputDto): void {
        this._play.set(value);
        this._playRevision.update((revision) => revision + 1);
        this.evaluatePendingWsActionConfirmation();
    }


    // ████ [3] _personal SIGNAL ███████████████████████████████████████████
    private readonly _personal = signal<any>({} as any); // change any with respected type
    /* OLDCODE
    private readonly personal = this._personal.asReadonly();
    OLDCODE */

    public readonly personal = this._personal.asReadonly();
    private readonly _personalRevision = signal(0);
    public readonly personal_revision = this._personalRevision.asReadonly();


    /* OLDCODE
    public setPersonal(value: GameStatePersonalOutputDto): void {
        this._personal.set(value);
    }
    OLDCODE */

    /* OLDCODE
    public setPersonal(value: GameStatePersonalOutputDto): void {
        this._personal.set(value);
        this._personalRevision.update((revision) => revision + 1);
        this.evaluatePendingWsActionConfirmation();
    }
    OLDCODE */

    public setPersonal(value: GameStatePersonalOutputDto): void {
        const prevGameKey = (this._personal() as any)?.game_keyid;
        const nextGameKey = (value as any)?.game_keyid;
        if (prevGameKey && nextGameKey && prevGameKey !== nextGameKey) {
            this._cachedHandSuggestions.set(null);

            this._autoPickOverride.set(null);
            this._soundOffOverride.set(null);

        }
        const incomingSuggestions =
            value?.hand_suggestions ??
            (value as any)?.data?.hand_suggestions ??
            (value as any)?.personal?.hand_suggestions ??
            null;
        /* OLDCODE
        if (incomingSuggestions?.suggestions?.length) {
            this._cachedHandSuggestions.set(incomingSuggestions);
        }
        OLDCODE */
        /* NEWCODE: clear cached suggestions whenever >1 human is connected */
        if (this.connected_human_count() > 1) {
            this._cachedHandSuggestions.set(null);
        } else if (incomingSuggestions?.suggestions?.length) {
            this._cachedHandSuggestions.set(incomingSuggestions);
        }
        /* NEWCODE */
        /* OLDCODE
        if (value?.user_preferences !== undefined) {
            this._autoPickOverride.set(null);
        }
        OLDCODE */
        this._personal.set(value);
        this._personalRevision.update((revision) => revision + 1);
        this.evaluatePendingWsActionConfirmation();
    }



    // ████ [4] _development SIGNAL (debug API payload only) ███████████████
    // This is intentionally separate from gameplay state. It may contain the
    // complete private hands for every seat and must never drive game UI.
    private readonly _development = signal<any>(undefined);
    private readonly development = this._development.asReadonly();

    public setDevelopment(value: unknown): void {
        if (!environment.DEBUG) return;
        this._development.set(value);
    }

    /** Accepts the future debug-only API branch without affecting production. */
    private captureDevelopmentPayload(payload: unknown): void {
        if (!environment.DEBUG || !payload || typeof payload !== 'object') return;
        if (!('development' in payload)) return;
        this.setDevelopment((payload as { development?: unknown }).development);
    }

    /**
     * Adds a debug-only face-code lookup to every private rack hand without
     * mutating the server payload. Physical tile IDs stay as the keys and the
     * values are resolved from the authoritative all_tiles catalogue.
     */
    public readonly development_with_actual_tiles = computed<any>(() => {
        if (!environment.DEBUG) return undefined;
        const development = this.development();
        if (!development || typeof development !== 'object') return development;

        // The debug API now returns the complete personal-seat object directly
        // as `development`, rather than nesting it under private/personal.
        // Keep the two legacy shapes supported while the API rollout settles.
        const nestedKey = development.private ? 'private' : development.personal ? 'personal' : undefined;
        const developmentState = nestedKey ? development[nestedKey] : development;
        const seats = developmentState?.seats;
        if (!seats || typeof seats !== 'object') return development;

        const allTiles = development.game?.all_tiles ?? this.game_all_tiles();
        const seatsWithActualTiles = Object.fromEntries(
            Object.entries(seats).map(([seatId, seat]: [string, any]) => {
                const racks = seat?.racks;
                if (!racks || typeof racks !== 'object') return [seatId, seat];

                const racksWithActualTiles = Object.fromEntries(
                    Object.entries(racks).map(([rackId, rack]: [string, any]) => {
                        const hand = rack?.hand;
                        if (!hand || typeof hand !== 'object') return [rackId, rack];

                        const actualTiles: Record<string, string | null> = {};
                        for (const [handKey, handTile] of Object.entries(hand as Record<string, any>)) {
                            const tileId = Number(handTile?.tile_id ?? handKey);
                            if (!Number.isFinite(tileId)) continue;
                            actualTiles[String(tileId)] = allTiles?.[tileId]?.code ?? null;
                        }

                        return [rackId, {
                            ...rack,
                            hand: {
                                ...hand,
                                actual_tiles: actualTiles,
                            },
                        }];
                    }),
                );

                return [seatId, { ...seat, racks: racksWithActualTiles }];
            }),
        );

        if (!nestedKey) {
            return { ...development, seats: seatsWithActualTiles };
        }

        return {
            ...development,
            [nestedKey]: {
                ...developmentState,
                seats: seatsWithActualTiles,
            },
        };
    });

    // ████ [5] _tileStyle SIGNAL ███████████████████████████████████████████
    public readonly tileStyle = signal<any>({} as any);

    // ████ _defaultTileStyleKeyid SIGNAL ███████████████████████████████████████████
    public readonly defaultTileStyleKeyid = signal<string>('');

    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬

    // ████ game_id SIGNAL ███████████████████████████████████████████
    public readonly game_id = computed<number>(() => {
        return this.game().id as number;
    });

    // ████ game_keyid SIGNAL ███████████████████████████████████████████
    public readonly game_keyid = computed<string>(() => {
        return this.game().keyid as string; // make sure in  we have keyid availabe
    });

    // ████ game_all_tiles SIGNAL ███████████████████████████████████████████
    public readonly game_all_tiles = computed<Record<number, TileEntityGSDto>>((): Record<number, TileEntityGSDto> => { // need to add TileEntityGSDto in bfw and use
        const tiles = this.game().all_tiles;
        return tiles ? tiles : ({} as Record<number, TileEntityGSDto>);
    });
    // ████ game_mode SIGNAL ███████████████████████████████████████████
    public readonly game_mode = computed<GameModeEnum>(() => {
        return this.game().mode;
    });

    // ████ game_botlvl_id SIGNAL ███████████████████████████████████████████
    public readonly game_botlvl_id = computed<BotLevelModeEnum>(() => {
        return this.game().botlvl_id;
    });

    /* NEWCODE */
    public readonly game_allow_join = computed<GameAllowJoinEnum | undefined>(() => {
        return this.game()?.allow_join;
    });

    public readonly is_teacher_mode = computed<boolean>(() => {
        return this.game_allow_join() === GameAllowJoinEnum.TEACHER;
    });
    /* NEWCODE */

    // ████ bot_profile SIGNAL ███████████████████████████████████████████
    public readonly game_bot_profile = computed<GameBoatProfileEntityGSDto>(() => {
        return this.game().bot_profile as GameBoatProfileEntityGSDto;
    });




    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬

    // ████ play_current_turn_rack_id SIGNAL ███████████████████████████████████████████
    /* public readonly play_current_turn_rack_id = computed<GameRackIDEnum>(() => {
        const key = this.play().current_turn_rack_id as keyof typeof GameRackIDEnumAddon;

        // Typecast the resolved value to your target enum
        return GameRackIDEnumAddon[key] as unknown as GameRackIDEnum;
        //return GameRackIDEnumAddon[this.play().current_turn_rack_id];
    }); */

    public readonly play_current_turn_rack_id = computed<GameRackIDEnum>(() => {
        const rack_id = this.play()?.current_turn_rack_id as any;
        if (typeof rack_id === 'number') {
            return rack_id as unknown as GameRackIDEnum; // Keep it as a number
        } else {
            // Map string back to number
            return GameRackIDEnumAddon[rack_id as keyof typeof GameRackIDEnumAddon] as unknown as GameRackIDEnum;
        }
    });


    // ████ _play_current_turn_seat_id SIGNAL ███████████████████████████████████████████
    public readonly play_current_turn_seat_id = computed<number>(() => {
        return this.play().current_turn_seat_id;
    });

    // ████ _play_current_turn_seat_id SIGNAL ███████████████████████████████████████████
    public readonly play_claim = computed<GamePlayClaimGSOutputDto>(() => {
        return this.play().claim as GamePlayClaimGSOutputDto;
    });

    /** The most recently resolved claim. Unlike `claim`, this remains after the claim window closes. */
    public readonly play_last_claim = computed<GamePlayClaimGSOutputDto | null>(() => {
        return this.play()?.last_claim as GamePlayClaimGSOutputDto | null;
    });

    // ████ _play_current_turn_seat_id SIGNAL ███████████████████████████████████████████
    public readonly play_claim_target_seat = computed<number[]>(() => {
        const claim = this.play_claim();
        if (!claim) return [];
        if (claim.target_seat && claim.target_seat.length > 0) {
            return claim.target_seat;
        }
        const fromSeat = claim.from_seat;
        const seats = this.play()?.seats;
        if (seats && typeof seats === 'object') {
            const seatKeys = Array.isArray(seats) ? seats.map((s: any) => s.id) : Object.keys(seats).map(k => Number(k));
            return seatKeys.filter((id: number) => id !== fromSeat);
        }
        return [];
    });

    // ████ _play_current_turn_seat_id SIGNAL ███████████████████████████████████████████
    public readonly play_claim_submissions = computed<Record<number, boolean>>(() => {
        const claim = this.play_claim();
        if (!claim) return {};
        const res: Record<number, boolean> = {};
        if (claim.submissions) {
            Object.assign(res, claim.submissions);
        }
        if (claim.intents && Array.isArray(claim.intents)) {
            for (const intent of claim.intents as any[]) {
                /* OLDCODE
                if (intent.seat_id) res[intent.seat_id] = true;
                if (intent.u_id) res[intent.u_id] = true;
                OLDCODE */
                /* NEWCODE: support gseat_id as well as seat_id / u_id */
                const intentSeatId = intent?.gseat_id ?? intent?.seat_id;
                if (intentSeatId) res[intentSeatId] = true;
                if (intent?.u_id) res[intent.u_id] = true;
            }
        }
        return res;
    });

    // ████ _play_current_turn_u_id SIGNAL ███████████████████████████████████████████
    // delete this below comment once you done
    // this is not edfined at this moment you need to add in _play
    // before it was in _game but as its changing now its in _play
    /* OLDCODE
    private readonly play_current_turn_u_id = computed<number>(() => {
    OLDCODE */

    public readonly play_current_turn_u_id = computed<number>(() => {

        return this.play().current_turn_u_id;
    });


    // ████ play_phase SIGNAL ███████████████████████████████████████████
    public readonly play_phase = computed<GamePhaseEnum | undefined>(() => {
        const phase = this.play()?.phase as any;
        if (typeof phase === 'number' || typeof phase === 'string') {
            if (phase === 1 || phase === '1' || phase === 'LOBBY') return GamePhaseEnum.LOBBY;
            if (phase === 2 || phase === '2' || phase === 'PASSING') return GamePhaseEnum.PASSING;
            if (phase === 3 || phase === '3' || phase === 'PLAYING') return GamePhaseEnum.PLAYING;
            if (phase === 4 || phase === '4' || phase === 'CLAIM') return GamePhaseEnum.CLAIM;
            if (phase === 5 || phase === '5' || phase === 'FINISHED') return GamePhaseEnum.FINISHED;
        }
        return phase;
    });

    // ████ play_finished_reason SIGNAL ███████████████████████████████████████████
    public readonly play_finished_reason = computed<string | undefined>(() => {
        return this.play()?.finished_reason as string;
    });

    // ████ play_winner_seat_ids SIGNAL ███████████████████████████████████████████
    public readonly play_winner_seat_ids = computed<number[] | undefined>(() => {
        return this.play()?.winner_seat_ids as number[] | undefined;
    });


    // ████ play_winning_hands SIGNAL ███████████████████████████████████████████
    public readonly play_winning_hands = computed<any[] | undefined>(() => {
        return this.play()?.winning_hands as any[] | undefined;
    });


    // ████ play_last_joker_exchange SIGNAL ██████████████████████████████████████
    public readonly play_last_joker_exchange = computed<any | undefined>(() => {
        return (this.play() as any)?.last_joker_exchange;
    });


    // ████ play_joker_exchanges SIGNAL ███████████████████████████████████████████
    public readonly play_joker_exchanges = computed<any[] | undefined>(() => {
        return (this.play() as any)?.joker_exchanges;
    });

    // ████ play_joker_exchange_seq SIGNAL ████████████████████████████████████████
    public readonly play_joker_exchange_seq = computed<number | undefined>(() => {
        return (this.play() as any)?.joker_exchange_seq;
    });


    // add public for all computed

    // ████ play_turn_stage SIGNAL ███████████████████████████████████████████
    public readonly play_turn_stage = computed<GameTurnStageEnum | undefined>(() => {
        const stage = this.play()?.turn_stage as any;
        if (typeof stage === 'number' || typeof stage === 'string') {
            if (stage === 1 || stage === '1') return GameTurnStageEnum.NEED_PICK;
            if (stage === 2 || stage === '2') return GameTurnStageEnum.NEED_DISCARD;
            if (stage === 3 || stage === '3') return GameTurnStageEnum.NEED_EXPOSURE;
        }
        return stage;
    });

    // ████ canDiscard SIGNAL ███████████████████████████████████████████
    /* OLDCODE
    public readonly canDiscard = computed(() => {
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        //const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD || stage === 2 || stage === 'NEED_DISCARD' || stage === GameTurnStageEnum.NEED_EXPOSURE || stage === 3 || stage === 'NEED_EXPOSURE';
        const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD || stage === GameTurnStageEnum.NEED_EXPOSURE;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING || this.play_phase() === ("EXPOSURE_CREATE" as any);

        return isMyTurn && needsDiscard && isPlayingPhase;
    });
    OLDCODE */
    /* OLDCODE
    // Only allow discard when stage is strictly NEED_DISCARD. Discard is forbidden during NEED_EXPOSURE.
    public readonly canDiscard = computed(() => {
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsDiscard && isPlayingPhase;
    });
    OLDCODE */

    // Allow discard during NEED_DISCARD and NEED_EXPOSURE (Phaser's snapTileToDiscard validates that exposure has >= 3 tiles before accepting)
    public readonly canDiscard = computed(() => {
        /* NEWCODE: a dead rack cannot discard */
        if (this.personal_seat_rack_first_is_dead()) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsDiscard = stage === GameTurnStageEnum.NEED_DISCARD || stage === GameTurnStageEnum.NEED_EXPOSURE;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsDiscard && isPlayingPhase;
    });


    // ████ canPickTile SIGNAL ███████████████████████████████████████████
    public readonly canPickTile = computed(() => {
        /* NEWCODE: a dead rack or open claim window cannot pick from the wall */
        if (this.personal_seat_rack_first_is_dead()) return false;
        if (this.play_claim() != null) return false;
        const isMyTurn = this.play_current_turn_seat_id() === this.personal_seat_id();
        const stage = this.play_turn_stage();
        const needsPick = stage === GameTurnStageEnum.NEED_PICK;
        const isPlayingPhase = this.play_phase() === GamePhaseEnum.PLAYING;

        return isMyTurn && needsPick && isPlayingPhase;
    });

    // ████ _play_wall_count SIGNAL ███████████████████████████████████████████
    public readonly play_round_count = signal<number>(1);

    public readonly play_action_error = signal<GameActionErrorPayload | null>(null);
    public readonly ws_connection_state = signal<GameWsConnectionState>('idle');
    public readonly is_ws_connected = computed<boolean>(() => this.ws_connection_state() === 'connected');
    public readonly is_ws_resyncing = signal<boolean>(false);
    public readonly pending_ws_action = signal<PendingWsAction | null>(null);
    // NEWCODE
    private readonly _pendingJoinRequests = signal<Array<{ game_id: number; keyid: string; requester_u_id: number; requester_name: string }>>([]);
    public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();

    // NEWCODE: 5-minute inactive player alert & self-removal state
    private readonly _inactivePlayerAlert = signal<GameStatePlayerInactiveAlertOutputDto | null>(null);
    public readonly inactivePlayerAlert = this._inactivePlayerAlert.asReadonly();

    private readonly _removedFromGame = signal<GameStatePlayerRemovedOutputDto | null>(null);
    public readonly removedFromGame = this._removedFromGame.asReadonly();

    /* NEWCODE: multi-device draft Charleston selection synced from other sockets */
    private readonly _remoteDraftCharlestonSelection = signal<{ tileIds: number[]; seq: number } | null>(null);
    public readonly remoteDraftCharlestonSelection = this._remoteDraftCharlestonSelection.asReadonly();
    private draftCharlestonSyncSeq = 0;
    /* NEWCODE */

    // NEWCODE: seat_id -> { u_id, user, user_disconnected } synced from WS_PUB_GAME_PLAYER_JOIN / DISCONNECT
    private readonly _seatUsersBySeatId = signal<Record<number, { u_id?: number; user?: any; user_disconnected?: boolean }>>({});
    public readonly seat_users_by_seat_id = this._seatUsersBySeatId.asReadonly();

    public readonly play_wall_count = computed<number>(() => {
        return this.play().wall_count;
    });

    // ████ play_discards_tiles SIGNAL ███████████████████████████████████████████
    public readonly play_discards_tiles = computed<GameTileEntityGSDto[]>(() => {
        const seatsObj = this.play_seats();
        const allTiles = this.game_all_tiles();
        if (seatsObj) {
            const discardSeat = Object.values(seatsObj).find((s: any) => s.gseattype_id === 6);
            if (discardSeat && discardSeat.racks) {
                const rackId = GameRackIDEnumAddon.RACK_FIRST;
                const rack = discardSeat.racks[rackId] || discardSeat.racks[1];
                if (rack) {
                    let rackTiles: any[] = [];
                    if (rack.hand && rack.hand_order && Array.isArray(rack.hand_order) && rack.hand_order.length > 0) {
                        rackTiles = rack.hand_order
                            .map((tileId: number) => rack.hand[tileId])
                            .filter((t: any) => !!t);
                    } else if (rack.hand) {
                        rackTiles = Object.values(rack.hand).sort((a: any, b: any) => {
                            const timeA = a.updated ? new Date(a.updated).getTime() : 0;
                            const timeB = b.updated ? new Date(b.updated).getTime() : 0;
                            return timeA - timeB;
                        });
                    }

                    return rackTiles.map((t: any) => {
                        const fullDef = allTiles[t.tile_id] || {};
                        return { ...fullDef, ...t };
                    });
                }
            }
        }
        return this.play()?.discards_tiles || [];
    });

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

    // ████ play_pass_count SIGNAL ███████████████████████████████████████████
    public readonly play_pass_count = computed<number | undefined>(() => {

        return this.play()?.pass?.count;
    });

    public readonly play_pass_direction = computed<GamePhaseSecondRoundDirectionEnum | GamePhaseFirstRoundDirectionEnum | undefined>(() => {
        const direction = this.play()?.pass?.direction as any;
        if (typeof direction === 'number') {
            const stage = this.play_pass_stage();
            console.log('play_pass_direction', stage)
            if (stage === GameCharlestoneStageEnum.SECOND_DECISION) {
                return undefined;
            } /* else if (stage === GameCharlestoneStageEnum.COURTESY) {
                return GamePhaseFirstRoundDirectionEnum.ACROSS;
            } else if (stage === GameCharlestoneStageEnum.SECOND) {
                if (direction === 0) return GamePhaseSecondRoundDirectionEnum.LEFT;
                if (direction === 1) return GamePhaseSecondRoundDirectionEnum.ACROSS;
                if (direction === 2) return GamePhaseSecondRoundDirectionEnum.RIGHT;
            } */ else {
                if (direction === 0) return GamePhaseFirstRoundDirectionEnum.RIGHT;
                if (direction === 1) return GamePhaseFirstRoundDirectionEnum.ACROSS;
                if (direction === 2) return GamePhaseFirstRoundDirectionEnum.LEFT;
            }
        }
        return direction;
    });
    // ████ play_pass_round SIGNAL ███████████████████████████████████████████
    public readonly play_pass_round = computed<number | undefined>(() => {
        return this.play()?.pass?.round;
    });

    // NEWCODE: seat IDs that have already submitted in the current Charleston round
    public readonly play_pass_submitted_seat_ids = computed<number[]>(() => {
        const ids = this.play()?.pass?.submitted_seat_ids;
        return Array.isArray(ids) ? ids.map(Number) : [];
    });

    // NEWCODE: number of currently connected real human seats
    public readonly connected_human_count = computed<number>(() => {
        const seatsObj = this.play_seats();
        if (!seatsObj) return 1;
        return Object.values(seatsObj).filter((s: any) => s?.u_id != null && s?.user_disconnected == null).length;
    });

    // NEWCODE: true when 2+ humans are playing and this player already submitted for the current round
    public readonly is_waiting_other_humans_pass = computed<boolean>(() => {
        if (this.connected_human_count() <= 1) return false;
        const mySeatId = this.personal_seat_id();
        if (mySeatId == null) return false;
        return this.play_pass_submitted_seat_ids().includes(mySeatId);
    });

    // ████ play_pass_stage SIGNAL ███████████████████████████████████████████
    public readonly play_pass_stage = computed<GameCharlestoneStageEnum | undefined>(() => {
        const stage = this.play()?.pass?.stage as any;
        if (typeof stage === 'number') {
            if (stage === 0) return GameCharlestoneStageEnum.FIRST;
            if (stage === 1) return GameCharlestoneStageEnum.SECOND_DECISION;
            if (stage === 2) return GameCharlestoneStageEnum.SECOND;
            if (stage === 3) return GameCharlestoneStageEnum.COURTESY;
        }
        return stage;
    });

    // ████ charlestonState SIGNAL ███████████████████████████████████████████
    public readonly charlestonState = computed(() => {
        console.log("charlestonState", {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            count: this.play_pass_count() // Usually used to check blind pass logic
        });

        const phase = this.play_phase();
        if (phase !== GamePhaseEnum.PASSING) {
            return null; // Not in Charleston
        }

        // NEWCODE: map submitted seat IDs to TableSeat ('bottom' | 'right' | 'top' | 'left') for Phaser
        const posBySeatId = this.seat_position_by_gseat_id();
        const submittedTableSeats = this.play_pass_submitted_seat_ids()
            .map((seatId) => posBySeatId(seatId))
            .filter((pos): pos is 'bottom' | 'right' | 'top' | 'left' => pos !== null);

        /* OLDCODE
        const rawSeatCounts = (this.play()?.pass as any)?.submitted_seat_counts as Record<string, number> | undefined;
        const submittedTableSeatCounts: Partial<Record<'bottom' | 'right' | 'top' | 'left', number>> = {};
        if (rawSeatCounts && typeof rawSeatCounts === 'object') {
            for (const [seatIdStr, count] of Object.entries(rawSeatCounts)) {
                const pos = posBySeatId(Number(seatIdStr));
                if (pos) submittedTableSeatCounts[pos] = Number(count);
            }
        }
        OLDCODE */
        /* NEWCODE: map per-seat submitted tile counts (0-3) from play.pass.submitted_seat_counts (with personal_pass_submissions fallback) */
        const rawSeatCounts = this.play()?.pass?.submitted_seat_counts;
        const submittedTableSeatCounts: Partial<Record<'bottom' | 'right' | 'top' | 'left', number>> = {};
        if (rawSeatCounts && typeof rawSeatCounts === 'object') {
            for (const [seatIdStr, count] of Object.entries(rawSeatCounts)) {
                const pos = posBySeatId(Number(seatIdStr));
                if (pos && typeof count === 'number') {
                    submittedTableSeatCounts[pos] = Number(count);
                }
            }
        }
        const submissions = this.personal_pass_submissions();
        for (const seatId of this.play_pass_submitted_seat_ids()) {
            const pos = posBySeatId(seatId);
            if (!pos || typeof submittedTableSeatCounts[pos] === 'number') continue;
            const seatTiles = submissions?.[seatId];
            if (Array.isArray(seatTiles)) {
                submittedTableSeatCounts[pos] = seatTiles.length;
            }
        }
        /* NEWCODE */

        return {
            round: this.play_pass_round(),
            stage: this.play_pass_stage(),
            direction: this.play_pass_direction(),
            // OLDCODE
            // count: this.play_pass_count() // Usually used to check blind pass logic
            // NEWCODE
            count: this.play_pass_count(), // Usually used to check blind pass logic
            submitted_seat_ids: this.play_pass_submitted_seat_ids(),
            // NEWCODE
            submitted_table_seats: submittedTableSeats,
            submitted_table_seat_counts: submittedTableSeatCounts,
            is_waiting_other_humans_pass: this.is_waiting_other_humans_pass(),
        };
    });

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    // ████ _play_claim_from_seat SIGNAL ███████████████████████████████████████████
    public readonly play_claim_from_seat = computed<number | undefined | null>(() => {
        return this.play()?.claim?.from_seat;
    });

    // ████ _play_claim_tile SIGNAL ███████████████████████████████████████████
    public readonly play_claim_tile = computed<GameTileEntityGSDto | undefined | null>(() => {
        return this.play()?.claim?.tile;
    });

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    // ████ submit_claim SIGNAL ███████████████████████████████████████████
    public readonly active_claim = computed(() => {
        const claimObj = this.play()?.claim;
        if (claimObj && claimObj.u_id === this.personal_seat_u_id()) {
            return claimObj;
        }
        return null;
    });
    // ████ active_table_position SIGNAL ███████████████████████████████████████████
    public readonly active_table_position = computed<'bottom' | 'right' | 'top' | 'left' | null>(() => {
        const currentSeatId = this.play_current_turn_seat_id();
        if (!currentSeatId) return null;

        const seats = this.ordered_seats();
        const activeIndex = seats.findIndex(seat => seat.id === currentSeatId);
        if (activeIndex === -1) return null;

        const mapping = this.seat_mapping();
        for (const [position, index] of Object.entries(mapping)) {
            if (index === activeIndex) {
                return position as 'bottom' | 'right' | 'top' | 'left';
            }
        }

        return null;
    });

    // ████ seat_position_by_gseat_id SIGNAL ███████████████████████████████████████████
    public readonly seat_position_by_gseat_id = computed<(seatId: number) => 'bottom' | 'right' | 'top' | 'left' | null>(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        return (seatId: number) => {
            const index = seats.findIndex(seat => seat.id === seatId);
            if (index === -1) return null;
            for (const [position, mappedIndex] of Object.entries(mapping)) {
                if (mappedIndex === index) {
                    return position as 'bottom' | 'right' | 'top' | 'left';
                }
            }
            return null;
        };
    });

    // ████ all_seat_exposures SIGNAL ███████████████████████████████████████████
    public readonly all_seat_exposures = computed(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        const isWallGame = this.play_finished_reason() === "WALL_EMPTY";

        const result = { bottom: [], right: [], top: [], left: [] } as any;

        const getExposures = (seat: any, isOpponent: boolean) => {
            const melds = [...(seat?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.exposures_meld || [])];
            if (isWallGame && isOpponent && seat?.racks) {
                const rack = seat.racks[GameRackIDEnumAddon.RACK_FIRST] || seat.racks[1];
                if (rack?.hand) {
                    const tileIds = rack.hand_order?.length
                        ? rack.hand_order
                        : Object.keys(rack.hand).map(Number);
                    if (tileIds.length > 0) {
                        /* OLDCODE
                        melds.push({ tiles: tileIds.map((id: number) => ({ tile_id: id })) });
                        OLDCODE */

                        melds.push({ tiles: tileIds.map((id: number) => ({ tile_id: id })), isWallGameReveal: true });

                    }
                }
            }
            return melds;
        };

        if (seats[mapping.bottom]) result.bottom = getExposures(seats[mapping.bottom], false);
        if (seats[mapping.right]) result.right = getExposures(seats[mapping.right], true);
        if (seats[mapping.top]) result.top = getExposures(seats[mapping.top], true);
        if (seats[mapping.left]) result.left = getExposures(seats[mapping.left], true);

        return result;
    });



    // ████ all_seat_rack_hands SIGNAL (DEBUG ONLY) ██████████████████████████████████
    // Returns hand tiles for each seat (bottom, right, top, left) when in debug mode
    public readonly all_seat_rack_hands = computed(() => {
        const result = { bottom: [] as any[], right: [] as any[], top: [] as any[], left: [] as any[] };
        /* OLDCODE
        if (!environment.DEBUG) {
            return result;
        }
        OLDCODE */
        /* OLDCODE
        if (!environment.DEBUG && this.game_botlvl_id() !== BotLevelModeEnum.TEACHER) {
            return result;
        }
        OLDCODE */
        /* NEWCODE */
        if (!environment.DEBUG && !this.is_teacher_mode()) {
            return result;
        }
        /* NEWCODE */

        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();
        const allTiles = this.game_all_tiles();

        // Helper to extract hand tiles in correct order
        const getRackHand = (seat: any): any[] => {
            if (!seat || !seat.racks) return [];
            const rack = seat.racks[GameRackIDEnumAddon.RACK_FIRST] || seat.racks[1];
            if (!rack || !rack.hand) return [];

            let tileList: any[] = [];
            // If hand_order array exists, use that order
            if (rack.hand_order && Array.isArray(rack.hand_order) && rack.hand_order.length > 0) {
                tileList = rack.hand_order
                    .map((id: number) => rack.hand[id])
                    .filter((t: any) => !!t);
            } else {
                // Otherwise take all hand tiles
                tileList = Object.values(rack.hand);
            }

            // Fill full tile details (code, name, image) from allTiles
            return tileList.map((t: any) => {
                const fullDef = allTiles[t.tile_id] || {};
                return { ...fullDef, ...t };
            });
        };

        // Also check development state as fallback if play state did not have opponent hands
        const dev = this.development_with_actual_tiles();
        const devSeats = dev?.seats;

        const getHandForSeatIndex = (seatIndex: number): any[] => {
            const seat = seats[seatIndex];
            let hand = getRackHand(seat);
            if (hand.length === 0 && devSeats && seat) {
                const devSeat = devSeats[seat.id] || devSeats[String(seat.id)];
                hand = getRackHand(devSeat);
            }
            return hand;
        };

        if (seats[mapping.bottom]) result.bottom = getHandForSeatIndex(mapping.bottom);
        if (seats[mapping.right]) result.right = getHandForSeatIndex(mapping.right);
        if (seats[mapping.top]) result.top = getHandForSeatIndex(mapping.top);
        if (seats[mapping.left]) result.left = getHandForSeatIndex(mapping.left);

        return result;
    });


    // ████ all_seat_dead_states SIGNAL ███████████████████████████████████████████
    public readonly all_seat_dead_states = computed(() => {
        const seats = this.ordered_seats();
        const mapping = this.seat_mapping();

        const result = { bottom: false, right: false, top: false, left: false };

        const getIsDead = (seat: any) => {
            return seat?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.is_dead ?? false;
        };

        if (seats[mapping.bottom]) result.bottom = getIsDead(seats[mapping.bottom]);
        if (seats[mapping.right]) result.right = getIsDead(seats[mapping.right]);
        if (seats[mapping.top]) result.top = getIsDead(seats[mapping.top]);
        if (seats[mapping.left]) result.left = getIsDead(seats[mapping.left]);

        return result;
    });

    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬


    // ████ play_seats SIGNAL ███████████████████████████████████████████
    public readonly play_seats = computed<Record<number, any>>(() => { // need to replace any with GameSeatEntityGSDto - as GameSeatEntityGSDto is not found in bfw add new
        return this.play().seats;
    });

    public get_play_seat(id: number): any {
        return this.play_seats()[id];
    }

    // NEWCODE: only player seats (P1..P4) belong in the table rotation ring; exclude WL (5) & DA (6)
    private readonly playerSeatTypeIds = new Set<number>([
        GameSeatTypeEnumAddon.P1,
        GameSeatTypeEnumAddon.P2,
        GameSeatTypeEnumAddon.P3,
        GameSeatTypeEnumAddon.P4,
    ]);

    // ████ ordered_seats SIGNAL ███████████████████████████████████████████
    public readonly ordered_seats = computed<any[]>(() => {
        const seatsObj = this.play_seats();
        if (!seatsObj) return [];
        /* OLDCODE
        return Object.values(seatsObj).sort((a: any, b: any) => {
            return (a.gseattype_id || 0) - (b.gseattype_id || 0);
        });
        OLDCODE */

        return Object.values(seatsObj)
            .filter((seat: any) => this.playerSeatTypeIds.has(Number(seat?.gseattype_id)))
            .sort((a: any, b: any) => (a.gseattype_id || 0) - (b.gseattype_id || 0));

    });

    // ████ personal_seat_index SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_index = computed<number>(() => {
        /* OLDCODE
        const myUid = this.personal_seat_u_id();
        const seats = this.ordered_seats();
        return seats.findIndex(seat => seat.u_id === myUid);
        OLDCODE */
        /* NEWCODE: match by seat.id first (always present in personal.seats), then u_id */
        const mySeatId = this.personal_seat_id();
        const myUid = this.personal_seat_u_id();
        const seats = this.ordered_seats();
        return seats.findIndex((seat) =>
            (mySeatId != null && seat.id === mySeatId) ||
            (myUid != null && seat.u_id === myUid),
        );

    });

    // ████ seat_mapping SIGNAL ███████████████████████████████████████████
    public readonly seat_mapping = computed<{ bottom: number; right: number; top: number; left: number }>(() => {
        const pIndex = this.personal_seat_index();
        const seats = this.ordered_seats();
        const total = seats.length; // Usually 4

        // If local player isn't seated (e.g. spectator), default to 0,1,2,3
        if (pIndex === -1 || total === 0) {
            return { bottom: 0, right: 1, top: 2, left: 3 };
        }

        return {
            bottom: pIndex,
            right: (pIndex + 1) % total,
            top: (pIndex + 2) % total,
            left: (pIndex + 3) % total,
        };
    });



    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬

    // ████ personal_pass SIGNAL ███████████████████████████████████████████
    public readonly personal_pass = computed<GamePersonalPassOutputGSDto | undefined>(() => { // need to replace any with GameSeatEntityGSDto - as GameSeatEntityGSDto is not found in bfw add new
        return this.personal()?.pass as GamePersonalPassOutputGSDto | undefined;
    });

    // ████ personal_pass.submissions SIGNAL ███████████████████████████████████████████
    public readonly personal_pass_submissions = computed<Record<number, number[]>>(() => {
        // need to replace any with GameSeatEntityGSDto - as GameSeatEntityGSDto is not found in bfw add new
        return (this.personal_pass()?.submissions as Record<number, number[]>) || {};
    });


    public get_personal_pass_submissions_seat(id: number): number[] | undefined { // replace any with GameSeatEntityGSDto after adding in bfw
        return this.personal_pass_submissions()[id];
    }

    /* NEWCODE: server-stored draft pass tile IDs for reload / late-join restore */
    public readonly personal_pass_draft_selections = computed<number[]>(() => {
        const mySeatId = this.personal_seat_id();
        if (mySeatId == null) return [];
        const raw = this.personal_pass()?.draft_selections?.[mySeatId];
        return Array.isArray(raw) ? raw.map(Number).filter((id) => Number.isFinite(id)) : [];
    });
    /* NEWCODE */

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    // ████ personal_pass.second_votes SIGNAL ███████████████████████████████████████████
    public readonly personal_pass_second_votes = computed<Record<string, boolean>>(() => { // need to replace any with GameSeatEntityGSDto - as GameSeatEntityGSDto is not found in bfw add new
        return (this.personal_pass()?.second_votes as Record<string, boolean>) || {};
    });


    public get_personal_pass_second_votes(seat_id: number): boolean | undefined { // replace any with GameSeatEntityGSDto after adding in bfw
        return this.personal_pass_second_votes()[seat_id];
    }

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    public readonly personal_claim = computed<GamePersonalClaimOutputGSDto | undefined>(() => {
        return this.personal()?.claim;
    });

    // ████ personal_claim.target_seat SIGNAL ███████████████████████████████████████████
    public readonly personal_claim_target_seat = computed<number[] | undefined>(() => {
        /* OLDCODE
        return this.personal_claim()?.target_seat;
        OLDCODE */
        /* NEWCODE */
        return this.personal_claim()?.target_seat ?? undefined;
        /* NEWCODE */
    });


    public get_personal_claim_target_seat(): number[] | undefined {
        return this.personal_claim_target_seat();
    }

    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    // ████ personal_claim.submission SIGNAL ███████████████████████████████████████████
    public readonly personal_claim_submission = computed<Record<number, boolean>>(() => {
        return this.personal_claim()?.submissions || {};
    });


    public get_personal_claim_submission_seat(seat_id: number): boolean | undefined {
        return this.personal_claim_submission()[seat_id];
    }


    // - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
    // ████ personal_seat_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_id = computed<number>(() => {
        /* OLDCODE
        const seats = this.personal()?.seats;
        if (seats === undefined) return 0;
        const keys = Object.keys(seats);
        // this is new planning so need to add these keys in object
        return Number(keys[0]);
        OLDCODE */
        /* NEWCODE: match the authenticated user's seat instead of assuming Object.keys(seats)[0] */
        const authUid = Number(this.ctxp.state.user_id);
        const personalSeats = this.personal()?.seats as Record<string, any> | undefined;
        if (personalSeats) {
            if (Number.isFinite(authUid) && authUid > 0) {
                const matched = Object.values(personalSeats).find((s: any) => Number(s?.u_id) === authUid);
                if (matched?.id != null) return Number(matched.id);
            }
            const firstKey = Object.keys(personalSeats)[0];
            if (firstKey !== undefined) return Number(firstKey);
        }

        if (Number.isFinite(authUid) && authUid > 0) {
            const playSeat = Object.values(this.play_seats() ?? {}).find((s: any) => Number(s?.u_id) === authUid);
            if (playSeat?.id != null) return Number(playSeat.id);
        }
        return 0;

    });

    // ████ personal_seats SIGNAL ███████████████████████████████████████████
    public readonly personal_seat = computed<GamePersonalSeatEntityGSDto | undefined>(() => {
        // this is new planning so need to add these keys in object
        return this.personal()?.seats?.[this.personal_seat_id()];
    });


    // ████ personal_seat_u_id SIGNAL ███████████████████████████████████████████
    public readonly personal_seat_u_id = computed<number>(() => {
        /* OLDCODE
        // this is new planning so need to add these keys in object
        return this.personal_seat()?.u_id ?? 0;
        OLDCODE */

        const authUid = Number(this.ctxp.state.user_id);
        if (Number.isFinite(authUid) && authUid > 0) return authUid;
        return this.personal_seat()?.u_id ?? 0;

    });

    // ████ personal_seat_rack_first_rack_id SIGNAL ███████████████████████████████
    public readonly personal_seat_rack_first_rack_id = computed<GameRackIDEnum>(() => {
        return GameRackIDEnumAddon[GameRackIDEnum.RACK_FIRST as keyof typeof GameRackIDEnumAddon] as unknown as GameRackIDEnum;
        //return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.rack_id ?? GameRackIDEnumAddon.RACK_FIRST;
    });

    // ████ personal_seat_racks SIGNAL ███████████████████████████████████████████
    // first: is_mahjong
    /* OLDCODE
    private personal_seat_rack_first_is_mahjong = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_first_is_mahjong = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.is_mahjong ?? false;
    });



    // first: is_locked
    /* OLDCODE
    private personal_seat_rack_first_is_locked = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_first_is_locked = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.is_locked ?? false;
    });



    // first: is_dead
    /* OLDCODE
    private personal_seat_rack_first_is_dead = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_first_is_dead = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.is_dead ?? false;
    });



    // first: dead_info
    /* OLDCODE
    private personal_seat_rack_first_dead_info = computed<GameRackDeadInfoGSOutputDto | undefined | null>(() => {
    OLDCODE */

    public readonly personal_seat_rack_first_dead_info = computed<GameRackDeadInfoGSOutputDto | undefined | null>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.dead_info || null;
    });


    public readonly personal_seat_dead_note = computed<string | undefined>(() => {
        const firstNote = this.personal_seat_rack_first_dead_info()?.note;
        if (firstNote) return firstNote;
        const secondNote = this.personal_seat_rack_second_dead_info()?.note;
        return secondNote || undefined;
    });




    // first: hand
    public readonly personal_seat_rack_first_hand = computed<Record<number, GameTileEntityGSDto>>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.hand ?? {};
    });





    // first: hand_order
    public readonly personal_seat_rack_first_hand_order = computed<number[]>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.hand_order ?? [];
    });



    // first: exposures_meld
    public readonly personal_seat_rack_first_exposures_meld = computed<GameRackExposuresMeldEntityGSDto[]>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_FIRST]?.exposures_meld ?? [];
    });





    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ second Rack SIGNAL ███████████████████████████████████████████
    // second: second_is_mahjong
    /* OLDCODE
    private personal_seat_rack_second_is_mahjong = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_second_is_mahjong = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.is_mahjong ?? false;
    });



    // second: is_locked
    /* OLDCODE
    private personal_seat_rack_second_is_locked = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_second_is_locked = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.is_locked ?? false;
    });



    // second: is_dead
    /* OLDCODE
    private personal_seat_rack_second_is_dead = computed<boolean>(() => {
    OLDCODE */

    public readonly personal_seat_rack_second_is_dead = computed<boolean>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.is_dead ?? false;
    });



    // second: dead_info
    /* OLDCODE
    private personal_seat_rack_second_dead_info = computed<GameRackDeadInfoGSOutputDto | undefined | null>(() => {
    OLDCODE */

    public readonly personal_seat_rack_second_dead_info = computed<GameRackDeadInfoGSOutputDto | undefined | null>(() => {

        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.dead_info || null;
    });



    // second: hand
    public readonly personal_seat_rack_second_hand = computed<Record<number, GameTileEntityGSDto>>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.hand ?? {};
    });





    // second: hand_order
    // TODO: I think we have to remove this because that can be handle from the specific seat tile there is already field for order.
    public readonly personal_seat_rack_second_hand_order = computed<number[]>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.hand_order ?? [];
    });



    // second: exposures_meld
    public readonly personal_seat_rack_second_exposures_meld = computed<GameRackExposuresMeldEntityGSDto[]>(() => {
        return this.personal_seat()?.racks?.[GameRackIDEnumAddon.RACK_SECOND]?.exposures_meld ?? [];
    });

    /* OLDCODE
    // Raw hand suggestions list received from backend
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        return this.personal()?.hand_suggestions ?? null;
    });

    // Hint cycle mode: 0 = Off, 1 = Show Hand 1, 2 = Show Hand 2
    private readonly _hintCycleMode = signal<number>(0);
    public readonly hint_cycle_mode = this._hintCycleMode.asReadonly();

    // The currently active hand suggestion based on click count
    public readonly active_hint_suggestion = computed<GameHandSuggestionItemOutputDto | null>(() => {
        const mode = this.hint_cycle_mode();
        if (mode === 0) return null;

        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        if (suggestions.length === 0) return null;

        // Mode 1 picks index 0 (best hand), Mode 2 picks index 1 (alternative hand)
        const targetIndex = mode - 1;
        return suggestions[targetIndex] ?? suggestions[0] ?? null;
    });

    // List of tile IDs in the rack that should be highlighted in yellow
    public readonly active_highlight_tile_ids = computed<number[]>(() => {
        return this.active_hint_suggestion()?.highlight_tile_ids ?? [];
    });

    // Switch to next hint on click: 0 -> 1 -> 2 -> 0
    public cycleHintMode(): void {
        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        if (suggestions.length === 0) {
            this._hintCycleMode.set(0);
            return;
        }

        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
    }

    // Turn off hints (called on 3rd click, or when player picks, discards, or sorts)
    public clearHintMode(): void {
        if (this._hintCycleMode() !== 0) {
            this._hintCycleMode.set(0);
        }
    }
    OLDCODE */

    /* OLDCODE
    // Raw hand suggestions list received from backend (checks nested payload if needed)
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        const p = this.personal();
        return p?.hand_suggestions ?? (p as any)?.data?.hand_suggestions ?? (p as any)?.personal?.hand_suggestions ?? null;
    });
    OLDCODE */

    /* OLDCODE
    // Local override for instant UI feedback while DB update finishes
    private readonly _autoPickOverride = signal<boolean | null>(null);
    OLDCODE */

    // Confirmed session override after userGamePreferences.update succeeds (prevents stale WS personal broadcasts from reverting)
    private readonly _autoPickOverride = signal<boolean | null>(null);


    public readonly personal_user_preferences = computed<UserGamePreferencesEntityGSDto | undefined>(() => {
        return this.personal()?.user_preferences;
    });

    // NEWCODE: uploaded rule card URLs read directly from personal.user_preferences (no extra API call)
    /* OLDCODE
    private readonly _ruleCardUrls = signal<string[]>([]);
    public readonly rule_card_urls = this._ruleCardUrls.asReadonly();
    private ruleCardUrlsLoadedForKey: string | null = null;

    public async loadRuleCardUrls(force = false): Promise<string[]> {
        const prefs = this.personal_user_preferences();
        const uid = this.personal_seat_u_id() || Number(this.ctxp.state.user_id ?? 0);
        const cacheKey = prefs?.id ? `id:${prefs.id}` : uid ? `uid:${uid}` : null;
        if (!cacheKey) return [];
        if (!force && this.ruleCardUrlsLoadedForKey === cacheKey && this._ruleCardUrls().length > 0) {
            return this._ruleCardUrls();
        }

        const where = prefs?.id
            ? [{ id: { equal: String(prefs.id) } }]
            : [{ u_id: { equal: String(uid) } }];

        try {
            const resp = await this.api.sdk.graphql.userGamePreferences.find({
                selection: {
                    rows: {
                        id: true,
                        file_rule_card_a_url: { direct: true, secure: true, thumb: true },
                        file_rule_card_b_url: { direct: true, secure: true, thumb: true },
                        file_rule_card_c_url: { direct: true, secure: true, thumb: true },
                    },
                },
                filter: {
                    where,
                },
            });
            const row = resp.data?.rows?.[0];
            const urls = [
                row?.file_rule_card_a_url?.direct || row?.file_rule_card_a_url?.secure || null,
                row?.file_rule_card_b_url?.direct || row?.file_rule_card_b_url?.secure || null,
                row?.file_rule_card_c_url?.direct || row?.file_rule_card_c_url?.secure || null,
            ].filter((url): url is string => Boolean(url));

            this.ruleCardUrlsLoadedForKey = cacheKey;
            this._ruleCardUrls.set(urls);
            return urls;
        } catch (error) {
            this.log.warn('[BMGameState] loadRuleCardUrls failed', error);
            return this._ruleCardUrls();
        }
    }
    OLDCODE */
    public readonly rule_card_urls = computed<string[]>(() => {
        const prefs = this.personal_user_preferences() as any;
        if (!prefs) return [];
        const extractUrl = (val: any): string | null => {
            if (!val) return null;
            if (typeof val === 'string') return val;
            return val.direct || val.secure || val.thumb || null;
        };
        return [
            extractUrl(prefs.file_rule_card_a_url ?? prefs.file_rule_card_a),
            extractUrl(prefs.file_rule_card_b_url ?? prefs.file_rule_card_b),
            extractUrl(prefs.file_rule_card_c_url ?? prefs.file_rule_card_c),
        ].filter((url): url is string => Boolean(url));
    });

    public async loadRuleCardUrls(_force = false): Promise<string[]> {
        return this.rule_card_urls();
    }
    // NEWCODE

    public readonly auto_pick_enabled = computed<boolean>(() => {
        const override = this._autoPickOverride();
        if (override !== null) return override;
        return Boolean(this.personal_user_preferences()?.auto_pick);
    });


    // Confirmed session override after userGamePreferences.update succeeds
    private readonly _soundOffOverride = signal<boolean | null>(null);

    public readonly game_audio_enabled = computed<boolean>(() => {
        const override = this._soundOffOverride();
        if (override !== null) return !override;
        return !Boolean(this.personal_user_preferences()?.sound_off);
    });



    private readonly _cachedHandSuggestions = signal<GameHandSuggestionsOutputDto | null>(null);

    // Raw hand suggestions list received from backend (preserves last non-empty suggestions across automatic updates)
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        /* NEWCODE: hints are disabled when more than 1 real human is playing */
        if (this.connected_human_count() > 1) return null;
        const p = this.personal();
        const live = p?.hand_suggestions ?? (p as any)?.data?.hand_suggestions ?? (p as any)?.personal?.hand_suggestions ?? null;
        if (live?.suggestions?.length) return live;
        return this._cachedHandSuggestions();
    });


    // Hint cycle mode: 0 = Off, 1 = Show Hand 1, 2 = Show Hand 2
    private readonly _hintCycleMode = signal<number>(0);
    public readonly hint_cycle_mode = this._hintCycleMode.asReadonly();

    /* OLDCODE
    // Shows warning tooltip if player clicks bulb in a game without hints enabled
    private readonly _hintUnavailable = signal<boolean>(false);
    public readonly hint_unavailable = this._hintUnavailable.asReadonly();
    private hintUnavailableTimer?: any;
    OLDCODE */

    // Explicit toggle state indicating whether a hint hand is currently open
    public readonly isHintOpen = computed<boolean>(() => {
        return this._hintCycleMode() > 0 && this.active_hint_suggestion() !== null;
    });


    // The currently active hand suggestion based on click count
    public readonly active_hint_suggestion = computed<GameHandSuggestionItemOutputDto | null>(() => {
        const mode = this.hint_cycle_mode();
        if (mode === 0) return null;

        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        if (suggestions.length === 0) return null;

        // Mode 1 picks index 0 (best hand), Mode 2 picks index 1 (alternative hand)
        const targetIndex = mode - 1;
        return suggestions[targetIndex] ?? suggestions[0] ?? null;
    });

    // List of tile IDs in the rack that should be highlighted in yellow
    public readonly active_highlight_tile_ids = computed<number[]>(() => {
        return this.active_hint_suggestion()?.highlight_tile_ids ?? [];
    });

    // Switch to next hint on click: 0 -> 1 -> 2 -> 0
    public cycleHintMode(): void {
        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        /* OLDCODE
        if (suggestions.length === 0) {
            console.warn('[HINT] No hand suggestions available for current game. Personal state:', this.personal());
            this._hintCycleMode.set(0);
            this._hintUnavailable.set(true);
            if (this.hintUnavailableTimer) clearTimeout(this.hintUnavailableTimer);
            this.hintUnavailableTimer = setTimeout(() => {
                this._hintUnavailable.set(false);
            }, 3500);
            return;
        }

        // Hints are available, clear warning and cycle to next hand
        this._hintUnavailable.set(false);
        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
        OLDCODE */

        // When hints are not available, keep hint off and show nothing in tooltip
        if (suggestions.length === 0) {
            this._hintCycleMode.set(0);
            return;
        }

        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);

    }

    // Turn off hints (called on close button, cycling off, or rack/game actions)
    public clearHintMode(): void {
        if (this._hintCycleMode() !== 0) {
            this._hintCycleMode.set(0);
        }
        /* OLDCODE
        if (this._hintUnavailable()) {
            this._hintUnavailable.set(false);
        }
        OLDCODE */
    }











    // ████ need to defice name  SIGNAL ███████████████████████████████████████████
    public readonly userTileStyleKeyid = signal<string>(this.defaultTileStyleKeyid());

    public setUserTileStyleKeyid(keyid: string): void {
        this.userTileStyleKeyid.set(keyid);
    }

    // ████ userTileStyle SIGNAL ███████████████████████████████████████████
    private readonly userTileStyle = computed<any>(() => { // change any with its type
        return this.getUserTileStyle();
    });

    public getUserTileStyle(): any { // change any with its type
        const style = this.tileStyle();

        if (!style[this.userTileStyleKeyid()])
            this.userTileStyleKeyid.set(this.defaultTileStyleKeyid());

        return style[this.userTileStyleKeyid()];
    }



    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    /* OLDCODE
    public readonly debugState = computed(() => ({

        /* game_id: this.game_id(),
        game_keyid: this.game_keyid(),
        game_mode: this.game_mode(),
        game_botlvl_id: this.game_botlvl_id(),
        play_current_turn_rack_id: this.play_current_turn_rack_id(),
        play_current_turn_seat_id: this.play_current_turn_seat_id(),
        play_current_turn_u_id: this.play_current_turn_u_id(),
        play_phase: this.play_phase(),
        play_turn_stage: this.play_turn_stage(),
        canDiscard: this.canDiscard(),
        canPickTile: this.canPickTile(),
        play_round_count: this.play_round_count(),
        play_action_error: this.play_action_error(),
        play_wall_count: this.play_wall_count(),
        play_discards_tiles: this.play_discards_tiles(),
        play_pass_count: this.play_pass_count(),
        play_pass_direction: this.play_pass_direction(),
        play_pass_round: this.play_pass_round(),
        play_pass_stage: this.play_pass_stage(),
        charlestonState: this.charlestonState(),
        play_claim_from_seat: this.play_claim_from_seat(),
        play_claim_tile: this.play_claim_tile(),
        active_claim: this.active_claim(),
        active_table_position: this.active_table_position(),
        seat_position_by_gseat_id: this.seat_position_by_gseat_id(),
        all_seat_exposures: this.all_seat_exposures(),
        all_seat_dead_states: this.all_seat_dead_states(),
        play_seats: this.play_seats(),
        ordered_seats: this.ordered_seats(),
        personal_seat_index: this.personal_seat_index(),
        seat_mapping: this.seat_mapping(),
        personal_pass: this.personal_pass(),
        personal_pass_submissions: this.personal_pass_submissions(),
        personal_pass_second_votes: this.personal_pass_second_votes(),
        personal_claim: this.personal_claim(),
        personal_claim_target_seat: this.personal_claim_target_seat(),
        personal_claim_submission: this.personal_claim_submission(),
        personal_seat_id: this.personal_seat_id(),
        personal_seat: this.personal_seat(),
        personal_seat_u_id: this.personal_seat_u_id(),
        personal_seat_rack_first_is_mahjong: this.personal_seat_rack_first_is_mahjong(),
        personal_seat_rack_first_is_locked: this.personal_seat_rack_first_is_locked(),
        personal_seat_rack_first_is_dead: this.personal_seat_rack_first_is_dead(),
        personal_seat_rack_first_dead_info: this.personal_seat_rack_first_dead_info(),
        personal_seat_rack_first_hand: this.personal_seat_rack_first_hand(),
        personal_seat_rack_first_hand_order: this.personal_seat_rack_first_hand_order(),
        personal_seat_rack_first_exposures_meld: this.personal_seat_rack_first_exposures_meld(),
        personal_seat_rack_second_is_mahjong: this.personal_seat_rack_second_is_mahjong(),
        personal_seat_rack_second_is_locked: this.personal_seat_rack_second_is_locked(),
        personal_seat_rack_second_is_dead: this.personal_seat_rack_second_is_dead(),
        personal_seat_rack_second_dead_info: this.personal_seat_rack_second_dead_info(),
        personal_seat_rack_second_hand: this.personal_seat_rack_second_hand(),
        personal_seat_rack_second_hand_order: this.personal_seat_rack_second_hand_order(),
        personal_seat_rack_second_exposures_meld: this.personal_seat_rack_second_exposures_meld(),
        _game: this._game(),
        _play: this._play(),
        _personal: this._personal(),
        development: this.development_with_actual_tiles(),
        tileStyle: this.tileStyle(),
        defaultTileStyleKeyid: this.defaultTileStyleKeyid(),
        game_all_tiles: this.game_all_tiles(),
        game_bot_profile: this.game_bot_profile(), * /

        //userTileStyleKeyid: this.userTileStyleKeyid(),
        //userTileStyle: this.userTileStyle(),
    }));
    OLDCODE */


    public readonly debugState = computed(() => ({
        game_id: this.game_id(),
        game_keyid: this.game_keyid(),
        game_mode: this.game_mode(),
        game_botlvl_id: this.game_botlvl_id(),
        play_current_turn_rack_id: this.play_current_turn_rack_id(),
        play_current_turn_seat_id: this.play_current_turn_seat_id(),
        play_current_turn_u_id: this.play_current_turn_u_id(),
        play_phase: this.play_phase(),
        play_turn_stage: this.play_turn_stage(),
        canDiscard: this.canDiscard(),
        canPickTile: this.canPickTile(),
        play_round_count: this.play_round_count(),
        play_action_error: this.play_action_error(),
        //play_wall_count: this.play_wall_count(),
        //play_discards_tiles: this.play_discards_tiles(),
        play_pass_count: this.play_pass_count(),
        play_pass_direction: this.play_pass_direction(),
        play_pass_round: this.play_pass_round(),
        play_pass_stage: this.play_pass_stage(),
        charlestonState: this.charlestonState(),
        play_claim_from_seat: this.play_claim_from_seat(),
        play_claim_tile: this.play_claim_tile(),
        active_claim: this.active_claim(),
        active_table_position: this.active_table_position(),
        seat_position_by_gseat_id: this.seat_position_by_gseat_id(),
        //all_seat_exposures: this.all_seat_exposures(),
        //all_seat_dead_states: this.all_seat_dead_states(),
        //play_seats: this.play_seats(),
        //ordered_seats: this.ordered_seats(),
        //personal_seat_index: this.personal_seat_index(),
        //seat_mapping: this.seat_mapping(),
        /* personal_pass: this.personal_pass(),
        personal_pass_submissions: this.personal_pass_submissions(),
        personal_pass_second_votes: this.personal_pass_second_votes(),
        personal_claim: this.personal_claim(),
        personal_claim_target_seat: this.personal_claim_target_seat(),
        personal_claim_submission: this.personal_claim_submission(),
        personal_seat_id: this.personal_seat_id(), */
        //personal_seat: this.personal_seat(),
        /* personal_seat_u_id: this.personal_seat_u_id(),
        personal_seat_rack_first_is_mahjong: this.personal_seat_rack_first_is_mahjong(),
        personal_seat_rack_first_is_locked: this.personal_seat_rack_first_is_locked(),
        personal_seat_rack_first_is_dead: this.personal_seat_rack_first_is_dead(),
        personal_seat_rack_first_dead_info: this.personal_seat_rack_first_dead_info(),
        personal_seat_rack_first_hand: this.personal_seat_rack_first_hand(),
        personal_seat_rack_first_hand_order: this.personal_seat_rack_first_hand_order(),
        personal_seat_rack_first_exposures_meld: this.personal_seat_rack_first_exposures_meld(),
        personal_seat_rack_second_is_mahjong: this.personal_seat_rack_second_is_mahjong(),
        personal_seat_rack_second_is_locked: this.personal_seat_rack_second_is_locked(),
        personal_seat_rack_second_is_dead: this.personal_seat_rack_second_is_dead(),
        personal_seat_rack_second_dead_info: this.personal_seat_rack_second_dead_info(),
        personal_seat_rack_second_hand: this.personal_seat_rack_second_hand(),
        personal_seat_rack_second_hand_order: this.personal_seat_rack_second_hand_order(),
        personal_seat_rack_second_exposures_meld: this.personal_seat_rack_second_exposures_meld(), */
        /* _game: this._game(),
        _play: this._play(),
        _personal: this._personal(), */
        development: this.development_with_actual_tiles(),
        tileStyle: this.tileStyle(),
        defaultTileStyleKeyid: this.defaultTileStyleKeyid(),
        //game_all_tiles: this.game_all_tiles(),
        //game_bot_profile: this.game_bot_profile(),
    }));

    private commonSelectionFields = {};

    constructor() {
        super();

        // Signal-state fields must be initialized before the base service is initialized.
        this.initializeSignalState();

        //this.initialize();

        // load api service
        this.api.sdk.graphql.initialize(Game);
        this.api.sdk.graphql.initialize(GameEngine);

        this.api.sdk.graphql.initialize(UserGamePreferences);



        this.api.sdk.graphql.ws.initialize(GameEngineWsToken);

        /* OLDCODE
        this.subscribePlay();
        this.subscribePersonal();
        OLDCODE */

        // Listen to play and personal state updates from websocket
        this.subscribePlay();
        this.subscribePersonal();
        // NEWCODE
        this.subscribeJoinRequests();
        // NEWCODE
        this.subscribePlayerPresence();
        // NEWCODE
        void this.subscribeInactivityEvents();

        // When debug mode is active, also listen to debug state
        if (environment.DEBUG) {
            this.subscribeDebug();
        }

        this.commonSelectionFields = {
            play: {
                phase: true,
                seats: true,
                turn_stage: true,
                current_turn_seat_id: true,
                current_turn_rack_id: true,
                last_client_seq_by_player: true,
                finished_reason: true,
                winner_seat_ids: true,

                winning_hands: {
                    seat_id: true,
                    rack_id: true,
                    rule_id: true,
                    label: true,
                    value_kind: true,
                    value_mult: true,
                    groups: {
                        index: true,
                        kind: true,
                        set_type: true,
                        title: true,
                        exposed: true,
                        tile_ids: true
                    }
                },

                joker_exchange_seq: true,
                joker_exchanges: {
                    seq: true,
                    from_gseat_id: true,
                    from_rack_id: true,
                    to_gseat_id: true,
                    to_rack_id: true,
                    exposure_index: true,
                    from_tile_id: true,
                    tile_code: true,
                    joker_tile_id: true
                },


                wall_count: true,
                pass: {
                    stage: true,
                    round: true,
                    direction: true,
                    count: true,
                    // NEWCODE
                    submitted_seat_ids: true,
                    submitted_seat_counts: true,
                },
                discards_tiles: {
                    id: true,
                    in_exposer_one: true,
                    in_exposer_two: true,
                    in_rack_one: true,
                    in_rack_two: true,
                    keyid: true,
                    tile_id: true,
                    gseat_id: true
                },
                claim: {
                    tile: {
                        id: true,
                        gseat_id: true,
                        in_exposer_one: true,
                        in_exposer_two: true,
                        in_rack_one: true,
                        in_rack_two: true,
                        keyid: true,
                        tile_id: true
                    },
                    from_seat: true,
                    deadline_at: true,
                    intents: true
                },
                last_claim: {
                    tile: {
                        id: true,
                        gseat_id: true,
                        in_exposer_one: true,
                        in_exposer_two: true,
                        in_rack_one: true,
                        in_rack_two: true,
                        keyid: true,
                        tile_id: true
                    },
                    from_seat: true,
                    deadline_at: true,
                    intents: true
                }
            },
            /* OLDCODE
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true
            },
            OLDCODE */

            personal: {
                pass: {
                    submissions: true,
                    second_votes: true,
                    /* NEWCODE */
                    draft_selections: true,
                    /* NEWCODE */
                },
                claim: true,
                seats: true,

                user_preferences: {
                    id: true,
                    u_id: true,
                    tilest_id: true,
                    auto_pick: true,
                    file_rule_card_a_url: true,
                    file_rule_card_b_url: true,
                    file_rule_card_c_url: true,
                    sound_off: true,
                },

                // Hand suggestions and tile highlights from server
                hand_suggestions: {
                    suggestions: {
                        rule_id: true,
                        label: true,
                        raw_distance: true,
                        is_concealed: true,
                        highlight_tile_ids: true,
                        needed_tiles: true,

                        label_segments: {
                            text: true,
                            suit_index: true,
                            matched_suit: true,
                            kind: true,
                        },

                    }
                }
            },

            game: {
                id: true,
                keyid: true,
                owner_u_id: true,
                grule_id: true,
                botlvl_id: true,
                allow_join: true,
                mode: true,
                ended: true,
                suspended: true,
                current_turn_u_id: true,
                deleted: true,
                bot_profile: {
                    id: true,
                    keyid: true,
                    botlvl_id: true,
                    title: true,
                    think_time_min_ms: true,
                    think_time_max_ms: true,
                    claim_aggression: true,
                    defense_weight: true,
                    hand_reading_weight: true,
                    discard_safety_weight: true,
                    joker_usage_weight: true,
                    exposure_preference: true,
                    error_rate: true,
                    randomness: true,
                    react_to_danger: true,
                    charleston_quality: true,
                    active: true,
                },
                all_tiles: true
            },
            development: true
        }
    }

    public initialize(): Promise<boolean> {
        this.initializationPromise ??= this.initializeOnce();
        return this.initializationPromise;
    }

    private async initializeOnce(): Promise<boolean> {
        try {
            await this.afterGameStart();
            return true;
        } catch (error) {
            this.log.error('[GameState] initialization failed', error);

            return false;
        } finally {
        }
    }
    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {
        // later on update bfw api headers as signal state change
        const registerEffect = effect(() => {
            if (!this.ready()) {
                return;
            }
        });

        this.registerDeactivationCleanup(() => registerEffect.destroy());

        /* OLDCODE
        // delete the old saved game cookie, it is not used any more
        // wait for saved values to load first, or the old value comes back
        void this.whenReady()
            .then(() => this.clearCreatedGame())
            .catch(() => {
                // page closed before load, nothing to clear
            });
        OLDCODE */

        // the context authenticated resource resyncs itself, its params track ready() and authenticated()
    }
    public override onDeactivate(): void {

    }



    // ████ HELPER METHODS ██████████████████████████████████████
    // n/a


    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a


    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ API CALLS ███████████████████████████████████████████████████
    /* OLDCODE
    public async afterGameStart(): Promise<void> {
        // connect to web socket to listen the game live events
        await this.api.sdk.graphql.ws.connect();


        this.api.sdk.graphql.ws.subscribeError({
            response: (err) => {
                console.log(err.event, err.message);
                this.play_action_error.set({ event: err.event, message: err.message });
            }
        });

        // Game room start 
        await this.api.sdk.graphql.ws.gameEngine.joinGroup(this.game_keyid());

        // When game end or restart
        //await this.api.sdk.graphql.ws.gameEngine.leaveGroup(this.game_keyid());

        // Join game subject - personal room
        await this.api.sdk.graphql.ws.gameEngine.joinSubject(this.game_keyid() + "-" + this.personal_seat_u_id());

        // When user exist or lost connection
        //await this.api.sdk.graphql.ws.gameEngine.leaveSubject(this.personal_seat_u_id());
    }
    OLDCODE */

    public clearActionError(): void {
        this.play_action_error.set(null);
    }

    private clearWsActionWatchdog(): void {
        if (this.wsActionWatchdogTimer !== null) {
            clearTimeout(this.wsActionWatchdogTimer);
            this.wsActionWatchdogTimer = null;
        }
    }

    private async subscribeErrorCleanup(): Promise<void> {
        if (!this.unsubscribeError) {
            return;
        }
        if (typeof this.unsubscribeError === 'function') {
            this.unsubscribeError();
            this.unsubscribeError = null;
            return;
        }
        if (
            typeof this.unsubscribeError === 'object' &&
            'unsubscribe' in this.unsubscribeError &&
            typeof (this.unsubscribeError as { unsubscribe?: unknown }).unsubscribe === 'function'
        ) {
            (this.unsubscribeError as { unsubscribe: () => void }).unsubscribe();
            this.unsubscribeError = null;
        }
    }

    private cleanupWsStateListener(): void {
        if (this.unsubscribeWsState) {
            this.unsubscribeWsState();
            this.unsubscribeWsState = null;
        }
        this.clearWsActionWatchdog();
    }

    private buildConfirmSnapshot(): ConfirmStateSnapshot {
        const hand = this.personal_seat_rack_first_hand();
        const handTileIds = Object.values(hand)
            .map((t: any) => Number(t?.tile_id))
            .filter((id) => Number.isFinite(id));
        const discardTileIds = this.play_discards_tiles()
            .map((t: any) => Number(t?.tile_id))
            .filter((id) => Number.isFinite(id));
        const exposedTileIds = this.personal_seat_rack_first_exposures_meld()
            .flatMap((meld: any) => Array.isArray(meld?.tiles) ? meld.tiles : [])
            .map((t: any) => Number(t?.tile_id))
            .filter((id) => Number.isFinite(id));

        return {
            playRev: this._playRevision(),
            personalRev: this._personalRevision(),
            personalSeatId: this.personal_seat_id(),
            phase: this.play_phase(),
            turnStage: this.play_turn_stage(),
            currentTurnSeatId: this.play_current_turn_seat_id(),
            passStage: this.play_pass_stage(),
            passDirection: this.play_pass_direction(),
            passRound: this.play_pass_round(),
            passSubmissions: this.personal_pass_submissions(),
            // NEWCODE
            passSubmittedSeatIds: this.play_pass_submitted_seat_ids(),
            passSecondVotes: this.personal_pass_second_votes(),
            handTileIds,
            discardTileIds,
            hasActiveClaim: Boolean(this.play_claim()),
            claimIntents: (this.play_claim() as any)?.intents,
            jokerExchangeSeq: this.play_joker_exchange_seq(),
            exposedTileIds,
        };
    }

    private evaluatePendingWsActionConfirmation(): void {
        const pending = this.pending_ws_action();
        if (!pending) return;

        if (isPendingActionConfirmed(pending, this.buildConfirmSnapshot())) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
    }

    /* OLDCODE
    private emitActionFailure(options: {
        event: string;
        rawMessage: string;
        actionType?: WsGameActionType;
        tileId?: number;
        tileIds?: readonly number[];
        vote?: boolean;
        claimAction?: string;
        isConnectionError?: boolean;
    }): void {
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        this.clearWsActionWatchdog();
        this.pending_ws_action.set(null);

        const friendlyMessage = formatGameActionErrorMessage(
            actionType,
            options.rawMessage,
            options.isConnectionError === true,
        );

        this.wsErrorSeq += 1;
        this.play_action_error.set({
            id: this.wsErrorSeq,
            event: options.event,
            message: friendlyMessage,
            actionType,
            tileId,
            tileIds,
            vote,
            claimAction,
            isConnectionError: options.isConnectionError === true,
        });
    }
    OLDCODE */

    private emitActionFailure(options: {
        event: string;
        rawMessage: string;
        actionType?: WsGameActionType;
        tileId?: number;
        tileIds?: readonly number[];
        vote?: boolean;
        claimAction?: string;
        isConnectionError?: boolean;
        preservePendingAction?: boolean;
    }): void {
        /* OLDCODE
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        // Do not clear pending_ws_action when rejecting a duplicate click (ws.busy.*)
        if (!options.preservePendingAction) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
        OLDCODE */

        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const isSeparateOrderError =
            actionType === 'order_tiles' &&
            Boolean(pending) &&
            pending!.type !== 'order_tiles' &&
            options.isConnectionError !== true;

        const tileId = options.tileId ?? (isSeparateOrderError ? undefined : pending?.tileId);
        const tileIds = options.tileIds ?? (isSeparateOrderError ? undefined : pending?.tileIds);
        const vote = options.vote ?? (isSeparateOrderError ? undefined : pending?.vote);
        const claimAction = options.claimAction ?? (isSeparateOrderError ? undefined : pending?.claimAction);

        // Keep pending_ws_action and its watchdog intact on ws.busy.* or separate order_tiles errors
        if (!options.preservePendingAction && !isSeparateOrderError) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }


        const friendlyMessage = formatGameActionErrorMessage(
            actionType,
            options.rawMessage,
            options.isConnectionError === true,
        );

        this.wsErrorSeq += 1;
        this.play_action_error.set({
            id: this.wsErrorSeq,
            event: options.event,
            message: friendlyMessage,
            actionType,
            tileId,
            tileIds,
            vote,
            claimAction,
            isConnectionError: options.isConnectionError === true,
            isBusy: options.preservePendingAction === true,
        });
    }


    private async joinGameRooms(): Promise<void> {
        const keyid = this.game_keyid();
        if (!keyid) return;
        await this.api.sdk.graphql.ws.gameEngine.joinGroup(keyid);
        const uId = this.personal_seat_u_id();
        if (uId) {
            await this.api.sdk.graphql.ws.gameEngine.joinSubject(`${keyid}-${uId}`);
        }
        /* NEWCODE: sync back-presence on reconnect when tab is visible and game is active */
        if (typeof document !== 'undefined' && !document.hidden) {
            void this.publishPlayerBack();
        }
        /* NEWCODE */
    }

    public async reconnectWsIfNeeded(): Promise<void> {
        if (this.reconnectAttemptInFlight) return;
        const ws = this.api.sdk.graphql.ws;
        if (ws.connectionState === 'connected' || ws.connectionState === 'connecting') {
            return;
        }
        this.reconnectAttemptInFlight = true;
        try {
            await ws.connect();
        } catch (error) {
            console.warn('[GameState] WS reconnect attempt failed:', error);
        } finally {
            this.reconnectAttemptInFlight = false;
        }
    }

    /* OLDCODE
    public async resyncGameStateFromServer(): Promise<boolean> {
        if (this.isResyncingAfterReconnect) return false;
        const keyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
        if (!keyid) return false;

        this.isResyncingAfterReconnect = true;
        this.is_ws_resyncing.set(true);
        try {
            const resp: BfwApiSdkResponse<GameStateOutputDto> = await this.api.sdk.graphql.gameEngine.publicStart({
                selection: this.commonSelectionFields,
                input: { keyid } as unknown as GameStatePublicStartInputDto,
            });
            if (resp?.data) {
                const data = resp.data as GameStateOutputDto & { private?: GameStatePersonalOutputDto; development?: unknown };
                this.setGame(data.game as GameStateGameOutputDto);
                this.setPlay(data.play as GameStatePlayOutputDto);
                const personalData = (data.personal ?? data.private) as GameStatePersonalOutputDto;
                if (personalData) {
                    this.setPersonal(personalData);
                }
                this.captureDevelopmentPayload(data);
                return true;
            }
            return false;
        } catch (error) {
            console.warn('[GameState] Failed to resync authoritative state:', error);
            return false;
        } finally {
            this.isResyncingAfterReconnect = false;
            this.is_ws_resyncing.set(false);
        }
    }
    OLDCODE */

    public async resyncGameStateFromServer(): Promise<boolean> {
        if (this.isResyncingAfterReconnect) return false;
        /* OLDCODE
        const keyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
        OLDCODE */

        const keyid = this.game_keyid() || this.url_gkeyid();

        if (!keyid) return false;

        // Snapshot current game identity and live WS revisions before the HTTP call
        const baselineGameId = this.game_id();
        const baselinePlayRev = this._playRevision();
        const baselinePersonalRev = this._personalRevision();

        this.isResyncingAfterReconnect = true;
        this.is_ws_resyncing.set(true);
        try {
            const resp: BfwApiSdkResponse<GameStateOutputDto> = await this.api.sdk.graphql.gameEngine.publicStart({
                selection: this.commonSelectionFields,
                input: { keyid } as unknown as GameStatePublicStartInputDto,
            });
            if (resp?.data) {
                const data = resp.data as GameStateOutputDto & { private?: GameStatePersonalOutputDto; development?: unknown };

                // Abort if the player exited or switched to another game while HTTP was in-flight
                /* OLDCODE
                const activeKeyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
                OLDCODE */

                const activeKeyid = this.game_keyid() || this.url_gkeyid();

                if (activeKeyid && activeKeyid !== keyid) {
                    return false;
                }
                const currentGameId = this.game_id();
                if (baselineGameId && currentGameId && currentGameId !== baselineGameId) {
                    return false;
                }
                const incomingGameId = (data.game as any)?.id;
                if (baselineGameId && incomingGameId && incomingGameId !== baselineGameId) {
                    return false;
                }

                // Only apply play / personal if live WS did not already deliver newer state during HTTP wait
                const playRevUnchanged = this._playRevision() === baselinePlayRev;
                const personalRevUnchanged = this._personalRevision() === baselinePersonalRev;

                if (data.game && (!currentGameId || playRevUnchanged || personalRevUnchanged)) {
                    this.setGame(data.game as GameStateGameOutputDto);
                }
                if (data.play && playRevUnchanged) {
                    this.setPlay(data.play as GameStatePlayOutputDto);
                }
                const personalData = (data.personal ?? data.private) as GameStatePersonalOutputDto;
                if (personalData && personalRevUnchanged) {
                    this.setPersonal(personalData);
                }
                if (playRevUnchanged || !this._development()) {
                    this.captureDevelopmentPayload(data);
                }
                return true;
            }
            return false;
        } catch (error) {
            console.warn('[GameState] Failed to resync authoritative state:', error);
            return false;
        } finally {
            this.isResyncingAfterReconnect = false;
            this.is_ws_resyncing.set(false);
        }
    }


    private async handleWsReconnected(): Promise<void> {
        try {
            await this.joinGameRooms();
            await this.resyncGameStateFromServer();
        } catch (error) {
            console.warn('[GameState] Failed to rejoin rooms / resync after reconnect:', error);
        }
    }

    private async executeWsAction(
        type: WsGameActionType,
        meta: { tileId?: number; tileIds?: readonly number[]; vote?: boolean; claimAction?: string },
        emitter: () => Promise<void> | void,
    ): Promise<boolean> {
        const ws = this.api.sdk.graphql.ws;
        const connState = ws.connectionState as GameWsConnectionState;
        this.ws_connection_state.set(connState);

        if (connState === 'disconnected' || connState === 'reconnecting') {
            this.emitActionFailure({
                event: `ws.disconnected.${type}`,
                rawMessage: 'Connection lost',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                isConnectionError: true,
            });
            void this.reconnectWsIfNeeded();
            return false;
        }

        if (connState !== 'connected') {
            try {
                await ws.connect();
                this.ws_connection_state.set(ws.connectionState as GameWsConnectionState);
                await this.joinGameRooms();
            } catch (connectErr: any) {
                this.ws_connection_state.set(ws.connectionState as GameWsConnectionState);
                this.emitActionFailure({
                    event: `ws.connect_failed.${type}`,
                    rawMessage: connectErr?.message || 'Unable to connect to game server',
                    actionType: type,
                    tileId: meta.tileId,
                    tileIds: meta.tileIds,
                    vote: meta.vote,
                    claimAction: meta.claimAction,
                    isConnectionError: true,
                });
                return false;
            }
        }


        // Sort does not mutate turn state: run it without replacing pending_ws_action or its watchdog
        if (type === 'order_tiles') {
            try {
                await emitter();
                return true;
            } catch (err: any) {
                const errMsg = err?.message || 'Connection error';
                const isConn = ws.connectionState !== 'connected' || String(errMsg).toLowerCase().includes('not connected');
                this.emitActionFailure({
                    event: 'ws.emit_error.order_tiles',
                    rawMessage: errMsg,
                    actionType: 'order_tiles',
                    isConnectionError: isConn,
                    preservePendingAction: !isConn && this.pending_ws_action() !== null,
                });
                if (isConn) {
                    void this.reconnectWsIfNeeded();
                }
                return false;
            }
        }


        const existingPending = this.pending_ws_action();
        /* OLDCODE
        if (existingPending && type !== 'order_tiles') {
        OLDCODE */

        if (existingPending) {

            /* OLDCODE
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
            });
            OLDCODE */

            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                preservePendingAction: true,
            });

            return false;
        }

        const handTileIds = Object.values(this.personal_seat_rack_first_hand())
            .map((t: any) => Number(t?.tile_id))
            .filter((id) => Number.isFinite(id));

        const actionSeq = ++this.wsActionSeq;
        const pending: PendingWsAction = {
            id: actionSeq,
            type,
            tileId: meta.tileId,
            tileIds: meta.tileIds ? [...meta.tileIds] : undefined,
            vote: meta.vote,
            claimAction: meta.claimAction,
            startedAt: Date.now(),
            baselinePlayRev: this._playRevision(),
            baselinePersonalRev: this._personalRevision(),
            baselinePassStage: this.play_pass_stage(),
            baselinePassDirection: this.play_pass_direction(),
            baselinePassRound: this.play_pass_round(),
            baselineTurnStage: this.play_turn_stage(),
            baselineJokerSeq: this.play_joker_exchange_seq(),
            baselineHandCount: handTileIds.length,
            baselineDiscardCount: this.play_discards_tiles().length,
        };

        this.clearWsActionWatchdog();
        this.pending_ws_action.set(pending);
        this.wsActionWatchdogTimer = setTimeout(() => {
            const active = this.pending_ws_action();
            if (!active || active.id !== actionSeq) return;
            this.emitActionFailure({
                event: `ws.timeout.${type}`,
                rawMessage: 'Server did not respond in time. Syncing game state.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                isConnectionError: ws.connectionState !== 'connected',
            });
            void this.resyncGameStateFromServer();
        }, this.WS_ACTION_TIMEOUT_MS);

        try {
            await emitter();
            return true;
        } catch (err: any) {
            const active = this.pending_ws_action();
            if (!active || active.id === actionSeq) {
                const errMsg = err?.message || 'Connection error';
                const isConn = ws.connectionState !== 'connected' || String(errMsg).toLowerCase().includes('not connected');
                this.emitActionFailure({
                    event: `ws.emit_error.${type}`,
                    rawMessage: errMsg,
                    actionType: type,
                    tileId: meta.tileId,
                    tileIds: meta.tileIds,
                    vote: meta.vote,
                    claimAction: meta.claimAction,
                    isConnectionError: isConn,
                });
                if (isConn) {
                    void this.reconnectWsIfNeeded();
                }
            }
            return false;
        }
    }

    public async afterGameStart(): Promise<void> {
        /* NEWCODE */
        this.isExitingGame = false;
        /* NEWCODE */
        const ws = this.api.sdk.graphql.ws;

        await this.subscribeErrorCleanup();
        this.cleanupWsStateListener();

        this.ws_connection_state.set(ws.connectionState as GameWsConnectionState);

        this.unsubscribeWsState = ws.onStateChange((state) => {
            const nextState = state as GameWsConnectionState;
            const prevState = this.ws_connection_state();
            this.ws_connection_state.set(nextState);

            if (nextState === 'disconnected' || nextState === 'reconnecting') {
                const pending = this.pending_ws_action();
                if (pending) {
                    this.emitActionFailure({
                        event: `ws.state.${nextState}`,
                        rawMessage: 'Connection lost',
                        actionType: pending.type,
                        tileId: pending.tileId,
                        tileIds: pending.tileIds,
                        vote: pending.vote,
                        claimAction: pending.claimAction,
                        isConnectionError: true,
                    });
                }
            } else if (nextState === 'connected' && prevState !== 'connected' && this.hasJoinedRoomsOnce) {
                void this.handleWsReconnected();
            }
        });
        this.registerDeactivationCleanup(() => this.cleanupWsStateListener());

        // connect to web socket to listen the game live events
        await ws.connect();
        this.ws_connection_state.set(ws.connectionState as GameWsConnectionState);

        this.unsubscribeError = ws.subscribeError({
            response: (err) => {
                console.warn('[WS Error]', err.event, err.message);
                /* NEWCODE: suppress expected session-ended errors when player is intentionally exiting */
                const rawMsg = String(err.message || '');
                if (
                    this.isExitingGame &&
                    /session expired|no game found|game not found|already exited/i.test(rawMsg)
                ) {
                    return;
                }
                /* NEWCODE */
                this.emitActionFailure({
                    event: err.event || '',
                    rawMessage: err.message || 'Bad request',
                    isConnectionError: ws.connectionState !== 'connected',
                });
            }
        });
        this.registerAsyncCleanup(() => this.subscribeErrorCleanup(), 'subscribe error listener');

        // Game room start & personal room join
        await this.joinGameRooms();
        this.hasJoinedRoomsOnce = true;
    }


    // OLDCODE: createGame moved to new-game/state.ts (BMNewGameState.createGame)
    // public async createGame(): Promise<GameCreateOutputDto | false> {
    //     try {
    //         /* OLDCODE
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.PUBLIC,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //         }
    //         OLDCODE */
    //         /* OLDCODE
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.ONLY_BOT,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //             // Passing a timestamp enables backend hand hints for bot games
    //             hint: new Date().toISOString() as any,
    //         }
    //         OLDCODE */
    //         
    //         // Extract current logged-in user ID
    //         let currentUserId = 65;
    //         try {
    //             if (this.personal_seat_u_id() > 0) {
    //                 currentUserId = this.personal_seat_u_id();
    //             } else {
    //                 const token = this.ctxp.state.statefulToken();
    //                 if (token) {
    //                     const decoded: any = jwtDecode(token);
    //                     const subNum = Number(decoded?.sub);
    //                     if (!isNaN(subNum) && subNum > 0) {
    //                         currentUserId = subNum;
    //                     }
    //                 }
    //             }
    //         } catch (err) {
    //             console.warn('[createGame] could not get user id', err);
    //         }
    //
    //         // Backend Hint System requirements:
    //         // - allow_join: 1 (ONLY_BOT)
    //         // - grule_id: 2026 (NMJL 2026 card rules)
    //         // - mode: 1 (FOUR_PLAYERS)
    //         // - hint: non-null ISO string timestamp
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.ONLY_BOT,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //             // Passing a timestamp enables backend hand hints for bot games
    //             hint: new Date().toISOString() as any,
    //         };
    //         console.log('[createGame] Creating game with input:', gameCreateInput);
    //         
    //
    //         const http: BfwApiSdkResponse<GameCreateOutputDto[]> = await this.api.sdk.graphql.game.create({
    //             selection: {
    //                 allow_join: true,
    //                 created: true,
    //                 current_turn_u_id: true,
    //                 dealer_u_id: true,
    //                 deleted: true,
    //                 id: true,
    //                 keyid: true,
    //                 hint: true,
    //                 mode: true,
    //                 owner_u_id: true,
    //                 suspended: true,
    //                 grule_id: true,
    //                 tilest_id: true,
    //                 botlvl_id: true,
    //             },
    //             input: [
    //                 gameCreateInput
    //             ]
    //         });
    //
    //         if (http.data.length > 0) {
    //             const arrResponse = http.data[0];
    //             this.setCreatedGame(arrResponse);
    //             return arrResponse;
    //         }
    //     } catch (e: any | BfwApiSdkError) {
    //         this.log.error('GAME CREATE ERROR', e);
    //     }
    //     return false;
    // }
    // OLDCODE end
    /* OLDCODE
    public async startGame() {
        try {
            const createdGame = this.createdGame();
            const keyid = this.url_gkeyid() || createdGame?.keyid;

            if (!keyid) {
                this.log.warn('[GAME STATE] startGame aborted: keyid is null');
                return;
            }

            const gameStartInput: GameStatePublicStartInputDto = ({
                keyid: keyid,
            } as unknown) as GameStatePublicStartInputDto;
            console.log('[startGame] starting with keyid:', keyid);
            OLDCODE */

    public async startGame(keyidParam?: string) {
        try {
            /* OLDCODE
            const createdGame = this.createdGame();
            const keyid = keyidParam || this.url_gkeyid() || createdGame?.keyid;
            OLDCODE */

            // game key comes from the url only
            const keyid = keyidParam || this.url_gkeyid();


            if (!keyid) {
                this.log.warn('[GAME STATE] startGame aborted: keyid is null');
                return false;
            }

            if (keyidParam && this.url_gkeyid() !== keyidParam) {
                this.setUrlGkeyid(keyidParam);
            }

            const gameStartInput: GameStatePublicStartInputDto = ({
                keyid: keyid,
            } as unknown) as GameStatePublicStartInputDto;
            console.log('[startGame] starting with keyid:', keyid);


            const startResp: BfwApiSdkResponse<GameStateOutputDto> = await this.api.sdk.graphql.gameEngine.publicStart({
                selection: this.commonSelectionFields,
                input: gameStartInput
            });

            if (startResp?.data) {
                const data = startResp.data as GameStateOutputDto & { private?: GameStatePersonalOutputDto; development?: unknown };
                this.setGame(data.game as GameStateGameOutputDto);
                this.setPlay(data.play as GameStatePlayOutputDto);
                /* OLDCODE
                this.setPersonal((data.personal ?? data.private) as GameStatePersonalOutputDto);
                OLDCODE */

                const personalData = (data.personal ?? data.private) as GameStatePersonalOutputDto;
                console.log('[startGame] response personal:', personalData);
                console.log('[startGame] response hand_suggestions:', personalData?.hand_suggestions);
                this.setPersonal(personalData);

                this.captureDevelopmentPayload(data);
                /* OLDCODE: removed extra game.find query; play.seats carries user info directly
                await this.hydrateSeatUsersIfMissing(keyid, data.play as GameStatePlayOutputDto);
                OLDCODE */
                await this.afterGameStart();
                return startResp;
            }


            // Handle GraphQL 200 response containing errors (e.g. "Game start failed. No game found.")
            const responseErrors = (startResp as any)?.errors || (startResp?.data as any)?.errors;
            if (Array.isArray(responseErrors) && responseErrors.length > 0) {
                const isNoGameFound = responseErrors.some((err: any) =>
                    err?.message?.includes('No game found.') ||
                    err?.message?.includes('Game start failed')
                );
                if (isNoGameFound) {
                    /* OLDCODE
                    this.clearCreatedGame();
                    OLDCODE */
                    /* OLDCODE
                    this.router.navigate(['/home']);
                    OLDCODE */

                    // home is at '/', there is no /home url
                    this.router.navigate(BMHomeRoute.absolutePathArr());

                    return false;
                }
            }

            /* OLDCODE
            } catch (error: any | BfwApiSdkError) {
                this.log.error('ERROR START GAME', error);
                // console.log('ERROR START GAME', error.message);
                // console.log('ERROR RESPONSE', error.response);
                // console.log('ERROR RS DATA', error.response.data.errors[0].message);
                // console.log('ERROR STATUS', error.status);
                if (error.status == 400) {
                    if (error.response.data.errors instanceof Array) {
                        const arrError = error.response.data.errors;
                        for (const key in arrError) {
                            if (arrError[key].message.includes('No game found.')) {
                                this.router.navigate(['/']);
                            }
                        }
                    }
                }
    
                return false;
            }
            OLDCODE */

        } catch (error: any | BfwApiSdkError) {
            this.log.error('ERROR START GAME', error);
            const errorList = error?.response?.data?.errors || error?.errors;
            let isNoGameFound = false;

            if (Array.isArray(errorList)) {
                isNoGameFound = errorList.some((err: any) =>
                    err?.message?.includes('No game found.') ||
                    err?.message?.includes('Game start failed')
                );
            } else if (typeof error?.message === 'string') {
                isNoGameFound = error.message.includes('No game found.') || error.message.includes('Game start failed');
            }

            if (isNoGameFound || error?.status === 400) {
                /* OLDCODE
                this.clearCreatedGame();
                OLDCODE */
                /* OLDCODE
                this.router.navigate(['/home']);
                OLDCODE */

                // home is at '/', there is no /home url
                this.router.navigate(BMHomeRoute.absolutePathArr());

            }

            return false;
        }

        return false;

    }
    /* public async getAllTileStyle(): Promise<TileStyleFindOutputDto | false> {
        try {
            const gameCreateInput: TileStyleFindInputWhereDto = {
                active: { eq: true }
            }

            const http: BfwApiSdkResponse<TileStyleFindOutputDto[]> = await this.api.sdk.graphql.tileStyle.find({
                selection: {
                    id: true
                    keyid: true,
                    title: true,
                    default_width: true,
                    default_height: true,
                    file: true,
                    file_url: true,
                    active: true
                },
                input: [
                    gameCreateInput
                ]
            });

            if (http.data.length > 0) {
                const arrResponse = http.data[0];
                //this.setCreatedGame(arrResponse);
                return arrResponse;
            }
        } catch (e: any | BfwApiSdkError) {
            this.log.error('GAME CREATE ERROR', e);
        }
        return false;
    } */

    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    private registerAsyncCleanup(cleanup: () => Promise<void>, name: string): void {
        this.registerDeactivationCleanup(() => {
            void cleanup().catch((error) => {
                console.warn(`[gameState] ${name} cleanup failed`, error);
            });
        });
    }

    // ████ WEB SOCKET CALL SUBSCRIBE PLAY ████████████████████████████████████████████
    private async subscribePlay(): Promise<void> {
        try {
            this.unsubscribePlay = await this.api.sdk.graphql.ws.gameEngine?.subscribePlay({
                response: (payload: any) => {
                    /* OLDCODE
                    const data = payload.data;
                    const play = data?.play ?? data;
                    OLDCODE */

                    // Extract play state whether payload is wrapped in data or direct
                    const data = payload?.data ?? payload;
                    const play = data?.play ?? data;


                    console.log('[subscribePlay] data: ', play);

                    if (play && play.seats) {
                        const firstSeatKey = Object.keys(play.seats)[0];
                        if (firstSeatKey && play.seats[firstSeatKey]) {
                            const incomingGameId = play.seats[firstSeatKey].game_id;
                            if (incomingGameId && incomingGameId !== this.game_id()) {
                                console.warn(`[subscribePlay] Ignoring payload for game_id ${incomingGameId} (current is ${this.game_id()})`);
                                return;
                            }
                        }
                    }

                    this.captureDevelopmentPayload(data);
                    this.setPlay(play)
                },
            });


            const remove = async () => this.subscribePlayCleanup();
            this.registerAsyncCleanup(remove, 'subscribe play listener');

        } catch (error) {
            console.error('[subscribe play error]', error);
        }
    }
    private async subscribePlayCleanup(): Promise<void> {
        if (!this.unsubscribePlay) {
            return;
        }

        if (typeof this.unsubscribePlay === 'function') {
            this.unsubscribePlay();
            this.unsubscribePlay = null;
            return;
        }

        if (
            typeof this.unsubscribePlay === 'object' &&
            'unsubscribe' in this.unsubscribePlay &&
            typeof this.unsubscribePlay.unsubscribe === 'function'
        ) {
            this.unsubscribePlay.unsubscribe();
            this.unsubscribePlay = null;
        }
    }

    // ████ WEB SOCKET CALL SUBSCRIBE PERSONAL ████████████████████████████████████████████
    private async subscribePersonal(): Promise<void> {
        try {
            this.unsubscribePersonal = await this.api.sdk.graphql.ws.gameEngine?.subscribePersonal({
                response: (payload: any) => {
                    /* OLDCODE
                    const data = payload.data;
                    const personal = data?.personal ?? data?.private ?? data;
                    OLDCODE */

                    // Extract personal state whether payload is wrapped in data or direct
                    const data = payload?.data ?? payload;
                    const personal = data?.personal ?? data?.private ?? data;


                    console.log('[subscribePersonal] data: ', personal);

                    console.log('[subscribePersonal] hand_suggestions: ', personal?.hand_suggestions);


                    if (personal && personal.seats) {
                        const firstSeatKey = Object.keys(personal.seats)[0];
                        if (firstSeatKey && personal.seats[firstSeatKey]) {
                            const incomingGameId = personal.seats[firstSeatKey].game_id;
                            if (incomingGameId && incomingGameId !== this.game_id()) {
                                console.warn(`[subscribePersonal] Ignoring payload for game_id ${incomingGameId} (current is ${this.game_id()})`);
                                return;
                            }
                        }
                    }

                    // This updates UI whenever server sends data.
                    this.captureDevelopmentPayload(data);
                    this.setPersonal(personal)
                },
            });


            const remove = async () => this.subscribePersonalCleanup();
            this.registerAsyncCleanup(remove, 'subscribe personal listener');

        } catch (error) {
            console.error('[subscribe personal error]', error);
        }
    }
    private async subscribePersonalCleanup(): Promise<void> {
        if (!this.unsubscribePersonal) {
            return;
        }

        if (typeof this.unsubscribePersonal === 'function') {
            this.unsubscribePersonal();
            this.unsubscribePersonal = null;
            return;
        }

        if (
            typeof this.unsubscribePersonal === 'object' &&
            'unsubscribe' in this.unsubscribePersonal &&
            typeof this.unsubscribePersonal.unsubscribe === 'function'
        ) {
            this.unsubscribePersonal.unsubscribe();
            this.unsubscribePersonal = null;
        }
    }


    // ████ WEB SOCKET CALL SUBSCRIBE DEBUG ████████████████████████████████████████████
    // Listen to debug state updates sent from server (event: game.publish.debug)
    private async subscribeDebug(): Promise<void> {
        try {
            this.unsubscribeDebug = await this.api.sdk.graphql.ws.gameEngine?.subscribeDebug({
                response: (payload: any) => {
                    const data = payload?.data ?? payload;
                    console.log('[subscribeDebug] data received: ', data);

                    // Save debug payload so UI can read all tiles
                    this.captureDevelopmentPayload(data);

                    /* OLDCODE
                    // If debug payload contains play or seats data, update it
                    if (data?.play) {
                        this.setPlay(data.play);
                    }
                    OLDCODE */

                    // Do not call setPlay here: partial debug data overwrites the discard rack

                },
            });

            const remove = async () => this.subscribeDebugCleanup();
            this.registerAsyncCleanup(remove, 'subscribe debug listener');
        } catch (error) {
            console.error('[subscribe debug error]', error);
        }
    }

    // Clean up debug websocket listener
    private async subscribeDebugCleanup(): Promise<void> {
        if (!this.unsubscribeDebug) {
            return;
        }

        if (typeof this.unsubscribeDebug === 'function') {
            this.unsubscribeDebug();
            this.unsubscribeDebug = null;
            return;
        }

        if (
            typeof this.unsubscribeDebug === 'object' &&
            'unsubscribe' in this.unsubscribeDebug &&
            typeof this.unsubscribeDebug.unsubscribe === 'function'
        ) {
            this.unsubscribeDebug.unsubscribe();
            this.unsubscribeDebug = null;
        }
    }

    // Request debug state from server via websocket (event: game.subscribe.debug.state)
    public async publishGetDebugState(): Promise<void> {
        try {
            const keyid = this.game_keyid();
            if (!keyid) return;
            await this.api.sdk.graphql.ws.gameEngine?.publishGetDebugState({
                input: { keyid },
            });
        } catch (error) {
            console.error('[publishGetDebugState error]', error);
        }
    }


    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ WEB SOCKET CALL PUBLISH EXIT GAME ███████████████████████████████████████
    // NEWCODE
    public async leaveGameRooms(): Promise<void> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) return;
        try {
            await this.api.sdk.graphql.ws.gameEngine?.leaveGroup(game_keyid);
            const uId = this.personal_seat_u_id();
            if (uId) {
                await this.api.sdk.graphql.ws.gameEngine?.leaveSubject(`${game_keyid}-${uId}`);
            }
        } catch (error: unknown) {
            this.log.error('[GameState] leaveGameRooms failed', error);
        }
    }

    // NEWCODE
    public async publishExitGame(): Promise<void> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        /* NEWCODE */
        this.isExitingGame = true;
        /* NEWCODE */
        try {
            await this.reconnectWsIfNeeded();
            await this.api.sdk.graphql.ws.gameEngine?.publishActionExitGame({
                input: {
                    game_id: this.game_id(),
                    keyid: game_keyid,
                    u_id: this.personal_seat_u_id(),
                    id: this.personal_seat_id(),
                },
                selections: this.commonSelectionFields,
            });
        } catch (error: unknown) {
            this.log.error('[GameState] publishExitGame failed', error);
        } finally {
            await this.leaveGameRooms();
        }
    }

    // ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬ ▬
    // ████ WEB SOCKET CALL PUBLISH JOIN ████████████████████████████████████████████
    // NEWCODE
    private subscribeJoinRequests(): void {
        const unsubReq = this.api.sdk.graphql.ws.subscribe(
            WS_GAME_PUBLISH_JOIN_REQUEST,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                /* OLDCODE
                const requesterUId = Number(data['requester_u_id'] ?? data['u_id']);
                OLDCODE */
                /* NEWCODE */
                const requesterUId = Number(data['from_u_id'] ?? data['requester_u_id'] ?? data['u_id']);
                /* NEWCODE */
                const gameId = Number(data['game_id'] ?? this.game_id());
                const keyid = String(data['keyid'] ?? this.game_keyid() ?? '');
                if (!Number.isFinite(requesterUId) || !keyid) return;

                const user = (data['requester'] ?? data['user']) as { username?: string; fname?: string; lname?: string } | undefined;
                const fullName = `${user?.fname ?? ''} ${user?.lname ?? ''}`.trim();
                const requesterName = user?.username || fullName || `Player ${requesterUId}`;

                this._pendingJoinRequests.update((list) => {
                    const exists = list.some((r) => r.requester_u_id === requesterUId && r.keyid === keyid);
                    return exists ? list : [...list, { game_id: gameId, keyid, requester_u_id: requesterUId, requester_name: requesterName }];
                });
            },
        );

        const unsubResolved = this.api.sdk.graphql.ws.subscribe(
            WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                /* OLDCODE
                const requesterUId = Number(data['requester_u_id'] ?? data['u_id']);
                OLDCODE */
                /* NEWCODE */
                const requesterUId = Number(data['from_u_id'] ?? data['requester_u_id'] ?? data['u_id']);
                /* NEWCODE */
                const keyid = String(data['keyid'] ?? this.game_keyid() ?? '');
                this._pendingJoinRequests.update((list) =>
                    list.filter((r) => !(r.requester_u_id === requesterUId && r.keyid === keyid)),
                );
            },
        );

        this.registerAsyncCleanup(async () => {
            unsubReq();
            unsubResolved();
        }, 'subscribe join request listeners');
    }

    // NEWCODE
    private subscribePlayerPresence(): void {
        const unsubJoin = this.api.sdk.graphql.ws.subscribe(
            WS_PUB_GAME_PLAYER_JOIN,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                const gameKeyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
                if (gameKeyid && this.game_keyid() && gameKeyid !== this.game_keyid()) return;

                const seatId = Number(data['seat_id'] ?? data['gseat_id']);
                const uId = data['u_id'] != null ? Number(data['u_id']) : undefined;
                const user = data['user'] ?? data['fr_user'];
                if (!Number.isFinite(seatId)) return;

                this._seatUsersBySeatId.update((map) => ({
                    ...map,
                    [seatId]: { u_id: uId, user, user_disconnected: false },
                }));
            },
        );

        const unsubDisconnect = this.api.sdk.graphql.ws.subscribe(
            WS_PUB_GAME_PLAYER_DISCONNECT,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                const gameKeyid = typeof data['keyid'] === 'string' ? data['keyid'] : null;
                if (gameKeyid && this.game_keyid() && gameKeyid !== this.game_keyid()) return;

                const seatId = Number(data['seat_id'] ?? data['gseat_id']);
                if (!Number.isFinite(seatId)) return;

                this._seatUsersBySeatId.update((map) => {
                    const existing = map[seatId] ?? {};
                    return {
                        ...map,
                        [seatId]: { ...existing, user_disconnected: true },
                    };
                });
            },
        );

        this.registerAsyncCleanup(async () => {
            unsubJoin();
            unsubDisconnect();
        }, 'subscribe player presence listeners');
    }

    /* NEWCODE: 5-minute inactivity alert, player-removed listener, and away/back/remove actions */
    private async subscribeInactivityEvents(): Promise<void> {
        const gameEngine = this.api.sdk.graphql.ws.gameEngine;
        if (!gameEngine) return;

        const unsubAlert = await gameEngine.subscribePlayerInactiveAlert({
            response: (payload: GameStatePlayerInactiveAlertOutputDto) => {
                const data = ((payload as unknown as { data?: GameStatePlayerInactiveAlertOutputDto })?.data ?? payload) as GameStatePlayerInactiveAlertOutputDto | null;
                if (!data) return;

                if (data.keyid && this.game_keyid() && data.keyid !== this.game_keyid()) return;
                if (this.play_phase() === GamePhaseEnum.FINISHED) return;

                const myUId = this.personal_seat_u_id();
                const mySeatId = this.personal_seat_id();
                if (data.inactive_u_id === myUId || (mySeatId != null && data.inactive_seat_id === mySeatId)) {
                    return;
                }

                this._inactivePlayerAlert.set(data);
            },
        });

        const unsubRemoved = await gameEngine.subscribePlayerRemoved({
            response: (payload: GameStatePlayerRemovedOutputDto) => {
                const data = ((payload as unknown as { data?: GameStatePlayerRemovedOutputDto })?.data ?? payload) as GameStatePlayerRemovedOutputDto | null;
                if (!data) return;

                if (data.keyid && this.game_keyid() && data.keyid !== this.game_keyid()) return;
                const myUId = this.personal_seat_u_id();
                if (data.u_id != null && myUId && Number(data.u_id) !== myUId) return;

                this._inactivePlayerAlert.set(null);
                this._removedFromGame.set(data);
            },
        });

        /* NEWCODE: sync Charleston draft selections across devices of the same user */
        const unsubCharlestonSelection = await gameEngine.subscribeCharlestonSelection({
            response: (payload: GameStateCharlestonSelectionOutputDto) => {
                const data = ((payload as unknown as { data?: GameStateCharlestonSelectionOutputDto })?.data ?? payload) as GameStateCharlestonSelectionOutputDto | null;
                if (!data) return;

                if (data.keyid && this.game_keyid() && data.keyid !== this.game_keyid()) return;
                const mySeatId = this.personal_seat_id();
                const myUId = this.personal_seat_u_id();
                if (mySeatId != null && Number(data.seat_id) !== mySeatId) return;
                if (myUId && Number(data.u_id) !== myUId) return;

                const mySocketId = (this.api.sdk.graphql.ws.transport as any)?.client?.socket?.id as string | undefined;
                if (data.sid && mySocketId && data.sid === mySocketId) return;

                const tileIds = Array.isArray(data.tile_ids)
                    ? data.tile_ids.map(Number).filter((id) => Number.isFinite(id))
                    : [];
                this._remoteDraftCharlestonSelection.set({
                    tileIds,
                    seq: ++this.draftCharlestonSyncSeq,
                });
            },
        });
        /* NEWCODE */

        this.registerAsyncCleanup(async () => {
            unsubAlert();
            unsubRemoved();
            unsubCharlestonSelection();
        }, 'subscribe inactivity listeners');
    }

    /* NEWCODE: publish local Charleston waiting-area selection to other devices of same user */
    public async publishCharlestonSelection(tileIds: readonly number[]): Promise<void> {
        if (this.play_phase() !== GamePhaseEnum.PASSING) return;
        const keyid = this.game_keyid();
        const gameId = this.game_id();
        const seatId = this.personal_seat_id();
        const uId = this.personal_seat_u_id();
        if (!keyid || !gameId || seatId == null || !uId || !this.is_ws_connected()) return;

        try {
            await this.api.sdk.graphql.ws.gameEngine?.publishCharlestonSelection({
                input: {
                    keyid,
                    game_id: gameId,
                    seat_id: seatId,
                    u_id: uId,
                    tile_ids: tileIds.map(Number),
                },
            });
        } catch (error: unknown) {
            this.log.warn('[GameState] publishCharlestonSelection failed', error);
        }
    }
    /* NEWCODE */

    public clearInactivePlayerAlert(): void {
        this._inactivePlayerAlert.set(null);
    }

    public async removeInactivePlayer(alert: GameStatePlayerInactiveAlertOutputDto): Promise<void> {
        const keyid = alert.keyid || this.game_keyid();
        const gameId = alert.game_id ?? this.game_id();
        const myUId = this.personal_seat_u_id();
        if (!keyid || !gameId || !myUId) return;

        try {
            await this.reconnectWsIfNeeded();
            await this.api.sdk.graphql.ws.gameEngine?.publishRemoveInactivePlayer({
                input: {
                    keyid,
                    game_id: gameId,
                    seat_id: alert.inactive_seat_id,
                    target_u_id: alert.inactive_u_id,
                    requested_by_u_id: myUId,
                },
            });
        } catch (error: unknown) {
            this.log.error('[GameState] removeInactivePlayer failed', error);
        } finally {
            this._inactivePlayerAlert.set(null);
        }
    }

    public async publishPlayerAway(): Promise<void> {
        if (this.play_phase() === GamePhaseEnum.FINISHED) return;
        const keyid = this.game_keyid();
        const uId = this.personal_seat_u_id();
        if (!keyid || !uId || !this.is_ws_connected()) return;

        try {
            await this.api.sdk.graphql.ws.gameEngine?.publishPlayerAway({
                input: { keyid, u_id: uId },
            });
        } catch (error: unknown) {
            this.log.warn('[GameState] publishPlayerAway failed', error);
        }
    }

    public async publishPlayerBack(): Promise<void> {
        if (this.play_phase() === GamePhaseEnum.FINISHED) return;
        const keyid = this.game_keyid();
        const uId = this.personal_seat_u_id();
        if (!keyid || !uId || !this.is_ws_connected()) return;

        try {
            await this.api.sdk.graphql.ws.gameEngine?.publishPlayerBack({
                input: { keyid, u_id: uId },
            });
        } catch (error: unknown) {
            this.log.warn('[GameState] publishPlayerBack failed', error);
        }
    }
    /* NEWCODE */

    /* OLDCODE: removed extra game.find query; play.seats from publicStart / game.publish.play is the single source of truth
    private async hydrateSeatUsersIfMissing(keyid: string, play?: GameStatePlayOutputDto | null): Promise<void> {
        const seatsObj = play?.seats as Record<string, any> | undefined;
        if (!seatsObj) return;

        const missingHumanSeat = Object.values(seatsObj).some((s: any) => {
            if (!s?.u_id) return false;
            const userObj = s.user || s.fr_user;
            return !(s.user_fullname || s.fullname || s.user_username || s.username || userObj?.username || userObj?.fname);
        });
        if (!missingHumanSeat) return;

        try {
            const resp = await this.api.sdk.graphql.game.find({
                selection: {
                    rows: {
                        id: true,
                        owner_u_id: true,
                        fr_owner_user: {
                            id: true,
                            username: true,
                            fname: true,
                            lname: true,
                        },
                        fr_game_seats: {
                            id: true,
                            u_id: true,
                            user_disconnected: true,
                            fr_user: {
                                id: true,
                                username: true,
                                fname: true,
                                lname: true,
                            },
                        },
                    },
                },
                input: {
                    where: { keyid: { _eq: keyid } },
                },
            });

            const row = (resp?.data as any)?.rows?.[0];
            if (!row) return;

            const seatList = Array.isArray(row.fr_game_seats) ? row.fr_game_seats : [];
            const updates: Record<number, { u_id?: number; user?: any; user_disconnected?: boolean }> = {};
            for (const seat of seatList) {
                const seatId = Number(seat?.id);
                if (!Number.isFinite(seatId) || !seat?.u_id) continue;
                const user = seat.fr_user ?? (seat.u_id === row.owner_u_id ? row.fr_owner_user : undefined);
                if (user) {
                    updates[seatId] = {
                        u_id: Number(seat.u_id),
                        user,
                        user_disconnected: Boolean(seat.user_disconnected),
                    };
                }
            }

            if (Object.keys(updates).length > 0) {
                this._seatUsersBySeatId.update((map) => ({ ...updates, ...map }));
            }
        } catch (error: unknown) {
            this.log.warn('[GameState] hydrateSeatUsersIfMissing failed', error);
        }
    }
    OLDCODE */

    // NEWCODE
    public async respondToJoinRequest(requesterUId: number, decision: 'ACCEPT' | 'DECLINE'): Promise<void> {
        const keyid = this.game_keyid();
        const responderUId = this.personal_seat_u_id();
        if (!keyid || !responderUId) return;

        /* OLDCODE
        const input: GameStateJoinDecisionInputDto = {
            keyid,
            game_id: this.game_id(),
            requester_u_id: requesterUId,
            responder_u_id: responderUId,
            decision,
        };

        await this.reconnectWsIfNeeded();
        this.api.sdk.graphql.ws.emit(WS_GAME_SUBSCRIBE_JOIN_DECISION, {
            input,
            selections: this.commonSelectionFields,
        });
        OLDCODE */
        /* NEWCODE */
        const input: GameStateJoinDecisionInputDto = {
            keyid,
            game_id: this.game_id(),
            from_u_id: requesterUId,
            to_u_id: responderUId,
            wrkstatus_id: (decision === 'ACCEPT' ? WorkStatusEnumAddon.SUCCESS : WorkStatusEnumAddon.REJECTED) as unknown as WorkStatusEnum,
        };

        await this.reconnectWsIfNeeded();
        await this.api.sdk.graphql.ws.gameEngine?.publishJoinDecision({ input });
        /* NEWCODE */

        this._pendingJoinRequests.update((list) =>
            list.filter((r) => !(r.requester_u_id === requesterUId && r.keyid === keyid)),
        );
    }

    public async publishJoin(): Promise<void> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishJoin({
            input: {
                keyid: game_keyid,
                u_id: this.personal_seat_u_id(),
            },
            selections: this.commonSelectionFields
        });
    }

    // ████ WEB SOCKET CALL PUBLISH CHARLESTONE ████████████████████████████████████████████
    /* OLDCODE
    public async publishCharlestone(tileIds: readonly number[]): Promise<void> {
        // Clear active hint highlights when Charleston pass is submitted
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        let gameAction = GamePlayActionEnumAddon.CHARLESTONST1RIGHT as unknown as GamePlayActionEnum;
        if (this.play_pass_stage() == GameCharlestoneStageEnum.FIRST) {
            switch (this.play_pass_direction()) {
                case GamePhaseFirstRoundDirectionEnum.RIGHT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1RIGHT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseFirstRoundDirectionEnum.LEFT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1LEFT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseFirstRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1ACROSS as unknown as GamePlayActionEnum;
                    break;
            }
        } else if (this.play_pass_stage() == GameCharlestoneStageEnum.SECOND) {
            switch (this.play_pass_direction()) {
                case GamePhaseSecondRoundDirectionEnum.RIGHT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2RIGHT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseSecondRoundDirectionEnum.LEFT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2LEFT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseSecondRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2ACROSS as unknown as GamePlayActionEnum;
                    break;
            }
        }
        else if (this.play_pass_stage() == GameCharlestoneStageEnum.COURTESY) {
            switch (this.play_pass_direction()) {
                case GamePhaseFirstRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.COURTESYPASS as unknown as GamePlayActionEnum;
                    break;
            }
        }
        console.log('Publishing input', {
            keyid: game_keyid,
            gpaction_id: gameAction,
            tile_ids: [...tileIds],
            from_gseat_id: this.personal_seat_id(),//this.play().gseat_id,
            game_id: this.game_id(),
            u_id: this.personal_seat_u_id(),
            rack_id: this.play_current_turn_rack_id()
        });


        await this.api.sdk.graphql.ws.gameEngine?.publishActionCharlestone({
            input: {
                keyid: game_keyid,
                gpaction_id: gameAction,
                tile_ids: [...tileIds],
                from_gseat_id: this.personal_seat_id(),//this.play().gseat_id,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                rack_id: this.play_current_turn_rack_id()
            },
            selections: this.commonSelectionFields,
        });
    }


    // ████ WEB SOCKET CALL PUBLISH CHARLESTONE SECOND ROUND VOTE ████████████████████████████████████████████
    public async publishCharlestoneSecondRoundVote(vote: boolean): Promise<void> {
        // Clear active hint highlights when Charleston vote is submitted
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        let gameAction = GamePlayActionEnumAddon.SECOND_CHARLESTONE_SUBMIT_VOTES as unknown as GamePlayActionEnum;
        if (this.play_pass_stage() == GameCharlestoneStageEnum.SECOND_DECISION) {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCharlestoneSecondVotes({
                input: {
                    keyid: game_keyid,
                    gpaction_id: gameAction,
                    second_votes: vote,
                    id: this.personal_seat_id(),
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                },
                selections: this.commonSelectionFields,
            });
        }


    }

    // ████ WEB SOCKET CALL PUBLISH PICK TILE ████████████████████████████████████████████
    public async publishPickTile(): Promise<void> {
        // Clear active hint highlights when player picks a tile
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishActionPickTile({
            input: {
                keyid: game_keyid,
                gpaction_id: GamePlayActionEnum.PICKFROMWALL,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.play_current_turn_seat_id(),

            },
            selections: this.commonSelectionFields,
        });
    }

    // ████ WEB SOCKET CALL PUBLISH DISCARD TILE ████████████████████████████████████████████
    public async publishDiscardTile(tile_id: number): Promise<void> {
        // Clear active hint highlights when player discards a tile
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishActionDiscardTile({
            input: {
                keyid: game_keyid,
                gpaction_id: GamePlayActionEnum.DISCARD,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.play_current_turn_seat_id(),
                rack_id: this.play_current_turn_rack_id(),
                //seat_id: seatId,
                //rack_id: discardRackId,
                tile_id: tile_id
            },
            selections: this.commonSelectionFields,
        });
    }

    // ████ WEB SOCKET CALL PUBLISH CLAIM ████████████████████████████████████████████
    public async publishClaimAction(action: GamePlayActionEnumAddon, tile_id: number): Promise<void> {
        // Clear active hint highlights on Call, Skip or Mahjong claim
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishActionClaimTile({
            input: {
                keyid: game_keyid,
                gpaction_id: action as unknown as GamePlayActionEnum,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.personal_seat_id(),
                rack_id: this.personal_seat_rack_first_rack_id(),
                tile_id: tile_id
            },
            selections: this.commonSelectionFields,
        });
    }

    public async publishReverseCallTile(): Promise<void> {
        // Clear active hint highlights when reversing a call
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishActionReverseCallTile({
            input: {
                keyid: game_keyid,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.personal_seat_id(),
                rack_id: this.personal_seat_rack_first_rack_id(),
            },
            selections: this.commonSelectionFields,
        });
    }

    // ████ WEB SOCKET JOKER EXCHANGE ████████████████████████████████████████████
    public async publishJokerExchange(targetJokerTileId: number, rackReplacementTileId: number, fromSeatId: number, toSeatId: number, targetRackId: GameRackIDEnumAddon): Promise<void> {
        // Clear active hint highlights on Joker exchange
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

        await this.api.sdk.graphql.ws.gameEngine?.publishActionExchangeJoker({
            input: {
                keyid: game_keyid,
                gpaction_id: GamePlayActionEnumAddon.JOKER_EXCHANGE as unknown as GamePlayActionEnum,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                id: this.personal_seat_id(),
                from_gseat_id: fromSeatId,
                to_gseat_id: toSeatId,
                rack_id: this.personal_seat_rack_first_rack_id() as unknown as GameRackIDEnum,
                to_rack_id: targetRackId as unknown as GameRackIDEnum,
                from_tile_id: rackReplacementTileId,
                joker_tile_id: targetJokerTileId
            },
            selections: this.commonSelectionFields,
        });
    }


    // ████ WEB SOCKET MOVE TILES TO EXPOSURE PANEL BY USER ACTION ████████████████████████████████████████████
    public async publishMoveTilesToExposurePanel(tile_ids: number[], targetRackId: number,): Promise<void> {
        // Clear active hint highlights on moving tiles to exposure panel
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }


        //let action = (tile_ids.length == GamePlayActionEnumAddon.PUNG) ? GamePlayActionEnum.PUNG : (tile_ids.length == GamePlayActionEnumAddon.KONG) ? GamePlayActionEnum.KONG : (tile_ids.length == GamePlayActionEnumAddon.QUINT) ? GamePlayActionEnum.QUINT : GamePlayActionEnum.SEXTET;
        let action = (tile_ids.length == 3) ? GamePlayActionEnumAddon.PUNG : (tile_ids.length == 4) ? GamePlayActionEnumAddon.KONG : (tile_ids.length == 5) ? GamePlayActionEnumAddon.QUINT : GamePlayActionEnumAddon.SEXTET;

        await this.api.sdk.graphql.ws.gameEngine?.publishActionCreateExposure({
            input: {
                keyid: game_keyid,
                gpaction_id: action as unknown as GamePlayActionEnum,
                u_id: this.personal_seat_u_id(),
                seat_id: this.personal_seat_id(),
                rack_id: this.personal_seat_rack_first_rack_id(),
                tile_ids: tile_ids,
            },
            selections: this.commonSelectionFields,
        });
    }


    // ████ WEB SOCKET ORDER PERSONAL RACK TILES BY USER ACTION ████████████████████████████████████████████
    public async publishOderPersonalRackTiles(sortBy: GameTileOrderEnumAddon): Promise<void> {
        // Clear active hint highlights when player sorts rack tiles
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }


        await this.api.sdk.graphql.ws.gameEngine?.publishActionOrderTiles({
            input: {
                keyid: game_keyid,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.personal_seat_id(),
                rack_id: this.personal_seat_rack_first_rack_id(),
                order_mode: sortBy as unknown as GameTileOrderModeEnum,
            },
            selections: this.commonSelectionFields,
        });
    }

    // ████ WEB SOCKET CALL PUBLISH MAHJONG ██████████████████████████████████████████
    public async publishMahjongDeclare(): Promise<void> {
        // Clear active hint highlights on Mahjong call
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) return;

        // TODO: Wait for API SDK support for MAHJONG or use a generic action
        await this.api.sdk.graphql.ws.gameEngine?.publishActionCallMahjong({
            input: {
                keyid: game_keyid,
                gpaction_id: GamePlayActionEnum.MAHJONG,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                seat_id: this.personal_seat_id(),
                rack_id: this.personal_seat_rack_first_rack_id(),
            },
            selections: this.commonSelectionFields,
        });

    }

    // ████ WEB SOCKET CALL PUBLISH DEAD ████████████████████████████████████████████
    // Sends dead hand action call to backend server via GraphQL WebSocket
    public async publishDeclareDead(
        targetSeatId: number,
        reason: GameDeadHandReasonEnum = GameDeadHandReasonEnum.FALSE_MAHJONG
    ): Promise<void> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) return;

        const targetSeat = this.ordered_seats().find(s => s.id === targetSeatId);
        const targetRackId = targetSeat?.racks ? Number(Object.keys(targetSeat.racks)[0]) || GameRackIDEnumAddon.RACK_FIRST : GameRackIDEnumAddon.RACK_FIRST;

        await this.api.sdk.graphql.ws.gameEngine?.publishActionCallDeadHand({
            input: {
                keyid: game_keyid,
                gpaction_id: GamePlayActionEnumAddon.DEAD_HAND_CALL as unknown as GamePlayActionEnum,
                game_id: this.game_id(),
                u_id: this.personal_seat_u_id(),
                id: this.personal_seat_id(),
                from_gseat_id: this.personal_seat_id(),
                to_gseat_id: targetSeatId,
                to_rack_id: (targetRackId || GameRackIDEnumAddon.RACK_FIRST) as unknown as GameRackIDEnum,
                reason: reason,
            },
            selections: this.commonSelectionFields,
        });
    }
    OLDCODE */

    public async publishCharlestone(tileIds: readonly number[]): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.charlestone',
                rawMessage: 'Game session is not active.',
                actionType: 'charleston',
                tileIds,
            });
            return false;
        }

        let gameAction = GamePlayActionEnumAddon.CHARLESTONST1RIGHT as unknown as GamePlayActionEnum;
        if (this.play_pass_stage() == GameCharlestoneStageEnum.FIRST) {
            switch (this.play_pass_direction()) {
                case GamePhaseFirstRoundDirectionEnum.RIGHT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1RIGHT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseFirstRoundDirectionEnum.LEFT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1LEFT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseFirstRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST1ACROSS as unknown as GamePlayActionEnum;
                    break;
            }
        } else if (this.play_pass_stage() == GameCharlestoneStageEnum.SECOND) {
            switch (this.play_pass_direction()) {
                case GamePhaseSecondRoundDirectionEnum.RIGHT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2RIGHT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseSecondRoundDirectionEnum.LEFT:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2LEFT as unknown as GamePlayActionEnum;
                    break;
                case GamePhaseSecondRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.CHARLESTONST2ACROSS as unknown as GamePlayActionEnum;
                    break;
            }
        } else if (this.play_pass_stage() == GameCharlestoneStageEnum.COURTESY) {
            switch (this.play_pass_direction()) {
                case GamePhaseFirstRoundDirectionEnum.ACROSS:
                    gameAction = GamePlayActionEnumAddon.COURTESYPASS as unknown as GamePlayActionEnum;
                    break;
            }
        }

        const rackId = this.play_current_turn_rack_id() || this.personal_seat_rack_first_rack_id();
        return this.executeWsAction('charleston', { tileIds }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCharlestone({
                input: {
                    keyid: game_keyid,
                    gpaction_id: gameAction,
                    tile_ids: [...tileIds],
                    from_gseat_id: this.personal_seat_id(),
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    rack_id: rackId,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH CHARLESTONE SECOND ROUND VOTE ████████████████████████████████████████████
    public async publishCharlestoneSecondRoundVote(vote: boolean): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.submit.charlestone.second.round.vote',
                rawMessage: 'Game session is not active.',
                actionType: 'charleston_vote',
                vote,
            });
            return false;
        }

        if (this.play_pass_stage() != GameCharlestoneStageEnum.SECOND_DECISION) {
            this.emitActionFailure({
                event: 'game.subscribe.action.submit.charlestone.second.round.vote',
                rawMessage: 'Charleston decision stage is no longer active.',
                actionType: 'charleston_vote',
                vote,
            });
            return false;
        }

        const gameAction = GamePlayActionEnumAddon.SECOND_CHARLESTONE_SUBMIT_VOTES as unknown as GamePlayActionEnum;
        return this.executeWsAction('charleston_vote', { vote }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCharlestoneSecondVotes({
                input: {
                    keyid: game_keyid,
                    gpaction_id: gameAction,
                    second_votes: vote,
                    id: this.personal_seat_id(),
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH PICK TILE ████████████████████████████████████████████
    public async publishPickTile(): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.pick.tile',
                rawMessage: 'Game session is not active.',
                actionType: 'pick',
            });
            return false;
        }

        const seatId = this.play_current_turn_seat_id() || this.personal_seat_id();
        return this.executeWsAction('pick', {}, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionPickTile({
                input: {
                    keyid: game_keyid,
                    gpaction_id: GamePlayActionEnum.PICKFROMWALL,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: seatId,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH DISCARD TILE ████████████████████████████████████████████
    public async publishDiscardTile(tile_id: number): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.discard.tile',
                rawMessage: 'Game session is not active.',
                actionType: 'discard',
                tileId: tile_id,
            });
            return false;
        }

        const seatId = this.play_current_turn_seat_id() || this.personal_seat_id();
        const rackId = this.play_current_turn_rack_id() || this.personal_seat_rack_first_rack_id();
        return this.executeWsAction('discard', { tileId: tile_id }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionDiscardTile({
                input: {
                    keyid: game_keyid,
                    gpaction_id: GamePlayActionEnum.DISCARD,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: seatId,
                    rack_id: rackId,
                    tile_id: tile_id,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH CLAIM ████████████████████████████████████████████
    public async publishClaimAction(action: GamePlayActionEnumAddon, tile_id: number): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.claim.tile',
                rawMessage: 'Game session is not active.',
                actionType: 'claim',
                tileId: tile_id,
                claimAction: String(action),
            });
            return false;
        }

        return this.executeWsAction('claim', { tileId: tile_id, claimAction: String(action) }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionClaimTile({
                input: {
                    keyid: game_keyid,
                    gpaction_id: action as unknown as GamePlayActionEnum,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: this.personal_seat_id(),
                    rack_id: this.personal_seat_rack_first_rack_id(),
                    tile_id: tile_id,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    /** Reverse only the server-authorized pending CALL; the API remains authoritative. */
    public async publishReverseCallTile(): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.reverse.call.tile',
                rawMessage: 'Game session is not active.',
                actionType: 'reverse_call',
            });
            return false;
        }

        return this.executeWsAction('reverse_call', {}, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionReverseCallTile({
                input: {
                    keyid: game_keyid,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: this.personal_seat_id(),
                    rack_id: this.personal_seat_rack_first_rack_id(),
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET JOKER EXCHANGE ████████████████████████████████████████████
    public async publishJokerExchange(
        targetJokerTileId: number,
        rackReplacementTileId: number,
        fromSeatId: number,
        toSeatId: number,
        targetRackId: GameRackIDEnumAddon,
    ): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.exchange.joker',
                rawMessage: 'Game session is not active.',
                actionType: 'joker_exchange',
                tileId: targetJokerTileId,
            });
            return false;
        }

        return this.executeWsAction('joker_exchange', { tileId: targetJokerTileId }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionExchangeJoker({
                input: {
                    keyid: game_keyid,
                    gpaction_id: GamePlayActionEnumAddon.JOKER_EXCHANGE as unknown as GamePlayActionEnum,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    id: this.personal_seat_id(),
                    from_gseat_id: fromSeatId,
                    to_gseat_id: toSeatId,
                    rack_id: this.personal_seat_rack_first_rack_id() as unknown as GameRackIDEnum,
                    to_rack_id: targetRackId as unknown as GameRackIDEnum,
                    from_tile_id: rackReplacementTileId,
                    joker_tile_id: targetJokerTileId,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET MOVE TILES TO EXPOSURE PANEL BY USER ACTION ████████████████████████████████████████████
    public async publishMoveTilesToExposurePanel(tile_ids: number[], targetRackId: number): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.create.exposure',
                rawMessage: 'Game session is not active.',
                actionType: 'create_exposure',
                tileIds: tile_ids,
            });
            return false;
        }

        const action = (tile_ids.length == 3)
            ? GamePlayActionEnumAddon.PUNG
            : (tile_ids.length == 4)
                ? GamePlayActionEnumAddon.KONG
                : (tile_ids.length == 5)
                    ? GamePlayActionEnumAddon.QUINT
                    : GamePlayActionEnumAddon.SEXTET;

        return this.executeWsAction('create_exposure', { tileIds: tile_ids }, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCreateExposure({
                input: {
                    keyid: game_keyid,
                    gpaction_id: action as unknown as GamePlayActionEnum,
                    u_id: this.personal_seat_u_id(),
                    seat_id: this.personal_seat_id(),
                    rack_id: this.personal_seat_rack_first_rack_id(),
                    tile_ids: tile_ids,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET ORDER PERSONAL RACK TILES BY USER ACTION ████████████████████████████████████████████
    public async publishOderPersonalRackTiles(sortBy: GameTileOrderEnumAddon): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            this.emitActionFailure({
                event: 'game.subscribe.action.order.tiles',
                rawMessage: 'Game session is not active.',
                actionType: 'order_tiles',
            });
            return false;
        }

        return this.executeWsAction('order_tiles', {}, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionOrderTiles({
                input: {
                    keyid: game_keyid,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: this.personal_seat_id(),
                    rack_id: this.personal_seat_rack_first_rack_id(),
                    order_mode: sortBy as unknown as GameTileOrderModeEnum,
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH MAHJONG ██████████████████████████████████████████
    public async publishMahjongDeclare(): Promise<boolean> {
        this.clearHintMode();
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.emitActionFailure({
                event: 'game.subscribe.action.call.mahjong',
                rawMessage: 'Game session is not active.',
                actionType: 'call_mahjong',
            });
            return false;
        }

        return this.executeWsAction('call_mahjong', {}, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCallMahjong({
                input: {
                    keyid: game_keyid,
                    gpaction_id: GamePlayActionEnum.MAHJONG,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    seat_id: this.personal_seat_id(),
                    rack_id: this.personal_seat_rack_first_rack_id(),
                },
                selections: this.commonSelectionFields,
            });
        });
    }

    // ████ WEB SOCKET CALL PUBLISH DEAD ████████████████████████████████████████████
    // Sends dead hand action call to backend server via GraphQL WebSocket
    public async publishDeclareDead(
        targetSeatId: number,
        reason: GameDeadHandReasonEnum = GameDeadHandReasonEnum.FALSE_MAHJONG,
    ): Promise<boolean> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.emitActionFailure({
                event: 'game.subscribe.action.call.dead.hand',
                rawMessage: 'Game session is not active.',
                actionType: 'call_dead_hand',
            });
            return false;
        }

        const targetSeat = this.ordered_seats().find(s => s.id === targetSeatId);
        const targetRackId = targetSeat?.racks
            ? Number(Object.keys(targetSeat.racks)[0]) || GameRackIDEnumAddon.RACK_FIRST
            : GameRackIDEnumAddon.RACK_FIRST;

        return this.executeWsAction('call_dead_hand', {}, async () => {
            await this.api.sdk.graphql.ws.gameEngine?.publishActionCallDeadHand({
                input: {
                    keyid: game_keyid,
                    gpaction_id: GamePlayActionEnumAddon.DEAD_HAND_CALL as unknown as GamePlayActionEnum,
                    game_id: this.game_id(),
                    u_id: this.personal_seat_u_id(),
                    id: this.personal_seat_id(),
                    from_gseat_id: this.personal_seat_id(),
                    to_gseat_id: targetSeatId,
                    to_rack_id: (targetRackId || GameRackIDEnumAddon.RACK_FIRST) as unknown as GameRackIDEnum,
                    reason: reason,
                },
                selections: this.commonSelectionFields,
            });
        });
    }



    public async setAutoPick(enabled: boolean): Promise<boolean> {
        const prefs = this.personal_user_preferences();
        const uid = prefs?.u_id ?? this.personal_seat_u_id();
        const autoPickValue = enabled ? new Date().toISOString() : null;

        try {
            const where = prefs?.id
                ? [{ id: { equal: String(prefs.id) } }]
                : uid
                    ? [{ u_id: { equal: String(uid) } }]
                    : null;

            if (!where) {
                this.log.warn('[BMGameState] setAutoPick aborted: missing user_preferences id and u_id');
                return false;
            }

            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { auto_pick: autoPickValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                this.log.warn('[BMGameState] setAutoPick update affected 0 rows', resp);
                return false;
            }

            // Update local state only after the database update succeeds
            this._autoPickOverride.set(enabled);
            const currentPersonal = this._personal();
            if (currentPersonal) {
                this._personal.set({
                    ...currentPersonal,
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        auto_pick: autoPickValue,
                    },
                });
            }
            return true;
        } catch (error) {
            this.log.error('[BMGameState] Failed to update auto_pick preference', error);
            return false;
        }
    }



    public async setGameAudio(enabled: boolean): Promise<boolean> {
        const prefs = this.personal_user_preferences();
        const uid = prefs?.u_id ?? this.personal_seat_u_id();
        const soundOffValue = enabled ? null : new Date().toISOString();

        try {
            const where = prefs?.id
                ? [{ id: { equal: String(prefs.id) } }]
                : uid
                    ? [{ u_id: { equal: String(uid) } }]
                    : null;

            if (!where) {
                this.log.warn('[BMGameState] setGameAudio aborted: missing user_preferences id and u_id');
                return false;
            }

            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { sound_off: soundOffValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                this.log.warn('[BMGameState] setGameAudio update affected 0 rows', resp);
                return false;
            }

            // Update local state only after the database update succeeds
            this._soundOffOverride.set(!enabled);
            const currentPersonal = this._personal();
            if (currentPersonal) {
                this._personal.set({
                    ...currentPersonal,
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        sound_off: soundOffValue,
                    },
                });
            }
            return true;
        } catch (error) {
            this.log.error('[BMGameState] Failed to update sound_off preference', error);
            return false;
        }
    }

}
