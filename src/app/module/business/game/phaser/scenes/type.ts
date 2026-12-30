// file: src/app/module/business/game/phaser/scenes/type.ts
import { GameHapticType } from "../../type";
import { DeviceLayoutState, PassDirection, TableLayout } from "../type";

import { TourTargetMap } from "../../tour/type";

import { GameCharlestoneStageEnum, GamePhaseEnum } from "@bfw/api-sdk/graphql/endpoints/business";


import { GameDeadHandReasonEnum, GamePlayActionEnum, GameTileEntity, GameTileEntityGSDto } from "@bfw/api-sdk/graphql/endpoints/business";

export type TableSeat = "top" | "right" | "bottom" | "left";

export type CallCombination = GamePlayActionEnum;

/** A discard announced by the future game API/WebSocket for the local player to evaluate. */
export interface TileCallOffer {
  readonly discard: GameTileEntity;
  readonly discardedBy: Exclude<TableSeat, "bottom">;
}

/** Client-side intent only; the backend remains responsible for accepting the call. */
export interface TileCallDecision {
  readonly discardId: number;
  readonly discardedBy: Exclude<TableSeat, "bottom">;
  readonly action: "call" | "skip";
  readonly combination?: CallCombination;
  readonly tileIds?: readonly number[];
}

/** Temporary local-only trigger used to exercise the Call UI before WebSocket wiring. */
export interface DemoDiscardRequest {
  readonly seat: Exclude<TableSeat, "bottom">;
  readonly requestId: number;
}

/** UI-only win notification. The server remains the authority for a Mah Jongg win. */
export interface MahjongWinCelebration {
  readonly winner: TableSeat;
  readonly requestId: number;
  readonly opponentHands?: Record<string, number[]>;
}


// one confetti piece on the game table, all values are css strings
export interface MahjongConfettiPiece {
  readonly kind: 'rain' | 'burst';
  readonly left: string;
  readonly top: string;
  readonly width: string;
  readonly height: string;
  readonly background: string;
  readonly fallDuration: string;
  readonly fallDelay: string;
  readonly startRotate: string;
  readonly endRotate: string;
  // rain only: how far the piece falls
  readonly fallDistance: string;
  // burst only: how far the piece flies sideways, up, and then drops
  readonly burstX: string;
  readonly burstY: string;
  readonly burstDrop: string;
}


/** A resolved server claim that needs a short, frontend-only discard presentation. */
/* OLDCODE
export interface ResolvedClaimPresentation {
  readonly key: string;
  readonly tile: GameTileEntityGSDto;
  readonly discardedBy: TableSeat;
}
OLDCODE */

export interface ResolvedClaimPresentation {
  readonly key: string;
  readonly tile: GameTileEntityGSDto;
  readonly discardedBy: TableSeat;
  readonly calledBy?: TableSeat;
}


/** Server-supplied away state for the local moderation prompt. */
export interface PlayerAwayNotice {
  readonly seat: Exclude<TableSeat, "bottom">;
  readonly playerName: string;
  readonly awaySinceMs: number;
  readonly requestId: number;
  readonly removeAfterMs?: number;
}

export interface PlayerRemovalRequest {
  /** The player chosen in the popup. The server must approve the removal. */
  readonly seat: Exclude<TableSeat, "bottom">;
  /** Matches the server notice that opened the popup. */
  readonly requestId: number;
}

export type DeadHandReason = GameDeadHandReasonEnum;

/** Client claim only; server validation determines whether either hand is dead. */
export interface DeadHandClaim {
  /** The opponent whose hand is being challenged. */
  readonly targetSeat: Exclude<TableSeat, "bottom">;
  /** The reason selected by the local player. */
  readonly reason: DeadHandReason;
}

/** A request from a waiting player. It is automatically removed after 15 seconds. */
export interface JoinTableRequest {
  readonly requestId: string;
  readonly playerName: string;
  readonly expiresAtMs?: number;
}


export interface JoinTableRequestDecision {
  readonly requestId: string;
  readonly action: "accept" | "decline";
}

export interface TileRuntime {
  readonly vm: GameTileEntity;
  readonly image: Phaser.GameObjects.Image;
  slotIndex: number;
  selected: boolean;
  isDragging: boolean;
  zone: "rack" | "discard" | "pass" | "exposure";
}


