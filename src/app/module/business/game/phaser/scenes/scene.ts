// src/app/game/scenes/table.scene.ts
import Phaser from "phaser";
import { ExposurePanelMode, GameTableConfig, PassAnimationItem, PassDirection, Point, Rect, SafeAreaInsets, TableLayout } from "../type";
import { GameCharlestoneStageEnum, GamePhaseEnum, GameTileEntityGSDto, TileCategoryEnumAddon, GamePhaseFirstRoundDirectionEnum, GamePhaseSecondRoundDirectionEnum, GameTurnStageEnum, GameTurnStageEnuAddon, GamePlayActionEnumAddon, GamePlayActionEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { PhaserAnimation } from "../animation";
import { PhaserFlow } from "../flow";
import { PhaserSound } from "../sound";
import { PhaserState } from "../state";
import { PhaserInteraction } from "../interaction";
import { PhaserLayoutUi } from "../layout/ui";
import { ANIMATION_SPEED, CLAIM_DISCARD_FLIGHT_MS, CLAIM_RECOGNITION_BEAT_MS, CLAIM_TRANSFER_FLIGHT_MS, COLOR_AVOCADO, COLOR_AVOCADO_NUM, COLOR_BLUE, COLOR_BLUE_NUM, COLOR_FUSHIA, COLOR_FUSHIA_NUM, COLOR_GRAY_NUM, COLOR_LAVENDER_NUM, FONT_FAMILY, GAME_TABLE_CONFIG, ICON_CARD_SVG, ICON_DEADHAND_HOVER, ICON_DEADHAND_NORMAL, ICON_DEADHAND_PRESSED, ICON_EXITGAME_SVG, ICON_HELP_HOVER, ICON_HELP_NORMAL, ICON_HELP_PRESSED, ICON_HINT_HOVER, ICON_HINT_NORMAL, ICON_HINT_PRESSED, ICON_HINT_SVG, ICON_MORE_SVG, ICON_SETTINGS_HOVER, ICON_SETTINGS_NORMAL, ICON_SETTINGS_PRESSED, ICON_SORT_HOVER, ICON_SORT_NORMAL, ICON_SORT_PRESSED, ICON_SORT_SVG } from "../const";
import { BotPassVisualTile, CharlestonVisualTransfer, DemoDiscardRequest, DiscardGrid, HamburgerMenuActionKey, HudActionKey, MahjongWinCelebration, ResolvedClaimPresentation, SeatAvatarOverlayState, TableOverlayBlockLevel, TableSceneCallbacks, TableSeat, TileCallOffer, TileRuntime, TableSfxConfig, TableSfxId } from "./type";
import { PhaserLayoutGame } from "../layout/game";
import { inject } from "@angular/core";
import { GameHapticType } from "../../type";
import { TILE_ATLAS_1X_JSON, TILE_ATLAS_1X_KEY, TILE_ATLAS_1X_PNG, TILE_ATLAS_2X_JSON, TILE_ATLAS_2X_KEY, TILE_ATLAS_2X_PNG } from "../../const";
import { BMGameService } from "../../service";
import { BotLevelModeEnum, GameTileEntity, TileCategoryEnum, TileEntity, TileEntityGSDto, TileTypeEnum } from "@bfw/api-sdk/graphql/endpoints/business";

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
  private readonly tableWatermarkTextureKey = "table-watermark-logo";
  private tableWatermarkImage?: Phaser.GameObjects.Image;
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
  private animationDuration: number = ANIMATION_SPEED;
  private pendingLocalPickRuntime?: TileRuntime;
  private animatingPickTileId?: number;
  private readonly animatingDiscardTileIds = new Set<number>();
  private pendingLocalDiscard?: { tileId: number; originalRackIndex: number };
  private passSubmissionGeneration = 0;
  private lastServerOrder: string = "";
  private isExplicitSortRequested: boolean = false;
  private hasAppliedInitialRackOrder: boolean = false;
  // Tracks if the user has manually arranged tiles in their rack via drag-and-drop
  private hasUserManualRackOrder: boolean = false;
  private lastAnySeatDead: boolean = false;
  // true while an opponent claim window is open (hides active-seat highlight and shows Waiting for callers...)
  private isWaitingForCallers: boolean = false;
  // true when 2+ humans are in Charleston and local player already submitted (e.g. after reload)
  private isWaitingOtherHumansPass: boolean = false;
  // tracks dead status per seat to disable exposure tiles & Joker swaps
  private deadSeats: Record<TableSeat, boolean> = {
    bottom: false,
    right: false,
    top: false,
    left: false,
  };
  private pendingLocalJokerSwap?: { fromTileId: number; jokerTileId: number; rackIndex: number; mode?: "double-tap" | "drag-and-drop" };
  // Lock prevents starting a second Joker swap while one request/animation is already running
  private isJokerSwapInFlight: boolean = false;
  private jokerSwapFallbackTimer?: ReturnType<typeof setTimeout>;
  private get dragPointerId(): number | undefined { return this.stateManager.dragPointerId; }
  private set dragPointerId(value: number | undefined) { this.stateManager.dragPointerId = value; }

  private discardScrollStartY: number = 0;
  private discardScrollStartOffsetY: number = 0;
  private discardScrollY: number = 0;
  private discardTargetScrollY: number = 0;
  private discardVelocityY: number = 0;
  private discardLastPointerY: number = 0;
  private discardLastPointerTime: number = 0;
  private isScrollingDiscard: boolean = false;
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
  private activeCallPresentationSeat?: TableSeat;
  private callPresentationTimer?: any;
  private deferredClaimVisualUpdates: Array<
    | { readonly type: "claim"; readonly payload: ResolvedClaimPresentation }
    | { readonly type: "exposures"; readonly payload: { bottom: any[], right: any[], top: any[], left: any[] } }
    | { readonly type: "discards"; readonly payload: GameTileEntityGSDto[] }
    | { readonly type: "opponent-discard"; readonly payload: { seat: TableSeat, tile: GameTileEntityGSDto } }
    | { readonly type: "opponent-pick"; readonly payload: { seat: TableSeat } }
    | { readonly type: "mahjong"; readonly payload: MahjongWinCelebration }
  > = [];
  private isProcessingVisualQueue = false;
  private queueStepTimer?: Phaser.Time.TimerEvent;

  private readonly discardSlotOrder: number[] = [];
  private readonly calledBottomExposureTiles: Phaser.GameObjects.Image[] = [];

  private isBottomHandRevealed: boolean = false;
  private readonly revealedBottomHandSprites: Phaser.GameObjects.Image[] = [];
  private isBottomWinnerHidden: boolean = false;
  private winnerSeatForExposureLabel?: TableSeat;
  private winnerExposureText?: Phaser.GameObjects.Text;
  private winnerExposureTween?: Phaser.Tweens.Tween;
  private revealedOpponentTileIds: Record<"top" | "left" | "right", number[]> = {
    top: [],
    left: [],
    right: [],
  };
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
  private readonly calledOpponentExposureTileIds = new Set<number>();
  private readonly recentExchangeNaturalTileIds = new Set<number>();
  private opponentJokerExchangeQueue: any[] = [];
  private isOpponentJokerExchangeAnimating = false;
  private activeOpponentJokerCleanup?: () => void;
  private opponentJokerPickWaitTimer?: Phaser.Time.TimerEvent;
  private opponentDiscardWaitTimer?: Phaser.Time.TimerEvent;
  // FIFO queue so fast consecutive opponent discards never cancel each other
  private pendingOpponentDiscardQueue: Array<{ seat: TableSeat; tile: GameTileEntityGSDto }> = [];
  // NEWCODE
  private claimWindowWaitTimer?: Phaser.Time.TimerEvent;
  private pendingPostJokerExposures?: { bottom: any[], right: any[], top: any[], left: any[] };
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

  private readableRenderDpr(): number {
    return Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 3);
  }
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
  private get canPick(): boolean { return this.stateManager.canPick; }
  private set canPick(value: boolean) { this.stateManager.canPick = value; }
  private get currentPassDestination(): TableSeat { return this.stateManager.currentPassDestination; }
  private set currentPassDestination(value: TableSeat) { this.stateManager.currentPassDestination = value; }
  private get activeSeat(): TableSeat { return this.stateManager.activeSeat; }
  private set activeSeat(value: TableSeat) { this.stateManager.activeSeat = value; }
  private get passWaitingTileIds(): number[] { return this.stateManager.passWaitingTileIds; }
  // tracks connected human opponent seats already staged into waiting area for current round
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
  private charlestonState?: { stage?: GameCharlestoneStageEnum; round?: number; direction?: string; count?: number };
  private lastHandledPassStage?: GameCharlestoneStageEnum;
  private lastHandledPassRound?: number;
  private instructionPanelBg?: Phaser.GameObjects.Graphics;

  private lastSubmittedPassDestination?: TableSeat;
  private botAutoStagedDestination?: TableSeat;
  /* NEWCODE (2027-01-02): idempotent round key + awaits-next-round lock */
  private lastBotStagedRoundKey?: string;
  private isPassAwaitingNextRound: boolean = false;
  /* NEWCODE (2027-01-02): sequence Auto-Pick after any active opponent discard flight */
  private pendingAutoPickAfterDiscard: boolean = false;
  /* NEWCODE (2027-01-02): defer setRack reconcileRackTiles until local discard lands */
  private pendingReconcileAfterDiscard: boolean = false;
  /* NEWCODE (2027-01-02): queue opponent:pick if Bottom's discard is still in flight */
  private pendingOpponentPickQueue: Array<{ seat: TableSeat }> = [];
  /* NEWCODE (2027-01-02) */
  /* NEWCODE (2027-01-02) */
  /* NEWCODE (2027-01-02) */
  /* NEWCODE (2027-01-02) */

  private readonly botPassWaitingPauseMs = 320;
  private readonly botPassMoveDurationMs = 620;
  private readonly botPassCommitDurationMs = 520;


  private cachedCssWidth = 0;
  private cachedCssHeight = 0;


  //constructor(callbacks: TableSceneCallbacks) {
  constructor(
    private readonly gameService: BMGameService,
    callbacks: TableSceneCallbacks
  ) {
    super({ key: "table-scene" });
    this.callbacks = callbacks;

    this.uiLayoutManager = new PhaserLayoutUi({
      getUsername: () => this.callbacks.getUsername(),
      getPlayerName: (seat) => this.callbacks.getPlayerName ? this.callbacks.getPlayerName(seat) : (seat === "bottom" ? this.callbacks.getUsername() : (seat === "top" ? "Computer 2" : seat === "right" ? "Computer 1" : "Computer 3")),
      logoTextureKey: this.logoTextureKey,
      onHudAction: (action) => this.handleHudAction(action),
      onToggleAutoPick: (enabled) => this.callbacks.onToggleAutoPick?.(enabled),
      onToggleGameAudio: (enabled) => this.callbacks.onToggleGameAudio?.(enabled),
      onToggleBackgroundMusic: (enabled) => this.callbacks.onToggleBackgroundMusic?.(enabled),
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
      onHamburgerOverlay: (state) => this.callbacks.onHamburgerOverlay?.(state),
      onMobileActionOverlay: (state) => this.callbacks.onMobileActionOverlay?.(state),
      onInstructionPanelOverlay: (state) => this.callbacks.onInstructionPanelOverlay(state),
      onClaimPanelOverlay: (state) => this.callbacks.onClaimPanelOverlay(state),
      onMahjongButtonOverlay: (state) => this.callbacks.onMahjongButtonOverlay?.(state),
      isHintTooltipVisible: () => this.callbacks.isHintTooltipVisible ? this.callbacks.isHintTooltipVisible() : false,
      /* NEWCODE */
      onTourTargetsChanged: (targets) => this.callbacks.onTourTargetsChanged?.(targets),
      /* NEWCODE */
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
        isPassPhaseAllowed: () => this.tablePhase === GamePhaseEnum.PASSING && !this.isWaitingOtherHumansPass,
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
    this.tableWatermarkImage = this.add
      .image(0, 0, this.tableWatermarkTextureKey)
      .setOrigin(0.5, 0.5)
      .setDepth(1)
      .setAlpha(0.12);
    // this.tableBgMaskGraphics = this.add.graphics().setVisible(false); // OLDCODE
    this.tableBgMaskGraphics = this.make.graphics({});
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
    this.discardDebugGraphics = this.add.graphics().setDepth(200);

    this.graphics = this.add.graphics();
    this.input.setTopOnly(true);
    this.input.dragDistanceThreshold = 35; // Increased to prevent slight finger rolls from breaking double-taps
    this.input.dragTimeThreshold = 60;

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
    this.input.on('pointerup', () => {
      // When released: cap max fling velocity so it glides smoothly
      if (this.isScrollingDiscard) {
        this.isScrollingDiscard = false;
        this.discardVelocityY = Phaser.Math.Clamp(this.discardVelocityY, -25, 25);
      }
      this.isScrollingExposure = "none";
      this.hideDragProxy();
    });

    this.game.events.on("rack:set", this.setRack, this);
    // Apply rack order sent from the server API response
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const isServerOrderChanged = this.lastServerOrder !== orderStr;

      /* detect server-side sort by comparing previous server order vs incoming server order (never local rackOrder) */
      const prevServerAllIds = this.lastServerOrder
        ? this.lastServerOrder.split(',').map(Number).sort((a, b) => a - b).join(',')
        : '';
      const incomingAllIds = order.map(Number).sort((a, b) => a - b).join(',');
      const isServerReorderSameTileSet =
        isServerOrderChanged &&
        prevServerAllIds.length > 0 &&
        order.length > 0 &&
        prevServerAllIds === incomingAllIds;
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial || isServerReorderSameTileSet;

      if (shouldApply && (isServerOrderChanged || isExplicitSort || isInitial)) {
        this.lastServerOrder = orderStr;
        this.isExplicitSortRequested = false;
        this.hasAppliedInitialRackOrder = true;

        if (isExplicitSort || isServerReorderSameTileSet) {
          this.hasUserManualRackOrder = false;
        }

        if (order && order.length > 0) {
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
        }
        /* keep lastServerOrder current even when preserving manual rack order */
      } else if (isServerOrderChanged) {
        this.lastServerOrder = orderStr;
      }
    }, this);
    this.game.events.on("pass:direction", this.setPassDirection, this);
    this.game.events.on("table:resize", (width: number, height: number, dpr?: number) => {
      this.resize(width, height, false, dpr || this.readableRenderDpr() || 1);
    }, this);
    this.game.events.on("rack:set-discard-mode", (can: boolean) => {
      this.canDiscard = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    this.game.events.on("table:bot-level", (botLevel: BotLevelModeEnum) => {
      this.setBotLevelAnimationSpeed(botLevel);
    }, this);
    this.game.events.on("table:phase", this.setTablePhase, this);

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

    this.game.events.on("table:safe-area", this.setSafeAreaInsets, this);
    this.game.events.on("table:active-seat", this.setActiveSeat, this);

    this.game.events.on("ui:set-is-personal-turn", (isPersonalTurn: boolean) => {
      this.stateManager.isPersonalTurn = isPersonalTurn;
      this.updateInstructionText();
      this.updateExposureCloseButtonsState();
    }, this);


    this.game.events.on("ui:show-claim-window", (payload: { tile: any }) => this.showClaimWindow(payload.tile), this);
    this.game.events.on("ui:hide-claim-window", this.hideClaimWindow, this);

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

    this.game.events.on("tileCall:offer", this.setTileCallOffer, this);
    this.game.events.on("allTiles:set", this.setAllTiles, this);
    this.game.events.on("opponent:discard", this.handleOpponentDiscard, this);
    this.game.events.on("discards:set", this.handleDiscardsSet, this);
    this.game.events.on("exposures:update", this.handleExposuresSet, this);

    // Listen for debug opponent hands updates
    this.game.events.on("debug:opponent-hands", this.handleDebugOpponentHands, this);
    this.game.events.on("opponent:pick", this.handleOpponentPick, this);
    this.game.events.on("mahjong:win", this.showMahjongWinCelebration, this);
    this.game.events.on("mahjong:reveal-opponents", (result: MahjongWinCelebration) => {
      if (!this.layout) return;
      this.revealOpponentHands(result);
    }, this);
    this.game.events.on("table:wall-game", this.revealAllSeatsHandsForWallGame, this);

    this.game.events.on("ui:skip-clicked", () => {
      this.playSfx("skip");

      // hide Call/Skip buttons immediately while keeping the discarded tile visible 
      this.hideClaimWindow();
    }, this);

    this.game.events.on("ui:dead-hand-claimed", (opponentHands?: Record<string, number[]>) => {
      this.playSfx("dead-hand");
      this.revealAllSeatsHandsForWallGame(opponentHands, true);
    }, this);
    this.game.events.on("ui:wall-game-sound", () => this.playSfx("wall-game"), this);
    this.game.events.on("ui:error-sound", () => this.playSfx("error_01"), this);
    // play Join_Game_Request when a player asks to join 
    this.game.events.on("ui:join-request-sound", () => this.playSfx("join-game-request"), this);

    // defer Charleston voice & BGM fade-in while Shuffle plays, then start when it finishes
    this.game.events.on("ui:loading-sound-playing", (playing: boolean) => {
      const wasPlaying = this.isLoadingSoundPlaying;
      this.isLoadingSoundPlaying = Boolean(playing);
      this.syncBackgroundMusicState();
      if (wasPlaying && !this.isLoadingSoundPlaying) {
        this.playCharlestonSoundIfNeeded();
      }
    }, this);

    this.game.events.on("ui:update-dead-states", (deadStates: Record<string, boolean>) => {
      if (!deadStates) return;
      // track dead seats and disable their exposure panels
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
    this.game.events.on("claim:resolved", this.handleResolvedClaimPresentation, this);
    this.game.events.on("claim:presentation:reset", this.resetClaimPresentation, this);
    this.game.events.on("charleston:state", this.setCharlestonState, this);
    /* sync draft Charleston selections from another device or reload */
    this.game.events.on("charleston:sync-draft", this.syncDraftPassWaitingTiles, this);
    /* NEWCODE */
    this.game.events.on("hint:clear", this.clearHintHighlights, this);
    this.game.events.on("joker:exchange", this.handleJokerExchange, this);
    this.game.events.on("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
    this.game.events.on("pass:failed", this.handlePassFailed, this);
    this.game.events.on("discard:failed", this.handleDiscardFailed, this);
    this.game.events.on("pick:failed", this.handlePickFailed, this);
    this.game.events.on("claim:failed", this.handleClaimFailed, this);
    this.game.events.on("reverse-call:failed", this.handleReverseCallFailed, this);
    this.game.events.on("exposure:failed", this.handleExposureFailed, this);
    this.game.events.on("joker-exchange:failed", this.handleJokerExchangeFailed, this);
    this.game.events.on("order-tiles:failed", this.handleOrderTilesFailed, this);
    this.game.events.on("hamburger:html-action", (label: string) => {
      this.uiLayoutManager.handleHtmlDrawerItem(label);
    });
    this.game.events.on("settings:auto-pick", (enabled: boolean) => {
      this.uiLayoutManager.setAutoPickEnabled(enabled);
    }, this);
    this.game.events.on("settings:game-audio", (enabled: boolean) => {
      this.uiLayoutManager.setGameAudioEnabled(enabled);
      this.soundManager.setMuted(!enabled);
    }, this);
    /* NEWCODE */
    this.game.events.on("settings:background-music", (enabled: boolean) => {
      this.backgroundMusicEnabled = enabled;
      this.uiLayoutManager.setBackgroundMusicEnabled(enabled);
      this.syncBackgroundMusicState();
    }, this);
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
    this.soundManager.create();
    this.game.events.emit("table:ready");
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off("rack:set", this.setRack, this);
      this.game.events.off("rack:set-discard-mode");
      this.game.events.off("wall:set-pick-mode");
      this.game.events.off("table:bot-level");
      this.game.events.off("pass:direction", this.setPassDirection, this);
      this.game.events.off("table:resize", this.resize, this);
      this.game.events.off("table:phase", this.setTablePhase, this);
      this.game.events.off("table:safe-area", this.setSafeAreaInsets, this);
      this.game.events.off("table:active-seat", this.setActiveSeat, this);
      this.game.events.off("ui:set-is-personal-turn");
      this.game.events.off("ui:show-claim-window", undefined, this);
      this.game.events.off("ui:hide-claim-window", undefined, this);
      this.game.events.off("ui:join-request-sound", undefined, this);
      /* NEWCODE */
      this.game.events.off("ui:loading-sound-playing", undefined, this);
      /* NEWCODE */
      this.game.events.off("charleston:sync-draft", this.syncDraftPassWaitingTiles, this);
      /* NEWCODE */
      /* NEWCODE */
      this.game.events.off("tile-call:offer", this.setTileCallOffer, this);
      this.game.events.off("opponent:discard", this.handleOpponentDiscard, this);
      this.game.events.off("discards:set", this.handleDiscardsSet, this);
      this.game.events.off("exposures:update", this.handleExposuresSet, this);
      this.game.events.off("debug:opponent-hands", this.handleDebugOpponentHands, this);
      this.game.events.off("hint:clear", this.clearHintHighlights, this);
      this.game.events.off("joker:exchange", this.handleJokerExchange, this);
      this.game.events.off("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
      this.game.events.off("opponent:pick", this.handleOpponentPick, this);
      this.game.events.off("mahjong:win", this.showMahjongWinCelebration, this);
      this.game.events.off("claim:resolved", this.handleResolvedClaimPresentation, this);
      this.game.events.off("claim:presentation:reset", this.resetClaimPresentation, this);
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
      this.resetClaimPresentation();
      this.resetOpponentJokerExchangeState();
      this.isBottomHandRevealed = false;
      this.isBottomWinnerHidden = false;
      this.clearWinnerExposureLabel();
      this.revealedBottomHandSprites.length = 0;
      this.revealedOpponentTileIds = { top: [], left: [], right: [] };
      this.closeTileCallWindow();
      this.closeMahjongWinCelebration();

      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      for (const seat of ["top", "left", "right"] as const) {
        this.debugOpponentHandTiles[seat]?.forEach((img) => img.destroy());
        this.debugOpponentHandTiles[seat] = [];
      }
      if (this.hintHighlightGraphics) {
        this.hintHighlightGraphics.destroy();
        this.hintHighlightGraphics = null;
      }
      this.soundManager.destroy();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.soundManager.destroy();
    });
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
    if (!this.textures.exists(this.tableWatermarkTextureKey)) {
      this.load.image(
        this.tableWatermarkTextureKey,
        "assets/majhfit-logo-blue.png",
      );
    }
    this.load.svg(ICON_EXITGAME_SVG, "assets/game/icons/icon_exitgame.svg", { width: 96, height: 96 });
    this.load.svg(ICON_MORE_SVG, "assets/game/icons/icon_more.svg", { width: 96, height: 96 });
    this.load.svg(ICON_HINT_SVG, "assets/game/icons/icon_hint.svg", { width: 96, height: 96 });
    this.load.svg(ICON_CARD_SVG, "assets/game/icons/icon_card.svg", { width: 96, height: 96 });
    this.load.svg(ICON_SORT_SVG, "assets/game/icons/icon_sort.svg", { width: 96, height: 96 });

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

  private handleHamburgerMenuAction(action: HamburgerMenuActionKey): void {
    this.clearHintHighlights();
    switch (action) {
      case "reload-game":
        this.callbacks.onReloadGame?.();
        return;
      case "restart-game":
        this.callbacks.onRestartGame();
        return;
      case "quit-exit":
        this.callbacks.onQuitGame();
        return;
    }
  }

  private handlePrimaryAction(): void {
    if (this.isPassingPhase()) {
      if (this.canSubmitPassWaitingTiles()) {

        this.clearHintHighlights();

        this.submitPassWaitingTiles();
      }
      return;
    } else if (this.tablePhase === GamePhaseEnum.PLAYING || this.tablePhase === GamePhaseEnum.CLAIM) {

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

      this.uiLayoutManager.setLatestDiscardTile(undefined);
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();

      if (this.stateManager.isPersonalTurn) {
        if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
          this.callbacks.onWsBlockedAction?.("pick a tile");
          return;
        }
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

  private canPickFromWall(forUi: boolean = false): boolean {
    if (!this.stateManager.isPersonalTurn) {
      // The UI button should only be enabled when it's the personal player's turn.
      // But test controls need this to return true.
      return !forUi;
    }

    return this.canPick;
  }
  public isPointOnActiveHudAction(x: number, y: number): boolean {
    return this.uiLayoutManager.isPointOnActiveHudAction(x, y);
  }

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

    if (action === "hint") {
      /* hints work only in Practice (ONLY_BOT) and Teacher (TEACHER) modes */
      if (!this.gameService.state.is_hint_allowed()) {
        this.callbacks.onHintUnavailable?.();
        return;
      }
      /* NEWCODE */
      // 1. Play hint sound
      this.playSfx("hint");

      // 2. Cycle hint mode: 0 (Off) -> 1 (Hand 1) -> 2 (Hand 2) -> 0 (Off)
      this.gameService.state.cycleHintMode();

      // 3. Update yellow highlights on tiles
      this.updateRackTileHighlights();
      return;
    }

    if (action === "dead-hand") {
      this.showDeadHandSeatSelection();
      return;
    }

    if (action === "card") {
      this.callbacks.onCardRequested?.();
      return;
    }

    if (action === "settings") {
      // Menu open/close is owned by UiLayoutManager.
      return;
    }

    /* Tour opens the gameplay tutorial; Help opens the FAQ popup */
    if (action === "tour") {
      this.callbacks.onOpenTour?.();
      return;
    }
    if (action === "help") {
      this.callbacks.onOpenHelpFaq?.();
      return;
    }

  }
  public setTablePhase(phase: GamePhaseEnum): void {
    if (this.tablePhase === phase) {
      return;
    }

    this.tablePhase = phase;
    if (phase !== GamePhaseEnum.PLAYING && phase !== GamePhaseEnum.CLAIM) {
      this.pendingTileCallOffer = undefined;
      this.closeTileCallWindow();
      // A Dead Hand claim is only valid during play, so never leave its
      // full-screen picker covering the table after the phase moves on.
      this.closeDeadHandSeatSelection();
    }

    if (phase !== GamePhaseEnum.PASSING) {
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      this.hasCompletedFirstCharlestonVisualPass = false;
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      /* NEWCODE (2027-01-02) */
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
      /* NEWCODE (2027-01-02) */
      this.pendingAutoPickAfterDiscard = false;
      /* NEWCODE (2027-01-02) */
      this.pendingOpponentPickQueue = [];
      /* NEWCODE (2027-01-02) */
      /* NEWCODE (2027-01-02) */
      /* NEWCODE (2027-01-02) */
      this.stateManager.optimisticPassTileIds.length = 0;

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
            const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
            const rackTileHeight = Math.round(this.layout.bottomTileLayout.height);
            runtime.image.setDisplaySize(rackTileWidth, rackTileHeight);
            runtime.image.setAlpha(1);
            runtime.image.setInteractive();
          }
        }
      }
      this.layoutRackTiles(true);
    }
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
      this.clearWinnerExposureLabel();
      this.revealedOpponentTileIds = { top: [], left: [], right: [] };
    }

    this.updatePhaseUi();
    /* NEWCODE */
    this.syncBackgroundMusicState();
    /* NEWCODE */
    if (phase === GamePhaseEnum.PASSING) {
      this.playCharlestonSoundIfNeeded();
    }
  }
  public setActiveSeat(payload: TableSeat | { seat: TableSeat | null, isPersonalTurn?: boolean, isWaitingForCallers?: boolean } | null): void {
    let seat: TableSeat | null = null;
    let isPersonalTurn: boolean | undefined = undefined;
    let isWaitingForCallers: boolean | undefined = undefined;

    if (typeof payload === "string") {
      seat = payload;
    } else if (payload && typeof payload === "object") {
      seat = payload.seat;
      isPersonalTurn = payload.isPersonalTurn;
      isWaitingForCallers = payload.isWaitingForCallers;
    } else {
      seat = payload;
    }

    let updatedTurn = false;
    if (isPersonalTurn !== undefined && this.stateManager.isPersonalTurn !== isPersonalTurn) {
      this.stateManager.isPersonalTurn = isPersonalTurn;
      updatedTurn = true;
    }

    let updatedWaiting = false;
    if (isWaitingForCallers !== undefined && this.isWaitingForCallers !== isWaitingForCallers) {
      this.isWaitingForCallers = isWaitingForCallers;
      updatedWaiting = true;
    }

    if ((!seat || this.activeSeat === seat) && !updatedTurn && !updatedWaiting) {
      return;
    }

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
    if (this.layout && this.graphics) {
      this.drawTable();
      this.layoutStaticUi();
      this.updateInstructionText();
      this.updatePassButtonState();
      this.updateExposureCloseButtonsState();
    }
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
    this.callbacks.onMobileHeaderChanged(
      this.mobileHeaderCollapsed,
    );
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
    for (const seat of ["top", "left", "right"] as const) {
      this.layoutCalledOpponentExposureTiles(seat);
      this.layoutDebugOpponentHandTiles(seat);
    }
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
    this.refreshRackTexturesIfAtlasChanged();
    this.hideDragProxy();
  }

  private activeRackLayoutTileCount(): number {
    return Math.max(14, this.rackOrder.length);
  }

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
      runtime.image.clearTint();
      runtime.image.setAngle(0);
      this.input.setDraggable(runtime.image, true);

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
  /** Rolls back a failed or disconnected Charleston pass and returns all passed tiles back into the player's hand. */
  private handlePassFailed(payload?: { tileIds?: readonly number[] }): void {
    this.passSubmissionGeneration += 1;
    this.isPassAnimating = false;
    this.lastSubmittedPassDestination = undefined;
    this.botAutoStagedDestination = undefined;
    /* NEWCODE (2027-01-02) */
    this.lastBotStagedRoundKey = undefined;
    this.isPassAwaitingNextRound = false;
    /* NEWCODE (2027-01-02) */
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
    this.publishTileCloseButtonsOverlay();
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
    this.publishTileCloseButtonsOverlay();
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

  private lastCharlestonSoundKey?: string;
  private isLoadingSoundPlaying = false;
  private backgroundMusicEnabled = true;

  private syncBackgroundMusicState(): void {
    const active =
      this.backgroundMusicEnabled &&
      !this.isLoadingSoundPlaying &&
      this.tablePhase !== GamePhaseEnum.FINISHED;
    this.soundManager.setBackgroundMusicActive(active);
  }
  private playCharlestonSoundIfNeeded(): void {
    if (this.tablePhase !== GamePhaseEnum.PASSING) {
      this.lastCharlestonSoundKey = undefined;
      return;
    }
    /* wait until Shuffle finishes before playing Charleston voice */
    if (this.isLoadingSoundPlaying) return;

    const stage = this.charlestonState?.stage;
    const direction = (this.charlestonState as any)?.direction ?? this.passDirection;
    if (!stage || !direction) return;

    let soundKey = "";
    if (stage === GameCharlestoneStageEnum.FIRST) {
      if (direction === GamePhaseFirstRoundDirectionEnum.RIGHT as any) soundKey = "first-right";
      else if (direction === GamePhaseFirstRoundDirectionEnum.ACROSS as any) soundKey = "across";
      else if (direction === GamePhaseFirstRoundDirectionEnum.LEFT as any) soundKey = "first-left";
    } else if (stage === GameCharlestoneStageEnum.SECOND) {
      if (direction === GamePhaseSecondRoundDirectionEnum.LEFT as any) soundKey = "second-left";
      else if (direction === GamePhaseSecondRoundDirectionEnum.ACROSS as any) soundKey = "second-across";
      else if (direction === GamePhaseSecondRoundDirectionEnum.RIGHT as any) soundKey = "final-right";
    } else if (stage === GameCharlestoneStageEnum.COURTESY) {
      soundKey = "optional-across";
    }

    if (soundKey && this.lastCharlestonSoundKey !== soundKey) {
      this.lastCharlestonSoundKey = soundKey;
      this.soundManager.playCharlestonVoice(soundKey);
    }
  }
  private setPassDirection(direction: PassDirection): void {
    const isSameDirection = this.passDirection === direction;
    const isSameStage = this.lastHandledPassStage === this.charlestonState?.stage && this.lastHandledPassRound === (this.charlestonState as any)?.round;
    if (isSameDirection && isSameStage) return;

    this.lastHandledPassStage = this.charlestonState?.stage;
    this.lastHandledPassRound = (this.charlestonState as any)?.round;

    /* OLDCODE (2027-01-02): setCharlestonState() is the single owner of bot pass visual staging; clearing/staging here caused a race
    // Explicitly reset auto-stage states when moving to a new pass direction
    this.botAutoStagedDestination = undefined;
    this.clearBotPassVisualTiles();
    this.isBotPassVisualAnimating = false;
    this.isPassAnimating = false;
    this.stateManager.optimisticPassTileIds.length = 0;
    OLDCODE (2027-01-02) */

    this.passFlowManager.setPassDirection(direction);

    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();

    this.layoutPassWaitingArea();
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    /* OLDCODE (2027-01-02): staging is triggered once by setCharlestonState() when the round advances
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): trigger bot staging if pass:direction arrives after charleston:state (guarded by isPassAwaitingNextRound & lastBotStagedRoundKey) */
    this.time.delayedCall(120, () => {
      this.tryAutoStageBotPassTilesForCurrentDirection();
    });
    /* NEWCODE (2027-01-02) */
  }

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


  private setRack(tiles: readonly GameTileEntity[], animate: boolean = false): void {
    //this.validateTiles(tiles);
    this.rackTiles = [...tiles];
    /* NEWCODE (2027-01-01): only clear optimisticPassTileIds once the server's new rack confirms those tiles left the hand */
    if (this.stateManager.optimisticPassTileIds.length > 0) {
      const serverIds = new Set(tiles.map((t) => Number(t.tile_id)));
      for (let i = this.stateManager.optimisticPassTileIds.length - 1; i >= 0; i -= 1) {
        if (!serverIds.has(Number(this.stateManager.optimisticPassTileIds[i]))) {
          this.stateManager.optimisticPassTileIds.splice(i, 1);
        }
      }
    }
    /* NEWCODE (2027-01-01) */
    const needs1xAtlas = !this.textures.exists(TILE_ATLAS_1X_KEY);
    const needs2xAtlas = !this.textures.exists(TILE_ATLAS_2X_KEY);

    if (!needs1xAtlas && !needs2xAtlas) {
      /* OLDCODE (2027-01-02): running reconcileRackTiles() mid-flight on Android paused bottom discard
      this.reconcileRackTiles(animate);
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02): defer rack reconciliation until active discard flight docks */
      if (this.animatingDiscardTileIds.size > 0 && !this.pendingLocalPickRuntime) {
        this.pendingReconcileAfterDiscard = true;
      } else {
        this.reconcileRackTiles(animate);
      }
      /* NEWCODE (2027-01-02) */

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


    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.reconcileRackTiles(animate);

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

  private reconcileRackTiles(animate: boolean = false): void {
    if (!this.allTiles || Object.keys(this.allTiles).length === 0) {
      // allTiles catalog has not arrived yet; setAllTiles will call reconcileRackTiles once allTiles arrives
      return;
    }
    const incomingIds = new Set(this.rackTiles.map((tile) => tile.tile_id!));

    // Only remove from rack order if the tile is still in an active exposure on the server
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "exposure" && this.isTileInAnyExposure(runtime.vm.tile_id!)) {
        this.removeFromRackOrder(runtime.vm.tile_id!);
      }
    }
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
      }
    }

    /* OLDCODE (2027-01-01): caused passed tiles to snap back to rack when resize/reconcile ran before new setRack arrived
    // Clean up any stale optimisticPassTileIds for tiles the server confirms in the hand
    for (const tile of this.rackTiles) {
      const optIdx = this.stateManager.optimisticPassTileIds.indexOf(tile.tile_id!);
      if (optIdx !== -1) {
        this.stateManager.optimisticPassTileIds.splice(optIdx, 1);
      }
    }
    OLDCODE (2027-01-01) */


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

      const numTileId = Number(tile.tile_id!);

      const existingRuntime = this.tileMap.get(tile.tile_id!) ?? this.tileMap.get(numTileId);

      if (existingRuntime) {

        const isStagedForPass = this.passWaitingTileIds.includes(numTileId) || this.stateManager.optimisticPassTileIds.includes(numTileId);
        if (isStagedForPass) {
          // Tile is staged in Charleston pass waiting area; preserve its pass zone and active close button
          continue;
        }

        // Hide close button if tile was in pass waiting
        const closeBtn = this.passCloseButtons.get(tile.tile_id!);
        if (closeBtn) {
          closeBtn.disableInteractive();
          closeBtn.setVisible(false);
        }
        // Skip tiles that belong to an active exposure or are being built into an exposure
        const isExposed = this.isTileInAnyExposure(numTileId) || this.activeExposureBuildTileIds.includes(numTileId);
        if (isExposed) {
          continue;
        }

        // Do not reset or kill tween on a tile currently flying to the discard area
        if (this.animatingDiscardTileIds.has(numTileId)) {
          continue;
        }


        /* OLDCODE (2027-01-01)
        // If the tile was in exposure or pass waiting, return it to the rack
        if (existingRuntime.zone === "exposure" || existingRuntime.zone === "pass") {
        OLDCODE (2027-01-01) */
        /* NEWCODE (2027-01-01): never pull a pass tile back to the rack while pass animation is running */
        if (existingRuntime.zone === "pass" && this.isPassAnimating) {
          continue;
        }
        // If the tile was in exposure or pass waiting, return it to the rack
        if (existingRuntime.zone === "exposure" || existingRuntime.zone === "pass") {
          /* NEWCODE (2027-01-01) */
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


        // Stop any pass animation tweens and restore visibility and scale for rack tiles
        this.tweens.killTweensOf(existingRuntime.image);
        // Keep rack hidden when game finished and bottom hand is hidden or moved to exposure
        const hideBottomRack = this.isBottomWinnerHidden || this.isBottomHandRevealed;
        existingRuntime.image.setVisible(!hideBottomRack);
        const rackTileWidth = Math.round(this.layout.bottomTileLayout.width);
        const rackTileHeight = Math.round(this.layout.bottomTileLayout.height);
        existingRuntime.image.setDisplaySize(rackTileWidth, rackTileHeight);
        existingRuntime.image.setInteractive();

        const isExistingPickFlightTile = this.isPickAnimating &&
          (existingRuntime.vm.tile_id === this.animatingPickTileId || existingRuntime === this.pendingLocalPickRuntime);
        if (!isExistingPickFlightTile) {
          existingRuntime.image.setAlpha(1);
        }
        if (!existingRuntime.image.getData("hasShadow")) {
          this.applyTileTextureFilter(existingRuntime.image, true);
        }
      }

      // Include new tile into rack order so it is displayed on the rack
      const isOptimisticPassing = this.tablePhase === GamePhaseEnum.PASSING && this.stateManager.optimisticPassTileIds.includes(tile.tile_id!);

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
      if (existingRuntime) continue;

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

      if (this.isBottomWinnerHidden || this.isBottomHandRevealed) {
        image.setVisible(false);
      }

      this.applyTileTextureFilter(image, true);

      const runtime: TileRuntime = {
        vm: tile,
        image,
        zone: "rack",
        selected: false,
        isDragging: false,
        slotIndex: this.rackOrder.length,
      };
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


      this.tileMap.set(tile.tile_id!, runtime);
      this.registerTileInput(runtime);

    }

    // Only clear the pick flag if we actually found and prepared the picked tile
    if (this.pendingLocalPickRuntime) {
      this.isWaitingForPickResponse = false;
    }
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
    /* console.log("[CHARLESTON][reconcileRackTiles]", {
      rackTilesIds: this.rackTiles.map((t) => t.tile_id),
      rackOrder: [...this.rackOrder],
      passWaitingTileIds: [...this.passWaitingTileIds],
      optimisticPassTileIds: [...this.stateManager.optimisticPassTileIds],
      passZoneInTileMap: [...this.tileMap.entries()]
        .filter(([, r]) => r.zone === "pass")
        .map(([id]) => id),
    }); */
    this.reindexRackRuntimeSlots();
    if (!this.hasAppliedInitialRackOrder && this.rackOrder.length > 0) {
      this.hasAppliedInitialRackOrder = true;
    }
    this.selectedIds.clear();
    this.callbacks.onSelectionChanged([]);
    /* OLDCODE (2027-01-02): full-table resize() mid-flight caused Android Chrome frame pause on own discard
    this.resize(this.scale.width, this.scale.height, animate);
    OLDCODE (2027-01-02) */
    /* OLDCODE (2027-01-02): full-table resize() during PLAYING caused Android Chrome redraw pause on discard
    if (this.animatingDiscardTileIds.size > 0) {
      this.layoutRackTiles(animate);
    } else {
      this.resize(this.scale.width, this.scale.height, animate);
    }
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): during PLAYING with an active layout, only re-layout rack tiles without full drawTable() */
    if (this.animatingDiscardTileIds.size > 0 || (this.tablePhase === GamePhaseEnum.PLAYING && this.layout)) {
      this.layoutRackTiles(animate);
    } else {
      this.resize(this.scale.width, this.scale.height, animate);
    }
    /* NEWCODE (2027-01-02) */
  }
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


    if (!this.load.isLoading()) {
      this.load.start();
    }
  }

  private removeFromRackOrder(tileId: number): void {
    const numericId = Number(tileId);
    this.rackOrder = this.rackOrder.filter((id) => Number(id) !== numericId);
  }


  private removeFromDiscardOrder(tileId: number): void {
    const index = this.discardedTileIds.indexOf(tileId);
    if (index >= 0) this.discardedTileIds.splice(index, 1);
    this.removeDiscardSlot(tileId);
  }

  private addDiscardSlot(tileId: number): void {

    const numId = Number(tileId);
    if (!this.discardSlotOrder.includes(numId)) {
      this.discardSlotOrder.push(numId);
    }
  }

  private removeDiscardSlot(tileId: number): void {
    const numId = Number(tileId);
    const index = this.discardSlotOrder.indexOf(numId);
    if (index >= 0) this.discardSlotOrder.splice(index, 1);
  }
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


  private discardSlotIndex(tileId: number, fallback: number): number {
    const numId = Number(tileId);
    const index = this.discardSlotOrder.indexOf(numId);
    return index >= 0 ? index : fallback;
  }

  private reindexRackRuntimeSlots(): void {
    this.rackOrder.forEach((id, index) => {
      const numId = Number(id);
      const runtime = this.tileMap.get(numId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numId));

      if (runtime) runtime.slotIndex = index;
    });
  }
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
  private registerTileInput(runtime: TileRuntime): void {
    runtime.image.setInteractive({
      useHandCursor: true,
      draggable: true,
      pixelPerfect: false,
    });

    this.input.setDraggable(runtime.image);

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

          const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
          const newIndex = this.rackIndexFromDragX(numTileId, pointer.worldX);
          const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numTileId);

          if (newIndex !== currentIndex && newIndex >= 0 && currentIndex >= 0) {
            this.moveRackTileToIndex(numTileId, newIndex);
            this.layoutRackTiles(true);
            runtime.image.setDepth(100);
          }
        }
      }
    });

    this.tileInteractionManager.onDragEnd(runtime.image, (pointer: Phaser.Input.Pointer) => {
      // Discarded tiles cannot be dropped
      if (runtime.zone === "discard") return;
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility when drag ends
      runtime.image.setAlpha(1);
      this.tileInteractionManager.handleDrop(runtime, pointer, () => {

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
            /* OLDCODE (2027-01-02): hardcoded ANIMATION_SPEED + Cubic.Out overrode Linear discard flight
            this.snapTileToDiscard(runtime, ANIMATION_SPEED, "Cubic.Out");
            OLDCODE (2027-01-02) */
            /* NEWCODE (2027-01-02) */
            this.snapTileToDiscard(runtime);
            /* NEWCODE (2027-01-02) */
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

    this.tileInteractionManager.onPointerUp(runtime.image, () => {
      // Discarded tiles ignore pointer up
      if (runtime.zone === "discard") return;
      this.hideDragProxy();
      this.hideRackDragGhost();
      this.clearJokerMagneticProximity();
      // Restore canvas sprite visibility if pointer released
      runtime.image.setAlpha(1);
      this.activeDragTile = undefined;

      const tileId = runtime.vm.tile_id ?? (runtime.vm as any).id;
      const shouldSuppressTap = tileId != null ? this.suppressTapByTileId.delete(tileId) : false;
      if (tileId != null) {
        this.tileInteractionManager.finishPointer(tileId);
      }

      if (shouldSuppressTap) return;
      if (runtime.isDragging) return;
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

        // During NEED_EXPOSURE (after Call), double-clicking a rack tile moves it to the bottom exposure meld
        if (this.canAddTileToBottomExposure(runtime.vm)) {
          this.moveRackTileToBottomExposure(runtime);
          return;
        }
        if (this.canDiscard) {
          runtime.selected = false;
          this.selectedIds.delete(runtime.vm.tile_id!);
          runtime.image.clearTint();
          /* OLDCODE (2027-01-02): hardcoded ANIMATION_SPEED + Cubic.Out overrode Linear discard flight
          this.snapTileToDiscard(runtime, ANIMATION_SPEED, "Cubic.Out");
          OLDCODE (2027-01-02) */
          /* NEWCODE (2027-01-02) */
          this.snapTileToDiscard(runtime);
          /* NEWCODE (2027-01-02) */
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

  }
  private returnTileToSlot(runtime: TileRuntime): void {
    runtime.zone = "rack";
    runtime.image.setAlpha(1.0);


    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    if (!this.rackOrder.some((id) => Number(id) === numTileId)) {
      this.rackOrder.push(numTileId);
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
      200,
    );
    // Enforce clean, non-overlapping spacing for all tiles in rack
    this.layoutRackTiles(false);

  }
  private getRackBounds(): { x: number, width: number } {
    if (!this.layout || !this.layout.bottomRack) return { x: 0, width: 0 };
    const rack = this.layout.bottomRack;
    // Use full rack width so all 14 tiles fit and remain visible in mobile portrait
    return {
      x: rack.x,
      width: rack.width
    };
  }


  private maxRackScroll(): number {
    if (!this.layout || !this.layout.bottomTileLayout || !this.rackOrder) return 0;
    const tileWidth = this.layout.bottomTileLayout.width;
    const finalGap = this.layout.bottomTileLayout.gap;
    const bounds = this.getRackBounds();
    const totalWidth = this.rackOrder.length * tileWidth + finalGap * (this.rackOrder.length - 1);
    return Math.max(0, totalWidth - bounds.width);
  }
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

  // Get slot position for a tile without modifying rackOrder
  private slotFor(runtime: TileRuntime): Point {
    const tileId = Number(runtime.vm.tile_id!);
    let index = this.rackOrder.findIndex((id) => Number(id) === tileId);
    if (index === -1) {
      index = Math.max(0, runtime.slotIndex ?? 0);
    }
    return this.slotForIndex(index);
  }
  private drawTable(): void {
    const gBg = this.bgGraphics;
    const g = this.graphics;

    gBg.clear();
    g.clear();

    const canvas = this.layout.canvas;
    const table = this.layout.tableOuter;
    const hud = this.layout.hud;

    const isDesktopOrIpad = !this.layout.metrics.isMobile || this.layout.metrics.isTablet;

    const borderSize = isDesktopOrIpad
      ? Math.round(Phaser.Math.Clamp(Math.min(table.width, table.height) * 0.014, 8, 16))
      : 0;
    const tableCornerRadius = 0;
    const feltCornerRadius = 0;

    const feltX = table.x + borderSize;
    const feltY = table.y + borderSize;
    const feltWidth = table.width - borderSize * 2;
    const feltHeight = table.height - borderSize * 2;
    /* full-canvas felt (covering safe-area) applies only on mobile phones; desktop/tablet keep the framed felt rect */
    const bgRect = isDesktopOrIpad
      ? { x: feltX, y: feltY, width: feltWidth, height: feltHeight }
      : canvas;

    if (borderSize > 0) {
      gBg.lineStyle(borderSize, COLOR_BLUE_NUM, 1);
      gBg.strokeRect(
        table.x + borderSize / 2,
        table.y + borderSize / 2,
        table.width - borderSize,
        table.height - borderSize,
      );
    }
    this.tableBgImage.setVisible(true);

    // span full canvas including safe-area insets on mobile; keep felt bounds on desktop/tablet
    this.tableBgImage.setPosition(bgRect.x + bgRect.width / 2, bgRect.y + bgRect.height / 2);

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

    const scaleX = bgRect.width / cropW;
    const scaleY = bgRect.height / cropH;
    this.tableBgImage.setScale(scaleX, scaleY);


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


    this.tableBgMaskGraphics.clear();
    this.tableBgMaskGraphics.fillStyle(0xffffff, 1);

    this.tableBgMaskGraphics.fillRoundedRect(
      bgRect.x,
      bgRect.y,
      bgRect.width,
      bgRect.height,
      feltCornerRadius,
    );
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

    this.layoutWinnerExposureLabel();

    const discardArea = this.layout.discardArea;
    this.discardMaskGraphics.clear();
    this.discardMaskGraphics.fillStyle(0xffffff);
    this.discardMaskGraphics.fillRect(discardArea.x, discardArea.y, discardArea.width, Math.max(0, discardArea.height));
    this.drawDiscardDebugArea();
    // For desktop: popup width matches top/bottom exposure width (capped at discardArea width)
    const isDesktop = !this.layout.metrics.isMobile && !this.layout.metrics.isTablet;
    const exposureWidth = this.layout.topExposure?.width ?? this.layout.bottomExposure?.width ?? discardArea.width;
    const popupWidth = isDesktop ? Math.min(exposureWidth, discardArea.width) : discardArea.width;
    const popupX = isDesktop ? Math.round(discardArea.x + (discardArea.width - popupWidth) / 2) : Math.round(discardArea.x);

    // Publish popup bounds and exact rack tile dimensions to Angular
    this.callbacks.onDiscardAreaOverlay?.({
      x: popupX,
      y: Math.round(discardArea.y),
      width: Math.round(popupWidth),
      height: Math.round(discardArea.height),
      tileWidth: Math.round(this.layout.bottomTileLayout.width),
      tileHeight: Math.round(this.layout.bottomTileLayout.height),
    });
    if (this.sliderLeftButton) this.sliderLeftButton.setVisible(false);
    if (this.sliderRightButton) this.sliderRightButton.setVisible(false);

    // The instruction card is drawn as native HTML by PhaserBoardComponent so
    // its copy stays sharp at any device pixel ratio. UiLayoutManager publishes
    // its geometry from this same layout.
    this.emitSeatAvatarOverlays();
  }

  // computes circular avatar position at the start of each exposure panel and emits HTML overlay state
  private seatExposureAvatarGeometry(
    seat: TableSeat,
  ): { readonly x: number; readonly y: number; readonly size: number; readonly reserve: number } | null {
    if (!this.layout) return null;
    const mode = this.exposurePanelMode();
    const lipRatio = this.gameLayout.exposureLipRatio(mode);
    const stripRatio = this.gameLayout.exposureNameStripRatio(mode);
    const contentRatio = 1 - lipRatio - stripRatio;

    // larger circular avatar on desktop while keeping mobile/tablet compact
    const isDesktop = mode === "desktop";
    const sizeRatio = isDesktop ? 0.92 : 0.72;
    const minSize = isDesktop ? 32 : 18;
    const maxSize = isDesktop ? 56 : 30;

    if (seat === "bottom") {
      const exposure = this.layout.bottomExposure;
      const contentHeight = exposure.height * (1 - this.gameLayout.bottomExposureLipRatio(mode) - stripRatio);
      const size = Math.round(Phaser.Math.Clamp(contentHeight * sizeRatio, minSize, maxSize));
      const pad = Math.max(4, Math.round(size * 0.18));
      return {
        x: Math.round(exposure.x + pad + size / 2),
        y: Math.round(exposure.y + exposure.height * stripRatio + 1 + contentHeight / 2),
        size,
        reserve: size + pad * 2,
      };
    }

    if (seat === "top") {
      const exposure = this.layout.topExposure;
      const contentHeight = exposure.height * contentRatio;
      const size = Math.round(Phaser.Math.Clamp(contentHeight * sizeRatio, minSize, maxSize));
      const pad = Math.max(4, Math.round(size * 0.18));
      return {
        x: Math.round(exposure.x + pad + size / 2),
        y: Math.round(exposure.y + exposure.height * lipRatio + contentHeight / 2),
        size,
        reserve: size + pad * 2,
      };
    }

    const exposure = seat === "left" ? this.layout.leftExposure : this.layout.rightExposure;
    const contentWidth = exposure.width * contentRatio;
    const size = Math.round(Phaser.Math.Clamp(contentWidth * sizeRatio, minSize, maxSize));
    const pad = Math.max(4, Math.round(size * 0.18));
    const centerX = seat === "left"
      ? exposure.x + exposure.width * lipRatio + contentWidth / 2
      : exposure.x + exposure.width * stripRatio + contentWidth / 2;

    return {
      x: Math.round(centerX),
      y: Math.round(exposure.y + pad + size / 2),
      size,
      reserve: size + pad * 2,
    };
  }

  private emitSeatAvatarOverlays(): void {
    if (!this.callbacks.onSeatAvatarOverlay || !this.layout) return;
    const seats: readonly TableSeat[] = ["top", "right", "left", "bottom"];
    const states: SeatAvatarOverlayState[] = [];

    for (const seat of seats) {
      const geom = this.seatExposureAvatarGeometry(seat);
      if (!geom) continue;
      const info = this.callbacks.getPlayerAvatar?.(seat) ?? { initial: seat.charAt(0).toUpperCase() };
      states.push({
        key: seat,
        photoUrl: info.photoUrl,
        initial: info.initial,
        x: geom.x,
        y: geom.y,
        size: geom.size,
        visible: true,
      });
    }

    this.callbacks.onSeatAvatarOverlay(states);
  }
  /* NEWCODE */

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

    const isPassing = this.tablePhase === GamePhaseEnum.PASSING;
    const isCallAvailable = this.uiLayoutManager?.isCallOptionAvailable() ?? false;
    const isActiveBottomLip = (active || isCallAvailable) && isBottom && !isPassing;
    const lipFill = isActiveBottomLip ? COLOR_AVOCADO_NUM : COLOR_BLUE_NUM;
    const lipHighlight = isActiveBottomLip ? 0xf0eb78 : 0x3c63bb;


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
    /* NEWCODE (2027-01-02): sequence Auto-Pick after any queued or in-flight opponent discard */
    this.game.events.on(
      "auto-pick:requested",
      () => this.handleAutoPickRequested(),
    );
    /* NEWCODE (2027-01-02) */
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

    this.game.events.on("hamburger:toggle", () => this.uiLayoutManager.toggleHamburgerMenu(), this);
    this.game.events.on("hamburger:set-open", (open: boolean) => this.uiLayoutManager.setHamburgerMenuOpen(open), this);
    this.game.events.on("mobile-action:toggle", () => this.uiLayoutManager.toggleMobileActionMenu(), this);

    this.game.events.on(
      "action-menu:set-open",
      (payload: boolean | { open: boolean; submenu?: "settings" }) => {
        if (typeof payload === "boolean") {
          this.uiLayoutManager.setActionMenuOpen(payload);
        } else {
          this.uiLayoutManager.setActionMenuOpen(payload.open, payload.submenu);
        }
      },
      this,
    );

    this.game.events.on("play-stop-charleston", () => this.soundManager.playCharlestonStopVoice(), this);
    this.instructionPanelBg = this.add.graphics().setDepth(50);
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


    this.layoutStaticUi();
  }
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
    this.uiLayoutManager.setMobileHeaderVisible(
      !this.mobileHeaderCollapsed,
    );

  }



  private toggleMobileHeader(): void {
    if (!this.layout) return;

    this.mobileHeaderCollapsed = !this.mobileHeaderCollapsed;
    if (this.mobileHeaderCollapsed) this.uiLayoutManager.closeMobileDrawers();
    this.callbacks.onMobileHeaderChanged(this.mobileHeaderCollapsed);
    this.resize(this.scale.width, this.scale.height);
  }
  private layoutMobileHeaderToggle(): void {
    if (!this.callbacks.onMobileHeaderToggleOverlay) return;

    // Main header hamburger now sits directly at this position; hide the arrow toggle on all devices.
    this.callbacks.onMobileHeaderToggleOverlay({
      visible: false,
      x: 0,
      y: 0,
      icon: "",
    });
  }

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
  private hideClaimWindow(): void {
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.uiLayoutManager.updateClaimWindow(false);
    /* OLDCODE (2027-01-02): cleared latestDiscardTile mid-flight when ui:hide-claim-window arrived after discard
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): keep latestDiscardTile visible until any active discard flight lands */
    if (this.animatingDiscardTileIds.size === 0) {
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }
    /* NEWCODE (2027-01-02) */
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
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
  private layoutClaimTileSprite(): void {
    // We now use HTML for rendering the claim tile, so we don't position a Phaser sprite.
  }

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
  // Public method to extract high-resolution 2x image Data URL from Phaser texture atlas
  public getTileDataUrl(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): string | undefined {
    try {
      const tileObj = (tile && (tile as any).tile_id != null ? this.allTiles[(tile as any).tile_id] : undefined) ?? tile;
      const texture = this.gameService.resolve(tileObj as TileEntityGSDto, 120);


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
  // Resolve tile texture for strongly-typed tile object
  private resolveTileTexture(tile: TileEntityGSDto | GameTileEntity | GameTileEntityGSDto): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = (tile && (tile as any).tile_id != null ? this.allTiles[(tile as any).tile_id] : undefined) ?? tile;
    return this.gameService.resolve(tileObj as TileEntityGSDto, tileWidth);
  }
  private getFrameDataUrl(atlasKey: string, frameKey: string): string | undefined {
    /* NEWCODE (2027-01-02): cache frame data URLs so iOS/Android never re-runs canvas.toDataURL() on every discard */
    const cacheKey = `${atlasKey}:${frameKey}`;
    const cached = this.tileDataUrlCache.get(cacheKey);
    if (cached) return cached;
    /* NEWCODE (2027-01-02) */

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
    /* OLDCODE (2027-01-02)
    return canvas.toDataURL();
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02) */
    const dataUrl = canvas.toDataURL();
    this.tileDataUrlCache.set(cacheKey, dataUrl);
    return dataUrl;
    /* NEWCODE (2027-01-02) */
  }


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

    // dragX, dragY, and displaySize are already in 1:1 CSS screen pixels.
    // Do not divide by DPR; use exact tile size and center it under the pointer.
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;
    proxy.style.display = "block";

  }

  private updateDragProxy(runtime: TileRuntime, dragX: number, dragY: number): void {
    const proxy = this.getDragProxy();
    if (!proxy || proxy.style.display === "none") {
      this.showDragProxy(runtime, dragX, dragY);
      return;
    }
    // Keep HTML proxy directly under pointer at exact tile size across all devices
    const width = Math.round(runtime.image.displayWidth);
    const height = Math.round(runtime.image.displayHeight);
    proxy.style.width = `${width}px`;
    proxy.style.height = `${height}px`;
    proxy.style.transform = `translate3d(${Math.round(dragX - width / 2)}px, ${Math.round(dragY - height / 2)}px, 0)`;

  }

  private hideDragProxy(): void {
    const proxy = this.getDragProxy();
    if (proxy) {
      proxy.style.display = "none";
    }
  }


  private rackDragGhostImage: Phaser.GameObjects.Image | null = null;
  private activeMagneticJokerImage: Phaser.GameObjects.Image | null = null;
  private jokerTargetBorderGraphics: Phaser.GameObjects.Graphics | null = null;

  // Graphics layer for drawing rack tile highlights in Canvas and WebGL modes
  private hintHighlightGraphics: Phaser.GameObjects.Graphics | null = null;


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


  private latestExposures: { bottom: any[], right: any[], top: any[], left: any[] } | null = null;
  private previousTotalExposures = 0;
  private initialExposuresLoaded = false;
  private latestDiscards: GameTileEntityGSDto[] | null = null;

  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    if (this.isOpponentJokerExchangeAnimating) {
      this.pendingPostJokerExposures = exposures;
      return;
    }
    this.renderExposuresSet(exposures);
  }
  private renderExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[], suppressCallSound?: boolean }): void {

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

    if (!this.layout || Object.keys(this.allTiles).length === 0) return;

    // A successful reverse CALL removes the pending local meld from the
    // authoritative state. Once we have left NEED_EXPOSURE, discard any local
    // sprite that no longer belongs to a server exposure so the restored
    // discard can render exactly once from the WebSocket state.
    this.reconcileLocalExposureTiles(exposures.bottom);

    let discardAreaChanged = false;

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
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        runtime.image.setData("tile-id", Number(tile.tile_id));

        runtime.image.disableInteractive();
        runtime.image.off("pointerup");

        if (this.isJoker(tile.tile_id)) {
          this.setupJokerInteraction(runtime.image, tile.tile_id, "bottom");
        } else {
          runtime.image.setData("joker-swap-enabled", false);
          runtime.image.setData("joker-tile-id", undefined);
          runtime.image.setData("joker-seat", undefined);
        }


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


    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);

    // Keep bottom exposure tiles hidden if bottom seat won Mahjong
    if (this.isBottomWinnerHidden) {
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }
    this.layoutCalledBottomExposureTiles();
    this.updateExposureCloseButtonsState();
    this.updateInstructionText();


    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      const melds = exposures[seat];

      // Clean up old ones since they don't have interactions
      this.calledOpponentExposureTiles[seat].forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[seat] = [];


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
      let opponentMeldIndex = 0;
      for (const meld of melds) {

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

          // Prevent rendering tiles that are confirmed in our authoritative rack hand
          const isTileInOurRack = this.rackTiles.some(t => t.tile_id === tile.tile_id);
          if (isTileInOurRack) continue;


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
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          image.setData("tile-id", Number(tile.tile_id));

          if (this.recentExchangeNaturalTileIds.has(Number(tile.tile_id))) {
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }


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

        opponentMeldIndex++;

      }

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

      this.layoutCalledOpponentExposureTiles(seat);
    }
    /* keep dead seats' exposure tiles visually disabled after exposure re-layout */
    this.applyDeadStateToAllExposures();


    // Also re-position debug hands after exposure changes
    for (const seat of ["top", "left", "right"] as const) {
      this.layoutDebugOpponentHandTiles(seat);
    }


    // Refresh the discard grid to clear any gap left by the claimed discard
    if (discardAreaChanged) {
      this.layoutDiscardTiles(true);
      this.layoutOpponentDiscardTiles();
    }
  }


  // Handle debug opponent hands received from Angular
  private handleDebugOpponentHands(hands: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestDebugOpponentHands = hands;
    this.renderDebugOpponentHands(hands);
  }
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


    for (const seat of ["top", "left", "right"] as const) {
      const tileList = hands[seat] || [];

      // Clean up previous debug sprites for this seat
      this.debugOpponentHandTiles[seat].forEach((img) => img.destroy());
      this.debugOpponentHandTiles[seat] = [];

      // Calculate responsive full-fit tile size so debug hand tiles are never cut off
      const { width: smallTileWidth, height: smallTileHeight } =
        this.debugOpponentHandTileSize(seat, tileList.length);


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

      const posY = Math.round(outer.y + tileHeight / 2);

      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(0);
        image.setPosition(Math.round(startX + index * step), posY);
      });
    } else if (seat === "left") {
      const exposure = this.layout.leftExposure;
      const totalHeight = tiles.length * step - gap;
      const startY = exposure.y + exposure.height / 2 - totalHeight / 2 + tileWidth / 2;

      const posX = Math.round(outer.x + tileHeight / 2);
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

      const posX = Math.round(rightBorderX - tileHeight / 2);
      tiles.forEach((image, index) => {
        image.setDisplaySize(tileWidth, tileHeight);
        image.setAngle(90);
        image.setPosition(posX, Math.round(startY + index * step));
      });
    }
  }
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
    const nextCallMeldIdx = this.calledBottomExposureTiles.reduce(
      (max, img) => Math.max(max, (img.getData("meld-index") ?? 0) + 1),
      0
    );
    image.setData("meld-index", nextCallMeldIdx);
    this.calledBottomExposureTiles.push(image);
    // Remove shadow when tile moves to exposure (shadow only shown in rack)
    this.removeTileTextureFilter(image);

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
  private maxLeftExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["left"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("left");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;

    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2 + (this.seatExposureAvatarGeometry("left")?.reserve ?? 0);
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap + edgePadding;

    return Math.max(0, contentHeight - this.layout.leftExposure.height);
  }

  private maxRightExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["right"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("right");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;

    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2 + (this.seatExposureAvatarGeometry("right")?.reserve ?? 0);
    const contentHeight = tiles.length * tile.width + totalMelds * groupGap + edgePadding;

    return Math.max(0, contentHeight - this.layout.rightExposure.height);
  }

  private maxTopExposureScroll(): number {
    const tiles = this.calledOpponentExposureTiles["top"];
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledOpponentExposureTileSize("top");
    const groupGap = Math.max(6, Math.round(tile.width * 0.20));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;

    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2 + (this.seatExposureAvatarGeometry("top")?.reserve ?? 0);
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap + edgePadding;

    return Math.max(0, contentWidth - this.layout.topExposure.width);
  }
  private maxBottomExposureScroll(): number {
    this.sanitizeBottomExposureTiles();
    const tiles = this.calledBottomExposureTiles;
    if (!tiles || tiles.length === 0) return 0;
    const tile = this.calledBottomExposureTileSize();
    const groupGap = Math.max(8, Math.round(tile.width * 0.22));
    const totalMelds = tiles.length > 0 ? (tiles[tiles.length - 1]?.getData?.("meld-index") ?? 0) : 0;

    const edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2 + (this.seatExposureAvatarGeometry("bottom")?.reserve ?? 0);
    const contentWidth = tiles.length * tile.width + totalMelds * groupGap + edgePadding;

    return Math.max(0, contentWidth - this.layout.bottomExposure.width);
  }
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

    const avatarOffset = this.seatExposureAvatarGeometry("bottom")?.reserve ?? 0;
    const startX = exposure.x + avatarOffset + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.bottomExposureScrollX;

    return {
      // 0 gap within the same meld, plus groupGap between separate melds
      x: Math.round(startX + index * tile.width + meldIndex * groupGap),
      y: Math.round(exposure.y + nameStripHeight + 1 + contentHeight / 2),
    };
  }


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
  private layoutCalledBottomExposureTiles(): void {
    this.sanitizeBottomExposureTiles();
    const activeTiles = this.calledBottomExposureTiles.filter((image) => image.active);
    if (activeTiles.length === 0) return;

    const baseTile = this.calledBottomExposureTileSize();
    const baseGap = Math.max(2, Math.round(baseTile.width * 0.05));
    const avatarOffset = this.seatExposureAvatarGeometry("bottom")?.reserve ?? 0;
    const availWidth = Math.max(40, this.layout.bottomExposure.width - 8 - avatarOffset);
    const maxTileWidth = Math.floor(
      (availWidth - Math.max(0, activeTiles.length - 1) * baseGap) / activeTiles.length,
    );
    const scale = maxTileWidth < baseTile.width ? maxTileWidth / Math.max(1, baseTile.width) : 1;
    const fittedWidth = Math.max(12, Math.floor(baseTile.width * scale));
    const fittedHeight = Math.max(16, Math.floor(baseTile.height * scale));
    const step = fittedWidth + Math.max(1, Math.round(baseGap * scale));
    const startX = this.layout.bottomExposure.x + avatarOffset + 4 + fittedWidth / 2;
    const targetY = this.calledBottomExposureTilePosition(0).y;

    activeTiles.forEach((image, activeIndex) => {
      const targetX = scale < 1
        ? Math.round(startX + activeIndex * step)
        : this.calledBottomExposureTilePosition(activeIndex).x;
      image.setDisplaySize(fittedWidth, fittedHeight).setPosition(targetX, targetY);
      // Ensure exposure tiles do not retain shadow
      this.removeTileTextureFilter(image);

      image.setVisible(
        !this.isBottomWinnerHidden &&
        targetX >= this.layout.bottomExposure.x &&
        targetX <= this.layout.bottomExposure.x + this.layout.bottomExposure.width,
      );

    });
    for (const tileId of this.exposureCloseButtons.keys()) {
      this.positionExposureCloseButton(tileId);
    }
  }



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

  }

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
      const avatarOffset = this.seatExposureAvatarGeometry("top")?.reserve ?? 0;
      const startX = exposure.x + avatarOffset + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - this.topExposureScrollX;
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
      const avatarOffset = this.seatExposureAvatarGeometry(seat)?.reserve ?? 0;
      const startY = exposure.y + avatarOffset + Math.max(5, Math.round(tile.width * 0.18)) + tile.width / 2 - scrollY;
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

      } else {
        this.tweens.killTweensOf(image);
        image.setPosition(target.x, target.y);

        image.setAngle(angle);

      }
      image.setDepth(15);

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


      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      /* NEWCODE (2027-01-02): never snap an in-flight opponent discard tile */
      if (numericId != null && this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE (2027-01-02) */
      const slot = this.discardSlotFor(
        numericId != null ? this.discardSlotIndex(numericId, index) : index,
        grid,
      );

      if (image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(image);
      }
      image.setDisplaySize(grid.tileWidth, grid.tileHeight).setPosition(slot.x, slot.y);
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


  /** Removes one rack tile and animates it into the current local exposure. */
  private moveRackTileToBottomExposure(runtime: TileRuntime): void {
    if (!this.canAddTileToBottomExposure(runtime.vm)) return;

    // Clear active hint highlights when moving a tile to exposure
    this.clearHintHighlights();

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


    // Use the same clearly noticeable feedback as a discard. `tile-tap`
    // uses native selectionChanged(), which is too subtle on many devices.
    this.playHaptic("tile-discard");
    this.removeFromRackOrder(runtime.vm.tile_id!);
    this.reindexRackRuntimeSlots();
    runtime.zone = "exposure";
    runtime.selected = false;
    runtime.isDragging = false;
    this.selectedIds.delete(runtime.vm.tile_id!);

    runtime.image.clearTint().disableInteractive();
    // Remove shadow when tile moves to exposure (shadow only shown in rack)
    this.removeTileTextureFilter(runtime.image);

    this.sanitizeBottomExposureTiles();

    const prevTile = this.calledBottomExposureTiles.length > 0 ? this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1] : null;
    const currentMeldIdx = prevTile ? (prevTile.getData("meld-index") ?? 0) : 0;
    runtime.image.setData("exposure-asset", this.exposureBuildAsset);
    runtime.image.setData("meld-index", currentMeldIdx);

    this.calledBottomExposureTiles.push(runtime.image);
    this.activeExposureBuildTileIds.push(runtime.vm.tile_id!);

    if (this.isJoker(runtime.vm.tile_id!)) {
      this.setupJokerInteraction(runtime.image, runtime.vm.tile_id!, "bottom");
    }

    const tile = this.calledBottomExposureTileSize();
    const target = this.calledBottomExposureTilePosition(
      this.calledBottomExposureTiles.length - 1,
    );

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
    this.layoutRackTiles(true);
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.updateInstructionText();
  }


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

    const buildIndex = this.activeExposureBuildTileIds.indexOf(tileId);
    if (buildIndex >= 0) this.activeExposureBuildTileIds.splice(buildIndex, 1);

    const exposureIndex = this.calledBottomExposureTiles.indexOf(runtime.image);
    if (exposureIndex >= 0) this.calledBottomExposureTiles.splice(exposureIndex, 1);

    if (this.calledBottomExposureTiles.length === 0 || this.activeExposureBuildTileIds.length === 0) {
      this.exposureBuildAsset = undefined;
    }

    this.updateExposureCloseButtonsState();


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

    this.layoutRackTiles(true);
    this.layoutCalledBottomExposureTiles();
    this.updateInstructionText();
  }
  private ensureExposureCloseButton(tileId: number): void {
    if (this.exposureCloseButtons.has(tileId)) return;
    if (tileId === this.pendingCallTileId && this.pendingCallHasExposedRackTile) {
      return;
    }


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

    button.setAlpha(0.001).disableInteractive();


    this.exposureCloseButtons.set(tileId, button);
  }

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

        button.disableInteractive();
        button.setAlpha(0.001);

        button.setVisible(true);
        this.positionExposureCloseButton(id);
      } else {
        button.disableInteractive();
        button.setVisible(false);
      }
    }

    this.publishTileCloseButtonsOverlay();

  }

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


  private positionExposureCloseButton(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    const close = this.exposureCloseButtons.get(tileId);
    if (!runtime || !close) return;

    const size = this.calledBottomExposureTileSize();
    const closeRadius = this.passCloseButtonRadius();

    const cornerX = runtime.image.x + size.width / 2;
    const cornerY = runtime.image.y - size.height / 2;

    const inwardX = -0.5;
    const inwardY = 0.5;

    const length = Math.max(1, Math.hypot(inwardX, inwardY));
    close.setPosition(
      Math.round(cornerX + (inwardX / length) * (closeRadius * 0.45)),
      Math.round(cornerY + (inwardY / length) * (closeRadius * 0.45)),
    );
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


    this.resizePassCloseButton(close);

    this.publishTileCloseButtonsOverlay();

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
  // dims and disables exposure tiles (including Jokers) for any dead seat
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
    /* do not allow Joker exchange on a dead seat's exposure */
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


    // Remove previous listener first because bottom exposure images are reused on every update
    image.off("pointerup");
    image.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
      void this.executeJokerSwapForDoubleTap(image);
    });

  }

  private async executeJokerSwapForDoubleTap(jokerImage: Phaser.GameObjects.Image): Promise<void> {

    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;
    // Joker exchange is only legally permitted during your turn after picking a tile (NEED_DISCARD).
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.activeSeat !== "bottom" || this.turnStage !== GameTurnStageEnum.NEED_DISCARD) return;

    const exposedAsset = jokerImage.getData("exposure-asset") as string | undefined;
    if (!exposedAsset) return;

    // Find matching tile in rack
    const replacement = this.rackOrder
      .map((id) => this.tileMap.get(id))
      .find((runtime): runtime is TileRuntime => Boolean(
        runtime && runtime.zone === "rack" && this.isMatchingJokerReplacement(runtime.vm, exposedAsset)
      ));

    if (!replacement) return;
    await this.executeJokerSwap(jokerImage, replacement, "double-tap");
  }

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

  private async executeJokerSwap(
    jokerImage: Phaser.GameObjects.Image,
    replacement: TileRuntime,
    mode: "double-tap" | "drag-and-drop" = "double-tap"
  ): Promise<void> {

    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return;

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
    /* block Joker exchange if target seat or local seat is dead */
    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;

    const rackReplacementTileId = replacement.vm.tile_id ?? (replacement.vm as any).id;
    if (rackReplacementTileId == null) return;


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

  }

  private handleJokerSwapDrop(pointerX: number, pointerY: number, droppedTile: TileRuntime): boolean {

    if (this.isJokerSwapInFlight || this.pendingLocalJokerSwap) return false;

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

  }
  /** Cancels or removes the current Joker Swap confirmation popup. */
  private closeJokerSwapWindow(): void {
    this.pendingJokerSwap = undefined;
    this.jokerSwapWindow?.destroy(true);
    this.jokerSwapWindow = undefined;
    this.syncTableOverlayBlockLevel();
  }

  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    // Clear any active claim presentation immediately so Mahjong reveals never stall
    if (this.activeClaimPresentation) {
      this.resetClaimPresentation();
    }
    this.renderMahjongWinCelebration(result);
  }

  private renderMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (!this.layout) return;

    this.playSfx("mahjong");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
    this.revealOpponentHands(result);
  }
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;
    this.isBottomHandRevealed = true;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }


    // Collect tile IDs already present in bottom exposure tray to prevent duplicates
    const existingBottomIds = new Set<number>();
    for (const img of this.calledBottomExposureTiles) {
      const id = Number(img?.getData?.("tile-id"));
      if (!isNaN(id)) existingBottomIds.add(id);
    }


    // 2. If revealed sprites were already created, ensure they are visible and attached
    if (this.revealedBottomHandSprites.length > 0) {
      for (const img of this.revealedBottomHandSprites) {
        if (img && img.active) {
          img.setVisible(true);

          const imgTileId = Number(img.getData("tile-id"));
          if (!this.calledBottomExposureTiles.includes(img) && (isNaN(imgTileId) || !existingBottomIds.has(imgTileId))) {
            if (!isNaN(imgTileId)) existingBottomIds.add(imgTileId);
            this.calledBottomExposureTiles.push(img);
          }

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

      if (existingBottomIds.has(tileId)) continue;
      existingBottomIds.add(tileId);

      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);

        image.setData("tile-id", tileId);

        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
        this.revealedBottomHandSprites.push(image);
      }
    }

    // 5. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }


  private revealOpponentHands(result: MahjongWinCelebration): void {

    // Clear debug hands so margins do not linger after game finishes
    for (const debugSeat of ["top", "left", "right"] as const) {
      this.debugOpponentHandTiles[debugSeat].forEach((img) => img.destroy());
      this.debugOpponentHandTiles[debugSeat] = [];
    }


    // 1. Clean up exposure area for the winner seat (winner hand is displayed in the popup)
    if (result.winner && result.winner !== "bottom") {

      this.isBottomWinnerHidden = false;

      const winnerSeat = result.winner as Exclude<TableSeat, "bottom">;

      this.revealedOpponentTileIds[winnerSeat] = [];

      this.calledOpponentExposureTiles[winnerSeat]?.forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[winnerSeat] = [];
      this.layoutCalledOpponentExposureTiles(winnerSeat);
    } else if (result.winner === "bottom") {

      this.isBottomWinnerHidden = true;

      // If bottom won, hide bottom exposure tiles as well
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }

      for (const runtime of this.tileMap.values()) {
        if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
          runtime.image.setVisible(false);
        }
      }

    }

    // Reveal bottom hand tiles if another seat won Mahjong
    if (result.winner !== "bottom") {
      this.revealBottomHandToExposure();
    }

    if (result.winner) {
      this.showWinnerExposureLabel(result.winner);
    }


    if (!result.opponentHands) return;

    // 2. Reveal remaining hands only for players who did NOT win
    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      if (seatPos === result.winner) continue; // Never reveal winner tiles in exposure area

      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;


      this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id));


      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];

      const existingIds = new Set<number>();
      for (const existingImg of existingTiles) {
        const existingId = Number(existingImg?.getData?.("tile-id"));
        if (!isNaN(existingId)) existingIds.add(existingId);
      }

      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {

        const numTileId = Number(tileId);
        if (isNaN(numTileId) || existingIds.has(numTileId)) continue;
        existingIds.add(numTileId);

        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);

          image.setData("tile-id", numTileId);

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
    /* keep dead seats' exposure tiles visually disabled after exposure re-layout */
    this.applyDeadStateToAllExposures();
  }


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

  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>, skipWallSound: boolean = false): void {
    if (!this.layout) return;
    if (!skipWallSound) {
      this.playSfx("wall-game");
    }

    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    if (seatsData) {
      const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
      for (const seat of seatPositions) {
        const tileIds = seatsData[seat] || [];
        if (tileIds.length === 0) continue;


        this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id));


        const tileSize = this.calledOpponentExposureTileSize(seat);
        const existingTiles = this.calledOpponentExposureTiles[seat];

        const existingIds = new Set<number>();
        for (const existingImg of existingTiles) {
          const existingId = Number(existingImg?.getData?.("tile-id"));
          if (!isNaN(existingId)) existingIds.add(existingId);
        }

        const revealMeldIndex = existingTiles.length > 0
          ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
          : 0;

        for (const tileId of tileIds) {

          const numTileId = Number(tileId);
          if (isNaN(numTileId) || existingIds.has(numTileId)) continue;
          existingIds.add(numTileId);

          const fullTile = this.allTiles[tileId] || {
            category: 'SUITED',
            type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
            rank: (tileId % 9) + 1
          };

          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (texture) {
            const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
            image.setData("meld-index", revealMeldIndex);

            image.setData("tile-id", numTileId);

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

    // Reveal bottom seat hand tiles in bottom exposure tray
    this.revealBottomHandToExposure();
  }

  private closeMahjongWinCelebration(): void {
    // The native HTML popup now handles its own dismissal.
  }

  /**
   * Shows the first Dead Hand step. Each opponent exposure is highlighted and
   * its arrow/panel is clickable, so the player chooses the hand directly on
   * the table before choosing a reason for the claim.
   */
  private showDeadHandSeatSelection(): void {

    // Allow Call Dead Hand in PLAYING and CLAIM phases; alert otherwise
    if (!this.layout) return;
    if (this.tablePhase !== GamePhaseEnum.PLAYING && this.tablePhase !== GamePhaseEnum.CLAIM) {
      this.callbacks.onDeadHandUnavailable?.();
      return;
    }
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


  private lastOpponentPickTime: number = 0;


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


  private handleResolvedClaimPresentation(payload: ResolvedClaimPresentation): void {
    if (this.activeClaimPresentation) {
      this.deferredClaimVisualUpdates.push({ type: "claim", payload });
      return;
    }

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
    if (!this.layout || payload.tile.tile_id == null) return;

    const tileId = Number(payload.tile.tile_id);
    const existingImage = this.findDiscardImage(tileId);

    if (existingImage) {

      this.animatingDiscardTileIds.delete(tileId);

      this.tweens.killTweensOf(existingImage);
      const grid = this.discardGrid();
      const oppIdx = this.opponentDiscardTiles.indexOf(existingImage);
      const fallbackIdx = oppIdx >= 0 ? oppIdx : Math.max(0, this.discardSlotOrder.length - 1);
      const slotIndex = this.discardSlotIndex(tileId, fallbackIdx);
      const slot = this.discardSlotFor(slotIndex, grid);

      this.activeClaimPresentation = payload;

      const dist = Phaser.Math.Distance.Between(existingImage.x, existingImage.y, slot.x, slot.y);
      if (dist > 10) {

        this.claimPresentationTimer?.remove(false);
        this.claimPresentationTimer = this.time.delayedCall(
          CLAIM_DISCARD_FLIGHT_MS + CLAIM_RECOGNITION_BEAT_MS + 350,
          () => this.finishClaimPresentation(payload.key)
        );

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


    const tile = this.allTiles[tileId] ?? payload.tile;
    const grid = this.discardGrid();
    const texture = this.gameService.resolve(tile as any, grid.tileWidth);
    if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
      return;
    }

    this.activeClaimPresentation = payload;

    this.claimPresentationTimer?.remove(false);
    this.claimPresentationTimer = this.time.delayedCall(
      CLAIM_DISCARD_FLIGHT_MS + CLAIM_RECOGNITION_BEAT_MS + 350,
      () => this.finishClaimPresentation(payload.key)
    );

    const source = this.pickTargetPointForSeat(payload.discardedBy);
    this.addDiscardSlot(tileId);
    const slot = this.discardSlotFor(this.discardSlotIndex(tileId, this.opponentDiscardTiles.length), grid);
    const image = this.add.image(source.x, source.y, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight);

    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", tileId);
    image.setData("synthetic-claim-discard", true);
    this.discardContainer.add(image);
    this.opponentDiscardTiles.push(image);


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


    this.claimPresentationTimer?.remove(false);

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

  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    // Clear discarded tile visual when claim presentation completes
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.processNextDeferredVisualUpdate();
  }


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

    if (this.callPresentationTimer) {
      clearTimeout(this.callPresentationTimer);
      this.callPresentationTimer = undefined;
    }
    this.activeCallPresentationSeat = undefined;

  }
  private handleOpponentPick(payload: { seat: TableSeat }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-pick", payload })) return;
    /* NEWCODE (2027-01-02): do not interrupt Bottom's active discard flight with next bot's pick/haptic/sfx */
    const isTabHidden = typeof document !== "undefined" && document.hidden;
    if (!isTabHidden && this.animatingDiscardTileIds.size > 0) {
      this.pendingOpponentPickQueue.push(payload);
      return;
    }
    /* NEWCODE (2027-01-02) */
    this.processOpponentPick(payload);
  }
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    /* OLDCODE (2027-01-02): cleared Bottom's latestDiscardTile preview while the discarded tile was still flying
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): only clear preview if no discard tile is currently in flight */
    if (this.animatingDiscardTileIds.size === 0) {
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }
    /* NEWCODE (2027-01-02) */
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
  // Delay opponent discard until both pick animation and any active opponent Joker flip complete
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;

    // process immediately when tab is hidden; otherwise queue without cancelling prior pending discards
    const isTabHidden = typeof document !== "undefined" && document.hidden;
    if (isTabHidden) {
      this.flushPendingOpponentDiscards();
      this.processOpponentDiscard(payload);
      return;
    }

    const waitMs = this.isOpponentJokerExchangeBusy()
      ? 120
      : Math.max(0, this.animationDuration - (Date.now() - this.lastOpponentPickTime));

    if (waitMs > 0) {
      this.pendingOpponentDiscardQueue.push(payload);
      if (!this.opponentDiscardWaitTimer) {
        this.opponentDiscardWaitTimer = this.time.delayedCall(waitMs, () => {
          this.opponentDiscardWaitTimer = undefined;
          this.flushPendingOpponentDiscards();
        });
      }
    } else {
      this.flushPendingOpponentDiscards();
      this.processOpponentDiscard(payload);
    }
  }

  private flushPendingOpponentDiscards(): void {
    if (this.pendingOpponentDiscardQueue.length === 0) return;
    if (this.isOpponentJokerExchangeBusy()) {
      if (!this.opponentDiscardWaitTimer) {
        this.opponentDiscardWaitTimer = this.time.delayedCall(120, () => {
          this.opponentDiscardWaitTimer = undefined;
          this.flushPendingOpponentDiscards();
        });
      }
      return;
    }
    const queued = this.pendingOpponentDiscardQueue.splice(0);
    for (const item of queued) {
      this.processOpponentDiscard(item);
    }
  }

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
    this.pendingOpponentDiscardQueue = [];
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    /* NEWCODE (2027-01-02) */
    this.flushPendingAutoPickIfReady();
    /* NEWCODE (2027-01-02) */
    this.activeOpponentJokerCleanup?.();
    this.activeOpponentJokerCleanup = undefined;
    this.opponentJokerExchangeQueue = [];
    this.isOpponentJokerExchangeAnimating = false;
    this.pendingPostJokerExposures = undefined;
    this.recentExchangeNaturalTileIds.clear();
    this.clearJokerSwapLock();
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

    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();

    const numFromTileId = Number(payload.from_tile_id);
    const numJokerTileId = Number(payload.joker_tile_id);
    const { from_seat, to_seat } = payload;
    const from_tile_id = numFromTileId;
    const joker_tile_id = numJokerTileId;

    // Determine the source starting position of the exposed Joker.
    // The Joker tile is in to_seat's exposure panel (left, right, top, or bottom).
    let oldJokerPos = { x: this.layout.tableOuter.x, y: this.layout.tableOuter.y, scale: 1 };
    let jokerKey = "tiles";
    let jokerFrame = "1-bam";
    let foundJokerInExposure = false;

    if (to_seat && to_seat !== "bottom") {
      const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
      if (opponentImages && opponentImages.length > 0) {

        let jokerImg = opponentImages.find(
          (img: Phaser.GameObjects.Image) => img.active && Number(img.getData("joker-tile-id")) === numJokerTileId
        );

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

      let bottomJokerImg = this.calledBottomExposureTiles.find(
        (img: Phaser.GameObjects.Image) => img.active && Number(img.getData("joker-tile-id")) === numJokerTileId
      );
      if (!bottomJokerImg) {
        bottomJokerImg = this.calledBottomExposureTiles.find(
          (img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled")
        );
      }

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


    let jokerTile = this.tileMap.get(numJokerTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numJokerTileId));
    let naturalTile = this.tileMap.get(numFromTileId) ?? (this.tileMap as Map<any, TileRuntime>).get(String(numFromTileId));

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
    else {
      const targetPoint = this.pickTargetPointForSeat(from_seat as TableSeat);
      destJokerPos = { x: targetPoint.x, y: targetPoint.y, scale: 0.5 };
    }

    // Determine destination position for Natural tile (entering to_seat exposure)
    // The natural tile must land directly where the Joker was in the exposure area
    const destNaturalPos = { ...oldJokerPos, scale: oldJokerPos.scale };


    let exposureAsset: string | undefined;
    let exposureIndex = -1;

    let exposureMeldIndex = 0;


    if (to_seat === "bottom" && jokerTile && jokerTile.image) {
      exposureAsset = jokerTile.image.getData("exposure-asset") as string | undefined;
      exposureIndex = this.calledBottomExposureTiles.indexOf(jokerTile.image);

      exposureMeldIndex = jokerTile.image.getData("meld-index") ?? 0;

    }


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


    if (to_seat === "bottom") {
      // Natural tile is entering bottom player's exposure
      if (naturalTile) {
        naturalTile.zone = "exposure";
        naturalTile.selected = false;
        naturalTile.isDragging = false;
        this.selectedIds.delete(from_tile_id);
        naturalTile.image.clearTint();

        // Remove shadow when tile moves to exposure (shadow only shown in rack)
        this.removeTileTextureFilter(naturalTile.image);

        naturalTile.image.disableInteractive();
        naturalTile.image.setDepth(42);
        if (exposureAsset) {
          naturalTile.image.setData("exposure-asset", exposureAsset);
        }

        naturalTile.image.setData("meld-index", exposureMeldIndex);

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


    const naturalClone = this.add.image(oldNaturalPos.x, oldNaturalPos.y, naturalKey, naturalFrame)
      .setScale(oldNaturalPos.scale).setDepth(150);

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


    if (naturalTile && naturalTile.image && naturalTile.image.active) naturalTile.image.setAlpha(0);
    if (jokerTile && jokerTile.image && jokerTile.image.active) jokerTile.image.setAlpha(0);

    setTimeout(() => {
      if (!this.sys || !this.layout) return;


      this.animationManager.animateJokerExchange(
        jokerClone,
        naturalClone,
        destJokerPos,
        destNaturalPos,
        260,
        () => {

          if (naturalTile && naturalTile.image && naturalTile.image.active && to_seat === "bottom") {
            naturalTile.image.setPosition(destNaturalPos.x, destNaturalPos.y);
            naturalTile.image.setAlpha(1);
          }
          if (jokerTile && jokerTile.image && jokerTile.image.active) {
            jokerTile.image.setPosition(destJokerPos.x, destJokerPos.y);
            jokerTile.image.setAlpha(1);
          }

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

          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.clearJokerSwapLock();
          }

          if (to_seat === "bottom") {
            this.layoutCalledBottomExposureTiles();
          }

        },
        swapMode
      );
    }, 50);
  }

  private processOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {

    if (this.tablePhase === GamePhaseEnum.PASSING || !this.layout) return;

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(payload.tile as any);


    // Display enlarged visual of opponent's discarded tile at center of buttons
    this.updateLatestDiscardVisual(payload.tile);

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
    // avoid duplicate discard sprite if discards:set already rendered this tile
    if (this.findDiscardImage(discardId)) return;
    // NEWCODE

    /* OLDCODE (2027-01-02)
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


    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", discardId);
    this.discardContainer.add(image);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);

    if (reverseVisual) this.pendingReverseCallVisual = undefined;


    // Flight duration matches the active bot animation speed
    const flightDuration = this.animationDuration;
    this.tweens.add({
      targets: image,
      x: Math.round(targetX),
      y: Math.round(targetY),
      duration: flightDuration,
      ease: "Cubic.Out",
    });
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear if no claim window is active 
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }

    }, flightDuration);
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): protect opponent discard with animatingDiscardTileIds, fly unmasked at depth 190 with Linear, dock on onComplete */
    const numericDiscardId = Number(discardId);
    this.animatingDiscardTileIds.add(numericDiscardId);
    this.addDiscardSlot(discardId);
    const discardSlot = this.discardSlotFor(
      this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
      grid,
    );
    const targetX = discardSlot.x;
    const targetY = discardSlot.y;
    const image = this.add
      .image(sourceX, sourceY, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight)
      .setDepth(190);

    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", discardId);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);

    if (reverseVisual) this.pendingReverseCallVisual = undefined;

    const dockOpponentDiscard = () => {
      if (!this.animatingDiscardTileIds.has(numericDiscardId)) return;
      this.animatingDiscardTileIds.delete(numericDiscardId);

      if (!image.active) return;

      if (image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(image);
      }

      const latestGrid = this.discardGrid();
      const latestSlotIdx = this.discardSlotIndex(numericDiscardId, this.opponentDiscardTiles.indexOf(image));
      const latestSlot = this.discardSlotFor(Math.max(0, latestSlotIdx), latestGrid);

      image.setDisplaySize(latestGrid.tileWidth, latestGrid.tileHeight);
      image.setPosition(Math.round(latestSlot.x), Math.round(latestSlot.y));

      const area = this.layout.discardArea;
      const tileTop = latestSlot.y - latestGrid.tileHeight / 2;
      const tileBottom = latestSlot.y + latestGrid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);

      this.scrollToBottomDiscard(true);
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      /* NEWCODE (2027-01-02) */
      this.flushPendingAutoPickIfReady();
      /* NEWCODE (2027-01-02) */
    };

    const flightDuration = this.animationDuration;
    const safetyTimer = this.time.delayedCall(flightDuration + 150, () => {
      dockOpponentDiscard();
    });

    this.animationManager.animateDiscardDrop(
      image,
      Math.round(targetX),
      Math.round(targetY),
      flightDuration,
      "Linear",
      () => {
        safetyTimer.remove(false);
        dockOpponentDiscard();
      },
      () => {
        safetyTimer.remove(false);
        this.animatingDiscardTileIds.delete(numericDiscardId);
        /* NEWCODE (2027-01-02) */
        this.flushPendingAutoPickIfReady();
        /* NEWCODE (2027-01-02) */
      },
    );
    /* NEWCODE (2027-01-02) */


  }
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


  private handleDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    this.latestDiscards = tiles;
    if (this.deferClaimVisualUpdate({ type: "discards", payload: tiles })) return;
    this.renderDiscardsSet(tiles);
  }

  private renderDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    if (!this.layout) return;
    const grid = this.discardGrid();

    // reconcile discardSlotOrder and sprites strictly against authoritative server order
    const authoritativeIds: number[] = [];
    const authoritativeTileMap = new Map<number, GameTileEntityGSDto>();
    for (const tile of tiles) {
      if (tile?.tile_id == null) continue;
      const discardId = Number(tile.tile_id);
      if (this.isTileInAnyExposure(discardId)) continue;
      if (!authoritativeTileMap.has(discardId)) {
        authoritativeIds.push(discardId);
        authoritativeTileMap.set(discardId, tile);
      }
    }

    // Preserve any locally in-flight discard at the end until server confirms it
    const inFlightLocalIds = [...this.animatingDiscardTileIds].filter(
      (id) => !authoritativeTileMap.has(id) && !this.isTileInAnyExposure(id),
    );
    const nextSlotOrder = [...authoritativeIds, ...inFlightLocalIds];

    this.discardSlotOrder.length = 0;
    this.discardSlotOrder.push(...nextSlotOrder);

    const validSlotSet = new Set<number>(nextSlotOrder);

    // Remove stale opponent discard sprites no longer in authoritative list
    for (let i = this.opponentDiscardTiles.length - 1; i >= 0; i -= 1) {
      const img = this.opponentDiscardTiles[i];
      const rawId = img.getData("discard-id");
      const discardId = rawId != null ? Number(rawId) : undefined;
      if (discardId == null || !validSlotSet.has(discardId)) {
        img.destroy();
        this.opponentDiscardTiles.splice(i, 1);
      }
    }

    // Remove stale local discard sprites no longer in authoritative list (unless animating)
    for (let i = this.discardedTileIds.length - 1; i >= 0; i -= 1) {
      const id = Number(this.discardedTileIds[i]);
      if (!validSlotSet.has(id) && !this.animatingDiscardTileIds.has(id)) {
        this.discardedTileIds.splice(i, 1);
        const runtime = this.tileMap.get(id);
        if (runtime && runtime.zone === "discard") {
          runtime.image.destroy();
          this.tileMap.delete(id);
        }
      }
    }

    // do not statically place tiles that are queued for opponent discard flight animation
    const queuedOpponentDiscardIds = new Set<number>(
      this.pendingOpponentDiscardQueue
        .map((item) => item.tile?.tile_id)
        .filter((id): id is number => id != null)
        .map((id) => Number(id)),
    );

    // Add any missing discard tiles from authoritative list
    for (const discardId of authoritativeIds) {
      if (queuedOpponentDiscardIds.has(discardId)) continue;
      const existingSprite = this.findDiscardImage(discardId);
      if (existingSprite) continue;

      const tile = authoritativeTileMap.get(discardId);
      if (!tile) continue;
      const texture = this.gameService.resolve(tile as any, grid.tileWidth);
      if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) continue;

      const discardSlot = this.discardSlotFor(
        this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
        grid,
      );

      const image = this.add
        .image(discardSlot.x, discardSlot.y, texture.atlasKey, texture.frameKey)
        .setDisplaySize(grid.tileWidth, grid.tileHeight);

      this.applyTileTextureFilter(image);
      image.disableInteractive();
      image.setData("discard-id", discardId);
      this.discardContainer.add(image);
      this.opponentDiscardTiles.push(image);
    }

    // Snap all discard sprites to their exact authoritative slot indices
    this.layoutDiscardTiles(false);
    // temporary diagnostic log for multi-device discard sync
    console.log('[DISCARD SYNC][renderDiscardsSet]', {
      incomingIds: tiles.map((t) => t?.tile_id),
      discardSlotOrder: [...this.discardSlotOrder],
      opponentDiscardCount: this.opponentDiscardTiles.length,
      localDiscardCount: this.discardedTileIds.length,
    });
    // NEWCODE
    /* NEWCODE */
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
      this.getLocalExposureStatus(),
      this.isWaitingForCallers,
      /* NEWCODE */
      this.isWaitingOtherHumansPass,
      this.activeExposureBuildTileIds.length
      /* NEWCODE */
    );
  }

  private setCharlestonState(state: any): void {
    const hadPreviousState = Boolean(this.charlestonState);
    const stageChanged = this.charlestonState?.stage !== state?.stage;
    const roundChanged = (this.charlestonState as any)?.round !== state?.round;

    this.charlestonState = state;
    /* NEWCODE */
    this.isWaitingOtherHumansPass = Boolean(state?.is_waiting_other_humans_pass);
    /* NEWCODE */

    /* console.log("[CHARLESTON][setCharlestonState]", {
      stageChanged,
      roundChanged,
      round: state?.round,
      direction: state?.direction,
      passWaitingTileIds: [...this.passWaitingTileIds],
      optimisticPassTileIds: [...this.stateManager.optimisticPassTileIds],
      isPassAnimating: this.isPassAnimating,
      passSubmissionGeneration: this.passSubmissionGeneration,
    }); */

    const isInitialFirstRight =
      state?.stage === GameCharlestoneStageEnum.FIRST &&
      Number(state?.round ?? 0) === 0;

    let didAnimateBotResolve = false;
    if (stageChanged || roundChanged) {
      // mark first pass complete on any real transition OR when loading/reloading past Round 0 (e.g. Across)
      if (hadPreviousState || !isInitialFirstRight) {
        this.hasCompletedFirstCharlestonVisualPass = true;
      }
      this.stagedHumanOpponentSeats.clear();

      // ensure any opponent human who just submitted to resolve the round is staged before animating
      if (hadPreviousState && this.callbacks.isMultiHumanGame?.() && this.passDirection) {
        for (const transfer of this.charlestonTransfersForCurrentDirection()) {
          if (transfer.from === "bottom") continue;
          const alreadyStaged = this.botPassVisualTiles.some((t) => t.from === transfer.from);
          if (!alreadyStaged) {
            this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { }, this.resolveOpponentPassCount(transfer.from));
          }
        }
      }

      // animate deferred local tiles + staged bot/opponent tiles when the round resolves
      const deferredIds = this.callbacks.isMultiHumanGame?.() && this.passWaitingTileIds.length > 0
        ? [...this.passWaitingTileIds]
        : [];
      if (deferredIds.length > 0) {
        this.animatePassWaitingTilesIntoSeatRack(deferredIds, () => {
          this.reconcileRackTiles(false);
        });
      }
      // 1-human pass animation already runs in submitPassWaitingTiles()
      if (this.callbacks.isMultiHumanGame?.() && this.botPassVisualTiles.length > 0) {
        didAnimateBotResolve = true;
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
          /* NEWCODE (2027-01-02): stage bots for the newly started round (currentPassDestination is already synced) */
          this.tryAutoStageBotPassTilesForCurrentDirection();
          /* NEWCODE (2027-01-02) */
        });
      } else {
        this.clearBotPassVisualTiles();
        /* OLDCODE (2027-01-02): duplicate delayedCall(120); L7289 already handles 1-human staging cleanly
        if (hadPreviousState && !this.callbacks.isMultiHumanGame?.()) {
          this.time.delayedCall(120, () => {
            this.tryAutoStageBotPassTilesForCurrentDirection();
          });
        }
        OLDCODE (2027-01-02) */
      }

      this.passSubmissionGeneration += 1;
      this.passWaitingTileIds.length = 0;
      this.selectedIds.clear();

      /* OLDCODE (2027-01-02): wiped passDirection to undefined when charleston:state lacked direction
      this.passDirection = (state?.direction as PassDirection) ?? (undefined as any);
      if (this.passDirection) {
        this.passFlowManager.setPassDirection(this.passDirection);
      }
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02): only update passDirection when provided; keep passFlowManager in sync */
      if (state?.direction) {
        this.passDirection = state.direction as PassDirection;
        this.passFlowManager.setPassDirection(this.passDirection);
      }
      /* NEWCODE (2027-01-02) */
      this.lastSubmittedPassDestination = undefined;
      this.botAutoStagedDestination = undefined;
      /* NEWCODE (2027-01-02): next Charleston round started, allow next-round bot staging */
      this.lastBotStagedRoundKey = undefined;
      this.isPassAwaitingNextRound = false;
      /* NEWCODE (2027-01-02) */

      /* OLDCODE (2027-01-02): reset isBotPassVisualAnimating synchronously even while animateBotPassVisualsForSubmit was running
      this.isBotPassVisualAnimating = false;
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02) */
      if (!didAnimateBotResolve) {
        this.isBotPassVisualAnimating = false;
      }
      /* NEWCODE (2027-01-02) */
      this.isPassAnimating = false;
      this.stateManager.optimisticPassTileIds.length = 0;
      for (const close of this.passCloseButtons.values()) {
        close.disableInteractive();
        close.destroy();
      }
      this.passCloseButtons.clear();

      this.publishTileCloseButtonsOverlay();
      if (deferredIds.length === 0) {
        this.reconcileRackTiles(false);
      }

    } else if (state?.direction && !this.passDirection) {
      this.passDirection = state.direction as PassDirection;
      /* NEWCODE (2027-01-02) */
      this.passFlowManager.setPassDirection(this.passDirection);
      /* NEWCODE (2027-01-02) */
    }

    if (this.tablePhase === GamePhaseEnum.LOBBY) {
      this.tablePhase = GamePhaseEnum.PASSING;
    }


    this.updateInstructionText();
    this.updatePassButtonState();
    this.playCharlestonSoundIfNeeded();

    /* auto-stage bots on Round 1+ transitions (currentPassDestination is already synced) */
    /* OLDCODE (2027-01-02)
    if (!this.callbacks.isMultiHumanGame?.() && (hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02) */
    if ((hadPreviousState || !isInitialFirstRight) && (stageChanged || roundChanged) && !didAnimateBotResolve) {
      /* NEWCODE (2027-01-02) */
      this.time.delayedCall(260, () => {
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
    }
    this.clearStaleBotVisualsForUnsubmittedHumans(state?.submitted_table_seats);

    /* in multi-human games, once at least 1 real human has submitted in this round,
       stage bot seats + any submitted human opponent seats into the waiting area */
    const submittedSeats = Array.isArray(state?.submitted_table_seats)
      ? (state.submitted_table_seats as TableSeat[])
      : [];
    const anyHumanSubmitted = submittedSeats.some((s) => s === "bottom" || !this.callbacks.isBotSeat?.(s));
    if (this.callbacks.isMultiHumanGame?.() && anyHumanSubmitted) {
      /* OLDCODE (2027-01-02)
      this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      OLDCODE (2027-01-02) */
      /* NEWCODE (2027-01-02): wait for any active round-resolve bot flight to finish before staging */
      if (!this.isBotPassVisualAnimating) {
        this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      }
      /* NEWCODE (2027-01-02) */
      this.stageSubmittedHumanOpponentsForCurrentDirection(submittedSeats);
    }

  }

  // removes staged bot visuals for any opponent seat that is now human and has not submitted yet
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

  // resolves passed tile count per seat (backend submitted_table_seat_counts -> Courtesy count -> default 3)
  private resolveOpponentPassCount(seat: TableSeat): number {
    const seatCounts = (this.charlestonState as any)?.submitted_table_seat_counts as Partial<Record<TableSeat, number>> | undefined;
    if (seatCounts && typeof seatCounts[seat] === "number") {
      return Math.max(0, Math.min(3, seatCounts[seat]!));
    }
    const isCourtesy = this.charlestonState?.stage === GameCharlestoneStageEnum.COURTESY;
    if (isCourtesy && typeof this.charlestonState?.count === "number") {
      return Math.max(0, Math.min(3, Number(this.charlestonState.count)));
    }
    return 3;
  }

  // animates any opponent seat (human or newly-disconnected bot) into the waiting area once submitted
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
      this.animateBotTransferToWaitingArea(transfer.from, transfer.to, () => { }, this.resolveOpponentPassCount(transfer.from));
    }
  }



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
      /* NEWCODE (2027-01-02): skip redundant reposition pass when already at target scroll */
      if (Math.abs(this.discardScrollY - maxScroll) <= 0.5) return;
      /* NEWCODE (2027-01-02) */
      this.discardScrollY = maxScroll;
      this.updateDiscardTilePositions();
    }
  }

  /* NEWCODE (2027-01-02): sequence Auto-Pick after any queued or in-flight opponent discard */
  private hasPendingOpponentDiscardVisual(): boolean {
    return (
      this.pendingOpponentDiscardQueue.length > 0 ||
      Boolean(this.opponentDiscardWaitTimer) ||
      this.animatingDiscardTileIds.size > 0
    );
  }

  private handleAutoPickRequested(): void {
    if (this.hasPendingOpponentDiscardVisual()) {
      this.pendingAutoPickAfterDiscard = true;
      return;
    }
    this.pendingAutoPickAfterDiscard = false;
    if (this.gameService.state.auto_pick_enabled() && this.canPickFromWall(true)) {
      this.uiLayoutManager.handleHtmlPrimaryAction();
    }
  }

  private flushPendingAutoPickIfReady(): void {
    /* NEWCODE (2027-01-02): flush queued opponent picks once active discard flight lands */
    if (this.animatingDiscardTileIds.size === 0 && this.pendingOpponentPickQueue.length > 0) {
      const queuedPicks = this.pendingOpponentPickQueue.splice(0);
      for (const pickPayload of queuedPicks) {
        this.processOpponentPick(pickPayload);
      }
    }
    /* NEWCODE (2027-01-02) */
    if (!this.pendingAutoPickAfterDiscard) return;
    if (this.hasPendingOpponentDiscardVisual()) return;
    this.pendingAutoPickAfterDiscard = false;
    if (this.gameService.state.auto_pick_enabled() && this.canPickFromWall(true)) {
      this.uiLayoutManager.handleHtmlPrimaryAction();
    }
  }
  /* NEWCODE (2027-01-02) */


  // NEWCODE
  private updateDiscardTilePositions(): void {
    const grid = this.discardGrid();


    this.opponentDiscardTiles.forEach((image, index) => {
      if (!image.active) return;
      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      /* NEWCODE (2027-01-02): never reposition an in-flight opponent discard tile during scroll */
      if (numericId != null && this.animatingDiscardTileIds.has(numericId)) return;
      /* NEWCODE (2027-01-02) */
      const slotIndex = numericId != null ? this.discardSlotIndex(numericId, index) : index;
      const slot = this.discardSlotFor(slotIndex, grid);
      image.setPosition(slot.x, slot.y);
    });

    // Scroll personal discards
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);

      // Do not interrupt a tile currently flying from the rack to the discard area
      if (this.animatingDiscardTileIds.has(numericId)) return;

      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);
      this.tweens.killTweensOf(runtime.image);
      runtime.image.setPosition(Math.round(slot.x), Math.round(slot.y));
    });

    // NEWCODE
    // Manually toggle visibility for tiles outside the discard area
    const area = this.layout.discardArea;


    for (const image of this.opponentDiscardTiles) {
      if (!image.active) continue;
      const tileTop = image.y - grid.tileHeight / 2;
      const tileBottom = image.y + grid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);
    }

    this.discardedTileIds.forEach((id) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;

      // Keep flying discard tile visible outside the discard area until it lands
      if (this.animatingDiscardTileIds.has(Number(id))) return;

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

    // 1. Remove gaps between tiles so they sit flush edge-to-edge
    const gapX = 0;
    const gapY = 0;



    const isDesktop = !this.layout.metrics.isMobile && !this.layout.metrics.isTablet;


    // On desktop: reduce tile size by 30% from current size (0.81 * 0.70 = 0.567)
    // On tablet and mobile: keep current size (0.81)
    //const scale = isDesktop ? (0.81 * 0.70) : 0.81;
    //const scale = 0.81;
    const scale = isDesktop ? 0.72 : 0.81;

    const tileWidth = Math.round(rackTile.width * scale);
    const tileHeight = Math.round(rackTile.height * scale);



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

  }

  private rackIndexFromDragX(tileId: number, pointerX: number): number {
    const numericId = Number(tileId);
    const currentIndex = this.rackOrder.findIndex((id) => Number(id) === numericId);

    if (currentIndex < 0) {
      return -1;
    }


    const slots = this.layout.bottomTileLayout.slots;
    const tileWidth = this.layout.bottomTileLayout.width;

    if (!slots.length) {
      return currentIndex;
    }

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

  }

  private isInsideRackArea(x: number, y: number): boolean {
    return this.tileInteractionManager.isPointInsideRect(this.layout.bottomRack, x, y);
  }

  /* OLDCODE (2027-01-02)
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
  OLDCODE (2027-01-02) */
  /* NEWCODE (2027-01-02): constant-speed Linear flight for local discards */
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Linear"): void {
    /* NEWCODE (2027-01-02) */
    const flightDuration = duration ?? this.animationDuration;
    // never allow discarding when local hand is dead 
    if (this.tablePhase !== GamePhaseEnum.PLAYING || this.deadSeats.bottom) {
      this.returnTileToSlot(runtime);
      return;
    }
    if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
      this.returnTileToSlot(runtime);
      this.callbacks.onWsBlockedAction?.("discard tile");
      return;
    }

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
    const numTileId = Number(runtime.vm.tile_id ?? (runtime.vm as any).id);
    const originalRackIndex = this.rackOrder.indexOf(numTileId);
    this.pendingLocalDiscard = { tileId: numTileId, originalRackIndex };
    this.animatingDiscardTileIds.add(numTileId);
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


    // Scroll discard grid before computing slot so the tile flies to the exact final Y position
    this.scrollToBottomDiscard(false);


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

    // Keep the flying tile at scene root with high depth so it flies above exposures/UI and is not masked
    if (runtime.image.parentContainer) {
      runtime.image.parentContainer.remove(runtime.image, false);
    }
    runtime.image.setDepth(190).setVisible(true).setAlpha(1);

    this.tweens.killTweensOf(runtime.image);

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
      /* NEWCODE (2027-01-02): flush deferred rack reconciliation after discard lands */
      if (this.pendingReconcileAfterDiscard) {
        this.pendingReconcileAfterDiscard = false;
        this.reconcileRackTiles(false);
      }
      /* NEWCODE (2027-01-02) */
      /* NEWCODE (2027-01-02) */
      this.flushPendingAutoPickIfReady();
      /* NEWCODE (2027-01-02) */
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
        /* NEWCODE (2027-01-02) */
        if (this.pendingReconcileAfterDiscard) {
          this.pendingReconcileAfterDiscard = false;
          this.reconcileRackTiles(false);
        }
        /* NEWCODE (2027-01-02) */
        /* NEWCODE (2027-01-02) */
        this.flushPendingAutoPickIfReady();
        /* NEWCODE (2027-01-02) */
      }
    );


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


    // Clear active hint highlights when user discards a tile
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);

    // Display enlarged visual of local player's discarded tile at center of buttons
    this.updateLatestDiscardVisual(runtime.vm);

    this.callbacks.onLocalPlayerDiscard(numTileId);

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

  // Apply drop-shadow filter only when tile is in the player rack, skipping small mobile tiles
  private applyTileTextureFilter(image: Phaser.GameObjects.Image, isBottomRack: boolean = false): void {
    image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (isBottomRack) {
      // On any mobile device (portrait or landscape) or small tiles (< 50px), skip the drop shadow filter.
      // The offscreen blur shader softens and blurs tile faces on mobile screens.
      const isMobile = this.layout?.metrics?.isMobile;
      const isSmallTile = image.displayWidth > 0 && image.displayWidth < 50;

      if (isMobile || isSmallTile) {
        this.removeTileTextureFilter(image);
        return;
      }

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



      const bounds = this.getRackBounds();
      const halfW = tileWidth / 2;

      const hideBottomRack = this.isBottomWinnerHidden || this.isBottomHandRevealed;
      const isVisible =
        !hideBottomRack &&
        (bounds.width <= 0 || (targetX + halfW >= bounds.x && targetX - halfW <= bounds.x + bounds.width));
      runtime.image.setVisible(isVisible);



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

    // Re-apply highlight color after laying out tiles
    this.updateRackTileHighlights();

  }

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


  // Returns position of bulb icon for the popup box
  public getHintButtonPosition(): { x: number; y: number; width: number; height: number } | null {
    return this.uiLayoutManager?.getHintButtonPosition() ?? null;
  }


  private layoutDiscardTiles(animate: boolean): void {
    const grid = this.discardGrid();

    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;

      const numericId = Number(id);

      if (this.animatingDiscardTileIds.has(numericId)) return;

      const slot = this.discardSlotFor(this.discardSlotIndex(numericId, index), grid);

      if (runtime.image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(runtime.image);
      }

      runtime.image.setDisplaySize(grid.tileWidth, grid.tileHeight);
      // Ensure discarded tiles never retain shadow and can never be dragged
      this.removeTileTextureFilter(runtime.image);
      runtime.image.disableInteractive();
      this.input.setDraggable(runtime.image, false);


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
    this.scrollToBottomDiscard(animate);
    const area = this.layout.discardArea;
    this.discardedTileIds.forEach((id, index) => {
      const runtime = this.tileMap.get(id);
      if (!runtime) return;
      const numericId = Number(id);

      if (this.animatingDiscardTileIds.has(numericId)) return;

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

    const text = this.add.text(0, 0, "A Joker cannot be passed during the Charleston.", {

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
    // Clear active hint highlights when moving a tile to Charleston pass
    this.clearHintHighlights();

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
    this.callbacks.onPassWaitingStateChanged?.({ tileIds: [...this.passWaitingTileIds] });
  }

  private returnPassTileToRack(tileId: number): void {
    // Clear active hint highlights when returning pass tile to rack
    this.clearHintHighlights();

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

  }

  private removeFromPassWaiting(tileId: number, notifyDraftSync: boolean = true): void {
    this.passFlowManager.removePassWaitingTile(tileId);

    const close = this.passCloseButtons.get(tileId);
    close?.destroy();
    this.passCloseButtons.delete(tileId);

    this.publishTileCloseButtonsOverlay();
    if (notifyDraftSync) {
      this.callbacks.onPassWaitingStateChanged?.({ tileIds: [...this.passWaitingTileIds] });
    }
  }

  private syncDraftPassWaitingTiles(tileIds: readonly number[]): void {
    if (!this.layout || this.tileMap.size === 0) return;
    if (this.tablePhase !== GamePhaseEnum.PASSING || this.isPassAnimating || this.isWaitingOtherHumansPass) return;

    const targetIds = (Array.isArray(tileIds) ? tileIds : [])
      .map(Number)
      .filter((id) => Number.isFinite(id))
      .slice(0, 3);

    if (targetIds.join(",") === this.passWaitingTileIds.join(",")) return;

    const targetSet = new Set(targetIds);
    const rackWidth = Math.round(this.layout.bottomTileLayout.width);
    const rackHeight = Math.round(this.layout.bottomTileLayout.height);

    // Return waiting tiles not in targetIds back to rack without re-emitting draft sync
    for (const id of [...this.passWaitingTileIds]) {
      if (targetSet.has(id)) continue;
      this.removeFromPassWaiting(id, false);
      const runtime = this.tileMap.get(id);
      if (!runtime) continue;
      runtime.zone = "rack";
      runtime.selected = false;
      runtime.isDragging = false;
      if (!this.rackOrder.includes(id)) {
        this.rackOrder.push(id);
      }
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
    }

    // Move targetIds currently in rack into the pass waiting area without re-emitting draft sync
    for (const id of targetIds) {
      if (this.passWaitingTileIds.includes(id)) continue;
      const runtime = this.tileMap.get(id);
      if (!runtime || runtime.zone !== "rack") continue;
      const rackIdx = this.rackOrder.indexOf(id);
      if (rackIdx >= 0) {
        this.rackOrder.splice(rackIdx, 1);
      }
      runtime.zone = "pass";
      runtime.selected = false;
      runtime.isDragging = false;
      this.selectedIds.delete(id);
      runtime.image.clearTint();
      runtime.image.setAlpha(1);
      runtime.image.setDepth(90);
      this.passFlowManager.addPassWaitingTile(id);
      this.ensurePassCloseButton(id);
    }

    this.reindexRackRuntimeSlots();
    this.layoutRackTiles(false);
    this.layoutPassWaitingTiles(false);
    this.updatePassButtonState();
    this.publishTileCloseButtonsOverlay();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
  }
  private ensurePassCloseButton(tileId: number): void {
    const existing = this.passCloseButtons.get(tileId);
    if (existing) {
      existing.setVisible(true);
      existing.setAlpha(0.001).disableInteractive().setDepth(150);
      return;
    }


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

    const button = this.add
      .container(0, 0, [circle, label])
      .setDepth(130)
      .setAlpha(0.001)
      .disableInteractive();

    this.passCloseButtons.set(tileId, button);
  }

  private passCloseButtonRadius(): number {
    const size = this.passTileDisplaySize(this.currentPassDestination);
    const minSide = Math.min(size.width, size.height);
    return Phaser.Math.Clamp(
      Math.round(minSide * 0.16),
      8,
      13,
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
    /* NEWCODE (2027-01-01): do not re-layout or re-show pass waiting tiles while pass animation is in flight */
    if (this.isPassAnimating) return;
    /* NEWCODE (2027-01-01) */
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


    const outwardX = corner.x - runtime.image.x;
    const outwardY = corner.y - runtime.image.y;
    const length = Math.max(1, Math.hypot(outwardX, outwardY));

    // Shift close button slightly inward onto the tile image
    const offsetX = -(outwardX / length) * (closeRadius * 0.45);
    const offsetY = -(outwardY / length) * (closeRadius * 0.45);

    close.setPosition(
      Math.round(corner.x + offsetX),
      Math.round(corner.y + offsetY),
    );
    close.setVisible(true);
    close.setAlpha(0.001);
    close.setDepth(150);
    this.resizePassCloseButton(close);
    this.publishTileCloseButtonsOverlay();
  }


  private publishTileCloseButtonsOverlay(): void {
    if (!this.callbacks.onTileCloseButtonsOverlay) return;
    const size = Math.max(20, Math.round(this.passCloseButtonRadius() * 2));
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

    const y = rect.y + rect.height / 2;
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
    return this.passFlowManager.canSubmitPassWaitingTiles();
  }

  private submitPassWaitingTiles(): void {
    if (this.callbacks.isWsConnected && !this.callbacks.isWsConnected()) {
      this.callbacks.onWsBlockedAction?.("pass tiles");
      return;
    }

    if (this.botPassVisualTiles.length === 0) {
      this.isBotPassVisualAnimating = false;
    }
    if (this.isBotPassVisualAnimating) {
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
    }
    if (!this.passFlowManager.beginSubmission()) return;

    this.passSubmissionGeneration += 1;
    const submissionGen = this.passSubmissionGeneration;
    // Clear hint highlights when submitting Charleston pass
    this.clearHintHighlights();
    const ids = [...this.passWaitingTileIds];
    ids.forEach((id) => {
      const runtime = this.tileMap.get(id);
      runtime?.image.disableInteractive();
      const close = this.passCloseButtons.get(id);
      if (close) {
        close.disableInteractive();
        close.destroy();
        this.passCloseButtons.delete(id);
      }

    });


    // hide the html close buttons now, tiles are leaving the pass area
    this.publishTileCloseButtonsOverlay();
    this.passFlowManager.requestSubmissionUiUpdate();
    this.playSfx("pass");
    let passSubmitted = false;

    const submitPassOnce = (): void => {
      if (passSubmitted) return;
      if (submissionGen !== this.passSubmissionGeneration) return;
      passSubmitted = true;
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.botAutoStagedDestination = undefined;
      /* NEWCODE (2027-01-02): lock waiting area until server starts the next Charleston round */
      this.isPassAwaitingNextRound = true;
      /* NEWCODE (2027-01-02) */
      this.applyPassWaitingResult(ids);
      this.hasCompletedFirstCharlestonVisualPass = true;
      /* OLDCODE (2027-01-02): staging on a blind 260ms timer before setCharlestonState() arrives caused bot tiles to flash/reappear in the waiting area
      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
      OLDCODE (2027-01-02) */
    };

    // in multi-human games, keep tiles locked in the waiting area and submit immediately;
    // the transfer animation will run in setCharlestonState() once all humans pass and the round advances.
    if (this.callbacks.isMultiHumanGame?.()) {
      this.lastSubmittedPassDestination = this.currentPassDestination;
      this.updatePassButtonState();

      /* stage bot seats into waiting area immediately when local human is first to pass */
      if (this.botPassVisualTiles.length === 0) {
        this.stageBotPassTilesToWaitingAreaForCurrentDirection();
      }
      this.callbacks.onPassCompleted({ tileIds: ids, direction: this.passDirection });
      return;
    }

    /* OLDCODE (2027-01-02): safetyTimer fired at 700ms on Advanced before 950ms flip+flight finished, and did not wait for bot rack animations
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
    OLDCODE (2027-01-02) */
    /* OLDCODE (2027-01-02)
    const maxPassFlightMs = Math.max(this.animationDuration, 950);
    const safetyTimer = this.time.delayedCall(maxPassFlightMs + 400, () => {
      submitPassOnce();
    });

    let pendingPassAnimations = 2;
    const onOnePassAnimationDone = (): void => {
      if (submissionGen !== this.passSubmissionGeneration) return;
      pendingPassAnimations -= 1;
      if (pendingPassAnimations <= 0) {
        safetyTimer.remove(false);
        submitPassOnce();
      }
    };

    this.animatePassWaitingTilesIntoSeatRack(ids, onOnePassAnimationDone);
    this.animateBotPassVisualsForSubmit(onOnePassAnimationDone);
    OLDCODE (2027-01-02) */
    /* OLDCODE (2027-01-02): else branch did not wait for First Right bots to finish flying to racks
    const safetyTimer = this.time.delayedCall(Math.max(this.animationDuration * 3, 4000), () => {
      submitPassOnce();
    });

    const hasPreStagedBots =
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination;

    if (hasPreStagedBots) {
      let pendingPassAnimations = 2;
      const onOnePassAnimationDone = (): void => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        pendingPassAnimations -= 1;
        if (pendingPassAnimations <= 0) {
          safetyTimer.remove(false);
          submitPassOnce();
        }
      };

      this.animatePassWaitingTilesIntoSeatRack(ids, onOnePassAnimationDone);
      this.animateBotPassVisualsForSubmit(onOnePassAnimationDone);
    } else {
      this.animatePassWaitingTilesIntoSeatRack(ids, () => {
        safetyTimer.remove(false);
        submitPassOnce();
      });

      this.animateBotPassVisualsForSubmit(() => {
        if (submissionGen !== this.passSubmissionGeneration) return;
      });
    }
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): all Charleston rounds wait for both player and bot rack flights before advancing */
    const safetyTimer = this.time.delayedCall(Math.max(this.animationDuration * 3, 4000), () => {
      submitPassOnce();
    });

    let pendingPassAnimations = 2;
    const onOnePassAnimationDone = (): void => {
      if (submissionGen !== this.passSubmissionGeneration) return;
      pendingPassAnimations -= 1;
      if (pendingPassAnimations <= 0) {
        safetyTimer.remove(false);
        submitPassOnce();
      }
    };

    this.animatePassWaitingTilesIntoSeatRack(ids, onOnePassAnimationDone);
    this.animateBotPassVisualsForSubmit(onOnePassAnimationDone);
    /* NEWCODE (2027-01-02) */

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
    const roundKey = `${this.charlestonState?.stage ?? ""}:${(this.charlestonState as any)?.round ?? ""}:${this.passDirection ?? ""}`;
    if (this.tablePhase !== GamePhaseEnum.PASSING) return;
    if (!this.hasCompletedFirstCharlestonVisualPass) return;
    if (this.isPassAnimating) return;
    if (this.isBotPassVisualAnimating) return;
    /* NEWCODE (2027-01-02): never show back-tiles in waiting area after pass completes until next round starts */
    if (this.isPassAwaitingNextRound) return;
    /* NEWCODE (2027-01-02) */
    if (this.currentPassDestination === this.lastSubmittedPassDestination) return;
    /* OLDCODE (2027-01-02): human selecting a tile for the new round should not block bots from staging
    if (this.passWaitingTileIds.length > 0) return;
    OLDCODE (2027-01-02) */

    /* NEWCODE (2027-01-02): prevent duplicate staging within the same Charleston stage/round/direction */
    if (this.lastBotStagedRoundKey === roundKey) return;
    if (
      this.botPassVisualTiles.length > 0 &&
      this.botAutoStagedDestination === this.currentPassDestination
    ) {
      return;
    }
    this.lastBotStagedRoundKey = roundKey;
    /* NEWCODE (2027-01-02) */
    this.stageBotPassTilesToWaitingAreaForCurrentDirection();
  }

  private stageBotPassTilesToWaitingAreaForCurrentDirection(): void {
    // only stage bot seats that aren't already staged; preserve already-staged human tiles
    const transfers = this.charlestonTransfersForCurrentDirection()
      .filter((transfer) =>
        transfer.from !== "bottom" &&
        (this.callbacks.isBotSeat ? this.callbacks.isBotSeat(transfer.from) : true) &&
        !this.botPassVisualTiles.some((t) => t.from === transfer.from),
      );

    if (transfers.length === 0) return;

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
        this.resolveOpponentPassCount(transfer.from),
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

  // Bot stages 3 visual tiles to waiting area; if count is 0, finish immediately
  private animateBotTransferToWaitingArea(
    from: TableSeat,
    to: TableSeat,
    onFinished: () => void,
    tileCount?: number,
  ): void {
    const count = tileCount !== undefined ? Math.max(0, Math.min(3, tileCount)) : 3;
    if (count <= 0) {
      onFinished();
      return;
    }
    /* OLDCODE (2027-01-02)
    const sourceTargets = this.passAreaTargets(from, count);
    OLDCODE (2027-01-02) */
    /* NEWCODE (2027-01-02): bot tiles originate from their own seat rack, then fly into the target pass waiting area */
    const sourceTargets = this.seatRackTargets(from, count);
    /* NEWCODE (2027-01-02) */
    const targetPoints = this.passAreaTargets(to, count);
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
    // Redirect extra staged tiles so bottom rack only receives matching passed tile count
    let bottomTilesToRedirect = 3 - this.passWaitingTileIds.length;
    bottomTilesToRedirect = Math.max(0, Math.min(3, bottomTilesToRedirect));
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
    let commitCompleted = false;

    const completeCommit = (): void => {
      if (commitCompleted) return;
      commitCompleted = true;
      this.clearBotPassVisualTiles();
      this.isBotPassVisualAnimating = false;
      onFinished();
    };

    // Failsafe in case any Phaser tween is interrupted externally
    this.time.delayedCall(1200, () => {
      if (!commitCompleted) {
        completeCommit();
      }
    });

    const finishOneGroup = (): void => {
      groupsFinished += 1;
      if (groupsFinished < byDestination.size) return;
      completeCommit();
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

        /* OLDCODE (2027-01-02)
        if (!target) {
          tile.image.destroy();
          finishOneTile();
          return;
        }
        OLDCODE (2027-01-02) */
        /* NEWCODE (2027-01-02): if target missing or sprite already destroyed, complete immediately so onFinished() always fires */
        if (!target || !tile.image.scene) {
          if (tile.image.scene) tile.image.destroy();
          finishOneTile();
          return;
        }
        /* NEWCODE (2027-01-02) */

        this.tweens.killTweensOf(tile.image);

        /* NEWCODE (2027-01-02): guarantee finishOneTile runs even if a tween is stopped so isBotPassVisualAnimating never locks */
        let tileFinished = false;
        const finishOneTileOnce = (): void => {
          if (tileFinished) return;
          tileFinished = true;
          finishOneTile();
        };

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
          onStop: () => {
            finishOneTileOnce();
          },
          onComplete: () => {
            if (!tile.image.scene) {
              finishOneTileOnce();
              return;
            }
            // Disappear tile with fade & sink animation at the rack
            this.tweens.add({
              targets: tile.image,
              scaleX: 0.42,
              scaleY: 0.42,
              alpha: 0,
              duration: 250,
              ease: "Sine.easeIn",
              onStop: () => {
                finishOneTileOnce();
              },
              onComplete: () => {
                tile.image.destroy();
                finishOneTileOnce();
              },
            });
          },
        });
        /* NEWCODE (2027-01-02) */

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
    this.botPassVisualTiles.length = 0;
    this.isBotPassVisualAnimating = false;
  }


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

      onCloseButtonRemoved: (tileId) => {
        const close = this.passCloseButtons.get(tileId);
        if (close) {
          close.disableInteractive();
          close.destroy();
          this.passCloseButtons.delete(tileId);
        }
        this.publishTileCloseButtonsOverlay();
      },

      onSelectionChanged: () => this.callbacks.onSelectionChanged([]),
      onPassCompleted: (payload) => this.callbacks.onPassCompleted(payload),
      onLayoutRequested: () => this.resize(this.scale.width, this.scale.height),
    });
  }

  private updatePassButtonState(): void {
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
  private setBotLevelAnimationSpeed(botLevel: BotLevelModeEnum): void {
    switch (botLevel) {
      case BotLevelModeEnum.BEGINNER:
        this.animationDuration = 1000;
        break;
      case BotLevelModeEnum.INTERMEDIATE:
        this.animationDuration = 650;
        break;
      case BotLevelModeEnum.ADVANCED:
      default:
        this.animationDuration = 400;
        break;
    }
  }

  private pickAnimationDurationForSeat(seat: TableSeat): number {
    return this.animationDuration;
  }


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
}