# Phase 9 Before/After Plan: Multi-Device Same-User Sync

## Goal
Synchronize all gameplay & Charleston actions cleanly when the same user (`u_id`) is connected to the same game on multiple devices/browsers:
1. **Charleston draft selection sync** (`game.subscribe.charleston.selection` / `game.publish.charleston.selection`) + restore `personal.pass.draft_selections[mySeatId]` on reload/late join.
2. **Exit sync** (`game.publish.player.removed` handling `reason: 'USER_EXITED'` as well as `'INACTIVE_TIMEOUT'`).
3. **`SECOND_DECISION` vote sync** across devices via `personal.pass.second_votes[mySeatId]`.
4. **Rack sort sync** (`rack:order`) across devices even if the secondary device had `hasUserManualRackOrder = true`.

---

## 1. `src/app/module/business/game/state/state.ts`

### 1a. Imports (`L4`)

#### Before
```ts
import { ..., GameStatePlayOutputDto, GameStatePlayerInactiveAlertOutputDto, GameStatePlayerRemovedOutputDto, GameStatePublicStartInputDto, ... } from "@bfw/api-sdk/graphql/endpoints/business";
```

#### After
```ts
import { ..., GameStateCharlestonSelectionOutputDto, GameStatePlayOutputDto, GameStatePlayerInactiveAlertOutputDto, GameStatePlayerRemovedOutputDto, GameStatePublicStartInputDto, ... } from "@bfw/api-sdk/graphql/endpoints/business";
```

### 1b. Signals (`~L543`)

#### Before
```ts
    private readonly _removedFromGame = signal<GameStatePlayerRemovedOutputDto | null>(null);
    public readonly removedFromGame = this._removedFromGame.asReadonly();
```

#### After
```ts
    private readonly _removedFromGame = signal<GameStatePlayerRemovedOutputDto | null>(null);
    public readonly removedFromGame = this._removedFromGame.asReadonly();

    /* NEWCODE: multi-device draft Charleston selection synced from other sockets */
    private readonly _remoteDraftCharlestonSelection = signal<{ tileIds: number[]; seq: number } | null>(null);
    public readonly remoteDraftCharlestonSelection = this._remoteDraftCharlestonSelection.asReadonly();
    private draftCharlestonSyncSeq = 0;
    /* NEWCODE */
```

### 1c. `personal_pass_draft_selections` Computed Signal (`~L960`)

#### Before
```ts
    public get_personal_pass_submissions_seat(id: number): number[] | undefined {
        return this.personal_pass_submissions()[id];
    }
```

#### After
```ts
    public get_personal_pass_submissions_seat(id: number): number[] | undefined {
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
```

### 1d. `commonSelectionFields.personal.pass` (`L1710–1715`)

#### Before
```ts
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
```

#### After
```ts
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true,
                    /* NEWCODE */
                    draft_selections: true,
                    /* NEWCODE */
                },
```

### 1e. Subscribe & Publish Charleston Draft Selection (`subscribeInactivityEvents()` / `~L3140`)

Inside `subscribeInactivityEvents()` (or alongside it in `startGame()`):
- Subscribe via `gameEngine.subscribeCharlestonSelection(...)`:
  - Ignore if `data.keyid !== this.game_keyid()`, `data.seat_id !== this.personal_seat_id()`, or `data.u_id !== this.personal_seat_u_id()`.
  - Compare `data.sid` against `const mySocketId = (this.api.sdk.graphql.ws.transport as any)?.client?.socket?.id as string | undefined;`.
  - If `data.sid && mySocketId && data.sid === mySocketId`, ignore.
  - Otherwise set `this._remoteDraftCharlestonSelection.set({ tileIds: (data.tile_ids ?? []).map(Number), seq: ++this.draftCharlestonSyncSeq })`.
- Add `publishCharlestonSelection(tileIds: readonly number[])`:
  - Guard `this.play_phase() === GamePhaseEnum.PASSING`, `keyid`, `gameId`, `seatId`, `uId`, `this.is_ws_connected()`.
  - Call `await this.api.sdk.graphql.ws.gameEngine?.publishCharlestonSelection({ input: { keyid, game_id: gameId, seat_id: seatId, u_id: uId, tile_ids: tileIds.map(Number) } })`.

---

## 2. `src/app/module/business/game/component.ts`

Branch the `removedFromGame()` notification on `removed.reason` (`L115–118`).

### Before
```ts
      this.notify.warning(
        'You were removed from the game due to 2 minutes of inactivity.',
        'Removed from Game',
      );
```

### After
```ts
      /* OLDCODE
      this.notify.warning(
        'You were removed from the game due to 2 minutes of inactivity.',
        'Removed from Game',
      );
      OLDCODE */
      /* NEWCODE */
      if (removed.reason === 'USER_EXITED') {
        this.notify.info('You exited the game on another device.', 'Exited Game');
      } else {
        this.notify.warning(
          'You were removed from the game due to 2 minutes of inactivity.',
          'Removed from Game',
        );
      }
      /* NEWCODE */
```

---

## 3. `src/app/module/business/game/phaser/component.ts`

### 3a. Forward Local Waiting-Area Changes (`L1745–1750`)

#### Before
```ts
          onPassCompleted: async (payload) => {
            await this.gameState.publishCharlestone(payload.tileIds);
          },
```

#### After
```ts
          onPassCompleted: async (payload) => {
            await this.gameState.publishCharlestone(payload.tileIds);
          },
          /* NEWCODE: sync draft Charleston waiting-area selections to other devices of same user */
          onPassWaitingStateChanged: ({ tileIds }) => {
            void this.gameState.publishCharlestonSelection(tileIds);
          },
          /* NEWCODE */
```