/* OLDCODE
export interface TableSceneCallbacks {
  readonly getUsername: () => string;
OLDCODE */

export interface TableSceneCallbacks {
  readonly getUsername: () => string;
  readonly getPlayerName?: (seat: TableSeat) => string;
  // NEWCODE: returns true when 2+ real humans are connected (used to defer Charleston animation until round resolves)
  readonly isMultiHumanGame?: () => boolean;
  // NEWCODE: returns true when the given seat is controlled by a bot (u_id == null or user_disconnected != null)
  readonly isBotSeat?: (seat: TableSeat) => boolean;

  readonly onSelectionChanged: (ids: readonly number[]) => void;
  readonly onPassCompleted: (payload: { readonly tileIds: readonly number[]; readonly direction: PassDirection }) => void;
  readonly onPassWaitingStateChanged?: (payload: { readonly tileIds: readonly number[]; }) => void;
  onHaptic?: (type: GameHapticType) => void;
  onSortRequested?: (mode: "rank" | "suit") => void;
  // NEWCODE
  onCardRequested?: () => void;
  // NEWCODE
  onMahjongDeclare?: () => void;
  onHudAction?: (action: HudActionKey) => void;
  readonly getDeviceLayout: (width: number, height: number) => DeviceLayoutState;
  readonly onMobileHeaderChanged: (collapsed: boolean) => void;
  readonly onTileCallDecision: (decision: TileCallDecision) => void;
  readonly onPlayerRemovalRequested: (request: PlayerRemovalRequest) => void;
  /** Opens the native reason-selection dialog after a table seat is chosen. */
  readonly onDeadHandClaimPrompt: (targetSeat: Exclude<TableSeat, "bottom">) => void;
  readonly onTemporaryDiscardCompleted: () => void;
  /** Starts a new local table after the user selects Restart Game. */
  readonly onRestartGame: () => void;

  /** Reloads the current game page after the user selects Reload Game. */
  readonly onReloadGame?: () => void;

  /** Leaves the game page after the user selects Quit Game. */
  readonly onQuitGame: () => void;

  /** Opens the interactive Game Board Tour overlay. */
  readonly onOpenTour?: () => void;

  /** Opens the in-game Help & FAQ popup. */
  readonly onOpenHelpFaq?: () => void;
  /** Alerts the player when Call Dead Hand is tapped outside PLAYING/CLAIM phases. */
  readonly onDeadHandUnavailable?: () => void;
  readonly onHintUnavailable?: () => void;

  /** Publishes live board & HUD target rects for the tour spotlight. */
  readonly onTourTargetsChanged?: (targets: TourTargetMap) => void;

  /** Discard a tile from the local player's rack. */
  readonly onLocalPlayerDiscard: (tileId: number) => void;
  readonly onLocalPlayerExposureCreate?: (tileIds: number[]) => Promise<void>;
  /** Reverses a server-authorized pending CALL before extra tiles are exposed. */
  readonly onLocalPlayerReverseCall?: () => Promise<void>;
  /** Exchanges a joker with a tile from the player's rack */
  readonly onLocalPlayerJokerExchange?: (targetJokerTileId: number, rackReplacementTileId: number, targetSeat: TableSeat) => Promise<void>;
  readonly onLocalPlayerPick: () => void;

  readonly onToggleAutoPick?: (enabled: boolean) => void;

  readonly onToggleGameAudio?: (enabled: boolean) => void;
  readonly onToggleBackgroundMusic?: (enabled: boolean) => void;

  readonly isWsConnected?: () => boolean;
  readonly onWsBlockedAction?: (actionLabel: string) => void;

  /** Updates the crisp HTML wall-count label when its value or layout changes. */
  readonly onWallCountOverlay: (state: WallCountOverlayState) => void;
  /** Updates native mobile player-name labels while Phaser retains their layout. */
  readonly onPlayerLabelOverlay: (states: readonly PlayerLabelOverlayState[]) => void;

  readonly getPlayerAvatar?: (seat: TableSeat) => { readonly photoUrl?: string; readonly initial: string };
  readonly onSeatAvatarOverlay?: (states: readonly SeatAvatarOverlayState[]) => void;

