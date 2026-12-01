# Phase Play - Before & After Plan: Disable Discarded Tile Visual on Next Seat Turn

## 1. Goal & Context
When a tile is discarded, an enlarged visual of that tile is displayed between the action buttons.
However, once the gameplay advances to the next player's seat turn (e.g. when it is time to pick a tile from the wall, or when the active seat rotates to the next player), the enlarged visual of the previously discarded tile must be disabled/cleared so it does not linger into the next turn.

---

## 2. Root Cause Analysis
1. In `src/app/module/business/game/phaser/scenes/scene.ts`:
   - `handleDiscardsSet` was unconditionally setting `updateLatestDiscardVisual(lastTile)` using the cumulative discards array. Whenever discards state synced, it revived the last discarded tile even during the next seat's pick turn.
   - `setActiveSeat` did not clear `uiLayoutManager.setLatestDiscardTile(undefined)` when the turn changed to the next seat.
   - Pick events (`wall:set-pick-mode`, `processOpponentPick`, and local player pick) did not clear the discard tile visual.

---

## 3. Affected File
- `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Before & After Code Snippets

### File: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change 1: Clear discarded tile visual when `setActiveSeat` moves to next seat turn
**Location:** `setActiveSeat` (around line 1478)

**BEFORE:**
```typescript
    /* NEWCODE */
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      this.activeSeat = seat;
    }
    /* NEWCODE */
```

**AFTER:**
```typescript
    /* OLDCODE
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      this.activeSeat = seat;
    }
    OLDCODE */
    /* NEWCODE */
    if (seat) {
      if (this.activeCallPresentationSeat && seat !== this.activeCallPresentationSeat) {
        if (this.callPresentationTimer) {
          clearTimeout(this.callPresentationTimer);
          this.callPresentationTimer = undefined;
        }
        this.activeCallPresentationSeat = undefined;
      }
      // Disable previous discard tile visual when turn moves to next seat
      if (seat !== this.activeSeat || updatedTurn) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.activeSeat = seat;
    }
    /* NEWCODE */
```

---

#### Change 2: Clear discarded tile visual when pick mode is enabled
**Location:** `wall:set-pick-mode` event listener (around line 862)

**BEFORE:**
```typescript
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.renderRacks(true);
      this.updateInstructionText();
    });
```

**AFTER:**
```typescript
    /* OLDCODE
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.renderRacks(true);
      this.updateInstructionText();
    });
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      if (can) {
        // Clear discarded tile visual when entering pick mode
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.renderRacks(true);
      this.updateInstructionText();
    });
    /* NEWCODE */
```

---

#### Change 3: Clear discarded tile visual on local player pick
**Location:** `layoutBottomRackTilePointerDown` / pick action (around line 1221)

**BEFORE:**
```typescript
      // may only be called before the next player racks their pick.
      this.expireTileCallWindow();
      this.playHaptic("pick");
      this.playSfx("pick-tile");
      /* NEWCODE */
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();
      /* NEWCODE */
```

**AFTER:**
```typescript
      // may only be called before the next player racks their pick.
      this.expireTileCallWindow();
      this.playHaptic("pick");
      this.playSfx("pick-tile");
      /* OLDCODE
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();
      OLDCODE */
      /* NEWCODE */
      this.uiLayoutManager.setLatestDiscardTile(undefined);
      // Clear active hint highlights when player picks from wall
      this.clearHintHighlights();
      /* NEWCODE */
```

---

#### Change 4: Clear discarded tile visual on opponent pick
**Location:** `processOpponentPick` (around line 8990)

**BEFORE:**
```typescript
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
  OLDCODE */
  /* NEWCODE */
  private processOpponentPick(payload: { seat: TableSeat }): void {
    if (this.tablePhase !== GamePhaseEnum.PLAYING || !this.layout) return;
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.lastOpponentPickTime = Date.now();
    this.playHaptic("pick");
    this.playSfx("pick-tile");
    this.pickTileForSeat(payload.seat);
  }
  /* NEWCODE */
```

---

#### Change 5: Remove stale discard setting from `handleDiscardsSet`
**Location:** `handleDiscardsSet` (around line 9996)

**BEFORE:**
```typescript
  private handleDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    this.latestDiscards = tiles;
    if (this.deferClaimVisualUpdate({ type: "discards", payload: tiles })) return;
    this.renderDiscardsSet(tiles);
    /* NEWCODE */
    // If discards exist, show the last discarded tile in the center of the action buttons
    if (tiles && tiles.length > 0) {
      const lastTile = tiles[tiles.length - 1];
      this.updateLatestDiscardVisual(lastTile);
    }
    /* NEWCODE */
  }
```

**AFTER:**
```typescript
  private handleDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    this.latestDiscards = tiles;
    if (this.deferClaimVisualUpdate({ type: "discards", payload: tiles })) return;
    this.renderDiscardsSet(tiles);
    /* OLDCODE
    // If discards exist, show the last discarded tile in the center of the action buttons
    if (tiles && tiles.length > 0) {
      const lastTile = tiles[tiles.length - 1];
      this.updateLatestDiscardVisual(lastTile);
    }
    OLDCODE */
  }
```
