# Phase 18 — Suppress Post-Finish / Exit WS Error Toast (`Session expired` / `No game found`)

## Goal
When multiple human players finish a game (`GamePhaseEnum.FINISHED`) and one player exits first, any subsequent player who clicks **Exit / Quit** should return cleanly to the dashboard without triggering an error sound, `resyncSceneFromAuthoritativeState()`, or a `"Session expired"` / `"No game found"` error toast from `ws.subscribeError`.

---

## 1. `src/app/module/business/game/state/state.ts`

### Why
- `publishExitGame()` (`L3040-L3063`) emits `publishActionExitGame(...)` and immediately calls `leaveGameRooms()` while the router navigates away.
- If the game session was already closed on the server by an earlier player's exit, the backend responds with a WS error (`Session expired` / `No game found`) that arrives in `ws.subscribeError` (`L2516-L2525`) and calls `emitActionFailure(...)`.
- Tracking `isExitingGame` lets `ws.subscribeError` ignore expected session-ended / game-not-found errors when the user intentionally initiated exit, while still surfacing unexpected mid-game errors.

### Before (`L78-L82`, `L2479-L2483`, `L2516-L2525`, `L3040-L3063`)
```ts
    private wsErrorSeq = 0;
    private hasJoinedRoomsOnce = false;
    private isResyncingAfterReconnect = false;
    private reconnectAttemptInFlight = false;
```
```ts
    public async afterGameStart(): Promise<void> {
        const ws = this.api.sdk.graphql.ws;

        await this.subscribeErrorCleanup();
        this.cleanupWsStateListener();
```
```ts
        this.unsubscribeError = ws.subscribeError({
            response: (err) => {
                console.warn('[WS Error]', err.event, err.message);
                this.emitActionFailure({
                    event: err.event || '',
                    rawMessage: err.message || 'Bad request',
                    isConnectionError: ws.connectionState !== 'connected',
                });
            }
        });
```
```ts
    public async publishExitGame(): Promise<void> {
        const game_keyid = this.game_keyid();
        if (!game_keyid) {
            this.log.error('GAME_KEYID IS NULL');
            return;
        }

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
```

### After
```ts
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
```
```ts
    public async afterGameStart(): Promise<void> {
        /* NEWCODE */
        this.isExitingGame = false;
        /* NEWCODE */
        const ws = this.api.sdk.graphql.ws;

        await this.subscribeErrorCleanup();
        this.cleanupWsStateListener();
```
```ts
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
```
```ts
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
```

---

## 2. `src/app/module/business/game/phaser/component.ts`

### Why
- In the `play_action_error` `effect()` (`L983-L1101`), if `this.gameState.is_exiting_game()` is `true` (or if `err.message` indicates session expired / no game found after game finish), skip `resyncSceneFromAuthoritativeState()` and error toast so we don't try to resync a game the player just exited.

### Before (`L983-L987` & `L1085-L1097`)
```ts
    effect(() => {
      const err = this.gameState.play_action_error();
      const ready = this.sceneReady();
      if (!this.phaser || !ready || !err) return;
```
```ts
          default: {
            if (err.event === 'game.subscribe.action.charlestone' || err.event === 'game.subscribe.action.pass_round') {
              phaser.events.emit("pass:failed", { tileIds: err.tileIds });
            } else if (this.lastOptimisticDiscardTileId !== null) {
              const failedTileId = this.lastOptimisticDiscardTileId;
              this.lastOptimisticDiscardTileId = null;
              this.knownDiscardTileIds.delete(failedTileId);
              phaser.events.emit("discard:failed", { tileId: failedTileId });
            }
            this.resyncSceneFromAuthoritativeState();
            phaser.events.emit("ui:error-sound");
            this.showActionErrorToast(err.message || 'Action failed. Restoring game state.');
            break;
          }
```

### After
```ts
    effect(() => {
      const err = this.gameState.play_action_error();
      const ready = this.sceneReady();
      /* OLDCODE
      if (!this.phaser || !ready || !err) return;
      OLDCODE */
      /* NEWCODE */
      if (!this.phaser || !ready || !err) return;
      if (this.gameState.is_exiting_game()) {
        queueMicrotask(() => this.gameState.clearActionError());
        return;
      }
      /* NEWCODE */
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. Start a multi-human game, play until `GamePhaseEnum.FINISHED` (Mahjong or Wall Game).
3. Have **Player 1** click **Quit / Exit** and return to the dashboard.
4. Have **Player 2** click **Quit / Exit**:
   - Confirm Player 2 returns cleanly to the dashboard with **no** error toast and **no** error sound.
5. Confirm mid-game action errors (e.g. invalid discard / invalid Mahjong) still show their normal toast and resync as before.