  /** Updates the crisp native points value beside the Phaser points icon. */
  readonly onPointsOverlay: (state: PointsOverlayState) => void;
  /** Lets native overlays yield while a mobile Phaser drawer is open. */
  readonly onMobileDrawerVisibilityChanged: (open: boolean) => void;
  readonly onMobileDrawerOverlay: (state: MobileDrawerOverlayState) => void;
  /** Positions the native mobile header toggle arrow. */
  readonly onMobileHeaderToggleOverlay?: (state: MobileHeaderToggleOverlayState) => void;

  /** Positions the native Material Rounded hamburger menu icon. */
  readonly onHamburgerOverlay?: (state: HamburgerOverlayState) => void;
  /** Positions the native Material Outlined mobile action icon. */
  readonly onMobileActionOverlay?: (state: MobileActionOverlayState) => void;

  /** Positions crisp Material Rounded close buttons on pass/exposure tiles. */
  readonly onTileCloseButtonsOverlay?: (buttons: readonly TileCloseButtonOverlayState[]) => void;


  readonly onInstructionPanelOverlay: (state: InstructionPanelOverlayState) => void;

  /* OLDCODE
  readonly onDiscardAreaOverlay?: (rect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  }) => void;
  OLDCODE */

  readonly onDiscardAreaOverlay?: (rect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly tileWidth?: number;
    readonly tileHeight?: number;
  }) => void;

  readonly isHintTooltipVisible?: () => boolean;

  readonly onClaimPanelOverlay: (state: ClaimPanelOverlayState) => void;
  /** Lets native overlays yield so a Phaser popup can sit above them. */
  readonly onTableOverlayBlocked: (level: TableOverlayBlockLevel) => void;
  /** Draws the native Dead Hand seat picker over the opponent exposures. */
  readonly onDeadHandSeatSelection: (state: DeadHandSeatSelectionState) => void;
  readonly onHeaderLogoLayout: (state: HeaderLogoLayoutState) => void;
  readonly onMahjongButtonOverlay?: (state: MahjongButtonOverlayState) => void;
}

/* OLDCODE
export type TableSfxId =
  | "tile-select"
  | "tile-pass-waiting"
  | "tile-return"
  | "tile-drop"
  | "pass"
  | "pick-tile"
  | "call";
OLDCODE */

export type TableSfxId =
  | "tile-select"
  | "tile-pass-waiting"
  | "tile-return"
  | "tile-drop"
  | "pass"
  | "pick-tile"
  | "call"
  | "charleston-pass"
  | "dead-hand"
  | "skip"
  | "sort-rank"
  | "sort-suit"
  | "wall-game"
  | "mahjong"
  | "joker-exchange"
  | "hint"
  | "error_01"
  | "join-game-request";


export type TableSfxConfig = {
  key: string;
  urls: string[];
  volume: number;
  poolSize: number;
  throttleMs?: number;
};

export interface DiscardGrid {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly paddingX: number;
  readonly paddingY: number;
  readonly gapX: number;
  readonly gapY: number;
  readonly columns: number;
  // NEWCODE
  readonly contentHeight?: number;
}

export interface CharlestonVisualTransfer {
  readonly from: TableSeat;
  readonly to: TableSeat;
  readonly includeBottom: boolean;
}

export interface BotPassVisualTile {
  readonly id: string;
  readonly from: TableSeat;
  readonly to: TableSeat;
  readonly image: Phaser.GameObjects.Container;
}



/// UI LAYOUT MANAGER
/* OLDCODE
export type HudActionKey =
  | "sort"
  | "hint"
  | "dead-hand"
  | "settings"
  | "help";
OLDCODE */

export type HudActionKey =
  | "exit-game"
  | "sort"
  | "hint"
  | "dead-hand"
  | "settings"
  | "help"

  | "tour"

  | "card";



/* OLDCODE
export type HamburgerMenuActionKey =
  | "gameplay-settings"
  | "play-history"
  | "account-billing"
  | "restart-game"
  | "quit-exit"
  | "log-out";
OLDCODE */

export type HamburgerMenuActionKey =
  | "reload-game"
  | "restart-game"
  | "quit-exit";



export enum SettingsSubmenuActionEnum {
  BACK = "settings:back",
  TOGGLE_AUTO_PICK = "settings:toggle-auto-pick",
  TOGGLE_MICROPHONE = "settings:toggle-microphone",
  TOGGLE_GAME_AUDIO = "settings:toggle-game-audio",

