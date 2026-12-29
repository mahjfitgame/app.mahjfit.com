# Phase 5 Before/After Plan: 5-Minute Inactive/Away Alert & Remove-Player Flow

## Goal
Implement the client-side 5-minute inactive/away player alert, remove-player action, removed-player cleanup/navigation, and `visibilitychange` away/back presence sync matching the `@bfw/api-sdk` WebSocket contract.

---

## 1. `src/app/module/business/game/state/state.ts`

### 1a. Imports (`L4`)

#### Before
```ts
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameSeatTypeEnumAddon, GameService, GameStateGameOutputDto, GameStateJoinDecisionInputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto, UserGamePreferences, UserGamePreferencesEntityGSDto, UserGamePreferencesUpdateInputSetsDto, WorkStatusEnum, WS_GAME_PUBLISH_JOIN_REQUEST, WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED, WS_GAME_SUBSCRIBE_JOIN_DECISION, WS_PUB_GAME_PLAYER_DISCONNECT, WS_PUB_GAME_PLAYER_JOIN } from "@bfw/api-sdk/graphql/endpoints/business";
```

#### After
```ts
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameSeatTypeEnumAddon, GameService, GameStateGameOutputDto, GameStateJoinDecisionInputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePlayerInactiveAlertOutputDto, GameStatePlayerRemovedOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto, UserGamePreferences, UserGamePreferencesEntityGSDto, UserGamePreferencesUpdateInputSetsDto, WorkStatusEnum, WS_GAME_PUBLISH_JOIN_REQUEST, WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED, WS_GAME_SUBSCRIBE_JOIN_DECISION, WS_PUB_GAME_PLAYER_DISCONNECT, WS_PUB_GAME_PLAYER_JOIN } from "@bfw/api-sdk/graphql/endpoints/business";
```

### 1b. Signals (`L533–539`)

#### Before
```ts
    // NEWCODE
    private readonly _pendingJoinRequests = signal<Array<{ game_id: number; keyid: string; requester_u_id: number; requester_name: string }>>([]);
    public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();
```

#### After
```ts
    // NEWCODE
    private readonly _pendingJoinRequests = signal<Array<{ game_id: number; keyid: string; requester_u_id: number; requester_name: string }>>([]);
    public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();

    // NEWCODE: 5-minute inactive player alert & self-removal state
    private readonly _inactivePlayerAlert = signal<GameStatePlayerInactiveAlertOutputDto | null>(null);
    public readonly inactivePlayerAlert = this._inactivePlayerAlert.asReadonly();

    private readonly _removedFromGame = signal<GameStatePlayerRemovedOutputDto | null>(null);
    public readonly removedFromGame = this._removedFromGame.asReadonly();
```

### 1c. Register Subscriptions in `startGame()` (`L1586–1592`)

#### Before
```ts
        // Listen to play and personal state updates from websocket
        this.subscribePlay();
        this.subscribePersonal();
        // NEWCODE
        this.subscribeJoinRequests();
        // NEWCODE
        this.subscribePlayerPresence();
```

#### After
```ts
        // Listen to play and personal state updates from websocket
        this.subscribePlay();
        this.subscribePersonal();
        // NEWCODE
        this.subscribeJoinRequests();
        // NEWCODE
        this.subscribePlayerPresence();
        // NEWCODE
        void this.subscribeInactivityEvents();
```

### 1d. Emit `publishPlayerBack()` on Room Reconnect (`joinGameRooms()`, `L2054–2062`)

#### Before
```ts
    private async joinGameRooms(): Promise<void> {
        const keyid = this.game_keyid();
        if (!keyid) return;
        await this.api.sdk.graphql.ws.gameEngine.joinGroup(keyid);
        const uId = this.personal_seat_u_id();
        if (uId) {
            await this.api.sdk.graphql.ws.gameEngine.joinSubject(`${keyid}-${uId}`);
        }
    }
```

#### After
```ts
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
```

### 1e. Inactivity Subscriptions & Away/Back/Remove Methods (after `subscribePlayerPresence()`, `~L3055`)

#### Before
```ts
    private subscribePlayerPresence(): void {
        ...
    }
```

#### After
```ts
    private subscribePlayerPresence(): void {
        ...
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

        this.registerAsyncCleanup(async () => {
            unsubAlert();
            unsubRemoved();
        }, 'subscribe inactivity listeners');
    }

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
```

---

## 2. `src/app/module/business/game/phaser/component.ts`

Show the confirmation modal (`Wait` / `Remove Player`) when `gameState.inactivePlayerAlert()` emits for another player, and auto-guard against duplicate modals.

### 2a. Field (near `hasShownLocalDeadPopup`)

#### Before
```ts
  private hasShownLocalDeadPopup = false;
```

#### After
```ts
  private hasShownLocalDeadPopup = false;
  // NEWCODE: prevents opening duplicate inactive-player dialogs for the same seat
  private activeInactiveAlertSeatId: number | null = null;
```

### 2b. `effect()` for `inactivePlayerAlert` (after dead-hand `effect()`, `L1407`)

#### Before
```ts
        } else {
          this.hasShownLocalDeadPopup = false;
        }
      }
    });
```

