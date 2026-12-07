# Client Timing, Animation & State Synchronization Audit Report

**Scope:** Read-only architectural audit of Angular services/components (`GameState`, `PhaserComponent`, `GameComponent`), Phaser 4 scene/timers/tweens (`PhaserScene`), `@bfw/api-sdk` (`BfwApiService`) HTTP/WebSocket interactions, and Capacitor mobile lifecycle handling.

**Baseline & Contracts Verified:**
- **Server-Authoritative State (`INV-001`)**: Backend is authoritative; client sends intents and awaits `subscribePlay` / `subscribePersonal`.
- **Server Timers**: Claim windows enforce `play.claim.deadline_at`; normal connected human turns and Charleston passes have **no** server-side turn timer; disconnected humans auto-turn in `3000ms`; bots use `1000ms` / `bot_profile` delays.
- **Presentation Queue (`INV-007`)**: Within-phase claim/discard/opponent bursts queue sequentially (`deferredClaimVisualUpdates`) with snapshot coalescing and backlog acceleration (`> 2` items); phase transitions and game-end cancel & snap immediately.
- **Mobile Recovery**: Client must explicitly re-join WS rooms and re-fetch GraphQL `publicStart` on resume; `@bfw/api-sdk` does not queue outgoing emits or replay missed state.

---

## Executive Summary

| # | Category | Issue | Severity |
|---|---|---|---|
| 1 | API & Socket Overlap | `resyncGameStateFromServer()` overwrites newer live WebSocket state | **High** |
| 2 | API & Socket Overlap | `order_tiles` overwrites single-slot `pending_ws_action` & cancels active watchdog | **High** |
| 3 | Timer Desync / Capacitor | Missing `appStateChange` / `visibilitychange` / `pageshow` mobile resume recovery | **High** |
| 4 | Input Locking | `isWaitingForPickResponse` & `isPickAnimating` can remain permanently locked | **High** |
| 5 | Animation vs. Socket | `animateOpponentPassToWaitingThenRack` delayed callback lacks generation/phase guard | **High** |
| 6 | Animation vs. Socket | `resetClaimPresentation()` / `FINISHED` phase does not cancel `opponentDiscardWaitTimer` or `claimWindowWaitTimer` | **Medium** |
| 7 | Animation vs. Socket | `PhaserComponent` `NEED_DISCARD` `effect()` calls `publishDiscardTile()` without `untracked()` & can fire stale `pendingDiscardTileId` | **Medium** |
| 8 | Timer Desync | `executeJokerSwap()` 4000ms `fallbackTimer` conflicts with 7000ms `WS_ACTION_TIMEOUT_MS` & isn't cleared on success | **Medium** |
| 9 | Input Locking | `executeJokerSwap()` lacks double-tap / tile-lock guard during pending swap | **Medium** |
| 10 | Input Locking / Timer | `isPendingActionConfirmed()` 0-tile courtesy pass triggers false 7000ms timeout | **Medium** |
| 11 | API & Socket Overlap | `GameState.constructor()` subscribes to WS before `startGame()` `publicStart` resolves | **Medium** |
| 12 | Timer Desync | `isExplicitSortRequested` fixed 5000ms `setTimeout` not cleared on shutdown or early/late WS arrival | **Low** |
| 13 | Timer Desync | Claim window UI does not receive `play.claim.deadline_at` for live countdown rendering | **Low** |

---

## Detailed Findings

### 1. `resyncGameStateFromServer()` Overwrites Newer Live WebSocket State
- **Category:** API & Socket Overlap
- **Severity:** **High** (Wrong/stale game state overwriting live turns)
- **Exact Location:**
  - `src/app/module/business/game/state/state.ts` — `GameState.resyncGameStateFromServer()` (lines 1892–1923), `GameState.handleWsReconnected()` (lines 1925–1932), `GameState.setPlay()` (lines 183–188), `GameState.setPersonal()` (lines 215–232)