  TOGGLE_BACKGROUND_MUSIC = "settings:toggle-background-music",

  CHANGE_BACKGROUND = "settings:change-background",
  CHANGE_TILES = "settings:change-tiles",
  RESTART_GAME = "settings:restart-game",
  CALL_DEAD_HAND = "settings:call-dead-hand",

  TOUR = "settings:tour",

  HELP = "settings:help",
}


export interface HudImageButton {
  readonly key: string;
  readonly image: Phaser.GameObjects.Image;
  readonly normalTexture: string;
  readonly hoverTexture: string;
  readonly activeTexture: string;
  isPressed: boolean;
}
type OverlayMenuSide = "left" | "right";

/* OLDCODE
export interface UiLayoutCallbacks {
  readonly onHudAction?: (action: HudActionKey) => void;
OLDCODE */

export interface UiLayoutCallbacks {
  readonly getUsername?: () => string;
  readonly getPlayerName?: (seat: TableSeat) => string;
  // NEWCODE: returns true when 2+ real humans are connected (used to defer Charleston animation until round resolves)
  readonly isMultiHumanGame?: () => boolean;
  // NEWCODE: returns true when the given seat is controlled by a bot (u_id == null or user_disconnected != null)
  readonly isBotSeat?: (seat: TableSeat) => boolean;
  readonly onHudAction?: (action: HudActionKey) => void;

  readonly onToggleAutoPick?: (enabled: boolean) => void;

  readonly onToggleGameAudio?: (enabled: boolean) => void;
  readonly onToggleBackgroundMusic?: (enabled: boolean) => void;

  /** Applies the explicit sort mode chosen from the Sort dropdown. */
  readonly onSortRequested?: (mode: "rank" | "suit") => void;
  readonly onPrimaryAction?: () => void;
  readonly onMahjongDeclare?: () => void;
  readonly onMahjongButtonOverlay?: (state: MahjongButtonOverlayState) => void;
  readonly onPickSeatChange?: (seat: TableSeat) => void;
  readonly onHamburgerMenuAction?: (action: HamburgerMenuActionKey) => void;
  /** Positions the native HTML wall-count label over the Phaser tile icon. */
  readonly onWallCountOverlay?: (state: WallCountOverlayState) => void;
  /** Positions native mobile player-name labels over the Phaser table. */
  readonly onPlayerLabelOverlay?: (states: readonly PlayerLabelOverlayState[]) => void;

  readonly getPlayerAvatar?: (seat: TableSeat) => { readonly photoUrl?: string; readonly initial: string };
  readonly onSeatAvatarOverlay?: (states: readonly SeatAvatarOverlayState[]) => void;

  /** Positions the native mobile points value beside its Phaser icon. */
  readonly onPointsOverlay?: (state: PointsOverlayState) => void;
  /** Reports whether a hamburger or action drawer currently covers the table. */
  readonly onMobileDrawerVisibilityChanged?: (open: boolean) => void;
  readonly onMobileDrawerOverlay?: (state: MobileDrawerOverlayState) => void;
  /** Positions the native mobile header toggle arrow. */
  readonly onMobileHeaderToggleOverlay?: (state: MobileHeaderToggleOverlayState) => void;

  /** Positions the native Material Rounded hamburger menu icon. */
  readonly onHamburgerOverlay?: (state: HamburgerOverlayState) => void;
  /** Positions the native Material Outlined mobile action icon. */
  readonly onMobileActionOverlay?: (state: MobileActionOverlayState) => void;

  /** Positions crisp Material Rounded close buttons on pass/exposure tiles. */
  readonly onTileCloseButtonsOverlay?: (buttons: readonly TileCloseButtonOverlayState[]) => void;


  /** Positions and fills the native instruction card over the table centre. */
  readonly onInstructionPanelOverlay?: (state: InstructionPanelOverlayState) => void;
  readonly onClaimPanelOverlay?: (state: ClaimPanelOverlayState) => void;
  readonly isHintTooltipVisible?: () => boolean;
  readonly logoTextureKey?: string;

  /** Publishes live board & HUD target rects for the tour spotlight. */
  readonly onTourTargetsChanged?: (targets: TourTargetMap) => void;

}

export interface MahjongButtonOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly fontSize: number;
  readonly shadowY: number;
  readonly shadowBlur: number;
}

