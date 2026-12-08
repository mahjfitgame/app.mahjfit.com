# Phase Play: Isolate `order_tiles` From Gameplay `pending_ws_action` & Watchdog (Before / After Plan)

## 1. Root Cause Analysis

In `GameState.executeWsAction()` ([state.ts:2093–2161](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/state/state.ts#L2093-L2161)):

1. Line `2094` checks `if (existingPending && type !== 'order_tiles')` so sorting (`order_tiles`) is not blocked while another action is pending.
2. However, `executeWsAction()` then unconditionally calls `this.clearWsActionWatchdog()` (line `2145`), overwrites `this.pending_ws_action.set(pending)` (line `2146`) with `{ type: 'order_tiles' }`, and restarts the 7000ms timer for `order_tiles`.
3. If the original in-flight gameplay action (`discard`, `charleston`, `pick`, `claim`, `joker_exchange`) fails or times out:
   - `pending_ws_action()` now holds `order_tiles` without the original `tileId` / `tileIds`.
   - Generic server errors attribute the failure to `order_tiles` instead of the gameplay action, skipping rollback in `PhaserComponent`.
4. Conversely, running `order_tiles` alone puts it into `pending_ws_action`, which blocks an immediate `discard` / `pick` right after tapping Sort.

---

## 2. Files to Modify
- [src/app/module/business/game/state/state.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/state/state.ts)
- [src/app/module/business/game/phaser/component.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts)

*(Plan only — no source files modified yet.)*

---

## 3. Cross-Verification Checklist

- **Sorting remains non-blocking**: `order_tiles` still runs its WS connection check and `publishActionOrderTiles()` without waiting on `pending_ws_action`.
- **Discard/Pass rollback & watchdog remain intact**: `pending_ws_action` and `wsActionWatchdogTimer` are never cleared or overwritten by `order_tiles`.
- **Sort failure while gameplay action is pending**: `emitActionFailure()` checks `isSeparateOrderError` so a backend `game.subscribe.action.order.tiles` error triggers `order-tiles:failed` without wiping an active `discard`/`charleston` lock or stealing its `tileId`/`tileIds`.
- **Queued discard during `NEED_EXPOSURE`**: `component.ts` preserves `this.pendingDiscardTileId` if an unrelated `order_tiles` error arrives.
- **Phaser rack sorting vs. optimistic discard/pass**: `scene.ts` (`rack:order`) already filters out `discardedTileIds`, `passWaitingTileIds`, and `optimisticPassTileIds`.

---

## 4. Before / After Code Changes

### File 1: `src/app/module/business/game/state/state.ts`

#### Change 1A — Preserve active gameplay `pending_ws_action` on separate `order_tiles` errors (`emitActionFailure`)
**Location**: around lines `1879–1893`

##### BEFORE
```ts
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        // Do not clear pending_ws_action when rejecting a duplicate click (ws.busy.*)
        if (!options.preservePendingAction) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
```

##### AFTER
```ts
        /* OLDCODE
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const tileId = options.tileId ?? pending?.tileId;
        const tileIds = options.tileIds ?? pending?.tileIds;
        const vote = options.vote ?? pending?.vote;
        const claimAction = options.claimAction ?? pending?.claimAction;

        // Do not clear pending_ws_action when rejecting a duplicate click (ws.busy.*)
        if (!options.preservePendingAction) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
        OLDCODE */
        /* NEWCODE */
        const pending = this.pending_ws_action();
        const actionType = resolveActionTypeFromWsEvent(options.event, options.actionType ?? pending?.type);
        const isSeparateOrderError =
            actionType === 'order_tiles' &&
            Boolean(pending) &&
            pending!.type !== 'order_tiles' &&
            options.isConnectionError !== true;

        const tileId = options.tileId ?? (isSeparateOrderError ? undefined : pending?.tileId);
        const tileIds = options.tileIds ?? (isSeparateOrderError ? undefined : pending?.tileIds);
        const vote = options.vote ?? (isSeparateOrderError ? undefined : pending?.vote);
        const claimAction = options.claimAction ?? (isSeparateOrderError ? undefined : pending?.claimAction);

        // Keep pending_ws_action and its watchdog intact on ws.busy.* or separate order_tiles errors
        if (!options.preservePendingAction && !isSeparateOrderError) {
            this.clearWsActionWatchdog();
            this.pending_ws_action.set(null);
        }
        /* NEWCODE */
```

---

#### Change 1B — Run `order_tiles` outside single-slot `pending_ws_action` (`executeWsAction`)
**Location**: around lines `2093–2119`

##### BEFORE
```ts
        const existingPending = this.pending_ws_action();
        if (existingPending && type !== 'order_tiles') {
            /* OLDCODE
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
            });
            OLDCODE */
            /* NEWCODE */
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                preservePendingAction: true,
            });
            /* NEWCODE */
            return false;
        }
```

##### AFTER
```ts
        /* NEWCODE */
        // Sort does not mutate turn state: run it without replacing pending_ws_action or its watchdog
        if (type === 'order_tiles') {
            try {
                await emitter();
                return true;
            } catch (err: any) {
                const errMsg = err?.message || 'Connection error';
                const isConn = ws.connectionState !== 'connected' || String(errMsg).toLowerCase().includes('not connected');
                this.emitActionFailure({
                    event: 'ws.emit_error.order_tiles',
                    rawMessage: errMsg,
                    actionType: 'order_tiles',
                    isConnectionError: isConn,
                    preservePendingAction: !isConn && this.pending_ws_action() !== null,
                });
                if (isConn) {
                    void this.reconnectWsIfNeeded();
                }
                return false;
            }
        }
        /* NEWCODE */

        const existingPending = this.pending_ws_action();
        /* OLDCODE
        if (existingPending && type !== 'order_tiles') {
        OLDCODE */
        /* NEWCODE */
        if (existingPending) {
        /* NEWCODE */
            this.emitActionFailure({
                event: `ws.busy.${type}`,
                rawMessage: 'Previous move is still syncing. Please try again.',
                actionType: type,
                tileId: meta.tileId,
                tileIds: meta.tileIds,
                vote: meta.vote,
                claimAction: meta.claimAction,
                preservePendingAction: true,
            });
            return false;
        }
```

---

### File 2: `src/app/module/business/game/phaser/component.ts`

#### Change 2 — Do not cancel queued `pendingDiscardTileId` on `order_tiles` failure
**Location**: around lines `1254–1265`

##### BEFORE
```ts
        if (err.isBusy) {
          this.showActionErrorToast(err.message || 'Previous move is still syncing.');
          return;
        }
        /* NEWCODE */
        this.pendingDiscardTileId = null;
```

##### AFTER
```ts
        if (err.isBusy) {
          this.showActionErrorToast(err.message || 'Previous move is still syncing.');
          return;
        }
        if (err.actionType !== 'order_tiles') {
          this.pendingDiscardTileId = null;
        }
        /* NEWCODE */
```

---

## 5. Verification Plan (Once Applied)

1. Run `tsc --noEmit`, `ngc -p tsconfig.app.json --noEmit`, and `vitest run src/app/module/business/game/state/ws-action-coordinator.spec.ts`.
2. Manual scenario tests:
   - Discard a tile (or submit Charleston pass) while throttling WS / blocking server ack → immediately click **Sort** → confirm the original 7000ms watchdog still fires if the discard/pass does not confirm, and rollback triggers properly on error.
   - Click **Sort** and immediately drag a tile to **Discard** → confirm Discard is not blocked by `ws.busy.discard`.