- **Trigger Scenario:**
  1. WebSocket reconnects and `handleWsReconnected()` calls `await this.joinGameRooms()` (line 1927) **before** `await this.resyncGameStateFromServer()` (line 1928).
  2. `resyncGameStateFromServer()` sends the GraphQL HTTP `publicStart` request (line 1900).
  3. While `publicStart` is in-flight over HTTP, a newer `subscribePlay` or `subscribePersonal` WebSocket push arrives (e.g., a bot discard or claim resolution) and updates `_play` / `_personal`.
  4. The older HTTP `publicStart` response resolves and unconditionally calls `this.setGame(...)`, `this.setPlay(...)`, and `this.setPersonal(...)` (lines 1906–1910), rolling the client back to stale state.
  5. The same race occurs when the 7000ms WS watchdog (`state.ts:2019-2033`) triggers `resyncGameStateFromServer()` while a delayed WS push arrives.
- **Recommended Fix Strategy:**
  - Snapshot `this._playRevision()` and `this._personalRevision()` (plus `game_id()`) before `await this.api.sdk.graphql.gameEngine.publicStart(...)`.
  - After `publicStart` resolves, only apply `setPlay` / `setPersonal` if the corresponding revision did not advance while the HTTP call was in-flight (or, ideally, have the backend include a monotonic server sequence number on `play` and `personal` so `setPlay`/`setPersonal` reject older payloads).

---

### 2. `order_tiles` Overwrites Single-Slot `pending_ws_action` and Cancels Active Watchdog
- **Category:** API & Socket Overlap / Input Locking
- **Severity:** **High** (Breaks error attribution, watchdog timeout, and optimistic rollback)
- **Exact Location:**
  - `src/app/module/business/game/state/state.ts` — `GameState.executeWsAction()` (lines 1979–2033)
- **Trigger Scenario:**
  1. Player discards a tile (`publishDiscardTile`) or submits a Charleston pass (`publishCharlestone`). `pending_ws_action` is set with the discard/pass metadata, and `wsActionWatchdogTimer` starts for 7000ms.
  2. Before the server confirms the discard/pass, the player taps **Sort (Rank/Suit)** (`publishOderPersonalRackTiles`), which calls `executeWsAction('order_tiles', ...)`.
  3. Line 1980 checks `if (existingPending && type !== 'order_tiles')` — because `type === 'order_tiles'`, it bypasses the busy guard, calls `this.clearWsActionWatchdog()` (line 2017), and overwrites `this.pending_ws_action.set(pending)` (line 2018) with the `order_tiles` action.
  4. If the original `discard` or `charleston` action fails or times out, `emitActionFailure()` reads `this.pending_ws_action()` and attributes the error to `order_tiles` instead of `discard`/`charleston`, skipping tile rollback in `PhaserComponent`.
- **Recommended Fix Strategy:**
  - Track `order_tiles` separately from gameplay-mutating `pending_ws_action` (or queue/defer `order_tiles` until `pending_ws_action()` is `null`, or maintain a `Map<number, PendingWsAction>` of in-flight actions with independent watchdogs).

---

### 3. Missing Capacitor App Lifecycle (`appStateChange` / `visibilitychange`) Recovery
- **Category:** Timer Desynchronization & Mobile Lifecycle
- **Severity:** **High** (Soft-lock / stale board / frozen tweens on mobile resume)
- **Exact Location:**
  - Workspace-wide (`src/app/`): No `@capacitor/app` `appStateChange`, `document.visibilitychange`, or `window.pageshow` listeners exist in `GameState`, `GameComponent`, or `PhaserComponent`.
  - `src/app/module/business/game/state/state.ts` — `GameState.afterGameStart()` (lines 2069–2091) only listens to `ws.onStateChange`.
