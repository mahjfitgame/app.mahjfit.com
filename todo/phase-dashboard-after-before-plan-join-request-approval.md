# Join Request & Host Accept/Decline Flow — After / Before Plan

## Goal
Connect the Dashboard **Ask to join** button (`join-dialog`) to the live BFW WebSocket join-request & seat-reservation flow, and show real-time **Accept / Decline** prompts inside the active game for the host/players:
1. **Requester (`dashboard`):**
   - Clicks **Ask to join** → emits `game.subscribe.join` (`ws.gameEngine.publishJoin({ input: { keyid, u_id }, selections })`).
   - Socket.IO automatically routes `game.publish.join.pending` and `game.publish.join.decision` back to the requester's `socket.id` (no `joinSubject` needed).
   - While `pending`, disables **Ask to join** and shows `"Waiting for host approval..."`.
   - On `decision === 'ACCEPT'`, closes the dialog and navigates to `/game/<keyid>`.
   - On `decision === 'DECLINE'` or `publish.error`, shows the message and re-enables/resets the button.
2. **Active Game (`game`):**
   - Listens on `game.publish.join.request` (`WS_GAME_PUBLISH_JOIN_REQUEST`) → adds the request to `pendingJoinRequests`.
   - Listens on `game.publish.join.request.resolved` (`WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED`) → removes the resolved/expired request from `pendingJoinRequests`.
   - Shows a simple floating card at the top of the game screen with **Accept** / **Decline** buttons.
   - Emits `game.subscribe.join.decision` (`WS_GAME_SUBSCRIBE_JOIN_DECISION`) with `GameStateJoinDecisionInputDto` (`{ keyid, game_id, requester_u_id, responder_u_id, decision }`).

## Compatibility & Safety
- All existing `dashboard` listing, `game.publish.start`, `game.publish.end`, `player.join`, `player.disconnect`, and in-game Phaser/Angular gameplay remain untouched.
- Code uses simple signals, clear helper methods, and `OLDCODE` / `NEWCODE` markers.

---

## 1. `src/app/module/business/dashboard/type.ts`

### Before
```ts
export interface BMDashboardGameType {
    id: number,
    keyid?: string,
    botlvl_id: BotLevelModeEnum,
    botlvl_title?: string,
    card: string,
    ago: string,
    // OLDCODE
    // players: { name: string, points?: number }[],
    // NEWCODE
    players: BMDashboardPlayerType[],
    ended?: boolean
}
```

### After
```ts
// NEWCODE
export type BMDashboardJoinStatusType = 'idle' | 'submitting' | 'pending' | 'declined' | 'error';

export interface BMDashboardGameType {
    id: number,
    keyid?: string,
    botlvl_id: BotLevelModeEnum,
    botlvl_title?: string,
    card: string,
    ago: string,
    // OLDCODE
    // players: { name: string, points?: number }[],
    // NEWCODE
    players: BMDashboardPlayerType[],
    ended?: boolean
}
```

---

## 2. `src/app/module/business/dashboard/state.ts`

### 2A. Imports, Signals & Cleanup Fields

#### Before
```ts
import {
    BotLevelModeEnum,
    BotLevelModeEnumAddon,
    GameAllowJoinEnum,
    GameAllowJoinEnumAddon,
    GameEntity,
    GameFindInputDto,
    GameFindOutputDto,
    GameFindOutputRowsDto,
    GameFindOutputSelectionSchema,
    GameRule,
    GameRuleFindInputDto,
    GameRuleFindOutputSelectionSchema,
    GameRuleTypeEnumAddon,
    GameWsToken,
} from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
import { BMDashboardGameType, BMDashboardPlayerType } from "./type";
```
```ts
    private readonly _wsConnected = signal<boolean>(false);
    public readonly wsConnected = this._wsConnected.asReadonly();

    private unsubscribeGameFind: (() => void) | null = null;
    // NEWCODE
    private unsubscribeGameStart: (() => void) | null = null;
    private unsubscribeGameEnd: (() => void) | null = null;
    // NEWCODE
    private unsubscribePlayerJoin: (() => void) | null = null;
    private unsubscribePlayerDisconnect: (() => void) | null = null;
    private unsubscribeWsError: (() => void) | null = null;
```

