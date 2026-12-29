# Phase Play: Prevent Stale `resyncGameStateFromServer()` HTTP Response From Overwriting Live WebSocket State (Before / After Plan)

## 1. Root Cause Analysis

When the client resyncs game state via HTTP (`publicStart`), a slower HTTP response can arrive **after** newer live WebSocket updates and overwrite them:

1. **Reconnect path (`handleWsReconnected`, `state.ts:1973–1980`)**:
   - Calls `await this.joinGameRooms()` before `await this.resyncGameStateFromServer()`.
   - Because `subscribePlay()` and `subscribePersonal()` listeners are already active, live WS updates (bot turns, discards, claims, picks) can arrive while `publicStart()` is still in-flight over HTTP.
2. **Watchdog path (`executeWsAction`, `state.ts:2081–2095`)**:
   - After `7000ms` (`WS_ACTION_TIMEOUT_MS`), the watchdog triggers `void this.resyncGameStateFromServer()` while WS rooms remain active. A delayed WS update arriving mid-HTTP can be rolled back when `publicStart()` resolves.
3. **Unconditional overwrite (`resyncGameStateFromServer`, `state.ts:1940–1971`)**:
   - `resyncGameStateFromServer()` unconditionally calls `setGame()`, `setPlay()`, `setPersonal()`, and `captureDevelopmentPayload()`, even when `_playRevision` or `_personalRevision` already advanced via live WS during the HTTP request—or when the user switched to another game.

---

## 2. File to Modify
- [src/app/module/business/game/state/state.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/state/state.ts)

*(Plan only — no source files modified yet.)*

---

## 3. Cross-Verification Checklist

- **Initial load (`startGame()`, `state.ts:2295–2336`)**: Unaffected — `startGame()` calls `publicStart()` before `afterGameStart()` (`joinGameRooms()`), and keeps its own path untouched.
- **Angular scene resync ([component.ts:1227–1247](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts#L1227-L1247))**: When `is_ws_resyncing` returns to `false`, `resyncSceneFromAuthoritativeState()` reads the current `gameState` signals (`play()`, `personal()`, `all_seat_exposures()`, `play_discards_tiles()`). By skipping stale HTTP writes, Phaser syncs against the newer live WS signals instead of old HTTP data.
- **Partial WS updates (`_playRevision` vs `_personalRevision`)**: Guarding `setPlay` and `setPersonal` independently ensures that if only `subscribePlay` arrived mid-HTTP, missed `personal` state still recovers cleanly from HTTP (and vice versa).
- **Game switch / exit mid-HTTP**: Snapshotting `keyid` and `baselineGameId` before `publicStart()` prevents an old HTTP response from overwriting a newly started game.
- **Debug state & null safety**: `captureDevelopmentPayload()` only runs when `playRevUnchanged` (or `_development()` is empty), and `data.game` / `data.play` are checked before applying.

---

## 4. Before / After Code Change

### `src/app/module/business/game/state/state.ts` — Snapshot Game Identity & Revisions Before `publicStart()`
**Location**: around lines `1940–1971`

#### BEFORE
```ts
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
```

#### AFTER
```ts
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
    /* NEWCODE */
    public async resyncGameStateFromServer(): Promise<boolean> {
        if (this.isResyncingAfterReconnect) return false;
        const keyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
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
                const activeKeyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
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
    /* NEWCODE */
```

---

## 5. Verification Plan (Once Applied)

1. Run TypeScript & Angular compiler checks (`tsc --noEmit`, `ngc -p tsconfig.app.json --noEmit`) and `vitest run src/app/module/business/game/state/ws-action-coordinator.spec.ts`.
2. Manual reconnect & slow-HTTP test: throttle `publicStart` in DevTools Network while WS reconnects during bot turns and confirm newer `subscribePlay` / `subscribePersonal` state is preserved instead of rolling back.
