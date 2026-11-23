# Before/After Plan: Bot Joker Exchange Testing & Discard Delay

## 1. Problem Statement & Root Cause

### Root Cause Analysis

1. **Backend Single-Tick Execution**:
   - For a human player, exchanging a Joker and discarding a tile are two separate actions separated by seconds.
   - For a bot, the backend (`service.ts`) executes `applyBotJokerExchanges` and immediately (in 0ms) executes `applyDiscardAction`, transitioning directly to `turn_stage: CLAIM`.
   - The WebSocket sends a single payload containing both `play.joker_exchanges` and `play.discards`.

2. **Frontend Discard Does Not Wait for Joker Swap Animation**:
   - In `scene.ts`, `handleOpponentDiscard()` only checks `timeSincePick < pickDuration`.
   - It has no check for `lastJokerExchangeTime`.
   - As a result, the bot's discard animation starts at the exact same millisecond as the Joker swap animation, playing discard audio and launching the tile discard flight over the exchange flight.

3. **Fallback Position Missing for Bottom Exposure**:
   - In `scene.ts` -> `handleJokerExchange()`, if a bot swaps a Joker from the human player's rack exposure (`to_seat === "bottom"`), and the sprite is not found by ID, `oldJokerPos` defaults to the center of the table rather than the bottom exposure rectangle.

4. **Testing Difficulty**:
   - In casual games, bots rarely hold the exact matching natural tile while an opponent has an exposed Joker.
   - There is no console helper to trigger and verify the bot exchange animation on demand.

---

## 2. Answers to Backend Bot Questions

### Question 1
> **Does your animation listener trigger on any update where `play.joker_exchanges` contains a new `seq`, or does it only listen when `turn_stage === NEED_DISCARD`?**

**Answer**:
It triggers on **ANY update** where `play.joker_exchanges` contains a new `seq` (`seq > this.lastSeenJokerSeq`). It does **not** check or require `turn_stage === NEED_DISCARD`. It triggers in both `NEED_DISCARD` and `CLAIM` stages.

### Question 2
> **Does the bot discard action wait until the joker swap animation completes, or does the discard animation cancel the flip animation?**

**Answer**:
**Currently, it does NOT wait.**
`handleOpponentDiscard()` only checks the pick duration timer. Because the backend emits the Joker swap and the bot discard in the same tick, both animations fire at the same time. The discard animation and claim UI immediately overlap the in-flight Joker exchange.

---

## 3. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change A: Add `lastJokerExchangeTime` property
Track the timestamp of when a Joker exchange started so the discard handler can wait for it.

**BEFORE:**
```typescript
  private lastOpponentPickTime: number = 0;
```

**AFTER:**
```typescript
  /* OLDCODE
  private lastOpponentPickTime: number = 0;
  OLDCODE */
  /* NEWCODE */
  private lastOpponentPickTime: number = 0;
  private lastJokerExchangeTime: number = 0;
  /* NEWCODE */
```

---

#### Change B: Delay Opponent Discard until Joker Exchange Completes
Ensure `handleOpponentDiscard` waits if a Joker exchange is currently animating (minimum 450ms).

**BEFORE:**
```typescript
  // Delay opponent discard until the pick animation completely finishes
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  // Delay opponent discard until the pick animation completely finishes
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Delay opponent discard until pick animation AND any in-flight joker exchange completely finish
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const timeSinceJoker = Date.now() - this.lastJokerExchangeTime;
    const pickDuration = this.animationDuration;
    const jokerDuration = 450;

    const remainingPickTime = Math.max(0, pickDuration - timeSincePick);
    const remainingJokerTime = Math.max(0, jokerDuration - timeSinceJoker);
    const delay = Math.max(remainingPickTime, remainingJokerTime);

    if (delay > 0) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, delay);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  /* NEWCODE */
```

---

#### Change C: Record Timestamp in `handleJokerExchange`

**BEFORE:**
```typescript
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();
```

**AFTER:**
```typescript
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();
    /* NEWCODE */
    this.lastJokerExchangeTime = Date.now();
    /* NEWCODE */
```

---

#### Change D: Add Bottom Exposure Rect Fallback & Texture Fallbacks

**BEFORE:**
```typescript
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
```