#### After
```ts
import {
    BotLevelModeEnum,
    BotLevelModeEnumAddon,
    GameAllowJoinEnum,
    GameAllowJoinEnumAddon,
    // NEWCODE
    GameEngineWsToken,
    GameEntity,
    GameFindInputDto,
    GameFindOutputDto,
    GameFindOutputRowsDto,
    GameFindOutputSelectionSchema,
    GameRule,
    GameRuleFindInputDto,
    GameRuleFindOutputSelectionSchema,
    GameRuleTypeEnumAddon,
    GameWsToken,
    // NEWCODE
    WS_GAME_PUBLISH_JOIN_DECISION,
    WS_GAME_PUBLISH_JOIN_PENDING,
} from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
// OLDCODE
// import { BMDashboardGameType, BMDashboardPlayerType } from "./type";
// NEWCODE
import { BMDashboardGameType, BMDashboardJoinStatusType, BMDashboardPlayerType } from "./type";
```
```ts
    private readonly _wsConnected = signal<boolean>(false);
    public readonly wsConnected = this._wsConnected.asReadonly();

    // NEWCODE: join request state for join-dialog
    private readonly _joinStatus = signal<BMDashboardJoinStatusType>('idle');
    public readonly joinStatus = this._joinStatus.asReadonly();

    private readonly _joinMessage = signal<string | null>(null);
    public readonly joinMessage = this._joinMessage.asReadonly();

    private readonly _joinAcceptedKeyid = signal<string | null>(null);
    public readonly joinAcceptedKeyid = this._joinAcceptedKeyid.asReadonly();

    private unsubscribeGameFind: (() => void) | null = null;
    // NEWCODE
    private unsubscribeGameStart: (() => void) | null = null;
    private unsubscribeGameEnd: (() => void) | null = null;
    // NEWCODE
    private unsubscribePlayerJoin: (() => void) | null = null;
    private unsubscribePlayerDisconnect: (() => void) | null = null;
    // NEWCODE
    private unsubscribeJoinPending: (() => void) | null = null;
    private unsubscribeJoinDecision: (() => void) | null = null;
    private unsubscribeWsError: (() => void) | null = null;
```

---

### 2B. Setter Methods

#### Before
```ts
    public setWsConnected(connected: boolean): void {
        this._wsConnected.set(connected);
    }
```

#### After
```ts
    public setWsConnected(connected: boolean): void {
        this._wsConnected.set(connected);
    }

    // NEWCODE
    public resetJoinState(): void {
        this._joinStatus.set('idle');
        this._joinMessage.set(null);
        this._joinAcceptedKeyid.set(null);
    }
```

---

### 2C. WS Listeners & `sendJoinRequest()` in `initGamesWs()` / `cleanupGamesWs()`

#### Before
```ts
            this.api.sdk.graphql.ws.initialize(GameWsToken);
            this.cleanupGamesWs();
```
```ts
            this.unsubscribeWsError = this.api.sdk.graphql.ws.subscribeError({
                response: (err) => {
                    this.log.error('[BMDashboardState] WS error', err);
                },
            });
```
```ts
        if (this.unsubscribePlayerDisconnect) {
            this.unsubscribePlayerDisconnect();
            this.unsubscribePlayerDisconnect = null;
        }
        if (this.unsubscribeWsError) {
```

#### After
```ts
            this.api.sdk.graphql.ws.initialize(GameWsToken);
            // NEWCODE
            this.api.sdk.graphql.ws.initialize(GameEngineWsToken);
            this.cleanupGamesWs();
```
```ts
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
```
```ts
        if (this.unsubscribePlayerDisconnect) {
            this.unsubscribePlayerDisconnect();
            this.unsubscribePlayerDisconnect = null;
        }
        // NEWCODE
        if (this.unsubscribeJoinPending) {
            this.unsubscribeJoinPending();
            this.unsubscribeJoinPending = null;
        }
        if (this.unsubscribeJoinDecision) {
            this.unsubscribeJoinDecision();
            this.unsubscribeJoinDecision = null;
        }
        if (this.unsubscribeWsError) {
```

Add `sendJoinRequest` and event handlers in `state.ts`:
```ts
    // NEWCODE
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

    // NEWCODE
    private handleJoinPendingEvent(payload: unknown): void {
        const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        this._joinStatus.set('pending');
        this._joinMessage.set(typeof data?.['message'] === 'string' ? data['message'] : null);
    }

    // NEWCODE
    private handleJoinDecisionEvent(payload: unknown): void {
        const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
        if (!data) return;

        const decision = String(data['decision'] ?? '').toUpperCase();
        const keyid = typeof data['keyid'] === 'string' ? data['keyid'] : this._selectedGame()?.keyid ?? null;

        if (decision === 'ACCEPT' && keyid) {
            this._joinAcceptedKeyid.set(keyid);
            return;
        }

        this._joinStatus.set('declined');
        this._joinMessage.set(typeof data['message'] === 'string' ? data['message'] : null);
    }
```

---

## 3. `src/app/module/business/dashboard/service.ts`