### 3b. Restore Drafts on Load & Sync Remote Drafts (`~L1105`, `~L1938`)

- Add an `effect()` watching `this.gameState.remoteDraftCharlestonSelection()` + `this.sceneReady()`:
  - When non-null, emit `this.phaser.events.emit("charleston:sync-draft", draft.tileIds)`.
- On `sceneReady` initial sync (`~L1938`, after `"charleston:state"`):
  - If `this.gameState.play_phase() === GamePhaseEnum.PASSING && !this.gameState.is_waiting_other_humans_pass()`:
    - Read `const draftTiles = this.gameState.personal_pass_draft_selections();`
    - If `draftTiles.length > 0`, emit `this.phaser?.events.emit("charleston:sync-draft", draftTiles);`.

### 3c. `SECOND_DECISION` Multi-Device Vote Lock (`L2488–2493`)

#### Before
```ts
    // Suppress re-triggering while in SECOND_DECISION if already voted
    if (isSecondDecision && this.hasVotedSecondDecision) {
```

#### After
```ts
    /* OLDCODE
    // Suppress re-triggering while in SECOND_DECISION if already voted
    if (isSecondDecision && this.hasVotedSecondDecision) {
    OLDCODE */
    /* NEWCODE: also suppress on second device when server personal.pass.second_votes has our vote */
    const mySeatId = this.gameState.personal_seat_id();
    const hasServerVote = mySeatId != null && this.gameState.personal_pass_second_votes()?.[mySeatId] !== undefined;
    if (isSecondDecision && (this.hasVotedSecondDecision || hasServerVote)) {
    /* NEWCODE */
```

---

## 4. `src/app/module/business/game/phaser/scenes/scene.ts`

### 4a. Emit `onPassWaitingStateChanged` Only on Local User Edits (`L7943`, `L8068`)

- At the end of `moveTileToPassWaiting()` (`~L7943`):
  `this.callbacks.onPassWaitingStateChanged?.({ tileIds: [...this.passWaitingTileIds] });`
- At the end of `removeFromPassWaiting()` (`~L8068`):
  - Add an optional parameter `notifyDraftSync: boolean = true` to `removeFromPassWaiting(tileId: number, notifyDraftSync: boolean = true)` so remote sync can pass `false` without echoing back.
  - When `notifyDraftSync` is `true`, call `this.callbacks.onPassWaitingStateChanged?.({ tileIds: [...this.passWaitingTileIds] });`.

### 4b. Handle `"charleston:sync-draft"` (`syncDraftPassWaitingTiles`)

- Register `this.game.events.on("charleston:sync-draft", this.syncDraftPassWaitingTiles, this)` in `create()` and `off()` in `SHUTDOWN`.
- Implement `private syncDraftPassWaitingTiles(tileIds: readonly number[]): void`:
  - Guard: `if (this.tablePhase !== GamePhaseEnum.PASSING || this.isPassAnimating || this.isWaitingOtherHumansPass) return;`
  - Normalize `targetIds = (Array.isArray(tileIds) ? tileIds : []).map(Number).filter((id) => Number.isFinite(id)).slice(0, 3)`.
  - If `targetIds.join(',') === this.passWaitingTileIds.join(',')`, return early (no-op).
  - Return any `id` in `[...this.passWaitingTileIds]` not in `targetIds` back to `rack` (`runtime.zone = "rack"`, `this.removeFromPassWaiting(id, false)`, append to `this.rackOrder` if missing, restore interactive/draggable/scale/angle).
  - Move any `id` in `targetIds` that is currently in `rack` (`runtime.zone === "rack"`) into `pass` (`runtime.zone = "pass"`, remove from `this.rackOrder`, `this.passFlowManager.addPassWaitingTile(id)`, `this.ensurePassCloseButton(id)`).
  - Call `this.reindexRackRuntimeSlots()`, `this.layoutRackTiles(false)`, `this.layoutPassWaitingTiles(false)`, `this.updatePassButtonState()`, `this.publishTileCloseButtonsOverlay()`, `this.callbacks.onSelectionChanged([...this.selectedIds])`.
  - **Never** call `onPassWaitingStateChanged` inside `syncDraftPassWaitingTiles()`.

### 4c. Sync Server Rack Sort to Secondary Device (`L581–596`)

#### Before
```ts
      // Only apply server order if user has not manually arranged tiles, or if explicit sort was requested, or initial load
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial;
```

#### After
```ts
      /* OLDCODE
      // Only apply server order if user has not manually arranged tiles, or if explicit sort was requested, or initial load
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial;
      OLDCODE */
      /* NEWCODE: also apply server order on another device when server reordered the exact same tile set */
      const currentAllIds = [...this.rackOrder, ...this.passWaitingTileIds].map(Number).sort((a, b) => a - b).join(',');
      const incomingAllIds = order.map(Number).sort((a, b) => a - b).join(',');
      const isServerReorderSameTileSet = isServerOrderChanged && order.length > 0 && currentAllIds === incomingAllIds;
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial || isServerReorderSameTileSet;
      /* NEWCODE */
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc -p tsconfig.app.json --noEmit` -> exit code `0`.
2. **Charleston Draft Sync:** Open same user on Browser A and Browser B -> select/remove tiles on Browser A -> Browser B mirrors the waiting area immediately without echo loops; reload Browser B -> draft tiles restore from `personal.pass.draft_selections`.
3. **SECOND_DECISION Sync:** Vote Yes/No on Browser A -> Browser B hides the vote popup.
4. **Rack Sort Sync:** Sort by Rank/Suit on Browser A -> Browser B updates rack order.
5. **Exit Sync:** Exit game on Browser A -> Browser B receives `USER_EXITED`, shows notice, leaves rooms, and navigates to dashboard.
