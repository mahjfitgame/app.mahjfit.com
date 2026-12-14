// src/app/game/scenes/table.scene.ts
import Phaser from "phaser";
//import { ExposurePanelMode, PassAnimationItem, PassDirection, Point, Rect, SafeAreaInsets, TableLayout } from "../type"; // OLDCODE
import { ExposurePanelMode, GameTableConfig, PassAnimationItem, PassDirection, Point, Rect, SafeAreaInsets, TableLayout } from "../type";
/* OLDCODE
import { GameCharlestoneStageEnum, GamePhaseEnum, GameTileEntityGSDto, TileCategoryEnumAddon, GamePhaseFirstRoundDirectionEnum, GamePhaseSecondRoundDirectionEnum, GameTurnStageEnum, GameTurnStageEnuAddon, GamePlayActionEnumAddon } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { GameCharlestoneStageEnum, GamePhaseEnum, GameTileEntityGSDto, TileCategoryEnumAddon, GamePhaseFirstRoundDirectionEnum, GamePhaseSecondRoundDirectionEnum, GameTurnStageEnum, GameTurnStageEnuAddon, GamePlayActionEnumAddon, GamePlayActionEnum } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
import { PhaserAnimation } from "../animation";
import { PhaserFlow } from "../flow";
import { PhaserSound } from "../sound";
import { PhaserState } from "../state";
import { PhaserInteraction } from "../interaction";
import { PhaserLayoutUi } from "../layout/ui";
/* OLDCODE
import { ANIMATION_SPEED, CLAIM_DISCARD_FLIGHT_MS, CLAIM_RECOGNITION_BEAT_MS, CLAIM_TRANSFER_FLIGHT_MS, COLOR_BLUE, COLOR_BLUE_NUM, COLOR_FUSHIA, COLOR_FUSHIA_NUM, COLOR_GRAY_NUM, COLOR_LAVENDER_NUM, FONT_FAMILY, GAME_TABLE_CONFIG, ICON_DEADHAND_HOVER, ICON_DEADHAND_NORMAL, ICON_DEADHAND_PRESSED, ICON_HELP_HOVER, ICON_HELP_NORMAL, ICON_HELP_PRESSED, ICON_HINT_HOVER, ICON_HINT_NORMAL, ICON_HINT_PRESSED, ICON_SETTINGS_HOVER, ICON_SETTINGS_NORMAL, ICON_SETTINGS_PRESSED, ICON_SORT_HOVER, ICON_SORT_NORMAL, ICON_SORT_PRESSED } from "../const";
OLDCODE */
/* OLDCODE
import { ANIMATION_SPEED, CLAIM_DISCARD_FLIGHT_MS, CLAIM_RECOGNITION_BEAT_MS, CLAIM_TRANSFER_FLIGHT_MS, COLOR_AVOCADO_NUM, COLOR_BLUE, COLOR_BLUE_NUM, COLOR_FUSHIA, COLOR_FUSHIA_NUM, COLOR_GRAY_NUM, COLOR_LAVENDER_NUM, FONT_FAMILY, GAME_TABLE_CONFIG, ICON_DEADHAND_HOVER, ICON_DEADHAND_NORMAL, ICON_DEADHAND_PRESSED, ICON_HELP_HOVER, ICON_HELP_NORMAL, ICON_HELP_PRESSED, ICON_HINT_HOVER, ICON_HINT_NORMAL, ICON_HINT_PRESSED, ICON_SETTINGS_HOVER, ICON_SETTINGS_NORMAL, ICON_SETTINGS_PRESSED, ICON_SORT_HOVER, ICON_SORT_NORMAL, ICON_SORT_PRESSED } from "../const";
OLDCODE */
/* NEWCODE */
import { ANIMATION_SPEED, CLAIM_DISCARD_FLIGHT_MS, CLAIM_RECOGNITION_BEAT_MS, CLAIM_TRANSFER_FLIGHT_MS, COLOR_AVOCADO, COLOR_AVOCADO_NUM, COLOR_BLUE, COLOR_BLUE_NUM, COLOR_FUSHIA, COLOR_FUSHIA_NUM, COLOR_GRAY_NUM, COLOR_LAVENDER_NUM, FONT_FAMILY, GAME_TABLE_CONFIG, ICON_CARD_SVG, ICON_DEADHAND_HOVER, ICON_DEADHAND_NORMAL, ICON_DEADHAND_PRESSED, ICON_EXITGAME_SVG, ICON_HELP_HOVER, ICON_HELP_NORMAL, ICON_HELP_PRESSED, ICON_HINT_HOVER, ICON_HINT_NORMAL, ICON_HINT_PRESSED, ICON_HINT_SVG, ICON_MORE_SVG, ICON_SETTINGS_HOVER, ICON_SETTINGS_NORMAL, ICON_SETTINGS_PRESSED, ICON_SORT_HOVER, ICON_SORT_NORMAL, ICON_SORT_PRESSED, ICON_SORT_SVG } from "../const";
/* NEWCODE */
import { BotPassVisualTile, CharlestonVisualTransfer, DemoDiscardRequest, DiscardGrid, HamburgerMenuActionKey, HudActionKey, MahjongWinCelebration, ResolvedClaimPresentation, TableOverlayBlockLevel, TableSceneCallbacks, TableSeat, TileCallOffer, TileRuntime, TableSfxConfig, TableSfxId } from "./type";
import { PhaserLayoutGame } from "../layout/game";
import { inject } from "@angular/core";
import { GameHapticType } from "../../type";
import { TILE_ATLAS_1X_JSON, TILE_ATLAS_1X_KEY, TILE_ATLAS_1X_PNG, TILE_ATLAS_2X_JSON, TILE_ATLAS_2X_KEY, TILE_ATLAS_2X_PNG } from "../../const";
import { BMGameService } from "../../service";
/* OLDCODE
import { GameTileEntity, TileCategoryEnum, TileEntity, TileEntityGSDto, TileTypeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { BotLevelModeEnum, GameTileEntity, TileCategoryEnum, TileEntity, TileEntityGSDto, TileTypeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */


export class PhaserScene extends Phaser.Scene {


  private readonly gameLayout = inject(PhaserLayoutGame);


  private readonly callbacks: TableSceneCallbacks;
  //   private readonly config = GAME_TABLE_CONFIG; // OLDCODE
  private config: GameTableConfig & { mobilePortraitRackOffset?: number } = { ...GAME_TABLE_CONFIG };

  // Manager skeletons; existing Scene logic remains the active implementation.
  private readonly tileInteractionManager: PhaserInteraction;
  private readonly passFlowManager: PhaserFlow;
  private readonly animationManager = new PhaserAnimation(this);
  //private readonly uiLayoutManager = new UiLayoutManager();
  private readonly uiLayoutManager: PhaserLayoutUi;
  private readonly soundManager: PhaserSound;
  private readonly stateManager = new PhaserState();

  private readonly logoTextureKey = "majhfit-logo";
  /* NEWCODE */
  private readonly tableWatermarkTextureKey = "table-watermark-logo";
  private tableWatermarkImage?: Phaser.GameObjects.Image;
  /* NEWCODE */

  //private assetLoader!: AssetTextureLoader;

  private get layout(): TableLayout {
    return this.stateManager.layout;
  }

  private set layout(value: TableLayout) {
    this.stateManager.layout = value;
  }


  private bgGraphics!: Phaser.GameObjects.Graphics;
  private tableBgImage!: Phaser.GameObjects.Image;
  private tableBgMaskGraphics!: Phaser.GameObjects.Graphics;
  private tableBgMask!: Phaser.Display.Masks.GeometryMask;
  private graphics!: Phaser.GameObjects.Graphics;
  private get hudTextObjects(): Phaser.GameObjects.Text[] { return this.uiLayoutManager.hudTextObjects; }
  private set hudTextObjects(value: Phaser.GameObjects.Text[]) { this.uiLayoutManager.hudTextObjects = value; }
  private get hudPointsIcon(): Phaser.GameObjects.Container | undefined { return this.uiLayoutManager.hudPointsIcon; }
  private set hudPointsIcon(value: Phaser.GameObjects.Container | undefined) { this.uiLayoutManager.hudPointsIcon = value; }
  private get hudBg(): Phaser.GameObjects.Rectangle | undefined { return this.uiLayoutManager.hudBg; }
  private set hudBg(value: Phaser.GameObjects.Rectangle | undefined) { this.uiLayoutManager.hudBg = value; }
  private get hudActionsContainer(): Phaser.GameObjects.Container | undefined { return this.uiLayoutManager.hudActionsContainer; }
  private set hudActionsContainer(value: Phaser.GameObjects.Container | undefined) { this.uiLayoutManager.hudActionsContainer = value; }
  private get hudActionIconTexts(): Phaser.GameObjects.Text[] { return this.uiLayoutManager.hudActionIconTexts; }
  private set hudActionIconTexts(value: Phaser.GameObjects.Text[]) { this.uiLayoutManager.hudActionIconTexts = value; }
  private get playerLabels(): Phaser.GameObjects.Text[] { return this.uiLayoutManager.playerLabels; }
  private set playerLabels(value: Phaser.GameObjects.Text[]) { this.uiLayoutManager.playerLabels = value; }
  private get usernameText(): Phaser.GameObjects.Text | undefined { return this.uiLayoutManager.usernameText; }
  private set usernameText(value: Phaser.GameObjects.Text | undefined) { this.uiLayoutManager.usernameText = value; }
  private get wallTileBox(): Phaser.GameObjects.Container | undefined { return this.uiLayoutManager.wallTileBox; }
  private set wallTileBox(value: Phaser.GameObjects.Container | undefined) { this.uiLayoutManager.wallTileBox = value; }
  private get wallTileCount(): number { return this.stateManager.wallTileCount; }
  private set wallTileCount(value: number) { this.stateManager.wallTileCount = value; }
  private get pickTargetSeat(): TableSeat { return this.stateManager.pickTargetSeat; }
  private set pickTargetSeat(value: TableSeat) { this.stateManager.pickTargetSeat = value; }
  private get pickSeatSelector(): Phaser.GameObjects.Container | undefined { return this.uiLayoutManager.pickSeatSelector; }
  private set pickSeatSelector(value: Phaser.GameObjects.Container | undefined) { this.uiLayoutManager.pickSeatSelector = value; }
  private get pickSeatButtons(): Phaser.GameObjects.Text[] { return this.uiLayoutManager.pickSeatButtons; }
  private set pickSeatButtons(value: Phaser.GameObjects.Text[]) { this.uiLayoutManager.pickSeatButtons = value; }
  private get isPickAnimating(): boolean { return this.stateManager.isPickAnimating; }
  private set isPickAnimating(value: boolean) { this.stateManager.isPickAnimating = value; }
  private get nextMockTileId(): number { return this.stateManager.nextMockTileId; }
  private set nextMockTileId(value: number) { this.stateManager.nextMockTileId = value; }

  private get allTiles(): Record<number, TileEntityGSDto> { return this.stateManager.allTiles; }
  private set allTiles(value: Record<number, TileEntityGSDto>) { this.stateManager.allTiles = value; }

  private get rackTiles(): readonly GameTileEntity[] { return this.stateManager.rackTiles; }
  private set rackTiles(value: readonly GameTileEntity[]) { this.stateManager.rackTiles = value; }
  private get tileMap(): Map<number, TileRuntime> { return this.stateManager.tileMap; }
  private get selectedIds(): Set<number> { return this.stateManager.selectedIds; }
  private get rackOrder(): number[] { return this.stateManager.rackOrder; }
  private set rackOrder(value: number[]) { this.stateManager.rackOrder = value; }
  private get discardedTileIds(): number[] { return this.stateManager.discardedTileIds; }
  private get activeDragTile(): TileRuntime | undefined { return this.stateManager.activeDragTile; }
  private set activeDragTile(value: TileRuntime | undefined) { this.stateManager.activeDragTile = value; }
  private isWaitingForPickResponse = false;
  /* NEWCODE */
  private animationDuration: number = ANIMATION_SPEED;
  /* NEWCODE */
  /* OLDCODE
  private pendingLocalPickRuntime?: TileRuntime;
  OLDCODE */
  /* OLDCODE
  private pendingLocalPickRuntime?: TileRuntime;
  private pendingLocalPickTileId?: number;
  OLDCODE */
  /* NEWCODE */
  private pendingLocalPickRuntime?: TileRuntime;
  private animatingPickTileId?: number;
  /* NEWCODE */
  private readonly animatingDiscardTileIds = new Set<number>();
  private pendingLocalDiscard?: { tileId: number; originalRackIndex: number };
  /* NEWCODE */
  private passSubmissionGeneration = 0;
  /* NEWCODE */
  /* NEWCODE */
  private lastServerOrder: string = "";
  // NEWCODE
  private isExplicitSortRequested: boolean = false;
  private hasAppliedInitialRackOrder: boolean = false;
  /* NEWCODE */
  // Tracks if the user has manually arranged tiles in their rack via drag-and-drop
  private hasUserManualRackOrder: boolean = false;
  private lastAnySeatDead: boolean = false;
  // NEWCODE: tracks dead status per seat to disable exposure tiles & Joker swaps
  private deadSeats: Record<TableSeat, boolean> = {
    bottom: false,
    right: false,
    top: false,
    left: false,
  };
  /* NEWCODE */
  /* OLDCODE
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number };
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
  OLDCODE */
  /* NEWCODE */
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
  // Lock prevents starting a second Joker swap while one request/animation is already running
  private isJokerSwapInFlight: boolean = false;
  private jokerSwapFallbackTimer?: ReturnType<typeof setTimeout>;
  /* NEWCODE */
  /* NEWCODE */
  // NEWCODE
  private get dragPointerId(): number | undefined { return this.stateManager.dragPointerId; }
  private set dragPointerId(value: number | undefined) { this.stateManager.dragPointerId = value; }

  /* OLDCODE
  private isScrollingDiscard: boolean = false;
  private discardScrollStartY: number = 0;
  private discardScrollStartOffsetY: number = 0;
  private discardScrollY: number = 0;
  OLDCODE */
  /* NEWCODE */
  // Discard area scroll position and smooth movement variables
  private discardScrollStartY: number = 0;
  private discardScrollStartOffsetY: number = 0;
  private discardScrollY: number = 0;
  private discardTargetScrollY: number = 0;
  private discardVelocityY: number = 0;
  private discardLastPointerY: number = 0;
  private discardLastPointerTime: number = 0;
  private isScrollingDiscard: boolean = false;
  /* NEWCODE */

  // NEWCODE
  private leftExposureScrollY: number = 0;
  private rightExposureScrollY: number = 0;
  private topExposureScrollX: number = 0;
  private bottomExposureScrollX: number = 0;
  private rackScrollX: number = 0;
  private isScrollingExposure: "none" | "left" | "right" | "top" | "bottom" = "none";
  private exposureScrollStartVal: number = 0;
  private exposureScrollStartOffset: number = 0;

  private sliderLeftButton?: Phaser.GameObjects.Text;
  private sliderRightButton?: Phaser.GameObjects.Text;
  private discardMaskGraphics!: Phaser.GameObjects.Graphics;
  private discardMask!: Phaser.Display.Masks.GeometryMask;
  private discardContainer!: Phaser.GameObjects.Container;
  private discardDebugGraphics!: Phaser.GameObjects.Graphics;

  private renderDpr = 1;
  private mobileHeaderCollapsed = true;
  private mobileDrawerOpen = false;

  private pendingTileCallOffer?: TileCallOffer;
  private tileCallWindow?: Phaser.GameObjects.Container;
  private pendingTileCallImage?: Phaser.GameObjects.Image;
  private claimTileSprite?: Phaser.GameObjects.Image;
  private readonly opponentDiscardTiles: Phaser.GameObjects.Image[] = [];
  private activeClaimPresentation?: ResolvedClaimPresentation;
  private claimPresentationTimer?: Phaser.Time.TimerEvent;
  /* NEWCODE */
  private activeCallPresentationSeat?: TableSeat;
  private callPresentationTimer?: any;
  /* NEWCODE */
  private deferredClaimVisualUpdates: Array<
    | { readonly type: "claim"; readonly payload: ResolvedClaimPresentation }
    | { readonly type: "exposures"; readonly payload: { bottom: any[], right: any[], top: any[], left: any[] } }
    | { readonly type: "discards"; readonly payload: GameTileEntityGSDto[] }
    | { readonly type: "opponent-discard"; readonly payload: { seat: TableSeat, tile: GameTileEntityGSDto } }
    | { readonly type: "opponent-pick"; readonly payload: { seat: TableSeat } }
    | { readonly type: "mahjong"; readonly payload: MahjongWinCelebration }
  > = [];
  /* NEWCODE */
  private isProcessingVisualQueue = false;
  private queueStepTimer?: Phaser.Time.TimerEvent;
  /* NEWCODE */

  private readonly discardSlotOrder: number[] = [];
  private readonly calledBottomExposureTiles: Phaser.GameObjects.Image[] = [];
  /* NEWCODE */
  private isBottomHandRevealed: boolean = false;
  private readonly revealedBottomHandSprites: Phaser.GameObjects.Image[] = [];
  /* NEWCODE */
  private isBottomWinnerHidden: boolean = false;
  /* NEWCODE */
  private winnerSeatForExposureLabel?: TableSeat;
  private winnerExposureText?: Phaser.GameObjects.Text;
  private winnerExposureTween?: Phaser.Tweens.Tween;
  /* NEWCODE */
  private revealedOpponentTileIds: Record<"top" | "left" | "right", number[]> = {
    top: [],
    left: [],
    right: [],
  };
  /* NEWCODE */
  /* NEWCODE */
  /* OLDCODE
  private readonly calledOpponentExposureTiles: Record<"top" | "left" | "right", Phaser.GameObjects.Image[]> = {
    top: [], left: [], right: []
  };
  OLDCODE */
  /* NEWCODE */
  // Sprites for opponent exposure tiles
  private readonly calledOpponentExposureTiles: Record<"top" | "left" | "right", Phaser.GameObjects.Image[]> = {
    top: [], left: [], right: []
  };

  // Sprites for debug opponent hand tiles (shown only in debug mode)
  private readonly debugOpponentHandTiles: Record<"top" | "left" | "right", Phaser.GameObjects.Image[]> = {
    top: [],
    left: [],
    right: [],
  };
  private latestDebugOpponentHands?: { bottom: any[], right: any[], top: any[], left: any[] };
  /* NEWCODE */
  private readonly calledOpponentExposureTileIds = new Set<number>();
  /* NEWCODE */
  private readonly recentExchangeNaturalTileIds = new Set<number>();
  private opponentJokerExchangeQueue: any[] = [];
  private isOpponentJokerExchangeAnimating = false;
  private activeOpponentJokerCleanup?: () => void;
  private opponentJokerPickWaitTimer?: Phaser.Time.TimerEvent;
  private opponentDiscardWaitTimer?: Phaser.Time.TimerEvent;
  private claimWindowWaitTimer?: Phaser.Time.TimerEvent;
  private pendingPostJokerExposures?: { bottom: any[], right: any[], top: any[], left: any[] };
  /* NEWCODE */
  private activeExposureBuildTileIds: number[] = [];
  private reverseCallInFlight = false;
  private pendingReverseCallVisual?: { readonly tileId: number; readonly x: number; readonly y: number };
  private pendingCallTileId?: number;
  private pendingCallHasExposedRackTile = false;
  private exposureBuildAsset?: string;
  private jokerSwapWindow?: Phaser.GameObjects.Container;
  private pendingJokerSwap?: {
    readonly joker: TileRuntime;
    readonly replacement: TileRuntime;
  };
  private mahjongWinOverlay?: Phaser.GameObjects.Container;
  private mahjongWinTimer?: Phaser.Time.TimerEvent;
  private deadHandSeatSelectionOpen = false;
  private tableOverlayBlockLevel: TableOverlayBlockLevel = "none";
  private demoDiscardSequence = 0;
  private demoDiscardRequestId = 0;

  /* OLDCODE
  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 2);
  }
  OLDCODE */
  /* NEWCODE */
  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 3);
  }
  /* NEWCODE */

  private get hudMenuOpen(): boolean { return this.uiLayoutManager.hudMenuOpen; }
  private set hudMenuOpen(value: boolean) { this.uiLayoutManager.hudMenuOpen = value; }
  private get hudMenuItems(): Phaser.GameObjects.Text[] { return this.uiLayoutManager.hudMenuItems; }
  private set hudMenuItems(value: Phaser.GameObjects.Text[]) { this.uiLayoutManager.hudMenuItems = value; }


  private get dragStartByTileId(): Map<number, { x: number; y: number }> { return this.stateManager.dragStartByTileId; }
  private get dragThresholdPx(): number { return this.stateManager.dragThresholdPx; }
  private get suppressTapByTileId(): Set<number> { return this.stateManager.suppressTapByTileId; }
  private get passTrayClones(): Phaser.GameObjects.Image[] { return this.stateManager.passTrayClones; }
  private set passTrayClones(value: Phaser.GameObjects.Image[]) { this.stateManager.passTrayClones = value; }
  private get passAnimationClones(): Phaser.GameObjects.GameObject[] { return this.stateManager.passAnimationClones; }
  private set passAnimationClones(value: Phaser.GameObjects.GameObject[]) { this.stateManager.passAnimationClones = value; }
  private get passDirection(): PassDirection { return this.stateManager.passDirection; }
  private set passDirection(value: PassDirection) { this.stateManager.passDirection = value; }
  private tablePhase: GamePhaseEnum = GamePhaseEnum.LOBBY;
  private turnStage: GameTurnStageEnum = GameTurnStageEnum.NEED_DISCARD;
  private pendingClaimTileId: number | undefined;
  private get canDiscard(): boolean { return this.stateManager.canDiscard; }
  private set canDiscard(value: boolean) { this.stateManager.canDiscard = value; }
  /* NEWCODE */
  private get canPick(): boolean { return this.stateManager.canPick; }
  private set canPick(value: boolean) { this.stateManager.canPick = value; }
  /* NEWCODE */
  private get currentPassDestination(): TableSeat { return this.stateManager.currentPassDestination; }
  private set currentPassDestination(value: TableSeat) { this.stateManager.currentPassDestination = value; }
  private get activeSeat(): TableSeat { return this.stateManager.activeSeat; }
  private set activeSeat(value: TableSeat) { this.stateManager.activeSeat = value; }
  private get passWaitingTileIds(): number[] { return this.stateManager.passWaitingTileIds; }
  // NEWCODE: tracks connected human opponent seats already staged into waiting area for current round
  private stagedHumanOpponentSeats = new Set<TableSeat>();
  private get passCloseButtons(): Map<number, Phaser.GameObjects.Container> { return this.stateManager.passCloseButtons; }
  private get exposureCloseButtons(): Map<number, Phaser.GameObjects.Container> { return this.stateManager.exposureCloseButtons; }
  private get passWaitingAreaGraphics(): Phaser.GameObjects.Graphics | undefined { return this.stateManager.passWaitingAreaGraphics; }
  private set passWaitingAreaGraphics(value: Phaser.GameObjects.Graphics | undefined) { this.stateManager.passWaitingAreaGraphics = value; }
  private get jokerTooltip(): Phaser.GameObjects.Container | undefined { return this.stateManager.jokerTooltip; }
  private set jokerTooltip(value: Phaser.GameObjects.Container | undefined) { this.stateManager.jokerTooltip = value; }
  private get doubleTapMs(): number { return this.stateManager.doubleTapMs; }
  private get lastTapAtByTileId(): Map<number, number> { return this.stateManager.lastTapAtByTileId; }
  private get isPassAnimating(): boolean { return this.stateManager.isPassAnimating; }
  private set isPassAnimating(value: boolean) { this.stateManager.isPassAnimating = value; }
  private get passWaitingTileScale(): number { return this.stateManager.passWaitingTileScale; }
  private get passCloseButtonScale(): number { return this.stateManager.passCloseButtonScale; }
  private get activeRackAtlasKey(): string | undefined { return this.stateManager.activeRackAtlasKey; }
  private set activeRackAtlasKey(value: string | undefined) { this.stateManager.activeRackAtlasKey = value; }
  private get pendingAtlasRefresh(): boolean { return this.stateManager.pendingAtlasRefresh; }
  private set pendingAtlasRefresh(value: boolean) { this.stateManager.pendingAtlasRefresh = value; }
  private safeAreaInsets: SafeAreaInsets = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  };
  private readonly botPassVisualTiles: BotPassVisualTile[] = [];
  private botPassVisualSequence = 0;
  private isBotPassVisualAnimating = false;

  private hasCompletedFirstCharlestonVisualPass = false;
  /* OLDCODE
  private charlestonState?: { stage?: GameCharlestoneStageEnum };
  OLDCODE */
  /* NEWCODE */
  private charlestonState?: { stage?: GameCharlestoneStageEnum; round?: number; direction?: string; count?: number };
  private lastHandledPassStage?: GameCharlestoneStageEnum;
  private lastHandledPassRound?: number;
  /* NEWCODE */
  private instructionPanelBg?: Phaser.GameObjects.Graphics;

  private lastSubmittedPassDestination?: TableSeat;
  private botAutoStagedDestination?: TableSeat;

  private readonly botPassWaitingPauseMs = 320;
  private readonly botPassMoveDurationMs = 620;
  private readonly botPassCommitDurationMs = 520;


  //constructor(callbacks: TableSceneCallbacks) {
  constructor(
    private readonly gameService: BMGameService,
    callbacks: TableSceneCallbacks
  ) {
    super({ key: "table-scene" });
    this.callbacks = callbacks;

    /* OLDCODE
        this.uiLayoutManager = new PhaserLayoutUi({
          logoTextureKey: this.logoTextureKey,
          onHudAction: (action) => this.handleHudAction(action),
    OLDCODE */
    /* NEWCODE */
    this.uiLayoutManager = new PhaserLayoutUi({
      getUsername: () => this.callbacks.getUsername(),
      getPlayerName: (seat) => this.callbacks.getPlayerName ? this.callbacks.getPlayerName(seat) : (seat === "bottom" ? this.callbacks.getUsername() : (seat === "top" ? "Player 2" : seat === "right" ? "Player 1" : "Player 3")),
      logoTextureKey: this.logoTextureKey,
      onHudAction: (action) => this.handleHudAction(action),
      /* NEWCODE */
      onToggleAutoPick: (enabled) => this.callbacks.onToggleAutoPick?.(enabled),
      /* NEWCODE */
      onToggleGameAudio: (enabled) => this.callbacks.onToggleGameAudio?.(enabled),
      /* NEWCODE */
      /* NEWCODE */
      /* OLDCODE
      onSortRequested: (mode) => this.callbacks.onSortRequested?.(mode),
      OLDCODE */
      /* OLDCODE
      onSortRequested: (mode) => {
        this.isExplicitSortRequested = true;
        setTimeout(() => { this.isExplicitSortRequested = false; }, 5000);
        this.callbacks.onSortRequested?.(mode);
      },
      OLDCODE */
      /* OLDCODE
      onSortRequested: (mode) => {
        // Reset manual ordering so rack adopts the server sorted hand_order
        this.hasUserManualRackOrder = false;
        this.isExplicitSortRequested = true;
        setTimeout(() => { this.isExplicitSortRequested = false; }, 5000);
        this.callbacks.onSortRequested?.(mode);
      },
      OLDCODE */
      /* OLDCODE
      onSortRequested: (mode) => {
        // Reset manual ordering so rack adopts the server sorted hand_order
        this.hasUserManualRackOrder = false;
        this.isExplicitSortRequested = true;
        setTimeout(() => { this.isExplicitSortRequested = false; }, 5000);
        if (mode === "rank") {
          this.playSfx("sort-rank");
        } else if (mode === "suit") {
          this.playSfx("sort-suit");
        }
        this.callbacks.onSortRequested?.(mode);
      },
      OLDCODE */
      /* NEWCODE */
      onSortRequested: (mode) => {
        // Clear active hint highlights when user sorts rack
        this.clearHintHighlights();
        // Reset manual ordering so rack adopts the server sorted hand_order
        this.hasUserManualRackOrder = false;
        this.isExplicitSortRequested = true;
        setTimeout(() => { this.isExplicitSortRequested = false; }, 5000);
        if (mode === "rank") {
          this.playSfx("sort-rank");
        } else if (mode === "suit") {
          this.playSfx("sort-suit");
        }
        this.callbacks.onSortRequested?.(mode);
      },
      /* NEWCODE */
      onPrimaryAction: () => this.handlePrimaryAction(),
      onPickSeatChange: (seat) => {
        this.pickTargetSeat = seat;
        this.setActiveSeat(seat);
        this.updateInstructionText();
      },
      onHamburgerMenuAction: (action) => this.handleHamburgerMenuAction(action),
      onWallCountOverlay: (state) => this.callbacks.onWallCountOverlay(state),
      onPlayerLabelOverlay: (states) => this.callbacks.onPlayerLabelOverlay(states),
      onPointsOverlay: (state) => this.callbacks.onPointsOverlay(state),
      onMobileDrawerVisibilityChanged: (open) => {
        this.mobileDrawerOpen = open;
        // Draw below the 260-depth drawer when open, so the close button
        // remains the topmost target only where the two controls overlap.

        this.layoutMobileHeaderToggle();
        this.callbacks.onMobileDrawerVisibilityChanged(open);
      },
      onMobileDrawerOverlay: (state) => this.callbacks.onMobileDrawerOverlay(state),
      /* NEWCODE */
      onHamburgerOverlay: (state) => this.callbacks.onHamburgerOverlay?.(state),
      /* NEWCODE */
      onMobileActionOverlay: (state) => this.callbacks.onMobileActionOverlay?.(state),
      /* NEWCODE */
      /* NEWCODE */
      onInstructionPanelOverlay: (state) => this.callbacks.onInstructionPanelOverlay(state),
      onClaimPanelOverlay: (state) => this.callbacks.onClaimPanelOverlay(state),
      onMahjongButtonOverlay: (state) => this.callbacks.onMahjongButtonOverlay?.(state),
      isHintTooltipVisible: () => this.callbacks.isHintTooltipVisible ? this.callbacks.isHintTooltipVisible() : false,
    });

    this.tileInteractionManager = new PhaserInteraction({
      canSelectTile: (runtime) => runtime.zone === "rack",
      canStartDrag: (runtime) => runtime.zone !== "pass",
      canDropTile: () => true,
      canDiscard: (runtime, x, y) =>
        this.tablePhase === GamePhaseEnum.PLAYING && this.canDiscard && runtime.zone === "rack" && this.isInsidePlayableDiscardArea(x, y),
      canPass: (runtime, x, y) =>
        this.isPassingPhase() && runtime.zone === "rack" && this.isInsidePassWaitingArea(x, y),
      onTileSelected: () => undefined,
      onTileDropped: () => undefined,
      onDragFinished: () => undefined,
      requestAnimation: () => undefined,
    });
    this.soundManager = new PhaserSound(this, callbacks.onHaptic);

    this.passFlowManager = new PhaserFlow(
      this.stateManager,
      this.animationManager,
      this.uiLayoutManager,
      {
        isPassPhaseAllowed: () => this.tablePhase === GamePhaseEnum.PASSING,
        isBlindPassAllowed: () => {
          if (!this.charlestonState) return false;
          if (this.charlestonState.stage === GameCharlestoneStageEnum.FIRST && this.passDirection === GamePhaseFirstRoundDirectionEnum.LEFT) return true;
          if (this.charlestonState.stage === GameCharlestoneStageEnum.SECOND && this.passDirection === GamePhaseSecondRoundDirectionEnum.RIGHT) return true;
          return false;
        },
        isOptionalPassAllowed: () => {
          return this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
        },
        getTablePhase: () => this.tablePhase,
        onPassWaitingStateChanged: (payload) => this.callbacks.onPassWaitingStateChanged?.(payload),
        validateSubmission: () => this.passFlowManager.canSubmitPassWaitingTiles(),
        approveSubmission: () => !this.isPassAnimating,
        onPassCompleted: (payload) => this.callbacks.onPassCompleted(payload),
        notifyNetworking: () => undefined,
        emitExternalEvent: (event, payload) => this.game.events.emit(event, payload),
        requestPassUiUpdate: () => this.updatePassButtonState(),
      },
    );
  }

  create(): void {
    this.bgGraphics = this.add.graphics();
    this.tableBgImage = this.add.image(0, 0, "table_bg").setOrigin(0.5, 0.5);
    /* NEWCODE */
    this.tableWatermarkImage = this.add
      .image(0, 0, this.tableWatermarkTextureKey)
      .setOrigin(0.5, 0.5)
      .setDepth(1)
      .setAlpha(0.12);
    /* NEWCODE */
    // this.tableBgMaskGraphics = this.add.graphics().setVisible(false); // OLDCODE
    this.tableBgMaskGraphics = this.make.graphics({});
    /* OLDCODE
    this.tableBgMask = this.tableBgMaskGraphics.createGeometryMask();
    this.tableBgImage.setMask(this.tableBgMask);

    this.discardMaskGraphics = this.add.graphics({}).setVisible(false);
    this.discardMask = this.discardMaskGraphics.createGeometryMask();
    this.discardContainer = this.add.container(0, 0);
    this.discardContainer.setDepth(this.discardTileDepth());
    this.discardContainer.setMask(this.discardMask);
    OLDCODE */
    /* NEWCODE */
    this.tableBgMask = this.tableBgMaskGraphics.createGeometryMask();
    this.discardMaskGraphics = this.add.graphics({}).setVisible(false);
    this.discardMask = this.discardMaskGraphics.createGeometryMask();
    this.discardContainer = this.add.container(0, 0);
    this.discardContainer.setDepth(this.discardTileDepth());

    // In Canvas mode, GeometryMask is supported natively via setMask().
    // In WebGL mode, setMask is unsupported in Phaser 4 and crops are already bounded;
    // skipping setMask in WebGL eliminates the warning with zero risk to rendering or performance.
    if (this.renderer.type === Phaser.CANVAS) {
      this.tableBgImage.setMask(this.tableBgMask);
      this.discardContainer.setMask(this.discardMask);
    }
    /* NEWCODE */
    this.discardDebugGraphics = this.add.graphics().setDepth(200);

    this.graphics = this.add.graphics();
    this.input.setTopOnly(true);
    this.input.dragDistanceThreshold = 35; // Increased to prevent slight finger rolls from breaking double-taps
    this.input.dragTimeThreshold = 60;

    // OLDCODE: scroll handlers used pointer.x / pointer.y (canvas pixels) against css pixel rects
    // const isPointerInDiscardArea = (pointer: Phaser.Input.Pointer): boolean => {
    //   if (!this.layout || !this.layout.discardArea) return false;
    //   const area = this.layout.discardArea;
    //   return (
    //     pointer.x >= area.x &&
    //     pointer.x <= area.x + area.width &&
    //     pointer.y >= area.y &&
    //     pointer.y <= area.y + area.height
    //   );
    // };
    //
    // this.input.on('wheel', (pointer: Phaser.Input.Pointer, gameObjects: any[], deltaX: number, deltaY: number, deltaZ: number) => {
    //   if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
    //   /* OLDCODE
    //   if (isPointerInDiscardArea(pointer)) {
    //     this.discardScrollY = Phaser.Math.Clamp(this.discardScrollY + deltaY, 0, Math.max(0, this.discardMaxScroll));
    //     this.updateDiscardTilePositions();
    //   }
    //   OLDCODE */
    //   /* NEWCODE */
    //   // Smooth mouse wheel: update target position and let update loop smoothly glide to it
    //   if (isPointerInDiscardArea(pointer)) {
    //     const maxScroll = Math.max(0, this.discardMaxScroll);
    //     this.discardTargetScrollY = Phaser.Math.Clamp(this.discardTargetScrollY + deltaY * 0.8, 0, maxScroll);
    //     this.discardVelocityY = 0;
    //   }
    //   /* NEWCODE */
    //   // NEWCODE
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, pointer.x, pointer.y)) {
    //     this.leftExposureScrollY = Phaser.Math.Clamp(this.leftExposureScrollY + deltaY, 0, this.maxLeftExposureScroll());
    //     this.layoutCalledOpponentExposureTiles("left");
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, pointer.x, pointer.y)) {
    //     this.rightExposureScrollY = Phaser.Math.Clamp(this.rightExposureScrollY + deltaY, 0, this.maxRightExposureScroll());
    //     this.layoutCalledOpponentExposureTiles("right");
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, pointer.x, pointer.y)) {
    //     const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
    //     this.topExposureScrollX = Phaser.Math.Clamp(this.topExposureScrollX + delta, 0, this.maxTopExposureScroll());
    //     this.layoutCalledOpponentExposureTiles("top");
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, pointer.x, pointer.y)) {
    //     const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
    //     this.bottomExposureScrollX = Phaser.Math.Clamp(this.bottomExposureScrollX + delta, 0, this.maxBottomExposureScroll());
    //     this.layoutCalledBottomExposureTiles();
    //   }
    // });
    //
    // this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    //   if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
    //   /* OLDCODE
    //   if (isPointerInDiscardArea(pointer)) {
    //     this.isScrollingDiscard = true;
    //     this.discardScrollStartY = pointer.y;
    //     this.discardScrollStartOffsetY = this.discardScrollY;
    //   }
    //   OLDCODE */
    //   /* NEWCODE */
    //   // Start drag: stop existing velocity and record starting points
    //   if (isPointerInDiscardArea(pointer)) {
    //     this.isScrollingDiscard = true;
    //     this.discardVelocityY = 0;
    //     this.discardScrollStartY = pointer.y;
    //     this.discardScrollStartOffsetY = this.discardScrollY;
    //     this.discardLastPointerY = pointer.y;
    //     this.discardLastPointerTime = this.time.now;
    //   }
    //   /* NEWCODE */
    //   // NEWCODE
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, pointer.x, pointer.y)) {
    //     this.isScrollingExposure = "left";
    //     this.exposureScrollStartVal = pointer.y;
    //     this.exposureScrollStartOffset = this.leftExposureScrollY;
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, pointer.x, pointer.y)) {
    //     this.isScrollingExposure = "right";
    //     this.exposureScrollStartVal = pointer.y;
    //     this.exposureScrollStartOffset = this.rightExposureScrollY;
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, pointer.x, pointer.y)) {
    //     this.isScrollingExposure = "top";
    //     this.exposureScrollStartVal = pointer.x;
    //     this.exposureScrollStartOffset = this.topExposureScrollX;
    //   }
    //   else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, pointer.x, pointer.y)) {
    //     this.isScrollingExposure = "bottom";
    //     this.exposureScrollStartVal = pointer.x;
    //     this.exposureScrollStartOffset = this.bottomExposureScrollX;
    //   }
    // });
    //
    // this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
    //   /* OLDCODE
    //   if (this.isScrollingDiscard && pointer.isDown) {
    //     const deltaY = this.discardScrollStartY - pointer.y;
    //     this.discardScrollY = Phaser.Math.Clamp(this.discardScrollStartOffsetY + deltaY, 0, Math.max(0, this.discardMaxScroll));
    //     this.updateDiscardTilePositions();
    //   }
    //   OLDCODE */
    //   /* NEWCODE */
    //   // While dragging: track movement speed (velocity) for momentum release
    //   if (this.isScrollingDiscard && pointer.isDown) {
    //     const deltaY = this.discardScrollStartY - pointer.y;
    //     const maxScroll = Math.max(0, this.discardMaxScroll);
    //
    //     // Apply slight resistance when pulling past edges (rubber-band feel)
    //     let newScrollY = this.discardScrollStartOffsetY + deltaY;
    //     if (newScrollY < 0) {
    //       newScrollY = newScrollY * 0.35;
    //     } else if (newScrollY > maxScroll) {
    //       newScrollY = maxScroll + (newScrollY - maxScroll) * 0.35;
    //     }
    //     this.discardScrollY = newScrollY;
    //     this.discardTargetScrollY = Phaser.Math.Clamp(newScrollY, 0, maxScroll);
    //
    //     // Calculate drag speed for fling effect
    //     const timeDiff = Math.max(1, this.time.now - this.discardLastPointerTime);
    //     const distanceDiff = this.discardLastPointerY - pointer.y;
    //     this.discardVelocityY = (distanceDiff / timeDiff) * 16; // speed per frame
    //
    //     this.discardLastPointerY = pointer.y;
    //     this.discardLastPointerTime = this.time.now;
    //     this.updateDiscardTilePositions();
    //   }
    //   /* NEWCODE */
    //   // NEWCODE
    //   else if (this.isScrollingExposure !== "none" && pointer.isDown) {
    //     if (this.isScrollingExposure === "left") {
    //       const delta = this.exposureScrollStartVal - pointer.y;
    //       this.leftExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxLeftExposureScroll());
    //       this.layoutCalledOpponentExposureTiles("left");
    //     } else if (this.isScrollingExposure === "right") {
    //       const delta = this.exposureScrollStartVal - pointer.y;
    //       this.rightExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxRightExposureScroll());
    //       this.layoutCalledOpponentExposureTiles("right");
    //     } else if (this.isScrollingExposure === "top") {
    //       const delta = this.exposureScrollStartVal - pointer.x;
    //       this.topExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxTopExposureScroll());
    //       this.layoutCalledOpponentExposureTiles("top");
    //     } else if (this.isScrollingExposure === "bottom") {
    //       const delta = this.exposureScrollStartVal - pointer.x;
    //       this.bottomExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxBottomExposureScroll());
    //       this.layoutCalledBottomExposureTiles();
    //     }
    //   }
    // });
    // OLDCODE end

    /* NEWCODE */
    // touch position in css pixels, same units as the layout rects
    // pointer.x / pointer.y are canvas pixels (css pixels x device pixel ratio)
    const toWorldPoint = (pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 => {
      return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    };

    // x and y must be css pixels, use toWorldPoint() first
    const isPointInDiscardArea = (x: number, y: number): boolean => {
      if (!this.layout || !this.layout.discardArea) return false;
      const area = this.layout.discardArea;
      return (
        x >= area.x &&
        x <= area.x + area.width &&
        y >= area.y &&
        y <= area.y + area.height
      );
    };

    this.input.on('wheel', (pointer: Phaser.Input.Pointer, gameObjects: any[], deltaX: number, deltaY: number, deltaZ: number) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      const point = toWorldPoint(pointer);

      // smooth mouse wheel: set the target, the update loop glides to it
      if (isPointInDiscardArea(point.x, point.y)) {
        const maxScroll = Math.max(0, this.discardMaxScroll);
        this.discardTargetScrollY = Phaser.Math.Clamp(this.discardTargetScrollY + deltaY * 0.8, 0, maxScroll);
        this.discardVelocityY = 0;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, point.x, point.y)) {
        this.leftExposureScrollY = Phaser.Math.Clamp(this.leftExposureScrollY + deltaY, 0, this.maxLeftExposureScroll());
        this.layoutCalledOpponentExposureTiles("left");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, point.x, point.y)) {
        this.rightExposureScrollY = Phaser.Math.Clamp(this.rightExposureScrollY + deltaY, 0, this.maxRightExposureScroll());
        this.layoutCalledOpponentExposureTiles("right");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, point.x, point.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.topExposureScrollX = Phaser.Math.Clamp(this.topExposureScrollX + delta, 0, this.maxTopExposureScroll());
        this.layoutCalledOpponentExposureTiles("top");
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, point.x, point.y)) {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.bottomExposureScrollX = Phaser.Math.Clamp(this.bottomExposureScrollX + delta, 0, this.maxBottomExposureScroll());
        this.layoutCalledBottomExposureTiles();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.tablePhase === GamePhaseEnum.LOBBY || this.tableOverlayBlockLevel !== "none") return;
      const point = toWorldPoint(pointer);

      // start drag: stop old speed and save the start point
      if (isPointInDiscardArea(point.x, point.y)) {
        this.isScrollingDiscard = true;
        this.discardVelocityY = 0;
        this.discardScrollStartY = point.y;
        this.discardScrollStartOffsetY = this.discardScrollY;
        this.discardLastPointerY = point.y;
        this.discardLastPointerTime = this.time.now;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.leftExposure, point.x, point.y)) {
        this.isScrollingExposure = "left";
        this.exposureScrollStartVal = point.y;
        this.exposureScrollStartOffset = this.leftExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.rightExposure, point.x, point.y)) {
        this.isScrollingExposure = "right";
        this.exposureScrollStartVal = point.y;
        this.exposureScrollStartOffset = this.rightExposureScrollY;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.topExposure, point.x, point.y)) {
        this.isScrollingExposure = "top";
        this.exposureScrollStartVal = point.x;
        this.exposureScrollStartOffset = this.topExposureScrollX;
      }
      else if (this.layout && this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, point.x, point.y)) {
        this.isScrollingExposure = "bottom";
        this.exposureScrollStartVal = point.x;
        this.exposureScrollStartOffset = this.bottomExposureScrollX;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      // only scroll while the finger / mouse button is down
      if (!pointer.isDown) return;
      const point = toWorldPoint(pointer);

      // drag the discard area, keep the speed for the fling after release
      if (this.isScrollingDiscard) {
        const deltaY = this.discardScrollStartY - point.y;
        const maxScroll = Math.max(0, this.discardMaxScroll);

        // small resistance when pulling past the top or bottom edge
        let newScrollY = this.discardScrollStartOffsetY + deltaY;
        if (newScrollY < 0) {
          newScrollY = newScrollY * 0.35;
        } else if (newScrollY > maxScroll) {
          newScrollY = maxScroll + (newScrollY - maxScroll) * 0.35;
        }
        this.discardScrollY = newScrollY;
        this.discardTargetScrollY = Phaser.Math.Clamp(newScrollY, 0, maxScroll);

        // drag speed for the fling effect
        const timeDiff = Math.max(1, this.time.now - this.discardLastPointerTime);
        const distanceDiff = this.discardLastPointerY - point.y;
        this.discardVelocityY = (distanceDiff / timeDiff) * 16; // speed per frame

        this.discardLastPointerY = point.y;
        this.discardLastPointerTime = this.time.now;
        this.updateDiscardTilePositions();
      }
      // drag an exposure panel
      else if (this.isScrollingExposure !== "none") {
        if (this.isScrollingExposure === "left") {
          const delta = this.exposureScrollStartVal - point.y;
          this.leftExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxLeftExposureScroll());
          this.layoutCalledOpponentExposureTiles("left");
        } else if (this.isScrollingExposure === "right") {
          const delta = this.exposureScrollStartVal - point.y;
          this.rightExposureScrollY = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxRightExposureScroll());
          this.layoutCalledOpponentExposureTiles("right");
        } else if (this.isScrollingExposure === "top") {
          const delta = this.exposureScrollStartVal - point.x;
          this.topExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxTopExposureScroll());
          this.layoutCalledOpponentExposureTiles("top");
        } else if (this.isScrollingExposure === "bottom") {
          const delta = this.exposureScrollStartVal - point.x;
          this.bottomExposureScrollX = Phaser.Math.Clamp(this.exposureScrollStartOffset + delta, 0, this.maxBottomExposureScroll());
          this.layoutCalledBottomExposureTiles();
        }
      }
    });
    /* NEWCODE */

    /* OLDCODE
        this.input.on('pointerup', () => {
          this.isScrollingDiscard = false;
          // NEWCODE
          this.isScrollingExposure = "none";
        });
    OLDCODE */
    /* NEWCODE */
    this.input.on('pointerup', () => {
      /* OLDCODE
      this.isScrollingDiscard = false;
      OLDCODE */
      /* NEWCODE */
      // When released: cap max fling velocity so it glides smoothly
      if (this.isScrollingDiscard) {
        this.isScrollingDiscard = false;
        this.discardVelocityY = Phaser.Math.Clamp(this.discardVelocityY, -25, 25);
      }
      /* NEWCODE */
      // NEWCODE
      this.isScrollingExposure = "none";
      this.hideDragProxy();
    });
    /* NEWCODE */

    this.game.events.on("rack:set", this.setRack, this);
    /* OLDCODE
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      if (this.lastServerOrder !== orderStr) {
        this.lastServerOrder = orderStr;
        // Only apply if we actually have a rackOrder already (not initial load)
        if (this.rackOrder.length > 0) {
          // We apply the order, but only for tiles currently in rackOrder
          // The new order might contain tiles that are in exposures, etc.
          const newRackOrder = [];
          for (const id of order) {
            if (this.rackOrder.includes(id)) {
              newRackOrder.push(id);
            }
          }
          // Add any tiles that were in rackOrder but missing from the server order
          for (const id of this.rackOrder) {
            if (!newRackOrder.includes(id)) {
              newRackOrder.push(id);
            }
          }
          this.rackOrder = newRackOrder;
          this.reindexRackRuntimeSlots();
          this.layoutRackTiles(true);
        }
      }
    }, this);
    OLDCODE */
    /* OLDCODE
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const shouldApply = (isInitial && this.rackOrder.length > 0) || isExplicitSort;

      if (shouldApply || this.lastServerOrder !== orderStr) {
        this.lastServerOrder = orderStr;

        if (shouldApply && this.rackOrder.length > 0) {
          this.isExplicitSortRequested = false;
          this.hasAppliedInitialRackOrder = true;

          // We apply the order, but only for tiles currently in rackOrder
          // The new order might contain tiles that are in exposures, etc.
          const newRackOrder = [];
          for (const id of order) {
            if (this.rackOrder.includes(id)) {
              newRackOrder.push(id);
            }
          }
          // Add any tiles that were in rackOrder but missing from the server order
          for (const id of this.rackOrder) {
            if (!newRackOrder.includes(id)) {
              newRackOrder.push(id);
            }
          }
          this.rackOrder = newRackOrder;
          this.reindexRackRuntimeSlots();
          this.layoutRackTiles(true);
        }
      }
    }, this);
    OLDCODE */
    /* OLDCODE
    // Apply rack order sent from the server API response
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const isServerOrderChanged = this.lastServerOrder !== orderStr;

      if (isServerOrderChanged || isExplicitSort || isInitial) {
        this.lastServerOrder = orderStr;
        this.isExplicitSortRequested = false;
        this.hasAppliedInitialRackOrder = true;

        if (order && order.length > 0) {
          // Follow the exact rack tile order received from API response
          const newRackOrder: number[] = [];
          for (const id of order) {
            if (!this.isTileInAnyExposure(id) && !this.discardedTileIds.includes(id)) {
              newRackOrder.push(id);
            }
          }
          // Append any remaining active rack tiles not listed in server order
          for (const id of this.rackOrder) {
            if (!newRackOrder.includes(id) && !this.isTileInAnyExposure(id) && !this.discardedTileIds.includes(id)) {
              newRackOrder.push(id);
            }
          }
          this.rackOrder = newRackOrder;
          this.reindexRackRuntimeSlots();
          this.layoutRackTiles(true);
        }
      }
    }, this);
    OLDCODE */
    /* NEWCODE */
    // Apply rack order sent from the server API response
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const isServerOrderChanged = this.lastServerOrder !== orderStr;

      // Only apply server order if user has not manually arranged tiles, or if explicit sort was requested, or initial load
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial;

      if (shouldApply && (isServerOrderChanged || isExplicitSort || isInitial)) {
        this.lastServerOrder = orderStr;
        this.isExplicitSortRequested = false;
        this.hasAppliedInitialRackOrder = true;
        if (isExplicitSort) {
          this.hasUserManualRackOrder = false;
        }

        if (order && order.length > 0) {
          /* OLDCODE
          // Follow the exact rack tile order received from API response
          const newRackOrder: number[] = [];
          for (const id of order) {
            if (!this.isTileInAnyExposure(id) && !this.discardedTileIds.includes(id)) {
              newRackOrder.push(id);
            }
          }
          // Append any remaining active rack tiles not listed in server order
          for (const id of this.rackOrder) {
            if (!newRackOrder.includes(id) && !this.isTileInAnyExposure(id) && !this.discardedTileIds.includes(id)) {
              newRackOrder.push(id);
            }
          }
          this.rackOrder = newRackOrder;
          this.reindexRackRuntimeSlots();
          this.layoutRackTiles(true);
          OLDCODE */
          /* NEWCODE */
          // Follow the exact rack tile order received from API response, excluding tiles staged for Charleston pass
          const newRackOrder: number[] = [];
          for (const id of order) {
            const numId = Number(id);
            const isStagedForPass = this.passWaitingTileIds.includes(numId) || this.stateManager.optimisticPassTileIds.includes(numId);
            if (!this.isTileInAnyExposure(numId) && !this.discardedTileIds.includes(numId) && !isStagedForPass) {
              newRackOrder.push(numId);
            }
          }
          // Append any remaining active rack tiles not listed in server order
          for (const id of this.rackOrder) {
            const numId = Number(id);
            const isStagedForPass = this.passWaitingTileIds.includes(numId) || this.stateManager.optimisticPassTileIds.includes(numId);
            if (!newRackOrder.includes(numId) && !this.isTileInAnyExposure(numId) && !this.discardedTileIds.includes(numId) && !isStagedForPass) {
              newRackOrder.push(numId);
            }
          }
          this.rackOrder = newRackOrder;
          this.reindexRackRuntimeSlots();
          this.layoutRackTiles(true);
          /* NEWCODE */
        }
      }
    }, this);
    /* NEWCODE */
    this.game.events.on("pass:direction", this.setPassDirection, this);
    /* OLDCODE
    this.game.events.on("table:resize", this.resize, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("table:resize", (width: number, height: number, dpr?: number) => {
      this.resize(width, height, false, dpr || this.readableRenderDpr() || 1);
    }, this);
    /* NEWCODE */
    this.game.events.on("rack:set-discard-mode", (can: boolean) => {
      this.canDiscard = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    /* NEWCODE */
    /* OLDCODE
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    OLDCODE */
    /* OLDCODE
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      if (can) {
        // Clear discarded tile visual when entering pick mode
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    /* NEWCODE */
    this.game.events.on("table:bot-level", (botLevel: BotLevelModeEnum) => {
      this.setBotLevelAnimationSpeed(botLevel);
    }, this);
    /* NEWCODE */
    this.game.events.on("table:phase", this.setTablePhase, this);
    /* OLDCODE
        this.game.events.on("table:turn_stage", (stage: any) => {
          this.turnStage = stage;
          if (stage !== GameTurnStageEnum.NEED_EXPOSURE) {
            this.pendingCallTileId = undefined;
            this.pendingCallHasExposedRackTile = false;
          }
          setTimeout(() => this.processPendingClaimTile(), 50);
          this.updateExposureCloseButtonsState();
        }, this);
    OLDCODE */
    /* OLDCODE
        this.game.events.on("table:turn_stage", (stage: any) => {
          this.turnStage = stage;
          if (stage !== GameTurnStageEnum.NEED_EXPOSURE) {
            this.pendingCallTileId = undefined;
            this.pendingCallHasExposedRackTile = false;
          }
          setTimeout(() => this.processPendingClaimTile(), 50);
          this.updateExposureCloseButtonsState();
          this.updateInstructionText();
        }, this);
    OLDCODE */
    /* OLDCODE
        this.game.events.on("table:turn_stage", (stage: any) => {
          this.turnStage = stage;
          const isExposureStage = stage === GameTurnStageEnum.NEED_EXPOSURE
            || stage === GameTurnStageEnuAddon.NEED_EXPOSURE
            || stage === 3
            || stage === "3";
          if (!isExposureStage) {
            this.pendingCallTileId = undefined;
            this.pendingCallHasExposedRackTile = false;
          }
          setTimeout(() => this.processPendingClaimTile(), 50);
          this.updateExposureCloseButtonsState();
          this.updateInstructionText();
        }, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("table:turn_stage", (stage: any) => {
      this.turnStage = stage;
      const isExposureStage = stage === GameTurnStageEnum.NEED_EXPOSURE
        || stage === GameTurnStageEnuAddon.NEED_EXPOSURE
        || stage === 3
        || stage === "3";
      if (!isExposureStage) {
        this.pendingCallTileId = undefined;
        this.pendingCallHasExposedRackTile = false;
        this.exposureBuildAsset = undefined;
        this.activeExposureBuildTileIds = [];
      }
      setTimeout(() => this.processPendingClaimTile(), 50);
      this.updateExposureCloseButtonsState();
      this.updateInstructionText();
    }, this);
    /* NEWCODE */
    this.game.events.on("table:safe-area", this.setSafeAreaInsets, this);
    this.game.events.on("table:active-seat", this.setActiveSeat, this);
    /* OLDCODE
        this.game.events.on("ui:set-is-personal-turn", (isPersonalTurn: boolean) => {
          this.stateManager.isPersonalTurn = isPersonalTurn;
          this.updateInstructionText();
        }, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("ui:set-is-personal-turn", (isPersonalTurn: boolean) => {
      this.stateManager.isPersonalTurn = isPersonalTurn;
      this.updateInstructionText();
      this.updateExposureCloseButtonsState();
    }, this);
    /* NEWCODE */

    this.game.events.on("ui:show-claim-window", (payload: { tile: any }) => this.showClaimWindow(payload.tile), this);
    this.game.events.on("ui:hide-claim-window", this.hideClaimWindow, this);
    /* OLDCODE
        this.game.events.on("ui:claim-submitted", (payload: { tile_id: number, action?: string }) => {
          if (payload.action === "call") {
            this.playSfx("call");
          }
          this.pendingClaimTileId = payload.tile_id;
          if (this.allTiles[payload.tile_id]) {
            this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[payload.tile_id]);
          }
        }, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("ui:claim-submitted", (payload: { tile_id: number, action?: string }) => {
      if (payload.action === "call") {
        this.playSfx("call");
        this.pendingCallTileId = payload.tile_id;
        this.pendingCallHasExposedRackTile = false;
        this.turnStage = GameTurnStageEnum.NEED_EXPOSURE;
        this.activeSeat = "bottom";
        this.stateManager.isPersonalTurn = true;
      }
      this.pendingClaimTileId = payload.tile_id;
      if (this.allTiles[payload.tile_id]) {
        this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[payload.tile_id]);
      }
    }, this);
    /* NEWCODE */

    this.game.events.on("tileCall:offer", this.setTileCallOffer, this);
    this.game.events.on("allTiles:set", this.setAllTiles, this);
    this.game.events.on("opponent:discard", this.handleOpponentDiscard, this);
    this.game.events.on("discards:set", this.handleDiscardsSet, this);
    this.game.events.on("exposures:update", this.handleExposuresSet, this);
    /* NEWCODE */
    // Listen for debug opponent hands updates
    this.game.events.on("debug:opponent-hands", this.handleDebugOpponentHands, this);
    /* NEWCODE */
    this.game.events.on("opponent:pick", this.handleOpponentPick, this);
    this.game.events.on("mahjong:win", this.showMahjongWinCelebration, this);
    this.game.events.on("mahjong:reveal-opponents", (result: MahjongWinCelebration) => {
      if (!this.layout) return;
      this.revealOpponentHands(result);
    }, this);
    /* NEWCODE */
    this.game.events.on("table:wall-game", this.revealAllSeatsHandsForWallGame, this);
    /* NEWCODE */
    /* OLDCODE
    this.game.events.on("ui:skip-clicked", () => this.playSfx("skip"), this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("ui:skip-clicked", () => {
      this.playSfx("skip");
      // Hide discarded tile visual immediately when skip is clicked
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, this);
    /* NEWCODE */
    /* OLDCODE
    this.game.events.on("ui:dead-hand-claimed", () => this.playSfx("dead-hand"), this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("ui:dead-hand-claimed", (opponentHands?: Record<string, number[]>) => {
      this.playSfx("dead-hand");
      this.revealAllSeatsHandsForWallGame(opponentHands, true);
    }, this);
    /* NEWCODE */
    this.game.events.on("ui:wall-game-sound", () => this.playSfx("wall-game"), this);
    this.game.events.on("ui:error-sound", () => this.playSfx("error_01"), this);
    this.game.events.on("ui:update-dead-states", (deadStates: Record<string, boolean>) => {
      if (!deadStates) return;
      /* NEWCODE: track dead seats and disable their exposure panels */
      this.deadSeats = {
        bottom: Boolean(deadStates["bottom"]),
        right: Boolean(deadStates["right"]),
        top: Boolean(deadStates["top"]),
        left: Boolean(deadStates["left"]),
      };
      this.applyDeadStateToAllExposures();

      const isAnyDead = Object.values(deadStates).some((v) => !!v);
      if (isAnyDead && !this.lastAnySeatDead) {
        this.playSfx("dead-hand");
      }
      this.lastAnySeatDead = isAnyDead;
    }, this);
    /* NEWCODE */
    /* NEWCODE */
    this.game.events.on("claim:resolved", this.handleResolvedClaimPresentation, this);
    this.game.events.on("claim:presentation:reset", this.resetClaimPresentation, this);
    this.game.events.on("charleston:state", this.setCharlestonState, this);
    /* NEWCODE */
    this.game.events.on("hint:clear", this.clearHintHighlights, this);
    /* NEWCODE */
    this.game.events.on("joker:exchange", this.handleJokerExchange, this);
    /* NEWCODE */
    this.game.events.on("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
    /* NEWCODE */
    this.game.events.on("pass:failed", this.handlePassFailed, this);
    /* NEWCODE */
    this.game.events.on("discard:failed", this.handleDiscardFailed, this);
    this.game.events.on("pick:failed", this.handlePickFailed, this);
    this.game.events.on("claim:failed", this.handleClaimFailed, this);
    this.game.events.on("reverse-call:failed", this.handleReverseCallFailed, this);
    this.game.events.on("exposure:failed", this.handleExposureFailed, this);
    this.game.events.on("joker-exchange:failed", this.handleJokerExchangeFailed, this);
    this.game.events.on("order-tiles:failed", this.handleOrderTilesFailed, this);
    /* NEWCODE */
    this.game.events.on("hamburger:html-action", (label: string) => {
      this.uiLayoutManager.handleHtmlDrawerItem(label);
    });
    /* NEWCODE */
    this.game.events.on("settings:auto-pick", (enabled: boolean) => {
      this.uiLayoutManager.setAutoPickEnabled(enabled);
    }, this);
    /* NEWCODE */
    this.game.events.on("settings:game-audio", (enabled: boolean) => {
      this.uiLayoutManager.setGameAudioEnabled(enabled);
      this.soundManager.setMuted(!enabled);
    }, this);
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    this.game.events.on("tile-close:click", (payload: { tileId: number; kind: "pass" | "exposure" }) => {
      if (payload.kind === "pass") {
        this.returnPassTileToRack(payload.tileId);
        return;
      }
      if (this.isReversiblePendingCall(payload.tileId)) {
        this.reversePendingCall(payload.tileId);
        return;
      }
      this.returnExposureTileToRack(payload.tileId);
    }, this);
    /* NEWCODE */


    this.game.events.on("wall:set-count", (count: number) => {
      this.wallTileCount = count;
      this.uiLayoutManager.updateWallTiles(count);
    }, this);

    this.game.events.on(
      "charleston:animation-complete",
      () => {
        //this.applyPassResult();
      }
    );

    this.resize(this.scale.width, this.scale.height);
    this.createStaticUi();
    /* NEWCODE */
    this.soundManager.create();
    /* NEWCODE */
    this.game.events.emit("table:ready");
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // console.log("Table scene shutdown");
      this.game.events.off("rack:set", this.setRack, this);
      /* NEWCODE */
      this.game.events.off("rack:set-discard-mode");
      this.game.events.off("wall:set-pick-mode");
      /* NEWCODE */
      this.game.events.off("table:bot-level");
      /* NEWCODE */
      /* NEWCODE */
      this.game.events.off("pass:direction", this.setPassDirection, this);
      this.game.events.off("table:resize", this.resize, this);
      this.game.events.off("table:phase", this.setTablePhase, this);
      this.game.events.off("table:safe-area", this.setSafeAreaInsets, this);
      this.game.events.off("table:active-seat", this.setActiveSeat, this);
      this.game.events.off("ui:set-is-personal-turn");
      this.game.events.off("ui:show-claim-window", undefined, this);
      this.game.events.off("ui:hide-claim-window", undefined, this);
      this.game.events.off("tile-call:offer", this.setTileCallOffer, this);
      this.game.events.off("opponent:discard", this.handleOpponentDiscard, this);
      this.game.events.off("discards:set", this.handleDiscardsSet, this);
      this.game.events.off("exposures:update", this.handleExposuresSet, this);
      /* NEWCODE */
      this.game.events.off("debug:opponent-hands", this.handleDebugOpponentHands, this);
      this.game.events.off("hint:clear", this.clearHintHighlights, this);
      /* NEWCODE */
      this.game.events.off("joker:exchange", this.handleJokerExchange, this);
      /* NEWCODE */
      this.game.events.off("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
      /* NEWCODE */
      this.game.events.off("opponent:pick", this.handleOpponentPick, this);
      this.game.events.off("mahjong:win", this.showMahjongWinCelebration, this);
      this.game.events.off("claim:resolved", this.handleResolvedClaimPresentation, this);
      this.game.events.off("claim:presentation:reset", this.resetClaimPresentation, this);
      /* NEWCODE */
      this.game.events.off("pass:failed", this.handlePassFailed, this);
      this.game.events.off("discard:failed", this.handleDiscardFailed, this);
      this.game.events.off("pick:failed", this.handlePickFailed, this);
      this.game.events.off("claim:failed", this.handleClaimFailed, this);
      this.game.events.off("reverse-call:failed", this.handleReverseCallFailed, this);
      this.game.events.off("exposure:failed", this.handleExposureFailed, this);
      this.game.events.off("joker-exchange:failed", this.handleJokerExchangeFailed, this);
      this.game.events.off("order-tiles:failed", this.handleOrderTilesFailed, this);
      this.game.events.off("tile-close:click");
      this.callbacks.onTileCloseButtonsOverlay?.([]);
      /* NEWCODE */

      this.resetClaimPresentation();
      /* NEWCODE */
      this.resetOpponentJokerExchangeState();
      this.isBottomHandRevealed = false;
      this.isBottomWinnerHidden = false;
      /* NEWCODE */
      this.clearWinnerExposureLabel();
      /* NEWCODE */
      this.revealedBottomHandSprites.length = 0;
      this.revealedOpponentTileIds = { top: [], left: [], right: [] };
      /* NEWCODE */
      this.closeTileCallWindow();
      this.closeMahjongWinCelebration();

      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      /* NEWCODE */
      for (const seat of ["top", "left", "right"] as const) {
        this.debugOpponentHandTiles[seat]?.forEach((img) => img.destroy());
        this.debugOpponentHandTiles[seat] = [];
      }
      /* NEWCODE */
      /* NEWCODE */
      if (this.hintHighlightGraphics) {
        this.hintHighlightGraphics.destroy();
        this.hintHighlightGraphics = null;
      }
      /* NEWCODE */
      this.soundManager.destroy();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.soundManager.destroy();
    });

    /* OLDCODE
    this.soundManager.create();
    OLDCODE */
  }
  public preload(): void {
    this.soundManager.preload();
    // Phaser's Loader.image accepts (key, url) or ImageFileConfig without a 'config' property.
    // Remove unsupported 'config' object and load the image by key and url.
    if (!this.textures.exists(this.logoTextureKey)) {
      this.load.image(
        this.logoTextureKey,
        "assets/majhfit-logo-blue@3x.png",
      );
    }

    this.load.image("table_bg", "assets/game/game-board-bg.png");
    /* NEWCODE */
    if (!this.textures.exists(this.tableWatermarkTextureKey)) {
      this.load.image(
        this.tableWatermarkTextureKey,
        "assets/majhfit-logo-blue.png",
      );
    }
    /* NEWCODE */

    // Hud action ICONS
    /* OLDCODE
    this.load.image(ICON_SORT_NORMAL, "assets/game/icons/icon_sort_default.png");
    this.load.image(ICON_SORT_HOVER, "assets/game/icons/icon_sort_hover.png");
    this.load.image(ICON_SORT_PRESSED, "assets/game/icons/icon_sort_pressed.png");

    this.load.image(ICON_HINT_NORMAL, "assets/game/icons/icon_hint_default.png");
    this.load.image(ICON_HINT_HOVER, "assets/game/icons/icon_hint_hover.png");
    this.load.image(ICON_HINT_PRESSED, "assets/game/icons/icon_hint_pressed.png");

    this.load.image(ICON_DEADHAND_NORMAL, "assets/game/icons/icon_deadhand_default.png");
    this.load.image(ICON_DEADHAND_HOVER, "assets/game/icons/icon_deadhand_hover.png");
    this.load.image(ICON_DEADHAND_PRESSED, "assets/game/icons/icon_deadhand_pressed.png");

    this.load.image(ICON_SETTINGS_NORMAL, "assets/game/icons/icon_settings_default.png");
    this.load.image(ICON_SETTINGS_HOVER, "assets/game/icons/icon_settings_hover.png");
    this.load.image(ICON_SETTINGS_PRESSED, "assets/game/icons/icon_settings_pressed.png");

    this.load.image(ICON_HELP_NORMAL, "assets/game/icons/icon_help_default.png");
    this.load.image(ICON_HELP_HOVER, "assets/game/icons/icon_help_hover.png");
    this.load.image(ICON_HELP_PRESSED, "assets/game/icons/icon_help_pressed.png");
    OLDCODE */
    /* NEWCODE */
    this.load.svg(ICON_EXITGAME_SVG, "assets/game/icons/icon_exitgame.svg", { width: 96, height: 96 });
    this.load.svg(ICON_MORE_SVG, "assets/game/icons/icon_more.svg", { width: 96, height: 96 });
    this.load.svg(ICON_HINT_SVG, "assets/game/icons/icon_hint.svg", { width: 96, height: 96 });
    this.load.svg(ICON_CARD_SVG, "assets/game/icons/icon_card.svg", { width: 96, height: 96 });
    this.load.svg(ICON_SORT_SVG, "assets/game/icons/icon_sort.svg", { width: 96, height: 96 });
    /* NEWCODE */

    // Preload vector SVG-generated tile atlases (lossless 1x 84x115 and 2x 168x230)
    if (!this.textures.exists(TILE_ATLAS_1X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        TILE_ATLAS_1X_PNG,
        TILE_ATLAS_1X_JSON,
      );
    }
    if (!this.textures.exists(TILE_ATLAS_2X_KEY)) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        TILE_ATLAS_2X_PNG,
        TILE_ATLAS_2X_JSON,
      );
    }
  }

  private setSafeAreaInsets(insets: SafeAreaInsets): void {
    this.safeAreaInsets = insets;
  }
  /* OLDCODE
  private playTileDiscardVoice(vm: GameTileEntity): void {
    this.soundManager.playTileDiscardVoice(this.gameService.resolveTileSoundKey(this.allTiles[vm.tile_id!]));
  }
  OLDCODE */
  /* NEWCODE */
  private playTileDiscardVoice(vm: GameTileEntity): void {
    try {
      const tileId = vm?.tile_id ?? (vm as any)?.id;
      const tile = tileId != null ? (this.allTiles[tileId] ?? this.allTiles[Number(tileId)] ?? (vm as any)) : (vm as any);
      if (!tile) return;
      const soundKey = this.gameService.resolveTileSoundKey(tile);
      if (soundKey) {
        this.soundManager.playTileDiscardVoice(soundKey);
      }
    } catch (err) {
      console.warn("[playTileDiscardVoice] Could not resolve sound key for tile:", vm, err);
    }
  }
  /* NEWCODE */
  private handleHamburgerMenuAction(action: HamburgerMenuActionKey): void {
    /* NEWCODE */
    this.clearHintHighlights();
    /* NEWCODE */
    switch (action) {
      case "gameplay-settings":
        // open gameplay settings
        return;
      case "play-history":
        // open play history
        return;
      case "account-billing":
        // open account/billing
        return;
      case "restart-game":
        // Angular recreates the board and starts a fresh local/backend game.
        this.callbacks.onRestartGame();
        return;
      case "quit-exit":
        // Angular owns routing, so the scene only requests the navigation.
        this.callbacks.onQuitGame();
        return;
      case "log-out":
        // logout flow
        return;
    }
  }

  /* OLDCODE
  private handlePrimaryAction(): void {
    if (this.isPassingPhase()) {
      if (this.canSubmitPassWaitingTiles()) {
        this.submitPassWaitingTiles();
      }
    } else if (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM) {
  OLDCODE */
  /* NEWCODE */
  private handlePrimaryAction(): void {
    if (this.isPassingPhase()) {
      if (this.canSubmitPassWaitingTiles()) {
        /* NEWCODE */
        this.clearHintHighlights();
        /* NEWCODE */
        this.submitPassWaitingTiles();
      }
      return;
    } else if (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM) {
      /* NEWCODE */
      if (this.canDiscard) {
        this.clearHintHighlights();
        this.callbacks.onMahjongDeclare?.();
        return;
      }

      // Only the local Bottom seat uses the 13-tile hand rule.
      // remain available to the temporary Pick test controls.
      if (!this.canPickFromWall(true)) return;
      if (this.isPickAnimating) return;

      // Picking from the wall closes the opponent-discard call window. A tile
      // may only be called before the next player racks their pick.
      this.expireTileCallWindow();
      this.playHaptic("pick");
      this.playSfx("pick-tile");
      /* NEWCODE */
      /* OLDCODE
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();
      OLDCODE */
      /* NEWCODE */
      this.uiLayoutManager.setLatestDiscardTile(undefined);
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();
      /* NEWCODE */
      /* NEWCODE */

      if (this.stateManager.isPersonalTurn) {
        /* NEWCODE */
        if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
          this.callbacks.onWsBlockedAction?.("pick a tile");
          return;
        }
        /* NEWCODE */
        this.isPickAnimating = true;
        this.isWaitingForPickResponse = true;
        this.updatePassButtonState();
        this.callbacks.onLocalPlayerPick();
      } else {
        this.pickTileForSeat(this.pickTargetSeat);
      }
      return;
    }

    if (!this.canSubmitPassWaitingTiles()) return;
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;

    this.playHaptic("pass-submit");
    this.submitPassWaitingTiles();
  }

  /**
   * Enforces the 13-tile rule only for the local Bottom seat. The other seats
   * are test controls and can always receive a wall tile while one remains.
   */
  /* OLDCODE
    private canPickFromWall(forUi: boolean = false): boolean {
      if (!this.stateManager.isPersonalTurn) {
        // The UI button should only be enabled when it's the personal player's turn.
        // But test controls need this to return true.
        return !forUi;
      }
  
      // Use the exact count from the rack hand + exposure_meld from the API response
      const rackCount = this.rackOrder.length;
      let apiExposedCount = 0;
  
      if (this.latestExposures && this.latestExposures.bottom) {
        for (const meld of this.latestExposures.bottom) {
          if (!meld) continue;
          if (Array.isArray(meld.tiles)) {
            apiExposedCount += meld.tiles.length;
          } else if (meld.tiles && typeof meld.tiles === 'object') {
            apiExposedCount += Object.keys(meld.tiles).length;
          } else if (meld.tile) {
            apiExposedCount += 1;
          }
        }
      }
  
      return rackCount + apiExposedCount < 14;
    }
  OLDCODE */
  /* NEWCODE */
  private canPickFromWall(forUi: boolean = false): boolean {
    if (!this.stateManager.isPersonalTurn) {
      // The UI button should only be enabled when it's the personal player's turn.
      // But test controls need this to return true.
      return !forUi;
    }

    return this.canPick;
  }
  /* NEWCODE */

  /* NEWCODE */
  public isPointOnActiveHudAction(x: number, y: number): boolean {
    return this.uiLayoutManager.isPointOnActiveHudAction(x, y);
  }
  /* NEWCODE */

  private handleHudAction(action: HudActionKey): void {
    if (action === "slider-left" as any) {
      this.config.mobilePortraitRackOffset = Math.max(0, (this.config.mobilePortraitRackOffset || 0) - 1);
      if (this.layout) {
        this.resize(this.layout.canvas.width, this.layout.canvas.height, false);
      }
      return;
    }

    if (action === "slider-right" as any) {
      const maxOffset = Math.max(0, this.rackOrder.length - 8); // 8 tiles fit on screen
      this.config.mobilePortraitRackOffset = Math.min(maxOffset, (this.config.mobilePortraitRackOffset || 0) + 1);
      if (this.layout) {
        this.resize(this.layout.canvas.width, this.layout.canvas.height, false);
      }
      return;
    }

    if (action === "sort") {
      // The Sort icon opens its mode picker. Sorting starts only after the
      // player chooses either Sort by Rank or Sort by Suit.
      return;
    }

    /* OLDCODE
    if (action === "hint") {
      // TODO: connect hint engine.
      return;
    }
    OLDCODE */
    /* OLDCODE
    if (action === "hint") {
      this.playSfx("hint");
      // TODO: connect hint engine.
      return;
    }
    OLDCODE */
    /* NEWCODE */
    if (action === "hint") {
      // 1. Play hint sound
      this.playSfx("hint");

      // 2. Cycle hint mode: 0 (Off) -> 1 (Hand 1) -> 2 (Hand 2) -> 0 (Off)
      this.gameService.state.cycleHintMode();

      // 3. Update yellow highlights on tiles
      this.updateRackTileHighlights();
      return;
    }
    /* NEWCODE */

    if (action === "dead-hand") {
      this.showDeadHandSeatSelection();
      return;
    }

    if (action === "settings") {
      // Menu open/close is owned by UiLayoutManager.
      return;
    }

    if (action === "help") {
      // TODO: open help UI.
      return;
    }
  }
  public setTablePhase(phase: GamePhaseEnum): void {
    // console.log("setTablePhase", phase);
    // console.log("phase", this.tablePhase);
    if (this.tablePhase === phase) {
      return;
    }

    this.tablePhase = phase;
    // console.log("setTablePhase", this.tablePhase);

    if (phase !== GamePhaseEnum.PLAYING && phase !== GamePhaseEnum.CLAIM) {
      this.pendingTileCallOffer = undefined;
      this.closeTileCallWindow();
      // A Dead Hand claim is only valid during play, so never leave its
      // full-screen picker covering the table after the phase moves on.
      this.closeDeadHandSeatSelection();
    }

    /* OLDCODE
        if (phase !== GamePhaseEnum.PASSING) {
          this.clearBotPassVisualTiles();
          this.isBotPassVisualAnimating = false;
          this.hasCompletedFirstCharlestonVisualPass = false;
          this.lastSubmittedPassDestination = undefined;
          this.botAutoStagedDestination = undefined;
        }
    OLDCODE */
    /* OLDCODE
        if (phase !== GamePhaseEnum.PASSING) {
          this.clearBotPassVisualTiles();
          this.isBotPassVisualAnimating = false;
          this.hasCompletedFirstCharlestonVisualPass = false;
          this.lastSubmittedPassDestination = undefined;
          this.botAutoStagedDestination = undefined;
          this.stateManager.optimisticPassTileIds.length = 0;
        }
    OLDCODE */
    /* NEWCODE */
    if (phase !== GamePhaseEnum.PASSING) {
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.hasCompletedFirstCharlestonVisualPass = false;
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.stateManager.optimisticPassTileIds.length = 0;

      /* OLDCODE
            // Restore any remaining pass tiles back to rack when Charleston ends
            for (const runtime of this.tileMap.values()) {
              if (runtime.zone === "pass") {
                runtime.zone = "rack";
                this.tweens.killTweensOf(runtime.image);
                runtime.image.setVisible(true);
                runtime.image.setScale(1);
                runtime.image.setAlpha(1);
                runtime.image.setInteractive();
              }
            }
            this.layoutRackTiles(true);
      OLDCODE */
      /* NEWCODE */
      // Clean up pass tiles when Charleston ends: destroy tiles passed away to opponents
      const validRackIds = new Set(this.rackTiles.map((t) => t.tile_id!));
      for (const [id, runtime] of this.tileMap.entries()) {
        if (runtime.zone === "pass") {
          if (!validRackIds.has(id)) {
            runtime.image.destroy();
            this.tileMap.delete(id);
          } else {
            runtime.zone = "rack";
            this.tweens.killTweensOf(runtime.image);
            runtime.image.setVisible(true);
            /* OLDCODE
            runtime.image.setScale(1);
            OLDCODE */
            /* NEWCODE */
            const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
            const rackTileHeight = Math.round(this.layout.bottomTileLayout.height);
            runtime.image.setDisplaySize(rackTileWidth, rackTileHeight);
            /* NEWCODE */
            runtime.image.setAlpha(1);
            runtime.image.setInteractive();
          }
        }
      }
      this.layoutRackTiles(true);
      /* NEWCODE */
    }
    /* NEWCODE */

    /* NEWCODE */
    if (phase === GamePhaseEnum.FINISHED) {
      // Clear debug opponent hands cleanly once game is finished
      for (const seat of ["top", "left", "right"] as const) {
        this.debugOpponentHandTiles[seat].forEach((img) => img.destroy());
        this.debugOpponentHandTiles[seat] = [];
      }
    } else {
      // Reset finish reveal flags when outside FINISHED phase
      this.isBottomHandRevealed = false;
      this.isBottomWinnerHidden = false;
      /* NEWCODE */
      this.clearWinnerExposureLabel();
      /* NEWCODE */
      this.revealedOpponentTileIds = { top: [], left: [], right: [] };
    }
    /* NEWCODE */

    this.updatePhaseUi();
    /* NEWCODE */
    if (phase === GamePhaseEnum.PASSING) {
      this.playCharlestonSoundIfNeeded();
    }
    /* NEWCODE */
  }
  public setActiveSeat(payload: TableSeat | { seat: TableSeat | null, isPersonalTurn?: boolean } | null): void {
    let seat: TableSeat | null = null;
    let isPersonalTurn: boolean | undefined = undefined;

    if (typeof payload === "string") {
      seat = payload;
    } else if (payload && typeof payload === "object") {
      seat = payload.seat;
      isPersonalTurn = payload.isPersonalTurn;
    } else {
      seat = payload;
    }

    let updatedTurn = false;
    if (isPersonalTurn !== undefined && this.stateManager.isPersonalTurn !== isPersonalTurn) {
      this.stateManager.isPersonalTurn = isPersonalTurn;
      updatedTurn = true;
    }

    if ((!seat || this.activeSeat === seat) && !updatedTurn) {
      return;
    }

    /* OLDCODE
        if (seat) {
          this.activeSeat = seat;
        }
    OLDCODE */
    /* OLDCODE
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      this.activeSeat = seat;
    }
    OLDCODE */
    /* OLDCODE
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      // Disable previous discard tile visual when turn moves to next seat
      if (seat !== this.activeSeat || updatedTurn) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.activeSeat = seat;
    }
    OLDCODE */
    /* NEWCODE */
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      this.activeSeat = seat;
    }
    /* NEWCODE */

    /* OLDCODE
        if (this.layout && this.graphics) {
          this.drawTable();
          this.layoutStaticUi();
          this.updateInstructionText();
        }
    OLDCODE */
    /* NEWCODE */
    if (this.layout && this.graphics) {
      this.drawTable();
      this.layoutStaticUi();
      this.updateInstructionText();
      this.updatePassButtonState();
      this.updateExposureCloseButtonsState();
    }
    /* NEWCODE */
  }
  private updatePhaseUi(): void {
    this.updateInstructionText();
    this.updatePassButtonState();
    this.layoutPickSeatSelector();

    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
  }
  private isPassingPhase(): boolean {
    if (this.charlestonState?.stage === GameCharlestoneStageEnum.SECOND_DECISION) {
      return false;
    }
    return this.passFlowManager.isPassingPhase();
  }
  /* OLDCODE
  private resize(width: number, height: number, animateRack: boolean = false): void {
    this.renderDpr = this.readableRenderDpr();

    this.cameras.main.setViewport(0, 0, width, height);
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private resize(width: number, height: number, animateRack: boolean = false, dpr: number = 1): void {
    const renderDpr = dpr || this.readableRenderDpr() || 1;
    this.renderDpr = renderDpr;

    const bufferWidth = Math.round(width * renderDpr);
    const bufferHeight = Math.round(height * renderDpr);

    // Scale camera viewport to cover the full Retina canvas buffer, while world coordinates remain 1:1 CSS pixels
    this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight);
    this.cameras.main.setOrigin(0, 0);
    this.cameras.main.setZoom(renderDpr);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
  OLDCODE */
  /* NEWCODE */
  private cachedCssWidth = 0;
  private cachedCssHeight = 0;

  /* OLDCODE
  private resize(width: number, height: number, animateRack: boolean = false, dpr?: number): void {
    const renderDpr = (typeof dpr === "number" && dpr > 0)
      ? dpr
      : (this.renderDpr || this.readableRenderDpr() || 1);
    this.renderDpr = renderDpr;

    // Normalize CSS width/height: if width received is already scaled buffer width, recover CSS dimensions
    let cssWidth = width;
    let cssHeight = height;
    if (this.cachedCssWidth > 0 && width > this.cachedCssWidth * 1.5) {
      cssWidth = this.cachedCssWidth;
      cssHeight = this.cachedCssHeight;
    } else if (width > 0 && height > 0) {
      this.cachedCssWidth = width;
      this.cachedCssHeight = height;
    }
  OLDCODE */
  /* NEWCODE */
  private resize(width: number, height: number, animateRack: boolean = false, dpr?: number): void {
    const renderDpr = (typeof dpr === "number" && dpr > 0)
      ? dpr
      : (this.renderDpr || this.readableRenderDpr() || 1);
    this.renderDpr = renderDpr;

    // Normalize CSS width/height: if width was passed as the scaled backing buffer (this.scale.width), convert it back to CSS dimensions
    let cssWidth = width;
    let cssHeight = height;

    if (renderDpr > 1 && width === this.scale.width && height === this.scale.height) {
      cssWidth = Math.round(width / renderDpr);
      cssHeight = Math.round(height / renderDpr);
    } else if (width > 0 && height > 0) {
      this.cachedCssWidth = width;
      this.cachedCssHeight = height;
    }
    /* NEWCODE */

    const bufferWidth = Math.round(cssWidth * renderDpr);
    const bufferHeight = Math.round(cssHeight * renderDpr);

    // Scale camera viewport to cover the full Retina canvas buffer, while world coordinates remain 1:1 CSS pixels
    this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight);
    this.cameras.main.setOrigin(0, 0);
    this.cameras.main.setZoom(renderDpr);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(cssWidth, cssHeight),
      this.activeRackLayoutTileCount(),
      this.config,
      this.safeAreaInsets,
    );
    /* NEWCODE */
    /* NEWCODE */
    /* OLDCODE
    this.callbacks.onMobileHeaderChanged(
      this.layout.metrics.isMobile && this.mobileHeaderCollapsed,
    );
    OLDCODE */
    /* NEWCODE */
    this.callbacks.onMobileHeaderChanged(
      this.mobileHeaderCollapsed,
    );
    /* NEWCODE */
    const logoHeight = this.layout.metrics.isMobile
      ? this.layout.metrics.isPortrait ? 32 : 28
      : 46;
    const logoCenterY = this.layout.metrics.isMobile
      ? this.layout.hud.y + (this.layout.metrics.isPortrait ? 21 : 18)
      : this.layout.hud.y + this.layout.hud.height / 2;
    this.callbacks.onHeaderLogoLayout({
      top: Math.round(logoCenterY - logoHeight / 2),
      height: logoHeight,
    });

    this.drawTable();
    this.layoutStaticUi();
    // A rotation rebuilds the normal mobile layout, which hides Phaser text
    // in favour of native overlays. If a drawer is still open, restore the
    // Phaser copies so they remain visible outside the drawer after resize.
    this.layoutMobileHeaderToggle();
    this.layoutCalledBottomExposureTiles();
    this.updateExposureCloseButtonsState();
    /* OLDCODE
    for (const seat of ["top", "left", "right"] as const) {
      this.layoutCalledOpponentExposureTiles(seat);
    }
    OLDCODE */
    /* NEWCODE */
    for (const seat of ["top", "left", "right"] as const) {
      this.layoutCalledOpponentExposureTiles(seat);
      this.layoutDebugOpponentHandTiles(seat);
    }
    /* NEWCODE */
    // OLDCODE
    // this.layoutOpponentDiscardTiles();
    // NEWCODE
    this.discardScrollY = Phaser.Math.Clamp(this.discardScrollY, 0, Math.max(0, this.discardMaxScroll));
    this.layoutDiscardTiles(false);
    this.renderTileCallWindow();
    // this.renderJokerSwapWindow(); // OLDCODE
    // Keeps the Dead Hand highlights locked to the exposures after a resize.
    this.publishDeadHandSeatSelection();
    this.layoutRackTiles(animateRack);
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.relayoutBotPassVisualTilesAfterResize();
    this.updatePassButtonState();
    /* OLDCODE
        this.refreshRackTexturesIfAtlasChanged();
      }
    OLDCODE */
    /* NEWCODE */
    this.refreshRackTexturesIfAtlasChanged();
    this.hideDragProxy();
  }
  /* NEWCODE */

  private activeRackLayoutTileCount(): number {
    return Math.max(14, this.rackOrder.length);
  }

  private resizeW(width: number, height: number): void {
    this.renderDpr = this.readableRenderDpr();

    this.cameras.main.setViewport(0, 0, width, height);
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);

    this.layout = this.gameLayout.compute(
      this.callbacks.getDeviceLayout(width, height),
      this.rackTiles.length || 14,
      this.config,
    );

    this.drawTable();
    this.layoutStaticUi();
    this.layoutRackTiles(false);
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
  }



  /* NEWCODE */
  /** Rolls back an optimistic local discard if the WebSocket call fails or is rejected by the server. */
  private handleDiscardFailed(payload?: { tileId?: number }): void {
    const tileId = payload?.tileId ?? this.pendingLocalDiscard?.tileId;
    if (tileId == null) return;

    const originalIndex = this.pendingLocalDiscard?.tileId === tileId
      ? this.pendingLocalDiscard.originalRackIndex
      : this.rackOrder.length;
    this.pendingLocalDiscard = undefined;
    this.animatingDiscardTileIds.delete(tileId);

    const discardedIdx = this.discardedTileIds.indexOf(tileId);
    if (discardedIdx !== -1) {
      this.discardedTileIds.splice(discardedIdx, 1);
    }
    this.removeFromDiscardOrder(tileId);

    const runtime = this.tileMap.get(tileId);
    if (runtime && runtime.image.active) {
      this.tweens.killTweensOf(runtime.image);

      if (runtime.image.parentContainer === this.discardContainer) {
        this.discardContainer.remove(runtime.image, false);
      }

      runtime.zone = "rack";
      runtime.selected = false;
      runtime.isDragging = false;
      runtime.image.setData("discard-id", undefined);
      runtime.image.setDepth(30);
      runtime.image.setVisible(true).setAlpha(1);
      this.applyTileTextureFilter(runtime.image, true);

      runtime.image.removeAllListeners();
      this.registerTileInput(runtime);
      /* NEWCODE */
      runtime.image.clearTint();
      runtime.image.setAngle(0);
      this.input.setDraggable(runtime.image, true);
      /* NEWCODE */

      if (!this.rackOrder.includes(tileId)) {
        const safeIdx = Phaser.Math.Clamp(originalIndex, 0, this.rackOrder.length);
        this.rackOrder.splice(safeIdx, 0, tileId);
      }
      this.reindexRackRuntimeSlots();
    }

    if (this.tablePhase === GamePhaseEnum.PLAYING && this.stateManager.isPersonalTurn) {
      this.canDiscard = true;
    }

    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.layoutRackTiles(true);
    this.layoutDiscardTiles(false);
    this.updateInstructionText();
    this.updatePassButtonState();
  }
  /* NEWCODE */

  /* OLDCODE
  private handlePassFailed(): void {
    // Stop the UI locking since it failed
    this.isPassAnimating = false;
    this.hasCompletedFirstCharlestonVisualPass = false;

    // Destroy any flying clones
    this.stateManager.passAnimationClones.forEach(clone => clone.destroy());
    this.stateManager.passAnimationClones.length = 0;

    // Move the optimistic tiles back to the pass waiting array
    const revertedIds = [...this.stateManager.optimisticPassTileIds];
    this.stateManager.optimisticPassTileIds.length = 0;

    revertedIds.forEach(id => {
      if (!this.passWaitingTileIds.includes(id)) {
        this.passWaitingTileIds.push(id);
      }

      // Make them interactive and visible again
      const runtime = this.tileMap.get(id);
      runtime?.image.setInteractive();
      runtime?.image.setVisible(true);

      // Show and enable the close buttons again
      const close = this.passCloseButtons.get(id);
      if (close) {
        close.setInteractive();
        close.setVisible(true);
      }
    });

    for (const seat of ["top", "left", "right"] as const) {
      const tileSize = this.calledOpponentExposureTileSize(seat);
      const seatTileWidth = Math.round(tileSize.width);
      const seatTiles = this.calledOpponentExposureTiles[seat];
      for (const image of seatTiles) {
        if (!image.active) continue;
        const fullTile = Object.values(this.allTiles).find(t => this.gameService.assetBaseName(t) === image.getData("exposure-asset"));
        if (fullTile) {
          const texture = this.gameService.resolve(fullTile as any, seatTileWidth);
          if (texture) {
            image.setTexture(texture.atlasKey, texture.frameKey);
          }
        }
      }
    }

    // Re-layout and animate them back to the waiting area from wherever they are
    this.updateInstructionText();
    this.updatePassButtonState();
    this.layoutPickSeatSelector();
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(true); // Animate backward
  }
  OLDCODE */
  /* NEWCODE */
  /** Rolls back a failed or disconnected Charleston pass and returns all passed tiles back into the player's hand. */
  private handlePassFailed(payload?: { tileIds?: readonly number[] }): void {
    this.passSubmissionGeneration += 1;
    this.isPassAnimating = false;
    this.lastSubmittedPassDestination = undefined;
    this.botAutoStagedDestination = undefined;
    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = false;

    this.stateManager.passAnimationClones.forEach((clone) => clone.destroy());
    this.stateManager.passAnimationClones.length = 0;

    const revertedIds = Array.from(
      new Set(
        [
          ...this.stateManager.optimisticPassTileIds,
          ...this.passWaitingTileIds,
          ...(payload?.tileIds ?? []),
        ]
          .map((id) => Number(id))
          .filter((id) => Number.isFinite(id)),
      ),
    );
    this.stateManager.optimisticPassTileIds.length = 0;
    this.passWaitingTileIds.length = 0;

    for (const close of this.passCloseButtons.values()) {
      close.disableInteractive();
      close.destroy();
    }
    this.passCloseButtons.clear();

    for (const id of revertedIds) {
      const runtime = this.tileMap.get(id);
      if (runtime && runtime.image.active) {
        this.tweens.killTweensOf(runtime.image);
        runtime.zone = "rack";
        runtime.selected = false;
        runtime.isDragging = false;
        runtime.image.clearTint();
        runtime.image.setAngle(0);
        runtime.image.setDepth(30);
        runtime.image.setVisible(true).setAlpha(1);
        this.applyTileTextureFilter(runtime.image, true);
        runtime.image.removeAllListeners();
        this.registerTileInput(runtime);
        this.input.setDraggable(runtime.image, true);

        if (!this.rackOrder.includes(id)) {
          this.rackOrder.push(id);
        }
      }
    }

    this.selectedIds.clear();
    this.callbacks.onSelectionChanged([]);

    this.reconcileRackTiles(false);
    this.reindexRackRuntimeSlots();
    this.layoutRackTiles(true);
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.layoutPickSeatSelector();
    this.updateInstructionText();
    this.updatePassButtonState();
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
  }

  private handlePickFailed(): void {
    this.isWaitingForPickResponse = false;
    this.isPickAnimating = false;
    this.pendingLocalPickRuntime = undefined;
    this.animatingPickTileId = undefined;
    this.updatePassButtonState();
    this.updateInstructionText();
  }

  private handleClaimFailed(): void {
    this.pendingCallTileId = undefined;
    this.pendingClaimTileId = undefined;
    this.pendingCallHasExposedRackTile = false;
    this.exposureBuildAsset = undefined;
    this.activeExposureBuildTileIds = [];
    for (const button of this.exposureCloseButtons.values()) {
      button.destroy();
    }
    this.exposureCloseButtons.clear();
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
    this.reconcileRackTiles(true);
    this.layoutRackTiles(true);
    this.updateInstructionText();
    this.updatePassButtonState();
  }

  private handleReverseCallFailed(): void {
    this.reverseCallInFlight = false;
    this.pendingReverseCallVisual = undefined;
    const isBuilding =
      (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM || (this.tablePhase as any) === 3 || (this.tablePhase as any) === 4) &&
      (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3");
    if (isBuilding && this.pendingCallTileId != null && !this.activeExposureBuildTileIds.includes(this.pendingCallTileId)) {
      this.activeExposureBuildTileIds.push(this.pendingCallTileId);
      if (this.allTiles[this.pendingCallTileId]) {
        this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[this.pendingCallTileId]);
      }
    }
    this.updateExposureCloseButtonsState();
    this.updateInstructionText();
  }

  private handleExposureFailed(payload?: { tileIds?: readonly number[] }): void {
    const failedIds = Array.from(
      new Set([
        ...this.activeExposureBuildTileIds,
        ...(payload?.tileIds ?? []),
      ].map((id) => Number(id)).filter((id) => Number.isFinite(id))),
    );
    this.activeExposureBuildTileIds = [];
    this.exposureBuildAsset = undefined;
    for (const button of this.exposureCloseButtons.values()) {
      button.destroy();
    }
    this.exposureCloseButtons.clear();

    for (const id of failedIds) {
      if (this.isTileInAnyExposure(id)) continue;
      const runtime = this.tileMap.get(id);
      if (runtime && runtime.image.active && runtime.zone === "exposure") {
        this.tweens.killTweensOf(runtime.image);
        runtime.zone = "rack";
        runtime.selected = false;
        runtime.isDragging = false;
        runtime.image.clearTint();
        runtime.image.setAngle(0);
        runtime.image.setDepth(30);
        runtime.image.setVisible(true).setAlpha(1);
        this.applyTileTextureFilter(runtime.image, true);
        runtime.image.removeAllListeners();
        this.registerTileInput(runtime);
        this.input.setDraggable(runtime.image, true);
        if (!this.rackOrder.includes(id)) {
          this.rackOrder.push(id);
        }
      }
    }

    this.reconcileRackTiles(true);
    this.reindexRackRuntimeSlots();
    this.layoutRackTiles(true);
    this.updateInstructionText();
  }

  /* OLDCODE
  private handleJokerExchangeFailed(): void {
    const pending = this.pendingLocalJokerSwap;
    this.pendingLocalJokerSwap = undefined;
  OLDCODE */
  /* NEWCODE */
  private clearJokerSwapLock(): void {
    if (this.jokerSwapFallbackTimer) {
      clearTimeout(this.jokerSwapFallbackTimer);
      this.jokerSwapFallbackTimer = undefined;
    }
    this.isJokerSwapInFlight = false;
    this.pendingLocalJokerSwap = undefined;
  }

  private handleJokerExchangeFailed(): void {
    const pending = this.pendingLocalJokerSwap;
    this.clearJokerSwapLock();
    /* NEWCODE */

    if (pending?.fromTileId != null) {
      const runtime = this.tileMap.get(pending.fromTileId);
      if (runtime && runtime.image.active) {
        this.tweens.killTweensOf(runtime.image);
        runtime.zone = "rack";
        runtime.selected = false;
        runtime.isDragging = false;
        runtime.image.clearTint();
        runtime.image.setAngle(0);
        runtime.image.setDepth(30);
        runtime.image.setVisible(true).setAlpha(1);
        this.applyTileTextureFilter(runtime.image, true);
        runtime.image.removeAllListeners();
        this.registerTileInput(runtime);
        this.input.setDraggable(runtime.image, true);
        if (!this.rackOrder.includes(pending.fromTileId)) {
          this.rackOrder.push(pending.fromTileId);
        }
        this.returnTileToSlot(runtime);
      }
    }

    this.layoutRackTiles(true);
    this.updateInstructionText();
  }

  private handleOrderTilesFailed(): void {
    this.isExplicitSortRequested = false;
  }
  /* NEWCODE */

  private lastCharlestonSoundKey?: string;

  private playCharlestonSoundIfNeeded(): void {
    if (this.tablePhase !== GamePhaseEnum.PASSING) {
      this.lastCharlestonSoundKey = undefined;
      return;
    }

    const stage = this.charlestonState?.stage;
    const direction = this.passDirection;
    if (!stage || !direction) return;

    let soundKey = "";
    if (stage === GameCharlestoneStageEnum.FIRST) {
      if (direction === GamePhaseFirstRoundDirectionEnum.RIGHT as any) soundKey = "first-right";
      else if (direction === GamePhaseFirstRoundDirectionEnum.ACROSS as any) soundKey = "across";
      else if (direction === GamePhaseFirstRoundDirectionEnum.LEFT as any) soundKey = "first-left";
      /* OLDCODE
      } else if (stage === GameCharlestoneStageEnum.SECOND) {
        if (direction === GamePhaseSecondRoundDirectionEnum.LEFT as any) soundKey = "second-left";
        else if (direction === GamePhaseSecondRoundDirectionEnum.ACROSS as any) soundKey = "across";
        else if (direction === GamePhaseSecondRoundDirectionEnum.RIGHT as any) soundKey = "final-right";
      OLDCODE */
      /* NEWCODE */
    } else if (stage === GameCharlestoneStageEnum.SECOND) {
      if (direction === GamePhaseSecondRoundDirectionEnum.LEFT as any) soundKey = "second-left";
      else if (direction === GamePhaseSecondRoundDirectionEnum.ACROSS as any) soundKey = "second-across";
      else if (direction === GamePhaseSecondRoundDirectionEnum.RIGHT as any) soundKey = "final-right";
      /* NEWCODE */
    } else if (stage === GameCharlestoneStageEnum.COURTESY) {
      soundKey = "optional-across";
    }

    if (soundKey && this.lastCharlestonSoundKey !== soundKey) {
      this.lastCharlestonSoundKey = soundKey;
      this.soundManager.playCharlestonVoice(soundKey);
    }
  }

  /* OLDCODE
  private setPassDirection(direction: PassDirection): void {
    if (this.passDirection === direction) return;
  OLDCODE */
  /* NEWCODE */
  private setPassDirection(direction: PassDirection): void {
    const isSameDirection = this.passDirection === direction;
    const isSameStage = this.lastHandledPassStage === this.charlestonState?.stage && this.lastHandledPassRound === (this.charlestonState as any)?.round;
    if (isSameDirection && isSameStage) return;

    this.lastHandledPassStage = this.charlestonState?.stage;
    this.lastHandledPassRound = (this.charlestonState as any)?.round;
    /* NEWCODE */

    /* OLDCODE
        // Explicitly reset auto-stage states when moving to a new pass direction
        this.botAutoStagedDestination = undefined;
        this.isBotPassVisualAnimating = false;
        this.isPassAnimating = false;
    
        this.passFlowManager.setPassDirection(direction);
    OLDCODE */
    /* NEWCODE */
    // Explicitly reset auto-stage states when moving to a new pass direction
    this.botAutoStagedDestination = undefined;
    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = false;
    this.isPassAnimating = false;
    this.stateManager.optimisticPassTileIds.length = 0;

    this.passFlowManager.setPassDirection(direction);
    /* NEWCODE */

    /* console.log("[TableScene] pass direction received:", {
      direction: this.passDirection,
      destination: this.currentPassDestination,
    }); */

    /* OLDCODE
    this.updateInstructionText();
    this.playCharlestonSoundIfNeeded();
    OLDCODE */
    /* NEWCODE */
    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();
    /* NEWCODE */
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
  }

  /* OLDCODE
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;
    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }
  }
  OLDCODE */
  /* NEWCODE */
  private setAllTiles(allTiles: Record<number, TileEntityGSDto>): void {
    this.allTiles = allTiles;

    // If rack tiles arrived before allTiles catalog, build them now
    if (this.rackTiles.length > 0) {
      this.reconcileRackTiles(false);
    }

    if (this.latestExposures) {
      this.handleExposuresSet(this.latestExposures);
    }
  }
  /* NEWCODE */

  private setRack(tiles: readonly GameTileEntity[], animate: boolean = false): void {
    //this.validateTiles(tiles);
    this.rackTiles = [...tiles];
    const needs1xAtlas = !this.textures.exists(TILE_ATLAS_1X_KEY);
    const needs2xAtlas = !this.textures.exists(TILE_ATLAS_2X_KEY);

    if (!needs1xAtlas && !needs2xAtlas) {
      this.reconcileRackTiles(animate);
      /* OLDCODE
            if (this.pendingLocalPickRuntime) {
              const runtime = this.pendingLocalPickRuntime;
              this.pendingLocalPickRuntime = undefined;
      
              const targetPoint = this.slotFor(runtime);
              this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
                runtime.image.setAlpha(1);
                this.isPickAnimating = false;
                this.updatePassButtonState();
                this.updateInstructionText();
              });
            }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;

        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          this.pendingLocalPickRuntime = undefined;
          this.pendingLocalPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.pendingLocalPickRuntime = undefined;
          this.pendingLocalPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;
        this.animatingPickTileId = runtime.vm.tile_id;

        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* NEWCODE */
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;
        this.animatingPickTileId = runtime.vm.tile_id;

        const targetPoint = this.slotFor(runtime);
        // Safety timer waits slightly longer than animation speed so animation never gets cut early
        const safetyTimerMs = this.animationDuration + 300;
        const safetyTimer = this.time.delayedCall(safetyTimerMs, () => {
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      /* NEWCODE */
      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      this.activeRackAtlasKey = this.gameService.selectTileAtlas(tileWidth).atlasKey;

      if (this.latestExposures) {
        this.handleExposuresSet(this.latestExposures);
      }
      return;
    }

    this.load.once("loaderror", (file: Phaser.Loader.File) => {
      console.error("[PHASER LOAD ERROR]", file.key, file.src);
    });

    /* OLDCODE
    if (needs1xAtlas) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.png",
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.json",
        //"assets/game/tiles/84x115/tiles_84x115.png", //"assets/game/tiles/1x/tiles_1x.png", //"assets/game/tiles/1xnew/tiles_1x.png",
        //"assets/game/tiles/84x115/tiles_84x115.json", //"assets/game/tiles/1x/tiles_1x.json",//"assets/game/tiles/1xnew/tiles_1x.json",
      );
    }

    if (needs2xAtlas) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        "assets/game/tiles/2xnew/tiles_2x.png",
        "assets/game/tiles/2xnew/tiles_2x.json",
      );
    }
    OLDCODE */
    /* NEWCODE */
    if (needs1xAtlas) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        TILE_ATLAS_1X_PNG,
        TILE_ATLAS_1X_JSON,
      );
    }

    if (needs2xAtlas) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        TILE_ATLAS_2X_PNG,
        TILE_ATLAS_2X_JSON,
      );
    }
    /* NEWCODE */

    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.reconcileRackTiles(animate);
      /* OLDCODE
            if (this.pendingLocalPickRuntime) {
              const runtime = this.pendingLocalPickRuntime;
              this.pendingLocalPickRuntime = undefined;
      
              const targetPoint = this.slotFor(runtime);
              this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
                runtime.image.setAlpha(1);
                this.isPickAnimating = false;
                this.updatePassButtonState();
                this.updateInstructionText();
              });
            }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;

        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          this.pendingLocalPickRuntime = undefined;
          this.pendingLocalPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.pendingLocalPickRuntime = undefined;
          this.pendingLocalPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* OLDCODE
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;
        this.animatingPickTileId = runtime.vm.tile_id;

        const targetPoint = this.slotFor(runtime);
        const safetyTimer = this.time.delayedCall(800, () => {
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      OLDCODE */
      /* NEWCODE */
      if (this.pendingLocalPickRuntime) {
        const runtime = this.pendingLocalPickRuntime;
        this.pendingLocalPickRuntime = undefined;
        this.animatingPickTileId = runtime.vm.tile_id;

        const targetPoint = this.slotFor(runtime);
        // Safety timer waits slightly longer than animation speed so animation never gets cut early
        const safetyTimerMs = this.animationDuration + 300;
        const safetyTimer = this.time.delayedCall(safetyTimerMs, () => {
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
        this.animateWallTileToSeat("bottom", runtime.vm, targetPoint, () => {
          safetyTimer.remove();
          this.animatingPickTileId = undefined;
          runtime.image.setAlpha(1);
          this.isPickAnimating = false;
          this.updatePassButtonState();
          this.updateInstructionText();
        });
      }
      /* NEWCODE */
      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      this.activeRackAtlasKey = this.gameService.selectTileAtlas(tileWidth).atlasKey;

      if (this.latestExposures) {
        this.handleExposuresSet(this.latestExposures);
      }
      if (this.latestDiscards) {
        this.handleDiscardsSet(this.latestDiscards);
      }
    });

    if (!this.load.isLoading()) {
      this.load.start();
    }
  }


  /* OLDCODE
  private reconcileRackTiles(animate: boolean = false): void {
    const incomingIds = new Set(this.rackTiles.map((tile) => tile.tile_id!));
  OLDCODE */
  /* NEWCODE */
  private reconcileRackTiles(animate: boolean = false): void {
    if (!this.allTiles || Object.keys(this.allTiles).length === 0) {
      // allTiles catalog has not arrived yet; setAllTiles will call reconcileRackTiles once allTiles arrives
      return;
    }
    const incomingIds = new Set(this.rackTiles.map((tile) => tile.tile_id!));
    /* NEWCODE */
    // Remove any stale rack slots created before a tile was moved to an
    // exposure. This keeps the next picked tile beside the last rack tile.
    /* OLDCODE
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "exposure") {
        this.removeFromRackOrder(runtime.vm.tile_id!);
      }
    }
    OLDCODE */
    /* NEWCODE */
    // Only remove from rack order if the tile is still in an active exposure on the server
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "exposure" && this.isTileInAnyExposure(runtime.vm.tile_id!)) {
        this.removeFromRackOrder(runtime.vm.tile_id!);
      }
    }
    /* NEWCODE */
    for (const [id, runtime] of this.tileMap.entries()) {
      if (!incomingIds.has(id)) {
        if (this.passWaitingTileIds.includes(id) || this.discardedTileIds.includes(id) || runtime.zone === "exposure") {
          continue;
        }

        // If it was an optimistic pass tile and the server says it's gone, clean it up
        const optimisticIndex = this.stateManager.optimisticPassTileIds.indexOf(id);
        if (optimisticIndex !== -1) {
          this.stateManager.optimisticPassTileIds.splice(optimisticIndex, 1);
        }

        runtime.image.destroy();
        this.tileMap.delete(id);
        this.selectedIds.delete(id);
        this.removeFromRackOrder(id);
        this.removeFromDiscardOrder(id);
      }
    }

    // OLDCODE
    /*
    for (const tile of this.rackTiles) {
      const existingRuntime = this.tileMap.get(tile.tile_id!);
      // `rackTiles` is the source hand and still contains tiles that have
      // moved to an exposure. Never add those IDs back as invisible rack
      // slots when a later Pick refreshes the hand.
      if (
        !this.rackOrder.includes(tile.tile_id!) &&
        !this.discardedTileIds.includes(tile.tile_id!) &&
        !this.stateManager.optimisticPassTileIds.includes(tile.tile_id!) &&
        existingRuntime?.zone !== "exposure"
      ) {
        this.rackOrder.push(tile.tile_id!);
      }

      if (existingRuntime) continue;
    */
    // NEWCODE
    /* OLDCODE
        for (const tile of this.rackTiles) {
          const existingRuntime = this.tileMap.get(tile.tile_id!);
    
          if (existingRuntime && existingRuntime.zone === "exposure" && !this.isTileInAnyExposure(tile.tile_id!)) {
            // Tile was swapped or returned from exposure to rack
            existingRuntime.zone = "rack";
            existingRuntime.selected = false;
            existingRuntime.isDragging = false;
            existingRuntime.image.clearTint();
            existingRuntime.image.setData("joker-swap-enabled", false);
            existingRuntime.image.setData("exposure-asset", undefined);
            existingRuntime.image.setData("joker-tile-id", undefined);
            existingRuntime.image.setData("joker-seat", undefined);
            existingRuntime.image.off("pointerup");
            existingRuntime.image.setDepth(30);
            this.applyTileTextureFilter(existingRuntime.image, true);
            existingRuntime.image.removeAllListeners();
            this.registerTileInput(existingRuntime);
            if (!this.rackOrder.includes(tile.tile_id!)) {
              if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === tile.tile_id!) {
                const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
                this.rackOrder.splice(safeIdx, 0, tile.tile_id!);
              } else {
                this.rackOrder.push(tile.tile_id!);
              }
            }
          } else if (existingRuntime && existingRuntime.zone === "rack" && !existingRuntime.image.getData("hasShadow")) {
            this.applyTileTextureFilter(existingRuntime.image, true);
          }
    
          if (
            !this.rackOrder.includes(tile.tile_id!) &&
            !this.discardedTileIds.includes(tile.tile_id!) &&
            !this.stateManager.optimisticPassTileIds.includes(tile.tile_id!) &&
            existingRuntime?.zone !== "exposure"
          ) {
            if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === tile.tile_id!) {
              const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
              this.rackOrder.splice(safeIdx, 0, tile.tile_id!);
            } else {
              this.rackOrder.push(tile.tile_id!);
            }
          }
    
          if (existingRuntime) continue;
    OLDCODE */
    /* NEWCODE */
    // Clean up any stale optimisticPassTileIds for tiles the server confirms in the hand
    for (const tile of this.rackTiles) {
      const optIdx = this.stateManager.optimisticPassTileIds.indexOf(tile.tile_id!);
      if (optIdx !== -1) {
        this.stateManager.optimisticPassTileIds.splice(optIdx, 1);
      }
    }

    /* OLDCODE
    for (const tile of this.rackTiles) {
      const existingRuntime = this.tileMap.get(tile.tile_id!);

      if (existingRuntime && existingRuntime.zone === "exposure" && !this.isTileInAnyExposure(tile.tile_id!)) {
        // Tile was swapped or returned from exposure to rack
        existingRuntime.zone = "rack";
        existingRuntime.selected = false;
        existingRuntime.isDragging = false;
        existingRuntime.image.clearTint();
        existingRuntime.image.setData("joker-swap-enabled", false);
        existingRuntime.image.setData("exposure-asset", undefined);
        existingRuntime.image.setData("joker-tile-id", undefined);
        existingRuntime.image.setData("joker-seat", undefined);
        existingRuntime.image.off("pointerup");
        existingRuntime.image.setDepth(30);
        this.applyTileTextureFilter(existingRuntime.image, true);
        existingRuntime.image.removeAllListeners();
        this.registerTileInput(existingRuntime);
        if (!this.rackOrder.includes(tile.tile_id!)) {
          if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === tile.tile_id!) {
            const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
            this.rackOrder.splice(safeIdx, 0, tile.tile_id!);
          } else {
            this.rackOrder.push(tile.tile_id!);
          }
        }
      } else if (existingRuntime && existingRuntime.zone === "rack") {
        existingRuntime.image.setVisible(true);
        existingRuntime.image.setInteractive();
        if (!this.isPickAnimating || existingRuntime !== this.pendingLocalPickRuntime) {
          existingRuntime.image.setAlpha(1);
        }
        if (!existingRuntime.image.getData("hasShadow")) {
          this.applyTileTextureFilter(existingRuntime.image, true);
        }
      }

      // Include new tile into rack order so it is displayed on the rack
      const isOptimisticPassing = this.tablePhase === GamePhaseEnum.PASSING && this.stateManager.optimisticPassTileIds.includes(tile.tile_id!);
      if (
        !this.rackOrder.includes(tile.tile_id!) &&
        !this.discardedTileIds.includes(tile.tile_id!) &&
        !isOptimisticPassing &&
        existingRuntime?.zone !== "exposure"
      ) {
        this.rackOrder.push(tile.tile_id!);
      }

      if (existingRuntime) continue;
    OLDCODE */
    /* NEWCODE */
    const activeServerTileIds = new Set(this.rackTiles.map((t) => t.tile_id!));

    // Clean up any rack tiles in tileMap that are no longer in the server rack (e.g. swapped, called, or discarded)
    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone === "rack" && !activeServerTileIds.has(id)) {
        if (runtime.image && runtime.image.active) {
          runtime.image.destroy();
        }
        this.tileMap.delete(id);
        this.removeFromRackOrder(id);
      }
    }

    // Ensure all tiles confirmed in rack by server are visible, interactive, and set to rack zone
    for (const tile of this.rackTiles) {
      /* NEWCODE */
      const numTileId = Number(tile.tile_id!);
      /* NEWCODE */
      const existingRuntime = this.tileMap.get(tile.tile_id!) ?? this.tileMap.get(numTileId);

      if (existingRuntime) {
        /* NEWCODE */
        const isStagedForPass = this.passWaitingTileIds.includes(numTileId) || this.stateManager.optimisticPassTileIds.includes(numTileId);
        if (isStagedForPass) {
          // Tile is staged in Charleston pass waiting area; preserve its pass zone and active close button
          continue;
        }
        /* NEWCODE */
        // Hide close button if tile was in pass waiting
        const closeBtn = this.passCloseButtons.get(tile.tile_id!);
        if (closeBtn) {
          closeBtn.disableInteractive();
          closeBtn.setVisible(false);
        }

        /* OLDCODE
        // Skip tiles that belong to an active exposure or are being built into an exposure
        const isExposed = this.isTileInAnyExposure(tile.tile_id!) || this.activeExposureBuildTileIds.includes(tile.tile_id!);
        if (isExposed || existingRuntime.zone === "exposure") {
          continue;
        }

        // Restore zone to rack if it was in pass waiting
        if (existingRuntime.zone === "pass") {
          existingRuntime.zone = "rack";
          existingRuntime.selected = false;
          existingRuntime.isDragging = false;
          existingRuntime.image.clearTint();
          existingRuntime.image.setDepth(30);
          this.applyTileTextureFilter(existingRuntime.image, true);
          existingRuntime.image.removeAllListeners();
          this.registerTileInput(existingRuntime);
        }
        OLDCODE */
        /* NEWCODE */
        // Skip tiles that belong to an active exposure or are being built into an exposure
        const isExposed = this.isTileInAnyExposure(numTileId) || this.activeExposureBuildTileIds.includes(numTileId);
        if (isExposed) {
          continue;
        }
        /* NEWCODE */
        // Do not reset or kill tween on a tile currently flying to the discard area
        if (this.animatingDiscardTileIds.has(numTileId)) {
          continue;
        }
        /* NEWCODE */

        // If the tile was in exposure or pass waiting, return it to the rack
        if (existingRuntime.zone === "exposure" || existingRuntime.zone === "pass") {
          existingRuntime.zone = "rack";
          existingRuntime.selected = false;
          existingRuntime.isDragging = false;
          existingRuntime.image.clearTint();
          existingRuntime.image.setData("joker-swap-enabled", false);
          existingRuntime.image.setData("exposure-asset", undefined);
          existingRuntime.image.setData("joker-tile-id", undefined);
          existingRuntime.image.setData("joker-seat", undefined);
          existingRuntime.image.off("pointerup");
          existingRuntime.image.setDepth(30);
          this.applyTileTextureFilter(existingRuntime.image, true);
          existingRuntime.image.removeAllListeners();
          this.registerTileInput(existingRuntime);
        }
        /* NEWCODE */

        // Stop any pass animation tweens and restore visibility and scale for rack tiles
        this.tweens.killTweensOf(existingRuntime.image);
        /* OLDCODE
        existingRuntime.image.setVisible(true);
        OLDCODE */
        /* NEWCODE */
        // Keep rack hidden when game finished and bottom hand is hidden or moved to exposure
        const hideBottomRack = this.isBottomWinnerHidden || this.isBottomHandRevealed;
        existingRuntime.image.setVisible(!hideBottomRack);
        /* NEWCODE */
        /* OLDCODE
        existingRuntime.image.setScale(1);
        OLDCODE */
        /* NEWCODE */
        const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
        const rackTileHeight = Math.round(this.layout.bottomTileLayout.height);
        existingRuntime.image.setDisplaySize(rackTileWidth, rackTileHeight);
        /* NEWCODE */
        existingRuntime.image.setInteractive();

        /* OLDCODE
        if (!this.isPickAnimating || existingRuntime !== this.pendingLocalPickRuntime) {
          existingRuntime.image.setAlpha(1);
        }
        OLDCODE */
        /* OLDCODE
        const isExistingPickFlightTile = this.isPickAnimating &&
          (existingRuntime === this.pendingLocalPickRuntime || existingRuntime.vm.tile_id === this.pendingLocalPickTileId);
        if (!isExistingPickFlightTile) {
          existingRuntime.image.setAlpha(1);
        }
        OLDCODE */
        /* NEWCODE */
        const isExistingPickFlightTile = this.isPickAnimating &&
          (existingRuntime.vm.tile_id === this.animatingPickTileId || existingRuntime === this.pendingLocalPickRuntime);
        if (!isExistingPickFlightTile) {
          existingRuntime.image.setAlpha(1);
        }
        /* NEWCODE */
        if (!existingRuntime.image.getData("hasShadow")) {
          this.applyTileTextureFilter(existingRuntime.image, true);
        }
      }

      // Include new tile into rack order so it is displayed on the rack
      const isOptimisticPassing = this.tablePhase === GamePhaseEnum.PASSING && this.stateManager.optimisticPassTileIds.includes(tile.tile_id!);
      /* OLDCODE
      if (
        !this.rackOrder.includes(tile.tile_id!) &&
        !this.discardedTileIds.includes(tile.tile_id!) &&
        !isOptimisticPassing &&
        existingRuntime?.zone !== "exposure"
      ) {
        this.rackOrder.push(tile.tile_id!);
      }
      OLDCODE */
      /* OLDCODE
      if (
        !this.rackOrder.includes(tile.tile_id!) &&
        !this.discardedTileIds.includes(tile.tile_id!) &&
        !isOptimisticPassing &&
        existingRuntime?.zone !== "exposure"
      ) {
        if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === tile.tile_id!) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, tile.tile_id!);
        } else {
          this.rackOrder.push(tile.tile_id!);
        }
      }
      OLDCODE */
      /* OLDCODE
      const isExposedNow = this.isTileInAnyExposure(numTileId);
      if (
        !this.rackOrder.some(id => Number(id) === numTileId) &&
        !this.discardedTileIds.includes(numTileId) &&
        !isOptimisticPassing &&
        !isExposedNow
      ) {
        if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numTileId) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, numTileId);
        } else {
          this.rackOrder.push(numTileId);
        }
      }
      OLDCODE */
      /* NEWCODE */
      const isExposedNow = this.isTileInAnyExposure(numTileId);
      const isStagedForPass = this.passWaitingTileIds.includes(numTileId) || isOptimisticPassing;
      if (
        !this.rackOrder.some(id => Number(id) === numTileId) &&
        !this.discardedTileIds.includes(numTileId) &&
        !isStagedForPass &&
        !isExposedNow
      ) {
        if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numTileId) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, numTileId);
        } else {
          this.rackOrder.push(numTileId);
        }
      }
      /* NEWCODE */

      if (existingRuntime) continue;
      /* NEWCODE */

      /* OLDCODE
      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      const tileHeight = Math.round(this.layout.bottomTileLayout.height);
      const texture = this.gameService.resolve(this.allTiles[tile.tile_id!], tileWidth);

      if (!this.textures.exists(texture.atlasKey)) {
        console.error("[TILE ATLAS MISSING]", texture.atlasKey, tile);
        continue;
      }

      if (!this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        console.error("[TILE FRAME MISSING]", texture.atlasKey, texture.frameKey, tile);
        continue;
      }
      OLDCODE */
      /* NEWCODE */
      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      const tileHeight = Math.round(this.layout.bottomTileLayout.height);
      const fullTile = this.allTiles[tile.tile_id!];
      if (!fullTile) {
        continue;
      }
      const texture = this.gameService.resolve(fullTile, tileWidth);

      if (!this.textures.exists(texture.atlasKey)) {
        console.error("[TILE ATLAS MISSING]", texture.atlasKey, tile);
        continue;
      }

      if (!this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        console.error("[TILE FRAME MISSING]", texture.atlasKey, texture.frameKey, tile);
        continue;
      }
      /* NEWCODE */

      const isInitialLoad = this.rackOrder.length === 0;

      let startX = 0;
      let startY = 0;

      if (!isInitialLoad && this.layout?.bottomTileLayout) {
        // Start from the right side of the rack for a smooth sliding entry
        const slots = this.layout.bottomTileLayout.slots;
        if (slots && slots.length > 0) {
          const lastSlot = slots[Math.min(this.rackOrder.length, slots.length - 1)];
          startX = lastSlot.x + tileWidth * 2;
          startY = lastSlot.y;
        }
      }

      const image = this.add.image(startX, startY, texture.atlasKey, texture.frameKey);
      image.setOrigin(0.5);
      image.setDisplaySize(tileWidth, tileHeight);
      /* NEWCODE */
      if (this.isBottomWinnerHidden || this.isBottomHandRevealed) {
        image.setVisible(false);
      }
      /* NEWCODE */
      this.applyTileTextureFilter(image, true);

      const runtime: TileRuntime = {
        vm: tile,
        image,
        zone: "rack",
        selected: false,
        isDragging: false,
        slotIndex: this.rackOrder.length,
      };

      /* OLDCODE
      if (this.isWaitingForPickResponse) {
        this.isWaitingForPickResponse = false;
        runtime.image.setAlpha(0);
        this.pendingLocalPickRuntime = runtime;
      }
      OLDCODE */
      /* OLDCODE
      if (this.isWaitingForPickResponse) {
        this.isWaitingForPickResponse = false;
        runtime.image.setAlpha(0);
        this.pendingLocalPickRuntime = runtime;
        this.pendingLocalPickTileId = tile.tile_id!;
      }
      OLDCODE */
      /* OLDCODE
      if (this.isWaitingForPickResponse) {
        this.isWaitingForPickResponse = false;
        runtime.image.setAlpha(0);
        this.pendingLocalPickRuntime = runtime;
        this.animatingPickTileId = tile.tile_id!;
      }
      OLDCODE */
      /* OLDCODE
      // Check if this new tile was picked from wall (either flag is true, or rack reached 14 tiles in play phase)
      const isPickAction = this.isWaitingForPickResponse ||
        (this.tablePhase === GamePhaseEnum.PLAYING && this.rackTiles.length === 14);

      if (isPickAction) {
        this.isWaitingForPickResponse = false;
        // Keep tile invisible on the rack until the wall-to-rack flight finishes
        runtime.image.setAlpha(0);
        this.pendingLocalPickRuntime = runtime;
        this.animatingPickTileId = tile.tile_id!;
      }
      OLDCODE */
      /* NEWCODE */
      // Check if this tile is arriving via a Joker exchange (must NOT trigger wall pick animation)
      const isJokerSwapTile = (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === tile.tile_id) ||
        (this.isJoker(tile.tile_id!) && this.pendingLocalJokerSwap !== undefined);

      // A wall pick ONLY triggers if the local player explicitly initiated a wall pick
      // (this.isWaitingForPickResponse) and this tile is NOT an incoming Joker swap.
      const isPickAction = this.isWaitingForPickResponse && !isJokerSwapTile;

      if (isPickAction) {
        this.isWaitingForPickResponse = false;
        // Keep tile invisible on the rack until the wall-to-rack flight finishes
        runtime.image.setAlpha(0);
        this.pendingLocalPickRuntime = runtime;
        this.animatingPickTileId = tile.tile_id!;
      } else if (isJokerSwapTile) {
        // Keep Joker invisible on rack until animateJokerExchange flight completes
        runtime.image.setAlpha(0);
      }
      /* NEWCODE */

      this.tileMap.set(tile.tile_id!, runtime);
      this.registerTileInput(runtime);
      /* OLDCODE
          }
      
          this.reindexRackRuntimeSlots();
      OLDCODE */
      /* NEWCODE */
    }

    /* OLDCODE
    if (this.isWaitingForPickResponse) {
      this.isWaitingForPickResponse = false;
      this.isPickAnimating = false;
      this.pendingLocalPickRuntime = undefined;
      this.pendingLocalPickTileId = undefined;
    }
    OLDCODE */
    /* OLDCODE
    if (this.isWaitingForPickResponse) {
      this.isWaitingForPickResponse = false;
      this.isPickAnimating = false;
      this.pendingLocalPickRuntime = undefined;
      this.animatingPickTileId = undefined;
    }
    OLDCODE */
    /* NEWCODE */
    // Only clear the pick flag if we actually found and prepared the picked tile
    if (this.pendingLocalPickRuntime) {
      this.isWaitingForPickResponse = false;
    }
    /* NEWCODE */

    /* OLDCODE
    this.reindexRackRuntimeSlots();
    if (!this.hasAppliedInitialRackOrder && this.rackOrder.length > 0) {
      this.hasAppliedInitialRackOrder = true;
    }
    this.selectedIds.clear();
    this.callbacks.onSelectionChanged([]);
    this.resize(this.scale.width, this.scale.height, animate);
    OLDCODE */
    /* OLDCODE
    // Sync rackOrder to follow the API tiles order received from server
    const apiOrderIds = this.rackTiles
      .map((t) => t.tile_id!)
      .filter((id) => !this.discardedTileIds.includes(id) && !this.isTileInAnyExposure(id));

    if (apiOrderIds.length > 0) {
      const syncedOrder: number[] = [];
      for (const id of apiOrderIds) {
        if (!syncedOrder.includes(id)) {
          syncedOrder.push(id);
        }
      }
      // Keep any remaining rack tiles
      for (const id of this.rackOrder) {
        if (!syncedOrder.includes(id) && !this.discardedTileIds.includes(id) && !this.isTileInAnyExposure(id)) {
          syncedOrder.push(id);
        }
      }
      this.rackOrder = syncedOrder;
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    if (this.hasUserManualRackOrder) {
      // User has manually arranged tiles: preserve existing relative order
      const activeTileIdSet = new Set(
        this.rackTiles
          .map((t) => t.tile_id!)
          .filter((id) => !this.discardedTileIds.includes(id) && !this.isTileInAnyExposure(id))
      );

      // Keep existing tiles in current manual positions, removing discarded/exposed tiles
      const preservedOrder = this.rackOrder.filter((id) => activeTileIdSet.has(id));

      // Insert newly acquired tiles (restoring returning Joker to its original slot if swapped)
      for (const tile of this.rackTiles) {
        const id = tile.tile_id!;
        if (activeTileIdSet.has(id) && !preservedOrder.includes(id)) {
          if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === id) {
            const targetIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, preservedOrder.length);
            preservedOrder.splice(targetIdx, 0, id);
          } else {
            preservedOrder.push(id);
          }
        }
      }
      this.rackOrder = preservedOrder;
    } else {
      // Sync rackOrder to follow the API tiles order received from server
      const apiOrderIds = this.rackTiles
        .map((t) => t.tile_id!)
        .filter((id) => !this.discardedTileIds.includes(id) && !this.isTileInAnyExposure(id));

      if (apiOrderIds.length > 0) {
        // Keep existing tiles in current positions, filtering out any removed tiles
        const preservedOrder = this.rackOrder.filter((id) => apiOrderIds.includes(id));
        for (const id of apiOrderIds) {
          if (!preservedOrder.includes(id)) {
            if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === id) {
              const targetIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, preservedOrder.length);
              preservedOrder.splice(targetIdx, 0, id);
            } else {
              preservedOrder.push(id);
            }
          }
        }
        this.rackOrder = preservedOrder;
      }
    }
    OLDCODE */
    /* OLDCODE
    // Sync rackOrder using numeric tile IDs to avoid string/number mismatch
    const activeTileIdSet = new Set(
      this.rackTiles
        .map((t) => Number(t.tile_id!))
        .filter((id) => !this.discardedTileIds.includes(id) && !this.isTileInAnyExposure(id))
    );

    // Keep existing tiles in current relative positions
    const preservedOrder = this.rackOrder
      .map((id) => Number(id))
      .filter((id) => activeTileIdSet.has(id));

    // Insert newly acquired tiles (restoring Joker to its original slot)
    for (const tile of this.rackTiles) {
      const id = Number(tile.tile_id!);
      if (activeTileIdSet.has(id) && !preservedOrder.includes(id)) {
        if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === id) {
          const targetIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, preservedOrder.length);
          preservedOrder.splice(targetIdx, 0, id);
        } else {
          preservedOrder.push(id);
        }
      }
    }
    this.rackOrder = preservedOrder;
    OLDCODE */
    /* NEWCODE */
    // Sync rackOrder using numeric tile IDs to avoid string/number mismatch, excluding Charleston pass tiles
    const activeTileIdSet = new Set(
      this.rackTiles
        .map((t) => Number(t.tile_id!))
        .filter((id) =>
          !this.discardedTileIds.includes(id) &&
          !this.isTileInAnyExposure(id) &&
          !this.passWaitingTileIds.includes(id) &&
          !this.stateManager.optimisticPassTileIds.includes(id)
        )
    );

    // Keep existing tiles in current relative positions
    const preservedOrder = this.rackOrder
      .map((id) => Number(id))
      .filter((id) => activeTileIdSet.has(id));

    // Insert newly acquired tiles (restoring Joker to its original slot)
    for (const tile of this.rackTiles) {
      const id = Number(tile.tile_id!);
      if (activeTileIdSet.has(id) && !preservedOrder.includes(id)) {
        if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === id) {
          const targetIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, preservedOrder.length);
          preservedOrder.splice(targetIdx, 0, id);
        } else {
          preservedOrder.push(id);
        }
      }
    }
    this.rackOrder = preservedOrder;
    console.log("[CHARLESTON][reconcileRackTiles]", {
      rackTilesIds: this.rackTiles.map((t) => t.tile_id),
      rackOrder: [...this.rackOrder],
      passWaitingTileIds: [...this.passWaitingTileIds],
      optimisticPassTileIds: [...this.stateManager.optimisticPassTileIds],
      passZoneInTileMap: [...this.tileMap.entries()]
        .filter(([, r]) => r.zone === "pass")
        .map(([id]) => id),
    });
    /* NEWCODE */
    /* NEWCODE */

    this.reindexRackRuntimeSlots();
    if (!this.hasAppliedInitialRackOrder && this.rackOrder.length > 0) {
      this.hasAppliedInitialRackOrder = true;
    }
    this.selectedIds.clear();
    this.callbacks.onSelectionChanged([]);
    this.resize(this.scale.width, this.scale.height, animate);
    /* NEWCODE */
  }
  /* OLDCODE
  private refreshRackTileTextures(): void {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);

    for (const tileId of this.rackOrder) {
      const runtime = this.tileMap.get(tileId);
      if (!runtime) continue;
      if (runtime.zone !== "rack") continue;

      const texture = this.gameService.resolve(this.allTiles[runtime.vm.tile_id!], tileWidth);
  OLDCODE */
  /* NEWCODE */
  private refreshRackTileTextures(): void {
    if (!this.allTiles || Object.keys(this.allTiles).length === 0) return;
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);

    for (const tileId of this.rackOrder) {
      const runtime = this.tileMap.get(tileId);
      if (!runtime) continue;
      if (runtime.zone !== "rack") continue;

      const fullTile = this.allTiles[runtime.vm.tile_id!];
      if (!fullTile) continue;
      const texture = this.gameService.resolve(fullTile, tileWidth);
      /* NEWCODE */

      if (!this.textures.exists(texture.atlasKey)) {
        continue;
      }

      if (!this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        console.error("[TILE FRAME MISSING]", texture.atlasKey, texture.frameKey, runtime.vm);
        continue;
      }

      runtime.image.setTexture(texture.atlasKey, texture.frameKey);
    }
  }
  private refreshRackTexturesIfAtlasChanged(): void {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const atlas = this.gameService.selectTileAtlas(tileWidth);

    if (this.activeRackAtlasKey === atlas.atlasKey) {
      return;
    }

    this.ensureTileAtlasLoaded(() => {
      this.activeRackAtlasKey = atlas.atlasKey;
      this.refreshRackTileTextures();
      this.layoutRackTiles(false);
      this.layoutPassWaitingArea();
      this.layoutPassWaitingTiles(false);
      this.relayoutBotPassVisualTilesAfterResize();
      this.updatePassButtonState();
      this.layoutClaimTileSprite();
    });
  }
  private ensureTileAtlasLoaded(onReady: () => void): void {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const atlas = this.gameService.selectTileAtlas(tileWidth);

    if (this.textures.exists(atlas.atlasKey)) {
      onReady();
      return;
    }

    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      onReady();
    });

    /* OLDCODE
    if (atlas.atlasKey === TILE_ATLAS_1X_KEY) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.png",
        "assets/game/tiles/84x115/tiles_84x115_mobile_v2.json",
        //"assets/game/tiles/84x115/tiles_84x115.png",
        //"assets/game/tiles/84x115/tiles_84x115.json",
      );
    }

    if (atlas.atlasKey === TILE_ATLAS_2X_KEY) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        "assets/game/tiles/2xnew/tiles_2x.png",
        "assets/game/tiles/2xnew/tiles_2x.json",
      );
    }
    OLDCODE */
    /* NEWCODE */
    if (atlas.atlasKey === TILE_ATLAS_1X_KEY) {
      this.load.atlas(
        TILE_ATLAS_1X_KEY,
        TILE_ATLAS_1X_PNG,
        TILE_ATLAS_1X_JSON,
      );
    }

    if (atlas.atlasKey === TILE_ATLAS_2X_KEY) {
      this.load.atlas(
        TILE_ATLAS_2X_KEY,
        TILE_ATLAS_2X_PNG,
        TILE_ATLAS_2X_JSON,
      );
    }
    /* NEWCODE */

    if (!this.load.isLoading()) {
      this.load.start();
    }
  }

  /* OLDCODE
  private removeFromRackOrder(tileId: number): void {
    this.rackOrder = this.rackOrder.filter((id) => id !== tileId);
  }
  OLDCODE */
  /* NEWCODE */
  private removeFromRackOrder(tileId: number): void {
    const numericId = Number(tileId);
    this.rackOrder = this.rackOrder.filter((id) => Number(id) !== numericId);
  }
  /* NEWCODE */

  private removeFromDiscardOrder(tileId: number): void {
    const index = this.discardedTileIds.indexOf(tileId);
    if (index >= 0) this.discardedTileIds.splice(index, 1);
    this.removeDiscardSlot(tileId);
  }

  private addDiscardSlot(tileId: number): void {
    // OLDCODE
    // if (!this.discardSlotOrder.includes(tileId)) {
    //   this.discardSlotOrder.push(tileId);
    // }
    // NEWCODE
    const numId = Number(tileId);
    if (!this.discardSlotOrder.includes(numId)) {
      this.discardSlotOrder.push(numId);
    }
  }

  private removeDiscardSlot(tileId: number): void {
    // OLDCODE
    // const index = this.discardSlotOrder.indexOf(tileId);
    // if (index >= 0) this.discardSlotOrder.splice(index, 1);
    // NEWCODE
    const numId = Number(tileId);
    const index = this.discardSlotOrder.indexOf(numId);
    if (index >= 0) this.discardSlotOrder.splice(index, 1);
  }

  /* OLDCODE
    private removeTileFromDiscardArea(tileId: number): { x: number, y: number } | undefined {
      const numericId = Number(tileId);
      let discardPos: { x: number, y: number } | undefined;
  
      // 1. Remove from opponent discard sprites
      const opponentDiscardIndex = this.opponentDiscardTiles.findIndex((img) => Number(img.getData("discard-id")) === numericId);
      if (opponentDiscardIndex >= 0) {
        const img = this.opponentDiscardTiles[opponentDiscardIndex];
        discardPos = { x: img.x, y: img.y };
        img.destroy();
        this.opponentDiscardTiles.splice(opponentDiscardIndex, 1);
      }
  
      // 2. Remove personal discard sprite if present
      const runtime = this.tileMap.get(numericId);
      if (runtime && runtime.zone === "discard") {
        discardPos = { x: runtime.image.x, y: runtime.image.y };
        runtime.image.destroy();
        this.tileMap.delete(numericId);
      }
  
      // 3. Remove from personal discarded slot order
      this.removeFromDiscardOrder(numericId);
      return discardPos;
    }
  OLDCODE */
  /* NEWCODE */
  private removeTileFromDiscardArea(tileId: number): { x: number, y: number } | undefined {
    const numericId = Number(tileId);
    let discardPos: { x: number, y: number } | undefined;

    // Prefer exact discard grid slot position to ensure smooth transfer from discard area
    const grid = this.discardGrid();
    const slotIdx = this.discardSlotIndex(numericId, -1);
    if (slotIdx >= 0) {
      const slot = this.discardSlotFor(slotIdx, grid);
      discardPos = { x: Math.round(slot.x), y: Math.round(slot.y) };
    }

    // 1. Remove from opponent discard sprites
    const opponentDiscardIndex = this.opponentDiscardTiles.findIndex((img) => Number(img.getData("discard-id")) === numericId);
    if (opponentDiscardIndex >= 0) {
      const img = this.opponentDiscardTiles[opponentDiscardIndex];
      if (!discardPos) {
        discardPos = { x: img.x, y: img.y };
      }
      img.destroy();
      this.opponentDiscardTiles.splice(opponentDiscardIndex, 1);
    }

    // 2. Remove personal discard sprite if present
    const runtime = this.tileMap.get(numericId);
    if (runtime && runtime.zone === "discard") {
      if (!discardPos) {
        discardPos = { x: runtime.image.x, y: runtime.image.y };
      }
      runtime.image.destroy();
      this.tileMap.delete(numericId);
    }

    // 3. Remove from personal discarded slot order
    this.removeFromDiscardOrder(numericId);
    return discardPos;
  }
  /* NEWCODE */

  private discardSlotIndex(tileId: number, fallback: number): number {
    // OLDCODE
    // const index = this.discardSlotOrder.indexOf(tileId);
    // NEWCODE
    const numId = Number(tileId);
    const index = this.discardSlotOrder.indexOf(numId);
    return index >= 0 ? index : fallback;
  }

  /* OLDCODE
  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (runtime) runtime.slotIndex = index;
    });
  }
  OLDCODE */
  /* NEWCODE */
  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const numId = Number(id);
      /* OLDCODE
      const runtime = this.tileMap.get(id) ?? this.tileMap.get(numId) ?? this.tileMap.get(String(numId));
      OLDCODE */
      /* NEWCODE */
      const runtime = this.tileMap.get(numId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numId));
      /* NEWCODE */
      if (runtime) runtime.slotIndex = index;
    });
  }
  /* NEWCODE */

  /* OLDCODE
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();
  }
  OLDCODE */
  /* OLDCODE
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    // Flag that player has manually customized their rack layout
    this.hasUserManualRackOrder = true;

    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();
  }
  OLDCODE */
  /* NEWCODE */
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    // Flag that player has manually customized their rack layout
    this.hasUserManualRackOrder = true;

    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();

    // Dismiss active hint when player moves a rack tile
    this.clearHintHighlights();
  }
  /* NEWCODE */

  private registerTileInput(runtime: TileRuntime): void {
    runtime.image.setInteractive({
      useHandCursor: true,
      draggable: true,
      pixelPerfect: false,
    });

    this.input.setDraggable(runtime.image);

    /* OLDCODE
    this.tileInteractionManager.onPointerDown(runtime.image, (pointer: Phaser.Input.Pointer) => {
      if (runtime.zone === "pass") {
        pointer.event?.stopPropagation?.();
        this.playHaptic("tile-return");
        this.returnPassTileToRack(runtime.vm.tile_id!);
        return;
      }

      this.activeDragTile = runtime;
      this.suppressTapByTileId.delete(runtime.vm.tile_id!);

      this.tileInteractionManager.beginPointer(runtime.vm.tile_id!, pointer);

      runtime.isDragging = false;
      runtime.image.setDepth(100);

      this.showJokerWarning(runtime);
    });

    this.tileInteractionManager.onPointerOver(runtime.image, () => {
      this.showJokerWarning(runtime);
    });

    this.tileInteractionManager.onDragStart(runtime.image, () => {
      runtime.image.setDepth(100);
    });

    this.tileInteractionManager.onDrag(runtime.image, (pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (
        !runtime.isDragging &&
        !this.tileInteractionManager.hasReachedDragThreshold(
          runtime.vm.tile_id!,
          pointer,
          this.dragThresholdPx,
        )
      ) return;
    OLDCODE */
    /* NEWCODE */
    this.tileInteractionManager.onPointerDown(runtime.image, (pointer: Phaser.Input.Pointer) => {
      // Discarded tiles cannot be clicked or dragged
      if (runtime.zone === "discard") return;

      // Clear hint highlights when user touches or clicks a tile in their rack
      if (runtime.zone === "rack" && this.gameService.state.hint_cycle_mode() > 0) {
        this.clearHintHighlights();
      }

      if (runtime.zone === "pass") {
        pointer.event?.stopPropagation?.();
        this.playHaptic("tile-return");
        this.returnPassTileToRack(runtime.vm.tile_id!);
        return;
      }

      this.activeDragTile = runtime;
      this.suppressTapByTileId.delete(runtime.vm.tile_id!);

      this.tileInteractionManager.beginPointer(runtime.vm.tile_id!, pointer);

      runtime.isDragging = false;
      runtime.image.setDepth(100);

      this.showJokerWarning(runtime);
    });

    this.tileInteractionManager.onPointerOver(runtime.image, () => {
      if (runtime.zone === "discard") return;
      this.showJokerWarning(runtime);
    });

    this.tileInteractionManager.onDragStart(runtime.image, () => {
      // Discarded tiles cannot be dragged
      if (runtime.zone === "discard") return;
      runtime.image.setDepth(100);
    });

    this.tileInteractionManager.onDrag(runtime.image, (pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      // Discarded tiles cannot be dragged
      if (runtime.zone === "discard") return;

      if (
        !runtime.isDragging &&
        !this.tileInteractionManager.hasReachedDragThreshold(
          runtime.vm.tile_id!,
          pointer,
          this.dragThresholdPx,
        )
      ) return;
      /* NEWCODE */

      /* OLDCODE
      if (!runtime.isDragging) {
        runtime.isDragging = true;

        runtime.selected = false;
        this.selectedIds.delete(runtime.vm.tile_id!);
        runtime.image.clearTint();

        this.callbacks.onSelectionChanged([...this.selectedIds]);
      }

      runtime.image.setPosition(Math.round(dragX), Math.round(dragY));
      this.updateDragProxy(runtime, dragX, dragY);
      OLDCODE */
      /* OLDCODE
      if (!runtime.isDragging) {
        runtime.isDragging = true;

        runtime.selected = false;
        this.selectedIds.delete(runtime.vm.tile_id!);
        runtime.image.clearTint();

        this.callbacks.onSelectionChanged([...this.selectedIds]);
        // Mode B: Set opacity of original tile slot in rack to 30% via ghost image
        this.showRackDragGhost(runtime);
      }

      runtime.image.setPosition(Math.round(dragX), Math.round(dragY));
      this.updateDragProxy(runtime, dragX, dragY);
      this.updateJokerMagneticProximity(runtime, pointer.worldX, pointer.worldY);
      OLDCODE */
      /* NEWCODE */
      if (!runtime.isDragging) {
        runtime.isDragging = true;

        runtime.selected = false;
        this.selectedIds.delete(runtime.vm.tile_id!);
        runtime.image.clearTint();

        // Hide canvas sprite while dragging so only the topmost HTML proxy tile is visible
        runtime.image.setAlpha(0);

        this.callbacks.onSelectionChanged([...this.selectedIds]);
        // Show 30% ghost at original rack slot so player sees where tile came from
        this.showRackDragGhost(runtime);
      }

      runtime.image.setPosition(Math.round(dragX), Math.round(dragY));
      // Update topmost HTML proxy tile position (z-index: 1000 above labels and buttons)
      this.updateDragProxy(runtime, dragX, dragY);
      this.updateJokerMagneticProximity(runtime, pointer.worldX, pointer.worldY);
      /* NEWCODE */

      if (runtime.zone === "rack") {
        const isPassingDropTarget =
          this.isPassingPhase() &&
          (
            this.isInsidePassWaitingArea(pointer.worldX, pointer.worldY) ||
            this.isInsidePlayablePassDropArea(pointer.worldX, pointer.worldY)
          );

        if (isPassingDropTarget) {
          return;
        }


        if (this.isInsideRackArea(pointer.worldX, pointer.worldY)) {
          /* OLDCODE
          const newIndex = this.rackIndexFromDragX(runtime.vm.tile_id!, pointer.worldX);
          const currentIndex = this.rackOrder.indexOf(runtime.vm.tile_id!);

          if (newIndex !== currentIndex && newIndex >= 0) {
            this.moveRackTileToIndex(runtime.vm.tile_id!, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          OLDCODE */
          /* OLDCODE
          const numTileId = Number(runtime.vm.tile_id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          OLDCODE */
          /* NEWCODE */
          const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
          /* NEWCODE */
        }
      }
    });

    // OLDCODE
    /*
    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {
        runtime.image.setDepth(30);

        if (!runtime.isDragging) {
          this.returnTileToSlot(runtime);
          return;
        }

        this.suppressTapByTileId.add(runtime.vm.tile_id!);
        runtime.isDragging = false;

        if (
          this.isPassingPhase() &&
          runtime.zone === "rack" &&
          (
            this.isInsidePassWaitingArea(pointer.worldX, pointer.worldY) ||
            this.isInsidePlayablePassDropArea(pointer.worldX, pointer.worldY)
          )
        ) {
          this.tileInteractionManager.cleanupDrop(runtime.vm.tile_id!);
          this.snapTileToPassWaiting(runtime);
          return;
        }

        if (this.handleJokerSwapDrop(pointer.worldX, pointer.worldY, runtime)) {
          this.tileInteractionManager.cleanupDrop(runtime.vm.tile_id!);
          return;
        }

        if (
          runtime.zone === "rack" &&
          this.canAddTileToBottomExposure(runtime.vm) &&
          this.isInsideBottomExposure(pointer.worldX, pointer.worldY)
        ) {
          this.tileInteractionManager.cleanupDrop(runtime.vm.tile_id!);
          this.moveRackTileToBottomExposure(runtime);
          return;
        }

        if (
          this.tablePhase !== GamePhaseEnum.PASSING &&
          this.canDiscard &&
          this.isInsidePlayableDiscardArea(pointer.worldX, pointer.worldY)
        ) {
          this.tileInteractionManager.cleanupDrop(runtime.vm.tile_id!);
          this.snapTileToDiscard(runtime, ANIMATION_SPEED, "Cubic.Out");
          return;
        }

        this.tileInteractionManager.cleanupDrop(runtime.vm.tile_id!);
        this.returnTileToSlot(runtime);
      });
    });

    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      this.activeDragTile = undefined;

      const shouldSuppressTap = this.suppressTapByTileId.delete(runtime.vm.tile_id!);
      this.tileInteractionManager.finishPointer(runtime.vm.tile_id!);

      if (shouldSuppressTap) return;
    */
    /* OLDCODE
        this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
          this.tileInteractionManager.handleDrop(runtime, pointer, () => {
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      this.hideDragProxy();
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {
    OLDCODE */
    /* OLDCODE
    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {
    OLDCODE */
    /* OLDCODE
    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility when drag ends
      runtime.image.setAlpha(1);
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {
    OLDCODE */
    /* NEWCODE */
    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      // Discarded tiles cannot be dropped
      if (runtime.zone === "discard") return;
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility when drag ends
      runtime.image.setAlpha(1);
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {
        /* NEWCODE */
        const tileId = runtime.vm.tile_id ?? (runtime.vm as any).id;
        try {
          runtime.image.setDepth(30);

          if (!runtime.isDragging) {
            this.returnTileToSlot(runtime);
            return;
          }

          if (tileId != null) this.suppressTapByTileId.add(tileId);
          runtime.isDragging = false;

          if (
            this.isPassingPhase() &&
            runtime.zone === "rack" &&
            (
              this.isInsidePassWaitingArea(pointer.worldX, pointer.worldY) ||
              this.isInsidePlayablePassDropArea(pointer.worldX, pointer.worldY)
            )
          ) {
            if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
            this.snapTileToPassWaiting(runtime);
            return;
          }

          if (this.handleJokerSwapDrop(pointer.worldX, pointer.worldY, runtime)) {
            if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
            return;
          }

          if (
            runtime.zone === "rack" &&
            this.canAddTileToBottomExposure(runtime.vm) &&
            this.isInsideBottomExposure(pointer.worldX, pointer.worldY)
          ) {
            if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
            this.moveRackTileToBottomExposure(runtime);
            return;
          }

          if (
            this.tablePhase !== GamePhaseEnum.PASSING &&
            this.canDiscard &&
            this.isInsidePlayableDiscardArea(pointer.worldX, pointer.worldY)
          ) {
            if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
            this.snapTileToDiscard(runtime, ANIMATION_SPEED, "Cubic.Out");
            return;
          }

          if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
          this.returnTileToSlot(runtime);
        } catch (err) {
          console.error("[PhaserScene] Drop handling error:", err);
          if (tileId != null) this.tileInteractionManager.cleanupDrop(tileId);
          this.returnTileToSlot(runtime);
        }
      });
    });

    /* OLDCODE
    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      this.hideDragProxy();
      this.activeDragTile = undefined;
    OLDCODE */
    /* OLDCODE
    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      this.activeDragTile = undefined;
    OLDCODE */
    /* OLDCODE
    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility if pointer released
      runtime.image.setAlpha(1);
      this.activeDragTile = undefined;
    OLDCODE */
    /* NEWCODE */
    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      // Discarded tiles ignore pointer up
      if (runtime.zone === "discard") return;
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility if pointer released
      runtime.image.setAlpha(1);
      this.activeDragTile = undefined;
      /* NEWCODE */
      const tileId = runtime.vm.tile_id ?? (runtime.vm as any).id;
      const shouldSuppressTap = tileId != null ? this.suppressTapByTileId.delete(tileId) : false;
      if (tileId != null) {
        this.tileInteractionManager.finishPointer(tileId);
      }

      if (shouldSuppressTap) return;
      if (runtime.isDragging) return;
      /* OLDCODE
      if (runtime.zone === "discard") return;
      OLDCODE */
      if (runtime.zone !== "rack") return;

      const now = this.time.now;
      const previous = this.lastTapAtByTileId.get(runtime.vm.tile_id!) ?? 0;
      const isDoubleTap = now - previous <= this.doubleTapMs;

      this.lastTapAtByTileId.set(runtime.vm.tile_id!, now);
      if (!isDoubleTap) return;

      if (this.isPassingPhase()) {
        this.playHaptic("tile-tap");
        this.snapTileToPassWaiting(runtime);
        return;
      }

      if (this.tablePhase === GamePhaseEnum.PLAYING) {
        /* OLDCODE
        if (this.canAddTileToBottomExposure(runtime.vm)) {
          this.moveRackTileToBottomExposure(runtime);
          return;
        }
        OLDCODE */
        /* OLDCODE
        // Mode A (Double-Tap): Double-tapping matching natural tile in rack triggers automated flight
        if (this.activeSeat === "bottom" && this.turnStage === GameTurnStageEnum.NEED_DISCARD) {
          const matchingJoker = this.findMatchingExposedJokerForTile(runtime.vm);
          if (matchingJoker) {
            this.executeJokerSwap(matchingJoker, runtime, "double-tap");
            return;
          }
        }

        if (this.canAddTileToBottomExposure(runtime.vm)) {
          this.moveRackTileToBottomExposure(runtime);
          return;
        }
        OLDCODE */
        /* NEWCODE */
        // During NEED_EXPOSURE (after Call), double-clicking a rack tile moves it to the bottom exposure meld
        if (this.canAddTileToBottomExposure(runtime.vm)) {
          this.moveRackTileToBottomExposure(runtime);
          return;
        }
        /* NEWCODE */

        if (this.canDiscard) {
          runtime.selected = false;
          this.selectedIds.delete(runtime.vm.tile_id!);
          runtime.image.clearTint();
          this.snapTileToDiscard(runtime, ANIMATION_SPEED, "Cubic.Out");
        } else {
          runtime.selected = false;
          this.selectedIds.delete(runtime.vm.tile_id!);
          runtime.image.clearTint();
          this.returnTileToSlot(runtime);
        }
      }
    });
  }
  private applyTileSelection(runtime: TileRuntime): void {
    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected ? -this.layout.bottomTileLayout.height * 0.18 : 0;

    this.animationManager.animateRackTileSelection(
      runtime.image,
      slot.x,
      slot.y + selectedOffset,
    );

    /* OLDCODE
    if (runtime.selected) {
      runtime.image.setTint(0xe4f22c);
    } else {
      runtime.image.clearTint();
    }
    OLDCODE */
    /* NEWCODE */
    if (runtime.selected) {
      if (this.gameService.state.hint_cycle_mode() > 0) {
        this.clearHintHighlights();
      }
      runtime.image.setTint(0xe4f22c);
    } else {
      const highlightIds = this.gameService.state.active_highlight_tile_ids();
      const isHintActive = this.gameService.state.hint_cycle_mode() > 0;
      if (isHintActive && highlightIds.includes(Number(runtime.vm.tile_id))) {
        runtime.image.setTint(0xfff08a);
      } else {
        runtime.image.clearTint();
      }
    }
    /* NEWCODE */
  }
  // 
  /* OLDCODE
  private returnTileToSlot(runtime: TileRuntime): void {
    runtime.zone = "rack";

    if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
    }

    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected
      ? -this.layout.bottomTileLayout.height * 0.18
      : 0;

    this.animationManager.animateRackTileReturn(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y + selectedOffset),
      this.config.animation.dragReturnMs,
    );
  }
  OLDCODE */
  /* NEWCODE */
  private returnTileToSlot(runtime: TileRuntime): void {
    runtime.zone = "rack";
    runtime.image.setAlpha(1.0);

    /* OLDCODE
    if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
    }
    OLDCODE */
    /* OLDCODE
    const numTileId = Number(runtime.vm.tile_id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }
    OLDCODE */
    /* NEWCODE */
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
      this.reindexRackRuntimeSlots();
    }
    /* NEWCODE */

    const slot = this.slotFor(runtime);
    const selectedOffset = runtime.selected
      ? -this.layout.bottomTileLayout.height * 0.18
      : 0;

    this.animationManager.animateRackTileReturn(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y + selectedOffset),
      200,
    );

    /* NEWCODE */
    // Enforce clean, non-overlapping spacing for all tiles in rack
    this.layoutRackTiles(false);
    /* NEWCODE */
  }
  /* NEWCODE */
  // NEWCODE
  /* OLDCODE
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;
    let inset = 0;
    if (isMobilePortrait) {
      inset = this.layout.bottomTileLayout.width * 0.8;
    }
    return {
      x: rack.x + inset,
      width: Math.max(1, rack.width - inset * 2)
    };
  }
  OLDCODE */
  /* NEWCODE */
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    // Use full rack width so all 14 tiles fit and remain visible in mobile portrait
    return {
      x: rack.x,
      width: rack.width
    };
  }
  /* NEWCODE */

  private maxRackScroll(): number {
    if (!this.layout || !this.layout.bottomTileLayout || !this.rackOrder) return 0;
    const tileWidth = this.layout.bottomTileLayout.width;
    const finalGap = this.layout.bottomTileLayout.gap;
    const bounds = this.getRackBounds();
    const totalWidth = this.rackOrder.length * tileWidth + finalGap * (this.rackOrder.length - 1);
    return Math.max(0, totalWidth - bounds.width);
  }

  /* OLDCODE
    private slotFor(runtime: TileRuntime): Point {
      const index = this.rackOrder.indexOf(runtime.vm.tile_id!);
      const slot = this.layout.bottomTileLayout.slots[index];
  
      // NEWCODE
      const tileWidth = this.layout.bottomTileLayout.width;
      const finalGap = this.layout.bottomTileLayout.gap;
      const totalWidth = this.rackOrder.length * tileWidth + finalGap * (this.rackOrder.length - 1);
      const bounds = this.getRackBounds();
  
      let baseStartX = bounds.x + tileWidth / 2;
      if (totalWidth < bounds.width) {
        baseStartX = bounds.x + bounds.width / 2 - totalWidth / 2 + tileWidth / 2;
      }
  
      const slotX = baseStartX + index * (tileWidth + finalGap) - this.rackScrollX;
  
      return {
        x: slotX,
        y: slot ? slot.y : this.layout.bottomRack.y + this.layout.bottomRack.height / 2,
      };
      // OLDCODE
      // return slot ?? {
      //   x: this.layout.bottomRack.x + this.layout.bottomRack.width / 2,
      //   y: this.layout.bottomRack.y + this.layout.bottomRack.height / 2,
      // };
    }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private slotFor(runtime: TileRuntime): Point {
    let index = this.rackOrder.indexOf(runtime.vm.tile_id!);
    if (index === -1 && runtime.zone === "rack") {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
      index = this.rackOrder.length - 1;
    }

    const slotIndex = Math.max(0, index);
    const slot = this.layout.bottomTileLayout.slots[slotIndex];

    const tileWidth = this.layout.bottomTileLayout.width;
    const finalGap = this.layout.bottomTileLayout.gap;
    const totalWidth = this.rackOrder.length * tileWidth + finalGap * (this.rackOrder.length - 1);
    const bounds = this.getRackBounds();

    let baseStartX = bounds.x + tileWidth / 2;
    if (totalWidth < bounds.width) {
      baseStartX = bounds.x + bounds.width / 2 - totalWidth / 2 + tileWidth / 2;
    }

    const slotX = baseStartX + slotIndex * (tileWidth + finalGap) - this.rackScrollX;

    return {
      x: slotX,
      y: slot ? slot.y : this.layout.bottomRack.y + this.layout.bottomRack.height / 2,
    };
  }
  OLDCODE */
  /* NEWCODE */
  private slotForIndex(slotIndex: number): Point {
    const safeIndex = Math.max(0, slotIndex);
    const slot = this.layout.bottomTileLayout.slots[safeIndex];

    const tileWidth = this.layout.bottomTileLayout.width;
    const finalGap = this.layout.bottomTileLayout.gap;
    const totalWidth = this.rackOrder.length * tileWidth + finalGap * (this.rackOrder.length - 1);
    const bounds = this.getRackBounds();

    let baseStartX = bounds.x + tileWidth / 2;
    if (totalWidth < bounds.width) {
      baseStartX = bounds.x + bounds.width / 2 - totalWidth / 2 + tileWidth / 2;
    }

    const slotX = baseStartX + safeIndex * (tileWidth + finalGap) - this.rackScrollX;

    return {
      x: slotX,
      y: slot ? slot.y : this.layout.bottomRack.y + this.layout.bottomRack.height / 2,
    };
  }

  /* OLDCODE
  private slotFor(runtime: TileRuntime): Point {
    let index = this.rackOrder.indexOf(runtime.vm.tile_id!);
    if (index === -1 && runtime.zone === "rack") {
      this.rackOrder.push(runtime.vm.tile_id!);
      this.reindexRackRuntimeSlots();
      index = this.rackOrder.length - 1;
    }
    return this.slotForIndex(index);
  }
  OLDCODE */
  /* NEWCODE */
  // Get slot position for a tile without modifying rackOrder
  private slotFor(runtime: TileRuntime): Point {
    const tileId = Number(runtime.vm.tile_id!);
    let index = this.rackOrder.findIndex((id) => Number(id) === tileId);
    if (index === -1) {
      index = Math.max(0, runtime.slotIndex ?? 0);
    }
    return this.slotForIndex(index);
  }
  /* NEWCODE */
  /* NEWCODE */
  /* NEWCODE */
  private drawTable(): void {
    const gBg = this.bgGraphics;
    const g = this.graphics;

    gBg.clear();
    g.clear();

    const canvas = this.layout.canvas;
    const table = this.layout.tableOuter;
    const hud = this.layout.hud;

    /* OLDCODE
    const pageColor = COLOR_BLUE_NUM; //0x121a36; //0xDAB6D6
    const hudColor = COLOR_BLUE_NUM; //0x121a36;
    const tableBorderDark = 0x0b1228;
    const tableBorderInnerShadowGray = COLOR_GRAY_NUM;
    const tableBorderMid = 0x27314f;
    const tableBorderPink = 0xd64abf;
    const feltColor = COLOR_LAVENDER_NUM;//0xc783b8;
    const panelColor = 0x162449;
    const panelInner = 0x253a78;

    gBg.fillStyle(pageColor, 1);
    gBg.fillRect(0, 0, canvas.width, canvas.height);
    OLDCODE */
    /* NEWCODE */
    // The canvas is transparent so the 2px space around the table reveals the true page/host background (#2f4d99)
    // rather than drawing a solid blue border around the table.
    /* NEWCODE */

    /* OLDCODE
    // Header.
    gBg.fillStyle(hudColor, 1);
    gBg.fillRect(hud.x, hud.y, hud.width, hud.height);
    OLDCODE */



    /* OLDCODE
    const borderSize = this.layout.metrics.isMobile
      ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
      : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));
    // Every inset layer reduces its radius by the same inset.
    // The user requested removing rounded corners, so this is 0 for a sharp rectangular table.
    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    gBg.fillStyle(tableBorderDark, 1);
    gBg.fillRoundedRect(
      table.x,
      table.y,
      table.width,
      table.height,
      tableCornerRadius,
    );


    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    // Top and Left borders using the requested #051630 color.
    // This polygon interlocks perfectly with the bottom/right polygon using 45-degree miters.
    gBg.fillStyle(0x051630, 1);
    gBg.beginPath();
    gBg.moveTo(feltX + feltWidth, feltY); // Start at inner top-right
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize); // Miter to outer top-right
    gBg.lineTo(feltX - borderSize, feltY - borderSize); // Left to outer top-left
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize); // Down to outer bottom-left
    gBg.lineTo(feltX, feltY + feltHeight); // Miter to inner bottom-left
    gBg.lineTo(feltX, feltY); // Up to inner top-left
    gBg.lineTo(feltX + feltWidth, feltY); // Right back to start
    gBg.closePath();
    gBg.fill();

    // Apply the specified color to the bottom and right borders of the game table
    // We draw this as a single polygon with 45-degree mitered ends at the top-right and bottom-left
    // to perfectly match the 3D depth perspective against the dark background.
    gBg.fillStyle(0x303845, 1);
    gBg.beginPath();

    // 1. Start at the top-right corner of the inner felt
    gBg.moveTo(feltX + feltWidth, feltY);
    // 2. 45-degree miter up-right to the outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
    // 3. Straight down to the bottom-right outer table bounds
    gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
    // 4. Straight left to the bottom-left outer table bounds
    gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
    // 5. 45-degree miter up-right back to the bottom-left corner of the inner felt
    gBg.lineTo(feltX, feltY + feltHeight);
    // 6. Straight right to the bottom-right corner of the inner felt
    gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
    // 7. Straight up back to the starting point
    gBg.lineTo(feltX + feltWidth, feltY);

    gBg.closePath();
    gBg.fill();
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;

    // In mobile portrait, remove table border completely (borderSize = 0)
    const borderSize = isMobilePortrait
      ? 0
      : this.layout.metrics.isMobile
        ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.006))
        : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));

    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    const feltX = isMobilePortrait ? table.x : table.x + borderSize;
    const feltY = isMobilePortrait ? table.y : table.y + borderSize;
    const feltWidth = isMobilePortrait ? table.width : table.width - borderSize * 2;
    const feltHeight = isMobilePortrait ? table.height : table.height - borderSize * 2;

    // Draw borders only for desktop, tablet, and mobile landscape
    if (!isMobilePortrait) {
      gBg.fillStyle(tableBorderDark, 1);
      gBg.fillRoundedRect(
        table.x,
        table.y,
        table.width,
        table.height,
        tableCornerRadius,
      );

      // Top and Left borders using the requested #051630 color.
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right borders using #303845
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // On all mobile screens (portrait and landscape), remove the table border completely (borderSize = 0)
    const isMobile = this.layout.metrics.isMobile;

    const borderSize = isMobile
      ? 0
      : Math.max(6, Math.round(Math.min(table.width, table.height) * 0.009));

    const tableCornerRadius = 0;
    const feltCornerRadius = tableCornerRadius;

    const feltX = isMobile ? table.x : table.x + borderSize;
    const feltY = isMobile ? table.y : table.y + borderSize;
    const feltWidth = isMobile ? table.width : table.width - borderSize * 2;
    const feltHeight = isMobile ? table.height : table.height - borderSize * 2;

    // Draw borders only for desktop and tablet
    if (!isMobile) {
      gBg.fillStyle(tableBorderDark, 1);
      gBg.fillRoundedRect(
        table.x,
        table.y,
        table.width,
        table.height,
        tableCornerRadius,
      );

      // Top and Left borders using the requested #051630 color.
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right borders using #303845
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
    OLDCODE */
    /* OLDCODE
    // Remove the table black border completely for all devices
    const borderSize = 0;
    const tableCornerRadius = 0;
    const feltCornerRadius = 0;

    const feltX = table.x;
    const feltY = table.y;
    const feltWidth = table.width;
    const feltHeight = table.height;
    OLDCODE */
    /* OLDCODE
    const isDesktopOrIpad = !this.layout.metrics.isMobile || this.layout.metrics.isTablet;
    const borderSize = isDesktopOrIpad
      ? Math.max(3, Math.round(Math.min(table.width, table.height) * 0.005))
      : 0;
    const tableCornerRadius = 0;
    const feltCornerRadius = 0;

    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    if (borderSize > 0) {
      // Top and left border (#051630)
      gBg.fillStyle(0x051630, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY - borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX, feltY);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();

      // Bottom and right border (#303845)
      gBg.fillStyle(0x303845, 1);
      gBg.beginPath();
      gBg.moveTo(feltX + feltWidth, feltY);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY - borderSize);
      gBg.lineTo(feltX + feltWidth + borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX - borderSize, feltY + feltHeight + borderSize);
      gBg.lineTo(feltX, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY + feltHeight);
      gBg.lineTo(feltX + feltWidth, feltY);
      gBg.closePath();
      gBg.fill();
    }
    OLDCODE */
    /* OLDCODE
    const isDesktopOrIpad = !this.layout.metrics.isMobile || this.layout.metrics.isTablet;
    const borderSize = isDesktopOrIpad ? 4 : 0;
    const tableCornerRadius = 0;
    const feltCornerRadius = 0;

    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    if (borderSize > 0) {
      gBg.lineStyle(borderSize, 0x051630, 1);
      gBg.strokeRect(
        table.x + borderSize / 2,
        table.y + borderSize / 2,
        table.width - borderSize,
        table.height - borderSize,
      );
    }
    OLDCODE */
    /* NEWCODE */
    const isDesktopOrIpad = !this.layout.metrics.isMobile || this.layout.metrics.isTablet;
    /* OLDCODE
    const borderSize = isDesktopOrIpad ? 16 : 0;
    OLDCODE */
    /* NEWCODE */
    const borderSize = isDesktopOrIpad
      ? Math.round(Phaser.Math.Clamp(Math.min(table.width, table.height) * 0.014, 8, 16))
      : 0;
    /* NEWCODE */
    const tableCornerRadius = 0;
    const feltCornerRadius = 0;

    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;

    if (borderSize > 0) {
      gBg.lineStyle(borderSize, COLOR_BLUE_NUM, 1);
      gBg.strokeRect(
        table.x + borderSize / 2,
        table.y + borderSize / 2,
        table.width - borderSize,
        table.height - borderSize,
      );
    }
    /* NEWCODE */
    /* NEWCODE */

    this.tableBgImage.setVisible(true);
    this.tableBgImage.setPosition(feltX + feltWidth / 2, feltY + feltHeight / 2);
    // The source image includes a baked-in border ("outsider blue area of table").
    // We crop the built-in border out (approx 8% from edges) so we only use the pink texture.
    const origW = this.tableBgImage.width;
    const origH = this.tableBgImage.height;
    const cropBorderX = origW * 0.08;
    const cropBorderY = origH * 0.08;
    const cropW = origW - (cropBorderX * 2);
    const cropH = origH - (cropBorderY * 2);

    this.tableBgImage.setCrop(cropBorderX, cropBorderY, cropW, cropH);

    // Scale the image so the cropped area perfectly fits the felt, without overflowing the screen.
    // This allows the table border and outer blue page background to be visible!
    const scaleX = feltWidth / cropW;
    const scaleY = feltHeight / cropH;
    this.tableBgImage.setScale(scaleX, scaleY);

    /* NEWCODE */
    if (this.tableWatermarkImage && this.tableWatermarkImage.width > 0 && this.tableWatermarkImage.height > 0) {
      const discardArea = this.layout?.discardArea;
      const availW = discardArea && discardArea.width > 0 ? discardArea.width : feltWidth;
      const availH = discardArea && discardArea.height > 0 ? discardArea.height : feltHeight;
      const centerX = discardArea && discardArea.width > 0
        ? discardArea.x + discardArea.width / 2
        : feltX + feltWidth / 2;
      const centerY = discardArea && discardArea.height > 0
        ? discardArea.y + discardArea.height / 2
        : feltY + feltHeight / 2;

      const metrics = this.layout?.metrics;
      const isMobile = Boolean(metrics?.isMobile);
      const isPortrait = Boolean(metrics?.isPortrait);
      const isTablet = Boolean(metrics?.isTablet);

      const widthRatio = isMobile
        ? isPortrait
          ? 0.62
          : 0.42
        : isTablet
          ? 0.44
          : 0.38;
      const heightRatio = isMobile
        ? isPortrait
          ? 0.36
          : 0.55
        : isTablet
          ? 0.38
          : 0.34;

      const maxWatermarkW = availW * widthRatio;
      const maxWatermarkH = availH * heightRatio;
      const wmScale = Math.min(
        maxWatermarkW / this.tableWatermarkImage.width,
        maxWatermarkH / this.tableWatermarkImage.height,
      );

      this.tableWatermarkImage
        .setVisible(true)
        .setPosition(centerX, centerY)
        .setScale(wmScale);
    }
    /* NEWCODE */

    this.tableBgMaskGraphics.clear();
    this.tableBgMaskGraphics.fillStyle(0xffffff, 1);
    this.tableBgMaskGraphics.fillRoundedRect(
      feltX,
      feltY,
      feltWidth,
      feltHeight,
      feltCornerRadius,
    );

    // Removed manual corner covers because the corners are now sharp (radius 0), 
    // so the pink texture's sharp corners perfectly fit the table frame.
    /* const insetShadowWidth = Math.max(
      2,
      Math.round(borderSize * 0.26),
    );

    g.lineStyle(
      insetShadowWidth,
      0x000000,
      0.13,
    );

    g.strokeRoundedRect(
      feltX + insetShadowWidth / 2,
      feltY + insetShadowWidth / 2,
      feltWidth - insetShadowWidth,
      feltHeight - insetShadowWidth,
      Math.max(0, feltCornerRadius - insetShadowWidth / 2),
    ); */


    /* OLDCODE
    // Deep 3D inner shadow around the entire perimeter of the felt
    // We use a high-resolution loop to create a perfectly smooth, seamless gradient
    // so it looks like a real 3D shadow rather than distinct rectangles.
    const innerShadowTopLeft = 0x01050a;     // Matches the new #030d1c border
    const innerShadowBottomRight = 0x1e2430; // Matches the new #303845 border
    const isMobileTable = table.width < 640;
    const maxSpread = isMobileTable ? 10 : 22; // How far the shadow extends inward (in pixels)

    for (let i = 0; i < maxSpread; i++) {
      const progress = i / maxSpread;
      // Exponential decay for a realistic shadow falloff
      const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);

      // lineWidth = 1, so offset by 0.5 to keep it exactly inside the pixel boundary
      const inset = i + 0.5;

      // 1. Top and Left inner shadow
      g.lineStyle(1, innerShadowTopLeft, currentAlpha);
      g.beginPath();
      // Start from bottom-left corner
      g.moveTo(feltX + inset, feltY + feltHeight - inset);
      // Up to top-left corner
      g.lineTo(feltX + inset, feltY + inset);
      // Right to top-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + inset);
      g.strokePath();

      // 2. Bottom and Right inner shadow
      g.lineStyle(1, innerShadowBottomRight, currentAlpha);
      g.beginPath();
      // Start from top-right corner
      g.moveTo(feltX + feltWidth - inset, feltY + inset);
      // Down to bottom-right corner
      g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
      // Left to bottom-left corner
      g.lineTo(feltX + inset, feltY + feltHeight - inset);
      g.strokePath();
    }

    const liftWidth = Math.max(1, Math.round(borderSize * 0.10));

    g.lineStyle(
      liftWidth,
      0xffffff,
      0.03,
    );

    g.strokeRoundedRect(
      feltX + liftWidth / 2,
      feltY + liftWidth / 2,
      feltWidth - liftWidth,
      feltHeight - liftWidth,
      Math.max(0, feltCornerRadius - liftWidth / 2),
    );
    OLDCODE */
    /* OLDCODE
    // Draw the 3D perimeter shadow border only for desktop, tablet, and mobile landscape.
    // In mobile portrait, remove the black shadow border completely so the table extends edge-to-edge cleanly.
    if (!isMobilePortrait) {
      const innerShadowTopLeft = 0x01050a;     // Matches the #030d1c border
      const innerShadowBottomRight = 0x1e2430; // Matches the #303845 border
      const isMobileTable = table.width < 640;
      const maxSpread = isMobileTable ? 10 : 22; // Inward shadow spread in pixels

      for (let i = 0; i < maxSpread; i++) {
        const progress = i / maxSpread;
        const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);
        const inset = i + 0.5;

        // 1. Top and Left inner shadow
        g.lineStyle(1, innerShadowTopLeft, currentAlpha);
        g.beginPath();
        // Start from bottom-left corner
        g.moveTo(feltX + inset, feltY + feltHeight - inset);
        // Up to top-left corner
        g.lineTo(feltX + inset, feltY + inset);
        // Right to top-right corner
        g.lineTo(feltX + feltWidth - inset, feltY + inset);
        g.strokePath();

        // 2. Bottom and Right inner shadow
        g.lineStyle(1, innerShadowBottomRight, currentAlpha);
        g.beginPath();
        // Start from top-right corner
        g.moveTo(feltX + feltWidth - inset, feltY + inset);
        // Down to bottom-right corner
        g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
        // Left to bottom-left corner
        g.lineTo(feltX + inset, feltY + feltHeight - inset);
        g.strokePath();
      }

      const liftWidth = Math.max(1, Math.round(borderSize * 0.10));
      g.lineStyle(liftWidth, 0xffffff, 0.03);
      g.strokeRoundedRect(
        feltX + liftWidth / 2,
        feltY + liftWidth / 2,
        feltWidth - liftWidth,
        feltHeight - liftWidth,
        Math.max(0, feltCornerRadius - liftWidth / 2),
      );
    }
    OLDCODE */
    /* OLDCODE
    // Draw the 3D perimeter shadow border only for desktop and tablet.
    // On all mobile screens (portrait and landscape), remove the shadow border completely so the table extends edge-to-edge cleanly.
    if (!isMobile) {
      const innerShadowTopLeft = 0x01050a;     // Matches the #030d1c border
      const innerShadowBottomRight = 0x1e2430; // Matches the #303845 border
      const isMobileTable = table.width < 640;
      const maxSpread = isMobileTable ? 10 : 22; // Inward shadow spread in pixels

      for (let i = 0; i < maxSpread; i++) {
        const progress = i / maxSpread;
        const currentAlpha = 0.8 * Math.pow(1 - progress, 2.5);
        const inset = i + 0.5;

        // 1. Top and Left inner shadow
        g.lineStyle(1, innerShadowTopLeft, currentAlpha);
        g.beginPath();
        // Start from bottom-left corner
        g.moveTo(feltX + inset, feltY + feltHeight - inset);
        // Up to top-left corner
        g.lineTo(feltX + inset, feltY + inset);
        // Right to top-right corner
        g.lineTo(feltX + feltWidth - inset, feltY + inset);
        g.strokePath();

        // 2. Bottom and Right inner shadow
        g.lineStyle(1, innerShadowBottomRight, currentAlpha);
        g.beginPath();
        // Start from top-right corner
        g.moveTo(feltX + feltWidth - inset, feltY + inset);
        // Down to bottom-right corner
        g.lineTo(feltX + feltWidth - inset, feltY + feltHeight - inset);
        // Left to bottom-left corner
        g.lineTo(feltX + inset, feltY + feltHeight - inset);
        g.strokePath();
      }

      const liftWidth = Math.max(1, Math.round(borderSize * 0.10));
      g.lineStyle(liftWidth, 0xffffff, 0.03);
      g.strokeRoundedRect(
        feltX + liftWidth / 2,
        feltY + liftWidth / 2,
        feltWidth - liftWidth,
        feltHeight - liftWidth,
        Math.max(0, feltCornerRadius - liftWidth / 2),
      );
    }
    OLDCODE */

    g.fillStyle(0xffffff, 0.035);
    g.fillRoundedRect(
      this.layout.discardArea.x,
      this.layout.discardArea.y,
      this.layout.discardArea.width,
      this.layout.discardArea.height,
      14,
    );

    this.drawPsdRackPanel(
      this.layout.leftExposure,
      0,
      0,
      "vertical-left",
    );

    this.drawPsdRackPanel(
      this.layout.rightExposure,
      0,
      0,
      "vertical-right",
    );

    this.drawPsdRackPanel(
      this.layout.topExposure,
      0,
      0,
      "horizontal",
    );

    this.drawPsdRackPanel(
      this.layout.bottomExposure,
      0,
      0,
      "bottom",
    );

    this.drawActiveSeatExposureHighlight();
    /* NEWCODE */
    this.layoutWinnerExposureLabel();
    /* NEWCODE */

    /* OLDCODE
    const discardArea = this.layout.discardArea;
    this.discardMaskGraphics.clear();
    this.discardMaskGraphics.fillStyle(0xffffff);
    this.discardMaskGraphics.fillRect(discardArea.x, discardArea.y, discardArea.width, Math.max(0, discardArea.height));
    this.drawDiscardDebugArea();
    OLDCODE */
    /* NEWCODE */
    const discardArea = this.layout.discardArea;
    this.discardMaskGraphics.clear();
    this.discardMaskGraphics.fillStyle(0xffffff);
    this.discardMaskGraphics.fillRect(discardArea.x, discardArea.y, discardArea.width, Math.max(0, discardArea.height));
    this.drawDiscardDebugArea();

    /* OLDCODE
    // Publish discard area bounds to Angular so result popups match exact discard geometry
    this.callbacks.onDiscardAreaOverlay?.({
      x: Math.round(discardArea.x),
      y: Math.round(discardArea.y),
      width: Math.round(discardArea.width),
      height: Math.round(discardArea.height),
    });
    OLDCODE */
    /* NEWCODE */
    // For desktop: popup width matches top/bottom exposure width (capped at discardArea width)
    const isDesktop = !this.layout.metrics.isMobile && !this.layout.metrics.isTablet;
    const exposureWidth = this.layout.topExposure?.width ?? this.layout.bottomExposure?.width ?? discardArea.width;
    const popupWidth = isDesktop ? Math.min(exposureWidth, discardArea.width) : discardArea.width;
    const popupX = isDesktop ? Math.round(discardArea.x + (discardArea.width - popupWidth) / 2) : Math.round(discardArea.x);

    /* OLDCODE
    // Publish popup bounds to Angular so Mahjong, Dead Hand, and Wall Game popups size properly
    this.callbacks.onDiscardAreaOverlay?.({
      x: popupX,
      y: Math.round(discardArea.y),
      width: Math.round(popupWidth),
      height: Math.round(discardArea.height),
    });
    OLDCODE */
    /* NEWCODE */
    // Publish popup bounds and exact rack tile dimensions to Angular
    this.callbacks.onDiscardAreaOverlay?.({
      x: popupX,
      y: Math.round(discardArea.y),
      width: Math.round(popupWidth),
      height: Math.round(discardArea.height),
      tileWidth: Math.round(this.layout.bottomTileLayout.width),
      tileHeight: Math.round(this.layout.bottomTileLayout.height),
    });
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */

    if (this.sliderLeftButton) this.sliderLeftButton.setVisible(false);
    if (this.sliderRightButton) this.sliderRightButton.setVisible(false);

    // The instruction card is drawn as native HTML by PhaserBoardComponent so
    // its copy stays sharp at any device pixel ratio. UiLayoutManager publishes
    // its geometry from this same layout.
  }

  private exposurePanelMode(): ExposurePanelMode {
    const width = this.layout.canvas.width;
    const height = this.layout.canvas.height;

    const phoneLandscape =
      width > height &&
      height <= 520 &&
      width <= 980;

    if (this.layout.metrics.isMobile && this.layout.metrics.isPortrait) {
      return "mobile-portrait";
    }

    if (phoneLandscape || (this.layout.metrics.isMobile && !this.layout.metrics.isPortrait)) {
      return "mobile-landscape";
    }

    if (this.layout.metrics.isTablet) {
      return "tablet";
    }

    return "desktop";
  }
  private drawPsdRackPanel(
    rect: Rect,
    color: number,
    innerColor: number,
    mode: "vertical-left" | "vertical-right" | "horizontal" | "bottom",
  ): void {
    if (mode === "vertical-left") {
      this.drawPsdSideRackPanel(rect, "left", this.activeSeat === "left");
      return;
    }

    if (mode === "vertical-right") {
      this.drawPsdSideRackPanel(rect, "right", this.activeSeat === "right");
      return;
    }

    this.drawPsdHorizontalRackPanel(
      rect,
      mode,
      mode === "bottom"
        ? this.activeSeat === "bottom"
        : this.activeSeat === "top",
    );
  }
  private drawPsdSideRackPanel(
    rect: Rect,
    side: "left" | "right",
    active: boolean,
  ): void {
    const g = this.graphics;

    const x = Math.round(rect.x);
    const y = Math.round(rect.y);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);

    const shadowX = Math.max(4, Math.round(w * 0.045));
    const shadowY = Math.max(5, Math.round(w * 0.055));

    const compactMobile = this.layout.metrics.isMobile;


    const modeKey = this.exposurePanelMode();


    const lipRatio = this.gameLayout.exposureLipRatio(modeKey);

    const nameStripRatio = this.gameLayout.exposureNameStripRatio(modeKey);

    const lipW = Math.max(
      compactMobile ? 4 : 8,
      Math.round(w * lipRatio),
    );

    const nameStripW = Math.max(
      compactMobile ? 3 : 8,
      Math.round(w * nameStripRatio),
    );

    const dividerW = 1;
    const stripFill = active ? 0xd7d33a : 0x22488f;
    const stripHighlight = active ? 0xf0eb78 : 0x3c63bb;
    const dividerFill = active ? 0x9b9722 : 0x8ea4d0;

    // --- FIXED SHADOW SYSTEM ---
    const isMobile = this.layout.tableOuter.width < 640;
    const isTablet = this.layout.tableOuter.width >= 640 && this.layout.tableOuter.width < 1024;
    const maxSpread = isMobile ? 4 : isTablet ? 10 : 16;
    const shadowColor = 0x000000;

    // Slight directional offset for 3D feel
    const mobileOffsetX = side === "left" ? 2 : side === "right" ? -2 : 0;
    const tabletOffsetX = side === "left" ? 3 : side === "right" ? -3 : 0;
    const defaultOffsetX = side === "left" ? 4 : side === "right" ? -4 : 0;
    const shadowOffsetX = isMobile ? mobileOffsetX : isTablet ? tabletOffsetX : defaultOffsetX;
    const shadowOffsetY = isMobile ? 4 : isTablet ? 6 : 8;

    for (let i = maxSpread; i >= 0; i--) {
      const progress = i / maxSpread;
      const alpha = 0.015 + 0.065 * Math.pow(1 - progress, 2.5); // Soft exponential decay
      g.fillStyle(shadowColor, alpha);
      g.fillRoundedRect(
        x - i + shadowOffsetX,
        y - i + shadowOffsetY,
        w + i * 2,
        h + i * 2,
        i
      );
    }

    if (side === "left") {

      const contentX = x + lipW;
      const contentW = w - lipW - nameStripW - dividerW;
      const dividerX = contentX + contentW;
      const stripX = dividerX + dividerW;

      g.fillStyle(0x3159aa, 1);
      g.fillRect(x, y, lipW, h);

      g.fillStyle(0x5e82d5, 0.42);
      g.fillRect(
        x + Math.max(2, Math.round(lipW * 0.18)),
        y + Math.max(4, Math.round(h * 0.01)),
        Math.max(2, Math.round(lipW * 0.16)),
        h - Math.max(8, Math.round(h * 0.02)),
      );

      g.fillStyle(0x172c61, 1);
      g.fillRect(contentX, y, contentW, h);

      g.fillStyle(0x1f3b83, 0.76);
      g.fillRect(
        contentX + Math.max(2, Math.round(contentW * 0.035)),
        y + Math.max(4, Math.round(h * 0.01)),
        contentW - Math.max(4, Math.round(contentW * 0.07)),
        h - Math.max(8, Math.round(h * 0.02)),
      );

      g.fillStyle(0x07122d, 0.14);
      g.fillRect(
        contentX,
        y,
        Math.max(3, Math.round(contentW * 0.045)),
        h,
      );

      g.fillStyle(dividerFill, active ? 0.72 : 0.58);
      g.fillRect(
        dividerX,
        y + Math.max(4, Math.round(h * 0.012)),
        dividerW,
        h - Math.max(8, Math.round(h * 0.024)),
      );

      g.fillStyle(stripFill, 1);
      g.fillRect(stripX, y, nameStripW, h);



      g.fillStyle(stripHighlight, active ? 0.34 : 0.24);
      g.fillRect(
        stripX + Math.max(1, Math.round(nameStripW * 0.10)),
        y + Math.max(3, Math.round(h * 0.01)),
        Math.max(1, Math.round(nameStripW * (compactMobile ? 0.08 : 0.12))),
        h - Math.max(6, Math.round(h * 0.02)),
      );

      return;
    }


    const stripX = x;
    const dividerX = stripX + nameStripW;
    const contentX = dividerX + dividerW;
    const contentW = w - nameStripW - dividerW - lipW;
    const rightLipX = contentX + contentW;

    g.fillStyle(stripFill, 1);
    g.fillRect(stripX, y, nameStripW, h);


    if (nameStripW >= 6) {
      g.fillStyle(stripHighlight, active ? 0.22 : 0.16);
      g.fillRect(
        stripX + Math.max(1, Math.round(nameStripW * 0.18)),
        y + Math.max(3, Math.round(h * 0.01)),
        Math.max(1, Math.round(nameStripW * 0.06)),
        h - Math.max(6, Math.round(h * 0.02)),
      );
    }

    g.fillStyle(dividerFill, active ? 0.72 : 0.58);
    g.fillRect(
      dividerX,
      y + Math.max(4, Math.round(h * 0.012)),
      dividerW,
      h - Math.max(8, Math.round(h * 0.024)),
    );

    g.fillStyle(0x172c61, 1);
    g.fillRect(contentX, y, contentW, h);

    g.fillStyle(0x1f3b83, 0.76);
    g.fillRect(
      contentX + Math.max(2, Math.round(contentW * 0.035)),
      y + Math.max(4, Math.round(h * 0.01)),
      contentW - Math.max(4, Math.round(contentW * 0.07)),
      h - Math.max(8, Math.round(h * 0.02)),
    );

    g.fillStyle(0x07122d, 0.10);
    g.fillRect(
      contentX + contentW - Math.max(3, Math.round(contentW * 0.045)),
      y,
      Math.max(3, Math.round(contentW * 0.045)),
      h,
    );

    g.fillStyle(0x3159aa, 1);
    g.fillRect(rightLipX, y, lipW, h);

    g.fillStyle(0x5e82d5, 0.42);
    g.fillRect(
      rightLipX + Math.max(2, Math.round(lipW * 0.66)),
      y + Math.max(4, Math.round(h * 0.01)),
      Math.max(2, Math.round(lipW * 0.16)),
      h - Math.max(8, Math.round(h * 0.02)),
    );
  }
  private drawPsdHorizontalRackPanel(
    rect: Rect,
    mode: "horizontal" | "bottom",
    active: boolean,
  ): void {
    const g = this.graphics;

    const x = Math.round(rect.x);
    const y = Math.round(rect.y);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);

    const modeKey = this.exposurePanelMode();

    const isBottom = mode === "bottom";
    const lipRatio = isBottom ? this.gameLayout.bottomExposureLipRatio(modeKey) : this.gameLayout.exposureLipRatio(modeKey);
    const nameStripRatio = this.gameLayout.exposureNameStripRatio(modeKey);

    const topLipH = Math.max(
      this.layout.metrics.isMobile ? 4 : 8,
      Math.round(h * lipRatio),
    );

    const nameStripH = Math.max(
      this.layout.metrics.isMobile ? 4 : 8,
      Math.round(h * nameStripRatio),
    );

    const dividerH = 1;

    let contentY, dividerY, stripY, lipY, contentH;

    lipY = y;
    contentY = y + topLipH;
    contentH = h - topLipH - nameStripH - dividerH;
    dividerY = contentY + contentH;
    stripY = dividerY + dividerH;

    const contentX = x;
    const contentW = w;


    const stripFill = (active && !isBottom) ? 0xd7d33a : 0x22488f;
    const stripHighlight = (active && !isBottom) ? 0xf0eb78 : 0x3c63bb;
    const dividerFill = (active && !isBottom) ? 0x9b9722 : 0x8ea4d0;

    /* OLDCODE
        const isPassing = this.tablePhase === GamePhaseEnum.PASSING;
        const isActiveBottomLip = active && isBottom && !isPassing;
        const lipFill = isActiveBottomLip ? 0xd7d33a : 0x3159aa;
        const lipHighlight = isActiveBottomLip ? 0xf0eb78 : 0x5e82d5;
    OLDCODE */
    /* OLDCODE
        const isPassing = this.tablePhase === GamePhaseEnum.PASSING;
        const isActiveBottomLip = active && isBottom && !isPassing;
        const lipFill = isActiveBottomLip ? COLOR_AVOCADO_NUM : COLOR_BLUE_NUM;
        const lipHighlight = isActiveBottomLip ? 0xf0eb78 : 0x3c63bb;
    OLDCODE */
    /* NEWCODE */
    const isPassing = this.tablePhase === GamePhaseEnum.PASSING;
    const isCallAvailable = this.uiLayoutManager?.isCallOptionAvailable() ?? false;
    const isActiveBottomLip = (active || isCallAvailable) && isBottom && !isPassing;
    const lipFill = isActiveBottomLip ? COLOR_AVOCADO_NUM : COLOR_BLUE_NUM;
    const lipHighlight = isActiveBottomLip ? 0xf0eb78 : 0x3c63bb;
    /* NEWCODE */

    // --- FIXED SHADOW SYSTEM ---
    const isMobile = this.layout.tableOuter.width < 640;
    const isTablet = this.layout.tableOuter.width >= 640 && this.layout.tableOuter.width < 1024;
    const maxSpread = isMobile ? 4 : isTablet ? 10 : 16;
    const shadowColor = 0x000000;
    const shadowOffsetY = isMobile ? 4 : isTablet ? 6 : 8;

    for (let i = maxSpread; i >= 0; i--) {
      const progress = i / maxSpread;
      const alpha = 0.015 + 0.065 * Math.pow(1 - progress, 2.5); // Soft exponential decay
      g.fillStyle(shadowColor, alpha);
      g.fillRoundedRect(
        x - i,
        y - i + shadowOffsetY,
        w + i * 2,
        h + i * 2,
        i
      );
    }

    // g.fillRect(x, y, w, h);
    // g.lineStyle(1, 0x07142f, 0.45);
    // g.strokeRect(x, y, w, h);


    g.fillStyle(lipFill, 1);
    g.fillRect(x, lipY, w, topLipH);


    g.fillStyle(lipHighlight, (active && isBottom) ? 1 : 0.42);
    g.fillRect(
      x + Math.max(4, Math.round(w * 0.01)),
      lipY + Math.max(2, Math.round(topLipH * 0.18)),
      w - Math.max(8, Math.round(w * 0.02)),
      Math.max(2, Math.round(topLipH * 0.16)),
    );


    g.fillStyle(0x172c61, 1);
    g.fillRect(contentX, contentY, contentW, contentH);


    g.fillStyle(0x1f3b83, 0.76);
    g.fillRect(
      contentX + Math.max(4, Math.round(w * 0.01)),
      contentY + Math.max(3, Math.round(contentH * 0.045)),
      contentW - Math.max(8, Math.round(w * 0.02)),
      contentH - Math.max(6, Math.round(contentH * 0.09)),
    );


    g.fillStyle(0x07122d, 0.18);
    g.fillRect(
      contentX,
      contentY,
      contentW,
      Math.max(3, Math.round(contentH * 0.06)),
    );


    g.fillStyle(dividerFill, isBottom ? 0.72 : 0.58);
    g.fillRect(x, dividerY, w, dividerH);


    g.fillStyle(stripFill, 1);
    g.fillRect(x, stripY, w, nameStripH);

    if (nameStripH >= 8) {
      g.fillStyle(stripHighlight, active ? 0.22 : 0.16);
      g.fillRect(
        x + Math.max(3, Math.round(w * 0.01)),
        stripY + Math.max(1, Math.round(nameStripH * 0.18)),
        w - Math.max(6, Math.round(w * 0.02)),
        Math.max(1, Math.round(nameStripH * 0.06)),
      );
    }


    g.fillStyle(0x07122d, 0.22);
    g.fillRect(
      x,
      y + h - Math.max(3, Math.round(h * 0.018)),
      w,
      Math.max(3, Math.round(h * 0.018)),
    );
  }

  private drawActiveSeatExposureHighlight(): void {
    const rect = this.exposureRectForSeat(this.activeSeat);
    const g = this.graphics;

    const shortest = Math.min(rect.width, rect.height);
    const radius = Phaser.Math.Clamp(shortest * 0.18, 8, 18);

    const lineWidth = this.layout.metrics.isMobile ? 3 : 4;

    g.fillStyle(0xffd166, 0.08);
    g.fillRoundedRect(
      rect.x + 6,
      rect.y + 6,
      rect.width - 12,
      rect.height - 12,
      radius,
    );
  }

  private exposureRectForSeat(seat: TableSeat): Rect {
    if (seat === "bottom") {
      return this.layout.bottomExposure;
    }

    if (seat === "top") {
      return this.layout.topExposure;
    }

    if (seat === "left") {
      return this.layout.leftExposure;
    }

    return this.layout.rightExposure;
  }

  private createStaticUi(): void {
    this.uiLayoutManager.createStaticUi(this);
    this.game.events.on("mobile-drawer:close", () => this.uiLayoutManager.closeMobileDrawers());
    this.game.events.on(
      "instruction-panel:primary-action",
      () => this.uiLayoutManager.handleHtmlPrimaryAction(),
    );
    this.game.events.on(
      "instruction-panel:mahjong",
      () => this.handleHtmlMahjongAction(),
    );
    this.game.events.on(
      "dead-hand:select-seat",
      (seat: Exclude<TableSeat, "bottom">) => this.handleHtmlDeadHandSeatChosen(seat),
    );
    this.game.events.on(
      "dead-hand:cancel",
      () => this.closeDeadHandSeatSelection(),
    );
    this.game.events.on("mobile-header:toggle", this.toggleMobileHeader, this);
    /* NEWCODE */
    this.game.events.on("hamburger:toggle", () => this.uiLayoutManager.toggleHamburgerMenu(), this);
    /* NEWCODE */
    this.game.events.on("mobile-action:toggle", () => this.uiLayoutManager.toggleMobileActionMenu(), this);
    /* NEWCODE */
    /* NEWCODE */
    this.game.events.on("play-stop-charleston", () => this.soundManager.playCharlestonStopVoice(), this);

    this.instructionPanelBg = this.add.graphics().setDepth(50);
    /* OLDCODE
        this.game.events.on("instruction-panel:sync", (state: any) => {
          this.instructionPanelBg?.clear();
          if (state && state.visible) {
            this.instructionPanelBg?.fillStyle(state.borderWidth === 0 ? 0xc7c22e : 0xf4f2ec);
            this.instructionPanelBg?.fillRoundedRect(state.x, state.y, state.width, state.height, state.radius);
            if (state.borderWidth > 0) {
              this.instructionPanelBg?.lineStyle(state.borderWidth, 0xc7c22e);
              this.instructionPanelBg?.strokeRoundedRect(state.x, state.y, state.width, state.height, state.radius);
            }
          }
        });
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("instruction-panel:sync", (state: any) => {
      this.instructionPanelBg?.clear();
      if (state && state.visible) {
        let bgHex = 0xc7c22e;
        if (state.backgroundColor) {
          if (typeof state.backgroundColor === "number") {
            bgHex = state.backgroundColor;
          } else if (typeof state.backgroundColor === "string" && state.backgroundColor.startsWith("#")) {
            bgHex = parseInt(state.backgroundColor.slice(1), 16);
          }
        } else if (state.borderWidth > 0) {
          bgHex = 0xf4f2ec;
        }
        this.instructionPanelBg?.fillStyle(bgHex);
        this.instructionPanelBg?.fillRoundedRect(state.x, state.y, state.width, state.height, state.radius);
        if (state.borderWidth > 0) {
          this.instructionPanelBg?.lineStyle(state.borderWidth, 0xc7c22e);
          this.instructionPanelBg?.strokeRoundedRect(state.x, state.y, state.width, state.height, state.radius);
        }
      }
    });
    /* NEWCODE */

    this.layoutStaticUi();
  }
  /* OLDCODE
    private handleHtmlMahjongAction(): void {
      if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE && this.activeExposureBuildTileIds.length > 0) {
        this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
        this.activeExposureBuildTileIds = [];
        for (const button of this.exposureCloseButtons.values()) {
          button.destroy();
        }
        this.exposureCloseButtons.clear();
  
        // Delay the mahjong declare slightly to ensure backend processes the exposure first
        setTimeout(() => {
          this.callbacks.onMahjongDeclare?.();
        }, 500);
      } else {
        this.callbacks.onMahjongDeclare?.();
      }
    }
  OLDCODE */
  /* OLDCODE
    private handleHtmlMahjongAction(): void {
      if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE && this.activeExposureBuildTileIds.length > 0) {
        this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
        this.activeExposureBuildTileIds = [];
        this.turnStage = GameTurnStageEnum.NEED_DISCARD;
        for (const button of this.exposureCloseButtons.values()) {
          button.destroy();
        }
        this.exposureCloseButtons.clear();
  
        // Delay the mahjong declare slightly to ensure backend processes the exposure first
        setTimeout(() => {
          this.callbacks.onMahjongDeclare?.();
        }, 500);
      } else {
        this.callbacks.onMahjongDeclare?.();
      }
    }
  OLDCODE */
  /* OLDCODE
  private handleHtmlMahjongAction(): void {
    if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE && this.activeExposureBuildTileIds.length > 0) {
      this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
      this.activeExposureBuildTileIds = [];
      this.exposureBuildAsset = undefined;
      this.turnStage = GameTurnStageEnum.NEED_DISCARD;
      for (const button of this.exposureCloseButtons.values()) {
        button.destroy();
      }
      this.exposureCloseButtons.clear();

      // Delay the mahjong declare slightly to ensure backend processes the exposure first
      setTimeout(() => {
        this.callbacks.onMahjongDeclare?.();
      }, 500);
    } else {
      this.callbacks.onMahjongDeclare?.();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private handleHtmlMahjongAction(): void {
    if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE && this.activeExposureBuildTileIds.length > 0) {
      // If exposure does not have at least 3 tiles, do not submit an invalid exposure or force NEED_DISCARD
      if (this.activeExposureBuildTileIds.length < 3) {
        this.callbacks.onMahjongDeclare?.();
        return;
      }

      this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
      this.activeExposureBuildTileIds = [];
      this.exposureBuildAsset = undefined;
      for (const button of this.exposureCloseButtons.values()) {
        button.destroy();
      }
      this.exposureCloseButtons.clear();

      // Delay the mahjong declare slightly to ensure backend processes the exposure first
      setTimeout(() => {
        this.callbacks.onMahjongDeclare?.();
      }, 500);
    } else {
      this.callbacks.onMahjongDeclare?.();
    }
  }
  /* NEWCODE */

  private layoutStaticUi(): void {
    if (!this.layout) return;

    this.uiLayoutManager.layoutStaticUi({
      username: this.callbacks.getUsername(),
      layout: this.layout,
      renderDpr: this.renderDpr,
      tablePhase: this.tablePhase,
      charlestonStage: this.charlestonState?.stage,
      isPersonalTurn: this.stateManager.isPersonalTurn,
      passDirection: this.passDirection,
      wallTileCount: this.wallTileCount,
      passWaitingCount: this.passWaitingTileIds.length,
      canSubmitPass: this.canSubmitPassWaitingTiles(),
      isPassAnimating: this.isPassAnimating,
      isPickAnimating: this.isPickAnimating,
      activeSeat: this.activeSeat,
      canDiscard: this.canDiscard,
      canPickFromWall: this.canPickFromWall(true),
    });
    /* OLDCODE
    this.uiLayoutManager.setMobileHeaderVisible(
      !this.mobileHeaderCollapsed || !this.layout.metrics.isMobile,
    );
    OLDCODE */
    /* NEWCODE */
    this.uiLayoutManager.setMobileHeaderVisible(
      !this.mobileHeaderCollapsed,
    );
    /* NEWCODE */
  }



  /* OLDCODE
  private toggleMobileHeader(): void {
    if (!this.layout?.metrics.isMobile) return;

    this.mobileHeaderCollapsed = !this.mobileHeaderCollapsed;
    if (this.mobileHeaderCollapsed) this.uiLayoutManager.closeMobileDrawers();
    this.callbacks.onMobileHeaderChanged(this.mobileHeaderCollapsed);
    this.resize(this.scale.width, this.scale.height);
  }
  OLDCODE */
  /* NEWCODE */
  private toggleMobileHeader(): void {
    if (!this.layout) return;

    this.mobileHeaderCollapsed = !this.mobileHeaderCollapsed;
    if (this.mobileHeaderCollapsed) this.uiLayoutManager.closeMobileDrawers();
    this.callbacks.onMobileHeaderChanged(this.mobileHeaderCollapsed);
    this.resize(this.scale.width, this.scale.height);
  }
  /* NEWCODE */

  /* OLDCODE
  private layoutMobileHeaderToggle(): void {
    if (!this.callbacks.onMobileHeaderToggleOverlay) return;

    if (!this.layout || !this.layout.metrics.isMobile) {
      this.callbacks.onMobileHeaderToggleOverlay({
        visible: false,
        x: 0,
        y: 0,
        icon: "",
      });
      return;
    }

    const topExposure = this.layout.topExposure;
    const portrait = this.layout.metrics.isPortrait;
    // Match the wall counter on the opposite side of the top exposure:
    // bottom-left in portrait and left-centre in landscape.
    const toggleX = portrait
      ? topExposure.x + 18
      : topExposure.x - 18;
    const toggleY = portrait
      ? topExposure.y + topExposure.height + 22
      // When the landscape header is expanded, move the up-arrow below its
      // visual centre so it does not overlap the revealed header controls.
      : topExposure.y + topExposure.height / 2 + (this.mobileHeaderCollapsed
        ? 0
        : Math.round(Phaser.Math.Clamp(topExposure.height * 0.18, 10, 16)));

    this.callbacks.onMobileHeaderToggleOverlay({
      visible: true,
      x: Math.round(toggleX),
      y: Math.round(toggleY),
      icon: this.mobileHeaderCollapsed ? "keyboard_arrow_down" : "keyboard_arrow_up",
    });
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private layoutMobileHeaderToggle(): void {
    if (!this.callbacks.onMobileHeaderToggleOverlay) return;

    if (!this.layout) {
      this.callbacks.onMobileHeaderToggleOverlay({
        visible: false,
        x: 0,
        y: 0,
        icon: "",
      });
      return;
    }

    const topExposure = this.layout.topExposure;
    const portrait = this.layout.metrics.isPortrait;
    // In landscape, center the toggle arrow in the gap between leftExposure and topExposure
    // to match the wall counter on the right side of topExposure.
    const leftExposureRight = this.layout.leftExposure
      ? this.layout.leftExposure.x + this.layout.leftExposure.width
      : 0;
    const toggleX = portrait
      ? topExposure.x + 18
      : (leftExposureRight > 0
          ? (leftExposureRight + topExposure.x) / 2
          : topExposure.x - 18);

    const toggleY = portrait
      ? topExposure.y + topExposure.height + 22
      // When the landscape header is expanded, move the up-arrow below its
      // visual centre so it does not overlap the revealed header controls.
      : topExposure.y + topExposure.height / 2 + (this.mobileHeaderCollapsed
        ? 0
        : Math.round(Phaser.Math.Clamp(topExposure.height * 0.18, 10, 16)));

    this.callbacks.onMobileHeaderToggleOverlay({
      visible: true,
      x: Math.round(toggleX),
      y: Math.round(toggleY),
      icon: this.mobileHeaderCollapsed ? "keyboard_arrow_down" : "keyboard_arrow_up",
    });
  }
  OLDCODE */
  /* OLDCODE
  private layoutMobileHeaderToggle(): void {
    if (!this.callbacks.onMobileHeaderToggleOverlay) return;

    if (!this.layout) {
      this.callbacks.onMobileHeaderToggleOverlay({
        visible: false,
        x: 0,
        y: 0,
        icon: "",
      });
      return;
    }

    const topExposure = this.layout.topExposure;
    const leftExposureRight = this.layout.leftExposure
      ? this.layout.leftExposure.x + this.layout.leftExposure.width
      : this.layout.tableOuter.x;
    const hasLeftLane = topExposure.x - leftExposureRight >= 28;

    // Place at the left side of topExposure when a left lane exists (desktop, tablet/mobile landscape).
    // In full-width portrait layouts, anchor at the bottom-left edge below topExposure.
    const toggleX = hasLeftLane
      ? (leftExposureRight + topExposure.x) / 2
      : topExposure.x + 18;

    const toggleY = hasLeftLane
      ? topExposure.y + topExposure.height / 2
      : topExposure.y + topExposure.height + 22;

    this.callbacks.onMobileHeaderToggleOverlay({
      visible: true,
      x: Math.round(toggleX),
      y: Math.round(toggleY),
      icon: "menu",
    });
  }
  OLDCODE */
  /* NEWCODE */
  private layoutMobileHeaderToggle(): void {
    if (!this.callbacks.onMobileHeaderToggleOverlay) return;

    /* OLDCODE
    if (!this.layout) {
      this.callbacks.onMobileHeaderToggleOverlay({
        visible: false,
        x: 0,
        y: 0,
        icon: "",
      });
      return;
    }

    const topExposure = this.layout.topExposure;
    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;
    const toggleX = isMobilePortrait && this.layout.leftExposure
      ? this.layout.leftExposure.x + this.layout.leftExposure.width + 18
      : topExposure.x + 18;
    const toggleY = topExposure.y + topExposure.height + 22;

    this.callbacks.onMobileHeaderToggleOverlay({
      visible: true,
      x: Math.round(toggleX),
      y: Math.round(toggleY),
      icon: this.mobileHeaderCollapsed ? "keyboard_arrow_down" : "keyboard_arrow_up",
    });
    OLDCODE */
    /* NEWCODE */
    // Main header hamburger now sits directly at this position; hide the arrow toggle on all devices.
    this.callbacks.onMobileHeaderToggleOverlay({
      visible: false,
      x: 0,
      y: 0,
      icon: "",
    });
    /* NEWCODE */
  }
  /* NEWCODE */
  /* NEWCODE */

  /* OLDCODE
    private showClaimWindow(tile: any): void {
      if (!tile) return;
      const texture = this.resolveTileTexture(tile);
      const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
  
      if (!dataUrl) {
        setTimeout(() => this.showClaimWindow(tile), 200);
        return;
      }
  
      this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    }
  
    private hideClaimWindow(): void {
      this.uiLayoutManager.updateClaimWindow(false);
    }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private showClaimWindow(tile: any): void {
    if (!tile) return;

    if (this.isOpponentJokerExchangeBusy()) {
      this.claimWindowWaitTimer?.remove(false);
      this.claimWindowWaitTimer = this.time.delayedCall(120, () => {
        this.claimWindowWaitTimer = undefined;
        this.showClaimWindow(tile);
      });
      return;
    }

    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      this.claimWindowWaitTimer?.remove(false);
      this.claimWindowWaitTimer = this.time.delayedCall(200, () => {
        this.claimWindowWaitTimer = undefined;
        this.showClaimWindow(tile);
      });
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */

  /* OLDCODE
  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private hideClaimWindow(): void {
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.uiLayoutManager.updateClaimWindow(false);
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */

  /* NEWCODE */
  // Generates data URL for any discarded tile and displays it between the buttons
  private updateLatestDiscardVisual(tile: any): void {
    if (!tile) return;
    try {
      const texture = this.resolveTileTexture(tile);
      const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
      if (dataUrl) {
        this.uiLayoutManager.setLatestDiscardTile(dataUrl);
      }
    } catch {
      // Safe fallback
    }
  }
  /* NEWCODE */
  /* NEWCODE */

  private layoutClaimTileSprite(): void {
    // We now use HTML for rendering the claim tile, so we don't position a Phaser sprite.
  }

  /* OLDCODE
    private processPendingClaimTile(): void {
      if (this.pendingClaimTileId) {
        if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) {
          const runtime = this.tileMap.get(this.pendingClaimTileId);
          if (runtime && (runtime.zone === "rack" || runtime.zone === "discard")) {
            const seat = this.activeSeat;
            if (seat === "bottom" || this.stateManager.isPersonalTurn) {
              // Local player won the claim
              if (!this.exposureBuildAsset && runtime.vm && runtime.vm.tile_id) {
                this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[runtime.vm.tile_id]);
              }
              if (runtime.zone === "discard") {
                if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
                  this.rackOrder.push(runtime.vm.tile_id!);
                }
                runtime.zone = "rack"; // Temporarily treat as rack so it can be moved to the exposure
              }
              if (this.layout?.discardArea) {
                const center = this.layout.discardArea;
                runtime.image.setPosition(
                  Math.round(center.x + center.width / 2),
                  Math.round(center.y + center.height / 2)
                );
              }
              this.moveRackTileToBottomExposure(runtime);
            } else {
              // Opponent won the claim
              const rect = this.exposureRectForSeat(seat);
              this.tweens.add({
                targets: runtime.image,
                x: rect.x + rect.width / 2,
                y: rect.y + rect.height / 2,
                duration: ANIMATION_SPEED,
                ease: "Cubic.Out",
                onComplete: () => {
                  // Hide it after animating; handleExposuresSet should render their exposure.
                  runtime.image.setAlpha(0);
                }
              });
            }
            this.pendingClaimTileId = undefined;
          }
        } else if (this.tablePhase !== GamePhaseEnum.CLAIM) {
          // If we are no longer in the CLAIM phase and didn't get NEED_EXPOSURE, clear it
          this.pendingClaimTileId = undefined;
        }
      }
    }
  OLDCODE */
  /* NEWCODE */
  private processPendingClaimTile(): void {
    if (this.pendingClaimTileId) {
      const isExposureStage = this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
        || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE
        || (this.turnStage as any) === 3
        || (this.turnStage as any) === "3";
      if (isExposureStage) {
        const runtime = this.tileMap.get(this.pendingClaimTileId);
        if (runtime && (runtime.zone === "rack" || runtime.zone === "discard")) {
          const seat = this.activeSeat;
          if (seat === "bottom" || this.stateManager.isPersonalTurn) {
            // Local player won the claim
            if (!this.exposureBuildAsset && runtime.vm && runtime.vm.tile_id) {
              this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[runtime.vm.tile_id]);
            }
            if (runtime.zone === "discard") {
              if (!this.rackOrder.includes(runtime.vm.tile_id!)) {
                this.rackOrder.push(runtime.vm.tile_id!);
              }
              runtime.zone = "rack"; // Temporarily treat as rack so it can be moved to the exposure
            }
            if (this.layout?.discardArea) {
              const center = this.layout.discardArea;
              runtime.image.setPosition(
                Math.round(center.x + center.width / 2),
                Math.round(center.y + center.height / 2)
              );
            }
            this.pendingCallTileId = runtime.vm.tile_id!;
            this.pendingCallHasExposedRackTile = false;
            this.moveRackTileToBottomExposure(runtime);
          } else {
            // Opponent won the claim
            const rect = this.exposureRectForSeat(seat);
            this.tweens.add({
              targets: runtime.image,
              x: rect.x + rect.width / 2,
              y: rect.y + rect.height / 2,
              duration: ANIMATION_SPEED,
              ease: "Cubic.Out",
              onComplete: () => {
                // Hide it after animating; handleExposuresSet should render their exposure.
                runtime.image.setAlpha(0);
              }
            });
          }
          this.pendingClaimTileId = undefined;
        }
      } else if (this.tablePhase !== GamePhaseEnum.CLAIM && (this.tablePhase as any) !== 4) {
        // If we are no longer in the CLAIM phase and didn't get NEED_EXPOSURE, clear it
        this.pendingClaimTileId = undefined;
      }
    }
  }
  /* NEWCODE */

  /* NEWCODE */
  /* OLDCODE
  // Public method to extract high-resolution image Data URL from Phaser texture atlas
  public getTileDataUrl(tileIdOrDef: any): string | undefined {
    try {
      const texture = this.resolveTileTexture(tileIdOrDef);
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  // Public method to extract high-resolution image Data URL from Phaser texture atlas using strongly-typed tile object
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      const texture = this.resolveTileTexture(tile);
  OLDCODE */
  /* NEWCODE */
  // Public method to extract high-resolution 2x image Data URL from Phaser texture atlas
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      const tileObj = (tile && (tile as any).tile_id != null ? this.allTiles[(tile as any).tile_id] : undefined) ?? tile;
      const texture = this.gameService.resolve(tileObj as TileEntityGSDto, 120);
      /* NEWCODE */
      /* NEWCODE */
      if (!texture) return undefined;
      const cacheKey = `${texture.atlasKey}:${texture.frameKey}`;
      let dataUrl = this.tileDataUrlCache.get(cacheKey);
      if (!dataUrl) {
        dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
        if (dataUrl) this.tileDataUrlCache.set(cacheKey, dataUrl);
      }
      return dataUrl;
    } catch {
      return undefined;
    }
  }
  /* NEWCODE */

  /* OLDCODE
  private resolveTileTexture(tile: any): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = typeof tile === "object" && tile.tile_id !== undefined ? this.allTiles[tile.tile_id] : (this.allTiles[tile] ?? tile);
    return this.gameService.resolve(tileObj, tileWidth);
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private resolveTileTexture(tile: any): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = (tile && tile.tile_id != null ? this.allTiles[tile.tile_id] : undefined) ?? tile;
    return this.gameService.resolve(tileObj, tileWidth);
  }
  OLDCODE */
  /* NEWCODE */
  // Resolve tile texture for strongly-typed tile object
  private resolveTileTexture(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = (tile && (tile as any).tile_id != null ? this.allTiles[(tile as any).tile_id] : undefined) ?? tile;
    return this.gameService.resolve(tileObj as TileEntityGSDto, tileWidth);
  }
  /* NEWCODE */
  /* NEWCODE */

  private getFrameDataUrl(atlasKey: string, frameKey: string): string | undefined {
    const texture = this.textures.get(atlasKey);
    if (!texture || texture.key === '__MISSING') return undefined;
    const frame = texture.get(frameKey);
    if (!frame) return undefined;

    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sourceImage = frame.source.image as HTMLImageElement | HTMLCanvasElement;
    if (!sourceImage) return undefined;

    ctx.drawImage(sourceImage, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.width, frame.height);
    return canvas.toDataURL();
  }

  /* NEWCODE */
  private dragProxyElement: HTMLImageElement | null = null;
  private tileDataUrlCache = new Map<string, string>();

  private getDragProxy(): HTMLImageElement | null {
    if (this.dragProxyElement && this.dragProxyElement.isConnected) {
      return this.dragProxyElement;
    }
    if (typeof document === "undefined") return null;
    let el = document.getElementById("phaser-drag-tile-proxy") as HTMLImageElement | null;
    if (!el) {
      el = document.createElement("img");
      el.id = "phaser-drag-tile-proxy";
      el.className = "drag-tile-proxy";
      el.alt = "";
      el.style.position = "absolute";
      el.style.top = "0";
      el.style.left = "0";
      el.style.zIndex = "1000";
      el.style.pointerEvents = "none";
      el.style.display = "none";
      el.style.userSelect = "none";
      el.style.webkitUserSelect = "none";
      el.style.willChange = "transform";
      const hostContainer = this.game?.canvas?.parentElement?.parentElement || this.game?.canvas?.parentElement || document.body;
      hostContainer.appendChild(el);
    }
    this.dragProxyElement = el;
    return el;
  }

  private showDragProxy(runtime: TileRuntime, dragX: number, dragY: number): void {
    const proxy = this.getDragProxy();
    if (!proxy) return;

    const texture = this.resolveTileTexture(runtime.vm);
    const cacheKey = `${texture.atlasKey}:${texture.frameKey}`;
    let dataUrl = this.tileDataUrlCache.get(cacheKey);
    if (!dataUrl) {
      dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
      if (dataUrl) {
        this.tileDataUrlCache.set(cacheKey, dataUrl);
      }
    }

    if (dataUrl && proxy.src !== dataUrl) {
      proxy.src = dataUrl;
    }

    /* OLDCODE
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;
    proxy.style.display = "block";
    OLDCODE */
    /* OLDCODE
    const dpr = this.renderDpr || (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
    const width = Math.round(runtime.image.displayWidth / dpr);
    const height = Math.round(runtime.image.displayHeight / dpr);
    const screenX = Math.round(dragX / dpr);
    const screenY = Math.round(dragY / dpr);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(screenX - width / 2)}px, ${Math.round(screenY - height / 2)}px, 0)`;
    proxy.style.display = "block";
    OLDCODE */
    /* NEWCODE */
    // dragX, dragY, and displaySize are already in 1:1 CSS screen pixels.
    // Do not divide by DPR; use exact tile size and center it under the pointer.
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;
    proxy.style.display = "block";
    /* NEWCODE */
  }

  private updateDragProxy(runtime: TileRuntime, dragX: number, dragY: number): void {
    const proxy = this.getDragProxy();
    if (!proxy || proxy.style.display === "none") {
      this.showDragProxy(runtime, dragX, dragY);
      return;
    }
    /* OLDCODE
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;
    OLDCODE */
    /* OLDCODE
    const dpr = this.renderDpr || (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
    const width = Math.round(runtime.image.displayWidth / dpr);
    const height = Math.round(runtime.image.displayHeight / dpr);
    const screenX = Math.round(dragX / dpr);
    const screenY = Math.round(dragY / dpr);
    proxy.style.transform = `translate3d(${Math.round(screenX - width / 2)}px, ${Math.round(screenY - height / 2)}px, 0)`;
    OLDCODE */
    /* NEWCODE */
    // Keep HTML proxy directly under pointer at exact tile size across all devices
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;
    /* NEWCODE */
  }

  private hideDragProxy(): void {
    const proxy = this.getDragProxy();
    if (proxy) {
      proxy.style.display = "none";
    }
  }

  /* NEWCODE */
  private rackDragGhostImage: Phaser.GameObjects.Image | null = null;
  private activeMagneticJokerImage: Phaser.GameObjects.Image | null = null;
  private jokerTargetBorderGraphics: Phaser.GameObjects.Graphics | null = null;
  /* NEWCODE */
  // Graphics layer for drawing rack tile highlights in Canvas and WebGL modes
  private hintHighlightGraphics: Phaser.GameObjects.Graphics | null = null;
  /* NEWCODE */

  private showRackDragGhost(runtime: TileRuntime): void {
    if (!this.layout?.bottomTileLayout) return;
    this.hideRackDragGhost();
    const slot = this.slotFor(runtime);
    const texture = this.resolveTileTexture(runtime.vm);
    const width = Math.round(this.layout.bottomTileLayout.width);
    const height = Math.round(this.layout.bottomTileLayout.height);
    const ghost = this.add.image(Math.round(slot.x), Math.round(slot.y), texture.atlasKey, texture.frameKey);
    ghost.setDisplaySize(width, height);
    ghost.setOrigin(0.5);
    ghost.setAlpha(0.3); // Set opacity of original tile slot in rack to 30%
    ghost.setDepth(20);
    this.rackDragGhostImage = ghost;
  }

  private hideRackDragGhost(): void {
    if (this.rackDragGhostImage && this.rackDragGhostImage.active) {
      this.rackDragGhostImage.destroy();
    }
    this.rackDragGhostImage = null;
  }

  private updateJokerMagneticProximity(runtime: TileRuntime, x: number, y: number): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) {
      this.clearJokerMagneticProximity();
      return;
    }
    if (runtime.zone !== "rack") return;

    let nearestJoker: Phaser.GameObjects.Image | null = null;
    let minDistance = 40; // 40px proximity threshold

    const checkCandidate = (img: Phaser.GameObjects.Image) => {
      if (!img.active || !img.getData("joker-swap-enabled")) return;
      const asset = img.getData("exposure-asset") as string | undefined;
      if (!this.isMatchingJokerReplacement(runtime.vm, asset)) return;
      const bounds = img.getBounds();
      const dx = Math.max(bounds.x - x, 0, x - (bounds.x + bounds.width));
      const dy = Math.max(bounds.y - y, 0, y - (bounds.y + bounds.height));
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 40 && dist < minDistance) {
        minDistance = dist;
        nearestJoker = img;
      }
    };

    for (const img of this.calledBottomExposureTiles) checkCandidate(img);
    for (const seat of ["top", "left", "right"] as const) {
      for (const img of this.calledOpponentExposureTiles[seat]) checkCandidate(img);
    }

    if (nearestJoker !== this.activeMagneticJokerImage) {
      this.clearJokerMagneticProximity();
      if (nearestJoker) {
        this.activeMagneticJokerImage = nearestJoker;
        const baseScale = (nearestJoker as any).getData("base-scale") ?? (nearestJoker as any).scaleX;
        (nearestJoker as any).setData("base-scale", baseScale);
        (nearestJoker as any).setScale(baseScale * 0.92);

        if (!this.jokerTargetBorderGraphics) {
          this.jokerTargetBorderGraphics = this.add.graphics().setDepth(160);
        }
        this.jokerTargetBorderGraphics.clear();
        this.jokerTargetBorderGraphics.lineStyle(3, 0xffd700, 1);
        const bounds = (nearestJoker as any).getBounds();
        this.jokerTargetBorderGraphics.strokeRoundedRect(bounds.x - 4, bounds.y - 4, bounds.width + 8, bounds.height + 8, 4);
      }
    }
  }

  private clearJokerMagneticProximity(): void {
    if (this.activeMagneticJokerImage && this.activeMagneticJokerImage.active) {
      const baseScale = this.activeMagneticJokerImage.getData("base-scale");
      if (baseScale != null) {
        this.activeMagneticJokerImage.setScale(baseScale);
      }
    }
    this.activeMagneticJokerImage = null;
    if (this.jokerTargetBorderGraphics) {
      this.jokerTargetBorderGraphics.clear();
    }
  }

  private findMatchingExposedJokerForTile(tile: GameTileEntity): Phaser.GameObjects.Image | null {
    const checkCandidate = (img: Phaser.GameObjects.Image): boolean => {
      if (!img.active || !img.getData("joker-swap-enabled")) return false;
      const asset = img.getData("exposure-asset") as string | undefined;
      return this.isMatchingJokerReplacement(tile, asset);
    };

    for (const img of this.calledBottomExposureTiles) {
      if (checkCandidate(img)) return img;
    }
    for (const seat of ["top", "left", "right"] as const) {
      for (const img of this.calledOpponentExposureTiles[seat]) {
        if (checkCandidate(img)) return img;
      }
    }
    return null;
  }
  /* NEWCODE */

  private latestExposures: { bottom: any[], right: any[], top: any[], left: any[] } | null = null;
  private previousTotalExposures = 0;
  private initialExposuresLoaded = false;
  private latestDiscards: GameTileEntityGSDto[] | null = null;

  /* OLDCODE
  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    this.renderExposuresSet(exposures);
  }
  OLDCODE */
  /* NEWCODE */
  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    if (this.isOpponentJokerExchangeAnimating) {
      this.pendingPostJokerExposures = exposures;
      return;
    }
    this.renderExposuresSet(exposures);
  }
  /* NEWCODE */

  private renderExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[], suppressCallSound?: boolean }): void {

    /* OLDCODE
    const totalExposures = (exposures.bottom?.length || 0) + (exposures.right?.length || 0) + (exposures.top?.length || 0) + (exposures.left?.length || 0);
    if (this.initialExposuresLoaded && totalExposures > this.previousTotalExposures) {
      this.playSfx("call");
    }
    this.previousTotalExposures = totalExposures;
    this.initialExposuresLoaded = true;
    OLDCODE */
    /* NEWCODE */
    const countRealExposures = (melds?: any[]) => (melds ?? []).filter((meld) => !meld?.isWallGameReveal).length;
    const totalExposures = countRealExposures(exposures.bottom)
      + countRealExposures(exposures.right)
      + countRealExposures(exposures.top)
      + countRealExposures(exposures.left);
    if (
      this.initialExposuresLoaded
      && !exposures.suppressCallSound
      && totalExposures > this.previousTotalExposures
    ) {
      this.playSfx("call");
    }
    this.previousTotalExposures = totalExposures;
    this.initialExposuresLoaded = true;
    /* NEWCODE */
    if (!this.layout || Object.keys(this.allTiles).length === 0) return;

    // A successful reverse CALL removes the pending local meld from the
    // authoritative state. Once we have left NEED_EXPOSURE, discard any local
    // sprite that no longer belongs to a server exposure so the restored
    // discard can render exactly once from the WebSocket state.
    this.reconcileLocalExposureTiles(exposures.bottom);

    let discardAreaChanged = false;

    // console.log("[PhaserScene] handleExposuresSet processing...");
    /* OLDCODE
    let bottomMeldIndex = 0;
    for (const meld of exposures.bottom) {
      if (!meld) continue;

      const tilesToProcess: any[] = [];
      if (meld.tiles) {
        if (Array.isArray(meld.tiles)) {
          tilesToProcess.push(...meld.tiles);
        } else if (typeof meld.tiles === 'object') {
          tilesToProcess.push(...Object.values(meld.tiles));
        }
      }
      if (tilesToProcess.length === 0 && meld.tile) {
        tilesToProcess.push(meld.tile);
      }

      if (tilesToProcess.length === 0) continue;

      for (const tile of tilesToProcess) {
        if (!tile || tile.tile_id == null) continue;

        // A claimed tile can still be present in the local rack order while
        // the server state settles. Remove its discard visual first; otherwise
        // the early rack guard leaves a stale tile on the table.
        const discardPos = this.removeTileFromDiscardArea(tile.tile_id);
        if (discardPos) discardAreaChanged = true;

        // Prevent rendering tiles that are actually in our rack (compensates for backend sync lag/bugs where swapped jokers remain in exposures)
        if (this.rackOrder.includes(tile.tile_id)) continue;

        // console.log(`[PhaserScene] Processing exposure tile ${tile.tile_id}`);

        let runtime = this.tileMap.get(tile.tile_id);
        if (!runtime) {
          const fullTile = this.allTiles[tile.tile_id];
          if (!fullTile) {
            // console.log(`[PhaserScene] Missing fullTile for ${tile.tile_id}`);
            continue;
          }

          const tileSize = this.calledBottomExposureTileSize();
          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
            // console.log(`[PhaserScene] Missing texture for ${tile.tile_id}`, texture);
            if (texture && this.textures.exists(texture.atlasKey)) {
              // console.log(`[PhaserScene] Available frames in ${texture.atlasKey}:`, this.textures.get(texture.atlasKey).getFrameNames().join(", "));
            }
            continue;
          }

          // console.log(`[PhaserScene] Creating image for ${tile.tile_id} with depth 42`);
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);

          runtime = {
            vm: fullTile as any,
            image,
            zone: "exposure",
            selected: false,
            isDragging: false,
            slotIndex: -1,
          };
          this.tileMap.set(tile.tile_id, runtime);
          this.registerTileInput(runtime);
        } else {
          // console.log(`[PhaserScene] Reusing runtime for ${tile.tile_id}`);
          this.removeFromRackOrder(tile.tile_id);
          runtime.zone = "exposure";
          runtime.selected = false;
          runtime.isDragging = false;
          this.selectedIds.delete(tile.tile_id);
          runtime.image.clearTint().setDepth(42);
        }

        if (!this.calledBottomExposureTiles.includes(runtime.image)) {
          // console.log(`[PhaserScene] Adding ${tile.tile_id} to calledBottomExposureTiles`);
          this.calledBottomExposureTiles.push(runtime.image);
        }

        let meldAsset: string | undefined;
        for (const t of tilesToProcess) {
          if (t && t.tile_id != null && !this.isJoker(t.tile_id)) {
            meldAsset = this.gameService.assetBaseName(this.allTiles[t.tile_id]);
            break;
          }
        }

        const isCallMeld = meld.kind === GamePlayActionEnum.CALL
          || meld.kind === "CALL"
          || (meld.kind as any) === 15
          || (meld.kind as any) === "15"
          || (tilesToProcess.length < 3 && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3"));
        if (isCallMeld && tilesToProcess.length < 3 && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3")) {
          if (this.pendingCallTileId !== tile.tile_id) {
            this.pendingCallTileId = tile.tile_id;
            this.pendingCallHasExposedRackTile = false;
          }
          if (!this.exposureBuildAsset) {
            this.exposureBuildAsset = meldAsset || this.gameService.assetBaseName(this.allTiles[tile.tile_id]);
          }
          if (!this.activeExposureBuildTileIds.includes(tile.tile_id)) {
            this.activeExposureBuildTileIds.push(tile.tile_id);
          }
          if (!this.pendingCallHasExposedRackTile) {
            this.ensureExposureCloseButton(tile.tile_id);
            this.positionExposureCloseButton(tile.tile_id);
          }
        }

        // Remove shadow when tile moves to exposure (shadow only shown in rack)
        this.removeTileTextureFilter(runtime.image);
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        runtime.image.disableInteractive();

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        }
      }
      bottomMeldIndex++;
    }
    OLDCODE */
    /* NEWCODE */
    // Reconstruct calledBottomExposureTiles strictly in authoritative meld order
    const orderedBottomTiles: Phaser.GameObjects.Image[] = [];
    let bottomMeldIndex = 0;
    for (const meld of exposures.bottom) {
      if (!meld) continue;

      const tilesToProcess: any[] = [];
      if (meld.tiles) {
        if (Array.isArray(meld.tiles)) {
          tilesToProcess.push(...meld.tiles);
        } else if (typeof meld.tiles === 'object') {
          tilesToProcess.push(...Object.values(meld.tiles));
        }
      }
      if (tilesToProcess.length === 0 && meld.tile) {
        tilesToProcess.push(meld.tile);
      }

      if (tilesToProcess.length === 0) continue;

      let meldAsset: string | undefined;
      for (const t of tilesToProcess) {
        if (t && t.tile_id != null && !this.isJoker(t.tile_id)) {
          meldAsset = this.gameService.assetBaseName(this.allTiles[t.tile_id]);
          break;
        }
      }

      for (const tile of tilesToProcess) {
        if (!tile || tile.tile_id == null) continue;

        // A claimed tile can still be present in the local rack order while
        // the server state settles. Remove its discard visual first; otherwise
        // the early rack guard leaves a stale tile on the table.
        const discardPos = this.removeTileFromDiscardArea(tile.tile_id);
        if (discardPos) discardAreaChanged = true;

        // Prevent rendering tiles that are actually in our rack (compensates for backend sync lag/bugs where swapped jokers remain in exposures)
        if (this.rackOrder.includes(tile.tile_id)) continue;

        let runtime = this.tileMap.get(tile.tile_id);
        if (!runtime) {
          const fullTile = this.allTiles[tile.tile_id];
          if (!fullTile) {
            continue;
          }

          const tileSize = this.calledBottomExposureTileSize();
          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
            continue;
          }

          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);

          runtime = {
            vm: fullTile as any,
            image,
            zone: "exposure",
            selected: false,
            isDragging: false,
            slotIndex: -1,
          };
          this.tileMap.set(tile.tile_id, runtime);
          this.registerTileInput(runtime);
        } else {
          this.removeFromRackOrder(tile.tile_id);
          runtime.zone = "exposure";
          runtime.selected = false;
          runtime.isDragging = false;
          this.selectedIds.delete(tile.tile_id);
          runtime.image.clearTint().setDepth(42);
        }

        const isCallMeld = meld.kind === GamePlayActionEnum.CALL
          || meld.kind === "CALL"
          || (meld.kind as any) === 15
          || (meld.kind as any) === "15"
          || (tilesToProcess.length < 3 && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3"));
        if (isCallMeld && tilesToProcess.length < 3 && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3")) {
          if (this.pendingCallTileId !== tile.tile_id) {
            this.pendingCallTileId = tile.tile_id;
            this.pendingCallHasExposedRackTile = false;
          }
          if (!this.exposureBuildAsset) {
            this.exposureBuildAsset = meldAsset || this.gameService.assetBaseName(this.allTiles[tile.tile_id]);
          }
          if (!this.activeExposureBuildTileIds.includes(tile.tile_id)) {
            this.activeExposureBuildTileIds.push(tile.tile_id);
          }
          if (!this.pendingCallHasExposedRackTile) {
            this.ensureExposureCloseButton(tile.tile_id);
            this.positionExposureCloseButton(tile.tile_id);
          }
        }

        // Remove shadow when tile moves to exposure (shadow only shown in rack)
        this.removeTileTextureFilter(runtime.image);
        /* OLDCODE
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        OLDCODE */
        /* NEWCODE */
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        runtime.image.setData("tile-id", Number(tile.tile_id));
        /* NEWCODE */
        /* OLDCODE
        runtime.image.disableInteractive();

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        }
        OLDCODE */
        /* NEWCODE */
        runtime.image.disableInteractive();
        runtime.image.off("pointerup");

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        } else {
          runtime.image.setData("joker-swap-enabled", false);
          runtime.image.setData("joker-tile-id", undefined);
          runtime.image.setData("joker-seat", undefined);
        }
        /* NEWCODE */

        orderedBottomTiles.push(runtime.image);
      }
      bottomMeldIndex++;
    }

    // Preserve any active uncommitted call tiles in NEED_EXPOSURE
    for (const img of this.calledBottomExposureTiles) {
      if (img.active && !orderedBottomTiles.includes(img)) {
        const entry = [...this.tileMap.entries()].find(([, r]) => r.image === img);
        if (entry && this.activeExposureBuildTileIds.includes(entry[0])) {
          img.setData("meld-index", bottomMeldIndex);
          orderedBottomTiles.push(img);
        }
      }
    }

    /* NEWCODE */
    // Preserve revealed bottom hand tiles and ensure rack tiles stay hidden on Wall Game / Game Over
    if (this.isBottomHandRevealed) {
      const orderedBottomIds = new Set<number>();
      for (const img of orderedBottomTiles) {
        const id = Number(img?.getData?.("tile-id"));
        if (!isNaN(id)) orderedBottomIds.add(id);
      }
      for (const img of this.revealedBottomHandSprites) {
        const imgTileId = Number(img?.getData?.("tile-id"));
        if (img && img.active && !orderedBottomTiles.includes(img) && (isNaN(imgTileId) || !orderedBottomIds.has(imgTileId))) {
          if (!isNaN(imgTileId)) orderedBottomIds.add(imgTileId);
          orderedBottomTiles.push(img);
        }
      }
      for (const runtime of this.tileMap.values()) {
        if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
          runtime.image.setVisible(false);
        }
      }
    }
    /* NEWCODE */

    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);
    /* NEWCODE */
    // Keep bottom exposure tiles hidden if bottom seat won Mahjong
    if (this.isBottomWinnerHidden) {
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }
    /* NEWCODE */

    /* OLDCODE
        this.layoutCalledBottomExposureTiles();
        this.updateExposureCloseButtonsState();
    OLDCODE */
    /* NEWCODE */
    this.layoutCalledBottomExposureTiles();
    this.updateExposureCloseButtonsState();
    this.updateInstructionText();
    /* NEWCODE */

    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      const melds = exposures[seat];

      // Clean up old ones since they don't have interactions
      this.calledOpponentExposureTiles[seat].forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[seat] = [];

      /* NEWCODE */
      // Keep the winner's exposure tray clear across follow-up exposures:update events ("WINNER" label sits here)
      if (this.winnerSeatForExposureLabel === seat) {
        for (const meld of melds ?? []) {
          const meldTiles = Array.isArray(meld?.tiles)
            ? meld.tiles
            : meld?.tiles && typeof meld.tiles === "object"
              ? Object.values(meld.tiles)
              : meld?.tile
                ? [meld.tile]
                : [];
          for (const tile of meldTiles as any[]) {
            if (tile?.tile_id != null && this.removeTileFromDiscardArea(tile.tile_id)) {
              discardAreaChanged = true;
            }
          }
        }
        this.layoutCalledOpponentExposureTiles(seat);
        continue;
      }
      /* NEWCODE */

      /* OLDCODE
      for (const meld of melds) {
      OLDCODE */
      /* NEWCODE */
      let opponentMeldIndex = 0;
      for (const meld of melds) {
        /* NEWCODE */
        if (!meld) continue;
        const tilesToProcess: any[] = [];
        if (meld.tiles) {
          if (Array.isArray(meld.tiles)) tilesToProcess.push(...meld.tiles);
          else if (typeof meld.tiles === 'object') tilesToProcess.push(...Object.values(meld.tiles));
        }
        if (tilesToProcess.length === 0 && meld.tile) tilesToProcess.push(meld.tile);
        if (tilesToProcess.length === 0) continue;

        let meldAsset = "";
        const baseTile = tilesToProcess.find(t => t && t.tile_id != null && !this.isJoker(t.tile_id));
        if (baseTile && this.allTiles[baseTile.tile_id]) {
          meldAsset = this.gameService.assetBaseName(this.allTiles[baseTile.tile_id]);
        }

        for (const tile of tilesToProcess) {
          if (!tile || tile.tile_id == null) continue;

          // Always clear a matching discard before considering rack guards.
          // The visual discard registry is keyed by physical tile_id.
          const discardPos = this.removeTileFromDiscardArea(tile.tile_id);
          if (discardPos) discardAreaChanged = true;

          /* OLDCODE
          // Prevent rendering tiles that are actually in our rack
          if (this.rackOrder.includes(tile.tile_id)) continue;
          OLDCODE */
          /* NEWCODE */
          // Prevent rendering tiles that are confirmed in our authoritative rack hand
          const isTileInOurRack = this.rackTiles.some(t => t.tile_id === tile.tile_id);
          if (isTileInOurRack) continue;
          /* NEWCODE */

          const fullTile = this.allTiles[tile.tile_id];
          if (!fullTile) continue;

          // Use the specific opponent exposure tile width to pick the correct atlas
          const tileSize = this.calledOpponentExposureTileSize(seat);
          const tileWidth = Math.round(tileSize.width);
          let texture = this.gameService.resolve(fullTile as any, tileWidth);
          if (!texture) continue;

          // If the requested atlas or frame is not loaded yet (e.g. 2x atlas on slow connections), 
          // fallback to the 1x atlas which is guaranteed to be preloaded in BootScene.
          if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
            const fallbackTexture = this.gameService.resolve(fullTile as any, 10);
            if (fallbackTexture && this.textures.exists(fallbackTexture.atlasKey) && this.textures.get(fallbackTexture.atlasKey).has(fallbackTexture.frameKey)) {
              texture = fallbackTexture;
            } else {
              console.warn(`[PhaserScene] Skipping missing exposure texture: ${texture.atlasKey} - ${texture.frameKey}`);
              continue;
            }
          }

          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey);
          image.setDepth(15).disableInteractive();
          /* OLDCODE
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          OLDCODE */
          /* NEWCODE */
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          image.setData("tile-id", Number(tile.tile_id));

          if (this.recentExchangeNaturalTileIds.has(Number(tile.tile_id))) {
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }
          /* NEWCODE */

          if (!this.calledOpponentExposureTileIds.has(tile.tile_id)) {
            image.setData("is-new-exposure", true);
            if (discardPos) {
              image.setData("anim-start-pos", discardPos);
            }
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }

          if (this.isJoker(tile.tile_id)) {
            this.setupJokerInteraction(image, tile.tile_id, seat);
          }

          this.calledOpponentExposureTiles[seat].push(image);
        }
        /* NEWCODE */
        opponentMeldIndex++;
        /* NEWCODE */
      }
      /* NEWCODE */
      // Preserve revealed opponent hand tiles so exposures:update does not wipe them
      const extraRevealedIds = this.revealedOpponentTileIds[seat];
      if (extraRevealedIds.length > 0) {
        const renderedIds = new Set<number>();
        for (const existingImg of this.calledOpponentExposureTiles[seat]) {
          const existingId = Number(existingImg?.getData?.("tile-id"));
          if (!isNaN(existingId)) renderedIds.add(existingId);
        }

        const revealMeldIndex = this.calledOpponentExposureTiles[seat].length > 0
          ? (this.calledOpponentExposureTiles[seat][this.calledOpponentExposureTiles[seat].length - 1].getData("meld-index") ?? 0) + 1
          : 0;
        const tileSize = this.calledOpponentExposureTileSize(seat);

        for (const rawId of extraRevealedIds) {
          const numId = Number(rawId);
          if (isNaN(numId) || renderedIds.has(numId)) continue;
          renderedIds.add(numId);

          const fullTile = this.allTiles[numId];
          if (!fullTile) continue;

          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
            continue;
          }

          const img = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          img.setData("meld-index", revealMeldIndex);
          img.setData("tile-id", numId);
          if (seat === "top") img.setAngle(0);
          else if (seat === "left") img.setAngle(-90);
          else if (seat === "right") img.setAngle(90);
          img.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(img);
        }
      }
      /* NEWCODE */
      this.layoutCalledOpponentExposureTiles(seat);
    }
    /* NEWCODE: keep dead seats' exposure tiles visually disabled after exposure re-layout */
    this.applyDeadStateToAllExposures();

    /* NEWCODE */
    // Also re-position debug hands after exposure changes
    for (const seat of ["top", "left", "right"] as const) {
      this.layoutDebugOpponentHandTiles(seat);
    }
    /* NEWCODE */

    // Refresh the discard grid to clear any gap left by the claimed discard
    if (discardAreaChanged) {
      this.layoutDiscardTiles(true);
      this.layoutOpponentDiscardTiles();
    }
  }

  /* NEWCODE */
  // Handle debug opponent hands received from Angular
  private handleDebugOpponentHands(hands: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestDebugOpponentHands = hands;
    this.renderDebugOpponentHands(hands);
  }

  // Render debug rack hand tiles for top, left, and right seats
  /* OLDCODE
  private renderDebugOpponentHands(hands: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    if (!this.layout || Object.keys(this.allTiles).length === 0) return;
  OLDCODE */
  /* NEWCODE */
  private renderDebugOpponentHands(hands: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    if (!this.layout || Object.keys(this.allTiles).length === 0) return;

    // Suppress floating debug tiles once game is finished to avoid overlapping standard exposures
    if (this.tablePhase === GamePhaseEnum.FINISHED) {
      for (const seat of ["top", "left", "right"] as const) {
        this.debugOpponentHandTiles[seat].forEach((img) => img.destroy());
        this.debugOpponentHandTiles[seat] = [];
      }
      return;
    }
    /* NEWCODE */

    for (const seat of ["top", "left", "right"] as const) {
      const tileList = hands[seat] || [];

      // Clean up previous debug sprites for this seat
      this.debugOpponentHandTiles[seat].forEach((img) => img.destroy());
      this.debugOpponentHandTiles[seat] = [];

      /* OLDCODE
      // Calculate smaller tile size for debug hand display (70% of opponent exposure tile size)
      const baseSize = this.calledOpponentExposureTileSize(seat);
      const smallTileWidth = Math.round(baseSize.width * 0.70);
      const smallTileHeight = Math.round(baseSize.height * 0.70);
      OLDCODE */
      /* NEWCODE */
      // Calculate responsive full-fit tile size so debug hand tiles are never cut off
      const { width: smallTileWidth, height: smallTileHeight } =
        this.debugOpponentHandTileSize(seat, tileList.length);
      /* NEWCODE */

      for (const tile of tileList) {
        if (!tile || tile.tile_id == null) continue;
        const fullTile = this.allTiles[tile.tile_id] || tile;

        const texture = this.gameService.resolve(fullTile as any, smallTileWidth);
        if (!texture) continue;

        let frameKey = texture.frameKey;
        let atlasKey = texture.atlasKey;

        // Fallback to 1x atlas if 2x frame is not loaded
        if (!this.textures.exists(atlasKey) || !this.textures.get(atlasKey).has(frameKey)) {
          const fallback = this.gameService.resolve(fullTile as any, 10);
          if (fallback && this.textures.exists(fallback.atlasKey) && this.textures.get(fallback.atlasKey).has(fallback.frameKey)) {
            atlasKey = fallback.atlasKey;
            frameKey = fallback.frameKey;
          } else {
            continue;
          }
        }

        const image = this.add.image(-1000, -1000, atlasKey, frameKey);
        image.setDisplaySize(smallTileWidth, smallTileHeight);
        image.setDepth(30); // Display clearly above table background
        image.disableInteractive();

        this.debugOpponentHandTiles[seat].push(image);
      }

      // Position the debug tiles above the exposure area
      this.layoutDebugOpponentHandTiles(seat);
    }
  }

  /* OLDCODE
  // Layout debug hand tiles directly above the exposure area of each seat
  private layoutDebugOpponentHandTiles(seat: "top" | "left" | "right"): void {
    if (!this.layout) return;
    const tiles = this.debugOpponentHandTiles[seat];
    if (!tiles || tiles.length === 0) return;

    const baseSize = this.calledOpponentExposureTileSize(seat);
    const tileWidth = Math.round(baseSize.width * 0.70);
    const tileHeight = Math.round(baseSize.height * 0.70);
    const gap = Math.max(2, Math.round(tileWidth * 0.05));
    const step = tileWidth + gap;

    if (seat === "top") {
      // Top seat: Place in a row directly above the top exposure panel
      const exposure = this.layout.topExposure;
      const totalWidth = tiles.length * step - gap;
      const startX = exposure.x + exposure.width / 2 - totalWidth / 2 + tileWidth / 2;
      // Position just above the top exposure panel (towards innerTop)
      const posY = exposure.y + tileHeight / 2 + 4;

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(0);
        image.setPosition(Math.round(startX + index * step), Math.round(posY));
      });
    } else if (seat === "left") {
      // Left seat: Place vertically along the inner side of left exposure
      const exposure = this.layout.leftExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      // Positioned above left exposure area
      const posX = exposure.x + exposure.width - tileHeight / 2 - 4;

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(90);
        image.setPosition(Math.round(posX), Math.round(startY + index * step));
      });
    } else if (seat === "right") {
      // Right seat: Place vertically along the inner side of right exposure
      const exposure = this.layout.rightExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      // Positioned above right exposure area
      const posX = exposure.x + tileHeight / 2 + 4;

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(-90);
        image.setPosition(Math.round(posX), Math.round(startY + index * step));
      });
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  // Layout debug hand tiles in the space between the table border and exposure
  private layoutDebugOpponentHandTiles(seat: "top" | "left" | "right"): void {
    if (!this.layout) return;
    const tiles = this.debugOpponentHandTiles[seat];
    if (!tiles || tiles.length === 0) return;

    const baseSize = this.calledOpponentExposureTileSize(seat);
    const tileWidth = Math.round(baseSize.width * 0.70);
    const tileHeight = Math.round(baseSize.height * 0.70);
    const gap = Math.max(2, Math.round(tileWidth * 0.05));
    const step = tileWidth + gap;

    if (seat === "top") {
      // Top seat: Place in the space between the top table border and top exposure
      const exposure = this.layout.topExposure;
      const totalWidth = tiles.length * step - gap;
      const startX = exposure.x + exposure.width / 2 - totalWidth / 2 + tileWidth / 2;
      // Center vertically in the space between table top border and top exposure
      const posY = Math.round((this.layout.tableOuter.y + exposure.y) / 2);

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(0);
        image.setPosition(Math.round(startX + index * step), posY);
      });
    } else if (seat === "left") {
      // Left seat: Place in the space between the left table border and left exposure
      const exposure = this.layout.leftExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      // Center horizontally in the space between left table border and left exposure
      const posX = Math.round((this.layout.tableOuter.x + exposure.x) / 2);

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(-90);
        image.setPosition(posX, Math.round(startY + index * step));
      });
    } else if (seat === "right") {
      // Right seat: Place in the space between right exposure and right table border
      const exposure = this.layout.rightExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      // Center horizontally in the space between right exposure and right table border
      const rightBorderX = this.layout.tableOuter.x + this.layout.tableOuter.width;
      const posX = Math.round((exposure.x + exposure.width + rightBorderX) / 2);

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(90);
        image.setPosition(posX, Math.round(startY + index * step));
      });
    }
  }
  OLDCODE */
  /* NEWCODE */
  private debugOpponentHandTileSize(
    seat: "top" | "left" | "right",
    tileCount: number,
  ): { width: number; height: number; gap: number } {
    const baseSize = this.calledOpponentExposureTileSize(seat);
    const aspect = baseSize.width / Math.max(1, baseSize.height);
    const count = Math.max(1, tileCount);

    if (!this.layout) {
      const height = Math.round(baseSize.height * 0.70);
      const width = Math.round(height * aspect);
      return { width, height, gap: Math.max(1, Math.round(width * 0.05)) };
    }

    const outer = this.layout.tableOuter;
    const exposure =
      seat === "top"
        ? this.layout.topExposure
        : seat === "left"
          ? this.layout.leftExposure
          : this.layout.rightExposure;

    /* OLDCODE
    const availThickness =
      seat === "top"
        ? Math.max(14, exposure.y - outer.y - 4)
        : seat === "left"
          ? Math.max(14, exposure.x - outer.x - 4)
          : Math.max(14, outer.x + outer.width - (exposure.x + exposure.width) - 4);

    const availSpan =
      seat === "top"
        ? Math.max(40, exposure.width - 4)
        : Math.max(40, exposure.height - 4);

    const maxWidthFromSpan = (availSpan - Math.max(0, count - 1) * 2) / count;
    const maxHeightFromSpan = maxWidthFromSpan / Math.max(0.1, aspect);

    const height = Math.max(
      12,
      Math.floor(Math.min(baseSize.height * 0.75, availThickness, maxHeightFromSpan)),
    );
    OLDCODE */
    /* NEWCODE */
    const availSpan =
      seat === "top"
        ? Math.max(40, exposure.width - 4)
        : Math.max(40, exposure.height - 4);

    const maxWidthFromSpan = (availSpan - Math.max(0, count - 1) * 2) / count;
    const maxHeightFromSpan = maxWidthFromSpan / Math.max(0.1, aspect);

    // Keep tiles larger and readable; slight inward overlap onto exposure is allowed
    const height = Math.max(
      16,
      Math.floor(Math.min(baseSize.height * 0.85, maxHeightFromSpan)),
    );
    /* NEWCODE */
    const width = Math.max(9, Math.round(height * aspect));
    const gap = Math.max(1, Math.min(3, Math.round(width * 0.05)));

    return { width, height, gap };
  }

  // Layout debug hand tiles in the space between the table border and exposure
  private layoutDebugOpponentHandTiles(seat: "top" | "left" | "right"): void {
    if (!this.layout) return;
    const tiles = this.debugOpponentHandTiles[seat];
    if (!tiles || tiles.length === 0) return;

    const { width: tileWidth, height: tileHeight, gap } =
      this.debugOpponentHandTileSize(seat, tiles.length);
    const step = tileWidth + gap;
    const outer = this.layout.tableOuter;

    if (seat === "top") {
      const exposure = this.layout.topExposure;
      const totalWidth = tiles.length * step - gap;
      const startX = exposure.x + exposure.width / 2 - totalWidth / 2 + tileWidth / 2;
      /* OLDCODE
      const posY = Math.round(
        Phaser.Math.Clamp(
          (outer.y + exposure.y) / 2,
          outer.y + tileHeight / 2 + 2,
          Math.max(outer.y + tileHeight / 2 + 2, exposure.y - tileHeight / 2 - 2),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      /* OLDCODE
      const posY = Math.round(
        Math.max(
          outer.y + tileHeight / 2 + 4,
          (outer.y + exposure.y) / 2 + Math.round(tileHeight * 0.12),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      const posY = Math.round(outer.y + tileHeight / 2);
      /* NEWCODE */
      /* NEWCODE */

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(0);
        image.setPosition(Math.round(startX + index * step), posY);
      });
    } else if (seat === "left") {
      const exposure = this.layout.leftExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      /* OLDCODE
      const posX = Math.round(
        Phaser.Math.Clamp(
          (outer.x + exposure.x) / 2,
          outer.x + tileHeight / 2 + 2,
          Math.max(outer.x + tileHeight / 2 + 2, exposure.x - tileHeight / 2 - 2),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      /* OLDCODE
      const posX = Math.round(
        Math.max(
          outer.x + tileHeight / 2 + 4,
          (outer.x + exposure.x) / 2 + Math.round(tileHeight * 0.12),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      const posX = Math.round(outer.x + tileHeight / 2);
      /* NEWCODE */
      /* NEWCODE */

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(-90);
        image.setPosition(posX, Math.round(startY + index * step));
      });
    } else if (seat === "right") {
      const exposure = this.layout.rightExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;
      const rightBorderX = outer.x + outer.width;
      /* OLDCODE
      const posX = Math.round(
        Phaser.Math.Clamp(
          (exposure.x + exposure.width + rightBorderX) / 2,
          exposure.x + exposure.width + tileHeight / 2 + 2,
          Math.max(
            exposure.x + exposure.width + tileHeight / 2 + 2,
            rightBorderX - tileHeight / 2 - 2,
          ),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      /* OLDCODE
      const posX = Math.round(
        Math.min(
          rightBorderX - tileHeight / 2 - 4,
          (exposure.x + exposure.width + rightBorderX) / 2 - Math.round(tileHeight * 0.12),
        ),
      );
      OLDCODE */
      /* NEWCODE */
      const posX = Math.round(rightBorderX - tileHeight / 2);
      /* NEWCODE */
      /* NEWCODE */

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(90);
        image.setPosition(posX, Math.round(startY + index * step));
      });
    }
  }
  /* NEWCODE */
  /* NEWCODE */
  /* NEWCODE */

  private reconcileLocalExposureTiles(melds: any[]): void {
    if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) return;

    const authoritativeTileIds = new Set<number>();
    for (const meld of melds ?? []) {
      const tiles = meld?.tiles
        ? (Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles))
        : (meld?.tile ? [meld.tile] : []);
      for (const tile of tiles as any[]) {
        if (tile?.tile_id != null) authoritativeTileIds.add(Number(tile.tile_id));
      }
    }

    for (const image of [...this.calledBottomExposureTiles]) {
      const entry = [...this.tileMap.entries()].find(([, runtime]) => runtime.image === image);
      if (!entry || authoritativeTileIds.has(entry[0])) continue;

      const [tileId, runtime] = entry;
      // OLDCODE
      /*
      image.destroy();
      this.tileMap.delete(tileId);
      this.calledBottomExposureTiles.splice(this.calledBottomExposureTiles.indexOf(image), 1);
      this.exposureCloseButtons.get(tileId)?.destroy(true);
      this.exposureCloseButtons.delete(tileId);
      this.activeExposureBuildTileIds = this.activeExposureBuildTileIds.filter((id) => id !== tileId);
      */
      // NEWCODE
      if (runtime.zone === "rack" || this.rackOrder.includes(tileId) || this.rackTiles.some((t) => t.tile_id === tileId)) {
        this.calledBottomExposureTiles.splice(this.calledBottomExposureTiles.indexOf(image), 1);
        this.exposureCloseButtons.get(tileId)?.destroy(true);
        this.exposureCloseButtons.delete(tileId);
        this.activeExposureBuildTileIds = this.activeExposureBuildTileIds.filter((id) => id !== tileId);
        continue;
      }

      image.destroy();
      this.tileMap.delete(tileId);
      this.calledBottomExposureTiles.splice(this.calledBottomExposureTiles.indexOf(image), 1);
      this.exposureCloseButtons.get(tileId)?.destroy(true);
      this.exposureCloseButtons.delete(tileId);
      this.activeExposureBuildTileIds = this.activeExposureBuildTileIds.filter((id) => id !== tileId);
    }
  }
  /** Receives an opponent discard from the future API/WebSocket. */
  private setTileCallOffer(offer: TileCallOffer | null): void {
    // A discard test is still allowed to open the CALL UI. Passing is the
    // only phase where a player must not call a discarded tile.
    this.closeJokerSwapWindow();
    const canCall = offer && this.tablePhase !== GamePhaseEnum.PASSING && !this.isJoker(offer.discard.tile_id!);
    this.pendingTileCallOffer = canCall ? offer : undefined;
    this.renderTileCallWindow();
  }

  /** Closes a pending call when its legal calling time has ended. */
  /**
   * Tells Angular how much of the native overlay layer to stand down.
   *
   * Phaser popups live on the canvas, which the browser paints below every
   * HTML overlay. Whenever one opens or closes, the native layer is told to
   * yield so the popup is the topmost thing on screen.
   */
  private syncTableOverlayBlockLevel(): void {
    // The Dead Hand seat picker is native and draws its own dimmer above the
    // whole overlay layer, so only the remaining Phaser popups appear here.
    const level: TableOverlayBlockLevel =
      this.mahjongWinOverlay
        ? "screen"
        : this.tileCallWindow || this.jokerSwapWindow
          ? "center"
          : "none";

    if (level === this.tableOverlayBlockLevel) return;

    this.tableOverlayBlockLevel = level;
    this.callbacks.onTableOverlayBlocked(level);
  }

  private expireTileCallWindow(): void {
    if (this.pendingTileCallImage) {
      this.tweens.killTweensOf(this.pendingTileCallImage);
      this.pendingTileCallImage = undefined;
    }
    this.pendingTileCallOffer = undefined;
    this.closeTileCallWindow();
  }

  /** Finds the two rack tiles needed to show a valid minimum Pung call. */
  private callTileIds(offer: TileCallOffer): readonly number[] | undefined {
    // Only tiles still physically in the Bottom rack can be used for a new
    // call. `rackTiles` also retains tiles already moved into an exposure.
    const rackTiles = this.rackTiles.filter((tile) => this.rackOrder.includes(tile.tile_id!));
    const matching = rackTiles.filter(
      (tile) => !this.isJoker(tile.tile_id!) && this.gameService.assetBaseName(this.allTiles[tile.tile_id!]) === this.gameService.assetBaseName(this.allTiles[offer.discard.tile_id!]),
    );
    const jokers = rackTiles.filter((tile) => this.isJoker(tile.tile_id!));
    // A call must be able to form at least a pung: the discard plus two rack
    // tiles, where a joker may replace a matching rack tile.
    const selected = [...matching.slice(0, 2), ...jokers.slice(0, Math.max(0, 2 - matching.length))];
    return selected.length === 2 ? selected.map((tile) => tile.tile_id!) : undefined;
  }

  /** Builds the small CALL / SKIP popup in the centre discard area. */
  private renderTileCallWindow(): void {
    this.closeTileCallWindow();

    const offer = this.pendingTileCallOffer;
    if (!offer || !this.layout) return;

    const tileIds = this.callTileIds(offer);
    if (!tileIds) return;

    const width = Math.round(Phaser.Math.Clamp(this.layout.canvas.width * 0.38, 210, 330));
    const rowHeight = Math.round(Phaser.Math.Clamp(this.layout.canvas.height * 0.052, 34, 44));
    const gap = 8;
    const height = 58 + 2 * (rowHeight + gap) + 12;
    const center = this.layout.discardArea;
    const x = Math.round(center.x + center.width / 2);
    const y = Math.round(center.y + center.height / 2);

    const background = this.add.graphics();
    background.fillStyle(0x07142f, 0.96);
    background.lineStyle(2, 0xf0eb78, 0.95);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);

    const title = this.add
      .text(0, -height / 2 + 28, `CALL ${this.gameService.assetBaseName(this.allTiles[offer.discard.tile_id!]).replace("_", " ").toUpperCase()}?`, {
        fontFamily: FONT_FAMILY,
        fontSize: `${Math.round(Phaser.Math.Clamp(rowHeight * 0.48, 16, 21))}px`,
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    const children: Phaser.GameObjects.GameObject[] = [background, title];
    const addButton = (
      index: number,
      label: string,
      color: number,
      onClick: () => void,
    ): void => {
      const buttonY = -height / 2 + 58 + index * (rowHeight + gap) + rowHeight / 2;
      const [button, buttonText] = this.createPopupActionButton(
        0, buttonY, this.popupActionButtonWidth(label, rowHeight, width - 28), rowHeight, label, color, true, onClick,
      );
      children.push(button, buttonText);
    };

    /* OLDCODE
        addButton(0, "CALL", COLOR_FUSHIA_NUM, () => {
          // Confirm that the discarded tile has been called before it animates
          // into the local exposure.
          this.playHaptic("tile-discard");
          this.playSfx("call");
          this.animateCalledDiscardToBottomExposure();
          this.callbacks.onTileCallDecision({
            discardId: offer.discard.tile_id!,
            discardedBy: offer.discardedBy,
            action: "call",
            tileIds,
          });
          this.turnStage = GameTurnStageEnum.NEED_EXPOSURE;
          this.pendingTileCallOffer = undefined;
          this.closeTileCallWindow();
          this.updateInstructionText();
        });
    OLDCODE */
    /* NEWCODE */
    addButton(0, "CALL", COLOR_FUSHIA_NUM, () => {
      // Clear active hint highlights on Call
      this.clearHintHighlights();
      // Confirm that the discarded tile has been called before it animates
      // into the local exposure.
      this.playHaptic("tile-discard");
      this.playSfx("call");
      const tileId = offer.discard.tile_id!;
      this.pendingCallTileId = tileId;
      this.pendingCallHasExposedRackTile = false;
      this.turnStage = GameTurnStageEnum.NEED_EXPOSURE;
      this.activeSeat = "bottom";
      this.stateManager.isPersonalTurn = true;
      this.animateCalledDiscardToBottomExposure();
      this.callbacks.onTileCallDecision({
        discardId: tileId,
        discardedBy: offer.discardedBy,
        action: "call",
        tileIds,
      });
      this.pendingTileCallOffer = undefined;
      this.closeTileCallWindow();
      this.updateInstructionText();
    });
    /* NEWCODE */
    /* NEWCODE */

    /* OLDCODE
    addButton(1, "SKIP", 0x475569, () => {
      this.callbacks.onTileCallDecision({
        discardId: offer.discard.tile_id!,
        discardedBy: offer.discardedBy,
        action: "skip",
      });
      this.pendingTileCallOffer = undefined;
      this.closeTileCallWindow();
    });
    OLDCODE */
    /* NEWCODE */
    addButton(1, "SKIP", 0x475569, () => {
      // Clear active hint highlights on Skip
      this.clearHintHighlights();
      this.playSfx("skip");
      this.callbacks.onTileCallDecision({
        discardId: offer.discard.tile_id!,
        discardedBy: offer.discardedBy,
        action: "skip",
      });
      this.pendingTileCallOffer = undefined;
      this.closeTileCallWindow();
      this.updateInstructionText();
    });
    /* NEWCODE */

    // OLDCODE
    //     this.tileCallWindow = this.add.container(x, y, children).setDepth(500);
    //     this.syncTableOverlayBlockLevel();
    //   }
    //   private closeTileCallWindow(): void {
    //     this.tileCallWindow?.destroy(true);
    //     this.tileCallWindow = undefined;
    //     this.syncTableOverlayBlockLevel();
    //   }
    // OLDCODE
    /* NEWCODE */
    this.tileCallWindow = this.add.container(x, y, children).setDepth(500);
    this.syncTableOverlayBlockLevel();
    this.uiLayoutManager.setManualCallOfferVisible(true);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }

  /** Removes the call popup and its buttons from the scene. */
  private closeTileCallWindow(): void {
    this.tileCallWindow?.destroy(true);
    this.tileCallWindow = undefined;
    this.syncTableOverlayBlockLevel();
    this.uiLayoutManager.setManualCallOfferVisible(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */

  /**
   * Creates a popup button with the same rounded shape, shadow and highlight
   * as the main PASS button. Popups use this helper so all actions look alike.
   */
  private createPopupActionButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    color: number,
    enabled: boolean,
    onClick: () => void,
  ): readonly [Phaser.GameObjects.Graphics, Phaser.GameObjects.Text] {
    const radius = Math.round(Phaser.Math.Clamp(height * 0.22, 8, 14));
    const button = this.add.graphics();
    button.fillStyle(0x000000, enabled ? 0.22 : 0.14);
    button.fillRoundedRect(x - width / 2 + 3, y - height / 2 + 4, width, height, radius);
    button.fillStyle(enabled ? color : 0x777777, 1);
    button.fillRoundedRect(x - width / 2, y - height / 2, width, height, radius);
    button.fillStyle(0xffffff, 0.08);
    button.fillRoundedRect(x - width / 2 + 2, y - height / 2 + 2, width - 4, Math.max(2, height * 0.22), Math.max(5, radius - 2));
    button.lineStyle(1, 0xffffff, enabled ? 0.35 : 0.2);
    button.strokeRoundedRect(x - width / 2, y - height / 2, width, height, radius);
    if (enabled) {
      button.setInteractive(new Phaser.Geom.Rectangle(x - width / 2, y - height / 2, width, height), Phaser.Geom.Rectangle.Contains);
      button.on("pointerup", onClick);
    }
    const text = this.add.text(x, y, label, {
      fontFamily: FONT_FAMILY,
      fontSize: `${Math.round(Phaser.Math.Clamp(height * 0.43, 14, 18))}px`,
      fontStyle: "700",
      color: "#ffffff",
    }).setOrigin(0.5).setAlpha(enabled ? 1 : 0.68);
    return [button, text];
  }

  /** Gives popup buttons comfortable padding while keeping long labels inside the popup. */
  private popupActionButtonWidth(label: string, height: number, maxWidth: number): number {
    const fontSize = Phaser.Math.Clamp(height * 0.43, 14, 18);
    const textWidth = label.length * fontSize * 0.64;
    return Math.round(Phaser.Math.Clamp(textWidth + height * 1.7, 112, maxWidth));
  }

  /** Moves the called discard from the table into the local player's exposure. */
  // OLDCODE   private animateCalledDiscardToBottomExposure(): void {
  // OLDCODE     // console.log(`[DEBUG EXPOSURE] animateCalledDiscardToBottomExposure START. pendingTileCallImage:`, !!this.pendingTileCallImage, `pendingTileCallOffer:`, !!this.pendingTileCallOffer);
  // OLDCODE 
  // OLDCODE     // 1. ALWAYS update the logical state even if the visual image doesn't exist
  // OLDCODE     if (this.pendingTileCallOffer) {
  // OLDCODE       const tileId = this.pendingTileCallOffer.discard.tile_id!;
  // OLDCODE       this.removeDiscardSlot(tileId);
  // OLDCODE       this.activeExposureBuildTileIds.push(tileId);
  // OLDCODE       // console.log(`[DEBUG EXPOSURE] Pushed discard tile to activeExposureBuildTileIds:`, tileId);
  // OLDCODE 
  // OLDCODE       if (this.pendingTileCallImage) {
  // OLDCODE         this.tileMap.set(tileId, {
  // OLDCODE           vm: this.pendingTileCallOffer.discard,
  // OLDCODE           image: this.pendingTileCallImage,
  // OLDCODE           zone: "exposure",
  // OLDCODE           selected: false,
  // OLDCODE           isDragging: false,
  // OLDCODE           slotIndex: -1,
  // OLDCODE         });
  // OLDCODE       }
  // OLDCODE     }
  // OLDCODE 
  // OLDCODE     // 2. Animate the visual image if it exists
  // OLDCODE     const image = this.pendingTileCallImage;
  // OLDCODE     if (!image || !this.layout) {
  // OLDCODE       // console.log(`[DEBUG EXPOSURE] Exited early from visuals! image:`, !!image, `layout:`, !!this.layout);
  // OLDCODE       return;
  // OLDCODE     }
  // OLDCODE 
  // OLDCODE     this.tweens.killTweensOf(image);
  // OLDCODE     const discardIndex = this.opponentDiscardTiles.indexOf(image);
  // OLDCODE     if (discardIndex >= 0) {
  // OLDCODE       this.opponentDiscardTiles.splice(discardIndex, 1);
  // OLDCODE       this.layoutOpponentDiscardTiles();
  // OLDCODE     }
  // OLDCODE     this.sanitizeBottomExposureTiles();
  // OLDCODE     this.calledBottomExposureTiles.push(image);
  // OLDCODE     this.removeTileTextureFilter(image);
  // OLDCODE     this.pendingTileCallImage = undefined;
  // OLDCODE     this.exposureBuildAsset = this.pendingTileCallOffer ? this.gameService.assetBaseName(this.allTiles[this.pendingTileCallOffer.discard.tile_id!]) : undefined;
  // OLDCODE     image.setData("exposure-asset", this.exposureBuildAsset);
  // OLDCODE     const target = this.calledBottomExposureTilePosition(
  // OLDCODE       this.calledBottomExposureTiles.length - 1,
  // OLDCODE     );
  // OLDCODE     const tileSize = this.calledBottomExposureTileSize();
  // OLDCODE     image.setDisplaySize(tileSize.width, tileSize.height);
  // OLDCODE     this.tweens.add({
  // OLDCODE       targets: image,
  // OLDCODE       x: target.x,
  // OLDCODE       y: target.y,
  // OLDCODE       duration: ANIMATION_SPEED,
  // OLDCODE       ease: "Cubic.Out",
  // OLDCODE       onComplete: () => {
  // OLDCODE         image.setDepth(42);
  // OLDCODE       },
  // OLDCODE     });
  // OLDCODE     this.updateInstructionText();
  // OLDCODE   }
  /* NEWCODE */
  private animateCalledDiscardToBottomExposure(): void {
    // Clear active hint highlights when calling a discard into exposure
    this.clearHintHighlights();
    let callTileId: number | undefined;

    // 1. ALWAYS update the logical state even if the visual image doesn't exist
    if (this.pendingTileCallOffer) {
      const tileId = this.pendingTileCallOffer.discard.tile_id!;
      callTileId = tileId;
      this.removeDiscardSlot(tileId);
      this.activeExposureBuildTileIds.push(tileId);
      this.pendingCallTileId = tileId;
      this.pendingCallHasExposedRackTile = false;

      if (this.pendingTileCallImage) {
        this.tileMap.set(tileId, {
          vm: this.pendingTileCallOffer.discard,
          image: this.pendingTileCallImage,
          zone: "exposure",
          selected: false,
          isDragging: false,
          slotIndex: -1,
        });
      }

      this.ensureExposureCloseButton(tileId);
      this.updateExposureCloseButtonsState();
      this.positionExposureCloseButton(tileId);
    }

    // 2. Animate the visual image if it exists
    const image = this.pendingTileCallImage;
    if (!image || !this.layout) {
      if (callTileId !== undefined) {
        this.ensureExposureCloseButton(callTileId);
        this.updateExposureCloseButtonsState();
        this.positionExposureCloseButton(callTileId);
      }
      return;
    }

    this.tweens.killTweensOf(image);
    const discardIndex = this.opponentDiscardTiles.indexOf(image);
    if (discardIndex >= 0) {
      this.opponentDiscardTiles.splice(discardIndex, 1);
      this.layoutOpponentDiscardTiles();
    }
    this.sanitizeBottomExposureTiles();
    /* OLDCODE
    this.calledBottomExposureTiles.push(image);
    this.removeTileTextureFilter(image);
    OLDCODE */
    /* OLDCODE
    this.calledBottomExposureTiles.push(image);
    // Keep shadow on exposure tiles
    this.applyTileTextureFilter(image, true);
    OLDCODE */
    /* OLDCODE
    this.calledBottomExposureTiles.push(image);
    // Remove shadow when tile moves to exposure (shadow only shown in rack)
    this.removeTileTextureFilter(image);
    OLDCODE */
    /* NEWCODE */
    const nextCallMeldIdx = this.calledBottomExposureTiles.reduce(
      (max, img) => Math.max(max, (img.getData("meld-index") ?? 0) + 1),
      0
    );
    image.setData("meld-index", nextCallMeldIdx);
    this.calledBottomExposureTiles.push(image);
    // Remove shadow when tile moves to exposure (shadow only shown in rack)
    this.removeTileTextureFilter(image);
    /* NEWCODE */
    this.pendingTileCallImage = undefined;
    this.exposureBuildAsset = this.pendingTileCallOffer ? this.gameService.assetBaseName(this.allTiles[this.pendingTileCallOffer.discard.tile_id!]) : undefined;
    image.setData("exposure-asset", this.exposureBuildAsset);
    const target = this.calledBottomExposureTilePosition(
      this.calledBottomExposureTiles.length - 1,
    );
    const tileSize = this.calledBottomExposureTileSize();
    image.setDisplaySize(tileSize.width, tileSize.height);

    if (callTileId !== undefined) {
      this.ensureExposureCloseButton(callTileId);
      this.updateExposureCloseButtonsState();
      this.positionExposureCloseButton(callTileId);
    }

    this.tweens.add({
      targets: image,
      x: target.x,
      y: target.y,
      duration: ANIMATION_SPEED,
      ease: "Cubic.Out",
      onUpdate: () => {
        if (callTileId !== undefined) {
          this.positionExposureCloseButton(callTileId);
        }
      },
      onComplete: () => {
        image.setDepth(42);
        if (callTileId !== undefined) {
          this.positionExposureCloseButton(callTileId);
          this.updateExposureCloseButtonsState();
        }
      },
    });
    this.updateInstructionText();
  }
  /* NEWCODE */

  /** Calculates a tile size that fits inside the usable exposure tray area. */
  private calledBottomExposureTileSize(): { readonly width: number; readonly height: number } {
    const exposure = this.layout.bottomExposure;
    const mode = this.exposurePanelMode();
    const contentHeight = exposure.height * (
      1 - this.gameLayout.bottomExposureLipRatio(mode) - this.gameLayout.exposureNameStripRatio(mode)
    );
    const rackTile = this.layout.bottomTileLayout;
    const height = Math.min(
      rackTile.height,
      Math.max(16, Math.round(contentHeight - 4)),
    );
    const aspect = rackTile.height / Math.max(1, rackTile.width);

    return {
      width: Math.round(height / aspect),
      height,
    };
  }

  /* OLDCODE
  private maxLeftExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["left"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("left");
    const gap = Math.max(2, Math.round(tile.width * 0.05));
    const contentHeight = tiles.length * (tile.width + gap);
    return Math.max(0, contentHeight - this.layout.leftExposure.height);
  }

  private maxRightExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["right"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("right");
    const gap = Math.max(2, Math.round(tile.width * 0.05));
    const contentHeight = tiles.length * (tile.width + gap);
    return Math.max(0, contentHeight - this.layout.rightExposure.height);
  }

  private maxTopExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["top"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("top");
    const gap = Math.max(2, Math.round(tile.width * 0.05));
    const contentWidth = tiles.length * (tile.width + gap);
    return Math.max(0, contentWidth - this.layout.topExposure.width);
  }
  OLDCODE */
  /* NEWCODE */
  private maxLeftExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["left"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("left");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;
    /* OLDCODE
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap;
    OLDCODE */
    /* NEWCODE */
    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2;
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap + edgePadding;
    /* NEWCODE */
    return Math.max(0, contentHeight - this.layout.leftExposure.height);
  }

  private maxRightExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["right"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("right");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;
    /* OLDCODE
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap;
    OLDCODE */
    /* NEWCODE */
    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2;
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap + edgePadding;
    /* NEWCODE */
    return Math.max(0, contentHeight - this.layout.rightExposure.height);
  }

  private maxTopExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["top"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("top");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;
    /* OLDCODE
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap;
    OLDCODE */
    /* NEWCODE */
    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2;
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap + edgePadding;
    /* NEWCODE */
    return Math.max(0, contentWidth - this.layout.topExposure.width);
  }
  /* NEWCODE */

  /* OLDCODE
    // NEWCODE
    private maxBottomExposureScroll(): number {
      const tiles = this.calledBottomExposureTiles;
      if (!tiles || tiles.length === 0) return 0;
      const tile = this.calledBottomExposureTileSize();
      const gap = Math.max(2, Math.round(tile.width * 0.05));
      const contentWidth = tiles.length * (tile.width + gap);
      return Math.max(0, contentWidth - this.layout.bottomExposure.width);
    }
  OLDCODE */
  /* OLDCODE
  private maxBottomExposureScroll(): number {
    this.sanitizeBottomExposureTiles();
    const tiles = this.calledBottomExposureTiles;
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledBottomExposureTileSize();
    const gap = Math.max(2, Math.round(tile.width * 0.05));
    const contentWidth = tiles.length * (tile.width + gap);
    return Math.max(0, contentWidth - this.layout.bottomExposure.width);
  }
  OLDCODE */
  /* NEWCODE */
  private maxBottomExposureScroll(): number {
    this.sanitizeBottomExposureTiles();
    const tiles = this.calledBottomExposureTiles;
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledBottomExposureTileSize();
    const groupGap = Math.max(8, Math.round(tile.width * 0.22));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;
    /* OLDCODE
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap;
    OLDCODE */
    /* NEWCODE */
    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2;
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap + edgePadding;
    /* NEWCODE */
    return Math.max(0, contentWidth - this.layout.bottomExposure.width);
  }
  /* NEWCODE */

  /* OLDCODE
  private calledBottomExposureTilePosition(index: number): Point {
    const exposure = this.layout.bottomExposure;
    const tile = this.calledBottomExposureTileSize();
    const mode = this.exposurePanelMode();
    const topLipHeight = exposure.height * this.gameLayout.bottomExposureLipRatio(mode);
    const nameStripHeight = exposure.height * this.gameLayout.exposureNameStripRatio(mode);
    const contentHeight = exposure.height * (
      1 - this.gameLayout.bottomExposureLipRatio(mode) - this.gameLayout.exposureNameStripRatio(mode)
    );
    const gap = Math.max(2, Math.round(tile.width * 0.05));

    // NEWCODE
    const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.bottomExposureScrollX;
    // OLDCODE
    // const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2;

    return {
      x: startX + index * (tile.width + gap),
      y: exposure.y + nameStripHeight + 1 + contentHeight / 2,
    };
  }
  OLDCODE */
  /* NEWCODE */
  private calledBottomExposureTilePosition(index: number): Point {
    const exposure = this.layout.bottomExposure;
    const tile = this.calledBottomExposureTileSize();
    const mode = this.exposurePanelMode();
    const nameStripHeight = exposure.height * this.gameLayout.exposureNameStripRatio(mode);
    const contentHeight = exposure.height * (
      1 - this.gameLayout.bottomExposureLipRatio(mode) - this.gameLayout.exposureNameStripRatio(mode)
    );

    // Group gap between separate melds (e.g. between Sextet and Kong)
    const groupGap = Math.max(8, Math.round(tile.width * 0.22));
    const targetImage = this.calledBottomExposureTiles[index];
    const meldIndex = targetImage?.getData?.("meld-index") ?? 0;

    const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.bottomExposureScrollX;

    return {
      // 0 gap within the same meld, plus groupGap between separate melds
      x: Math.round(startX + index * tile.width + meldIndex * groupGap),
      y: Math.round(exposure.y + nameStripHeight + 1 + contentHeight / 2),
    };
  }
  /* NEWCODE */

  // NEWCODE
  /** Removes destroyed or inactive tile images from the bottom exposure list. */
  private sanitizeBottomExposureTiles(): void {
    for (let i = this.calledBottomExposureTiles.length - 1; i >= 0; i--) {
      const img = this.calledBottomExposureTiles[i];
      if (!img || !img.active || !img.scene) {
        this.calledBottomExposureTiles.splice(i, 1);
      }
    }
  }
  // NEWCODE

  /* OLDCODE
    // Repositions all local exposure tiles after a resize or orientation change.
    private layoutCalledBottomExposureTiles(): void {
      let activeIndex = 0;
      this.calledBottomExposureTiles.forEach((image) => {
        if (!image.active) return;
  
        const tile = this.calledBottomExposureTileSize();
        const target = this.calledBottomExposureTilePosition(activeIndex++);
        image.setDisplaySize(tile.width, tile.height).setPosition(target.x, target.y);
        // NEWCODE
        image.setVisible(target.x >= this.layout.bottomExposure.x && target.x <= this.layout.bottomExposure.x + this.layout.bottomExposure.width);
      });
      for (const tileId of this.exposureCloseButtons.keys()) {
        this.positionExposureCloseButton(tileId);
      }
    }
  OLDCODE */
  /* NEWCODE */
  /** Repositions all local exposure tiles after a resize or orientation change. */
  /* OLDCODE
  private layoutCalledBottomExposureTiles(): void {
    this.sanitizeBottomExposureTiles();
    let activeIndex = 0;
    this.calledBottomExposureTiles.forEach((image) => {
      if (!image.active) return;

      const tile = this.calledBottomExposureTileSize();
      const target = this.calledBottomExposureTilePosition(activeIndex++);
      image.setDisplaySize(tile.width, tile.height).setPosition(target.x, target.y);
      this.removeTileTextureFilter(image);
      image.setVisible(target.x >= this.layout.bottomExposure.x && target.x <= this.layout.bottomExposure.x + this.layout.bottomExposure.width);
    });
    for (const tileId of this.exposureCloseButtons.keys()) {
      this.positionExposureCloseButton(tileId);
    }
  }
  OLDCODE */
  /* NEWCODE */
  private layoutCalledBottomExposureTiles(): void {
    this.sanitizeBottomExposureTiles();
    const activeTiles = this.calledBottomExposureTiles.filter((image) => image.active);
    if (activeTiles.length === 0) return;

    const baseTile = this.calledBottomExposureTileSize();
    const baseGap = Math.max(2, Math.round(baseTile.width * 0.05));
    const availWidth = Math.max(40, this.layout.bottomExposure.width - 8);
    const maxTileWidth = Math.floor(
      (availWidth - Math.max(0, activeTiles.length - 1) * baseGap) / activeTiles.length,
    );
    const scale = maxTileWidth < baseTile.width ? maxTileWidth / Math.max(1, baseTile.width) : 1;
    const fittedWidth = Math.max(12, Math.floor(baseTile.width * scale));
    const fittedHeight = Math.max(16, Math.floor(baseTile.height * scale));
    const step = fittedWidth + Math.max(1, Math.round(baseGap * scale));
    const startX = this.layout.bottomExposure.x + 4 + fittedWidth / 2;
    const targetY = this.calledBottomExposureTilePosition(0).y;

    activeTiles.forEach((image, activeIndex) => {
      const targetX = scale < 1
        ? Math.round(startX + activeIndex * step)
        : this.calledBottomExposureTilePosition(activeIndex).x;
      image.setDisplaySize(fittedWidth, fittedHeight).setPosition(targetX, targetY);
      // Ensure exposure tiles do not retain shadow
      this.removeTileTextureFilter(image);
      /* OLDCODE
      image.setVisible(
        targetX >= this.layout.bottomExposure.x &&
        targetX <= this.layout.bottomExposure.x + this.layout.bottomExposure.width,
      );
      OLDCODE */
      /* NEWCODE */
      image.setVisible(
        !this.isBottomWinnerHidden &&
        targetX >= this.layout.bottomExposure.x &&
        targetX <= this.layout.bottomExposure.x + this.layout.bottomExposure.width,
      );
      /* NEWCODE */
    });
    for (const tileId of this.exposureCloseButtons.keys()) {
      this.positionExposureCloseButton(tileId);
    }
  }
  /* NEWCODE */
  /* NEWCODE */

  /** Calculates a tile size that fits inside the usable opponent exposure tray area. */
  private calledOpponentExposureTileSize(seat: "top" | "left" | "right"): { readonly width: number; readonly height: number } {
    let exposure: Rect;
    switch (seat) {
      case "top": exposure = this.layout.topExposure; break;
      case "left": exposure = this.layout.leftExposure; break;
      case "right": exposure = this.layout.rightExposure; break;
    }
    const mode = this.exposurePanelMode();
    const isVertical = seat === "left" || seat === "right";

    const thickness = isVertical ? exposure.width : exposure.height;

    const contentThickness = thickness * (
      1 - this.gameLayout.exposureLipRatio(mode) - this.gameLayout.exposureNameStripRatio(mode)
    );

    const rackTile = this.layout.bottomTileLayout;
    /* OLDCODE
    // For vertical trays, the tile is rotated 90 degrees, so its physical height must fit within the tray's width.
    const height = Math.min(
      rackTile.height * 0.9,
      Math.max(16, Math.round(contentThickness - 2))
    );
    const aspect = rackTile.height / Math.max(1, rackTile.width);

    return {
      width: Math.round(height / aspect),
      height,
    };
    OLDCODE */
    /* NEWCODE */
    const bottomSize = this.calledBottomExposureTileSize();
    const height = Math.min(
      bottomSize.height,
      Math.max(16, Math.round(contentThickness - 2)),
    );
    const aspect = rackTile.height / Math.max(1, rackTile.width);

    return {
      width: height === bottomSize.height ? bottomSize.width : Math.round(height / aspect),
      height,
    };
    /* NEWCODE */
  }

  /* OLDCODE
  private calledOpponentExposureTilePosition(seat: "top" | "left" | "right", index: number): Point {
    let exposure: Rect;
    switch (seat) {
      case "top": exposure = this.layout.topExposure; break;
      case "left": exposure = this.layout.leftExposure; break;
      case "right": exposure = this.layout.rightExposure; break;
    }
    const tile = this.calledOpponentExposureTileSize(seat);
    const gap = Math.max(2, Math.round(tile.width * 0.05));

    const mode = this.exposurePanelMode();
    const lipRatio = this.gameLayout.exposureLipRatio(mode);
    const stripRatio = this.gameLayout.exposureNameStripRatio(mode);
    const contentRatio = 1 - lipRatio - stripRatio;

    if (seat === "top") {
      // NEWCODE
      const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.topExposureScrollX;
      // OLDCODE
      // const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2;
      const lipHeight = exposure.height * lipRatio;
      const contentHeight = exposure.height * contentRatio;
      const centerY = exposure.y + lipHeight + contentHeight / 2;
      return {
        x: Math.round(startX + index * (tile.width + gap)),
        y: Math.round(centerY),
      };
    } else {
      // vertical layout: since it's rotated 90 degrees, it visually advances by its physical width
      // NEWCODE
      const scrollY = seat === "left" ? this.leftExposureScrollY : this.rightExposureScrollY;
      const startY = exposure.y + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - scrollY;
      // OLDCODE
      // const startY = exposure.y + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2;
      const lipWidth = exposure.width * lipRatio;
      const stripWidth = exposure.width * stripRatio;
      const contentWidth = exposure.width * contentRatio;

      let centerX = exposure.x;
      if (seat === "left") {
        centerX += lipWidth + contentWidth / 2;
      } else {
        centerX += stripWidth + contentWidth / 2;
      }

      return {
        x: Math.round(centerX),
        y: Math.round(startY + index * (tile.width + gap)),
      };
    }
  }
  OLDCODE */
  /* NEWCODE */
  private calledOpponentExposureTilePosition(seat: "top" | "left" | "right", index: number): Point {
    let exposure: Rect;
    switch (seat) {
      case "top": exposure = this.layout.topExposure; break;
      case "left": exposure = this.layout.leftExposure; break;
      case "right": exposure = this.layout.rightExposure; break;
    }
    const tile = this.calledOpponentExposureTileSize(seat);
    // Group gap between separate melds
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const targetImage = this.calledOpponentExposureTiles[seat]?.[index];
    const meldIndex = targetImage?.getData?.("meld-index") ?? 0;

    const mode = this.exposurePanelMode();
    const lipRatio = this.gameLayout.exposureLipRatio(mode);
    const stripRatio = this.gameLayout.exposureNameStripRatio(mode);
    const contentRatio = 1 - lipRatio - stripRatio;

    if (seat === "top") {
      const startX = exposure.x + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.topExposureScrollX;
      const lipHeight = exposure.height * lipRatio;
      const contentHeight = exposure.height * contentRatio;
      const centerY = exposure.y + lipHeight + contentHeight / 2;
      return {
        // 0 gap within the same meld, plus groupGap between separate melds
        x: Math.round(startX + index * tile.width + meldIndex * groupGap),
        y: Math.round(centerY),
      };
    } else {
      const scrollY = seat === "left" ? this.leftExposureScrollY : this.rightExposureScrollY;
      const startY = exposure.y + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - scrollY;
      const lipWidth = exposure.width * lipRatio;
      const stripWidth = exposure.width * stripRatio;
      const contentWidth = exposure.width * contentRatio;

      let centerX = exposure.x;
      if (seat === "left") {
        centerX += lipWidth + contentWidth / 2;
      } else {
        centerX += stripWidth + contentWidth / 2;
      }

      return {
        // 0 gap within the same meld, plus groupGap between separate melds
        x: Math.round(centerX),
        y: Math.round(startY + index * tile.width + meldIndex * groupGap),
      };
    }
  }
  /* NEWCODE */

  /** Repositions all opponent exposure tiles after a resize or orientation change. */
  private layoutCalledOpponentExposureTiles(seat: "top" | "left" | "right"): void {
    if (!this.layout) return;
    const tiles = this.calledOpponentExposureTiles[seat];
    let activeIndex = 0;

    const angle = seat === "left" ? -90 : seat === "right" ? 90 : 0;

    tiles.forEach((image) => {
      if (!image.active) return;
      const tile = this.calledOpponentExposureTileSize(seat);
      const target = this.calledOpponentExposureTilePosition(seat, activeIndex++);

      image.setDisplaySize(tile.width, tile.height);
      if (image.getData("is-new-exposure")) {
        image.setData("is-new-exposure", false);
        const animStartPos = image.getData("anim-start-pos");
        const startPos = animStartPos ?? this.pickTargetPointForSeat(seat);
        image.setPosition(startPos.x, startPos.y);
        /* OLDCODE
        this.tweens.add({
          targets: image,
          x: target.x,
          y: target.y,
          duration: ANIMATION_SPEED,
          ease: "Cubic.Out",
        });
        OLDCODE */
        /* NEWCODE */
        if (animStartPos) {
          image.setAngle(0);
          this.tweens.add({
            targets: image,
            x: target.x,
            y: target.y,
            angle: angle,
            duration: CLAIM_TRANSFER_FLIGHT_MS,
            ease: "Cubic.Out",
          });
        } else {
          image.setAngle(angle);
          this.tweens.add({
            targets: image,
            x: target.x,
            y: target.y,
            duration: CLAIM_TRANSFER_FLIGHT_MS,
            ease: "Cubic.Out",
          });
        }
        /* NEWCODE */
      } else {
        this.tweens.killTweensOf(image);
        image.setPosition(target.x, target.y);
        /* NEWCODE */
        image.setAngle(angle);
        /* NEWCODE */
      }
      /* OLDCODE
      image.setAngle(angle).setDepth(15);
      OLDCODE */
      /* NEWCODE */
      image.setDepth(15);
      /* NEWCODE */
      // NEWCODE
      if (seat === "top") {
        image.setVisible(target.x >= this.layout.topExposure.x && target.x <= this.layout.topExposure.x + this.layout.topExposure.width);
      } else if (seat === "left") {
        image.setVisible(target.y >= this.layout.leftExposure.y && target.y <= this.layout.leftExposure.y + this.layout.leftExposure.height);
      } else if (seat === "right") {
        image.setVisible(target.y >= this.layout.rightExposure.y && target.y <= this.layout.rightExposure.y + this.layout.rightExposure.height);
      }
    });
  }

  /** Keeps every opponent discard in its original shared discard-grid slot. */
  private layoutOpponentDiscardTiles(): void {
    const grid = this.discardGrid();
    this.opponentDiscardTiles.forEach((image, index) => {
      if (!image.active) return;

      // OLDCODE
      // const discardId = image.getData("discard-id") as number;
      // const slot = this.discardSlotFor(
      //   discardId ? this.discardSlotIndex(discardId, index) : index,
      //   grid,
      // );
      // NEWCODE
      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      const slot = this.discardSlotFor(
        numericId != null ? this.discardSlotIndex(numericId, index) : index,
        grid,
      );
      // NEWCODE
      if (image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(image);
      }
      // OLDCODE
      // image.setDepth(this.discardTileDepth());
      image.setDisplaySize(grid.tileWidth, grid.tileHeight).setPosition(slot.x, slot.y);

      // OLDCODE
      // const area = this.layout.discardArea;
      // image.setVisible(slot.y >= area.y && slot.y <= area.y + area.height);
      // NEWCODE
      const area = this.layout.discardArea;
      const tileTop = slot.y - grid.tileHeight / 2;
      const tileBottom = slot.y + grid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    });
  }

  /** Returns true when a dragged rack tile is dropped on the local exposure. */
  private isInsideBottomExposure(x: number, y: number): boolean {
    return this.tileInteractionManager.isPointInsideRect(this.layout.bottomExposure, x, y);
  }

  /** Allows only matching tiles or jokers, and prevents overflowing the tray. */
  /* OLDCODE
    private canAddTileToBottomExposure(tile: GameTileEntity): boolean {
      const tileAsset = this.gameService.assetBaseName(this.allTiles[tile.tile_id!]);
      const isFlowerMatch = this.exposureBuildAsset?.startsWith("flower_") && tileAsset.startsWith("flower_");
  
      return Boolean(
        this.exposureBuildAsset &&
        // OLDCODE
        // // The widened mobile/tablet trays support up to twelve exposed tiles
        // // (for example, four Pungs), not only a single Sextet.
        // this.calledBottomExposureTiles.length < 12 &&
        // NEWCODE
        // The tray now supports scrolling, so we allow up to 24 tiles to safely 
        // cover any combination of standard or extended Mahjong melds.
        this.calledBottomExposureTiles.length < 24 &&
        (tileAsset === this.exposureBuildAsset || isFlowerMatch || this.isJoker(tile.tile_id!)),
      );
    }
  OLDCODE */
  /* OLDCODE
    private canAddTileToBottomExposure(tile: GameTileEntity): boolean {
      this.sanitizeBottomExposureTiles();
      const tileAsset = this.gameService.assetBaseName(this.allTiles[tile.tile_id!]);
      const isFlowerMatch = this.exposureBuildAsset?.startsWith("flower_") && tileAsset.startsWith("flower_");
  
      return Boolean(
        this.exposureBuildAsset &&
        this.calledBottomExposureTiles.length < 24 &&
        (tileAsset === this.exposureBuildAsset || isFlowerMatch || this.isJoker(tile.tile_id!)),
      );
    }
  OLDCODE */
  /* NEWCODE */
  private canAddTileToBottomExposure(tile: GameTileEntity): boolean {
    const isExposureStage =
      this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
      || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE
      || (this.turnStage as any) === 3
      || (this.turnStage as any) === "3";
    if (!isExposureStage) return false;

    this.sanitizeBottomExposureTiles();
    if (!tile || tile.tile_id == null || !this.allTiles[tile.tile_id]) return false;
    const tileAsset = this.gameService.assetBaseName(this.allTiles[tile.tile_id]);
    const isFlowerMatch = this.exposureBuildAsset?.startsWith("flower_") && tileAsset.startsWith("flower_");

    return Boolean(
      this.exposureBuildAsset &&
      this.calledBottomExposureTiles.length < 24 &&
      (tileAsset === this.exposureBuildAsset || isFlowerMatch || this.isJoker(tile.tile_id)),
    );
  }
  /* NEWCODE */

  /** Removes one rack tile and animates it into the current local exposure. */
  private moveRackTileToBottomExposure(runtime: TileRuntime): void {
    if (!this.canAddTileToBottomExposure(runtime.vm)) return;
    /* NEWCODE */
    // Clear active hint highlights when moving a tile to exposure
    this.clearHintHighlights();
    /* NEWCODE */

    /* OLDCODE
        // NMJL: once any rack tile has been exposed with a called tile, the call
        // cannot be reversed—even if that rack tile is later returned in the UI.
        if (
          this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
          && this.pendingCallTileId != null
          && runtime.vm.tile_id !== this.pendingCallTileId
        ) {
          this.pendingCallHasExposedRackTile = true;
        }
    OLDCODE */
    /* NEWCODE */
    // NMJL: once any rack tile has been exposed with a called tile, the call
    // cannot be reversed—even if that rack tile is later returned in the UI.
    const isNeedExposure = this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
      || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE
      || (this.turnStage as any) === 3
      || (this.turnStage as any) === "3";
    if (
      isNeedExposure
      && this.pendingCallTileId != null
      && runtime.vm.tile_id !== this.pendingCallTileId
    ) {
      this.pendingCallHasExposedRackTile = true;
      const claimedClose = this.exposureCloseButtons.get(this.pendingCallTileId);
      if (claimedClose) {
        claimedClose.destroy();
        this.exposureCloseButtons.delete(this.pendingCallTileId);
      }
    }
    /* NEWCODE */

    // Use the same clearly noticeable feedback as a discard. `tile-tap`
    // uses native selectionChanged(), which is too subtle on many devices.
    this.playHaptic("tile-discard");
    this.removeFromRackOrder(runtime.vm.tile_id!);
    this.reindexRackRuntimeSlots();
    runtime.zone = "exposure";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(runtime.vm.tile_id!);
    /* OLDCODE
    runtime.image.clearTint().disableInteractive();
    this.removeTileTextureFilter(runtime.image);
    OLDCODE */
    /* OLDCODE
    runtime.image.clearTint().disableInteractive();
    // Keep shadow on exposure tiles
    this.applyTileTextureFilter(runtime.image, true);
    OLDCODE */
    /* NEWCODE */
    runtime.image.clearTint().disableInteractive();
    // Remove shadow when tile moves to exposure (shadow only shown in rack)
    this.removeTileTextureFilter(runtime.image);
    /* NEWCODE */
    /* OLDCODE
        runtime.image.setData("exposure-asset", this.exposureBuildAsset);
        this.calledBottomExposureTiles.push(runtime.image);
        this.activeExposureBuildTileIds.push(runtime.vm.tile_id!);
    
        if (this.isJoker(runtime.vm.tile_id!)) {
          this.setupJokerInteraction(runtime.image, runtime.vm.tile_id!, "bottom");
        }
    
        const tile = this.calledBottomExposureTileSize();
        const target = this.calledBottomExposureTilePosition(
          this.calledBottomExposureTiles.length - 1,
        );
    OLDCODE */
    /* NEWCODE */
    this.sanitizeBottomExposureTiles();
    /* OLDCODE
    runtime.image.setData("exposure-asset", this.exposureBuildAsset);
    OLDCODE */
    /* NEWCODE */
    const prevTile = this.calledBottomExposureTiles.length > 0 ? this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1] : null;
    const currentMeldIdx = prevTile ? (prevTile.getData("meld-index") ?? 0) : 0;
    runtime.image.setData("exposure-asset", this.exposureBuildAsset);
    runtime.image.setData("meld-index", currentMeldIdx);
    /* NEWCODE */
    this.calledBottomExposureTiles.push(runtime.image);
    this.activeExposureBuildTileIds.push(runtime.vm.tile_id!);

    if (this.isJoker(runtime.vm.tile_id!)) {
      this.setupJokerInteraction(runtime.image, runtime.vm.tile_id!, "bottom");
    }

    const tile = this.calledBottomExposureTileSize();
    const target = this.calledBottomExposureTilePosition(
      this.calledBottomExposureTiles.length - 1,
    );
    /* NEWCODE */
    runtime.image.setDisplaySize(tile.width, tile.height).setDepth(42);
    this.tweens.killTweensOf(runtime.image);
    this.ensureExposureCloseButton(runtime.vm.tile_id!);
    this.updateExposureCloseButtonsState();

    this.tweens.add({
      targets: runtime.image,
      x: target.x,
      y: target.y,
      duration: ANIMATION_SPEED,
      ease: "Cubic.Out",
      onUpdate: () => {
        this.positionExposureCloseButton(runtime.vm.tile_id!);
      },
    });
    /* OLDCODE
        this.layoutRackTiles(true);
        this.callbacks.onSelectionChanged([...this.selectedIds]);
      }
    OLDCODE */
    /* NEWCODE */
    this.layoutRackTiles(true);
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.updateInstructionText();
  }
  /* NEWCODE */

  private returnExposureTileToRack(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    if (!runtime || runtime.zone !== "exposure") return;

    this.playHaptic("tile-return");
    const close = this.exposureCloseButtons.get(tileId);
    close?.disableInteractive();

    this.tweens.killTweensOf(runtime.image);

    this.playSfx("tile-return");
    if (close) {
      this.tweens.killTweensOf(close);
      this.tweens.add({
        targets: close,
        alpha: 0,
        scaleX: 0.65,
        scaleY: 0.65,
        duration: 90,
        ease: "Sine.easeOut",
        onComplete: () => {
          close.destroy();
          this.exposureCloseButtons.delete(tileId);
        }
      });
    }

    /* OLDCODE
        const buildIndex = this.activeExposureBuildTileIds.indexOf(tileId);
        if (buildIndex >= 0) this.activeExposureBuildTileIds.splice(buildIndex, 1);
    
        const exposureIndex = this.calledBottomExposureTiles.indexOf(runtime.image);
        if (exposureIndex >= 0) this.calledBottomExposureTiles.splice(exposureIndex, 1);
    
        this.updateExposureCloseButtonsState();
    OLDCODE */
    /* NEWCODE */
    const buildIndex = this.activeExposureBuildTileIds.indexOf(tileId);
    if (buildIndex >= 0) this.activeExposureBuildTileIds.splice(buildIndex, 1);

    const exposureIndex = this.calledBottomExposureTiles.indexOf(runtime.image);
    if (exposureIndex >= 0) this.calledBottomExposureTiles.splice(exposureIndex, 1);

    if (this.calledBottomExposureTiles.length === 0 || this.activeExposureBuildTileIds.length === 0) {
      this.exposureBuildAsset = undefined;
    }

    this.updateExposureCloseButtonsState();
    /* NEWCODE */

    this.applyTileTextureFilter(runtime.image, true);
    runtime.image.setData("exposure-asset", undefined);

    runtime.zone = "rack";
    runtime.selected = false;
    runtime.isDragging = false;

    if (!this.rackOrder.includes(tileId)) {
      this.rackOrder.push(tileId);
    }
    this.reindexRackRuntimeSlots();
    runtime.image.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(runtime.image, true);

    /* OLDCODE
        this.layoutRackTiles(true);
        this.layoutCalledBottomExposureTiles();
      }
    OLDCODE */
    /* NEWCODE */
    this.layoutRackTiles(true);
    this.layoutCalledBottomExposureTiles();
    this.updateInstructionText();
  }
  /* NEWCODE */

  /* OLDCODE
    private ensureExposureCloseButton(tileId: number): void {
      if (this.exposureCloseButtons.has(tileId)) return;
  OLDCODE */
  /* NEWCODE */
  private ensureExposureCloseButton(tileId: number): void {
    if (this.exposureCloseButtons.has(tileId)) return;
    if (tileId === this.pendingCallTileId && this.pendingCallHasExposedRackTile) {
      return;
    }
    /* NEWCODE */

    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);
    circle.setStrokeStyle(1.5, 0xffffff);

    const cross = this.add.text(0, 0, "×", {
      fontFamily: "Arial, sans-serif",
      fontSize: `${Math.round(radius * 1.4)}px`,
      color: "#ffffff",
      fontStyle: "bold",
    }).setOrigin(0.5);

    cross.y -= radius * 0.08;

    const button = this.add.container(0, 0, [circle, cross]);
    button.setDepth(150);
    /* OLDCODE
    button.setInteractive(new Phaser.Geom.Circle(0, 0, radius * 1.5), Phaser.Geom.Circle.Contains);
    button.on("pointerdown", () => {
      if (this.isReversiblePendingCall(tileId)) {
        this.reversePendingCall(tileId);
        return;
      }
      this.returnExposureTileToRack(tileId);
    });
    OLDCODE */
    /* NEWCODE */
    button.setAlpha(0.001).disableInteractive();
    /* NEWCODE */

    this.exposureCloseButtons.set(tileId, button);
  }

  /* OLDCODE
    private updateExposureCloseButtonsState(): void {
      const isBuilding = this.tablePhase === GamePhaseEnum.PLAYING && this.turnStage === GameTurnStageEnum.NEED_EXPOSURE;
      if (!isBuilding) this.reverseCallInFlight = false;
      const lastTileId = this.activeExposureBuildTileIds.length > 0
        ? this.activeExposureBuildTileIds[this.activeExposureBuildTileIds.length - 1]
        : undefined;
  
      for (const [id, button] of this.exposureCloseButtons.entries()) {
        const isClaimedCallTile = id === this.pendingCallTileId;
        const canRemoveThisTile = isBuilding
          && id === lastTileId
          && (!isClaimedCallTile || this.isReversiblePendingCall(id));
        if (canRemoveThisTile) {
          button.setInteractive(new Phaser.Geom.Circle(0, 0, this.passCloseButtonRadius() * 1.5), Phaser.Geom.Circle.Contains);
          button.setAlpha(1);
          button.setVisible(true);
        } else {
          button.disableInteractive();
          button.setVisible(false);
        }
      }
    }
  OLDCODE */
  /* NEWCODE */
  private updateExposureCloseButtonsState(): void {
    const isBuilding = (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM || (this.tablePhase as any) === 3 || (this.tablePhase as any) === 4)
      && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3");
    if (!isBuilding) this.reverseCallInFlight = false;
    const lastTileId = this.activeExposureBuildTileIds.length > 0
      ? this.activeExposureBuildTileIds[this.activeExposureBuildTileIds.length - 1]
      : undefined;

    for (const [id, button] of this.exposureCloseButtons.entries()) {
      const isClaimedCallTile = id === this.pendingCallTileId;
      if (isClaimedCallTile && this.pendingCallHasExposedRackTile) {
        button.disableInteractive();
        button.setVisible(false);
        button.destroy();
        this.exposureCloseButtons.delete(id);
        continue;
      }
      const canRemoveThisTile = isBuilding
        && id === lastTileId
        && (!isClaimedCallTile || this.isReversiblePendingCall(id));
      if (canRemoveThisTile) {
        /* OLDCODE
        button.setInteractive(new Phaser.Geom.Circle(0, 0, this.passCloseButtonRadius() * 1.5), Phaser.Geom.Circle.Contains);
        button.setAlpha(1);
        OLDCODE */
        /* NEWCODE */
        button.disableInteractive();
        button.setAlpha(0.001);
        /* NEWCODE */
        button.setVisible(true);
        this.positionExposureCloseButton(id);
      } else {
        button.disableInteractive();
        button.setVisible(false);
      }
    }
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
  }
  /* NEWCODE */

  /* OLDCODE
    private isReversiblePendingCall(tileId: number): boolean {
      return Boolean(
        this.callbacks.onLocalPlayerReverseCall
        && this.tablePhase === GamePhaseEnum.PLAYING
        && this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
        && this.activeSeat === "bottom"
        && this.activeExposureBuildTileIds.length === 1
        && this.activeExposureBuildTileIds[0] === tileId
        && this.pendingCallTileId === tileId
        && !this.pendingCallHasExposedRackTile,
      );
    }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
    private isReversiblePendingCall(tileId: number): boolean {
      return Boolean(
        this.callbacks.onLocalPlayerReverseCall
        && this.tablePhase === GamePhaseEnum.PLAYING
        && this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
        && (this.activeSeat === "bottom" || this.stateManager.isPersonalTurn || this.pendingCallTileId === tileId)
        && this.activeExposureBuildTileIds.length === 1
        && this.activeExposureBuildTileIds[0] === tileId
        && this.pendingCallTileId === tileId
        && !this.pendingCallHasExposedRackTile,
      );
    }
  OLDCODE */
  /* NEWCODE */
  private isReversiblePendingCall(tileId: number): boolean {
    return Boolean(
      this.callbacks.onLocalPlayerReverseCall
      && (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM || (this.tablePhase as any) === 3 || (this.tablePhase as any) === 4)
      && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3")
      && (this.activeSeat === "bottom" || this.stateManager.isPersonalTurn || this.pendingCallTileId === tileId)
      && this.activeExposureBuildTileIds.length === 1
      && this.activeExposureBuildTileIds[0] === tileId
      && this.pendingCallTileId === tileId
      && !this.pendingCallHasExposedRackTile,
    );
  }
  /* NEWCODE */
  /* NEWCODE */

  /* OLDCODE
    private reversePendingCall(tileId: number): void {
      if (this.reverseCallInFlight || !this.callbacks.onLocalPlayerReverseCall) return;
      const runtime = this.tileMap.get(tileId);
      if (runtime?.image.active) {
        this.pendingReverseCallVisual = { tileId, x: runtime.image.x, y: runtime.image.y };
      }
      this.reverseCallInFlight = true;
      this.exposureCloseButtons.get(tileId)?.disableInteractive().setAlpha(0.55);
      void this.callbacks.onLocalPlayerReverseCall().catch(() => {
        this.reverseCallInFlight = false;
        this.pendingReverseCallVisual = undefined;
        this.updateExposureCloseButtonsState();
      });
    }
  OLDCODE */
  /* NEWCODE */
  private reversePendingCall(tileId: number): void {
    if (this.reverseCallInFlight || !this.callbacks.onLocalPlayerReverseCall) return;
    const runtime = this.tileMap.get(tileId);
    if (runtime?.image.active) {
      this.pendingReverseCallVisual = { tileId, x: runtime.image.x, y: runtime.image.y };
    }
    this.reverseCallInFlight = true;
    this.exposureBuildAsset = undefined;
    this.activeExposureBuildTileIds = this.activeExposureBuildTileIds.filter((id) => id !== tileId);
    this.exposureCloseButtons.get(tileId)?.disableInteractive().setAlpha(0.55);
    void this.callbacks.onLocalPlayerReverseCall().catch(() => {
      this.reverseCallInFlight = false;
      this.pendingReverseCallVisual = undefined;
      if (!this.activeExposureBuildTileIds.includes(tileId)) {
        this.activeExposureBuildTileIds.push(tileId);
      }
      if (runtime && this.allTiles[tileId]) {
        this.exposureBuildAsset = this.gameService.assetBaseName(this.allTiles[tileId]);
      }
      this.updateExposureCloseButtonsState();
    });
  }
  /* NEWCODE */

  private positionExposureCloseButton(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    const close = this.exposureCloseButtons.get(tileId);
    if (!runtime || !close) return;

    const size = this.calledBottomExposureTileSize();
    const closeRadius = this.passCloseButtonRadius();

    const cornerX = runtime.image.x + size.width / 2;
    const cornerY = runtime.image.y - size.height / 2;

    const outwardX = 0.5;
    const outwardY = -0.5;

    const length = Math.max(1, Math.hypot(outwardX, outwardY));
    close.setPosition(
      Math.round(cornerX + (outwardX / length) * (closeRadius * 0.3)),
      Math.round(cornerY + (outwardY / length) * (closeRadius * 0.3)),
    );
    /* OLDCODE
        // NEWCODE
        // Position updates run during tile tweens. Do not let a tween re-show a
        // close button that the call-reversibility state deliberately hid.
        close.setVisible(close.visible && runtime.image.visible);
    OLDCODE */
    /* NEWCODE */
    const isBuilding = (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM || (this.tablePhase as any) === 3 || (this.tablePhase as any) === 4)
      && (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE || (this.turnStage as any) === 3 || (this.turnStage as any) === "3");
    const lastTileId = this.activeExposureBuildTileIds.length > 0
      ? this.activeExposureBuildTileIds[this.activeExposureBuildTileIds.length - 1]
      : undefined;
    const isClaimedCallTile = tileId === this.pendingCallTileId;
    const shouldBeVisible = isBuilding
      && tileId === lastTileId
      && (!isClaimedCallTile || this.isReversiblePendingCall(tileId))
      && !(isClaimedCallTile && this.pendingCallHasExposedRackTile)
      && runtime.image.visible;

    close.setVisible(shouldBeVisible);
    /* NEWCODE */

    this.resizePassCloseButton(close);
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
  }

  /**
   * A local exposed joker can be replaced only while this player is taking a
   * turn and has the exact tile in their rack.  Opponent exposures will use
   * the same flow once their exposure state is supplied by the game API.
   */
  /**
   * Sets up interactive logic for an exposed Joker tile.
   * Player can double-tap to auto-swap with matching tile from rack.
   */
  // NEWCODE: dims and disables exposure tiles (including Jokers) for any dead seat
  private applyDeadStateToExposureImages(images: readonly Phaser.GameObjects.Image[], isDead: boolean): void {
    for (const img of images) {
      if (!img || !img.scene) continue;
      if (isDead) {
        img.setAlpha(0.55);
        img.setTint(0x94a3b8);
        img.disableInteractive();
        img.setData("joker-swap-enabled", false);
      } else {
        img.setAlpha(1);
        img.clearTint();
      }
    }
  }

  private applyDeadStateToAllExposures(): void {
    this.applyDeadStateToExposureImages(this.calledBottomExposureTiles, this.deadSeats.bottom);
    for (const seat of ["top", "left", "right"] as const) {
      this.applyDeadStateToExposureImages(this.calledOpponentExposureTiles[seat], this.deadSeats[seat]);
    }
  }

  private setupJokerInteraction(image: Phaser.GameObjects.Image, jokerTileId: number, targetSeat: TableSeat): void {
    /* NEWCODE: do not allow Joker exchange on a dead seat's exposure */
    if (this.deadSeats[targetSeat]) {
      image.setData("joker-swap-enabled", false);
      image.disableInteractive();
      return;
    }
    image.setInteractive({ useHandCursor: true, draggable: false });
    this.input.setDraggable(image, false);

    // Store metadata on the image for drag-and-drop overlap detection
    image.setData("joker-swap-enabled", true);
    image.setData("joker-tile-id", jokerTileId);
    image.setData("joker-seat", targetSeat);

    /* OLDCODE
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();

      const now = this.time.now;
      const previous = image.getData("lastTapAt") || 0;
      const isDoubleTap = now - previous <= this.doubleTapMs;
      image.setData("lastTapAt", now);

      if (!isDoubleTap) return;

      this.executeJokerSwapForDoubleTap(image);
    });
    OLDCODE */
    /* NEWCODE */
    // Remove previous listener first because bottom exposure images are reused on every update
    image.off("pointerup");
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
      void this.executeJokerSwapForDoubleTap(image);
    });
    /* NEWCODE */
  }

  private async executeJokerSwapForDoubleTap(jokerImage: Phaser.GameObjects.Image): Promise<void> {
    /* OLDCODE
    // if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom") return;
    // Rule: You must draw or successfully call a discarded tile to complete a brand-new exposure BEFORE you execute a swap.
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) return;
    OLDCODE */
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
    // Joker exchange is only legally permitted during your turn after picking a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;
    /* NEWCODE */

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Find matching tile in rack
    const replacement = this.rackOrder
      .map((id) => this.tileMap.get(id))
      .find((runtime): runtime is TileRuntime => Boolean(
        runtime && runtime.zone === "rack" && this.isMatchingJokerReplacement(runtime.vm, exposedAsset)
      ));

    if (!replacement) return;

    /* OLDCODE
    await this.executeJokerSwap(jokerImage, replacement);
    OLDCODE */
    /* NEWCODE */
    await this.executeJokerSwap(jokerImage, replacement, "double-tap");
    /* NEWCODE */
  }

  /**
   * Helper to check if a replacement tile matches the exposed asset.
   * Special case: all flower tiles are completely interchangeable.
   */
  // OLDCODE
  /*
  private isMatchingJokerReplacement(replacementTile: GameTileEntity, exposedAsset: string): boolean {
    const replacementAsset = this.gameService.assetBaseName(this.stateManager.allTiles[replacementTile.tile_id!]);

    if (replacementAsset === exposedAsset) {
      return true;
    }

    if (exposedAsset.startsWith("flower_") && replacementAsset.startsWith("flower_")) {
      return true;
    }

    return false;
  }

  private async executeJokerSwap(jokerImage: Phaser.GameObjects.Image, replacement: TileRuntime): Promise<void> {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom") return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;


    console.log(' ============= replacement', replacement);

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;
    
    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;

    const rackReplacementTileId = replacement.vm.tile_id;

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Call backend via callbacks
    if (this.callbacks.onLocalPlayerJokerExchange) {
      await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
    }
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) return false;
    if (droppedTile.zone !== "rack") return false;

    const droppedAsset = this.gameService.assetBaseName(this.stateManager.allTiles[droppedTile.vm.tile_id!]);

    // Helper to check and execute swap on an exposure image
    const checkSwap = (image: Phaser.GameObjects.Image): boolean => {
      if (!image.getData("joker-swap-enabled")) return false;

      const bounds = image.getBounds();
      // Increase hit area slightly for easier dropping
      const hitArea = new Phaser.Geom.Rectangle(bounds.x - 10, bounds.y - 10, bounds.width + 20, bounds.height + 20);

      if (hitArea.contains(pointerX, pointerY)) {
        if (this.isMatchingJokerReplacement(droppedTile.vm, image.getData("exposure-asset"))) {
          this.executeJokerSwap(image, droppedTile);
          return true;
        }
      }
      return false;
    };

    for (const image of this.calledBottomExposureTiles) {
      if (checkSwap(image)) return true;
    }

    for (const seat of ["top", "left", "right"] as const) {
      for (const image of this.calledOpponentExposureTiles[seat]) {
        if (checkSwap(image)) return true;
      }
    }

    return false;
  }
  */
  // NEWCODE
  private isMatchingJokerReplacement(replacementTile: GameTileEntity, exposedAsset?: string): boolean {
    if (!exposedAsset) return false;
    const tileId = replacementTile?.tile_id ?? (replacementTile as any)?.id;
    const tileDto = (tileId != null ? this.allTiles[tileId] : undefined) ?? (replacementTile as any);
    if (!tileDto) return false;

    const replacementAsset = this.gameService.assetBaseName(tileDto);
    if (!replacementAsset) return false;

    if (replacementAsset === exposedAsset) {
      return true;
    }

    if (exposedAsset.startsWith("flower_") && replacementAsset.startsWith("flower_")) {
      return true;
    }

    return false;
  }

  /* OLDCODE
  private async executeJokerSwap(jokerImage: Phaser.GameObjects.Image, replacement: TileRuntime): Promise<void> {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom") return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;

    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;

    // Record swap info and optimistically swap in-place in rackOrder to preserve exact rack slot
    const rackIndex = this.rackOrder.indexOf(rackReplacementTileId as number);
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: rackReplacementTileId as number,
        jokerTileId: targetJokerTileId,
        rackIndex: rackIndex,
      };
      this.rackOrder.splice(rackIndex, 1, targetJokerTileId);
      this.reindexRackRuntimeSlots();
    }

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Call backend via callbacks
    if (this.callbacks.onLocalPlayerJokerExchange) {
      await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
    }
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) return false;
    if (droppedTile.zone !== "rack") return false;

    // Helper to check and execute swap on an exposure image
    const checkSwap = (image: Phaser.GameObjects.Image): boolean => {
      if (!image.getData("joker-swap-enabled")) return false;

      const bounds = image.getBounds();
      // Increase hit area slightly for easier dropping
      const hitArea = new Phaser.Geom.Rectangle(bounds.x - 10, bounds.y - 10, bounds.width + 20, bounds.height + 20);

      if (hitArea.contains(pointerX, pointerY)) {
        if (this.isMatchingJokerReplacement(droppedTile.vm, image.getData("exposure-asset"))) {
          this.executeJokerSwap(image, droppedTile);
          return true;
        }
      }
      return false;
    };

    for (const image of this.calledBottomExposureTiles) {
      if (checkSwap(image)) return true;
    }

    for (const seat of ["top", "left", "right"] as const) {
      for (const image of this.calledOpponentExposureTiles[seat]) {
        if (checkSwap(image)) return true;
      }
    }

    return false;
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private async executeJokerSwap(jokerImage: Phaser.GameObjects.Image, replacement: TileRuntime): Promise<void> {
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;
    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;

    // Record swap info without mutating rackOrder prematurely.
    // The server is authoritative (INV-001); mutating rackOrder before server confirmation
    // causes gaps and hides opponent exposure tiles if the exchange is rejected.
    const rackIndex = this.rackOrder.indexOf(rackReplacementTileId as number);
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: rackReplacementTileId as number,
        jokerTileId: targetJokerTileId,
        rackIndex: rackIndex,
      };
    }

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Fallback timer to return tile if server never confirms
    const fallbackTimer = setTimeout(() => {
      if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === targetJokerTileId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return false;
    if (droppedTile.zone !== "rack") return false;

    // Helper to check and execute swap on an exposure image
    const checkSwap = (image: Phaser.GameObjects.Image): boolean => {
      if (!image.getData("joker-swap-enabled")) return false;

      const bounds = image.getBounds();
      // Increase hit area slightly for easier dropping
      const hitArea = new Phaser.Geom.Rectangle(bounds.x - 10, bounds.y - 10, bounds.width + 20, bounds.height + 20);

      if (hitArea.contains(pointerX, pointerY)) {
        if (this.isMatchingJokerReplacement(droppedTile.vm, image.getData("exposure-asset"))) {
          this.executeJokerSwap(image, droppedTile);
          return true;
        }
      }
      return false;
    };

    for (const image of this.calledBottomExposureTiles) {
      if (checkSwap(image)) return true;
    }

    for (const seat of ["top", "left", "right"] as const) {
      for (const image of this.calledOpponentExposureTiles[seat]) {
        if (checkSwap(image)) return true;
      }
    }

    return false;
  }
  OLDCODE */
  /* NEWCODE */
  private async executeJokerSwap(
    jokerImage: Phaser.GameObjects.Image,
    replacement: TileRuntime,
    mode: "double-tap" | "drag-and-drop" = "double-tap"
  ): Promise<void> {
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
    /* NEWCODE */
    // Clear active hint highlights on Joker exchange
    this.clearHintHighlights();
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Validate replacement matches the exposure
    if (!this.isMatchingJokerReplacement(replacement.vm, exposedAsset)) {
      return;
    }

    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;
    /* NEWCODE: block Joker exchange if target seat or local seat is dead */
    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;

    // Record swap info without mutating rackOrder prematurely.
    // The server is authoritative (INV-001); mutating rackOrder before server confirmation
    // causes gaps and hides opponent exposure tiles if the exchange is rejected.
    /* OLDCODE
    const rackIndex = this.rackOrder.indexOf(rackReplacementTileId as number);
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: rackReplacementTileId as number,
        jokerTileId: targetJokerTileId,
        rackIndex: rackIndex,
        mode: mode,
      };
    }
    OLDCODE */
    /* OLDCODE
    const numReplacementId = Number(rackReplacementTileId);
    const numJokerId = Number(targetJokerTileId);
    let rackIndex = this.rackOrder.findIndex((id) => Number(id) === numReplacementId);
    if (rackIndex === -1 && replacement.slotIndex !== undefined) {
      rackIndex = replacement.slotIndex;
    }
    if (rackIndex !== -1) {
      this.pendingLocalJokerSwap = {
        fromTileId: numReplacementId,
        jokerTileId: numJokerId,
        rackIndex: rackIndex,
        mode: mode,
      };
    }

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    // Fallback timer to return tile if server never confirms
    const fallbackTimer = setTimeout(() => {
      if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
        this.callbacks.onWsBlockedAction?.("swap Joker");
        return;
      }
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        clearTimeout(fallbackTimer);
        this.pendingLocalJokerSwap = undefined;
        this.returnTileToSlot(replacement);
      }
    }
    OLDCODE */
    /* NEWCODE */
    const numReplacementId = Number(rackReplacementTileId);
    const numJokerId = Number(targetJokerTileId);
    let rackIndex = this.rackOrder.findIndex((id) => Number(id) === numReplacementId);
    if (rackIndex === -1 && replacement.slotIndex !== undefined) {
      rackIndex = replacement.slotIndex;
    }

    // Lock before starting any async work or WS call
    this.isJokerSwapInFlight = true;
    this.pendingLocalJokerSwap = {
      fromTileId: numReplacementId,
      jokerTileId: numJokerId,
      rackIndex: Math.max(0, rackIndex),
      mode: mode,
    };

    // Play visual update instantly to feel responsive
    this.playHaptic("tile-discard");

    if (this.jokerSwapFallbackTimer) {
      clearTimeout(this.jokerSwapFallbackTimer);
    }
    // Fallback timer to unlock and return tile if server never confirms
    this.jokerSwapFallbackTimer = setTimeout(() => {
      if (this.isJokerSwapInFlight && this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerId) {
        console.warn("[PhaserScene] Joker exchange timed out; returning tile to rack");
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
      }
    }, 4000);

    // Call backend via callbacks with error rollback
    if (this.callbacks.onLocalPlayerJokerExchange) {
      if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
        this.callbacks.onWsBlockedAction?.("swap Joker");
        return;
      }
      try {
        await this.callbacks.onLocalPlayerJokerExchange(targetJokerTileId, rackReplacementTileId as number, targetSeat);
      } catch (err) {
        console.error("[PhaserScene] Joker exchange failed on backend:", err);
        this.clearJokerSwapLock();
        this.returnTileToSlot(replacement);
      }
    } else {
      this.clearJokerSwapLock();
    }
    /* NEWCODE */
  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {
    /* NEWCODE */
    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return false;
    /* NEWCODE */
    // Only allow Joker exchange when it is the local player's turn and the player has already picked a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return false;
    if (droppedTile.zone !== "rack") return false;

    // Helper to check and execute swap on an exposure meld group
    const checkGroupDrop = (images: Phaser.GameObjects.Image[]): boolean => {
      for (const img of images) {
        if (!img.active) continue;
        const bounds = img.getBounds();
        // Comfortable hit margin of 15px around any tile in the exposure group
        const hitArea = new Phaser.Geom.Rectangle(bounds.x - 15, bounds.y - 15, bounds.width + 30, bounds.height + 30);
        if (hitArea.contains(pointerX, pointerY)) {
          const meldIndex = img.getData("meld-index");
          const groupAsset = img.getData("exposure-asset") as string | undefined;
          if (this.isMatchingJokerReplacement(droppedTile.vm, groupAsset)) {
            // Find the exposed Joker in this exact meld group
            const jokerImg = images.find(
              (i) => i.active && i.getData("joker-swap-enabled") && (meldIndex === undefined || i.getData("meld-index") === meldIndex)
            );
            if (jokerImg) {
              this.executeJokerSwap(jokerImg, droppedTile, "drag-and-drop");
              return true;
            }
          }
        }
      }
      return false;
    };

    /* OLDCODE
    if (checkGroupDrop(this.calledBottomExposureTiles)) return true;

    for (const seat of ["top", "left", "right"] as const) {
      if (checkGroupDrop(this.calledOpponentExposureTiles[seat])) return true;
    }

    return false;
    OLDCODE */
    /* NEWCODE */
    // 1. Check direct drop on own bottom exposure tiles
    if (checkGroupDrop(this.calledBottomExposureTiles)) return true;

    // 2. Also allow dropping anywhere inside own bottom exposure area
    if (this.isInsideBottomExposure(pointerX, pointerY)) {
      const jokerImg = this.calledBottomExposureTiles.find(
        (i) => i.active && i.getData("joker-swap-enabled")
      );
      if (jokerImg) {
        const groupAsset = jokerImg.getData("exposure-asset") as string | undefined;
        if (this.isMatchingJokerReplacement(droppedTile.vm, groupAsset)) {
          this.executeJokerSwap(jokerImg, droppedTile, "drag-and-drop");
          return true;
        }
      }
    }

    // 3. Check direct drop on opponent exposure tiles
    for (const seat of ["top", "left", "right"] as const) {
      if (checkGroupDrop(this.calledOpponentExposureTiles[seat])) return true;
    }

    return false;
    /* NEWCODE */
  }
  /* NEWCODE */
  /* NEWCODE */


  // OLDCODE
  /*
  private enableExposedJokerSwap(joker: TileRuntime): void {
  // ...
  private requestJokerSwap(joker: TileRuntime): void {
  // ...
  private renderJokerSwapWindow(): void {
      // ...
      children.push(button, text);
    };

    addButton(0, "SWAP", COLOR_FUSHIA_NUM, () => this.confirmJokerSwap());
    addButton(1, "CANCEL", 0x475569, () => this.closeJokerSwapWindow());
    this.jokerSwapWindow = this.add.container(
      Math.round(area.x + area.width / 2),
      Math.round(area.y + area.height / 2),
      children,
    ).setDepth(500);
    this.syncTableOverlayBlockLevel();
  }
  */


  /** Cancels or removes the current Joker Swap confirmation popup. */
  private closeJokerSwapWindow(): void {
    this.pendingJokerSwap = undefined;
    this.jokerSwapWindow?.destroy(true);
    this.jokerSwapWindow = undefined;
    this.syncTableOverlayBlockLevel();
  }

  /** Closes other windows when the native MAH JONGG popup opens. */
  /* OLDCODE
  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (this.deferClaimVisualUpdate({ type: "mahjong", payload: result })) return;
    this.renderMahjongWinCelebration(result);
  }
  OLDCODE */
  /* NEWCODE */
  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    // Clear any active claim presentation immediately so Mahjong reveals never stall
    if (this.activeClaimPresentation) {
      this.resetClaimPresentation();
    }
    this.renderMahjongWinCelebration(result);
  }
  /* NEWCODE */

  /* OLDCODE
  private renderMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (!this.layout) return;

    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
    this.revealOpponentHands(result);
  }
  OLDCODE */
  /* NEWCODE */
  private renderMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (!this.layout) return;

    this.playSfx("mahjong");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
    this.revealOpponentHands(result);
  }
  /* NEWCODE */

  /* OLDCODE
  private revealOpponentHands(result: MahjongWinCelebration): void {
    if (!result.opponentHands) return;

    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const gap = Math.max(2, Math.round(tileSize.width * 0.05));
      const startPos = this.calledOpponentExposureTilePosition(seat, this.calledOpponentExposureTiles[seat].length);

      let activeIndex = 0;
      for (const tileId of tileIds) {
        // OLDCODE
        // const fullTile = this.allTiles[tileId];
        // if (!fullTile) continue;
        // OLDCODE
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const xPos = startPos.x + (seat === "top" ? activeIndex * (tileSize.width + gap) : 0);
          const yPos = startPos.y + ((seat === "left" || seat === "right") ? activeIndex * (tileSize.width + gap) : 0);

          const image = this.add.image(xPos, yPos, texture.atlasKey, texture.frameKey).setDepth(42);

          // Keep top exposure tiles upright (angle 0) so they match the top exposure tray
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(90);
          } else if (seat === "right") {
            image.setAngle(-90);
          }

          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
          activeIndex++;
        }
      }
    }
  }

  // Reveal all players' hands in their exposure panels when game ends in a Wall Game
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, any>): void {
    if (!this.layout) return;
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
    for (const seat of seatPositions) {
      let tileIds: number[] = [];
      if (seatsData && seatsData[seat]) {
        const rack = seatsData[seat]?.racks?.[1] || seatsData[seat]?.racks?.["1"] || seatsData[seat]?.racks?.first;
        if (rack?.hand_order && Array.isArray(rack.hand_order)) {
          tileIds = rack.hand_order;
        } else if (rack?.hand && typeof rack.hand === 'object') {
          tileIds = Object.keys(rack.hand).map(Number);
        } else if (rack?.tiles && Array.isArray(rack.tiles)) {
          tileIds = rack.tiles;
        }
      }

      if (tileIds.length === 0) continue;

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const gap = Math.max(2, Math.round(tileSize.width * 0.05));
      const startPos = this.calledOpponentExposureTilePosition(seat, this.calledOpponentExposureTiles[seat].length);

      let activeIndex = 0;
      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const xPos = startPos.x + (seat === "top" ? activeIndex * (tileSize.width + gap) : 0);
          const yPos = startPos.y + ((seat === "left" || seat === "right") ? activeIndex * (tileSize.width + gap) : 0);

          const image = this.add.image(xPos, yPos, texture.atlasKey, texture.frameKey).setDepth(42);

          // Keep top exposure tiles upright (angle 0) so they match the top exposure tray
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(90);
          } else if (seat === "right") {
            image.setAngle(-90);
          }

          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
          activeIndex++;
        }
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private revealOpponentHands(result: MahjongWinCelebration): void {
    if (!result.opponentHands) return;

    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
    private revealOpponentHands(result: MahjongWinCelebration): void {
    // 1. Clean up exposure area for the winner seat (winner hand is displayed in the popup)
    if (result.winner && result.winner !== "bottom") {
      const winnerSeat = result.winner as Exclude<TableSeat, "bottom">;
      this.calledOpponentExposureTiles[winnerSeat]?.forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[winnerSeat] = [];
      this.layoutCalledOpponentExposureTiles(winnerSeat);
    } else if (result.winner === "bottom") {
      // If bottom won, hide bottom exposure tiles as well
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }

    if (!result.opponentHands) return;

    // 2. Reveal remaining hands only for players who did NOT win
    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      if (seatPos === result.winner) continue; // Never reveal winner tiles in exposure area

      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;
      
      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(-90);
          } else if (seat === "right") {
            image.setAngle(90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Reveals bottom seat hand tiles in bottom exposure tray when game finishes
  /* OLDCODE
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    // 2. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 3. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
      }
    }

    // 4. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }
  OLDCODE */
  /* NEWCODE */
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;
    this.isBottomHandRevealed = true;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    /* NEWCODE */
    // Collect tile IDs already present in bottom exposure tray to prevent duplicates
    const existingBottomIds = new Set<number>();
    for (const img of this.calledBottomExposureTiles) {
      const id = Number(img?.getData?.("tile-id"));
      if (!isNaN(id)) existingBottomIds.add(id);
    }
    /* NEWCODE */

    // 2. If revealed sprites were already created, ensure they are visible and attached
    if (this.revealedBottomHandSprites.length > 0) {
      for (const img of this.revealedBottomHandSprites) {
        if (img && img.active) {
          img.setVisible(true);
          /* OLDCODE
          if (!this.calledBottomExposureTiles.includes(img)) {
            this.calledBottomExposureTiles.push(img);
          }
          OLDCODE */
          /* NEWCODE */
          const imgTileId = Number(img.getData("tile-id"));
          if (!this.calledBottomExposureTiles.includes(img) && (isNaN(imgTileId) || !existingBottomIds.has(imgTileId))) {
            if (!isNaN(imgTileId)) existingBottomIds.add(imgTileId);
            this.calledBottomExposureTiles.push(img);
          }
          /* NEWCODE */
        }
      }
      this.layoutCalledBottomExposureTiles();
      return;
    }

    // 3. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 4. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      /* NEWCODE */
      if (existingBottomIds.has(tileId)) continue;
      existingBottomIds.add(tileId);
      /* NEWCODE */
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        /* NEWCODE */
        image.setData("tile-id", tileId);
        /* NEWCODE */
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
        this.revealedBottomHandSprites.push(image);
      }
    }

    // 5. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }
  /* NEWCODE */

  private revealOpponentHands(result: MahjongWinCelebration): void {
    /* NEWCODE */
    // Clear debug hands so margins do not linger after game finishes
    for (const debugSeat of ["top", "left", "right"] as const) {
      this.debugOpponentHandTiles[debugSeat].forEach((img) => img.destroy());
      this.debugOpponentHandTiles[debugSeat] = [];
    }
    /* NEWCODE */

    // 1. Clean up exposure area for the winner seat (winner hand is displayed in the popup)
    if (result.winner && result.winner !== "bottom") {
      /* NEWCODE */
      this.isBottomWinnerHidden = false;
      /* NEWCODE */
      const winnerSeat = result.winner as Exclude<TableSeat, "bottom">;
      /* NEWCODE */
      this.revealedOpponentTileIds[winnerSeat] = [];
      /* NEWCODE */
      this.calledOpponentExposureTiles[winnerSeat]?.forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[winnerSeat] = [];
      this.layoutCalledOpponentExposureTiles(winnerSeat);
    } else if (result.winner === "bottom") {
      /* NEWCODE */
      this.isBottomWinnerHidden = true;
      /* NEWCODE */
      // If bottom won, hide bottom exposure tiles as well
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
      /* NEWCODE */
      for (const runtime of this.tileMap.values()) {
        if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
          runtime.image.setVisible(false);
        }
      }
      /* NEWCODE */
    }

    // Reveal bottom hand tiles if another seat won Mahjong
    if (result.winner !== "bottom") {
      this.revealBottomHandToExposure();
    }
    /* NEWCODE */
    if (result.winner) {
      this.showWinnerExposureLabel(result.winner);
    }
    /* NEWCODE */

    if (!result.opponentHands) return;

    // 2. Reveal remaining hands only for players who did NOT win
    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      if (seatPos === result.winner) continue; // Never reveal winner tiles in exposure area

      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;

      /* NEWCODE */
      this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id));
      /* NEWCODE */

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      /* NEWCODE */
      const existingIds = new Set<number>();
      for (const existingImg of existingTiles) {
        const existingId = Number(existingImg?.getData?.("tile-id"));
        if (!isNaN(existingId)) existingIds.add(existingId);
      }
      /* NEWCODE */
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        /* NEWCODE */
        const numTileId = Number(tileId);
        if (isNaN(numTileId) || existingIds.has(numTileId)) continue;
        existingIds.add(numTileId);
        /* NEWCODE */
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          /* NEWCODE */
          image.setData("tile-id", numTileId);
          /* NEWCODE */
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(-90);
          } else if (seat === "right") {
            image.setAngle(90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
    /* NEWCODE: keep dead seats' exposure tiles visually disabled after exposure re-layout */
    this.applyDeadStateToAllExposures();
  }
  /* NEWCODE */
  /* NEWCODE */
  private showWinnerExposureLabel(winnerSeat: TableSeat): void {
    this.winnerSeatForExposureLabel = winnerSeat;
    this.layoutWinnerExposureLabel();
  }

  private clearWinnerExposureLabel(): void {
    this.winnerSeatForExposureLabel = undefined;
    this.winnerExposureTween?.stop();
    this.winnerExposureTween = undefined;
    this.winnerExposureText?.destroy();
    this.winnerExposureText = undefined;
  }

  private layoutWinnerExposureLabel(): void {
    if (!this.layout || !this.winnerSeatForExposureLabel) return;

    const seat = this.winnerSeatForExposureLabel;
    const rect =
      seat === "bottom"
        ? this.layout.bottomExposure
        : seat === "top"
          ? this.layout.topExposure
          : seat === "left"
            ? this.layout.leftExposure
            : this.layout.rightExposure;

    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const thickness = seat === "left" || seat === "right" ? rect.width : rect.height;
    const fontSize = Math.round(Phaser.Math.Clamp(thickness * 0.36, 16, 28));
    const angle = seat === "left" ? -90 : seat === "right" ? 90 : 0;

    if (!this.winnerExposureText || !this.winnerExposureText.active) {
      this.winnerExposureText = this.add
        .text(0, 0, "WINNER", {
          fontFamily: FONT_FAMILY,
          fontSize: `${fontSize}px`,
          fontStyle: "700",
          color: COLOR_AVOCADO,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(45);

      this.winnerExposureTween?.stop();
      this.winnerExposureTween = this.tweens.add({
        targets: this.winnerExposureText,
        scale: 1.06,
        alpha: 0.7,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.winnerExposureText
      .setFontSize(fontSize)
      .setColor(COLOR_AVOCADO)
      .setAngle(angle)
      .setPosition(Math.round(rect.x + rect.width / 2), Math.round(rect.y + rect.height / 2))
      .setVisible(true);
  }
  /* NEWCODE */
  /* OLDCODE
  // Reveal all players' hands in their exposure panels when game ends in a Wall Game
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, any>): void {
    if (!this.layout) return;
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
    for (const seat of seatPositions) {
      let tileIds: number[] = [];
      if (seatsData && seatsData[seat]) {
        const rack = seatsData[seat]?.racks?.[1] || seatsData[seat]?.racks?.["1"] || seatsData[seat]?.racks?.first;
        if (rack?.hand_order && Array.isArray(rack.hand_order)) {
          tileIds = rack.hand_order;
        } else if (rack?.hand && typeof rack.hand === 'object') {
          tileIds = Object.keys(rack.hand).map(Number);
        } else if (rack?.tiles && Array.isArray(rack.tiles)) {
          tileIds = rack.tiles;
        }
      }

      if (tileIds.length === 0) continue;
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
    // Reveal all players' hands in their exposure panels when game ends in a Wall Game
  // OLDCODE
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout || !seatsData) return;
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
  OLDCODE //
    public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout || !seatsData) return;
    this.playSfx("wall-game");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
    
    const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
    for (const seat of seatPositions) {
      const tileIds = seatsData[seat] || [];
      if (tileIds.length === 0) continue;
      
      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(90);
          } else if (seat === "right") {
            image.setAngle(-90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout) return;
    this.playSfx("wall-game");
  OLDCODE */
  /* NEWCODE */
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>, skipWallSound: boolean = false): void {
    if (!this.layout) return;
    if (!skipWallSound) {
      this.playSfx("wall-game");
    }
    /* NEWCODE */
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    if (seatsData) {
      const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
      for (const seat of seatPositions) {
        const tileIds = seatsData[seat] || [];
        if (tileIds.length === 0) continue;

        /* NEWCODE */
        this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id));
        /* NEWCODE */

        const tileSize = this.calledOpponentExposureTileSize(seat);
        const existingTiles = this.calledOpponentExposureTiles[seat];
        /* NEWCODE */
        const existingIds = new Set<number>();
        for (const existingImg of existingTiles) {
          const existingId = Number(existingImg?.getData?.("tile-id"));
          if (!isNaN(existingId)) existingIds.add(existingId);
        }
        /* NEWCODE */
        const revealMeldIndex = existingTiles.length > 0
          ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
          : 0;

        for (const tileId of tileIds) {
          /* NEWCODE */
          const numTileId = Number(tileId);
          if (isNaN(numTileId) || existingIds.has(numTileId)) continue;
          existingIds.add(numTileId);
          /* NEWCODE */
          const fullTile = this.allTiles[tileId] || {
            category: 'SUITED',
            type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
            rank: (tileId % 9) + 1
          };

          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (texture) {
            const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
            image.setData("meld-index", revealMeldIndex);
            /* NEWCODE */
            image.setData("tile-id", numTileId);
            /* NEWCODE */
            if (seat === "top") {
              image.setAngle(0);
              /* OLDCODE
              } else if (seat === "left") {
                image.setAngle(90);
              } else if (seat === "right") {
                image.setAngle(-90);
              OLDCODE */
              /* NEWCODE */
            } else if (seat === "left") {
              image.setAngle(-90);
            } else if (seat === "right") {
              image.setAngle(90);
              /* NEWCODE */
            }
            image.setDisplaySize(tileSize.width, tileSize.height);
            this.calledOpponentExposureTiles[seat].push(image);
          }
        }
        this.layoutCalledOpponentExposureTiles(seat);
      }
    }

    // Reveal bottom seat hand tiles in bottom exposure tray
    this.revealBottomHandToExposure();
  }
  /* NEWCODE */
  private closeMahjongWinCelebration(): void {
    // The native HTML popup now handles its own dismissal.
  }

  /**
   * Shows the first Dead Hand step. Each opponent exposure is highlighted and
   * its arrow/panel is clickable, so the player chooses the hand directly on
   * the table before choosing a reason for the claim.
   */
  private showDeadHandSeatSelection(): void {
    if (!this.layout || this.tablePhase !== GamePhaseEnum.PLAYING) return;

    this.deadHandSeatSelectionOpen = true;
    this.publishDeadHandSeatSelection();
  }

  /**
   * Publishes the seat picker for the native overlay to draw.
   *
   * Phaser keeps ownership of the exposure geometry, so the highlights stay
   * locked to the table through every resize and orientation change.
   */
  private publishDeadHandSeatSelection(): void {
    if (!this.deadHandSeatSelectionOpen || !this.layout) {
      this.callbacks.onDeadHandSeatSelection({
        visible: false,
        instruction: "",
        instructionFontSize: 0,
        centerX: 0,
        centerY: 0,
        borderWidth: 0,
        arrowFontSize: 0,
        options: [],
      });
      return;
    }

    const { width, height } = this.layout.canvas;
    const arrows: Record<Exclude<TableSeat, "bottom">, string> = {
      top: "\ue316",
      left: "\ue314",
      right: "\ue315",
    };
    const targets: readonly Exclude<TableSeat, "bottom">[] = ["top", "left", "right"];

    this.callbacks.onDeadHandSeatSelection({
      visible: true,
      instruction: "SELECT THE HAND YOU WOULD\nLIKE TO CALL DEAD",
      instructionFontSize: Math.round(
        Phaser.Math.Clamp(Math.min(width, height) * 0.034, 16, 28),
      ),
      centerX: Math.round(width / 2),
      centerY: Math.round(height / 2),
      borderWidth: this.layout.metrics.isMobile ? 3 : 4,
      arrowFontSize: Math.round(
        Phaser.Math.Clamp(Math.min(width, height) * 0.07, 32, 58),
      ),
      options: targets.map((seat) => {
        const rect = this.exposureRectForSeat(seat);
        const arrow = seat === "top"
          ? { x: rect.x + rect.width / 2, y: rect.y + rect.height + 24 }
          : seat === "left"
            ? { x: rect.x + rect.width + 24, y: rect.y + rect.height / 2 }
            : { x: rect.x - 24, y: rect.y + rect.height / 2 };

        return {
          seat,
          // Matches the 4px inset the Phaser highlight used.
          x: Math.round(rect.x + 4),
          y: Math.round(rect.y + 4),
          width: Math.round(rect.width - 8),
          height: Math.round(rect.height - 8),
          arrowIcon: arrows[seat],
          arrowX: Math.round(arrow.x),
          arrowY: Math.round(arrow.y),
        };
      }),
    });
  }

  /** Confirms the chosen hand and hands over to the native reason dialog. */
  private handleHtmlDeadHandSeatChosen(seat: Exclude<TableSeat, "bottom">): void {
    this.closeDeadHandSeatSelection();
    this.callbacks.onDeadHandClaimPrompt(seat);
  }

  /** Closes the table-level Dead Hand seat selection without creating a claim. */
  private closeDeadHandSeatSelection(): void {
    this.deadHandSeatSelectionOpen = false;
    this.publishDeadHandSeatSelection();
  }

  // OLDCODE
  /*
  private confirmJokerSwap(): void {
    const pending = this.pendingJokerSwap;
    if (!pending || this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom") {
      this.closeJokerSwapWindow();
      return;
    }

    const { joker, replacement } = pending;
    const exposureIndex = this.calledBottomExposureTiles.indexOf(joker.image);
    const rackIndex = this.rackOrder.indexOf(replacement.vm.tile_id!);
    if (joker.zone !== "exposure" || replacement.zone !== "rack" || exposureIndex < 0 || rackIndex < 0) {
      this.closeJokerSwapWindow();
      return;
    }

    const exposureAsset = joker.image.getData("exposure-asset") as string | undefined;
    const jokerTarget = this.slotFor(replacement);
    const exposureTarget = this.calledBottomExposureTilePosition(exposureIndex);
    const exposureTileSize = this.calledBottomExposureTileSize();

    this.rackOrder.splice(rackIndex, 1, joker.vm.tile_id!);
    this.reindexRackRuntimeSlots();
    joker.zone = "rack";
    replacement.zone = "exposure";
    replacement.image.setData("exposure-asset", exposureAsset).disableInteractive();
    this.calledBottomExposureTiles[exposureIndex] = replacement.image;

    joker.image.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(joker.image, true);
    joker.image.clearTint().setDepth(30);
    replacement.image.clearTint().setDisplaySize(exposureTileSize.width, exposureTileSize.height).setDepth(42);

    this.tweens.killTweensOf(joker.image);
    this.tweens.killTweensOf(replacement.image);
    this.tweens.add({
      targets: replacement.image,
      x: exposureTarget.x,
      y: exposureTarget.y,
      duration: 260,
      ease: "Cubic.Out",
    });
    this.tweens.add({
      targets: joker.image,
      x: jokerTarget.x,
      y: jokerTarget.y,
      duration: 260,
      ease: "Cubic.Out",
    });

    this.playHaptic("tile-discard");
    this.closeJokerSwapWindow();
    this.layoutRackTiles(true);
  }
  */

  private lastOpponentPickTime: number = 0;

  /* OLDCODE
  // Begins a purely visual pause only when the resolved claim tile was never drawn as a discard.
  private handleResolvedClaimPresentation(payload: ResolvedClaimPresentation): void {
    if (this.activeClaimPresentation) {
      this.deferredClaimVisualUpdates.push({ type: "claim", payload });
      return;
    }
    if (!this.layout || payload.tile.tile_id == null || this.isDiscardVisible(payload.tile.tile_id)) return;

    const tile = this.allTiles[payload.tile.tile_id] ?? payload.tile;
    const grid = this.discardGrid();
    const texture = this.gameService.resolve(tile as any, grid.tileWidth);
    if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) return;

    this.activeClaimPresentation = payload;
    const source = this.pickTargetPointForSeat(payload.discardedBy);
    const discardId = Number(payload.tile.tile_id);
    this.addDiscardSlot(discardId);
    const slot = this.discardSlotFor(this.discardSlotIndex(discardId, this.opponentDiscardTiles.length), grid);
    const image = this.add.image(source.x, source.y, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight);
    this.applyTileTextureFilter(image);
    image.setData("discard-id", discardId);
    image.setData("synthetic-claim-discard", true);
    this.discardContainer.add(image);
    this.opponentDiscardTiles.push(image);

    this.tweens.add({
      targets: image,
      x: Math.round(slot.x),
      y: Math.round(slot.y),
      duration: ANIMATION_SPEED,
      ease: "Cubic.Out",
      onComplete: () => {
        if (this.activeClaimPresentation?.key !== payload.key) return;
        this.scrollToBottomDiscard(true);
        this.claimPresentationTimer = this.time.delayedCall(1500, () => this.finishClaimPresentation(payload.key));
      },
    });
  }

  private isDiscardVisible(tileId: number): boolean {
    const numericId = Number(tileId);
    return this.discardSlotOrder.includes(numericId)
      || this.opponentDiscardTiles.some((image) => Number(image.getData("discard-id")) === numericId)
      || this.tileMap.get(numericId)?.zone === "discard";
  }

  private deferClaimVisualUpdate(update: typeof this.deferredClaimVisualUpdates[number]): boolean {
    if (!this.activeClaimPresentation) return false;
    this.deferredClaimVisualUpdates.push(update);
    return true;
  }

  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    this.flushDeferredClaimVisualUpdates();
  }

  private flushDeferredClaimVisualUpdates(): void {
    while (!this.activeClaimPresentation && this.deferredClaimVisualUpdates.length > 0) {
      const update = this.deferredClaimVisualUpdates.shift()!;
      switch (update.type) {
        case "claim": this.handleResolvedClaimPresentation(update.payload); break;
        case "exposures": this.renderExposuresSet(update.payload); break;
        case "discards": this.renderDiscardsSet(update.payload); break;
        case "opponent-discard": this.processOpponentDiscard(update.payload); break;
        case "opponent-pick": this.processOpponentPick(update.payload); break;
        case "mahjong": this.renderMahjongWinCelebration(update.payload); break;
      }
    }
  }

  private resetClaimPresentation(): void {
    this.claimPresentationTimer?.remove(false);
    this.claimPresentationTimer = undefined;
    const tileId = this.activeClaimPresentation?.tile.tile_id;
    this.activeClaimPresentation = undefined;
    this.deferredClaimVisualUpdates = [];
    if (tileId != null) this.removeTileFromDiscardArea(tileId);
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
    private findDiscardImage(tileId: number): Phaser.GameObjects.Image | undefined {
      const numericId = Number(tileId);
      return this.opponentDiscardTiles.find(
        (image) => image.active && Number(image.getData("discard-id")) === numericId
      );
    }
  OLDCODE */
  /* NEWCODE */
  private findDiscardImage(tileId: number): Phaser.GameObjects.Image | undefined {
    const numericId = Number(tileId);
    const opponentImg = this.opponentDiscardTiles.find(
      (image) => image.active && Number(image.getData("discard-id")) === numericId
    );
    if (opponentImg) return opponentImg;
    const runtime = this.tileMap.get(numericId);
    if (runtime && runtime.zone === "discard" && runtime.image && runtime.image.active) {
      return runtime.image;
    }
    return undefined;
  }
  /* NEWCODE */

  private handleResolvedClaimPresentation(payload: ResolvedClaimPresentation): void {
    if (this.activeClaimPresentation) {
      this.deferredClaimVisualUpdates.push({ type: "claim", payload });
      return;
    }
    /* NEWCODE */
    /* OLDCODE
        if (payload.calledBy) {
          this.activeCallPresentationSeat = payload.calledBy;
          this.updateInstructionText();
    
          if (this.callPresentationTimer) {
            clearTimeout(this.callPresentationTimer);
          }
          this.callPresentationTimer = setTimeout(() => {
            if (this.activeCallPresentationSeat === payload.calledBy) {
              this.activeCallPresentationSeat = undefined;
              this.updateInstructionText();
            }
          }, 1800);
        }
    OLDCODE */
    /* NEWCODE */
    if (payload.calledBy) {
      this.activeCallPresentationSeat = payload.calledBy;
      if (this.layout && this.graphics) {
        this.drawTable();
      }
      this.updateInstructionText();

      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
      }
      this.callPresentationTimer = setTimeout(() => {
        if (this.activeCallPresentationSeat === payload.calledBy) {
          this.activeCallPresentationSeat = undefined;
          if (this.layout && this.graphics) {
            this.drawTable();
          }
          this.updateInstructionText();
        }
      }, 1800);
    }
    /* NEWCODE */
    /* NEWCODE */
    if (!this.layout || payload.tile.tile_id == null) return;

    const tileId = Number(payload.tile.tile_id);
    const existingImage = this.findDiscardImage(tileId);

    /* OLDCODE
        if (existingImage) {
          this.tweens.killTweensOf(existingImage);
          const grid = this.discardGrid();
          const slotIndex = this.discardSlotIndex(tileId, this.opponentDiscardTiles.indexOf(existingImage));
          const slot = this.discardSlotFor(slotIndex, grid);
          existingImage.setPosition(slot.x, slot.y);
    
          this.activeClaimPresentation = payload;
          this.triggerClaimRecognitionBeat(payload, existingImage);
          return;
        }
    OLDCODE */
    /* NEWCODE */
    if (existingImage) {
      /* NEWCODE */
      this.animatingDiscardTileIds.delete(tileId);
      /* NEWCODE */
      this.tweens.killTweensOf(existingImage);
      const grid = this.discardGrid();
      const oppIdx = this.opponentDiscardTiles.indexOf(existingImage);
      const fallbackIdx = oppIdx >= 0 ? oppIdx : Math.max(0, this.discardSlotOrder.length - 1);
      const slotIndex = this.discardSlotIndex(tileId, fallbackIdx);
      const slot = this.discardSlotFor(slotIndex, grid);

      this.activeClaimPresentation = payload;

      const dist = Phaser.Math.Distance.Between(existingImage.x, existingImage.y, slot.x, slot.y);
      if (dist > 10) {
        /* NEWCODE */
        this.claimPresentationTimer?.remove(false);
        this.claimPresentationTimer = this.time.delayedCall(
          CLAIM_DISCARD_FLIGHT_MS + CLAIM_RECOGNITION_BEAT_MS + 350,
          () => this.finishClaimPresentation(payload.key)
        );
        /* NEWCODE */
        existingImage.setDisplaySize(grid.tileWidth, grid.tileHeight);
        this.tweens.add({
          targets: existingImage,
          x: Math.round(slot.x),
          y: Math.round(slot.y),
          duration: CLAIM_DISCARD_FLIGHT_MS,
          ease: "Cubic.Out",
          onComplete: () => {
            if (this.activeClaimPresentation?.key !== payload.key) return;
            this.triggerClaimRecognitionBeat(payload, existingImage);
          },
        });
      } else {
        existingImage.setPosition(slot.x, slot.y);
        this.triggerClaimRecognitionBeat(payload, existingImage);
      }
      return;
    }
    /* NEWCODE */

    const tile = this.allTiles[tileId] ?? payload.tile;
    const grid = this.discardGrid();
    const texture = this.gameService.resolve(tile as any, grid.tileWidth);
    if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
      return;
    }

    this.activeClaimPresentation = payload;
    /* NEWCODE */
    this.claimPresentationTimer?.remove(false);
    this.claimPresentationTimer = this.time.delayedCall(
      CLAIM_DISCARD_FLIGHT_MS + CLAIM_RECOGNITION_BEAT_MS + 350,
      () => this.finishClaimPresentation(payload.key)
    );
    /* NEWCODE */
    const source = this.pickTargetPointForSeat(payload.discardedBy);
    this.addDiscardSlot(tileId);
    const slot = this.discardSlotFor(this.discardSlotIndex(tileId, this.opponentDiscardTiles.length), grid);
    const image = this.add.image(source.x, source.y, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight);
    /* OLDCODE
    this.applyTileTextureFilter(image);
    image.setData("discard-id", tileId);
    image.setData("synthetic-claim-discard", true);
    this.discardContainer.add(image);
    this.opponentDiscardTiles.push(image);
    OLDCODE */
    /* NEWCODE */
    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", tileId);
    image.setData("synthetic-claim-discard", true);
    this.discardContainer.add(image);
    this.opponentDiscardTiles.push(image);
    /* NEWCODE */

    this.tweens.add({
      targets: image,
      x: Math.round(slot.x),
      y: Math.round(slot.y),
      duration: CLAIM_DISCARD_FLIGHT_MS,
      ease: "Cubic.Out",
      onComplete: () => {
        if (this.activeClaimPresentation?.key !== payload.key) return;
        this.triggerClaimRecognitionBeat(payload, image);
      },
    });
  }

  private triggerClaimRecognitionBeat(payload: ResolvedClaimPresentation, image: Phaser.GameObjects.Image): void {
    this.playSfx("call");
    this.scrollToBottomDiscard(true);

    if (image.active) {
      this.tweens.add({
        targets: image,
        scale: image.scaleX * 1.12,
        duration: Math.min(180, Math.round(CLAIM_RECOGNITION_BEAT_MS / 2)),
        yoyo: true,
        ease: "Sine.InOut",
      });
    }

    /* NEWCODE */
    this.claimPresentationTimer?.remove(false);
    /* NEWCODE */
    this.claimPresentationTimer = this.time.delayedCall(
      CLAIM_RECOGNITION_BEAT_MS,
      () => this.finishClaimPresentation(payload.key)
    );
  }

  private isDiscardVisible(tileId: number): boolean {
    const numericId = Number(tileId);
    return this.discardSlotOrder.includes(numericId)
      || this.opponentDiscardTiles.some((image) => Number(image.getData("discard-id")) === numericId)
      || this.tileMap.get(numericId)?.zone === "discard";
  }

  private deferClaimVisualUpdate(update: typeof this.deferredClaimVisualUpdates[number]): boolean {
    if (!this.activeClaimPresentation) return false;
    this.deferredClaimVisualUpdates.push(update);
    return true;
  }

  /* OLDCODE
  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    this.processNextDeferredVisualUpdate();
  }
  OLDCODE */
  /* NEWCODE */
  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    // Clear discarded tile visual when claim presentation completes
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.processNextDeferredVisualUpdate();
  }
  /* NEWCODE */

  private coalesceDeferredQueue(): void {
    if (this.deferredClaimVisualUpdates.length <= 1) return;
    let lastExposuresIndex = -1;
    let lastDiscardsIndex = -1;
    for (let i = this.deferredClaimVisualUpdates.length - 1; i >= 0; i--) {
      const type = this.deferredClaimVisualUpdates[i].type;
      if (type === "exposures" && lastExposuresIndex === -1) {
        lastExposuresIndex = i;
      }
      if (type === "discards" && lastDiscardsIndex === -1) {
        lastDiscardsIndex = i;
      }
    }
    this.deferredClaimVisualUpdates = this.deferredClaimVisualUpdates.filter((item, index) => {
      if (item.type === "exposures" && index !== lastExposuresIndex) return false;
      if (item.type === "discards" && index !== lastDiscardsIndex) return false;
      return true;
    });
  }

  private processNextDeferredVisualUpdate(): void {
    if (this.activeClaimPresentation || this.isProcessingVisualQueue) return;
    if (this.deferredClaimVisualUpdates.length === 0) return;

    this.coalesceDeferredQueue();
    if (this.deferredClaimVisualUpdates.length === 0) return;

    const nextUpdate = this.deferredClaimVisualUpdates.shift();
    if (!nextUpdate) return;

    this.isProcessingVisualQueue = true;
    let stepDelayMs = 0;

    try {
      switch (nextUpdate.type) {
        case "claim":
          this.isProcessingVisualQueue = false;
          this.handleResolvedClaimPresentation(nextUpdate.payload);
          return;
        case "exposures":
          this.renderExposuresSet(nextUpdate.payload);
          stepDelayMs = CLAIM_TRANSFER_FLIGHT_MS;
          break;
        case "discards":
          this.renderDiscardsSet(nextUpdate.payload);
          stepDelayMs = CLAIM_DISCARD_FLIGHT_MS;
          break;
        case "opponent-discard":
          this.processOpponentDiscard(nextUpdate.payload);
          stepDelayMs = CLAIM_DISCARD_FLIGHT_MS;
          break;
        case "opponent-pick":
          this.processOpponentPick(nextUpdate.payload);
          stepDelayMs = 160;
          break;
        case "mahjong":
          this.renderMahjongWinCelebration(nextUpdate.payload);
          stepDelayMs = 400;
          break;
      }
    } catch (err) {
      console.error("[PhaserScene] Error processing queued visual update:", err);
      stepDelayMs = 0;
    }

    if (this.deferredClaimVisualUpdates.length > 2) {
      stepDelayMs = Math.min(stepDelayMs, 120);
    }

    if (stepDelayMs > 0 && this.time) {
      this.queueStepTimer = this.time.delayedCall(stepDelayMs, () => {
        this.isProcessingVisualQueue = false;
        this.processNextDeferredVisualUpdate();
      });
    } else {
      this.isProcessingVisualQueue = false;
      this.processNextDeferredVisualUpdate();
    }
  }

  private resetClaimPresentation(): void {
    this.claimPresentationTimer?.remove(false);
    this.claimPresentationTimer = undefined;
    this.queueStepTimer?.remove(false);
    this.queueStepTimer = undefined;
    this.isProcessingVisualQueue = false;
    const tileId = this.activeClaimPresentation?.tile.tile_id;
    this.activeClaimPresentation = undefined;
    this.deferredClaimVisualUpdates = [];
    if (tileId != null) this.removeTileFromDiscardArea(tileId);
    /* NEWCODE */
    /* OLDCODE
        this.callPresentationTimer?.remove(false);
        this.callPresentationTimer = undefined;
        this.activeCallPresentationSeat = undefined;
    OLDCODE */
    /* NEWCODE */
    if (this.callPresentationTimer) {
      clearTimeout(this.callPresentationTimer);
      this.callPresentationTimer = undefined;
    }
    this.activeCallPresentationSeat = undefined;
    /* NEWCODE */
    /* NEWCODE */
  }
  /* NEWCODE */

  private handleOpponentPick(payload: { seat: TableSeat }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-pick", payload })) return;
    this.processOpponentPick(payload);
  }

  /* OLDCODE
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
  OLDCODE */
  /* NEWCODE */
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
  /* NEWCODE */

  /* OLDCODE
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    if (timeSincePick < 500) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, 500 - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  // Delay opponent discard until the pick animation completely finishes
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  // Delay opponent discard flight animation until pick completes, but show visual immediately
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    // Display enlarged visual of opponent's discarded tile immediately at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Delay opponent discard until both pick animation and any active opponent Joker flip complete
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;

    if (this.isOpponentJokerExchangeBusy()) {
      this.opponentDiscardWaitTimer?.remove(false);
      this.opponentDiscardWaitTimer = this.time.delayedCall(120, () => {
        this.opponentDiscardWaitTimer = undefined;
        this.handleOpponentDiscard(payload);
      });
      return;
    }

    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      this.opponentDiscardWaitTimer?.remove(false);
      this.opponentDiscardWaitTimer = this.time.delayedCall(pickDuration - timeSincePick, () => {
        this.opponentDiscardWaitTimer = undefined;
        this.handleOpponentDiscard(payload);
      });
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  /* NEWCODE */
  /* NEWCODE */
  /* NEWCODE */

  // OLDCODE
  /*
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();

    const { from_tile_id, joker_tile_id, from_seat, to_seat } = payload;
    
    const jokerTile = this.tileMap.get(joker_tile_id);
    if (jokerTile) {
       jokerTile.zone = "rack";
       if (to_seat === "bottom") {
           const index = this.calledBottomExposureTiles.indexOf(jokerTile.image);
           if (index !== -1) {
               this.calledBottomExposureTiles.splice(index, 1);
           }
       }
    }
    let oldJokerPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let jokerKey = "tiles";
    let jokerFrame = "1-bam";
    
    if (jokerTile && jokerTile.image && jokerTile.image.active) {
       oldJokerPos = { x: jokerTile.image.x, y: jokerTile.image.y, scale: jokerTile.image.scaleX };
       jokerKey = (jokerTile.image.texture as any)?.key || jokerKey;
       jokerFrame = jokerTile.image.frame?.name || jokerFrame;
    } else {
       let found = false;
       if (to_seat && to_seat !== "bottom") {
           const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
           if (opponentImages) {
               const jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
               if (jokerImg && jokerImg.active) {
                  oldJokerPos = { x: jokerImg.x, y: jokerImg.y, scale: jokerImg.scaleX };
                  jokerKey = (jokerImg.texture as any)?.key || jokerKey;
                  jokerFrame = jokerImg.frame?.name || jokerFrame;
                  jokerImg.setAlpha(0);
                  found = true;
               }
           }
           if (!found) {
               const rect = (this.layout as any)[`${to_seat}Exposure`];
               if (rect) {
                   oldJokerPos = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, scale: 0.5 };
               }
           }
       }
       const fullTile = this.allTiles[joker_tile_id];
       if (fullTile) {
           const texture = this.gameService.resolve(fullTile as any, 50);
           if (texture) { jokerKey = texture.atlasKey; jokerFrame = texture.frameKey; }
       }
    }

    const naturalTile = this.tileMap.get(from_tile_id);
    if (naturalTile && to_seat === "bottom") naturalTile.zone = "exposure";
    let oldNaturalPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let naturalKey = "tiles";
    let naturalFrame = "1-bam";
    
    if (naturalTile && naturalTile.image && naturalTile.image.active && from_seat === "bottom") {
       oldNaturalPos = { x: naturalTile.image.x, y: naturalTile.image.y, scale: naturalTile.image.scaleX };
       naturalKey = (naturalTile.image.texture as any)?.key || naturalKey;
       naturalFrame = naturalTile.image.frame?.name || naturalFrame;
    } else {
       if (from_seat) {
          const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
          oldNaturalPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
       }
       const fullTile = this.allTiles[from_tile_id];
       if (fullTile) {
           const texture = this.gameService.resolve(fullTile as any, 50);
           if (texture) { naturalKey = texture.atlasKey; naturalFrame = texture.frameKey; }
       }
    }

    const naturalClone = this.add.image(oldNaturalPos.x, oldNaturalPos.y, naturalKey, naturalFrame)
      .setScale(oldNaturalPos.scale).setDepth(150);
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);

    if (naturalTile && naturalTile.image && naturalTile.image.active) naturalTile.image.setAlpha(0);
    if (jokerTile && jokerTile.image && jokerTile.image.active) jokerTile.image.setAlpha(0);

    setTimeout(() => {
      if (!this.sys || !this.layout) return;

      let newNaturalPos = { ...oldJokerPos };
      if (to_seat === "bottom") {
          const newNaturalTile = this.tileMap.get(from_tile_id);
          if (newNaturalTile && newNaturalTile.image && newNaturalTile.image.active) {
             newNaturalPos = { x: newNaturalTile.image.x, y: newNaturalTile.image.y, scale: newNaturalTile.image.scaleX };
             newNaturalTile.image.setAlpha(0);
          }
      }

      let newJokerPos = { ...oldNaturalPos };
      if (from_seat === "bottom") {
          const newJokerTile = this.tileMap.get(joker_tile_id);
          if (newJokerTile && newJokerTile.image && newJokerTile.image.active) {
             newJokerPos = { x: newJokerTile.image.x, y: newJokerTile.image.y, scale: newJokerTile.image.scaleX };
             newJokerTile.image.setAlpha(0);
          } else {
             newJokerPos = { x: this.layout.bottomRack.x + this.layout.bottomRack.width / 2, y: this.layout.bottomRack.y + this.layout.bottomRack.height / 2, scale: 1 };
          }
      } else {
         if (from_seat) {
            const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
            newJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
         }
      }

      this.animationManager.animateJokerExchange(
        jokerClone,
        naturalClone,
        newJokerPos,
        newNaturalPos,
        260,
        () => {
          const finalNaturalTile = this.tileMap.get(from_tile_id);
          if (finalNaturalTile && finalNaturalTile.image && finalNaturalTile.image.active) {
            finalNaturalTile.image.setAlpha(1);
          }
          const finalJokerTile = this.tileMap.get(joker_tile_id);
          if (finalJokerTile && finalJokerTile.image && finalJokerTile.image.active) {
            finalJokerTile.image.setAlpha(1);
          }
          if (to_seat && to_seat !== "bottom") {
             const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
             if (opponentImages) {
                 const jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
                 if (jokerImg && jokerImg.active) jokerImg.setAlpha(1);
             }
          }
        }
      );
    }, 50);
  }
  */
  /* OLDCODE
  private handleJokerExchange(payload: any): void {
  OLDCODE */
  /* NEWCODE */
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    // Keep real user's bottom-seat Joker swap 100% isolated and untouched
    if (payload.from_seat === "bottom") {
      this.handleLocalBottomJokerExchange(payload);
      return;
    }

    this.enqueueOpponentJokerExchange(payload);
  }

  private isOpponentJokerExchangeBusy(): boolean {
    return this.isOpponentJokerExchangeAnimating || this.opponentJokerExchangeQueue.length > 0;
  }

  private resetOpponentJokerExchangeState(): void {
    this.opponentJokerPickWaitTimer?.remove(false);
    this.opponentJokerPickWaitTimer = undefined;
    this.opponentDiscardWaitTimer?.remove(false);
    this.opponentDiscardWaitTimer = undefined;
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.activeOpponentJokerCleanup?.();
    this.activeOpponentJokerCleanup = undefined;
    this.opponentJokerExchangeQueue = [];
    this.isOpponentJokerExchangeAnimating = false;
    this.pendingPostJokerExposures = undefined;
    this.recentExchangeNaturalTileIds.clear();
    /* NEWCODE */
    this.clearJokerSwapLock();
    /* NEWCODE */
  }

  private enqueueOpponentJokerExchange(payload: any): void {
    const numFromTileId = Number(payload.from_tile_id);
    if (Number.isFinite(numFromTileId)) {
      this.recentExchangeNaturalTileIds.add(numFromTileId);
      this.calledOpponentExposureTileIds.add(numFromTileId);
    }

    this.opponentJokerExchangeQueue.push(payload);
    if (!this.isOpponentJokerExchangeAnimating) {
      this.processNextOpponentJokerExchange();
    }
  }

  private processNextOpponentJokerExchange(): void {
    if (this.isOpponentJokerExchangeAnimating) return;
    if (this.opponentJokerExchangeQueue.length === 0) {
      if (this.pendingPostJokerExposures) {
        const pending = this.pendingPostJokerExposures;
        this.pendingPostJokerExposures = undefined;
        this.renderExposuresSet(pending);
      }
      return;
    }

    // Wait briefly if the bot's wall pick animation is still finishing
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      this.opponentJokerPickWaitTimer?.remove(false);
      this.opponentJokerPickWaitTimer = this.time.delayedCall(pickDuration - timeSincePick, () => {
        this.opponentJokerPickWaitTimer = undefined;
        this.processNextOpponentJokerExchange();
      });
      return;
    }

    const payload = this.opponentJokerExchangeQueue.shift();
    if (!payload) return;

    this.playOpponentJokerExchange(payload, this.opponentJokerExchangeQueue.length > 0);
  }

  private findTargetExposureImageForExchange(
    toSeat: TableSeat,
    jokerTileId: number,
    fromTileId: number,
    exposureIndex?: number,
  ): Phaser.GameObjects.Image | undefined {
    const list = toSeat === "bottom"
      ? this.calledBottomExposureTiles
      : this.calledOpponentExposureTiles[toSeat as Exclude<TableSeat, "bottom">];

    if (!list || list.length === 0) return undefined;

    const active = list.filter((img) => img && img.active);

    // 1. Prefer exact Joker tile match (if pre-update exposure sprite is still present)
    const byJoker = active.find((img) => Number(img.getData("joker-tile-id")) === jokerTileId);
    if (byJoker) return byJoker;

    // 2. Otherwise match the newly placed natural tile in the target exposure meld
    const byNaturalInMeld = active.find(
      (img) =>
        Number(img.getData("tile-id")) === fromTileId &&
        (exposureIndex == null || Number(img.getData("meld-index")) === Number(exposureIndex)),
    );
    if (byNaturalInMeld) return byNaturalInMeld;

    return active.find((img) => Number(img.getData("tile-id")) === fromTileId);
  }

  private resolveSafeTileTexture(tileId: number, targetWidth: number, isJokerFallback: boolean): { atlasKey: string; frameKey: string } {
    let tileDto: any = this.allTiles[tileId];
    if (!tileDto && isJokerFallback) {
      tileDto = Object.values(this.allTiles).find((t: any) => t?.id != null && this.isJoker(t.id));
    }

    if (tileDto) {
      let texture = this.gameService.resolve(tileDto, Math.round(targetWidth));
      if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        texture = this.gameService.resolve(tileDto, 10);
      }
      if (this.textures.exists(texture.atlasKey) && this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        return texture;
      }
    }

    return { atlasKey: "tiles", frameKey: isJokerFallback ? "joker_1.png" : "bam_1.png" };
  }

  private playOpponentJokerExchange(payload: any, fastMode: boolean): void {
    if (!this.layout) return;

    const fromSeat = payload.from_seat as TableSeat | undefined;
    const toSeat = payload.to_seat as TableSeat | undefined;
    const fromTileId = Number(payload.from_tile_id);
    const jokerTileId = Number(payload.joker_tile_id);
    const exposureIndex = payload.exposure_index != null ? Number(payload.exposure_index) : undefined;

    if (!fromSeat || !toSeat) {
      this.processNextOpponentJokerExchange();
      return;
    }

    this.isOpponentJokerExchangeAnimating = true;
    this.soundManager.playJokerExchange();

    const targetImg = this.findTargetExposureImageForExchange(toSeat, jokerTileId, fromTileId, exposureIndex);
    const defaultSize = toSeat === "bottom"
      ? this.calledBottomExposureTileSize()
      : this.calledOpponentExposureTileSize(toSeat as Exclude<TableSeat, "bottom">);
    const defaultAngle = toSeat === "left" ? -90 : toSeat === "right" ? 90 : 0;
    const rect = this.exposureRectForSeat(toSeat);

    const slotX = targetImg ? targetImg.x : rect.x + rect.width / 2;
    const slotY = targetImg ? targetImg.y : rect.y + rect.height / 2;
    const slotWidth = targetImg ? targetImg.displayWidth : defaultSize.width;
    const slotHeight = targetImg ? targetImg.displayHeight : defaultSize.height;
    const slotAngle = targetImg ? targetImg.angle : defaultAngle;

    if (targetImg) {
      targetImg.setAlpha(0);
    }

    const seatPoint = this.pickTargetPointForSeat(fromSeat);
    const seatTileSize = this.passTileDisplaySize(fromSeat);
    const jokerTexture = this.resolveSafeTileTexture(jokerTileId, slotWidth, true);
    const naturalTexture = this.resolveSafeTileTexture(fromTileId, slotWidth, false);

    this.activeOpponentJokerCleanup = this.animationManager.animateOpponentJokerExchangeFlip({
      slotX,
      slotY,
      slotWidth,
      slotHeight,
      slotAngle,
      seatX: seatPoint.x,
      seatY: seatPoint.y,
      seatTileWidth: seatTileSize.width,
      seatTileHeight: seatTileSize.height,
      jokerAtlasKey: jokerTexture.atlasKey,
      jokerFrameKey: jokerTexture.frameKey,
      naturalAtlasKey: naturalTexture.atlasKey,
      naturalFrameKey: naturalTexture.frameKey,
      fastMode,
      onSettled: () => {
        this.activeOpponentJokerCleanup = undefined;
        const hadPendingExposures = Boolean(this.pendingPostJokerExposures);
        this.isOpponentJokerExchangeAnimating = false;
        this.processNextOpponentJokerExchange();
        if (!hadPendingExposures && targetImg && targetImg.active) {
          targetImg.setAlpha(1);
        }
      },
    });
  }

  private handleLocalBottomJokerExchange(payload: any): void {
    /* NEWCODE */
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();

    /* OLDCODE
    const { from_tile_id, joker_tile_id, from_seat, to_seat } = payload;
    OLDCODE */
    /* NEWCODE */
    const numFromTileId = Number(payload.from_tile_id);
    const numJokerTileId = Number(payload.joker_tile_id);
    const { from_seat, to_seat } = payload;
    const from_tile_id = numFromTileId;
    const joker_tile_id = numJokerTileId;
    /* NEWCODE */

    /* OLDCODE
    let jokerTile = this.tileMap.get(joker_tile_id);
    let oldJokerPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let jokerKey = "tiles";
    let jokerFrame = "1-bam";

    if (jokerTile && jokerTile.image && jokerTile.image.active) {
      oldJokerPos = { x: jokerTile.image.x, y: jokerTile.image.y, scale: jokerTile.image.scaleX };
      jokerKey = (jokerTile.image.texture as any)?.key || jokerKey;
      jokerFrame = jokerTile.image.frame?.name || jokerFrame;
    } else {
      let found = false;
      if (to_seat && to_seat !== "bottom") {
        const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
        if (opponentImages) {
          const jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
          if (jokerImg && jokerImg.active) {
            oldJokerPos = { x: jokerImg.x, y: jokerImg.y, scale: jokerImg.scaleX };
            jokerKey = (jokerImg.texture as any)?.key || jokerKey;
            jokerFrame = jokerImg.frame?.name || jokerFrame;
            jokerImg.setAlpha(0);
            found = true;
          }
        }
        if (!found) {
          const rect = (this.layout as any)[`${to_seat}Exposure`];
          if (rect) {
            oldJokerPos = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, scale: 0.5 };
          }
        }
      }
      const fullTile = this.allTiles[joker_tile_id];
      if (fullTile) {
        const texture = this.gameService.resolve(fullTile as any, 50);
        if (texture) { jokerKey = texture.atlasKey; jokerFrame = texture.frameKey; }
      }
    }
    OLDCODE */
    /* NEWCODE */
    // Determine the source starting position of the exposed Joker.
    // The Joker tile is in to_seat's exposure panel (left, right, top, or bottom).
    let oldJokerPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let jokerKey = "tiles";
    let jokerFrame = "1-bam";
    let foundJokerInExposure = false;

    if (to_seat && to_seat !== "bottom") {
      const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
      if (opponentImages && opponentImages.length > 0) {
        /* OLDCODE
        let jokerImg = opponentImages.find(
          (img: Phaser.GameObjects.Image) => img.active && img.getData("joker-tile-id") === joker_tile_id
        );
        OLDCODE */
        /* NEWCODE */
        let jokerImg = opponentImages.find(
          (img: Phaser.GameObjects.Image) => img.active && Number(img.getData("joker-tile-id")) === numJokerTileId
        );
        /* NEWCODE */
        if (!jokerImg) {
          jokerImg = opponentImages.find(
            (img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled")
          );
        }
        if (jokerImg && jokerImg.active) {
          oldJokerPos = { x: jokerImg.x, y: jokerImg.y, scale: jokerImg.scaleX };
          jokerKey = (jokerImg.texture as any)?.key || jokerKey;
          jokerFrame = jokerImg.frame?.name || jokerFrame;
          jokerImg.setAlpha(0);
          foundJokerInExposure = true;
        }
      }
      if (!foundJokerInExposure) {
        const rect = (this.layout as any)[`${to_seat}Exposure`];
        if (rect) {
          oldJokerPos = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, scale: 0.5 };
        }
      }
    } else if (to_seat === "bottom") {
      /* OLDCODE
      const bottomJokerImg = this.calledBottomExposureTiles.find(
        (img: Phaser.GameObjects.Image) => img.active && img.getData("joker-tile-id") === joker_tile_id
      );
      OLDCODE */
      /* NEWCODE */
      let bottomJokerImg = this.calledBottomExposureTiles.find(
        (img: Phaser.GameObjects.Image) => img.active && Number(img.getData("joker-tile-id")) === numJokerTileId
      );
      if (!bottomJokerImg) {
        bottomJokerImg = this.calledBottomExposureTiles.find(
          (img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled")
        );
      }
      /* NEWCODE */
      if (bottomJokerImg && bottomJokerImg.active) {
        oldJokerPos = { x: bottomJokerImg.x, y: bottomJokerImg.y, scale: bottomJokerImg.scaleX };
        jokerKey = (bottomJokerImg.texture as any)?.key || jokerKey;
        jokerFrame = bottomJokerImg.frame?.name || jokerFrame;
        bottomJokerImg.setAlpha(0);
        foundJokerInExposure = true;
      }
    }

    const fullJokerTile = this.allTiles[joker_tile_id];
    if (fullJokerTile) {
      const texture = this.gameService.resolve(fullJokerTile as any, 50);
      if (texture) {
        jokerKey = texture.atlasKey;
        jokerFrame = texture.frameKey;
      }
    }

    /* OLDCODE
    let jokerTile = this.tileMap.get(joker_tile_id);
    let naturalTile = this.tileMap.get(from_tile_id);
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    let jokerTile = this.tileMap.get(numJokerTileId) ?? this.tileMap.get(String(numJokerTileId));
    let naturalTile = this.tileMap.get(numFromTileId) ?? this.tileMap.get(String(numFromTileId));
    OLDCODE */
    /* NEWCODE */
    let jokerTile = this.tileMap.get(numJokerTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numJokerTileId));
    let naturalTile = this.tileMap.get(numFromTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numFromTileId));
    /* NEWCODE */
    /* NEWCODE */
    let oldNaturalPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let naturalKey = "tiles";
    let naturalFrame = "1-bam";

    if (naturalTile && naturalTile.image && naturalTile.image.active && from_seat === "bottom") {
      oldNaturalPos = { x: naturalTile.image.x, y: naturalTile.image.y, scale: naturalTile.image.scaleX };
      naturalKey = (naturalTile.image.texture as any)?.key || naturalKey;
      naturalFrame = naturalTile.image.frame?.name || naturalFrame;
    } else {
      if (from_seat) {
        const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
        oldNaturalPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
      }
      const fullTile = this.allTiles[from_tile_id];
      if (fullTile) {
        const texture = this.gameService.resolve(fullTile as any, 50);
        if (texture) { naturalKey = texture.atlasKey; naturalFrame = texture.frameKey; }
      }
    }

    // Determine destination position for Joker (entering from_seat)
    /* OLDCODE
    let destJokerPos = { ...oldNaturalPos, scale: 1 };
    if (from_seat === "bottom") {
      const rackIndex = this.rackOrder.indexOf(from_tile_id);
      if (rackIndex !== -1 && this.layout.bottomTileLayout?.slots?.[rackIndex]) {
        const slot = this.layout.bottomTileLayout.slots[rackIndex];
        destJokerPos = { x: slot.x, y: slot.y, scale: 1 };
      } else {
        destJokerPos = { ...oldNaturalPos, scale: 1 };
      }
    } else {
      const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
      destJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    let destJokerPos = { ...oldNaturalPos, scale: 1 };
    if (from_seat === "bottom") {
      let rackIndex = this.rackOrder.indexOf(from_tile_id);
      if (rackIndex === -1 && this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id) {
        rackIndex = this.pendingLocalJokerSwap.rackIndex;
      }
      if (rackIndex === -1) {
        rackIndex = this.rackOrder.indexOf(joker_tile_id);
      }
      if (rackIndex !== -1 && this.layout.bottomTileLayout?.slots?.[rackIndex]) {
        const slot = this.layout.bottomTileLayout.slots[rackIndex];
        destJokerPos = { x: slot.x, y: slot.y, scale: 1 };
      } else {
        destJokerPos = { ...oldNaturalPos, scale: 1 };
      }
    } else {
      const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
      destJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }
    OLDCODE */
    /* OLDCODE
    const swapMode = (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id)
      ? (this.pendingLocalJokerSwap.mode ?? "double-tap")
      : "double-tap";

    let destJokerPos = { ...oldNaturalPos, scale: 1 };
    if (from_seat === "bottom") {
      let rackIndex = this.rackOrder.indexOf(from_tile_id);
      if (rackIndex === -1 && this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id) {
        rackIndex = this.pendingLocalJokerSwap.rackIndex;
      }
      if (rackIndex === -1) {
        rackIndex = this.rackOrder.indexOf(joker_tile_id);
      }
      if (rackIndex !== -1) {
        const slot = this.slotForIndex(rackIndex);
        destJokerPos = { x: slot.x, y: slot.y, scale: 1 };
      } else {
        destJokerPos = { ...oldNaturalPos, scale: 1 };
      }
    } else {
      const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
      destJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const swapMode = (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id)
      ? (this.pendingLocalJokerSwap.mode ?? "double-tap")
      : "double-tap";

    // 1. Update rackOrder FIRST so that slotForIndex calculates against the authoritative final hand layout
    if (from_seat === "bottom") {
      const fromRackIndex = this.rackOrder.indexOf(from_tile_id);
      if (fromRackIndex !== -1) {
        this.rackOrder.splice(fromRackIndex, 1, joker_tile_id);
      } else if (!this.rackOrder.includes(joker_tile_id)) {
        if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, joker_tile_id);
        } else {
          this.rackOrder.push(joker_tile_id);
        }
      }
      this.removeFromRackOrder(from_tile_id);
      this.reindexRackRuntimeSlots();
      this.lastServerOrder = this.rackOrder.join(',');
    }

    // 2. Calculate the exact destination position for Joker on the player's rack
    let destJokerPos = { ...oldNaturalPos, scale: 1 };
    if (from_seat === "bottom") {
      const finalRackIndex = this.rackOrder.indexOf(joker_tile_id);
      if (finalRackIndex !== -1) {
        const slot = this.slotForIndex(finalRackIndex);
        destJokerPos = { x: slot.x, y: slot.y, scale: 1 };
      } else {
        destJokerPos = { ...oldNaturalPos, scale: 1 };
      }
    }
    OLDCODE */
    /* NEWCODE */
    const swapMode = (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerTileId)
      ? (this.pendingLocalJokerSwap.mode ?? "double-tap")
      : "double-tap";

    // 1. Update rackOrder FIRST so that slotForIndex calculates against the authoritative final hand layout
    if (from_seat === "bottom") {
      const fromRackIndex = this.rackOrder.findIndex((id) => Number(id) === numFromTileId);
      if (fromRackIndex !== -1) {
        this.rackOrder.splice(fromRackIndex, 1, numJokerTileId);
      } else if (!this.rackOrder.some((id) => Number(id) === numJokerTileId)) {
        if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numJokerTileId) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, numJokerTileId);
        } else {
          this.rackOrder.push(numJokerTileId);
        }
      }
      this.removeFromRackOrder(numFromTileId);
      this.reindexRackRuntimeSlots();
      this.lastServerOrder = this.rackOrder.join(',');
    }

    // 2. Calculate the exact destination position for Joker on the player's rack
    let destJokerPos = { ...oldNaturalPos, scale: 1 };
    if (from_seat === "bottom") {
      const finalRackIndex = this.rackOrder.findIndex((id) => Number(id) === numJokerTileId);
      if (finalRackIndex !== -1) {
        const slot = this.slotForIndex(finalRackIndex);
        destJokerPos = { x: slot.x, y: slot.y, scale: 1 };
      } else {
        destJokerPos = { ...oldNaturalPos, scale: 1 };
      }
    }
    /* NEWCODE */ else {
      const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
      destJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }
    /* NEWCODE */
    /* NEWCODE */

    /* OLDCODE
    // Determine destination position for Natural tile (entering to_seat exposure)
    let destNaturalPos = { ...oldJokerPos };
    if (to_seat === "bottom") {
      destNaturalPos = { ...oldJokerPos, scale: oldJokerPos.scale };
    } else {
      const targetPoint = this.pickTargetPointForSeat(to_seat as TableSeat);
      destNaturalPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }
    OLDCODE */
    /* NEWCODE */
    // Determine destination position for Natural tile (entering to_seat exposure)
    // The natural tile must land directly where the Joker was in the exposure area
    const destNaturalPos = { ...oldJokerPos, scale: oldJokerPos.scale };
    /* NEWCODE */

    let exposureAsset: string | undefined;
    let exposureIndex = -1;
    /* NEWCODE */
    let exposureMeldIndex = 0;
    /* NEWCODE */

    if (to_seat === "bottom" && jokerTile && jokerTile.image) {
      exposureAsset = jokerTile.image.getData("exposure-asset") as string | undefined;
      exposureIndex = this.calledBottomExposureTiles.indexOf(jokerTile.image);
      /* NEWCODE */
      exposureMeldIndex = jokerTile.image.getData("meld-index") ?? 0;
      /* NEWCODE */
    }

    /* NEWCODE */
    // Immediately update latestExposures.bottom so isTileInAnyExposure does not falsely flag the Joker
    if (to_seat === "bottom" && this.latestExposures?.bottom) {
      for (const meld of this.latestExposures.bottom) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numJokerTileId) {
          meld.tile = { ...this.allTiles[numFromTileId], tile_id: numFromTileId };
        }
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (let i = 0; i < tiles.length; i++) {
            if (tiles[i] && Number(tiles[i].tile_id) === numJokerTileId) {
              tiles[i] = { ...this.allTiles[numFromTileId], tile_id: numFromTileId };
            }
          }
        }
      }
    }
    /* NEWCODE */

    /* OLDCODE
    if (from_seat === "bottom") {
      // Joker is entering bottom player's rack
      const rackIndex = this.rackOrder.indexOf(from_tile_id);
      if (rackIndex !== -1) {
        this.rackOrder.splice(rackIndex, 1, joker_tile_id);
      } else if (!this.rackOrder.includes(joker_tile_id)) {
        this.rackOrder.push(joker_tile_id);
      }
      this.removeFromRackOrder(from_tile_id);
      this.reindexRackRuntimeSlots();
    OLDCODE */
    /* OLDCODE
    if (from_seat === "bottom") {
      // Joker is entering bottom player's rack
      const rackIndex = this.rackOrder.indexOf(from_tile_id);
      if (rackIndex !== -1) {
        this.rackOrder.splice(rackIndex, 1, joker_tile_id);
      } else if (!this.rackOrder.includes(joker_tile_id)) {
        if (this.pendingLocalJokerSwap && this.pendingLocalJokerSwap.jokerTileId === joker_tile_id) {
          const safeIdx = Phaser.Math.Clamp(this.pendingLocalJokerSwap.rackIndex, 0, this.rackOrder.length);
          this.rackOrder.splice(safeIdx, 0, joker_tile_id);
        } else {
          this.rackOrder.push(joker_tile_id);
        }
      }
      this.removeFromRackOrder(from_tile_id);
      this.reindexRackRuntimeSlots();
      this.lastServerOrder = this.rackOrder.join(',');

      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      const tileHeight = Math.round(this.layout.bottomTileLayout.height);

      if (!jokerTile) {
        const fullTile = this.allTiles[joker_tile_id];
        if (fullTile) {
          const texture = this.gameService.resolve(fullTile as any, tileWidth);
          const image = this.add.image(destJokerPos.x, destJokerPos.y, texture.atlasKey, texture.frameKey);
          image.setOrigin(0.5);
          image.setDisplaySize(tileWidth, tileHeight);
          jokerTile = {
            vm: { ...fullTile, id: (fullTile as any).id ?? joker_tile_id, tile_id: joker_tile_id } as any,
            image,
            zone: "rack",
            selected: false,
            isDragging: false,
            slotIndex: this.rackOrder.indexOf(joker_tile_id),
          };
          this.tileMap.set(joker_tile_id, jokerTile);
        }
      }

      if (jokerTile) {
        if (!jokerTile.vm.tile_id) {
          (jokerTile.vm as any).tile_id = joker_tile_id;
        }
        jokerTile.zone = "rack";
        jokerTile.selected = false;
        jokerTile.isDragging = false;
        jokerTile.image.clearTint();
        jokerTile.image.setData("joker-swap-enabled", false);
        jokerTile.image.setData("exposure-asset", undefined);
        jokerTile.image.setData("joker-tile-id", undefined);
        jokerTile.image.setData("joker-seat", undefined);
        jokerTile.image.off("pointerup");
        jokerTile.image.setDepth(30);
        jokerTile.image.setDisplaySize(tileWidth, tileHeight);
        this.applyTileTextureFilter(jokerTile.image, true);
        jokerTile.image.removeAllListeners();
        this.registerTileInput(jokerTile);
      }
    }
    OLDCODE */
    /* NEWCODE */
    if (from_seat === "bottom") {
      const tileWidth = Math.round(this.layout.bottomTileLayout.width);
      const tileHeight = Math.round(this.layout.bottomTileLayout.height);

      if (!jokerTile) {
        const fullTile = this.allTiles[joker_tile_id];
        if (fullTile) {
          const texture = this.gameService.resolve(fullTile as any, tileWidth);
          const image = this.add.image(destJokerPos.x, destJokerPos.y, texture.atlasKey, texture.frameKey);
          image.setOrigin(0.5);
          image.setDisplaySize(tileWidth, tileHeight);
          image.setAlpha(0); // keep hidden until exchange animation completes
          jokerTile = {
            vm: { ...fullTile, id: (fullTile as any).id ?? joker_tile_id, tile_id: joker_tile_id } as any,
            image,
            zone: "rack",
            selected: false,
            isDragging: false,
            slotIndex: this.rackOrder.indexOf(joker_tile_id),
          };
          this.tileMap.set(joker_tile_id, jokerTile);
        }
      }

      if (jokerTile) {
        if (!jokerTile.vm.tile_id) {
          (jokerTile.vm as any).tile_id = joker_tile_id;
        }
        jokerTile.zone = "rack";
        jokerTile.selected = false;
        jokerTile.isDragging = false;
        jokerTile.image.setPosition(destJokerPos.x, destJokerPos.y);
        jokerTile.image.setAlpha(0); // keep hidden during flight animation
        jokerTile.image.clearTint();
        jokerTile.image.setData("joker-swap-enabled", false);
        jokerTile.image.setData("exposure-asset", undefined);
        jokerTile.image.setData("joker-tile-id", undefined);
        jokerTile.image.setData("joker-seat", undefined);
        jokerTile.image.off("pointerup");
        jokerTile.image.setDepth(30);
        jokerTile.image.setDisplaySize(tileWidth, tileHeight);
        this.applyTileTextureFilter(jokerTile.image, true);
        jokerTile.image.removeAllListeners();
        this.registerTileInput(jokerTile);
      }
    }
    /* NEWCODE */

    if (to_seat === "bottom") {
      // Natural tile is entering bottom player's exposure
      if (naturalTile) {
        naturalTile.zone = "exposure";
        naturalTile.selected = false;
        naturalTile.isDragging = false;
        this.selectedIds.delete(from_tile_id);
        naturalTile.image.clearTint();
        /* OLDCODE
        this.removeTileTextureFilter(naturalTile.image);
        OLDCODE */
        /* OLDCODE
        // Keep shadow on exposure tiles
        this.applyTileTextureFilter(naturalTile.image, true);
        OLDCODE */
        /* NEWCODE */
        // Remove shadow when tile moves to exposure (shadow only shown in rack)
        this.removeTileTextureFilter(naturalTile.image);
        /* NEWCODE */
        naturalTile.image.disableInteractive();
        naturalTile.image.setDepth(42);
        if (exposureAsset) {
          naturalTile.image.setData("exposure-asset", exposureAsset);
        }
        /* NEWCODE */
        naturalTile.image.setData("meld-index", exposureMeldIndex);
        /* NEWCODE */
        const exposureTileSize = this.calledBottomExposureTileSize();
        naturalTile.image.setDisplaySize(exposureTileSize.width, exposureTileSize.height);

        if (exposureIndex !== -1) {
          this.calledBottomExposureTiles[exposureIndex] = naturalTile.image;
        } else {
          if (jokerTile) {
            const idx = this.calledBottomExposureTiles.indexOf(jokerTile.image);
            if (idx !== -1) {
              this.calledBottomExposureTiles[idx] = naturalTile.image;
            } else if (!this.calledBottomExposureTiles.includes(naturalTile.image)) {
              this.calledBottomExposureTiles.push(naturalTile.image);
            }
          } else if (!this.calledBottomExposureTiles.includes(naturalTile.image)) {
            this.calledBottomExposureTiles.push(naturalTile.image);
          }
        }
      }
    }

    /* NEWCODE */
    if (to_seat !== "bottom" && from_seat === "bottom") {
      // Natural tile left bottom player's rack and moved to an opponent exposure
      if (naturalTile) {
        naturalTile.zone = "exposure";
        this.selectedIds.delete(from_tile_id);
        if (naturalTile.image && naturalTile.image.active) {
          naturalTile.image.destroy();
        }
        this.tileMap.delete(from_tile_id);
      }
    }
    /* NEWCODE */

    const naturalClone = this.add.image(oldNaturalPos.x, oldNaturalPos.y, naturalKey, naturalFrame)
      .setScale(oldNaturalPos.scale).setDepth(150);
    /* OLDCODE
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);
    OLDCODE */
    /* NEWCODE */
    const jokerClone = this.add.image(oldJokerPos.x, oldJokerPos.y, jokerKey, jokerFrame)
      .setScale(oldJokerPos.scale).setDepth(150);

    // Match jokerClone start and end scales to the actual tile sizes on screen (works for 1x/2x atlases and all devices)
    if (jokerClone.width > 0) {
      if (to_seat === "bottom" && foundJokerInExposure) {
        const exposureTileWidth = this.calledBottomExposureTileSize().width;
        jokerClone.setScale(exposureTileWidth / jokerClone.width);
      }
      if (from_seat === "bottom") {
        const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
        destJokerPos = {
          x: destJokerPos.x,
          y: destJokerPos.y,
          scale: rackTileWidth / jokerClone.width,
        };
      }
    }
    /* NEWCODE */

    if (naturalTile && naturalTile.image && naturalTile.image.active) naturalTile.image.setAlpha(0);
    if (jokerTile && jokerTile.image && jokerTile.image.active) jokerTile.image.setAlpha(0);

    setTimeout(() => {
      if (!this.sys || !this.layout) return;

      /* OLDCODE
      this.animationManager.animateJokerExchange(
        jokerClone,
        naturalClone,
        destJokerPos,
        destNaturalPos,
        260,
        () => {
      OLDCODE */
      /* NEWCODE */
      this.animationManager.animateJokerExchange(
        jokerClone,
        naturalClone,
        destJokerPos,
        destNaturalPos,
        260,
        () => {
          /* NEWCODE */
          if (naturalTile && naturalTile.image && naturalTile.image.active && to_seat === "bottom") {
            naturalTile.image.setPosition(destNaturalPos.x, destNaturalPos.y);
            naturalTile.image.setAlpha(1);
          }
          if (jokerTile && jokerTile.image && jokerTile.image.active) {
            jokerTile.image.setPosition(destJokerPos.x, destJokerPos.y);
            jokerTile.image.setAlpha(1);
          }
          /* OLDCODE
          if (to_seat && to_seat !== "bottom") {
            const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
            if (opponentImages) {
              const jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
              if (jokerImg && jokerImg.active) jokerImg.setAlpha(1);
            }
          }
          OLDCODE */
          /* OLDCODE
          if (to_seat && to_seat !== "bottom") {
            const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
            if (opponentImages) {
              const jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
              if (jokerImg && jokerImg.active) {
                // Update exposure slot to display the new natural tile
                jokerImg.setTexture(naturalKey, naturalFrame);
                jokerImg.setData("joker-tile-id", undefined);
                jokerImg.setData("joker-swap-enabled", false);
                jokerImg.disableInteractive();
                jokerImg.setAlpha(1);
              }
            }
          }
          OLDCODE */
          /* NEWCODE */
          if (to_seat && to_seat !== "bottom") {
            const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
            if (opponentImages) {
              let jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
              if (!jokerImg) {
                jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled"));
              }
              if (jokerImg && jokerImg.active) {
                // Update exposure slot to display the new natural tile
                jokerImg.setTexture(naturalKey, naturalFrame);
                jokerImg.setData("joker-tile-id", undefined);
                jokerImg.setData("joker-swap-enabled", false);
                jokerImg.disableInteractive();
                jokerImg.setAlpha(1);
              }
            }
          }
          /* NEWCODE */
          /* OLDCODE
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.pendingLocalJokerSwap = undefined;
          }
          OLDCODE */
          /* NEWCODE */
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.clearJokerSwapLock();
          }
          /* NEWCODE */
          if (to_seat === "bottom") {
            this.layoutCalledBottomExposureTiles();
          }
          /* NEWCODE */
        },
        swapMode
      );
    }, 50);
  }

  private processOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    /* OLDCODE
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    OLDCODE */
    if (this.tablePhase === GamePhaseEnum.PASSING || !this.layout) return;

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(payload.tile as any);

    /* NEWCODE */
    // Display enlarged visual of opponent's discarded tile at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
    /* NEWCODE */

    /* OLDCODE
        this.pendingTileCallOffer = undefined;
        this.closeTileCallWindow();
    OLDCODE */
    /* NEWCODE */
    this.pendingTileCallOffer = undefined;
    this.closeTileCallWindow();
    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }
    /* NEWCODE */

    const grid = this.discardGrid();
    const texture = this.gameService.resolve(payload.tile, grid.tileWidth);
    if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
      return;
    }

    const targetPoint = this.pickTargetPointForSeat(payload.seat);
    const reverseVisual = payload.tile.tile_id != null
      && this.pendingReverseCallVisual?.tileId === Number(payload.tile.tile_id)
      ? this.pendingReverseCallVisual
      : undefined;
    const sourceX = reverseVisual?.x ?? targetPoint.x;
    const sourceY = reverseVisual?.y ?? targetPoint.y;
    // tile_id is the physical tile identity shared by the discard rack and
    // exposure meld. `id` is a different game-tile record identifier and
    // must never be used for discard visual lookup/removal.
    const discardId = payload.tile.tile_id ?? (9999000 + ++this.demoDiscardSequence);

    this.addDiscardSlot(discardId);
    const discardSlot = this.discardSlotFor(
      this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
      grid,
    );
    const targetX = discardSlot.x;
    const targetY = discardSlot.y;
    const image = this.add
      .image(sourceX, sourceY, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight);

    /* OLDCODE
    this.applyTileTextureFilter(image);
    image.setData("discard-id", discardId);
    this.discardContainer.add(image);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);
    OLDCODE */
    /* NEWCODE */
    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", discardId);
    this.discardContainer.add(image);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);
    /* NEWCODE */
    if (reverseVisual) this.pendingReverseCallVisual = undefined;

    /* OLDCODE
    this.tweens.add({
      targets: image,
      x: Math.round(targetX),
      y: Math.round(targetY),
      duration: CLAIM_DISCARD_FLIGHT_MS,
      ease: "Cubic.Out",
    });

    setTimeout(() => {
      this.scrollToBottomDiscard(true);
    }, CLAIM_DISCARD_FLIGHT_MS);
    OLDCODE */
    /* NEWCODE */
    // Flight duration matches the active bot animation speed
    const flightDuration = this.animationDuration;
    this.tweens.add({
      targets: image,
      x: Math.round(targetX),
      y: Math.round(targetY),
      duration: flightDuration,
      ease: "Cubic.Out",
    });

    /* OLDCODE
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
    }, flightDuration);
    OLDCODE */
    /* NEWCODE */
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear if no claim window is active
      /* OLDCODE
      if (!this.stateManager.isClaimWindowVisible) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      OLDCODE */
      /* NEWCODE */
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      /* NEWCODE */
    }, flightDuration);
    /* NEWCODE */
    /* NEWCODE */
  }

  /* OLDCODE
  private isTileInAnyExposure(tileId: number): boolean {
    if (!this.latestExposures) return false;
    const numericId = Number(tileId);
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
  OLDCODE */
  /* OLDCODE
  private isTileInAnyExposure(tileId: number): boolean {
    const numericId = Number(tileId);

    // If this tile is the Joker currently being swapped into our rack, it is no longer exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numericId) {
      return false;
    }
    // If this tile is the natural tile being swapped into our exposure, it is already exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.fromTileId) === numericId) {
      return true;
    }

    if (!this.latestExposures) return false;
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
  OLDCODE */
  /* NEWCODE */
  private isTileInAnyExposure(tileId: number): boolean {
    const numericId = Number(tileId);

    // If this tile is actively in our rack or being swapped into our rack, it is NOT exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.jokerTileId) === numericId) {
      return false;
    }
    if (this.rackOrder.some((id) => Number(id) === numericId)) {
      return false;
    }
    // If this tile is the natural tile being swapped into our exposure, it is already exposed
    if (this.pendingLocalJokerSwap && Number(this.pendingLocalJokerSwap.fromTileId) === numericId) {
      return true;
    }

    if (!this.latestExposures) return false;
    for (const seat of ["bottom", "top", "left", "right"] as const) {
      const melds = this.latestExposures[seat];
      if (!melds) continue;
      for (const meld of melds) {
        if (!meld) continue;
        if (meld.tile && Number(meld.tile.tile_id) === numericId) return true;
        if (meld.tiles) {
          const tiles = Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles);
          for (const t of (tiles as any[])) {
            if (t && Number(t.tile_id) === numericId) return true;
          }
        }
      }
    }
    return false;
  }
  /* NEWCODE */

  private handleDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    this.latestDiscards = tiles;
    if (this.deferClaimVisualUpdate({ type: "discards", payload: tiles })) return;
    this.renderDiscardsSet(tiles);
    /* OLDCODE
    // If discards exist, show the last discarded tile in the center of the action buttons
    if (tiles && tiles.length > 0) {
      const lastTile = tiles[tiles.length - 1];
      this.updateLatestDiscardVisual(lastTile);
    }
    OLDCODE */
  }

  private renderDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    if (!this.layout) return;
    const grid = this.discardGrid();

    for (const tile of tiles) {
      const discardId = tile.tile_id ?? (9999000 + ++this.demoDiscardSequence);
      if (this.discardSlotOrder.includes(discardId)) continue; // Already rendered
      if (this.isTileInAnyExposure(discardId)) continue; // Claimed, do not render in discard!

      const texture = this.gameService.resolve(tile as any, grid.tileWidth);
      if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) continue;

      this.addDiscardSlot(discardId);
      const discardSlot = this.discardSlotFor(
        this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
        grid,
      );

      const image = this.add
        .image(discardSlot.x, discardSlot.y, texture.atlasKey, texture.frameKey)
        .setDisplaySize(grid.tileWidth, grid.tileHeight);


      // OLDCODE
      //.setDisplaySize(grid.tileWidth, grid.tileHeight)
      //.setDepth(this.discardTileDepth() + 2);


      /* OLDCODE
      this.applyTileTextureFilter(image);
      image.setData("discard-id", discardId);
      this.discardContainer.add(image);
      this.opponentDiscardTiles.push(image);
      OLDCODE */
      /* NEWCODE */
      this.applyTileTextureFilter(image);
      image.disableInteractive();
      image.setData("discard-id", discardId);
      this.discardContainer.add(image);
      this.opponentDiscardTiles.push(image);
      /* NEWCODE */
    }

    this.scrollToBottomDiscard(false);
  }

  /** Returns the current HUD wall-counter size for responsive positioning. */
  private wallTileBoxSize(): { readonly width: number; readonly height: number } {
    return this.uiLayoutManager.wallTileBoxSize(this.layout);
  }

  /** Returns the point where a wall tile animation begins. */
  private wallTileSourcePoint(): Point {
    return this.uiLayoutManager.wallTileSourcePoint(this.layout);
  }

  /** Refreshes the number shown beside the wall tile icon. */
  private updateWallCountText(): void {
    this.uiLayoutManager.updateWallTiles(this.wallTileCount);
  }

  /* OLDCODE
    private updateInstructionText(): void {
      const isBlindPassAllowed = this.passFlowManager?.isBlindPassAllowed ? this.passFlowManager.isBlindPassAllowed() : false;
      const isOptionalPassAllowed = this.passFlowManager?.isOptionalPassAllowed ? this.passFlowManager.isOptionalPassAllowed() : false;
      this.uiLayoutManager.updateInstruction(
        this.tablePhase,
        this.charlestonState?.stage,
        this.stateManager.isPersonalTurn,
        this.passDirection,
        this.canDiscard,
        isBlindPassAllowed,
        isOptionalPassAllowed
      );
    }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
    private updateInstructionText(): void {
      const isBlindPassAllowed = this.passFlowManager?.isBlindPassAllowed ? this.passFlowManager.isBlindPassAllowed() : false;
      const isOptionalPassAllowed = this.passFlowManager?.isOptionalPassAllowed ? this.passFlowManager.isOptionalPassAllowed() : false;
      this.uiLayoutManager.updateInstruction(
        this.tablePhase,
        this.charlestonState?.stage,
        this.stateManager.isPersonalTurn,
        this.passDirection,
        this.canDiscard,
        isBlindPassAllowed,
        isOptionalPassAllowed,
        this.activeSeat,
        this.activeCallPresentationSeat ?? null
      );
    }
  OLDCODE */
  /* NEWCODE */
  private countSameTilesOnRack(): number {
    const assetBase = this.exposureBuildAsset ?? (
      this.activeExposureBuildTileIds.length > 0
        ? this.gameService.assetBaseName(this.allTiles[this.activeExposureBuildTileIds[0]])
        : undefined
    );
    if (!assetBase) return 0;

    let count = 0;
    const isFlower = assetBase.startsWith("flower_");
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.vm?.tile_id != null) {
        const tileAsset = this.gameService.assetBaseName(this.allTiles[runtime.vm.tile_id]);
        if (tileAsset === assetBase || (isFlower && tileAsset.startsWith("flower_"))) {
          count++;
        }
      }
    }
    return count;
  }

  /* OLDCODE
    private getLocalExposureStatus(): "building" | "complete" | null {
      if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.stateManager.isPersonalTurn) {
        return null;
      }
      const isNeedExposure = this.turnStage === GameTurnStageEnum.NEED_EXPOSURE;
      const hasActiveExposureBuild = this.activeExposureBuildTileIds.length > 0;
  
      if (!isNeedExposure && !hasActiveExposureBuild) {
        return null;
      }
  
      const count = this.activeExposureBuildTileIds.length;
      // An exposure must have at least 3 tiles (Pung: 3, Kong: 4, Quint: 5)
      if (count < 3) {
        return "building";
      }
  
      if (count >= 5) {
        return "complete";
      }
  
      // If there are no other tiles on the rack of the same tile, the exposure can be 3, 4, or 5 and is complete
      const sameTilesOnRack = this.countSameTilesOnRack();
      if (sameTilesOnRack === 0) {
        return "complete";
      }
  
      return "building";
    }
  OLDCODE */
  /* OLDCODE
  private getLocalExposureStatus(): "building" | "complete" | null {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.stateManager.isPersonalTurn || !this.canDiscard) {
      return null;
    }
    const isNeedExposure = this.turnStage === GameTurnStageEnum.NEED_EXPOSURE;
    const hasActiveExposureBuild = this.activeExposureBuildTileIds.length > 0;

    if (!isNeedExposure && !hasActiveExposureBuild) {
      return null;
    }

    const count = this.activeExposureBuildTileIds.length;
    if (count === 0) {
      return null;
    }
    // An exposure must have at least 3 tiles (Pung: 3, Kong: 4, Quint: 5)
    if (count < 3) {
      return "building";
    }

    if (count >= 5) {
      return "complete";
    }

    // If there are no other tiles on the rack of the same tile, the exposure can be 3, 4, or 5 and is complete
    const sameTilesOnRack = this.countSameTilesOnRack();
    if (sameTilesOnRack === 0) {
      return "complete";
    }

    return "building";
  }
  OLDCODE */
  /* NEWCODE */
  private getLocalExposureStatus(): "building" | "complete" | null {
    // Only personal playing phase can have local exposure building
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.stateManager.isPersonalTurn) {
      return null;
    }
    const isNeedExposure = this.turnStage === GameTurnStageEnum.NEED_EXPOSURE
      || (this.turnStage as any) === 3
      || (this.turnStage as any) === "3"
      || (this.turnStage as any) === GameTurnStageEnuAddon.NEED_EXPOSURE;
    const hasActiveExposureBuild = this.activeExposureBuildTileIds.length > 0;

    if (!isNeedExposure && !hasActiveExposureBuild) {
      return null;
    }

    const count = this.activeExposureBuildTileIds.length;
    // An exposure must have at least 3 tiles (Pung: 3, Kong: 4, Quint: 5)
    if (count < 3) {
      return "building";
    }

    if (count >= 5) {
      return "complete";
    }

    // If there are no other tiles on the rack of the same tile, the exposure can be 3, 4, or 5 and is complete
    const sameTilesOnRack = this.countSameTilesOnRack();
    if (sameTilesOnRack === 0) {
      return "complete";
    }

    return "building";
  }
  /* NEWCODE */

  private updateInstructionText(): void {
    const isBlindPassAllowed = this.passFlowManager?.isBlindPassAllowed ? this.passFlowManager.isBlindPassAllowed() : false;
    const isOptionalPassAllowed = this.passFlowManager?.isOptionalPassAllowed ? this.passFlowManager.isOptionalPassAllowed() : false;
    this.uiLayoutManager.updateInstruction(
      this.tablePhase,
      this.charlestonState?.stage,
      this.stateManager.isPersonalTurn,
      this.passDirection,
      this.canDiscard,
      isBlindPassAllowed,
      isOptionalPassAllowed,
      this.activeSeat,
      this.activeCallPresentationSeat ?? null,
      this.getLocalExposureStatus()
    );
  }
  /* NEWCODE */
  private setCharlestonState(state: any): void {
    const stageChanged = this.charlestonState?.stage !== state?.stage;
    const roundChanged = (this.charlestonState as any)?.round !== state?.round;

    this.charlestonState = state;

    console.log("[CHARLESTON][setCharlestonState]", {
      stageChanged,
      roundChanged,
      round: state?.round,
      direction: state?.direction,
      passWaitingTileIds: [...this.passWaitingTileIds],
      optimisticPassTileIds: [...this.stateManager.optimisticPassTileIds],
      isPassAnimating: this.isPassAnimating,
      passSubmissionGeneration: this.passSubmissionGeneration,
    });

    if (stageChanged || roundChanged) {
      // NEWCODE: at least one round/stage transition occurred; enable bot staging for subsequent rounds on all clients
      this.hasCompletedFirstCharlestonVisualPass = true;
      this.stagedHumanOpponentSeats.clear();

      // NEWCODE: animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      if (this.botPassVisualTiles.length > 0) {
        this.animateBotPassVisualsForSubmit(() => { });
      }

      /* NEWCODE */
      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();
      /* NEWCODE */
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
      for (const close of this.passCloseButtons.values()) {
        close.disableInteractive();
        close.destroy();
      }
      this.passCloseButtons.clear();
      /* NEWCODE */
      this.publishTileCloseButtonsOverlay();
      this.reconcileRackTiles(false);
      /* NEWCODE */
    } else if (state?.direction && !this.passDirection) {
      this.passDirection = state.direction as PassDirection;
    }

    if (this.tablePhase === GamePhaseEnum.LOBBY) {
      this.tablePhase = GamePhaseEnum.PASSING;
    }



    /* OLDCODE
    this.updateInstructionText();
    this.playCharlestonSoundIfNeeded();
    OLDCODE */
    /* NEWCODE */
    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();
    // NEWCODE: stage bot tiles for the new round on both Owner and Joined Player boards,
    // and stage any connected human opponent whose seat is already in submitted_table_seats
    if (stageChanged || roundChanged) {
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    /* NEWCODE: clear stale bot tiles if a human took over that seat mid-round without submitting yet */
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);
    this.stageSubmittedHumanOpponentsForCurrentDirection(state?.submitted_table_seats);
    /* NEWCODE */
  }

  // NEWCODE: removes staged bot visuals for any opponent seat that is now human and has not submitted yet
  private clearStaleBotVisualsForUnsubmittedHumans(submittedSeats?: readonly TableSeat[]): void {
    if (this.botPassVisualTiles.length === 0) return;
    const submitted = new Set<TableSeat>(Array.isArray(submittedSeats) ? submittedSeats : []);

    const staleImages = new Set<Phaser.GameObjects.GameObject>();
    for (let i = this.botPassVisualTiles.length - 1; i >= 0; i -= 1) {
      const tile = this.botPassVisualTiles[i];
      const isHumanNow = this.callbacks.isBotSeat ? !this.callbacks.isBotSeat(tile.from) : false;
      if (!isHumanNow || submitted.has(tile.from)) continue;

      this.tweens.killTweensOf(tile.image);
      if (tile.image.scene) tile.image.destroy();
      staleImages.add(tile.image);
      this.botPassVisualTiles.splice(i, 1);
    }

    if (staleImages.size > 0) {
      this.passAnimationClones = this.passAnimationClones.filter((clone) => !staleImages.has(clone));
    }
  }

  /* OLDCODE
  // NEWCODE: animates a connected human opponent's 3 tiles into the waiting area once they submit
  private stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[]): void {
    if (!Array.isArray(submittedSeats) || submittedSeats.length === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;

    const transfers = this.charlestonTransfersForCurrentDirection();
    for (const transfer of transfers) {
      if (transfer.from === "bottom") continue;
      if (this.callbacks.isBotSeat?.(transfer.from)) continue;
      if (!submittedSeats.includes(transfer.from)) continue;
      if (this.stagedHumanOpponentSeats.has(transfer.from)) continue;

      this.stagedHumanOpponentSeats.add(transfer.from);
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { });
    }
  }
  OLDCODE */
  // NEWCODE: animates any opponent seat (human or newly-disconnected bot) into the waiting area once submitted
  private stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats?: readonly TableSeat[]): void {
    if (!Array.isArray(submittedSeats) || submittedSeats.length === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;

    const transfers = this.charlestonTransfersForCurrentDirection();
    for (const transfer of transfers) {
      if (transfer.from === "bottom") continue;
      if (!submittedSeats.includes(transfer.from)) continue;

      const alreadyStaged = this.botPassVisualTiles.some((t) => t.from === transfer.from);
      if (alreadyStaged || this.stagedHumanOpponentSeats.has(transfer.from)) continue;

      this.stagedHumanOpponentSeats.add(transfer.from);
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { });
    }
  }
  /* NEWCODE */
  /* NEWCODE */

  private isJoker(tileId: number): boolean {
    const category = this.allTiles[tileId]?.category as unknown as TileCategoryEnumAddon;
    return category === TileCategoryEnumAddon.JOKER || this.allTiles[tileId]?.category === TileCategoryEnum.JOKER;
  }

  private textureKey(tile: GameTileEntity): string {
    const tileDto = this.allTiles[tile.tile_id!];
    if (!tileDto) return "tile-back";

    // We can resolve the tile asset base name via gameService
    return this.gameService.assetBaseName(tileDto);
  }

  private discardSlotFor(
    index: number,
    grid = this.discardGrid(),
  ): Point {
    const row = Math.floor(index / grid.columns);
    const col = index % grid.columns;

    const fullRowWidth =
      grid.columns * grid.tileWidth +
      Math.max(0, grid.columns - 1) * grid.gapX;

    const startX =
      grid.x +
      (grid.width - fullRowWidth) / 2 +
      grid.tileWidth / 2;

    const startY = grid.y + grid.paddingY + grid.tileHeight / 2 - this.discardScrollY;

    return {
      x: Math.round(startX + col * (grid.tileWidth + grid.gapX)),
      y: Math.round(startY + row * (grid.tileHeight + grid.gapY)),
    };
  }
  // NEWCODE
  private get discardMaxScroll(): number {
    const grid = this.discardGrid();
    const contentHeight = grid.contentHeight ?? 0;
    return Math.max(0, contentHeight - this.layout.discardArea.height);
  }

  // NEWCODE
  /* OLDCODE
  private scrollToBottomDiscard(animate: boolean = true): void {
    const maxScroll = this.discardMaxScroll;
    if (animate && Math.abs(this.discardScrollY - maxScroll) > 1) {
      this.tweens.addCounter({
        from: this.discardScrollY,
        to: maxScroll,
        duration: 200,
        ease: "Cubic.Out",
        onUpdate: (tween) => {
          this.discardScrollY = tween.getValue() ?? maxScroll;
          this.updateDiscardTilePositions();
        },
      });
    } else {
      this.discardScrollY = maxScroll;
      this.updateDiscardTilePositions();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private scrollToBottomDiscard(animate: boolean = true): void {
    const maxScroll = this.discardMaxScroll;
    this.discardTargetScrollY = maxScroll;
    this.discardVelocityY = 0;
    if (animate && Math.abs(this.discardScrollY - maxScroll) > 1) {
      this.tweens.addCounter({
        from: this.discardScrollY,
        to: maxScroll,
        duration: 200,
        ease: "Cubic.Out",
        onUpdate: (tween) => {
          this.discardScrollY = tween.getValue() ?? maxScroll;
          this.discardTargetScrollY = this.discardScrollY;
          this.updateDiscardTilePositions();
        },
      });
    } else {
      this.discardScrollY = maxScroll;
      this.updateDiscardTilePositions();
    }
  }
  /* NEWCODE */

  // NEWCODE
  private updateDiscardTilePositions(): void {
    const grid = this.discardGrid();

    // Scroll opponent discards
    // OLDCODE
    // for (const image of this.opponentDiscardTiles) {
    //   const id = image.getData("discard-id");
    //   if (id != null) {
    //     const slot = this.discardSlotFor(this.discardSlotIndex(id, this.opponentDiscardTiles.length), grid);
    //     image.setPosition(slot.x, slot.y);
    //   }
    // }
    // NEWCODE
    this.opponentDiscardTiles.forEach((image, index) => {
      if (!image.active) return;
      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      const slotIndex = numericId != null ? this.discardSlotIndex(numericId, index) : index;
      const slot = this.discardSlotFor(slotIndex, grid);
      image.setPosition(slot.x, slot.y);
    });

    // Scroll personal discards
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      // OLDCODE
      // const slot = this.discardSlotFor(this.discardSlotIndex(id, index), grid);
      // NEWCODE
      const numericId = Number(id);
      /* NEWCODE */
      // Do not interrupt a tile currently flying from the rack to the discard area
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
      this.tweens.killTweensOf(runtime.image);
      runtime.image.setPosition(Math.round(slot.x), Math.round(slot.y));
    });

    // NEWCODE
    // Manually toggle visibility for tiles outside the discard area
    const area = this.layout.discardArea;

    // OLDCODE
    // for (const image of this.opponentDiscardTiles) {
    //   if (!image.active) continue;
    //   const tileTop = image.y - grid.tileHeight / 2;
    //   const tileBottom = image.y + grid.tileHeight / 2;
    //   image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    // }
    //
    // this.discardedTileIds.forEach((id) => {
    //   const runtime = this.tileMap.get(id);
    //   if (!runtime) return;
    //   const tileTop = runtime.image.y - grid.tileHeight / 2;
    //   const tileBottom = runtime.image.y + grid.tileHeight / 2;
    //   runtime.image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    // });
    // OLDCODE
    // for (const image of this.opponentDiscardTiles) {
    //   if (!image.active) continue;
    //   image.setVisible(image.y >= area.y && image.y <= area.y + area.height);
    // }
    //
    // this.discardedTileIds.forEach((id) => {
    //   const runtime = this.tileMap.get(id);
    //   if (!runtime) return;
    //   runtime.image.setVisible(runtime.image.y >= area.y && runtime.image.y <= area.y + area.height);
    // });
    // NEWCODE
    for (const image of this.opponentDiscardTiles) {
      if (!image.active) continue;
      const tileTop = image.y - grid.tileHeight / 2;
      const tileBottom = image.y + grid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    }

    this.discardedTileIds.forEach((id) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      /* NEWCODE */
      // Keep flying discard tile visible outside the discard area until it lands
      if (this.animatingDiscardTileIds.has(Number(id))) return;
      /* NEWCODE */
      const tileTop = runtime.image.y - grid.tileHeight / 2;
      const tileBottom = runtime.image.y + grid.tileHeight / 2;
      runtime.image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    });

    this.drawDiscardDebugArea();
    this.game.events.emit("discard:update", grid);
  }

  // NEWCODE
  private drawDiscardDebugArea(): void {
    // Hidden as per final layout requirements
  }

  private discardGrid(): DiscardGrid {
    const area = this.layout.discardArea;
    const rackTile = this.layout.bottomTileLayout;
    const aspect = rackTile.height / rackTile.width;

    const isPhonePortrait =
      this.layout.canvas.height >= this.layout.canvas.width &&
      this.layout.canvas.width <= 520;

    const isPhoneLandscape =
      this.layout.canvas.width > this.layout.canvas.height &&
      this.layout.canvas.height <= 520 &&
      this.layout.canvas.width <= 980;

    const isTablet =
      this.layout.metrics.isTablet;

    const count = Math.max(1, this.discardSlotOrder.length);

    const paddingX = isPhonePortrait ? 5 : isPhoneLandscape ? 6 : isTablet ? 10 : 12;
    const paddingY = isPhonePortrait ? 5 : isPhoneLandscape ? 6 : isTablet ? 10 : 12;

    /* OLDCODE
    const gapX = isPhonePortrait ? 2 : isPhoneLandscape ? 3 : isTablet ? 5 : 6;
    const gapY = isPhonePortrait ? 2 : isPhoneLandscape ? 3 : isTablet ? 5 : 6;

    const scale = 1;
    // NEWCODE
    const tileWidth = Math.round(rackTile.width * scale);
    const tileHeight = Math.round(rackTile.height * scale);
    OLDCODE */
    /* NEWCODE */
    // 1. Remove gaps between tiles so they sit flush edge-to-edge
    const gapX = 0;
    const gapY = 0;

    /* OLDCODE
    // 2. Reduce tile size by 10% from current size (0.90)
    const scale = 0.90;
    const tileWidth = Math.round(rackTile.width * scale);
    const tileHeight = Math.round(rackTile.height * scale);
    OLDCODE */
    /* OLDCODE
    // 2. Reduce tile size by a further 10% from current size (0.90 * 0.90 = 0.81)
    const scale = 0.81;
    const tileWidth = Math.round(rackTile.width * scale);
    const tileHeight = Math.round(rackTile.height * scale);
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const isDesktop = this.layout.metrics.isDesktop || (!isPhonePortrait && !isPhoneLandscape && !isTablet);
    OLDCODE */
    /* NEWCODE */
    const isDesktop = !this.layout.metrics.isMobile && !this.layout.metrics.isTablet;
    /* NEWCODE */

    // On desktop: reduce tile size by 30% from current size (0.81 * 0.70 = 0.567)
    // On tablet and mobile: keep current size (0.81)
    //const scale = isDesktop ? (0.81 * 0.70) : 0.81;
    //const scale = 0.81;
    const scale = isDesktop ? 0.72 : 0.81;

    const tileWidth = Math.round(rackTile.width * scale);
    const tileHeight = Math.round(rackTile.height * scale);
    /* NEWCODE */
    /* NEWCODE */

    const columns = Math.max(
      1,
      Math.floor((area.width - paddingX * 2 + gapX) / (tileWidth + gapX)),
    );

    const rows = Math.ceil(count / columns);
    const contentHeight = paddingY * 2 + rows * tileHeight + gapY * (rows - 1);

    return {
      x: area.x,
      y: area.y,
      width: area.width,
      height: area.height,
      tileWidth,
      tileHeight,
      paddingX,
      paddingY,
      gapX,
      gapY,
      columns,
      contentHeight,
    };
    // OLDCODE
    /*
    if (isPhonePortrait) {
      const preferredColumns = Phaser.Math.Clamp(
        Math.ceil(Math.sqrt(count * (area.width / Math.max(1, area.height)) * aspect)),
        7,
        10,
      );

      const rows = Math.max(1, Math.ceil(count / preferredColumns));

      const widthByColumns =
        (area.width - paddingX * 2 - gapX * (preferredColumns - 1)) /
        preferredColumns;

      const widthByRows =
        (area.height - paddingY * 2 - gapY * (rows - 1)) /
        rows /
        aspect;


      const tileWidth = Math.round(
        Phaser.Math.Clamp(
          Math.min(widthByColumns, widthByRows, rackTile.width * 0.66),
          22,
          42,
        ),
      );

      const tileHeight = Math.round(tileWidth * aspect);

      const columns = Math.max(
        1,
        Math.floor((area.width - paddingX * 2 + gapX) / (tileWidth + gapX)),
      );

      return {
        x: area.x,
        y: area.y,
        width: area.width,
        height: area.height,
        tileWidth,
        tileHeight,
        paddingX,
        paddingY,
        gapX,
        gapY,
        columns,
      };
    }

    if (isPhoneLandscape) {
      const preferredColumns = Phaser.Math.Clamp(
        Math.ceil(Math.sqrt(count * 1.9)),
        10,
        18,
      );

      const rows = Math.max(1, Math.ceil(count / preferredColumns));

      const widthByColumns =
        (area.width - paddingX * 2 - gapX * (preferredColumns - 1)) /
        preferredColumns;

      const widthByRows =
        (area.height - paddingY * 2 - gapY * (rows - 1)) /
        rows /
        aspect;



      const tileWidth = Math.round(
        Phaser.Math.Clamp(
          Math.min(widthByColumns, widthByRows, rackTile.width * 0.56),
          17,
          30,
        ),
      );

      const tileHeight = Math.round(tileWidth * aspect);

      const columns = Math.max(
        1,
        Math.floor((area.width - paddingX * 2 + gapX) / (tileWidth + gapX)),
      );

      return {
        x: area.x,
        y: area.y,
        width: area.width,
        height: area.height,
        tileWidth,
        tileHeight,
        paddingX,
        paddingY,
        gapX,
        gapY,
        columns,
      };
    }

    const targetColumns = isTablet ? 14 : 18;
    const targetRows = isTablet ? 5 : 5;

    const widthFromColumns =
      (area.width - paddingX * 2 - gapX * (targetColumns - 1)) /
      targetColumns;

    const widthFromRows =
      (area.height - paddingY * 2 - gapY * (targetRows - 1)) /
      targetRows /
      aspect;

    const tileWidth = Math.round(
      Phaser.Math.Clamp(
        Math.min(widthFromColumns, widthFromRows, rackTile.width * 0.58),
        isTablet ? 22 : 26,
        isTablet ? 38 : 46,
      ),
    );

    const tileHeight = Math.round(tileWidth * aspect);

    const columns = Math.max(
      1,
      Math.floor((area.width - paddingX * 2 + gapX) / (tileWidth + gapX)),
    );

    return {
      x: area.x,
      y: area.y,
      width: area.width,
      height: area.height,
      tileWidth,
      tileHeight,
      paddingX,
      paddingY,
      gapX,
      gapY,
      columns,
    };
    */
  }
  /* OLDCODE
  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const currentIndex = this.rackOrder.indexOf(tileId);

    if (currentIndex < 0) {
      return -1;
    }
  OLDCODE */
  /* NEWCODE */
  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const numericId = Number(tileId);
    const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numericId);

    if (currentIndex < 0) {
      return -1;
    }
    /* NEWCODE */

    const slots = this.layout.bottomTileLayout.slots;
    const tileWidth = this.layout.bottomTileLayout.width;

    if (!slots.length) {
      return currentIndex;
    }

    /* OLDCODE
    const farSideThreshold = tileWidth * 0.35;
    let targetIndex = currentIndex;
    for (let index = currentIndex + 1; index < this.rackOrder.length; index++) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x + farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x + farSideThreshold;

      if (pointerX >= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }

    for (let index = currentIndex - 1; index >= 0; index--) {
      const slot = slots[index];
      if (!slot) continue;

      // NEWCODE
      const runtime = this.tileMap.get(this.rackOrder[index]);
      const actualPos = runtime ? this.slotFor(runtime) : slot;
      const thresholdX = actualPos.x - farSideThreshold;
      // OLDCODE
      // const thresholdX = slot.x - farSideThreshold;

      if (pointerX <= thresholdX) {
        targetIndex = index;
        continue;
      }
      break;
    }
    return targetIndex;
    OLDCODE */
    /* NEWCODE */
    // Directly check actual screen positions using slotForIndex(index)
    const threshold = tileWidth * 0.35;
    let targetIndex = currentIndex;

    // Moving right
    for (let index = currentIndex + 1; index < this.rackOrder.length; index++) {
      const slotPos = this.slotForIndex(index);
      if (pointerX >= slotPos.x + threshold) {
        targetIndex = index;
        continue;
      }
      break;
    }

    // Moving left
    for (let index = currentIndex - 1; index >= 0; index--) {
      const slotPos = this.slotForIndex(index);
      if (pointerX <= slotPos.x - threshold) {
        targetIndex = index;
        continue;
      }
      break;
    }
    return targetIndex;
    /* NEWCODE */
  }

  private isInsideRackArea(x: number, y: number): boolean {
    return this.tileInteractionManager.isPointInsideRect(this.layout.bottomRack, x, y);
  }
  /* OLDCODE
  private snapTileToDiscard(runtime: TileRuntime, duration: number = ANIMATION_SPEED, ease: string = "Cubic.Out"): void {
  OLDCODE */
  /* NEWCODE */
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
    const flightDuration = duration ?? this.animationDuration;
    /* NEWCODE */
    if (this.tablePhase !== GamePhaseEnum.PLAYING) {
      this.returnTileToSlot(runtime);
      return;
    }
    if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
      this.returnTileToSlot(runtime);
      this.callbacks.onWsBlockedAction?.("discard tile");
      return;
    }

    /* OLDCODE
        if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) {
          // console.log(`[DEBUG EXPOSURE] Attempting discard. activeExposureBuildTileIds:`, this.activeExposureBuildTileIds);
          if (this.activeExposureBuildTileIds.length < 3) {
            // console.log(`[DEBUG EXPOSURE] BLOCKED! Length is ${this.activeExposureBuildTileIds.length} which is < 3`);
            // Must build a valid group of 3 or 4 tiles before discarding
            this.returnTileToSlot(runtime);
            return;
          }
          // console.log(`[DEBUG EXPOSURE] SUCCESS! Confirming exposure with IDs:`, this.activeExposureBuildTileIds);
          // Confirm the exposure
          this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
          this.activeExposureBuildTileIds = [];
    
          for (const button of this.exposureCloseButtons.values()) {
            button.destroy();
          }
          this.exposureCloseButtons.clear();
        }
    
        // Always clear the exposure build state on discard, as the turn is over
        this.activeExposureBuildTileIds = [];
        this.exposureBuildAsset = undefined;
    OLDCODE */
    /* OLDCODE
    if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) {
      // console.log(`[DEBUG EXPOSURE] Attempting discard. activeExposureBuildTileIds:`, this.activeExposureBuildTileIds);
      if (this.activeExposureBuildTileIds.length < 3) {
        // console.log(`[DEBUG EXPOSURE] BLOCKED! Length is ${this.activeExposureBuildTileIds.length} which is < 3`);
        // Must build a valid group of 3 or 4 tiles before discarding
        this.returnTileToSlot(runtime);
        return;
      }
      // console.log(`[DEBUG EXPOSURE] SUCCESS! Confirming exposure with IDs:`, this.activeExposureBuildTileIds);
      // Confirm the exposure
      this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
      this.activeExposureBuildTileIds = [];
      this.turnStage = GameTurnStageEnum.NEED_DISCARD;

      for (const button of this.exposureCloseButtons.values()) {
        button.destroy();
      }
      this.exposureCloseButtons.clear();
    }

    // Always clear the exposure build state on discard, as the turn is over
    this.turnStage = GameTurnStageEnum.NEED_DISCARD;
    this.activeExposureBuildTileIds = [];
    this.exposureBuildAsset = undefined;
    OLDCODE */
    /* NEWCODE */
    if (this.turnStage === GameTurnStageEnum.NEED_EXPOSURE) {
      // Must build a valid group of at least 3 tiles before discarding
      if (this.activeExposureBuildTileIds.length < 3) {
        this.returnTileToSlot(runtime);
        return;
      }
      // Confirm the exposure
      this.callbacks.onLocalPlayerExposureCreate?.([...this.activeExposureBuildTileIds]);
      this.activeExposureBuildTileIds = [];
      this.exposureBuildAsset = undefined;

      for (const button of this.exposureCloseButtons.values()) {
        button.destroy();
      }
      this.exposureCloseButtons.clear();
    }

    // Lock discard mode immediately so no multiple tiles can ever be discarded in the same turn
    this.canDiscard = false;
    this.activeExposureBuildTileIds = [];
    this.exposureBuildAsset = undefined;
    /* NEWCODE */

    /* OLDCODE
    this.removeFromRackOrder(runtime.vm.tile_id!);

    if (!this.discardedTileIds.includes(runtime.vm.tile_id!)) {
      this.discardedTileIds.push(runtime.vm.tile_id!);
    }
    this.addDiscardSlot(runtime.vm.tile_id!);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(runtime.vm.tile_id!);
    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", runtime.vm.tile_id!);
    const grid = this.discardGrid();
    const slot = this.discardSlotFor(
      this.discardSlotIndex(
        runtime.vm.tile_id!,
        this.discardedTileIds.indexOf(runtime.vm.tile_id!),
      ),
      grid,
    );
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }

    this.tweens.killTweensOf(runtime.image);

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(runtime.vm);
    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);

    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!);
    OLDCODE */
    /* NEWCODE */
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    /* NEWCODE */
    const originalRackIndex = this.rackOrder.indexOf(numTileId);
    this.pendingLocalDiscard = { tileId: numTileId, originalRackIndex };
    this.animatingDiscardTileIds.add(numTileId);
    /* NEWCODE */

    this.removeFromRackOrder(numTileId);

    if (!this.discardedTileIds.includes(numTileId)) {
      this.discardedTileIds.push(numTileId);
    }
    this.addDiscardSlot(numTileId);

    this.reindexRackRuntimeSlots();

    runtime.zone = "discard";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(numTileId);

    runtime.image.clearTint();
    this.removeTileTextureFilter(runtime.image);
    // Discarded tiles cannot be clicked or dragged
    runtime.image.disableInteractive();
    this.input.setDraggable(runtime.image, false);
    runtime.image.setData("discard-id", numTileId);

    /* NEWCODE */
    // Scroll discard grid before computing slot so the tile flies to the exact final Y position
    this.scrollToBottomDiscard(false);
    /* NEWCODE */

    const grid = this.discardGrid();
    let slotIndex = this.discardSlotIndex(
      numTileId,
      this.discardedTileIds.indexOf(numTileId),
    );
    // Prevent negative slot indices from placing tiles above the discard grid
    if (slotIndex < 0) {
      slotIndex = Math.max(0, this.discardedTileIds.length - 1);
    }
    const slot = this.discardSlotFor(slotIndex, grid);
    runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
    /* OLDCODE
    if (runtime.image.parentContainer !== this.discardContainer) {
      this.discardContainer.add(runtime.image);
    }
    OLDCODE */
    /* NEWCODE */
    // Keep the flying tile at scene root with high depth so it flies above exposures/UI and is not masked
    if (runtime.image.parentContainer) {
      runtime.image.parentContainer.remove(runtime.image, false);
    }
    runtime.image.setDepth(190).setVisible(true).setAlpha(1);
    /* NEWCODE */

    this.tweens.killTweensOf(runtime.image);

    /* OLDCODE
    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease
    );
    OLDCODE */
    /* NEWCODE */
    const dockDiscardTile = () => {
      if (!this.animatingDiscardTileIds.has(numTileId)) return;
      this.animatingDiscardTileIds.delete(numTileId);

      if (!runtime.image.active || runtime.zone !== "discard") return;

      if (runtime.image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(runtime.image);
      }

      const latestGrid = this.discardGrid();
      const latestIndex = this.discardedTileIds.indexOf(numTileId);
      let latestSlotIdx = this.discardSlotIndex(numTileId, latestIndex);
      if (latestSlotIdx < 0) {
        latestSlotIdx = Math.max(0, this.discardedTileIds.length - 1);
      }
      const latestSlot = this.discardSlotFor(latestSlotIdx, latestGrid);

      runtime.image.setDisplaySize(latestGrid.tileWidth, latestGrid.tileHeight);
      runtime.image.setPosition(Math.round(latestSlot.x), Math.round(latestSlot.y));

      const area = this.layout.discardArea;
      const tileTop = latestSlot.y - latestGrid.tileHeight / 2;
      const tileBottom = latestSlot.y + latestGrid.tileHeight / 2;
      runtime.image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);

      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    };

    const safetyTimer = this.time.delayedCall(flightDuration + 150, () => {
      dockDiscardTile();
    });

    this.animationManager.animateDiscardDrop(
      runtime.image,
      Math.round(slot.x),
      Math.round(slot.y),
      flightDuration,
      ease,
      () => {
        safetyTimer.remove(false);
        dockDiscardTile();
      },
      () => {
        safetyTimer.remove(false);
        this.animatingDiscardTileIds.delete(numTileId);
      }
    );
    /* NEWCODE */

    this.playHaptic("tile-discard");
    try {
      this.playTileDiscardVoice(runtime.vm);
    } catch (e) {
      console.warn("[PhaserScene] Could not play tile discard voice:", e);
    }

    if (this.activeCallPresentationSeat) {
      if (this.callPresentationTimer) {
        clearTimeout(this.callPresentationTimer);
        this.callPresentationTimer = undefined;
      }
      this.activeCallPresentationSeat = undefined;
      this.updateInstructionText();
    }

    /* OLDCODE
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, duration);
    OLDCODE */

    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    /* NEWCODE */
    // Display enlarged visual of local player's discarded tile at center of buttons
    this.updateLatestDiscardVisual(runtime.vm);
    /* NEWCODE */
    this.callbacks.onLocalPlayerDiscard(numTileId);
    /* NEWCODE */
  }


  // now remove the single tap/click event from the tile when it in the rack
  private snapTileToRackEnd(runtime: TileRuntime): void {
    this.removeFromDiscardOrder(runtime.vm.tile_id!);
    this.removeFromRackOrder(runtime.vm.tile_id!);

    this.rackOrder.push(runtime.vm.tile_id!);
    this.reindexRackRuntimeSlots();

    runtime.zone = "rack";
    runtime.selected = false;
    runtime.isDragging = false;

    runtime.image.clearTint();
    runtime.image.setDepth(30);

    this.returnTileToSlot(runtime);
    this.layoutDiscardTiles(true);
  }

  /* OLDCODE
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      if ((image as any).enableFilters && !image.getData("hasShadow")) {
        image.setData("hasShadow", true);
        (image as any).enableFilters();
        if ((image as any).filters && (image as any).filters.external) {
          // x, y, decay, power, color, samples, intensity
          // samples=2 because i=0 is at (0,0) [hidden]. i=1 is the offset shadow.
          // x is negative to shift right, y is negative to shift down.
          (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
        }
      }
    }
  }

  private removeTileTextureFilter(image: Phaser.GameObjects.Image): void {
    if (image.getData("hasShadow")) {
      image.setData("hasShadow", false);

      // Try multiple ways to remove the shadow depending on the plugin/implementation
      if (typeof (image as any).disableFilters === 'function') {
        (image as any).disableFilters();
      }
      if ((image as any).filters && (image as any).filters.external) {
        if (typeof (image as any).filters.external.clear === 'function') {
          (image as any).filters.external.clear();
        }
        if (typeof (image as any).filters.external.removeShadow === 'function') {
          (image as any).filters.external.removeShadow();
        }
      }
      if (typeof (image as any).resetPostPipeline === 'function') {
        (image as any).resetPostPipeline(true);
      }
      if (typeof (image as any).resetPipeline === 'function') {
        (image as any).resetPipeline();
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRackOrExposure: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRackOrExposure) {
      // Re-enable filters rendering in Phaser 4
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  // Apply drop-shadow filter only when tile is in the player rack
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      // Re-enable filters rendering in Phaser 4
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Apply drop-shadow filter only when tile is in the player rack, skipping small mobile tiles
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      /* OLDCODE
      // On mobile portrait or small tiles (< 45px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs small tile faces on mobile.
      const isMobilePortrait = this.layout?.metrics?.isMobile && this.layout?.metrics?.isPortrait;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 45;

      if (isMobilePortrait || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }
      OLDCODE */
      /* NEWCODE */
      // On any mobile device (portrait or landscape) or small tiles (< 50px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs tile faces on mobile screens.
      const isMobile = this.layout?.metrics?.isMobile;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 50;

      if (isMobile || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }
      /* NEWCODE */

      // Re-enable filters rendering in Phaser 4 for regular desktop/landscape racks
      (image as any).renderFilters = true;

      if ((image as any).enableFilters) {
        (image as any).enableFilters();
        if (!image.getData("hasShadow")) {
          image.setData("hasShadow", true);
          if ((image as any).filters && (image as any).filters.external) {
            // Add tile shadow: -0.3 right offset, -0.4 down offset, 0.65 intensity
            (image as any).filters.external.addShadow(-0.3, -0.4, 0.05, 1, 0x000000, 2, 0.65);
          }
        }
      }
    }
  }
  /* NEWCODE */
  /* NEWCODE */

  /* OLDCODE
  private removeTileTextureFilter(image: Phaser.GameObjects.Image): void {
    image.setData("hasShadow", false);

    // Turn off filters in Phaser 4 so no shadow is rendered
    (image as any).renderFilters = false;

    // Clear active external filters list
    if ((image as any).filters && (image as any).filters.external) {
      if (typeof (image as any).filters.external.clear === 'function') {
        (image as any).filters.external.clear();
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  private removeTileTextureFilter(image: Phaser.GameObjects.Image): void {
    image.setData("hasShadow", false);

    const imgAny = image as any;

    // 1. Clear filter lists and destroy the filter camera
    if (imgAny.filterCamera) {
      if (imgAny.filters?.external && typeof imgAny.filters.external.clear === "function") {
        imgAny.filters.external.clear();
      }
      if (imgAny.filters?.internal && typeof imgAny.filters.internal.clear === "function") {
        imgAny.filters.internal.clear();
      }
      imgAny.filterCamera.destroy();
      imgAny.filterCamera = undefined;
    }

    // 2. Disable filter rendering flag
    imgAny.renderFilters = false;

    // 3. Remove filter render step from GameObject pipeline so it renders like standard discarded tiles
    if (imgAny._renderSteps && imgAny.renderWebGLFilters) {
      const idx = imgAny._renderSteps.indexOf(imgAny.renderWebGLFilters);
      if (idx !== -1) {
        imgAny._renderSteps.splice(idx, 1);
      }
    }
  }
  /* NEWCODE */
  /* NEWCODE */

  /* OLDCODE
  private layoutRackTiles(animate: boolean): void {
    this.reindexRackRuntimeSlots();

    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileHeight = Math.round(this.layout.bottomTileLayout.height);

    for (const runtime of this.tileMap.values()) {
      if (
        runtime.zone === "discard" ||
        runtime.zone === "pass" ||
        runtime.zone === "exposure"
      ) continue;

      const slot = this.slotFor(runtime);
      const selectedOffset = runtime.selected ? -tileHeight * 0.18 : 0;

      const targetX = Math.round(slot.x);
      const targetY = Math.round(slot.y + selectedOffset);

      if (runtime.isDragging) {
        runtime.slotIndex = this.rackOrder.indexOf(runtime.vm.tile_id!);
        runtime.image.setDepth(100);
        runtime.image.setVisible(true);
        continue;
      }

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      if (!runtime.isDragging) {
        const bounds = this.getRackBounds();
        const halfW = tileWidth / 2;
        runtime.image.setVisible(
          targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width
        );
        const isPickFlightTile = this.isPickAnimating &&
          (runtime.vm.tile_id === this.animatingPickTileId || runtime === this.pendingLocalPickRuntime);
        if (!isPickFlightTile) {
          if (runtime.image.alpha < 1) {
            runtime.image.setAlpha(1);
          }
        }
      }
    }

    this.layoutDiscardTiles(animate);
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(animate);
    this.updatePassButtonState();
  }
  OLDCODE */
  /* NEWCODE */
  private layoutRackTiles(animate: boolean): void {
    // 1. Synchronize rackOrder with active rack tiles in tileMap
    const activeRackIds = new Set<number>();
    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone === "rack") {
        activeRackIds.add(Number(id));
      }
    }

    // Keep only active rack tiles and remove duplicates
    let cleanRackOrder = this.rackOrder
      .map((id) => Number(id))
      .filter((id) => activeRackIds.has(id));
    cleanRackOrder = Array.from(new Set(cleanRackOrder));

    // Append any active rack tiles missing from rackOrder
    for (const id of activeRackIds) {
      if (!cleanRackOrder.includes(id)) {
        cleanRackOrder.push(id);
      }
    }

    this.rackOrder = cleanRackOrder;
    this.reindexRackRuntimeSlots();

    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileHeight = Math.round(this.layout.bottomTileLayout.height);

    // 2. Position each rack tile strictly according to its index in rackOrder
    this.rackOrder.forEach((tileId, index) => {
      const runtime = this.tileMap.get(tileId) ?? this.tileMap.get(Number(tileId));
      if (!runtime || runtime.zone !== "rack") return;

      const slot = this.slotForIndex(index);
      const selectedOffset = runtime.selected ? -tileHeight * 0.18 : 0;

      const targetX = Math.round(slot.x);
      const targetY = Math.round(slot.y + selectedOffset);

      if (runtime.isDragging) {
        this.input.setDraggable(runtime.image, true);
      }

      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
      /* NEWCODE */
      /* NEWCODE */

      const bounds = this.getRackBounds();
      const halfW = tileWidth / 2;
      /* OLDCODE
      runtime.image.setVisible(
        targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width
      );
      OLDCODE */
      /* NEWCODE */
      /* OLDCODE
      // If rack bounds width is 0 (layout not measured yet), keep visible rather than hiding
      const isVisible = bounds.width <= 0 || (targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width);
      runtime.image.setVisible(isVisible);
      OLDCODE */
      /* NEWCODE */
      const hideBottomRack = this.isBottomWinnerHidden || this.isBottomHandRevealed;
      const isVisible =
        !hideBottomRack &&
        (bounds.width <= 0 || (targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width));
      runtime.image.setVisible(isVisible);
      /* NEWCODE */
      /* NEWCODE */

      const isPickFlightTile = this.isPickAnimating &&
        (runtime.vm.tile_id === this.animatingPickTileId || runtime === this.pendingLocalPickRuntime);
      if (!isPickFlightTile) {
        if (runtime.image.alpha < 1) {
          runtime.image.setAlpha(1);
        }
      }
    });

    this.layoutDiscardTiles(animate);
    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(animate);
    this.updatePassButtonState();
    /* NEWCODE */
    // Re-apply highlight color after laying out tiles
    this.updateRackTileHighlights();
    /* NEWCODE */
  }

  /* OLDCODE
  // Highlights winning hand tiles in soft yellow, or resets them to normal white
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      if (isHintActive && highlightIds.includes(numId)) {
        // Soft yellow tint on matching tiles (matches reference site)
        runtime.image.setTint(0xfff08a);
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
  OLDCODE */
  /* OLDCODE
  // Highlights winning hand tiles in both WebGL and Canvas renderer modes
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    // Create or clear the Canvas-compatible graphics layer
    if (!this.hintHighlightGraphics) {
      this.hintHighlightGraphics = this.add.graphics().setDepth(35);
    }
    this.hintHighlightGraphics.clear();

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      // Handles both string and number IDs safely
      const isMatch = isHintActive && highlightIds.some((hId) => Number(hId) === numId);

      if (isMatch) {
        // 1. WebGL mode: apply soft yellow tint to the tile image
        runtime.image.setTint(0xfff08a);

        // 2. Canvas & WebGL mode: draw yellow highlight border and soft wash over the tile
        const bounds = runtime.image.getBounds();
        const cornerRadius = Math.max(3, Math.round(bounds.width * 0.08));

        // Soft yellow translucent fill over tile face
        this.hintHighlightGraphics.fillStyle(0xfff08a, 0.28);
        this.hintHighlightGraphics.fillRoundedRect(
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height,
          cornerRadius,
        );

        // Golden yellow border framing the tile
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }

    // Clear graphics overlays (Canvas and WebGL)
    if (this.hintHighlightGraphics) {
      this.hintHighlightGraphics.clear();
    }

    // Clear image tints (WebGL)
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Highlights winning hand tiles with the exact same soft yellow face tint (0xfff08a) in both WebGL and Canvas modes
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;
    const isCanvasRenderer = this.game.renderer.type !== Phaser.WEBGL;

    // In Canvas renderer, use a graphics overlay with MULTIPLY blend mode so it matches WebGL tint exactly
    if (isCanvasRenderer) {
      if (!this.hintHighlightGraphics) {
        this.hintHighlightGraphics = this.add.graphics().setDepth(35);
        this.hintHighlightGraphics.setBlendMode(Phaser.BlendModes.MULTIPLY);
      }
      this.hintHighlightGraphics.clear();
    } else if (this.hintHighlightGraphics) {
      this.hintHighlightGraphics.clear();
    }

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      // Handles both string and number IDs safely
      const isMatch = isHintActive && highlightIds.some((hId) => Number(hId) === numId);

      if (isMatch) {
        // 1. WebGL renderer: apply soft yellow tint directly to image texture
        runtime.image.setTint(0xfff08a);

        // 2. Canvas renderer: draw soft yellow fill with MULTIPLY blend mode over tile face (no yellow border)
        if (isCanvasRenderer && this.hintHighlightGraphics) {
          const bounds = runtime.image.getBounds();
          const cornerRadius = Math.max(3, Math.round(bounds.width * 0.12));

          this.hintHighlightGraphics.fillStyle(0xfff08a, 1);
          this.hintHighlightGraphics.fillRoundedRect(
            bounds.x + 1,
            bounds.y + 1,
            bounds.width - 2,
            bounds.height - 2,
            cornerRadius,
          );
        }
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Clears hint highlights on rack tiles and resets hint mode
  public clearHintHighlights(): void {
    if (this.gameService.state.hint_cycle_mode() !== 0) {
      this.gameService.state.clearHintMode();
    }

    // Clear graphics overlays (Canvas mode)
    if (this.hintHighlightGraphics) {
      this.hintHighlightGraphics.clear();
    }

    // Clear image tints (WebGL mode)
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && !runtime.selected) {
        runtime.image.clearTint();
      }
    }
  }
  /* NEWCODE */

  // Returns position of bulb icon for the popup box
  public getHintButtonPosition(): { x: number; y: number; width: number; height: number } | null {
    return this.uiLayoutManager?.getHintButtonPosition() ?? null;
  }
  /* NEWCODE */
  /* NEWCODE */
  private layoutDiscardTiles(animate: boolean): void {
    const grid = this.discardGrid();

    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;

      // OLDCODE
      // const slot = this.discardSlotFor(this.discardSlotIndex(id, index), grid);
      // NEWCODE
      const numericId = Number(id);
      /* NEWCODE */
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);

      // NEWCODE
      if (runtime.image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(runtime.image);
      }
      // OLDCODE
      // runtime.image.setDepth(this.discardTileDepth());

      runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
      /* OLDCODE
      // Ensure discarded tiles never retain shadow
      this.removeTileTextureFilter(runtime.image);
      OLDCODE */
      /* NEWCODE */
      // Ensure discarded tiles never retain shadow and can never be dragged
      this.removeTileTextureFilter(runtime.image);
      runtime.image.disableInteractive();
      this.input.setDraggable(runtime.image, false);
      /* NEWCODE */

      if (animate) {
        this.tweens.killTweensOf(runtime.image);
        this.tweens.add({
          targets: runtime.image,
          x: Math.round(slot.x),
          y: Math.round(slot.y),
          angle: 0,
          duration: ANIMATION_SPEED,
          ease: "Cubic.Out",
        });
      } else {
        runtime.image.setPosition(Math.round(slot.x), Math.round(slot.y));
        runtime.image.setAngle(0);
      }
    });

    this.layoutOpponentDiscardTiles();
    // NEWCODE
    this.scrollToBottomDiscard(animate);

    // Apply visibility clipping
    // OLDCODE
    // this.discardedTileIds.forEach((id, index) => {
    //   const runtime = this.tileMap.get(id);
    //   if (!runtime) return;
    //   const slot = this.discardSlotFor(this.discardSlotIndex(id, index), grid);
    //   runtime.image.setVisible(slot.y > this.layout.discardArea.y && slot.y < this.layout.discardArea.y + this.layout.discardArea.height);
    // });
    // OLDCODE
    // const area = this.layout.discardArea;
    // this.discardedTileIds.forEach((id, index) => {
    //   const runtime = this.tileMap.get(id);
    //   if (!runtime) return;
    //   const numericId = Number(id);
    //   const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
    //   runtime.image.setVisible(slot.y >= area.y && slot.y <= area.y + area.height);
    // });
    // for (const image of this.opponentDiscardTiles) {
    //   if (!image.active) continue;
    //   image.setVisible(image.y >= area.y && image.y <= area.y + area.height);
    // }
    // NEWCODE
    const area = this.layout.discardArea;
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);
      /* NEWCODE */
      if (this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE */
      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
      const tileTop = slot.y - grid.tileHeight / 2;
      const tileBottom = slot.y + grid.tileHeight / 2;
      runtime.image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    });
    for (const image of this.opponentDiscardTiles) {
      if (!image.active) continue;
      const tileTop = image.y - grid.tileHeight / 2;
      const tileBottom = image.y + grid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    }
  }
  private discardTileDepth(): number {
    return 35;
  }

  private playableDiscardDropRect(): Phaser.Geom.Rectangle {
    const top =
      this.layout.topExposure.y +
      this.layout.topExposure.height +
      this.layout.tableOuter.height * 0.025;

    const bottom =
      this.layout.bottomExposure.y -
      this.layout.tableOuter.height * 0.018;

    const left =
      this.layout.leftExposure.x +
      this.layout.leftExposure.width +
      this.layout.tableOuter.width * 0.025;

    const right =
      this.layout.rightExposure.x -
      this.layout.tableOuter.width * 0.025;

    return new Phaser.Geom.Rectangle(
      left,
      top,
      Math.max(1, right - left),
      Math.max(1, bottom - top),
    );
  }

  private isInsidePlayableDiscardArea(x: number, y: number): boolean {
    if (this.tablePhase !== GamePhaseEnum.PLAYING) {
      return false;
    }

    return Phaser.Geom.Rectangle.Contains(
      this.playableDiscardDropRect(),
      x,
      y,
    );
  }
  private isInsidePlayablePassDropArea(x: number, y: number): boolean {
    if (!this.isPassingPhase()) {
      return false;
    }

    return Phaser.Geom.Rectangle.Contains(
      this.playableDiscardDropRect(),
      x,
      y,
    );
  }
  public playCharlestonRound(items: readonly PassAnimationItem[]): void {
    this.animationManager.playCharlestonRound(
      items,
      this.layout,
      () => {
        this.game.events.emit(
          "charleston:animation-complete",
          [...this.selectedIds],
        );
      },
    );
  }

  public debugPlayCharleston(): void {
    this.playCharlestonRound([
      { from: "top", to: "right", tileCount: 3, },
      { from: "right", to: "bottom", tileCount: 3, },
      { from: "bottom", to: "left", tileCount: 3, },
      { from: "left", to: "top", tileCount: 3, }
    ]);
  }

  private showJokerWarning(runtime: TileRuntime): void {
    if (!this.isPassingPhase() || !this.isJoker(runtime.vm.tile_id!) || runtime.zone !== "rack") return;

    if (this.jokerTooltip) {
      this.jokerTooltip.destroy();
    }

    const container = this.add.container(runtime.image.x, runtime.image.y - this.layout.bottomTileLayout.height * 0.8).setDepth(150);
    const bg = this.add.graphics();
    /* OLDCODE
    const text = this.add.text(0, 0, "Joker cannot pass during Charleston", {
    OLDCODE */
    /* NEWCODE */
    const text = this.add.text(0, 0, "A Joker cannot be passed during the Charleston.", {
      /* NEWCODE */
      fontSize: "14px",
      color: "#ffffff",
      fontFamily: "Arial",
      fontStyle: "bold"
    }).setOrigin(0.5);

    const bounds = text.getBounds();
    bg.fillStyle(0x000000, 0.8);
    bg.fillRoundedRect(-bounds.width / 2 - 10, -bounds.height / 2 - 5, bounds.width + 20, bounds.height + 10, 8);

    container.add([bg, text]);

    container.setAlpha(0);
    this.tweens.add({
      targets: container,
      alpha: 1,
      duration: 150,
      yoyo: true,
      hold: 2500,
      onComplete: () => {
        container.destroy();
        if (this.jokerTooltip === container) {
          this.jokerTooltip = undefined;
        }
      }
    });
    this.jokerTooltip = container;
  }

  private snapTileToPassWaiting(runtime: TileRuntime): void {
    /* NEWCODE */
    // Clear active hint highlights when moving a tile to Charleston pass
    this.clearHintHighlights();
    /* NEWCODE */
    if (!this.isPassingPhase() || runtime.zone !== "rack") {
      this.returnTileToSlot(runtime);
      return;
    }
    if (this.passWaitingTileIds.length >= 3) {
      this.returnTileToSlot(runtime);
      return;
    }

    // American Mahjong rule: jokers cannot be passed during Charleston.
    if (this.isJoker(runtime.vm.tile_id!)) {
      this.returnTileToSlot(runtime);
      return;
    }

    this.removeFromRackOrder(runtime.vm.tile_id!);
    this.reindexRackRuntimeSlots();

    runtime.zone = "pass";
    runtime.selected = false;
    runtime.isDragging = false;

    this.selectedIds.delete(runtime.vm.tile_id!);
    runtime.image.clearTint();
    runtime.image.setAlpha(1);
    runtime.image.setDepth(90);

    this.passFlowManager.addPassWaitingTile(runtime.vm.tile_id!);
    this.ensurePassCloseButton(runtime.vm.tile_id!);

    this.playHaptic("tile-pass");
    this.playSfx("tile-pass-waiting");
    this.layoutRackTiles(true);
    this.layoutPassWaitingTiles(true);
    this.callbacks.onSelectionChanged([...this.selectedIds]);
  }

  private returnPassTileToRack(tileId: number): void {
    /* NEWCODE */
    // Clear active hint highlights when returning pass tile to rack
    this.clearHintHighlights();
    /* NEWCODE */
    const runtime = this.tileMap.get(tileId);
    if (!runtime) return;
    if (runtime.zone !== "pass") return;
    this.playHaptic("tile-return");

    const close = this.passCloseButtons.get(tileId);
    close?.disableInteractive();

    this.tweens.killTweensOf(runtime.image);

    this.playSfx("tile-return");
    if (close) {
      this.tweens.killTweensOf(close);
      this.tweens.add({
        targets: close,
        alpha: 0,
        scaleX: 0.65,
        scaleY: 0.65,
        duration: 90,
        ease: "Sine.easeOut",
      });
    }

    const startWidth = runtime.image.displayWidth;
    const startHeight = runtime.image.displayHeight;

    const rackWidth = Math.round(this.layout.bottomTileLayout.width);
    const rackHeight = Math.round(this.layout.bottomTileLayout.height);

    this.removeFromPassWaiting(tileId);

    runtime.zone = "rack";
    runtime.selected = false;
    runtime.isDragging = false;

    this.selectedIds.delete(tileId);
    runtime.image.clearTint();

    this.removeFromRackOrder(tileId);
    this.rackOrder.push(tileId);
    this.reindexRackRuntimeSlots();

    this.layoutPassWaitingTiles(true);
    this.updatePassButtonState();
    this.callbacks.onSelectionChanged([...this.selectedIds]);

    const targetIndex = this.rackOrder.length;
    const targetSlot =
      this.layout.bottomTileLayout.slots[targetIndex] ??
      this.layout.bottomTileLayout.slots[this.layout.bottomTileLayout.slots.length - 1] ??
      {
        x: this.layout.bottomRack.x + this.layout.bottomRack.width / 2,
        y: this.layout.bottomRack.y + this.layout.bottomRack.height / 2,
      };

    /* OLDCODE
    runtime.image.setDepth(140);
    runtime.image.disableInteractive();

    const progress = { value: 0 };

    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 320,
      ease: "Cubic.easeInOut",
      onUpdate: () => {

        const growProgress = Phaser.Math.Clamp((progress.value - 0.55) / 0.45, 0, 1);
        const easedGrow = Phaser.Math.Easing.Sine.Out(growProgress);

        const width = Phaser.Math.Linear(startWidth, rackWidth, easedGrow);
        const height = Phaser.Math.Linear(startHeight, rackHeight, easedGrow);

        runtime.image.setDisplaySize(width, height);
      },
    });

    this.tweens.add({
      targets: runtime.image,
      x: Math.round(targetSlot.x),
      y: Math.round(targetSlot.y),
      angle: 0,
      duration: 320,
      ease: "Cubic.easeInOut",
      onComplete: () => {

        runtime.image.setAlpha(1);
        runtime.image.setDepth(30);
        runtime.image.setAngle(0);
        runtime.image.setDisplaySize(rackWidth, rackHeight);
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });

        this.layoutRackTiles(false);
      },
    });
    OLDCODE */
    /* NEWCODE */
    runtime.image.setDepth(140);

    // Keep tile interactive immediately so it never gets stuck in a disabled state if tween is interrupted
    runtime.image.setInteractive({
      useHandCursor: true,
      draggable: true,
      pixelPerfect: false,
    });
    this.input.setDraggable(runtime.image, true);

    const progress = { value: 0 };

    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 320,
      ease: "Cubic.easeInOut",
      onUpdate: () => {
        const growProgress = Phaser.Math.Clamp((progress.value - 0.55) / 0.45, 0, 1);
        const easedGrow = Phaser.Math.Easing.Sine.Out(growProgress);

        const width = Phaser.Math.Linear(startWidth, rackWidth, easedGrow);
        const height = Phaser.Math.Linear(startHeight, rackHeight, easedGrow);

        runtime.image.setDisplaySize(width, height);
      },
    });

    this.tweens.add({
      targets: runtime.image,
      x: Math.round(targetSlot.x),
      y: Math.round(targetSlot.y),
      angle: 0,
      duration: 320,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        runtime.image.setAlpha(1);
        runtime.image.setDepth(30);
        runtime.image.setAngle(0);
        runtime.image.setDisplaySize(rackWidth, rackHeight);
        runtime.image.setInteractive({
          useHandCursor: true,
          draggable: true,
          pixelPerfect: false,
        });
        this.input.setDraggable(runtime.image, true);

        this.layoutRackTiles(false);
      },
    });
    /* NEWCODE */
  }


  private removeFromPassWaiting(tileId: number): void {
    this.passFlowManager.removePassWaitingTile(tileId);

    const close = this.passCloseButtons.get(tileId);
    close?.destroy();
    this.passCloseButtons.delete(tileId);
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
  }

  /* OLDCODE
  private ensurePassCloseButton(tileId: number): void {
    if (this.passCloseButtons.has(tileId)) return;
  OLDCODE */
  /* NEWCODE */
  private ensurePassCloseButton(tileId: number): void {
    const existing = this.passCloseButtons.get(tileId);
    if (existing) {
      existing.setVisible(true);
      /* OLDCODE
      existing.setAlpha(1);
      existing.setDepth(150);
      const radius = this.passCloseButtonRadius();
      existing.setInteractive(new Phaser.Geom.Circle(0, 0, radius * 1.5), Phaser.Geom.Circle.Contains);
      OLDCODE */
      /* NEWCODE */
      existing.setAlpha(0.001).disableInteractive().setDepth(150);
      /* NEWCODE */
      return;
    }
    /* NEWCODE */

    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);

    const label = this.add
      .text(0, 0, "×", {
        fontFamily: FONT_FAMILY,
        fontSize: `${Math.round(radius * 1.45)}px`,
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    /* OLDCODE
    const button = this.add.container(0, 0, [circle, label]).setDepth(130);

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );

    button.on("pointerdown", (event: Phaser.Input.Pointer) => {
      event.event?.stopPropagation?.();
      this.returnPassTileToRack(tileId);
    });
    OLDCODE */
    /* NEWCODE */
    const button = this.add
      .container(0, 0, [circle, label])
      .setDepth(130)
      .setAlpha(0.001)
      .disableInteractive();
    /* NEWCODE */

    this.passCloseButtons.set(tileId, button);
  }

  private passCloseButtonRadius(): number {
    const size = this.passTileDisplaySize(this.currentPassDestination);
    const minSide = Math.min(size.width, size.height);

    return Phaser.Math.Clamp(
      Math.round(minSide * 0.12),
      5,
      10,
    );
  }

  private resizePassCloseButton(button: Phaser.GameObjects.Container): void {
    const radius = this.passCloseButtonRadius();

    const circle = button.list[0] as Phaser.GameObjects.Arc;
    const label = button.list[1] as Phaser.GameObjects.Text;

    circle.setRadius(radius);
    label.setFontSize(Math.round(radius * 1.45));

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );
  }

  private layoutPassWaitingArea(): void {
    if (this.passWaitingAreaGraphics) {
      this.passWaitingAreaGraphics.clear();
    }
  }

  // Positions all tiles currently sitting in the PASS waiting area.
  private layoutPassWaitingTiles(animate: boolean): void {
    const ids = [...this.passWaitingTileIds];
    const targets = this.passAreaTargets(this.currentPassDestination, ids.length);
    const angle = this.passTileAngle(this.currentPassDestination);
    const size = this.passTileDisplaySize(this.currentPassDestination);
    this.animationManager.layoutPassWaitingTiles(
      ids.map((id) => ({ id, image: this.tileMap.get(id)?.image })),
      targets,
      size,
      angle,
      animate,
      (tileId) => this.positionPassCloseButton(tileId),
    );
  }
  private positionPassCloseButton(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    const close = this.passCloseButtons.get(tileId);

    if (!runtime || !close) return;

    const size = this.passTileDisplaySize(this.currentPassDestination);
    const closeRadius = this.passCloseButtonRadius();

    const corner = this.rotatedTileCorner(
      runtime.image.x,
      runtime.image.y,
      size.width,
      size.height,
      runtime.image.angle,
      "top-right",
    );

    /* OLDCODE
    const outwardX = corner.x - runtime.image.x;
    const outwardY = corner.y - runtime.image.y;
    const length = Math.max(1, Math.hypot(outwardX, outwardY));

    close.setPosition(
      Math.round(corner.x),
      Math.round(corner.y),
    );

    this.resizePassCloseButton(close);
    OLDCODE */
    /* NEWCODE */
    const outwardX = corner.x - runtime.image.x;
    const outwardY = corner.y - runtime.image.y;
    const length = Math.max(1, Math.hypot(outwardX, outwardY));

    // Shift close button slightly outward from corner to prevent being covered by overlapping neighbor tiles
    const offsetX = (outwardX / length) * (closeRadius * 0.6);
    const offsetY = (outwardY / length) * (closeRadius * 0.6);

    close.setPosition(
      Math.round(corner.x + offsetX),
      Math.round(corner.y + offsetY),
    );
    close.setVisible(true);
    /* OLDCODE
    close.setAlpha(1);
    OLDCODE */
    /* NEWCODE */
    close.setAlpha(0.001);
    /* NEWCODE */
    close.setDepth(150);

    this.resizePassCloseButton(close);
    /* NEWCODE */
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */
    /* NEWCODE */
  }

  /* NEWCODE */
  private publishTileCloseButtonsOverlay(): void {
    if (!this.callbacks.onTileCloseButtonsOverlay) return;
    const size = Math.max(16, Math.round(this.passCloseButtonRadius() * 2));
    const buttons: { tileId: number; kind: "pass" | "exposure"; x: number; y: number; size: number }[] = [];

    this.passCloseButtons.forEach((button, tileId) => {
      if (!button.visible || !this.passWaitingTileIds.includes(tileId)) return;
      buttons.push({
        tileId,
        kind: "pass",
        x: Math.round(button.x),
        y: Math.round(button.y),
        size,
      });
    });

    this.exposureCloseButtons.forEach((button, tileId) => {
      if (!button.visible) return;
      buttons.push({
        tileId,
        kind: "exposure",
        x: Math.round(button.x),
        y: Math.round(button.y),
        size,
      });
    });

    this.callbacks.onTileCloseButtonsOverlay(buttons);
  }
  /* NEWCODE */

  private rotatedTileCorner(
    centerX: number,
    centerY: number,
    width: number,
    height: number,
    angleDeg: number,
    corner: "top-right" | "top-left" | "bottom-right" | "bottom-left",
  ): Point {
    const local = (() => {
      switch (corner) {
        case "top-right":
          return { x: width / 2, y: -height / 2 };

        case "top-left":
          return { x: -width / 2, y: -height / 2 };

        case "bottom-right":
          return { x: width / 2, y: height / 2 };

        case "bottom-left":
          return { x: -width / 2, y: height / 2 };
      }
    })();

    const angle = Phaser.Math.DegToRad(angleDeg);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
      x: centerX + local.x * cos - local.y * sin,
      y: centerY + local.x * sin + local.y * cos,
    };
  }
  private isInsidePassWaitingArea(x: number, y: number): boolean {
    const rect = this.passDropRectForSeat(this.currentPassDestination);

    return this.tileInteractionManager.isPointInsideRect(rect, x, y);
  }

  private passDropRectForSeat(seat: TableSeat): Rect {

    const targets = this.passAreaTargets(seat, 3);
    const size = this.passTileDisplaySize(seat);

    if (targets.length === 0) {
      return this.passWaitingAreaRect(seat);
    }

    const padding = Math.max(
      14,
      Math.round(Math.max(size.width, size.height) * 0.42),
    );

    const halfWidth =
      seat === "left" || seat === "right"
        ? size.height / 2
        : size.width / 2;

    const halfHeight =
      seat === "left" || seat === "right"
        ? size.width / 2
        : size.height / 2;

    const minX =
      Math.min(...targets.map((target) => target.x - halfWidth)) -
      padding;

    const maxX =
      Math.max(...targets.map((target) => target.x + halfWidth)) +
      padding;

    const minY =
      Math.min(...targets.map((target) => target.y - halfHeight)) -
      padding;

    const maxY =
      Math.max(...targets.map((target) => target.y + halfHeight)) +
      padding;

    return {
      x: Math.round(minX),
      y: Math.round(minY),
      width: Math.round(maxX - minX),
      height: Math.round(maxY - minY),
    };
  }

  private passWaitingAreaRect(seat: "top" | "right" | "bottom" | "left"): Rect {
    const size = this.passTileDisplaySize(seat);
    const padding = Math.max(8, size.width * 0.22);

    if (seat === "right") {
      const width = size.height + padding * 2;
      const height = size.width * 3 + padding * 2;

      return {
        x: this.layout.rightExposure.x - width - padding,
        y: this.layout.rightExposure.y + this.layout.rightExposure.height / 2 - height / 2,
        width,
        height,
      };
    }

    if (seat === "left") {
      const width = size.height + padding * 2;
      const height = size.width * 3 + padding * 2;

      return {
        x: this.layout.leftExposure.x + this.layout.leftExposure.width + padding,
        y: this.layout.leftExposure.y + this.layout.leftExposure.height / 2 - height / 2,
        width,
        height,
      };
    }

    if (seat === "top") {
      const width = size.width * 3 + padding * 2;
      const height = size.height + padding * 2;
      /* OLDCODE
      return {
        x: this.layout.topExposure.x + this.layout.topExposure.width / 2 - width / 2,
        y: this.layout.topExposure.y + this.layout.topExposure.height + padding,
        width,
        height,
      };
      OLDCODE */
      /* NEWCODE */
      const topHudBottom = Math.max(
        this.layout.topExposure.y + this.layout.topExposure.height + 38,
        this.layout.discardArea?.y ?? 0,
      );

      return {
        x: this.layout.topExposure.x + this.layout.topExposure.width / 2 - width / 2,
        y: topHudBottom,
        width,
        height,
      };
      /* NEWCODE */
    }

    const width = size.width * 3 + padding * 2;
    const height = size.height + padding * 2;

    return {
      x: this.layout.bottomExposure.x + this.layout.bottomExposure.width / 2 - width / 2,
      y: this.layout.bottomExposure.y - height - padding,
      width,
      height,
    };
  }
  private passAreaTargets(seat: TableSeat, count: number): readonly Point[] {
    const rect = this.passWaitingAreaRect(seat);
    const size = this.passTileDisplaySize(seat);
    const step = size.width * 0.9;

    if (seat === "right" || seat === "left") {
      const x = rect.x + rect.width / 2;
      const startY = rect.y + rect.height / 2 - step * (count - 1) / 2;

      return Array.from({ length: count }, (_, index) => ({
        x,
        y: startY + index * step,
      }));
    }

    /* OLDCODE
    const y =
      seat === "top"
        ? this.layout.topExposure.y +
        this.layout.topExposure.height +
        Math.round(size.height * 0.82)
        : rect.y + rect.height / 2;
    OLDCODE */
    /* NEWCODE */
    const y = rect.y + rect.height / 2;
    /* NEWCODE */

    const startX = rect.x + rect.width / 2 - step * (count - 1) / 2;

    return Array.from({ length: count }, (_, index) => ({
      x: startX + index * step,
      y,
    }));
  }

  private passTileDisplaySize(seat: "top" | "right" | "bottom" | "left"): {
    readonly width: number;
    readonly height: number;
  } {
    const rackWidth = this.layout.bottomTileLayout.width;

    const isMobilePortrait = this.layout.metrics.isMobile && this.layout.metrics.isPortrait;
    const sizeMultiplier = isMobilePortrait ? 0.96 : 0.82;

    const width = Math.round(
      Phaser.Math.Clamp(
        rackWidth * sizeMultiplier,
        rackWidth * 0.72,
        rackWidth * 1.1,
      ),
    );

    const height = Math.round(width * this.config.rack.tileAspect);

    return { width, height };
  }

  private passTileAngle(seat: "top" | "right" | "bottom" | "left"): number {
    switch (seat) {
      case "right":
        return 90;

      case "left":
        return -90;

      case "top":
        return 0;

      case "bottom":
        return 0;
    }
  }

  private canSubmitPassWaitingTiles(): boolean {
    /* NEWCODE: prevent duplicate pass if local seat already submitted (e.g. after reload while waiting) */
    const submittedSeats = (this.charlestonState as any)?.submitted_table_seats as readonly TableSeat[] | undefined;
    if (Array.isArray(submittedSeats) && submittedSeats.includes("bottom")) {
      return false;
    }
    return this.passFlowManager.canSubmitPassWaitingTiles();
  }
  /* OLDCODE
  private submitPassWaitingTiles(): void {
    if (this.isBotPassVisualAnimating) return;
    if (!this.passFlowManager.beginSubmission()) return;
  OLDCODE */
  /* NEWCODE */
  private submitPassWaitingTiles(): void {
    /* NEWCODE */
    if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
      this.callbacks.onWsBlockedAction?.("pass tiles");
      return;
    }
    /* NEWCODE */
    if (this.botPassVisualTiles.length === 0) {
      this.isBotPassVisualAnimating = false;
    }
    if (this.isBotPassVisualAnimating) {
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
    }
    if (!this.passFlowManager.beginSubmission()) return;
    /* NEWCODE */
    this.passSubmissionGeneration += 1;
    const submissionGen = this.passSubmissionGeneration;
    // Clear hint highlights when submitting Charleston pass
    this.clearHintHighlights();
    /* NEWCODE */

    const ids = [...this.passWaitingTileIds];

    ids.forEach((id) => {
      const runtime = this.tileMap.get(id);
      runtime?.image.disableInteractive();

      /* OLDCODE
      const close = this.passCloseButtons.get(id);
      close?.disableInteractive();
      close?.setVisible(false);
      OLDCODE */
      /* NEWCODE */
      const close = this.passCloseButtons.get(id);
      if (close) {
        close.disableInteractive();
        close.destroy();
        this.passCloseButtons.delete(id);
      }
      /* NEWCODE */
    });

    /* NEWCODE */
    // hide the html close buttons now, tiles are leaving the pass area
    this.publishTileCloseButtonsOverlay();
    /* NEWCODE */

    this.passFlowManager.requestSubmissionUiUpdate();
    this.playSfx("pass");

    /* OLDCODE
    let selectedTilesFinished = false;
    let botVisualsFinished = false;

    const finishWhenBothAnimationsComplete = (): void => {
      if (submissionGen !== this.passSubmissionGeneration) return;
      if (!selectedTilesFinished || !botVisualsFinished) return;

      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.botAutoStagedDestination = undefined;

      this.applyPassWaitingResult(ids);

      this.hasCompletedFirstCharlestonVisualPass = true;

      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    };


    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      selectedTilesFinished = true;
      finishWhenBothAnimationsComplete();
    });


    this.animateBotPassVisualsForSubmit(() => {
      botVisualsFinished = true;
      finishWhenBothAnimationsComplete();
    });
    OLDCODE */
    /* NEWCODE */
    let passSubmitted = false;

    const submitPassOnce = (): void => {
      if (passSubmitted) return;
      if (submissionGen !== this.passSubmissionGeneration) return;
      passSubmitted = true;

      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.botAutoStagedDestination = undefined;

      this.applyPassWaitingResult(ids);

      this.hasCompletedFirstCharlestonVisualPass = true;

      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    };

    // NEWCODE: in multi-human games, keep tiles locked in the waiting area and submit immediately;
    // the transfer animation will run in setCharlestonState() once all humans pass and the round advances.
    if (this.callbacks.isMultiHumanGame?.()) {
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.updatePassButtonState();
      // OLDCODE
      // this.callbacks.onPassCompleted({ tileIds: ids });
      // NEWCODE
      this.callbacks.onPassCompleted({ tileIds: ids, direction: this.passDirection });
      return;
    }

    // Safety fallback ensures the WebSocket pass never hangs if a tween is interrupted
    const safetyTimer = this.time.delayedCall(this.animationDuration + 300, () => {
      submitPassOnce();
    });

    this.animatePassWaitingTilesIntoSeatRack(ids, () => {
      safetyTimer.remove(false);
      submitPassOnce();
    });

    // Run bot pass visuals independently so decorative bot tweens never block the server call
    this.animateBotPassVisualsForSubmit(() => {
      if (submissionGen !== this.passSubmissionGeneration) return;
    });
    /* NEWCODE */
  }
  private animatePassWaitingTilesIntoSeatRack(
    ids: readonly number[],
    onFinished: () => void,
  ): void {
    const destination = this.currentPassDestination;
    const endTargets = this.seatRackTargets(destination, 3).slice(0, ids.length);
    const endAngle = this.passTileAngle(destination);
    this.animationManager.animatePassWaitingTilesIntoSeatRack(
      ids.map((id) => ({ id, image: this.tileMap.get(id)?.image })),
      endTargets,
      this.passTileDisplaySize(destination),
      endAngle,
      (clone) => this.passAnimationClones.push(clone),
      onFinished,
    );
  }
  private animateBotPassVisualsForSubmit(onFinished: () => void): void {
    if (
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination
    ) {
      this.commitBotPassVisualTilesToRacks(onFinished);
      return;
    }
    this.animateOpponentPassToWaitingThenRack(onFinished);
  }

  private tryAutoStageBotPassTilesForCurrentDirection(): void {
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;
    if (!this.hasCompletedFirstCharlestonVisualPass) return;
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;

    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;

    if (this.passWaitingTileIds.length > 0) return;

    if (
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination
    ) {
      return;
    }

    this.stageBotPassTilesToWaitingAreaForCurrentDirection();
  }

  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    // OLDCODE
    // const transfers = this.charlestonTransfersForCurrentDirection()
    //   .filter((transfer) => transfer.from !== "bottom");
    // NEWCODE: only auto-stage actual bot seats; connected human opponents stage when submitted_table_seats includes them
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) => transfer.from !== "bottom" && (this.callbacks.isBotSeat ? this.callbacks.isBotSeat(transfer.from) : true));

    if (transfers.length === 0) return;

    this.clearBotPassVisualTiles();

    this.isBotPassVisualAnimating = true;
    this.botAutoStagedDestination = this.currentPassDestination;

    let transfersFinished = 0;

    const finishOneTransfer = (): void => {
      transfersFinished += 1;

      if (transfersFinished < transfers.length) return;

      this.isBotPassVisualAnimating = false;
      this.updatePassButtonState();
    };

    transfers.forEach((transfer) => {
      this.animateBotTransferToWaitingArea(
        transfer.from,
        transfer.to,
        finishOneTransfer,
      );
    });
  }

  private animateOpponentPassToWaitingThenRack(onFinished: () => void): void {
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) => transfer.from !== "bottom");

    if (transfers.length === 0) {
      onFinished();
      return;
    }

    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = true;

    let transfersFinished = 0;

    const finishOneTransfer = (): void => {
      transfersFinished += 1;

      if (transfersFinished < transfers.length) return;

      this.time.delayedCall(this.botPassWaitingPauseMs, () => {
        this.commitBotPassVisualTilesToRacks(() => {
          this.isBotPassVisualAnimating = false;
          onFinished();
        });
      });
    };

    transfers.forEach((transfer) => {
      this.animateBotTransferToWaitingArea(
        transfer.from,
        transfer.to,
        finishOneTransfer,
      );
    });
  }

  /* OLDCODE
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
  ): void {
    const count = 3;
    const sourceTargets = this.passAreaTargets(from, count);
    const targetPoints = this.passAreaTargets(to, count);
  OLDCODE */
  /* OLDCODE
  // Use pass count matching courtesy pass tiles (e.g. 2 tiles)
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
  ): void {
    const isCourtesy = this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
    const count = isCourtesy ? this.passWaitingTileIds.length : 3;
    const sourceTargets = this.passAreaTargets(from, count);
    const targetPoints = this.passAreaTargets(to, count);
  OLDCODE */
  /* NEWCODE */
  // Bot stages 3 visual tiles to waiting area; if count is 0, finish immediately
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
  ): void {
    const count = 3;
    if (count <= 0) {
      onFinished();
      return;
    }
    const sourceTargets = this.passAreaTargets(from, count);
    const targetPoints = this.passAreaTargets(to, count);
    /* NEWCODE */
    const size = this.passTileDisplaySize(to);
    const startAngle = this.passTileAngle(from);
    const endAngle = this.passTileAngle(to);

    let completedTiles = 0;

    const finishOneTile = (): void => {
      completedTiles += 1;

      if (completedTiles === count) {
        onFinished();
      }
    };

    targetPoints.forEach((target, index) => {
      const source =
        sourceTargets[index] ??
        this.seatPassVisualSourcePoint(from);

      const tile = this.createTileBackClone(
        Math.round(source.x),
        Math.round(source.y),
        size.width,
        size.height,
        startAngle,
      );

      tile.setScale(0.74);
      tile.setAlpha(0);
      tile.setDepth(178);

      this.botPassVisualTiles.push({
        id: `bot-pass-${this.botPassVisualSequence++}`,
        from,
        to,
        image: tile,
      });

      this.passAnimationClones.push(tile);

      this.tweens.add({
        targets: tile,
        alpha: 1,
        scaleX: 1,
        scaleY: 1,
        duration: 160,
        delay: index * 55,
        ease: "Sine.easeOut",
      });

      this.tweens.add({
        targets: tile,
        x: Math.round(target.x),
        y: Math.round(target.y),
        angle: endAngle,
        duration: this.botPassMoveDurationMs,
        delay: index * 55,
        ease: "Sine.easeInOut",
        onComplete: finishOneTile,
      });
    });
  }

  private commitBotPassVisualTilesToRacks(onFinished: () => void): void {
    const tiles = [...this.botPassVisualTiles];

    if (tiles.length === 0) {
      onFinished();
      return;
    }

    this.isBotPassVisualAnimating = true;

    const byDestination = new Map<TableSeat, BotPassVisualTile[]>();

    /* OLDCODE
    const isCourtesy = this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
    let bottomTilesToRedirect = 3 - this.passWaitingTileIds.length;
    bottomTilesToRedirect = Math.max(0, Math.min(3, bottomTilesToRedirect));
    OLDCODE */
    /* OLDCODE
    // Courtesy pass does not steal or redirect tiles to other players
    const isCourtesy = this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
    let bottomTilesToRedirect = isCourtesy ? 0 : 3 - this.passWaitingTileIds.length;
    bottomTilesToRedirect = Math.max(0, Math.min(3, bottomTilesToRedirect));
    OLDCODE */
    /* NEWCODE */
    // Redirect extra staged tiles so bottom rack only receives matching passed tile count
    let bottomTilesToRedirect = 3 - this.passWaitingTileIds.length;
    bottomTilesToRedirect = Math.max(0, Math.min(3, bottomTilesToRedirect));
    /* NEWCODE */

    tiles.forEach((tile) => {
      let finalTo = tile.to;

      if (finalTo === "bottom" && bottomTilesToRedirect > 0) {
        finalTo = this.currentPassDestination;
        bottomTilesToRedirect--;
      }

      const group = byDestination.get(finalTo) ?? [];
      group.push(tile);
      byDestination.set(finalTo, group);
    });

    let groupsFinished = 0;

    const finishOneGroup = (): void => {
      groupsFinished += 1;

      if (groupsFinished < byDestination.size) return;

      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      onFinished();
    };

    byDestination.forEach((group, seat) => {
      let targets = this.seatRackTargets(seat, group.length);
      if (seat === this.currentPassDestination && group.length === 3 - this.passWaitingTileIds.length) {
        targets = this.seatRackTargets(seat, 3).slice(this.passWaitingTileIds.length);
      }
      const endAngle = this.passTileAngle(seat);

      let completedTiles = 0;

      const finishOneTile = (): void => {
        completedTiles += 1;

        if (completedTiles === group.length) {
          finishOneGroup();
        }
      };

      group.forEach((tile, index) => {
        const target = targets[index];

        if (!target) {
          tile.image.destroy();
          finishOneTile();
          return;
        }

        this.tweens.killTweensOf(tile.image);

        /* OLDCODE
        this.tweens.add({
          targets: tile.image,
          x: Math.round(target.x),
          y: Math.round(target.y),
          angle: endAngle,
          scaleX: 0.74,
          scaleY: 0.74,
          alpha: 0,
          duration: this.botPassCommitDurationMs,
          delay: index * 45,
          ease: "Sine.easeInOut",
          onComplete: () => {
            tile.image.destroy();
            finishOneTile();
          },
        });
        OLDCODE */
        /* NEWCODE */
        this.tweens.add({
          targets: tile.image,
          x: Math.round(target.x),
          y: Math.round(target.y),
          angle: endAngle,
          scaleX: 0.74,
          scaleY: 0.74,
          alpha: 1,
          duration: Math.max(380, this.botPassCommitDurationMs - 60),
          delay: index * 45,
          ease: "Sine.easeInOut",
          onComplete: () => {
            // Disappear tile with fade & sink animation at the rack
            this.tweens.add({
              targets: tile.image,
              scaleX: 0.42,
              scaleY: 0.42,
              alpha: 0,
              duration: 250,
              ease: "Sine.easeIn",
              onComplete: () => {
                tile.image.destroy();
                finishOneTile();
              },
            });
          },
        });
        /* NEWCODE */
      });
    });
  }

  private charlestonTransfersForCurrentDirection(): readonly CharlestonVisualTransfer[] {
    const seats: readonly TableSeat[] = ["bottom", "right", "top", "left"];

    return seats.map((from) => ({
      from,
      to: this.charlestonDestinationForSeat(from, this.currentPassDestination),
      includeBottom: from === "bottom",
    }));
  }

  private charlestonDestinationForSeat(
    seat: TableSeat,
    direction: TableSeat,
  ): TableSeat {
    if (direction === "right") {
      switch (seat) {
        case "bottom": return "right";
        case "right": return "top";
        case "top": return "left";
        case "left": return "bottom";
      }
    }

    if (direction === "left") {
      switch (seat) {
        case "bottom": return "left";
        case "left": return "top";
        case "top": return "right";
        case "right": return "bottom";
      }
    }
    switch (seat) {
      case "bottom": return "top";
      case "top": return "bottom";
      case "left": return "right";
      case "right": return "left";
    }
  }

  private seatPassVisualSourcePoint(seat: TableSeat): Point {
    const points = this.passAreaTargets(seat, 3);
    return points[1] ?? {
      x: this.layout.tableOuter.x + this.layout.tableOuter.width / 2,
      y: this.layout.tableOuter.y + this.layout.tableOuter.height / 2,
    };
  }

  private relayoutBotPassVisualTilesAfterResize(): void {
    if (this.botPassVisualTiles.length === 0) return;
    const groups = new Map<string, BotPassVisualTile[]>();

    for (const tile of this.botPassVisualTiles) {
      const key = `${tile.from}:${tile.to}`;
      const group = groups.get(key) ?? [];

      group.push(tile);
      groups.set(key, group);
    }

    groups.forEach((group, key) => {
      const [, to] = key.split(":") as [TableSeat, TableSeat];

      const targets = this.passAreaTargets(to, group.length);
      const angle = this.passTileAngle(to);

      group.forEach((tile, index) => {
        const target = targets[index];

        if (!target) return;

        this.tweens.killTweensOf(tile.image);

        tile.image
          .setVisible(true)
          .setActive(true)
          .setAlpha(1)
          .setScale(1)
          .setDepth(178)
          .setAngle(angle)
          .setPosition(
            Math.round(target.x),
            Math.round(target.y),
          );
      });
    });
  }
  private clearBotPassVisualTiles(): void {
    const images = new Set<Phaser.GameObjects.GameObject>(
      this.botPassVisualTiles.map((tile) => tile.image),
    );

    this.botPassVisualTiles.forEach((tile) => {
      this.tweens.killTweensOf(tile.image);

      if (tile.image.scene) {
        tile.image.destroy();
      }
    });

    this.passAnimationClones = this.passAnimationClones.filter(
      (clone) => !images.has(clone),
    );

    /* OLDCODE
      this.botPassVisualTiles.length = 0;
    }
    OLDCODE */
    /* NEWCODE */
    this.botPassVisualTiles.length = 0;
    this.isBotPassVisualAnimating = false;
  }
  /* NEWCODE */

  private createTileBackClone(
    x: number,
    y: number,
    width: number,
    height: number,
    angle: number,
  ): Phaser.GameObjects.Container {
    const radius = Math.max(4, Math.min(width, height) * 0.12);
    const strokeWidth = Math.max(1, Math.round(Math.min(width, height) * 0.045));

    const graphics = this.add.graphics();

    graphics.fillStyle(0xffffff, 1);
    graphics.fillRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );

    graphics.lineStyle(strokeWidth, 0xd9d9d9, 1);
    graphics.strokeRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      radius,
    );

    const innerInset = Math.max(3, Math.min(width, height) * 0.08);
    const innerRadius = Math.max(3, radius - innerInset * 0.35);

    graphics.lineStyle(1, 0xf1f5f9, 1);
    graphics.strokeRoundedRect(
      -width / 2 + innerInset,
      -height / 2 + innerInset,
      width - innerInset * 2,
      height - innerInset * 2,
      innerRadius,
    );

    return this.add
      .container(x, y, [graphics])
      .setAngle(angle)
      .setDepth(180)
      .setScale(0, 1)
      .setAlpha(1);
  }

  private seatRackTargets(
    seat: "top" | "right" | "bottom" | "left",
    count: number,
  ): readonly Point[] {
    const size = this.passTileDisplaySize(seat);

    if (seat === "right") {
      const x = this.layout.rightExposure.x + this.layout.rightExposure.width / 2;
      const step = size.width * 0.82;
      const startY =
        this.layout.rightExposure.y +
        this.layout.rightExposure.height / 2 -
        (step * (count - 1)) / 2;

      return Array.from({ length: count }, (_, index) => ({
        x: Math.round(x),
        y: Math.round(startY + index * step),
      }));
    }

    if (seat === "left") {
      const x = this.layout.leftExposure.x + this.layout.leftExposure.width / 2;
      const step = size.width * 0.82;
      const startY =
        this.layout.leftExposure.y +
        this.layout.leftExposure.height / 2 -
        (step * (count - 1)) / 2;

      return Array.from({ length: count }, (_, index) => ({
        x: Math.round(x),
        y: Math.round(startY + index * step),
      }));
    }

    if (seat === "top") {
      const y = this.layout.topExposure.y + this.layout.topExposure.height / 2;
      const step = size.width * 0.82;
      const startX =
        this.layout.topExposure.x +
        this.layout.topExposure.width / 2 -
        (step * (count - 1)) / 2;

      return Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * step),
        y: Math.round(y),
      }));
    }

    const y = this.layout.bottomExposure.y + this.layout.bottomExposure.height / 2;
    const step = size.width * 0.82;
    const startX =
      this.layout.bottomExposure.x +
      this.layout.bottomExposure.width / 2 -
      (step * (count - 1)) / 2;

    return Array.from({ length: count }, (_, index) => ({
      x: Math.round(startX + index * step),
      y: Math.round(y),
    }));
  }

  private applyPassWaitingResult(ids: readonly number[]): void {
    this.passFlowManager.applyPassWaitingResult(ids, {
      onTileRemoved: (runtime) => {
        runtime.image.disableInteractive();
        runtime.image.setVisible(false);
      },
      /* OLDCODE
      onCloseButtonRemoved: (tileId) => {
        const close = this.passCloseButtons.get(tileId);
        if (close) {
          close.disableInteractive();
          close.setVisible(false);
        }
      },
      OLDCODE */
      /* NEWCODE */
      onCloseButtonRemoved: (tileId) => {
        const close = this.passCloseButtons.get(tileId);
        if (close) {
          close.disableInteractive();
          close.destroy();
          this.passCloseButtons.delete(tileId);
        }
        /* NEWCODE */
        this.publishTileCloseButtonsOverlay();
        /* NEWCODE */
      },
      /* NEWCODE */
      onSelectionChanged: () => this.callbacks.onSelectionChanged([]),
      onPassCompleted: (payload) => this.callbacks.onPassCompleted(payload),
      onLayoutRequested: () => this.resize(this.scale.width, this.scale.height),
    });
  }


  private updatePassButtonState(): void {
    /* console.log('[DEBUG] updatePassButtonState called with:', {
      tablePhase: this.tablePhase,
      passWaitingCount: this.passWaitingTileIds.length,
      canSubmitPass: this.passFlowManager.canSubmitPassWaitingTiles(),
      isPassAnimating: this.isPassAnimating,
      isPickAnimating: this.isPickAnimating,
      wallTileCount: this.wallTileCount,
      canPickFromWall: this.canPickFromWall(true),
      canDiscard: this.canDiscard,
      isPersonalTurn: this.stateManager.isPersonalTurn,
      rackLength: this.rackOrder.length,
      exposedCount: this.calledBottomExposureTiles.filter((tile) => tile.active).length
    }); */
    this.uiLayoutManager.updatePassButtonState({
      layout: this.layout,
      tablePhase: this.tablePhase,
      passWaitingCount: this.passWaitingTileIds.length,
      canSubmitPass: this.passFlowManager.canSubmitPassWaitingTiles(),
      isPassAnimating: this.isPassAnimating,
      isPickAnimating: this.isPickAnimating,
      wallTileCount: this.wallTileCount,
      canPickFromWall: this.canPickFromWall(true),
      canDiscard: this.canDiscard,
    });

    this.uiLayoutManager.layoutPickSeatSelector(
      this.layout,
      this.tablePhase,
      this.pickTargetSeat,
    );
  }
  private playHaptic(type: GameHapticType): void {
    this.soundManager.playHaptic(type);
  }


  private playSfx(id: TableSfxId): void {
    this.soundManager.playSfx(id);
  }

  private layoutPickSeatSelector(): void {
    this.uiLayoutManager.layoutPickSeatSelector(
      this.layout,
      this.tablePhase,
      this.pickTargetSeat,
    );
  }


  private pickTileForSeat(seat: TableSeat): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING) return;
    if (this.isPickAnimating) return;
    if (this.wallTileCount < 0) return;
    if (!this.canPickFromWall()) return;

    this.isPickAnimating = true;
    // Removed local decrement since it's driven by server "wall:set-count" event.

    this.updateWallCountText();
    this.updatePassButtonState();

    const pickedTile = seat === "bottom" ? this.createMockPickedTile() : undefined;

    this.animateWallTileToSeat(seat, pickedTile, undefined, () => {
      if (seat === "bottom" && pickedTile) {
        this.addMockPickedTileToRack(pickedTile);
      }

      this.isPickAnimating = false;
      this.updatePassButtonState();
      this.updateInstructionText();
    });
  }

  private animateWallTileToSeat(
    seat: TableSeat,
    pickedTile: GameTileEntity | undefined,
    targetPoint: Point | undefined,
    onComplete: () => void,
  ): void {
    const source = this.wallTileSourcePoint();
    const target = targetPoint ?? this.pickTargetPointForSeat(seat);

    // Bottom seat: perfectly smooth linear scale from small size to rack size.
    // Animating displayWidth/Height prevents raw texture scaling bugs.
    if (seat === "bottom" && pickedTile) {
      const rackSize = this.layout.bottomTileLayout;
      const smallSize = this.passTileDisplaySize(seat);

      const clone = this.createTileFrontPickClone(
        pickedTile,
        source.x,
        source.y,
        rackSize.width,
        rackSize.height,
      );

      // Start exactly at the small size
      clone.setDisplaySize(smallSize.width, smallSize.height);
      clone.setAlpha(1).setDepth(190);

      this.tweens.add({
        targets: clone,
        x: target.x,
        y: target.y,
        displayWidth: rackSize.width,
        displayHeight: rackSize.height,
        duration: this.pickAnimationDurationForSeat(seat) * 0.6,
        ease: "Linear", // perfectly even scale, no sudden jumps
        onComplete: () => {
          clone.destroy();
          onComplete();
        }
      });
      return;
    }

    const size = this.pickAnimationTileSize(seat);
    const startSize = this.wallTileBoxSize();

    const startScale = Phaser.Math.Clamp(
      startSize.height / size.height,
      0.35,
      0.72,
    );

    const clone =
      seat === "bottom" && pickedTile
        ? this.createTileFrontPickClone(
          pickedTile,
          source.x,
          source.y,
          size.width,
          size.height,
        )
        : this.createTileBackClone(
          source.x,
          source.y,
          size.width,
          size.height,
          0,
        );

    this.animationManager.animateWallPick(
      clone,
      target,
      this.pickTileAngleForSeat(seat),
      this.pickAnimationDurationForSeat(seat),
      startScale,
      seat === "bottom",
      onComplete,
      this.pickAnimationFinalScaleForDevice(seat),
      this.pickAnimationGrowStartForDevice(),
    );
  }
  private pickAnimationFinalScaleForDevice(seat: TableSeat): number {
    const width = this.layout.canvas.width;
    const height = this.layout.canvas.height;

    const isPhonePortrait =
      height >= width &&
      width <= 520;

    const isPhoneLandscape =
      width > height &&
      height <= 520 &&
      width <= 980;

    const isTabletPortrait =
      height >= width &&
      width > 520 &&
      width <= 1180 &&
      height <= 1400;

    const isTabletLandscape =
      width > height &&
      width > 760 &&
      width <= 1180 &&
      height > 520 &&
      height <= 900;

    if (seat === "bottom") {
      return 1;
    }

    if (isPhonePortrait) return 0.58;
    if (isPhoneLandscape) return 0.60;
    if (isTabletPortrait) return 0.74;
    if (isTabletLandscape) return 0.78;

    return 0.82;
  }

  private pickAnimationGrowStartForDevice(): number {
    const width = this.layout.canvas.width;
    const height = this.layout.canvas.height;

    const isPhone =
      (height >= width && width <= 520) ||
      (width > height && height <= 520 && width <= 980);

    const isTablet =
      (height >= width && width > 520 && width <= 1180 && height <= 1400) ||
      (width > height && width > 760 && width <= 1180 && height > 520 && height <= 900);

    if (isPhone) {
      return 0.84;
    }

    if (isTablet) {
      return 0.70;
    }

    return 0.62;
  }



  private createTileFrontPickClone(
    tile: GameTileEntity,
    x: number,
    y: number,
    width: number,
    height: number,
  ): Phaser.GameObjects.Image {
    const texture = this.gameService.resolve(this.allTiles[tile.tile_id!], Math.round(width));

    if (
      !this.textures.exists(texture.atlasKey) ||
      !this.textures.get(texture.atlasKey).has(texture.frameKey)
    ) {

      const fallback = this.add.image(x, y, TILE_ATLAS_1X_KEY);
      fallback.setOrigin(0.5);
      fallback.setDisplaySize(width, height);
      return fallback;
    }

    const image = this.add.image(x, y, texture.atlasKey, texture.frameKey);
    image.setOrigin(0.5);
    image.setDisplaySize(width, height);
    this.applyTileTextureFilter(image, true);

    return image;
  }



  private pickTileAngleForSeat(seat: TableSeat): number {
    if (seat === "right") return 90;
    if (seat === "left") return -90;

    return 0;
  }

  /**
   * Wall-pick travel time per seat.
   *
   * Kept slow enough to read the tile leaving the wall. The relative pacing is
   * unchanged: the top seat is nearest the wall, the local rack is furthest.
   */
  /* OLDCODE
  private pickAnimationDurationForSeat(seat: TableSeat): number {
    return ANIMATION_SPEED;
  }
  OLDCODE */
  /* NEWCODE */
  private setBotLevelAnimationSpeed(botLevel: BotLevelModeEnum): void {
    switch (botLevel) {
      case BotLevelModeEnum.EASY:
        this.animationDuration = 1000;
        break;
      case BotLevelModeEnum.NORMAL:
        this.animationDuration = 650;
        break;
      case BotLevelModeEnum.FAST:
      default:
        this.animationDuration = 400;
        break;
    }
  }

  private pickAnimationDurationForSeat(seat: TableSeat): number {
    return this.animationDuration;
  }
  /* NEWCODE */

  private pickAnimationTileSize(seat: TableSeat): {
    readonly width: number;
    readonly height: number;
  } {
    return this.passTileDisplaySize(seat);
  }

  private pickTargetPointForSeat(seat: TableSeat): Point {
    if (seat === "bottom") {
      const nextLayout = this.gameLayout.compute(
        this.callbacks.getDeviceLayout(this.scale.width, this.scale.height),
        //this.rackTiles.length + 1,
        Math.max(14, this.rackOrder.length + 1),
        this.config,
        this.safeAreaInsets,
      );

      const nextIndex = this.rackOrder.length;

      return (
        nextLayout.bottomTileLayout.slots[nextIndex] ??
        nextLayout.bottomTileLayout.slots[nextLayout.bottomTileLayout.slots.length - 1] ??
        {
          x: nextLayout.bottomRack.x + nextLayout.bottomRack.width / 2,
          y: nextLayout.bottomRack.y + nextLayout.bottomRack.height / 2,
        }
      );
    }

    if (seat === "top") {
      const rack = this.layout.topExposure;
      return {
        x: Math.round(rack.x + rack.width / 2),
        y: Math.round(rack.y + rack.height / 2),
      };
    }

    if (seat === "left") {
      const rack = this.layout.leftExposure;
      return {
        x: Math.round(rack.x + rack.width / 2),
        y: Math.round(rack.y + rack.height / 2),
      };
    }

    if (seat === "right") {
      const rack = this.layout.rightExposure;
      return {
        x: Math.round(rack.x + rack.width / 2),
        y: Math.round(rack.y + rack.height / 2),
      };
    }

    return {
      x: this.layout.hud.x + this.layout.hud.width / 2,
      y: this.layout.hud.y + this.layout.hud.height / 2,
    };
  }
  private createMockPickedTile(): GameTileEntity {
    const sequence = this.nextMockTileId++;
    const keys = Object.keys(this.allTiles);
    const randomKey = keys[sequence % keys.length] || "1";

    return {
      id: 9999000 + sequence,
      tile_id: Number(randomKey)
    } as GameTileEntity;
  }

  private addMockPickedTileToRack(tile: GameTileEntity): void {

    this.setRack([...this.rackTiles, tile], true);
  }

  /* OLDCODE
  override update(time: number, delta: number): void {
  }
  OLDCODE */
  /* NEWCODE */
  // Update loop: runs every frame to smoothly glide and bounce discard tiles
  override update(time: number, delta: number): void {
    this.updateDiscardSmoothScroll();
  }

  // Smooth scroll helper: handles gliding, momentum friction, and edge bounce-back
  private updateDiscardSmoothScroll(): void {
    const maxScroll = Math.max(0, this.discardMaxScroll);

    // 1. If user is dragging with pointer, let pointermove control the position
    if (this.isScrollingDiscard) {
      return;
    }

    let needsTileUpdate = false;

    // 2. Momentum / Fling gliding (after user swipes and releases)
    if (Math.abs(this.discardVelocityY) > 0.1) {
      this.discardScrollY += this.discardVelocityY;
      this.discardVelocityY *= 0.92; // friction slows down the glide
      this.discardTargetScrollY = Phaser.Math.Clamp(this.discardScrollY, 0, maxScroll);
      needsTileUpdate = true;
    } else {
      this.discardVelocityY = 0;
    }

    // 3. Elastic Bounce-Back (if pulled past top 0 or bottom maxScroll)
    if (this.discardScrollY < 0) {
      this.discardScrollY = Phaser.Math.Linear(this.discardScrollY, 0, 0.15);
      if (Math.abs(this.discardScrollY) < 0.5) {
        this.discardScrollY = 0;
      }
      needsTileUpdate = true;
    } else if (this.discardScrollY > maxScroll) {
      this.discardScrollY = Phaser.Math.Linear(this.discardScrollY, maxScroll, 0.15);
      if (Math.abs(this.discardScrollY - maxScroll) < 0.5) {
        this.discardScrollY = maxScroll;
      }
      needsTileUpdate = true;
    }
    // 4. Smooth Mouse Wheel Gliding (moves smoothly towards target position)
    else if (Math.abs(this.discardScrollY - this.discardTargetScrollY) > 0.5) {
      this.discardScrollY = Phaser.Math.Linear(this.discardScrollY, this.discardTargetScrollY, 0.18);
      needsTileUpdate = true;
    }

    // Refresh tile positions whenever scroll position changes
    if (needsTileUpdate) {
      this.updateDiscardTilePositions();
    }
  }
  /* NEWCODE */
}