### Before
```ts
import { MatDialog } from "@angular/material/dialog";
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
import { BMNewGameRoute } from "@module/business/new-game/route";
```
```ts
        effect(() => {
            const gruleId = this.state.selectedGruleId();
            const connected = this.state.wsConnected();
            if (gruleId !== null && connected) {
                untracked(() => void this.state.publishGameFind(gruleId));
            }
        });
```
```ts
    public onGameOpen(game: BMDashboardGameType): void {
        // NEWCODE
        if (game.ended) return;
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
```

### After
```ts
import { Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
```
```ts
import { BMGameInstanceRoute } from "@module/business/game/route";
import { BMNewGameRoute } from "@module/business/new-game/route";
```
Add `public readonly router = inject(Router);` in dependencies, then:
```ts
        effect(() => {
            const gruleId = this.state.selectedGruleId();
            const connected = this.state.wsConnected();
            if (gruleId !== null && connected) {
                untracked(() => void this.state.publishGameFind(gruleId));
            }
        });

        // NEWCODE: navigate to /game/<keyid> when host accepts join request
        effect(() => {
            const acceptedKeyid = this.state.joinAcceptedKeyid();
            if (acceptedKeyid) {
                untracked(() => {
                    this.dialog.closeAll();
                    this.state.resetJoinState();
                    void this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(acceptedKeyid));
                });
            }
        });
```
```ts
    public onGameOpen(game: BMDashboardGameType): void {
        if (game.ended) return;
        // NEWCODE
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
```

---

## 4. `src/app/module/business/dashboard/join-dialog/template.html` & `i18n/en.json`

### Before (`join-dialog/template.html`)
```html
    <button
      mat-flat-button
      color="primary"
      type="button"
      class="tw:w-full tw:h-auto! tw:py-3.5! tw:shadow-lg tw:hover:scale-102 tw:active:scale-98 tw:transition-transform"
      (click)="service.onAskToJoin()"
    >
      <mat-icon class="material-symbols-rounded" aria-hidden="true">front_hand</mat-icon>
      <span class="tw:text-lg tw:font-semibold tw:uppercase">{{ 'BM_DASHBOARD.CTA.ASK_TO_JOIN' | transloco }}</span>
    </button>
```

### After (`join-dialog/template.html`)
```html
    <!-- NEWCODE -->
    @let joinStatus = service.state.joinStatus();
    @let joinMessage = service.state.joinMessage();

    @if (joinStatus === 'pending') {
      <p class="tw:m-0 tw:rounded-xl tw:bg-primary/10 tw:px-3 tw:py-2 tw:text-sm tw:font-medium tw:text-primary" role="status">
        {{ joinMessage || ('BM_DASHBOARD.JOIN.WAITING' | transloco) }}
      </p>
    } @else if (joinStatus === 'declined') {
      <p class="tw:m-0 tw:rounded-xl tw:bg-error/10 tw:px-3 tw:py-2 tw:text-sm tw:font-medium tw:text-error" role="alert">
        {{ joinMessage || ('BM_DASHBOARD.JOIN.DECLINED' | transloco) }}
      </p>
    } @else if (joinStatus === 'error') {
      <p class="tw:m-0 tw:rounded-xl tw:bg-error/10 tw:px-3 tw:py-2 tw:text-sm tw:font-medium tw:text-error" role="alert">
        {{ joinMessage || ('BM_DASHBOARD.JOIN.ERROR' | transloco) }}
      </p>
    }

    <!-- OLDCODE
    <button
      mat-flat-button
      color="primary"
      type="button"
      class="tw:w-full tw:h-auto! tw:py-3.5! tw:shadow-lg tw:hover:scale-102 tw:active:scale-98 tw:transition-transform"
      (click)="service.onAskToJoin()"
    >
      <mat-icon class="material-symbols-rounded" aria-hidden="true">front_hand</mat-icon>
      <span class="tw:text-lg tw:font-semibold tw:uppercase">{{ 'BM_DASHBOARD.CTA.ASK_TO_JOIN' | transloco }}</span>
    </button>
    -->
    <!-- NEWCODE -->
    <button
      mat-flat-button
      color="primary"
      type="button"
      [disabled]="joinStatus === 'submitting' || joinStatus === 'pending' || !!g.ended"
      class="tw:w-full tw:h-auto! tw:py-3.5! tw:shadow-lg tw:hover:scale-102 tw:active:scale-98 tw:transition-transform"
      (click)="service.onAskToJoin()"
    >
      <mat-icon class="material-symbols-rounded" aria-hidden="true">front_hand</mat-icon>
      <span class="tw:text-lg tw:font-semibold tw:uppercase">
        {{
          (joinStatus === 'submitting'
            ? 'BM_DASHBOARD.CTA.SENDING_JOIN'
            : joinStatus === 'pending'
              ? 'BM_DASHBOARD.CTA.WAITING_HOST'
              : 'BM_DASHBOARD.CTA.ASK_TO_JOIN') | transloco
        }}
      </span>
    </button>
```