**AFTER:**
```typescript
      if (bottomJokerImg && bottomJokerImg.active) {
        oldJokerPos = { x: bottomJokerImg.x, y: bottomJokerImg.y, scale: bottomJokerImg.scaleX };
        jokerKey = (bottomJokerImg.texture as any)?.key || jokerKey;
        jokerFrame = bottomJokerImg.frame?.name || jokerFrame;
        bottomJokerImg.setAlpha(0);
        foundJokerInExposure = true;
      }
      /* NEWCODE */
      if (!foundJokerInExposure) {
        const rect = this.exposureRectForSeat("bottom");
        if (rect) {
          oldJokerPos = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, scale: 0.75 };
        }
      }
      /* NEWCODE */
    }

    /* OLDCODE
    const fullJokerTile = this.allTiles[joker_tile_id];
    if (fullJokerTile) {
      const texture = this.gameService.resolve(fullJokerTile as any, 50);
      if (texture) {
        jokerKey = texture.atlasKey;
        jokerFrame = texture.frameKey;
      }
    }
    OLDCODE */
    /* NEWCODE */
    const fullJokerTile = this.allTiles[joker_tile_id];
    if (fullJokerTile) {
      const texture = this.gameService.resolve(fullJokerTile as any, 50);
      if (texture) {
        jokerKey = texture.atlasKey;
        jokerFrame = texture.frameKey;
      }
    } else {
      const jokerEntry = Object.values(this.allTiles).find((t) => this.isJoker(t.tile_id!));
      if (jokerEntry) {
        const texture = this.gameService.resolve(jokerEntry as any, 50);
        if (texture) {
          jokerKey = texture.atlasKey;
          jokerFrame = texture.frameKey;
        }
      }
    }
    /* NEWCODE */
```

---

#### Change E: Normalize Joker Tile ID in Opponent Callback

**BEFORE:**
```typescript
          if (to_seat && to_seat !== "bottom") {
            const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
            if (opponentImages) {
              let jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
              if (!jokerImg) {
                jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled"));
              }
```

**AFTER:**
```typescript
          if (to_seat && to_seat !== "bottom") {
            const opponentImages = this.calledOpponentExposureTiles[to_seat as Exclude<TableSeat, "bottom">];
            if (opponentImages) {
              /* OLDCODE
              let jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.getData("joker-tile-id") === joker_tile_id);
              OLDCODE */
              /* NEWCODE */
              let jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => Number(img.getData("joker-tile-id")) === numJokerTileId);
              /* NEWCODE */
              if (!jokerImg) {
                jokerImg = opponentImages.find((img: Phaser.GameObjects.Image) => img.active && img.getData("joker-swap-enabled"));
              }
```

---

### File 2: `src/app/module/business/game/phaser/component.ts`

#### Change A: Expose `testBotJokerExchange` on `window`

**BEFORE:**
```typescript
    (window as any).testMahjongWin = (winnerSeat?: any) => this.testMahjongWin(winnerSeat);
    (window as any).testWallGame = () => this.testWallGame();
    (window as any).closeWallGame = () => this.closeWallGame();
```

**AFTER:**
```typescript
    /* OLDCODE
    (window as any).testMahjongWin = (winnerSeat?: any) => this.testMahjongWin(winnerSeat);
    (window as any).testWallGame = () => this.testWallGame();
    (window as any).closeWallGame = () => this.closeWallGame();
    OLDCODE */
    /* NEWCODE */
    (window as any).testMahjongWin = (winnerSeat?: any) => this.testMahjongWin(winnerSeat);
    (window as any).testWallGame = () => this.testWallGame();
    (window as any).closeWallGame = () => this.closeWallGame();
    (window as any).testBotJokerExchange = (fromSeat?: any, toSeat?: any, thenDiscard?: boolean) =>
      this.testBotJokerExchange(fromSeat, toSeat, thenDiscard);
    /* NEWCODE */
```

---

#### Change B: Add `testBotJokerExchange` Helper Method

**BEFORE:**
```typescript
  public closeWallGame(): void {
    this.wallGameOver.set(false);
    this.isResultPopupHidden.set(false);
  }
```

