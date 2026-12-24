# Phase 12 Before/After Plan: Preserve Manual Rack Tile Order Across Discard

## Summary
Fix manual rack tile order being overwritten when a player drags tiles in their rack and then discards a tile.

### Root Cause
In `src/app/module/business/game/phaser/scenes/scene.ts` (`"rack:order"` listener), `isServerReorderSameTileSet` compared `currentAllIds` (the local `this.rackOrder` after optimistic discard already removed the discarded tile) against `incomingAllIds` (the server's post-discard `hand_order`), while `this.lastServerOrder` still held the pre-discard tile list. Because both had the same 13 remaining tile IDs, `isServerReorderSameTileSet` evaluated to `true` and forced `shouldApply = true` even when `this.hasUserManualRackOrder === true`.

### Fix
1. Compare the **previous server** tile set (`this.lastServerOrder`) against `incomingAllIds` instead of `this.rackOrder` (`currentAllIds`) so a discard (`14 → 13` tiles) or pick (`13 → 14` tiles) is never treated as a same-hand server sort.
2. Always keep `this.lastServerOrder = orderStr` updated when `isServerOrderChanged` is `true`, even when `shouldApply` is `false` (manual order preserved).
3. Reset `this.hasUserManualRackOrder = false` when `isExplicitSort || isServerReorderSameTileSet` applies a server sort (including cross-device sort sync).

---

## 1. `src/app/module/business/game/phaser/scenes/scene.ts`

### Before (`L581-L625`)
```ts
    // Apply rack order sent from the server API response
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const isServerOrderChanged = this.lastServerOrder !== orderStr;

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

      if (shouldApply && (isServerOrderChanged || isExplicitSort || isInitial)) {
        this.lastServerOrder = orderStr;
        this.isExplicitSortRequested = false;
        this.hasAppliedInitialRackOrder = true;
        if (isExplicitSort) {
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
      }
    }, this);
```

### After
```ts
    // Apply rack order sent from the server API response
    this.game.events.on("rack:order", (order: number[]) => {
      const orderStr = order.join(',');
      const isInitial = !this.hasAppliedInitialRackOrder;
      const isExplicitSort = this.isExplicitSortRequested;
      const isServerOrderChanged = this.lastServerOrder !== orderStr;

      /* OLDCODE
      // Only apply server order if user has not manually arranged tiles, or if explicit sort was requested, or initial load
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial;
      const currentAllIds = [...this.rackOrder, ...this.passWaitingTileIds].map(Number).sort((a, b) => a - b).join(',');
      const incomingAllIds = order.map(Number).sort((a, b) => a - b).join(',');
      const isServerReorderSameTileSet = isServerOrderChanged && order.length > 0 && currentAllIds === incomingAllIds;
      const shouldApply = !this.hasUserManualRackOrder || isExplicitSort || isInitial || isServerReorderSameTileSet;
      OLDCODE */
      /* NEWCODE: detect server-side sort by comparing previous server order vs incoming server order (never local rackOrder) */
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
      /* NEWCODE */

      if (shouldApply && (isServerOrderChanged || isExplicitSort || isInitial)) {
        this.lastServerOrder = orderStr;
        this.isExplicitSortRequested = false;
        this.hasAppliedInitialRackOrder = true;
        /* OLDCODE
        if (isExplicitSort) {
          this.hasUserManualRackOrder = false;
        }
        OLDCODE */
        // NEWCODE
        if (isExplicitSort || isServerReorderSameTileSet) {
          this.hasUserManualRackOrder = false;
        }
        // NEWCODE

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
      /* NEWCODE: keep lastServerOrder current even when preserving manual rack order */
      } else if (isServerOrderChanged) {
        this.lastServerOrder = orderStr;
      }
      /* NEWCODE */
    }, this);
```

---

## Verification Plan
1. Run `npx tsc -p tsconfig.app.json --noEmit`.
2. Verify manual drag → discard → pick keeps the manual rack order intact until **Sort** is clicked.
3. Verify clicking **Sort** (including on another device for the same user) re-applies the server's sorted `hand_order`.
