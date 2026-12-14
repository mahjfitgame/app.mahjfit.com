import {
    GameCharlestoneStageEnum,
    GamePhaseEnum,
    GameTurnStageEnum,
} from "@bfw/api-sdk/graphql/endpoints/business";

export type GameWsConnectionState =
    | "idle"
    | "connecting"
    | "connected"
    | "disconnected"
    | "reconnecting";

export type WsGameActionType =
    | "charleston"
    | "charleston_vote"
    | "pick"
    | "discard"
    | "claim"
    | "reverse_call"
    | "joker_exchange"
    | "create_exposure"
    | "order_tiles"
    | "call_mahjong"
    | "call_dead_hand";

export interface PendingWsAction {
    readonly id: number;
    readonly type: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly startedAt: number;
    readonly baselinePlayRev: number;
    readonly baselinePersonalRev: number;
    readonly baselinePassStage?: unknown;
    readonly baselinePassDirection?: unknown;
    readonly baselinePassRound?: unknown;
    readonly baselineTurnStage?: unknown;
    readonly baselineJokerSeq?: number;
    readonly baselineHandCount?: number;
    readonly baselineDiscardCount?: number;
}

/* OLDCODE
export interface GameActionErrorPayload {
    readonly id: number;
    readonly event: string;
    readonly message: string;
    readonly actionType?: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly isConnectionError?: boolean;
}
OLDCODE */
/* NEWCODE */
export interface GameActionErrorPayload {
    readonly id: number;
    readonly event: string;
    readonly message: string;
    readonly actionType?: WsGameActionType;
    readonly tileId?: number;
    readonly tileIds?: readonly number[];
    readonly vote?: boolean;
    readonly claimAction?: string;
    readonly isConnectionError?: boolean;
    readonly isBusy?: boolean;
}
/* NEWCODE */

const EVENT_TO_ACTION_MAP: ReadonlyArray<readonly [string, WsGameActionType]> = [
    ["action.charlestone", "charleston"],
    ["action.pass_round", "charleston"],
    ["action.submit.charlestone.second.round.vote", "charleston_vote"],
    ["action.pick.tile", "pick"],
    ["action.discard.tile", "discard"],
    ["action.claim.tile", "claim"],
    ["action.skipclaim.tile", "claim"],
    ["action.reverse.call.tile", "reverse_call"],
    ["action.exchange.joker", "joker_exchange"],
    ["action.create.exposure", "create_exposure"],
    ["action.order.tiles", "order_tiles"],
    ["action.call.mahjong", "call_mahjong"],
    ["action.call.dead.hand", "call_dead_hand"],
];

const ACTION_HUMAN_LABELS: Readonly<Record<WsGameActionType, string>> = {
    charleston: "pass tiles",
    charleston_vote: "submit Charleston vote",
    pick: "pick a tile",
    discard: "discard tile",
    claim: "submit claim decision",
    reverse_call: "reverse call",
    joker_exchange: "swap Joker",
    create_exposure: "expose tiles",
    order_tiles: "sort tiles",
    call_mahjong: "declare Mah Jongg",
    call_dead_hand: "declare dead hand",
};

/**
 * Maps an SDK WebSocket error event string to a strongly-typed game action,
 * falling back to the currently in-flight action if the server emitted a
 * generic connection or validation error.
 */
export function resolveActionTypeFromWsEvent(
    event: string | undefined | null,
    fallbackType?: WsGameActionType,
): WsGameActionType | undefined {
    const normalized = String(event ?? "").trim().toLowerCase();
    if (normalized) {
        for (const [suffix, actionType] of EVENT_TO_ACTION_MAP) {
            if (normalized === `game.subscribe.${suffix}` || normalized.endsWith(suffix)) {
                return actionType;
            }
        }
    }
    return fallbackType;
}

/**
 * Produces a concise, player-friendly error message explaining the failure
 * and reassuring the player when their optimistic move was reverted.
 */