### After (`dashboard/i18n/en.json` additions)
```json
    "CTA": {
      "START_NEW_GAME": "Start New Game",
      "ASK_TO_JOIN": "Ask to join",
      "SENDING_JOIN": "Sending request...",
      "WAITING_HOST": "Waiting for host...",
      "CLOSE": "Close"
    },
    "JOIN": {
      "WAITING": "Request sent. Waiting for host to accept...",
      "DECLINED": "Your request to join was declined.",
      "ERROR": "Could not send join request. Please try again."
    },
```

---

## 5. `src/app/module/business/game/state/state.ts` (Host Side)

### Before
```ts
        this.subscribePlay();
        this.subscribePersonal();
```

### After
1. Import `GameStateJoinDecisionInputDto`, `WS_GAME_PUBLISH_JOIN_REQUEST`, `WS_GAME_PUBLISH_JOIN_REQUEST_RESOLVED`, `WS_GAME_SUBSCRIBE_JOIN_DECISION` from `@bfw/api-sdk/graphql/endpoints/business`.
2. Add a simple signal & interface:
```ts
// NEWCODE
export interface GamePendingJoinRequest {
    game_id: number;
    keyid: string;
    requester_u_id: number;
    requester_name: string;
}
```
```ts
// NEWCODE
private readonly _pendingJoinRequests = signal<GamePendingJoinRequest[]>([]);
public readonly pendingJoinRequests = this._pendingJoinRequests.asReadonly();
```
3. Subscribe in `initializeState` (and register cleanup via `this.registerAsyncCleanup(...)`):
```ts
// NEWCODE
this.subscribeJoinRequests();
```
```ts
    // NEWCODE
    private subscribeJoinRequests(): void {
        const unsubReq = this.api.sdk.graphql.ws.subscribe(
            WS_GAME_PUBLISH_JOIN_REQUEST,
            (payload: unknown) => {
                const data = ((payload as { data?: Record<string, unknown> })?.data ?? payload) as Record<string, unknown> | null;
                if (!data) return;

                const requesterUId = Number(data['requester_u_id'] ?? data['u_id']);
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

                const requesterUId = Number(data['requester_u_id'] ?? data['u_id']);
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
    public async respondToJoinRequest(requesterUId: number, decision: 'ACCEPT' | 'DECLINE'): Promise<void> {
        const keyid = this.game_keyid();
        const responderUId = this.personal_seat_u_id();
        if (!keyid || !responderUId) return;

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

        // Optimistically remove from local pending list; server will also emit resolved
        this._pendingJoinRequests.update((list) =>
            list.filter((r) => !(r.requester_u_id === requesterUId && r.keyid === keyid)),
        );
    }
```

---

## 6. `src/app/module/business/game/template.html` (Host Accept / Decline Overlay)

### Before
*(No join-request overlay exists in `game/template.html`.)*

### After
Add a simple floating card at the top of `game/template.html` when `service.state.pendingJoinRequests().length > 0`:
```html
<!-- NEWCODE: live join request prompt for host -->
@if (service.state.pendingJoinRequests(); as joinRequests) {
  @if (joinRequests.length > 0) {
    <div class="tw:fixed tw:top-3 tw:left-1/2 tw:-translate-x-1/2 tw:z-50 tw:flex tw:flex-col tw:gap-2 tw:w-full tw:max-w-sm tw:px-3">
      @for (req of joinRequests; track req.requester_u_id) {
        <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:rounded-2xl tw:border tw:border-primary/30 tw:bg-surface tw:px-4 tw:py-3 tw:shadow-xl">
          <div class="tw:min-w-0 tw:flex-1">
            <p class="tw:m-0 tw:text-sm tw:font-semibold tw:text-secondary tw:truncate">{{ req.requester_name }}</p>
            <p class="tw:m-0 tw:text-xs tw:text-on-surface/70">wants to join this game</p>
          </div>
          <div class="tw:flex tw:items-center tw:gap-2 tw:shrink-0">
            <button
              type="button"
              class="tw:rounded-lg tw:border tw:border-error/40 tw:px-3 tw:py-1.5 tw:text-xs tw:font-semibold tw:text-error tw:cursor-pointer"
              (click)="service.state.respondToJoinRequest(req.requester_u_id, 'DECLINE')"
            >
              Decline
            </button>
            <button
              type="button"
              class="tw:rounded-lg tw:bg-primary tw:px-3 tw:py-1.5 tw:text-xs tw:font-semibold tw:text-on-primary tw:cursor-pointer"
              (click)="service.state.respondToJoinRequest(req.requester_u_id, 'ACCEPT')"
            >
              Accept
            </button>
          </div>
        </div>
      }
    </div>
  }
}
```
