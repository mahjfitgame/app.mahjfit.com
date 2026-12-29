# Before / After Plan: Minimal End-Game Reveal of Bottom Seat Hand Tiles to Exposure

## 1. Goal & Architecture

When a game finishes due to:
1. **Wall Game** (`table:wall-game` event), or
2. **Mahjong won by another seat** (`mahjong:win` event where `winner !== "bottom"`),

reveal the bottom player's hand tiles in the bottom exposure tray alongside existing called melds, and hide the tiles on the bottom rack.

### Constraints & Invariants
- **Single File Only**: `src/app/module/business/game/phaser/scenes/scene.ts`.
- **Zero changes** to `state.ts` or `component.ts`.
- **Zero changes** to active gameplay methods: `setRack`, `reconcileRackTiles`, `layoutRackTiles`, and `rack:order` remain 100% untouched so discard and pick animations cannot be affected.
- **Simple, maintainable syntax**: Uses the exact same sprite creation and layout pattern already used for opponent seats (`top`, `left`, `right`).

---

## 2. Before vs. After Code Changes

### Target File:
`src/app/module/business/game/phaser/scenes/scene.ts`

---

### Change 1: Add Helper Method `revealBottomHandToExposure()` and Call in `revealOpponentHands()`

#### Location: Line ~7708 (in `revealOpponentHands`)

#### Before:
```typescript
  /* OLDCODE
  private revealOpponentHands(result: MahjongWinCelebration): void {
    if (!result.opponentHands) return;

    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;
  OLDCODE */
  /* NEWCODE */
  private revealOpponentHands(result: MahjongWinCelebration): void {
    // 1. Clean up exposure area for the winner seat (winner hand is displayed in the popup)
    if (result.winner && result.winner !== "bottom") {
      const winnerSeat = result.winner as Exclude<TableSeat, "bottom">;
      this.calledOpponentExposureTiles[winnerSeat]?.forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[winnerSeat] = [];
      this.layoutCalledOpponentExposureTiles(winnerSeat);
    } else if (result.winner === "bottom") {
      // If bottom won, hide bottom exposure tiles as well
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }

    if (!result.opponentHands) return;

    // 2. Reveal remaining hands only for players who did NOT win
    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      if (seatPos === result.winner) continue; // Never reveal winner tiles in exposure area

      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;
      /* NEWCODE */

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(-90);
          } else if (seat === "right") {
            image.setAngle(90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
```

#### After:
```typescript
  /* OLDCODE
  private revealOpponentHands(result: MahjongWinCelebration): void {
    if (!result.opponentHands) return;

    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;
  OLDCODE */
  /* NEWCODE */
  // Reveals bottom seat hand tiles in bottom exposure tray when game finishes
  private revealBottomHandToExposure(): void {
    if (!this.layout) return;

    // 1. Hide rack sprites visually so rack is cleared
    for (const runtime of this.tileMap.values()) {
      if (runtime.zone === "rack" && runtime.image && runtime.image.active) {
        runtime.image.setVisible(false);
      }
    }

    // 2. Get bottom hand tile IDs from rackTiles
    const tileIds = this.rackTiles.map((t) => Number(t.tile_id)).filter((id) => !isNaN(id));
    if (tileIds.length === 0) return;

    const tileSize = this.calledBottomExposureTileSize();
    const revealMeldIndex = this.calledBottomExposureTiles.length > 0
      ? (this.calledBottomExposureTiles[this.calledBottomExposureTiles.length - 1].getData("meld-index") ?? 0) + 1
      : 0;

    // 3. Create exposure sprites for bottom hand tiles
    for (const tileId of tileIds) {
      const fullTile = this.allTiles[tileId] || {
        category: 'SUITED',
        type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
        rank: (tileId % 9) + 1
      };

      const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
      if (texture) {
        const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
        image.setData("meld-index", revealMeldIndex);
        image.setAngle(0);
        image.setDisplaySize(tileSize.width, tileSize.height);
        this.calledBottomExposureTiles.push(image);
      }
    }

    // 4. Align bottom exposure tiles on the tray
    this.layoutCalledBottomExposureTiles();
  }

  private revealOpponentHands(result: MahjongWinCelebration): void {
    // 1. Clean up exposure area for the winner seat (winner hand is displayed in the popup)
    if (result.winner && result.winner !== "bottom") {
      const winnerSeat = result.winner as Exclude<TableSeat, "bottom">;
      this.calledOpponentExposureTiles[winnerSeat]?.forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[winnerSeat] = [];
      this.layoutCalledOpponentExposureTiles(winnerSeat);
    } else if (result.winner === "bottom") {
      // If bottom won, hide bottom exposure tiles as well
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }

    // Reveal bottom hand tiles if another seat won Mahjong
    if (result.winner !== "bottom") {
      this.revealBottomHandToExposure();
    }

    if (!result.opponentHands) return;

    // 2. Reveal remaining hands only for players who did NOT win
    for (const [seatPos, ids] of Object.entries(result.opponentHands)) {
      if (seatPos === "bottom") continue;
      if (seatPos === result.winner) continue; // Never reveal winner tiles in exposure area

      const seat = seatPos as "top" | "left" | "right";
      const tileIds = ids as number[];
      if (tileIds.length === 0) continue;

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(-90);
          } else if (seat === "right") {
            image.setAngle(90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
  /* NEWCODE */
```