export function formatGameActionErrorMessage(
    actionType: WsGameActionType | undefined,
    rawMessage: string | undefined | null,
    isConnectionError = false,
): string {
    const cleaned = String(rawMessage ?? "").trim();
    const isGenericBadRequest =
        !cleaned ||
        /^bad request$/i.test(cleaned) ||
        /^\[ws\]\s*connection error/i.test(cleaned);

    if (isConnectionError) {
        switch (actionType) {
            case "charleston":
                return "Connection lost while passing tiles. Your tiles have been returned to your hand.";
            case "discard":
                return "Connection lost while discarding. Your tile has been returned to your rack.";
            case "pick":
                return "Connection lost while picking a tile. Please try again once reconnected.";
            case "claim":
                return "Connection lost while submitting your call. Restoring game state.";
            case "reverse_call":
                return "Connection lost while reversing your call. Restoring game state.";
            case "joker_exchange":
                return "Connection lost while swapping Joker. Your tile has been returned to your rack.";
            case "create_exposure":
                return "Connection lost while exposing tiles. Your tiles have been returned to your rack.";
            case "call_mahjong":
                return "Connection lost while declaring Mah Jongg. Please try again once reconnected.";
            default:
                return cleaned || "Connection lost. Reconnecting to game server...";
        }
    }

    if (isGenericBadRequest) {
        switch (actionType) {
            case "charleston":
                return "Could not pass tiles right now. Your tiles have been returned to your hand.";
            case "charleston_vote":
                return "Could not submit your Charleston vote. Please try again.";
            case "discard":
                return "Could not discard that tile right now. Your tile has been returned to your rack.";
            case "pick":
                return "Could not pick a tile right now. Syncing your turn state.";
            case "claim":
                return "Could not complete that call. Syncing table state.";
            case "reverse_call":
                return "Could not reverse that call right now.";
            case "joker_exchange":
                return "Could not complete that Joker swap. Your tile has been returned to your rack.";
            case "create_exposure":
                return "Invalid exposure selection. Your tiles have been returned to your rack.";
            case "call_mahjong":
                return "Hand is not eligible for Mah Jongg yet.";
            case "call_dead_hand":
                return "Could not process Dead Hand declaration right now.";
            default:
                return "Action could not be completed. Restoring game state.";
        }
    }

    if (actionType && !cleaned.toLowerCase().includes("reverted") && !cleaned.toLowerCase().includes("returned")) {
        const label = ACTION_HUMAN_LABELS[actionType];
        if (actionType === "charleston") {
            return `Unable to ${label}: ${cleaned}. Tiles returned to your hand.`;
        }
        if (actionType === "discard" || actionType === "joker_exchange" || actionType === "create_exposure") {
            return `Unable to ${label}: ${cleaned}. Tile returned to your rack.`;
        }
    }

    return cleaned;
}

export interface ConfirmStateSnapshot {
    readonly playRev: number;
    readonly personalRev: number;
    readonly personalSeatId?: number;
    readonly phase?: unknown;
    readonly turnStage?: unknown;
    readonly currentTurnSeatId?: number;
    readonly passStage?: unknown;
    readonly passDirection?: unknown;
    readonly passRound?: unknown;
    readonly passSubmissions?: Record<number, unknown>;
    // NEWCODE
    readonly passSubmittedSeatIds?: readonly number[];
    readonly passSecondVotes?: Record<string, boolean>;
    readonly handTileIds: readonly number[];
    readonly discardTileIds: readonly number[];
    readonly hasActiveClaim: boolean;
    readonly claimIntents?: Record<number, unknown>;
    readonly jokerExchangeSeq?: number;
    readonly exposedTileIds: readonly number[];
}

/**
 * Determines whether the latest authoritative server snapshot confirms that
 * an in-flight optimistic action has completed on the backend.
 */