export interface WallCountOverlayState {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly fontSize: number;
  readonly visible: boolean;
  readonly iconX: number;
  readonly iconY: number;
  readonly iconSize: number;
}

export type PlayerLabelOverlayKey = "top" | "right" | "left" | "bottom";

/** Browser-native player label positioned from the Phaser table layout. */
export interface PlayerLabelOverlayState {
  readonly key: PlayerLabelOverlayKey;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly fontSize: number;
  readonly color: string;
  readonly angle: 0 | 90 | -90;
  readonly visible: boolean;
}

/* NEWCODE: circular user avatar / initial rendered at the start of each exposure panel */
export interface SeatAvatarOverlayState {
  readonly key: PlayerLabelOverlayKey;
  readonly photoUrl?: string;
  readonly initial: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly visible: boolean;
}


/** Browser-native points value positioned from the Phaser HUD layout. */
export interface PointsOverlayState {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly fontSize: number;
  readonly visible: boolean;
  readonly iconX: number;
  readonly iconY: number;
  readonly iconSize: number;
}

/** Browser-native toggle button for the mobile header layout. */
export interface MobileHeaderToggleOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly icon: string;
}


export interface HamburgerOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly fontSize: number;
  readonly color: string;
}



export interface MobileActionOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly fontSize: number;
  readonly color: string;
}



export interface TileCloseButtonOverlayState {
  readonly tileId: number;
  readonly kind: "pass" | "exposure";
  readonly x: number;
  readonly y: number;
  readonly size: number;
}


/**
 * Primary action button inside the instruction panel (PICK / PASS / DISCARD).
 * Coordinates are relative to the panel's top-left corner.
 */
export interface InstructionPanelButtonState {
  readonly label: string;
  readonly enabled: boolean;
  readonly action?: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly fontSize: number;
  readonly shadowY: number;
  readonly shadowBlur: number;
  readonly background?: string;
  readonly color?: string;
}

/**
 * The centre "YOUR TURN" card. Phaser owns every coordinate through the layout
 * engine; the browser paints the card, its text, and its button so the copy
 * stays sharp at any device pixel ratio.
 */
// OLDCODE
// export interface InstructionPanelOverlayState {
//   readonly visible: boolean;
//   readonly x: number;
//   readonly y: number;
//   readonly width: number;
//   readonly height: number;
//   readonly radius: number;
//   readonly borderWidth: number;
//   readonly shadowY: number;
//   readonly shadowBlur: number;
//   readonly title: string;
//   readonly titleFontSize: number;
//   readonly body: string;
//   readonly bodyFontSize: number;
//   readonly contentTop: number;
//   readonly contentBottom: number;
//   readonly titleGap: number;
//   readonly button: InstructionPanelButtonState;
//   readonly secondaryButton?: InstructionPanelButtonState;
// }
// OLDCODE

export interface InstructionPanelOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly borderWidth: number;
  readonly shadowY: number;
  readonly shadowBlur: number;
  /** Emphasised heading line, e.g. "YOUR TURN". */
  readonly title: string;
  readonly titleFontSize: number;
  /** Remaining copy below the heading, newline separated. */
  readonly body: string;
  readonly bodyFontSize: number;
  /**
   * Vertical band reserved for the copy, relative to the card's top-left.
   * The copy is centred inside it, which keeps it clear of the button on
   * every screen size instead of relying on a fixed centre point.
   */
  readonly contentTop: number;
  readonly contentBottom: number;
  readonly titleGap: number;
  readonly button: InstructionPanelButtonState;
  readonly secondaryButton?: InstructionPanelButtonState;
  readonly isPersonalTurn?: boolean;
  readonly pulse?: boolean;
  readonly backgroundColor?: string;
  readonly textColor?: string;
  //
  readonly exposureBuildCount?: number;
  //
}


export interface ClaimPanelOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly borderWidth: number;
  readonly shadowY: number;
  readonly shadowBlur: number;

  // Coordinates for the Tile image
  readonly tileX: number;
  readonly tileY: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly tileDataUrl?: string;

  readonly pickButton?: InstructionPanelButtonState;
  /* OLDCODE
  readonly callButton: InstructionPanelButtonState;
  readonly skipButton: InstructionPanelButtonState;
  readonly mahjongButton: InstructionPanelButtonState;
  OLDCODE */

  readonly callButton?: InstructionPanelButtonState;
  readonly skipButton?: InstructionPanelButtonState;
  readonly mahjongButton?: InstructionPanelButtonState;

}