---

### Change 2: Call `revealBottomHandToExposure()` in `revealAllSeatsHandsForWallGame()`

#### Location: Line ~7800 (in `revealAllSeatsHandsForWallGame`)

#### Before:
```typescript
  /* NEWCODE */
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout || !seatsData) return;
    this.playSfx("wall-game");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();
    /* NEWCODE */

    const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
    for (const seat of seatPositions) {
      const tileIds = seatsData[seat] || [];
      if (tileIds.length === 0) continue;
      /* NEWCODE */

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(90);
          } else if (seat === "right") {
            image.setAngle(-90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
  /* NEWCODE */
```

#### After:
```typescript
  /* NEWCODE */
  /* OLDCODE
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout || !seatsData) return;
    this.playSfx("wall-game");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
    for (const seat of seatPositions) {
      const tileIds = seatsData[seat] || [];
      if (tileIds.length === 0) continue;

      const tileSize = this.calledOpponentExposureTileSize(seat);
      const existingTiles = this.calledOpponentExposureTiles[seat];
      const revealMeldIndex = existingTiles.length > 0
        ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
        : 0;

      for (const tileId of tileIds) {
        const fullTile = this.allTiles[tileId] || {
          category: 'SUITED',
          type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
          rank: (tileId % 9) + 1
        };

        const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
        if (texture) {
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          image.setData("meld-index", revealMeldIndex);
          if (seat === "top") {
            image.setAngle(0);
          } else if (seat === "left") {
            image.setAngle(90);
          } else if (seat === "right") {
            image.setAngle(-90);
          }
          image.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(image);
        }
      }
      this.layoutCalledOpponentExposureTiles(seat);
    }
  }
  OLDCODE */
  /* NEWCODE */
  public revealAllSeatsHandsForWallGame(seatsData?: Record<string, number[]>): void {
    if (!this.layout) return;
    this.playSfx("wall-game");
    this.expireTileCallWindow();
    this.closeJokerSwapWindow();

    if (seatsData) {
      const seatPositions: Array<"top" | "left" | "right"> = ["top", "left", "right"];
      for (const seat of seatPositions) {
        const tileIds = seatsData[seat] || [];
        if (tileIds.length === 0) continue;

        const tileSize = this.calledOpponentExposureTileSize(seat);
        const existingTiles = this.calledOpponentExposureTiles[seat];
        const revealMeldIndex = existingTiles.length > 0
          ? (existingTiles[existingTiles.length - 1].getData("meld-index") ?? 0) + 1
          : 0;

        for (const tileId of tileIds) {
          const fullTile = this.allTiles[tileId] || {
            category: 'SUITED',
            type: (tileId % 3 === 0 ? 'BAM' : tileId % 3 === 1 ? 'CHAR' : 'DOT'),
            rank: (tileId % 9) + 1
          };

          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (texture) {
            const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
            image.setData("meld-index", revealMeldIndex);
            if (seat === "top") {
              image.setAngle(0);
            } else if (seat === "left") {
              image.setAngle(90);
            } else if (seat === "right") {
              image.setAngle(-90);
            }
            image.setDisplaySize(tileSize.width, tileSize.height);
            this.calledOpponentExposureTiles[seat].push(image);
          }
        }
        this.layoutCalledOpponentExposureTiles(seat);
      }
    }

    // Reveal bottom seat hand tiles in bottom exposure tray
    this.revealBottomHandToExposure();
  }
  /* NEWCODE */
```

---

## 3. Why This Solution Is Safe & Robust

1. **Active Play Untouched**: Zero changes to `setRack`, `reconcileRackTiles`, `layoutRackTiles`, or `rack:order`. Discard and pick flight animations continue running their standard code paths.
2. **Purely Additive**: The logic triggers *only* when the game is over (`table:wall-game` or `mahjong:win`).
3. **No Outer Comment Issues**: The comment wrappers strictly follow `/* OLDCODE ... OLDCODE */` with zero nested `/*` or `*/` markers.