#### After
```ts
        } else {
          this.hasShownLocalDeadPopup = false;
        }
      }
    });

    /* NEWCODE: prompt connected players when another player has been inactive for 5 minutes */
    effect(() => {
      const alert = this.gameState.inactivePlayerAlert();
      const isFinished = this.gameState.play_phase() === GamePhaseEnum.FINISHED;
      if (!alert || isFinished) {
        this.activeInactiveAlertSeatId = null;
        return;
      }
      if (this.activeInactiveAlertSeatId === alert.inactive_seat_id) return;

      this.activeInactiveAlertSeatId = alert.inactive_seat_id;
      const user = alert.inactive_user as { username?: string; fname?: string; lname?: string } | undefined;
      const fullName = `${user?.fname ?? ''} ${user?.lname ?? ''}`.trim();
      const username = user?.username || fullName || `Player ${alert.inactive_u_id}`;

      untracked(() => {
        void this.confirmationDialog
          .confirm(
            {
              titleKey: "Inactive Player",
              messageKey: `${username} has been inactive for 5 minutes. Do you want to remove them from the game?`,
              confirmLabelKey: "Remove Player",
              cancelLabelKey: "Wait",
              danger: true,
            },
            {
              panelClass: ["game-confirm-dialog"],
            },
          )
          .then((confirmed) => {
            this.activeInactiveAlertSeatId = null;
            if (confirmed) {
              void this.gameState.removeInactivePlayer(alert);
            } else {
              this.gameState.clearInactivePlayerAlert();
            }
          });
      });
    });
    /* NEWCODE */
```

---

## 3. `src/app/module/business/game/component.ts`

Handle `game.publish.player.removed` (close all modals, show notice, leave rooms, navigate to dashboard) and manage the `document.visibilitychange` listener (`away` / `back`).

### 3a. Imports & Dependencies (`L1–45`)

#### Before
```ts
import { MatIconModule } from '@angular/material/icon';
```

#### After
```ts
import { MatIconModule } from '@angular/material/icon';
/* NEWCODE */
import { MatDialog } from '@angular/material/dialog';
/* NEWCODE */
```

And inside `BMGameComponent`:

#### Before
```ts
  private readonly notify = inject(NotifyService);
```

#### After
```ts
  private readonly notify = inject(NotifyService);
  /* NEWCODE */
  private readonly dialog = inject(MatDialog);
  private visibilityListenerRegistered = false;
  private readonly onVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      void this.service.state.publishPlayerAway();
    } else {
      void this.service.state.publishPlayerBack();
    }
  };
  /* NEWCODE */
```

### 3b. `constructor()` `removedFromGame` Effect (`L80–85`)

#### Before
```ts
  constructor() {
    effect(() => {
      this.service.state.setUrlGkeyid(this.gkeyid());
    });

  }
```

#### After
```ts
  constructor() {
    effect(() => {
      this.service.state.setUrlGkeyid(this.gkeyid());
    });

    /* NEWCODE: handle removal due to 5 minutes of inactivity */
    effect(() => {
      const removed = this.service.state.removedFromGame();
      if (!removed) return;

      this.cleanupVisibilityListener();
      this.stopLoadingSound();
      this.dialog.closeAll();
      this.notify.warning(
        'You were removed from the game due to 5 minutes of inactivity.',
        'Removed from Game',
      );
      void this.service.state.leaveGameRooms().finally(() => {
        void this.router.navigate(BMDashboardRoute.absolutePathArr());
      });
    });
    /* NEWCODE */
  }
```

### 3c. Register & Clean Up `visibilitychange` Listener (`ngOnInit()`, `quitGame()`, `ngOnDestroy()`)

#### Before (`ngOnInit`, `L122–125`)
```ts
    this.isLoading.set(false);
    this.boardVisible.set(true);
    /* NEWCODE */
  }
```

#### After
```ts
    this.isLoading.set(false);
    this.boardVisible.set(true);
    /* NEWCODE */
    this.registerVisibilityListener();
    /* NEWCODE */
  }
```

#### Before (`quitGame` & `ngOnDestroy`, `L153–163`)
```ts
  async quitGame(): Promise<void> {
    // The Start Game link lives on the home page, so leaving the board returns
    // there and destroys the Phaser game cleanly.
    this.stopLoadingSound();
    await this.service.state.leaveGameRooms();
    await this.router.navigate(BMDashboardRoute.absolutePathArr());
  }

  public ngOnDestroy(): void {
    this.stopLoadingSound();
  }
```

#### After
```ts
  async quitGame(): Promise<void> {
    // The Start Game link lives on the home page, so leaving the board returns
    // there and destroys the Phaser game cleanly.
    /* NEWCODE */
    this.cleanupVisibilityListener();
    /* NEWCODE */
    this.stopLoadingSound();
    await this.service.state.leaveGameRooms();
    await this.router.navigate(BMDashboardRoute.absolutePathArr());
  }

  public ngOnDestroy(): void {
    /* NEWCODE */
    this.cleanupVisibilityListener();
    /* NEWCODE */
    this.stopLoadingSound();
  }

  /* NEWCODE */
  private registerVisibilityListener(): void {
    if (this.visibilityListenerRegistered || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.visibilityListenerRegistered = true;
  }

  private cleanupVisibilityListener(): void {
    if (!this.visibilityListenerRegistered || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.visibilityListenerRegistered = false;
  }
  /* NEWCODE */
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc --noEmit` -> exit code `0`.
2. **Away / Back:** Switch tab (`document.hidden === true`) -> verify `game.subscribe.player.away` is emitted; switch back -> verify `game.subscribe.player.back` is emitted.
3. **5-Minute Inactivity Alert:** Active player receives `game.publish.player.inactive.alert` (inactive player does not) -> clicking **Wait** dismisses modal; clicking **Remove Player** emits `game.subscribe.player.remove` and bot takes over the inactive seat.
4. **Removed Player:** Inactive player receives `game.publish.player.removed` -> open modals close, warning notice displays, game rooms are left, and router navigates to the dashboard.
