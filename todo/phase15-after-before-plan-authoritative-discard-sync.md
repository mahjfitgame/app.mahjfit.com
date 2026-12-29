# Phase 15 Before/After Plan: Authoritative Multi-Device Discard Sync

## Summary
Since `DA.racks[1].hand_order` is populated on live `game.publish.play` WS events, `play_discards_tiles()` provides the exact authoritative discard order on every update. This plan eliminates multi-device and background-tab discard drift while keeping all 1-browser animations intact:

1. **Authoritative `renderDiscardsSet` (`scene.ts`):**
   - Rebuilds `this.discardSlotOrder` strictly from `tiles` (preserving any in-flight `animatingDiscardTileIds` / `pendingLocalDiscard` tile at the end until confirmed, and excluding claimed tiles in exposures).
   - Removes any orphaned discard sprites no longer in `tiles` (except `animatingDiscardTileIds`), creates sprites for any missing tiles, and repositions all discard tiles via `layoutDiscardTiles(false)` so every device always matches server slot `0..N-1`.
2. **FIFO Opponent Discard Queue + Hidden-Tab Bypass (`scene.ts`):**
   - Replaces the single overwritable `this.opponentDiscardWaitTimer?.remove(false)` with a `pendingOpponentDiscardQueue` so fast consecutive bot discards never cancel each other.
   - Processes immediately when `document.hidden` is true so backgrounded tabs never freeze delayed opponent discards on Phaser's paused `requestAnimationFrame` clock.
3. **ID-Based Discard Sync Effect (`component.ts`):**
   - Diffs `discards` by tile ID (`addedTiles` not in `knownDiscardTileIds`) instead of `count - lastDiscardCount` or `discards.slice(0, -1)`.
   - When `addedTiles.length === 1` and `seatPos && seatPos !== "bottom"`, syncs prior discards (`discards.filter(t => t.tile_id !== addedTiles[0].tile_id)`) via `"discards:set"` and animates `addedTiles[0]` via `"opponent:discard"`.
   - Otherwise emits `"discards:set", discards` directly.

---

## 1. `src/app/module/business/game/phaser/scenes/scene.ts`

### A. Queue field (`L205-L208`)
#### Before
```ts
  private opponentJokerPickWaitTimer?: Phaser.Time.TimerEvent;
  private opponentDiscardWaitTimer?: Phaser.Time.TimerEvent;
```
#### After
```ts
  private opponentJokerPickWaitTimer?: Phaser.Time.TimerEvent;
  private opponentDiscardWaitTimer?: Phaser.Time.TimerEvent;
  // NEWCODE: FIFO queue so fast consecutive opponent discards never cancel each other
  private pendingOpponentDiscardQueue: Array<{ seat: TableSeat; tile: GameTileEntityGSDto }> = [];
  // NEWCODE
```

### B. `handleOpponentDiscard` & `resetOpponentJokerExchangeState` (`L6099-L6154`)
#### Before
```ts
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
```
#### After
```ts
  // Delay opponent discard until both pick animation and any active opponent Joker flip complete
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;

    /* OLDCODE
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
    OLDCODE */
    /* NEWCODE: process immediately when tab is hidden; otherwise queue without cancelling prior pending discards */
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
    /* NEWCODE */
  }

  /* NEWCODE */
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
  /* NEWCODE */
```
And in `resetOpponentJokerExchangeState()` (`L6142`), clear `this.pendingOpponentDiscardQueue = [];`.

### C. `renderDiscardsSet` (`L6792-L6824`)
#### Before
```ts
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


      this.applyTileTextureFilter(image);
      image.disableInteractive();
      image.setData("discard-id", discardId);
      this.discardContainer.add(image);
      this.opponentDiscardTiles.push(image);

    }

    this.scrollToBottomDiscard(false);
  }
```
#### After
```ts
  private renderDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    if (!this.layout) return;
    const grid = this.discardGrid();

    /* OLDCODE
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


      this.applyTileTextureFilter(image);
      image.disableInteractive();
      image.setData("discard-id", discardId);
      this.discardContainer.add(image);
      this.opponentDiscardTiles.push(image);

    }

    this.scrollToBottomDiscard(false);
    OLDCODE */
    /* NEWCODE: reconcile discardSlotOrder and sprites strictly against authoritative server order */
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

    // Remove stale local discard sprites no longer in authoritative list (unless animating or in active claim)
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

    // Add any missing discard tiles from authoritative list
    for (const discardId of authoritativeIds) {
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
    /* NEWCODE */
  }
```

---

## 2. `src/app/module/business/game/phaser/component.ts`

### `play_discards_tiles()` effect (`L1051-L1167`)
#### Before
Uses `count < this.lastDiscardCount`, `count - this.lastDiscardCount > 1`, and `discards.slice(0, -1)`.
#### After
Diffs by IDs (`addedTiles` not in `this.knownDiscardTileIds`), refreshes `this.knownDiscardTileIds` to the current `discards` IDs, and:
- On initial load (`this.lastDiscardCount === -1`): emits `"discards:set", discards`.
- When `addedTiles.length === 1` and `seatPos && seatPos !== "bottom"`:
  - Emits `"discards:set"` with `discards.filter(t => Number(t.tile_id) !== Number(addedTiles[0].tile_id))` (syncs all prior discards in exact server order without slicing by position) and `"opponent:discard", { seat: seatPos, tile: addedTiles[0] }`.
- Otherwise (0 added tiles after claim/removal, >1 added tiles, `"bottom"` discard from another device, or unresolved `seatPos`): emits `"discards:set", discards`.

---

## Verification Plan
1. Run `npx tsc -p tsconfig.app.json --noEmit`.
2. Test 2 browsers (`U1` + `J1` same player): play 14+ turns on `J1`, switch to `U1` and play several turns, and verify `J1` displays the exact same discard tiles in the exact same order without reloading.
3. Test 1 browser: verify local drag-to-discard, bot discard animations, and claim removals work identically.