export function isPendingActionConfirmed(
    pending: PendingWsAction,
    snapshot: ConfirmStateSnapshot,
): boolean {
    const mySeatId = snapshot.personalSeatId;

    switch (pending.type) {
        case "charleston": {
            if (snapshot.phase !== GamePhaseEnum.PASSING) return true;
            if (
                snapshot.passStage !== pending.baselinePassStage ||
                snapshot.passDirection !== pending.baselinePassDirection ||
                snapshot.passRound !== pending.baselinePassRound
            ) {
                return true;
            }
            if (mySeatId != null) {
                // NEWCODE: server play.pass.submitted_seat_ids confirms submission while waiting for other humans
                if (snapshot.passSubmittedSeatIds?.includes(mySeatId)) {
                    return true;
                }
                const sub = snapshot.passSubmissions?.[mySeatId];
                if (Array.isArray(sub) ? sub.length > 0 : Boolean(sub)) {
                    return true;
                }
            }
            if (
                pending.tileIds &&
                pending.tileIds.length > 0 &&
                snapshot.personalRev > pending.baselinePersonalRev
            ) {
                const handSet = new Set(snapshot.handTileIds);
                const passedTilesGone = pending.tileIds.every((id) => !handSet.has(Number(id)));
                if (passedTilesGone) return true;
            }
            return false;
        }
        case "charleston_vote": {
            if (snapshot.phase !== GamePhaseEnum.PASSING) return true;
            if (snapshot.passStage !== GameCharlestoneStageEnum.SECOND_DECISION) return true;
            if (mySeatId != null && snapshot.passSecondVotes && String(mySeatId) in snapshot.passSecondVotes) {
                return true;
            }
            return false;
        }
        case "pick": {
            if (snapshot.turnStage !== GameTurnStageEnum.NEED_PICK) return true;
            if (
                pending.baselineHandCount !== undefined &&
                snapshot.handTileIds.length > pending.baselineHandCount
            ) {
                return true;
            }
            return false;
        }
        case "discard": {
            if (pending.tileId != null) {
                const handSet = new Set(snapshot.handTileIds);
                const discardSet = new Set(snapshot.discardTileIds);
                if (discardSet.has(pending.tileId) || !handSet.has(pending.tileId)) {
                    return true;
                }
            }
            if (
                snapshot.turnStage !== pending.baselineTurnStage &&
                snapshot.turnStage !== GameTurnStageEnum.NEED_DISCARD
            ) {
                return true;
            }
            return false;
        }
        case "claim": {
            if (!snapshot.hasActiveClaim) return true;
            if (mySeatId != null && snapshot.claimIntents && mySeatId in snapshot.claimIntents) {
                return true;
            }
            if (snapshot.turnStage !== pending.baselineTurnStage) return true;
            return false;
        }
        case "reverse_call": {
            if (snapshot.turnStage !== GameTurnStageEnum.NEED_EXPOSURE) return true;
            if (mySeatId != null && snapshot.currentTurnSeatId !== mySeatId) return true;
            return false;
        }
        case "create_exposure": {
            if (snapshot.turnStage !== GameTurnStageEnum.NEED_EXPOSURE) return true;
            if (pending.tileIds && pending.tileIds.length > 0) {
                const exposedSet = new Set(snapshot.exposedTileIds);
                if (pending.tileIds.every((id) => exposedSet.has(Number(id)))) {
                    return true;
                }
            }
            return false;
        }
        case "joker_exchange": {
            if (
                pending.baselineJokerSeq !== undefined &&
                snapshot.jokerExchangeSeq !== undefined &&
                snapshot.jokerExchangeSeq > pending.baselineJokerSeq
            ) {
                return true;
            }
            if (pending.tileId != null) {
                const handSet = new Set(snapshot.handTileIds);
                if (handSet.has(pending.tileId)) return true;
            }
            return false;
        }
        case "order_tiles":
            return snapshot.personalRev > pending.baselinePersonalRev;
        case "call_mahjong":
            return (
                snapshot.phase === GamePhaseEnum.FINISHED ||
                snapshot.turnStage !== pending.baselineTurnStage
            );
        case "call_dead_hand":
            return snapshot.playRev > pending.baselinePlayRev;
    }
}
