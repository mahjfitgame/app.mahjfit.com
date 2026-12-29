# Phase Play - Before & After Plan: Opponent Discard Visual Fix

## 1. Goal & Context
Ensure that whenever an opponent discards a tile, the enlarged visual of that discarded tile is immediately displayed between the action buttons (`CALL`, `SKIP`, `[ENLARGED TILE]`, `PICK`, `MAHJONG`) for the user to see, whether it can be called or not.

The visual must remain visible during the discard window while the user decides whether to call or pick, and should only be disabled/cleared once a player actually draws a tile from the wall (Picks) or claims the tile.

---

## 2. Root Cause Analysis
1. **Premature Clearing in `setActiveSeat` & `wall:set-pick-mode`**:
   When an opponent discards a tile, the server immediately advances the active seat to the next player (e.g. Bottom player to pick/call) in the same message. Because our previous change cleared the tile visual on `setActiveSeat` and `wall:set-pick-mode`, the opponent's discarded tile was wiped out at the exact instant it arrived.
2. **Animation Delay in `handleOpponentDiscard`**:
   `handleOpponentDiscard` delayed calling `processOpponentDiscard` (where `updateLatestDiscardVisual` was placed) by the bot pick animation duration (`setTimeout`). The visual should display immediately upon arrival of `opponent:discard`.
3. **Texture Fallback in `resolveTileTexture`**:
   If `this.allTiles[tile.tile_id]` is not found, `resolveTileTexture` should fall back to `tile` directly so all discard payloads can resolve their textures safely.

---

## 3. Affected File
- `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Before & After Code Snippets

### File: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change 1: Revert premature clearing in `wall:set-pick-mode`
**Location:** Around line 870

**BEFORE:**
```typescript
    /* NEWCODE */
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      if (can) {
        // Clear discarded tile visual when entering pick mode
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    /* NEWCODE */
```

**AFTER:**
```typescript
    /* OLDCODE
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      if (can) {
        // Clear discarded tile visual when entering pick mode
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("wall:set-pick-mode", (can: boolean) => {
      this.canPick = can;
      this.updateInstructionText();
      this.updatePassButtonState();
    }, this);
    /* NEWCODE */
```

---

#### Change 2: Revert premature clearing in `setActiveSeat`
**Location:** Around line 1515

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
      // Disable previous discard tile visual when turn moves to next seat
      if (seat !== this.activeSeat || updatedTurn) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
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
      // Disable previous discard tile visual when turn moves to next seat
      if (seat !== this.activeSeat || updatedTurn) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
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
      this.activeSeat = seat;
    }
    /* NEWCODE */
```

---

#### Change 3: Texture resolution fallback in `resolveTileTexture`
**Location:** Around line 5170

**BEFORE:**
```typescript
  private resolveTileTexture(tile: any): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = typeof tile === "object" && tile.tile_id !== undefined ? this.allTiles[tile.tile_id] : (this.allTiles[tile] ?? tile);
    return this.gameService.resolve(tileObj, tileWidth);
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  private resolveTileTexture(tile: any): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = typeof tile === "object" && tile.tile_id !== undefined ? this.allTiles[tile.tile_id] : (this.allTiles[tile] ?? tile);
    return this.gameService.resolve(tileObj, tileWidth);
  }
  OLDCODE */
  /* NEWCODE */
  private resolveTileTexture(tile: any): { atlasKey: string; frameKey: string } {
    const tileWidth = Math.round(this.layout.bottomTileLayout.width);
    const tileObj = (tile && tile.tile_id != null ? this.allTiles[tile.tile_id] : undefined) ?? tile;
    return this.gameService.resolve(tileObj, tileWidth);
  }
  /* NEWCODE */
```

---

#### Change 4: Display visual immediately on `handleOpponentDiscard`
**Location:** Around line 9060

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
  // Delay opponent discard flight animation until pick completes, but show visual immediately
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    // Display enlarged visual of opponent's discarded tile immediately at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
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
  /* NEWCODE */
```

---

#### Change 5: Clear discard visual when claim presentation finishes (tile claimed)
**Location:** Around line 8907

**BEFORE:**
```typescript
  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    this.processNextDeferredVisualUpdate();
  }
```

**AFTER:**
```typescript
  /* OLDCODE
  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    this.processNextDeferredVisualUpdate();
  }
  OLDCODE */
  /* NEWCODE */
  private finishClaimPresentation(key: string): void {
    if (this.activeClaimPresentation?.key !== key) return;
    this.activeClaimPresentation = undefined;
    this.claimPresentationTimer = undefined;
    // Clear discarded tile visual when claim presentation completes
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    this.processNextDeferredVisualUpdate();
  }
  /* NEWCODE */
```