- **Trigger Scenario:**
  1. On iOS/Android (Capacitor), the player backgrounds the app mid-game (e.g., during a `CLAIM` window, bot turn, or active Phaser tween).
  2. iOS/Android suspends the WebView; Phaser's `requestAnimationFrame` tweens and `this.time.delayedCall` pause mid-frame.
  3. Server-side timers (`claim.deadline_at`, `scheduleTurnAuto` 3000ms disconnected auto-turn, or bot turns) continue advancing the game on the backend.
  4. Player returns to the app. If the OS froze the WebView briefly without dropping the TCP socket immediately, `ws.connectionState` may still read `'connected'`, so `ws.onStateChange` does not trigger `handleWsReconnected()`. The player sees a stale board and paused tweens until a ping timeout occurs (or indefinitely if the socket stayed half-open).
- **Recommended Fix Strategy:**
  - Register a Capacitor `App.addListener('appStateChange', ({ isActive }) => ...)` (and `visibilitychange` / `pageshow` fallback for web/PWA) in `GameState` / `PhaserComponent`.
  - On resume (`isActive === true`):
    1. Immediately kill active Phaser tweens, clear `deferredClaimVisualUpdates`, and reset animation flags.
    2. Check WS health; reconnect and re-join rooms if needed, and unconditionally invoke `resyncGameStateFromServer()` (with the revision guard from Issue #1) followed by `resyncSceneFromAuthoritativeState()`.

---

### 4. `isWaitingForPickResponse` & `isPickAnimating` Can Remain Permanently Locked
- **Category:** Input Locking / Double Triggers
- **Severity:** **High** (Soft-lock preventing wall picks for the rest of the game)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `handlePrimaryAction()` (lines 1367, 1393–1396), `reconcileRackTiles()` (lines 3123–3168), `setRack()` (lines 2440–2463)
- **Trigger Scenario:**
  1. Player taps the wall/Pick button; `handlePrimaryAction()` sets `this.isPickAnimating = true` and `this.isWaitingForPickResponse = true` (lines 1393–1394).
  2. On `reconcileRackTiles()`, `isWaitingForPickResponse` is only cleared if `this.pendingLocalPickRuntime` is truthy (`if (this.pendingLocalPickRuntime) { this.isWaitingForPickResponse = false; }` at lines 3165–3167), and `isPickAnimating` is only cleared inside the `pendingLocalPickRuntime` tween/safetyTimer block in `setRack()` (lines 2440–2463).
  3. If a `rack:set` / `resyncSceneFromAuthoritativeState()` update arrives where the picked tile was already present in `tileMap` (or if `rack:set` runs without creating a new `pendingLocalPickRuntime`), neither `isWaitingForPickResponse` nor `isPickAnimating` is reset.
  4. Subsequent taps on Pick hit `if (this.isPickAnimating) return;` (line 1367), permanently locking the player out of picking.
- **Recommended Fix Strategy:**
  - Always clear `isWaitingForPickResponse = false` and `isPickAnimating = false` in `resyncSceneFromAuthoritativeState()` / `setTablePhase()` / `reconcileRackTiles()` when `pendingLocalPickRuntime` is not set, and add a bounded safety timeout on `isWaitingForPickResponse` aligned with `WS_ACTION_TIMEOUT_MS`.

---

### 5. `animateOpponentPassToWaitingThenRack` Delayed Callback Lacks Generation/Phase Guard
- **Category:** Animation vs. Socket Race Conditions
- **Severity:** **High** (Visual glitch / stale bot pass tiles committed after phase or round change)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `submitPassWaitingTiles()` (lines 14308–14378), `animateOpponentPassToWaitingThenRack()` (lines 14458–14492), `setCharlestonState()` (lines 12047–12067), `setTablePhase()` (lines 1565–1572)
- **Trigger Scenario:**
  1. Player submits Charleston pass; `submitPassWaitingTiles()` increments `passSubmissionGeneration` and starts `animateOpponentPassToWaitingThenRack()`.
  2. Inside `animateOpponentPassToWaitingThenRack()`, `finishOneTransfer()` schedules `this.time.delayedCall(this.botPassWaitingPauseMs, ...)` (line 14477).
  3. Before `botPassWaitingPauseMs` elapses, the server emits a `PASSING` round transition (`setCharlestonState`) or ends Charleston (`setTablePhase(PLAYING)`), which clears `botPassVisualTiles` and sets `isBotPassVisualAnimating = false`.
  4. Unlike `finishWhenBothAnimationsComplete` (line 14349), the `delayedCall` inside `animateOpponentPassToWaitingThenRack` does **not** check `submissionGen !== this.passSubmissionGeneration` or `this.tablePhase === GamePhaseEnum.PASSING`. When it fires, it invokes `commitBotPassVisualTilesToRacks()` on stale state.
- **Recommended Fix Strategy:**
  - Capture `passSubmissionGeneration` in `animateOpponentPassToWaitingThenRack()` (and store the `delayedCall` handle so `clearBotPassVisualTiles()` / `setTablePhase()` / `setCharlestonState()` can cancel it via `.remove(false)`).

---

### 6. `resetClaimPresentation()` / `FINISHED` Phase Does Not Cancel `opponentDiscardWaitTimer` or `claimWindowWaitTimer`
- **Category:** Animation vs. Socket Race Conditions
- **Severity:** **Medium** (Stale discard animation or claim window appearing after game end)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `showClaimWindow()` (lines 5832–5851), `handleOpponentDiscard()` (lines 10584–10601), `resetClaimPresentation()` (lines 10480–10504), `showMahjongWinCelebration()` (lines 9263–9269)
- **Trigger Scenario:**
  1. An opponent discards while `isOpponentJokerExchangeBusy()` is true or within `pickDuration` of an opponent pick; `handleOpponentDiscard()` schedules `this.opponentDiscardWaitTimer = this.time.delayedCall(...)` (lines 10586, 10597). Similarly, `showClaimWindow()` may schedule `this.claimWindowWaitTimer` (lines 5834, 5846).
  2. Before that timer fires, another player declares Mahjong (`FINISHED` phase), and `showMahjongWinCelebration()` calls `resetClaimPresentation()`.
  3. `resetClaimPresentation()` cancels `claimPresentationTimer`, `queueStepTimer`, and `callPresentationTimer`, but does **not** cancel `opponentDiscardWaitTimer` or `claimWindowWaitTimer`.
  4. When `opponentDiscardWaitTimer` fires after `FINISHED`, it calls `handleOpponentDiscard()` / `processOpponentDiscard()` on a finished table.
- **Recommended Fix Strategy:**
  - Cancel `this.opponentDiscardWaitTimer?.remove(false)` and `this.claimWindowWaitTimer?.remove(false)` inside `resetClaimPresentation()`, `setTablePhase(FINISHED)`, and `SHUTDOWN`.

---

### 7. `PhaserComponent` `NEED_DISCARD` `effect()` Missing `untracked()` & Stale `pendingDiscardTileId` Risk
- **Category:** Animation vs. Socket Race Conditions / API & Socket Overlap
- **Severity:** **Medium** (Unintended effect re-runs; potential auto-discard of wrong tile)
- **Exact Location:**
  - `src/app/module/business/game/phaser/component.ts` — `effect()` at lines 1601–1628, `onLocalPlayerDiscard` at lines 2425–2434
- **Trigger Scenario:**
  1. Player calls a tile (`NEED_EXPOSURE`) and drags a tile to discard before the exposure creation completes; `onLocalPlayerDiscard` sets `this.pendingDiscardTileId = tileId` (line 2430).
  2. When `turnStage` becomes `NEED_DISCARD`, the `effect()` at line 1601 calls `this.gameState.publishDiscardTile(tileIdToDiscard)` (line 1617) **without `untracked(...)`**. Because `executeWsAction()` synchronously reads `ws_connection_state`, `pending_ws_action`, `personal_seat_rack_first_hand`, `_playRevision`, and `_personalRevision` before its first `await`, this `effect()` subscribes to all of those signals and re-emits `"table:turn_stage"` on every state update.
  3. Additionally, if the player reverses their call (`onLocalPlayerReverseCall`) or the turn ends without entering `NEED_DISCARD` (e.g., dead hand or game end), `pendingDiscardTileId` is not cleared unless an error occurs (`play_action_error` at line 1252), risking an automatic discard of that stale tile on the player's next `NEED_DISCARD` turn.
- **Recommended Fix Strategy:**
  - Wrap `this.gameState.publishDiscardTile(...)` and Phaser event emissions inside `untracked(() => { ... })`.
  - Clear `this.pendingDiscardTileId = null` whenever `turnStage` leaves `NEED_EXPOSURE` without transitioning to `NEED_DISCARD` (or when `active_table_position` / `play_phase` changes).

---

### 8. `executeJokerSwap()` 4000ms `fallbackTimer` Conflicts with 7000ms `WS_ACTION_TIMEOUT_MS`
- **Category:** Timer Desynchronization
- **Severity:** **Medium** (Premature tile return / desynced state on slow networks)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `executeJokerSwap()` (lines 9002–9020)
  - `src/app/module/business/game/state/state.ts` — `WS_ACTION_TIMEOUT_MS = 7000` (line 101)
- **Trigger Scenario:**
  1. Player swaps a tile for a Joker; `executeJokerSwap()` starts a local `setTimeout(..., 4000)` (`fallbackTimer` at line 9002) while `GameState.executeWsAction()` starts a 7000ms watchdog (`state.ts:2019`).
  2. `fallbackTimer` is **only** cleared inside `catch (err)` (line 9016), never when the server confirms via `joker:exchange`.
  3. If network latency is between 4000ms and 7000ms, `fallbackTimer` fires at 4000ms, clears `pendingLocalJokerSwap`, and returns the tile to the rack while `GameState` is still waiting for the server response (which may succeed at 4500ms).
- **Recommended Fix Strategy:**
  - Remove the redundant 4000ms `setTimeout` in `PhaserScene` and rely on `GameState`'s 7000ms `WS_ACTION_TIMEOUT_MS` + `joker-exchange:failed` event (which already calls `handleJokerExchangeFailed` and `resyncSceneFromAuthoritativeState`), or store and clear `fallbackTimer` on `joker:exchange` / `joker-exchange:failed` / `SHUTDOWN`.

---

### 9. `executeJokerSwap()` Lacks Double-Tap / Replacement Tile Lock
- **Category:** Input Locking / Double Triggers
- **Severity:** **Medium** (Duplicate WS emissions and conflicting rollback)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `executeJokerSwap()` (lines 8975–9021), `handleJokerSwapDrop()` (lines 9023–9040)
- **Trigger Scenario:**
  1. Player drags/drops a replacement tile onto an exposed Joker; `executeJokerSwap()` sets `this.pendingLocalJokerSwap` but does **not** check `if (this.pendingLocalJokerSwap) return;` and does **not** disable interactivity on `replacement.image`.
  2. Rapidly tapping/dropping the same tile onto another Joker (or discarding it) before server confirmation sends a second `executeWsAction`, which fails with `ws.busy` and triggers `play_action_error` -> `joker-exchange:failed` -> `resyncSceneFromAuthoritativeState()`, disrupting the first valid swap.
- **Recommended Fix Strategy:**
  - Guard `if (this.pendingLocalJokerSwap) return;` at the top of `executeJokerSwap()` and disable interactivity on `replacement.image` until `joker:exchange` or `joker-exchange:failed` resolves.

---

### 10. `isPendingActionConfirmed()` 0-Tile Courtesy Pass Watchdog False Timeout
- **Category:** Input Locking / Timer Desynchronization
- **Severity:** **Medium** (Spurious error toast and unnecessary `publicStart` resync)
- **Exact Location:**
  - `src/app/module/business/game/state/ws-action-coordinator.ts` — `isPendingActionConfirmed()` (`case "charleston"`, lines 217–242)
- **Trigger Scenario:**
  1. In Courtesy Pass (or optional pass), the local player submits **0 tiles** (`tileIds = []`).
  2. Server accepts the 0-tile submission and records `passSubmissions[mySeatId] = []`, waiting for another human player in multiplayer before advancing `passRound` / `phase`.
  3. `isPendingActionConfirmed()` checks `Array.isArray(sub) ? sub.length > 0 : Boolean(sub)` (line 228) -> `false`, and `pending.tileIds.length > 0` (line 234) -> `false`.
  4. After 7000ms, `wsActionWatchdogTimer` fires `ws.timeout.charleston` ("Server did not respond in time") and triggers `resyncGameStateFromServer()`, even though the 0-tile pass succeeded.
- **Recommended Fix Strategy:**
  - In `case "charleston"`, when `pending.tileIds?.length === 0`, treat `Array.isArray(sub)` (presence of the key for `mySeatId` in `passSubmissions`) as confirmation.

---

### 11. `GameState.constructor()` Registers WS Listeners Before `startGame()` `publicStart` Resolves
- **Category:** API & Socket Overlap
- **Severity:** **Medium** (Initial hydration race if socket is already connected)
- **Exact Location:**
  - `src/app/module/business/game/state/state.ts` — `constructor()` (lines 1495–1496), `startGame()` (lines 2233–2274)
- **Trigger Scenario:**
  1. `GameState.constructor()` calls `this.subscribePlay()` and `this.subscribePersonal()` immediately.
  2. If the Socket.IO connection is already open when `startGame()` calls `await this.api.sdk.graphql.gameEngine.publicStart(...)` (line 2253), a WS broadcast arriving during the `publicStart` HTTP round-trip updates `_play`/`_personal`, and `startGame()` then overwrites it when `publicStart` resolves (lines 2260–2269).
- **Recommended Fix Strategy:**
  - Subscribe to WS rooms/streams only after `publicStart` hydrates initial state, or apply the same revision/sequence guard recommended in Issue #1.

---

### 12. `isExplicitSortRequested` Fixed 5000ms `setTimeout` Not Cleared on Shutdown
- **Category:** Timer Desynchronization
- **Severity:** **Low** (Minor sort-order annoyance on >5s latency or leaked timer on destroy)
- **Exact Location:**
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `onSortRequested` (lines 430–443)
- **Trigger Scenario:**
  1. Player clicks Sort; `isExplicitSortRequested = true` is set with `setTimeout(() => { this.isExplicitSortRequested = false; }, 5000)` (line 436).
  2. If the `order_tiles` WS response takes > 5s, the flag resets before `rack:order` arrives; if the scene shuts down within 5s, the raw `setTimeout` still fires against the destroyed scene instance.
- **Recommended Fix Strategy:**
  - Use a tracked `this.time.delayedCall` (cleaned up on `SHUTDOWN` and reset when `rack:order` or `order-tiles:failed` arrives) instead of an untracked `setTimeout`.

---

### 13. Claim Window UI Does Not Receive `play.claim.deadline_at`
- **Category:** Timer Desynchronization
- **Severity:** **Low** (UX clarity; player cannot see remaining claim time before server auto-passes)
- **Exact Location:**
  - `src/app/module/business/game/phaser/component.ts` — claim window `effect()` (lines 1671–1686)
  - `src/app/module/business/game/phaser/scenes/scene.ts` — `showClaimWindow()` (lines 5829–5857)
- **Trigger Scenario:**
  1. Server opens a `CLAIM` window with `play.claim.deadline_at` (which may be tuned to 3s–10s).
  2. `PhaserComponent` emits `"ui:show-claim-window"` with `{ tile: claimTile }` only, omitting `deadline_at`, so the player has no visual countdown before the server auto-resolves the claim.
- **Recommended Fix Strategy:**
  - Pass `deadlineAt: claimObj.deadline_at` in `"ui:show-claim-window"` and render remaining time dynamically as `Math.max(0, deadlineAt - Date.now())` (without client-side auto-submit).