**AFTER:**
```typescript
  public closeWallGame(): void {
    this.wallGameOver.set(false);
    this.isResultPopupHidden.set(false);
  }

  /* NEWCODE */
  // Bot Joker Swap test helper - callable via console: testBotJokerExchange()
  public testBotJokerExchange(
    fromSeat: TableSeat = 'right',
    toSeat: TableSeat = 'bottom',
    thenDiscard: boolean = false
  ): void {
    const allTilesMap = this.gameState.game_all_tiles() || {};
    let jokerTileId: number | undefined;
    let naturalTileId: number | undefined;
    let tileCode = 'B8';

    // 1. Try to find an exposed joker currently on the table in toSeat
    const exposures = this.gameState.all_seat_exposures();
    const targetSeatMelds = exposures?.[toSeat] || [];
    for (const meld of targetSeatMelds) {
      if (!meld) continue;
      const tiles = Array.isArray(meld.tiles) ? meld.tiles : (meld.tiles ? Object.values(meld.tiles) : []);
      if (tiles.length === 0 && meld.tile) tiles.push(meld.tile);
      for (const t of tiles) {
        if (!t || t.tile_id == null) continue;
        const cat = (allTilesMap[t.tile_id] as any)?.category;
        const isJkr = cat === 5 || cat === 'JOKER' || (allTilesMap[t.tile_id] as any)?.type === 'JOKER';
        if (isJkr) {
          jokerTileId = Number(t.tile_id);
          break;
        }
      }
      if (jokerTileId) break;
    }

    // 2. Scan allTiles catalog for a Joker and Natural tile fallback
    for (const [id, tile] of Object.entries(allTilesMap)) {
      const numId = Number(id);
      const cat = (tile as any)?.category;
      const isJkr = cat === 5 || cat === 'JOKER' || (tile as any)?.type === 'JOKER' || (tile as any)?.code === 'J';
      if (isJkr) {
        if (!jokerTileId) jokerTileId = numId;
      } else {
        if (!naturalTileId) {
          naturalTileId = numId;
          tileCode = (tile as any)?.code || (tile as any)?.asset_name || 'B8';
        }
      }
    }

    if (!jokerTileId) jokerTileId = 999;
    if (!naturalTileId) naturalTileId = 1;

    const getSeatPos = this.gameState.seat_position_by_gseat_id();
    const seats = this.gameState.play_seats() || {};
    let fromGSeatId = 2;
    let toGSeatId = 1;

    if (seats && typeof seats === 'object') {
      for (const seat of Object.values(seats) as any[]) {
        if (getSeatPos(seat?.id) === fromSeat) fromGSeatId = seat?.id;
        if (getSeatPos(seat?.id) === toSeat) toGSeatId = seat?.id;
      }
    }

    const payload = {
      seq: Date.now(),
      from_gseat_id: fromGSeatId,
      from_rack_id: 1,
      to_gseat_id: toGSeatId,
      to_rack_id: 1,
      exposure_index: 0,
      from_tile_id: naturalTileId,
      tile_code: tileCode,
      joker_tile_id: jokerTileId,
      from_seat: fromSeat,
      to_seat: toSeat
    };

    this.phaser?.events.emit("joker:exchange", payload);

    const seatName = fromSeat === 'bottom' ? 'You' : (fromSeat ? this.getPlayerName(fromSeat) : 'Bot');
    this.notify.info(`${seatName} swapped a Joker`);

    if (thenDiscard && fromSeat !== 'bottom') {
      setTimeout(() => {
        const discardTile = allTilesMap[naturalTileId!] || { id: naturalTileId, tile_id: naturalTileId, code: tileCode };
        this.phaser?.events.emit("opponent:discard", { seat: fromSeat, tile: discardTile });
      }, 500);
    }
  }
  /* NEWCODE */
```

---

## 4. How to Test via Dev Console

Once applied, open the browser dev console (`F12` / `Cmd+Option+I`):

1. **Bot swaps with human player**:
   ```javascript
   testBotJokerExchange('right', 'bottom')
   ```
2. **Bot swaps with another bot**:
   ```javascript
   testBotJokerExchange('left', 'top')
   ```
3. **Bot swaps then immediately discards (testing queue timing)**:
   ```javascript
   testBotJokerExchange('right', 'bottom', true)
   ```
