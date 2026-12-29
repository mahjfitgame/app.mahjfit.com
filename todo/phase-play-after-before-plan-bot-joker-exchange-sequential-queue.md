# Before/After Plan: Bot Joker Exchange & Discard Sequential Animation Queue

## 1. Context & Architectural Overview

### Backend Behavior
The backend now emits two distinct WebSocket events during a bot turn with a Joker exchange:
1. **Event 1 (Swap)**:
   - `turn_stage: 'NEED_DISCARD'`
   - `play.joker_exchanges`: Swap array containing the exchanged tile details.
2. **Backend Pause**: 1.5 seconds (1500ms).
3. **Event 2 (Discard)**:
   - `turn_stage: 'CLAIM'`
   - `play.claim`: Discarded tile and claim target details.

### Frontend Architectural Reality
The Backend AI Agent proposed an imperative async/await queue inside a hypothetical single game loop:
```typescript
// Backend Agent's suggestion:
await this.playJokerFlipAnimation(...);
await this.playDiscardAnimation(...);
this.openClaimWindowIfEligible(state);
```
**Why our approach must adapt to our real architecture**:
- Our Angular app is **reactive** and **Signals-based**. WebSocket updates trigger independent Angular `effect()` blocks in `component.ts`.
- `component.ts` does **not** draw or animate tiles directly; it emits bridge events (`joker:exchange`, `opponent:discard`, `ui:show-claim-window`) to the Phaser canvas scene (`scene.ts`).
- Phaser runs a 60fps canvas loop with its own tweens (`this.tweens.add(...)`) and animation managers.
- Phaser controls the HTML Claim Window through `uiLayoutManager` and `showClaimWindow()`.

### The Edge-Case Risk (Network Buffering / Fast Bot Turns)
If Event 1 and Event 2 arrive back-to-back (network jitter, tab background throttling, or fast bot turns):
- `joker:exchange` starts the tile flight (~260–300ms).
- Without protection, `opponent:discard` and `ui:show-claim-window` trigger immediately at 0ms.
- **Problem**: The discard tile flies out and the Claim window opens right in the middle of the Joker flip.

### The Solution
We enforce a sequential queue directly inside Phaser (`scene.ts`):
1. **Track State**: Set `isJokerExchangeAnimating = true` and `lastJokerExchangeTime = Date.now()` when the Joker swap starts.
2. **Guard Discard**: If `handleOpponentDiscard()` arrives while a Joker swap is in flight, delay the discard until the swap finishes.
3. **Guard Claim Window**: If `showClaimWindow()` arrives while a Joker swap is in flight, delay opening the Claim window until the swap finishes.
4. **Clean Reset**: Set `isJokerExchangeAnimating = false` when the swap animation completes.

---

## 2. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change A: Add Tracking Variables
Declare state variables to track in-flight Joker exchange animations.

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
  private isJokerExchangeAnimating: boolean = false;
  /* NEWCODE */
```

---

#### Change B: Delay Discard Flight If Joker Swap Is In-Flight
Make `handleOpponentDiscard` wait for both the pick animation AND any in-flight Joker swap before starting tile discard flight.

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
    const jokerDuration = 450; // Total duration of joker swap flight + texture settling

    const remainingPickTime = Math.max(0, pickDuration - timeSincePick);
    const remainingJokerTime = (this.isJokerExchangeAnimating || timeSinceJoker < jokerDuration)
      ? Math.max(0, jokerDuration - timeSinceJoker)
      : 0;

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

#### Change C: Delay Claim Window If Joker Swap Is In-Flight
Make `showClaimWindow` wait until the Joker swap animation finishes before displaying the Call/Skip/Pick action panel.

**BEFORE:**
```typescript
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private showClaimWindow(tile: any): void {
    if (!tile) return;

    // Delay claim window if a Joker swap animation is currently in progress
    const timeSinceJoker = Date.now() - this.lastJokerExchangeTime;
    const jokerDuration = 450;
    if (this.isJokerExchangeAnimating || timeSinceJoker < jokerDuration) {
      const waitMs = Math.max(50, jokerDuration - timeSinceJoker);
      setTimeout(() => this.showClaimWindow(tile), waitMs);
      return;
    }

    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */
```

---

#### Change D: Set & Reset `isJokerExchangeAnimating` in `handleJokerExchange`
Set the flag on start, and reset it on completion. Also include fallbacks for bottom exposure rect and missing tile textures.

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
    this.isJokerExchangeAnimating = true;
    this.lastJokerExchangeTime = Date.now();
    /* NEWCODE */
```

And in the animation completion callback:

**BEFORE:**
```typescript
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.pendingLocalJokerSwap = undefined;
          }
          if (to_seat === "bottom") {
            this.layoutCalledBottomExposureTiles();
          }
        },
        swapMode
      );
    }, 50);
  }
```

**AFTER:**
```typescript
          if (from_seat === "bottom") {
            this.layoutRackTiles(true);
            this.pendingLocalJokerSwap = undefined;
          }
          if (to_seat === "bottom") {
            this.layoutCalledBottomExposureTiles();
          }
          /* NEWCODE */
          this.isJokerExchangeAnimating = false;
          /* NEWCODE */
        },
        swapMode
      );
    }, 50);
  }
```

And for bottom exposure rect fallback:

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
```

---

### File 2: `src/app/module/business/game/phaser/component.ts`

#### Change A: Add `testBotJokerExchange` Console Test Helper
Allows developer or tester to verify sequential execution directly in the browser console.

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

#### Change B: Helper Method Implementation in `component.ts`

```typescript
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

    // 1. Try to find an exposed joker in toSeat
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

    // 2. Fallbacks from catalog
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

    // If thenDiscard is enabled, simulate a back-to-back discard immediately (0ms delay)
    // to verify that the frontend queue properly delays discard flight and claim window
    if (thenDiscard && fromSeat !== 'bottom') {
      const discardTile = allTilesMap[naturalTileId!] || { id: naturalTileId, tile_id: naturalTileId, code: tileCode };
      this.phaser?.events.emit("opponent:discard", { seat: fromSeat, tile: discardTile });
      this.phaser?.events.emit("ui:show-claim-window", { tile: discardTile });
    }
  }
  /* NEWCODE */
```

---

## 3. Verification & Testing Steps

1. **Verify Swap Alone**:
   ```javascript
   testBotJokerExchange('right', 'bottom')
   ```
   - Check that Joker and Natural tiles animate smoothly across the table.
   - Check that the notification `"Bot swapped a Joker"` displays.
   - Check that the exposure updates with the natural tile.

2. **Verify Sequential Queue under Back-to-Back Conditions**:
   ```javascript
   testBotJokerExchange('right', 'bottom', true)
   ```
   - Both swap and discard events are fired in the exact same millisecond.
   - **Expected behavior**: The Joker swap completes first (~450ms). ONLY after it completes does the bot's discard tile fly out and the Claim window open.
   - **Verification**: Zero overlap, zero premature Claim popup, zero canceled tweens.