/** One selectable opponent hand in the Dead Hand seat step. */
export interface DeadHandSeatOption {
  readonly seat: Exclude<TableSeat, "bottom">;
  /** Highlight box over that seat's exposure, in CSS pixels. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Material Symbols ligature pointing at the seat. */
  readonly arrowIcon: string;
  readonly arrowX: number;
  readonly arrowY: number;
}

/**
 * First Dead Hand step: pick which opponent's hand to call dead.
 *
 * Phaser resolves the exposure boxes from the layout engine; the browser draws
 * the dimmer, highlights, arrows, and copy so the text stays sharp.
 */
export interface DeadHandSeatSelectionState {
  readonly visible: boolean;
  readonly instruction: string;
  readonly instructionFontSize: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly borderWidth: number;
  readonly arrowFontSize: number;
  readonly options: readonly DeadHandSeatOption[];
}

/**
 * How much of the native overlay layer a Phaser popup currently covers.
 *
 * HTML always composites above the Phaser canvas, so a Phaser popup can only
 * come forward if the native overlays it would sit under step aside.
 *
 * - `none`   nothing open
 * - `center` a centred panel (call/skip, joker swap) over the table middle
 * - `screen` a full-screen dimmer (Mah Jongg win, dead-hand seat selection)
 */
export type TableOverlayBlockLevel = "none" | "center" | "screen";

/** Native visual cover for a Phaser mobile drawer; Phaser retains click handling. */
export interface MobileDrawerOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly items: readonly string[];

  readonly itemKeys?: readonly string[];
  /* NEWCODE: when set, anchor drawer bottom edge here (opens upward) instead of top=y */
  readonly anchorBottom?: number;
  /* NEWCODE */

}

/** Exact logo box supplied from the same Phaser HUD coordinates as the hamburger. */
export interface HeaderLogoLayoutState {
  readonly top: number;
  readonly height: number;
}

export interface LayoutStaticUiOptions {
  readonly username?: string;
  readonly layout: TableLayout;
  readonly renderDpr: number;
  readonly tablePhase: GamePhaseEnum;
  readonly charlestonStage?: GameCharlestoneStageEnum;
  readonly isPersonalTurn: boolean;
  readonly passDirection: PassDirection;
  readonly wallTileCount: number;
  readonly passWaitingCount: number;
  readonly canSubmitPass: boolean;
  readonly isPassAnimating: boolean;
  readonly isPickAnimating: boolean;
  readonly activeSeat: TableSeat;
  readonly canDiscard?: boolean;
  readonly canPickFromWall?: boolean;
}

export interface PassButtonStateOptions {
  readonly layout: TableLayout;
  readonly tablePhase: GamePhaseEnum;
  readonly passWaitingCount: number;
  readonly canSubmitPass: boolean;
  readonly isPassAnimating: boolean;
  readonly isPickAnimating: boolean;
  readonly wallTileCount: number;
  /**
   * When supplied, allows Pick only when the rack and exposure total 13 tiles.
   * Optional so legacy scene callers keep their existing UI behaviour.
   */
  readonly canPickFromWall?: boolean;
  readonly canDiscard?: boolean;
}



//// TILE-INTERACTION

export interface TileInteractionCallbacks {
  readonly canSelectTile: (runtime: TileRuntime) => boolean;
  readonly canStartDrag: (runtime: TileRuntime) => boolean;
  readonly canDropTile: (runtime: TileRuntime, x: number, y: number) => boolean;
  readonly canDiscard: (runtime: TileRuntime, x: number, y: number) => boolean;
  readonly canPass: (runtime: TileRuntime, x: number, y: number) => boolean;
  readonly onTileSelected: (runtime: TileRuntime) => void;
  readonly onTileDropped: (runtime: TileRuntime, x: number, y: number) => void;
  readonly onDragFinished: (runtime: TileRuntime) => void;
  readonly requestAnimation: (runtime: TileRuntime) => void;
}

export interface InteractionRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}









export interface GameLayoutOptions {
  readonly mobileHeaderCollapsed?: boolean;
}
