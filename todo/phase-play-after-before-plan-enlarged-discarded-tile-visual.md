# Phase Play - Before & After Plan: Enlarged Discarded Tile Visual

## 1. Goal & Context
Display an enlarged visual of the most recently discarded tile at the center of the action buttons (`CALL`, `SKIP`, `[ENLARGED TILE]`, `PICK`, `MAHJONG`) whenever any player discards a tile, whether that tile can be called or not.

The visual is purely informative (non-interactive) so the user can easily see what was just played.

---

## 2. Affected Files
1. `src/app/module/business/game/phaser/layout/ui.ts`
2. `src/app/module/business/game/phaser/scenes/scene.ts`
3. `src/app/module/business/game/phaser/component.ts`

---

## 3. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/ui.ts`

#### Change 1: Add property `latestDiscardTileDataUrl` and setter `setLatestDiscardTile`
**Location:** Around line 2750

**BEFORE:**
```typescript
  private claimTileDataUrl?: string;

  updateClaimWindow(show: boolean, dataUrl?: string): void {
    this.isClaimWindowVisible = show;
    this.claimTileDataUrl = dataUrl;
    this.publishClaimPanel();
    this.publishInstructionPanel();
  }
```

**AFTER:**
```typescript
  private claimTileDataUrl?: string;
  /* NEWCODE */
  // Stores the image data URL of the most recently discarded tile (callable or not)
  private latestDiscardTileDataUrl?: string;

  public setLatestDiscardTile(dataUrl?: string): void {
    this.latestDiscardTileDataUrl = dataUrl;
    this.publishClaimPanel();
  }
  /* NEWCODE */

  /* OLDCODE
  updateClaimWindow(show: boolean, dataUrl?: string): void {
    this.isClaimWindowVisible = show;
    this.claimTileDataUrl = dataUrl;
    this.publishClaimPanel();
    this.publishInstructionPanel();
  }
  OLDCODE */
  /* NEWCODE */
  updateClaimWindow(show: boolean, dataUrl?: string): void {
    this.isClaimWindowVisible = show;
    this.claimTileDataUrl = dataUrl;
    if (dataUrl) {
      this.latestDiscardTileDataUrl = dataUrl;
    }
    this.publishClaimPanel();
    this.publishInstructionPanel();
  }
  /* NEWCODE */
```

---

#### Change 2: Use `latestDiscardTileDataUrl` in `publishClaimPanel`
**Location:** Around line 2770

**BEFORE:**
```typescript
  private publishClaimPanel(): void {
    const layout = this.lastLayout;
    if (!layout) return;

    if (this.instructionPhase === GamePhaseEnum.PLAYING || this.instructionPhase === GamePhaseEnum.CLAIM) {
      const cfg = this.getActionButtonsConfig(layout, !!this.claimTileDataUrl);
      const buttonRadius = cfg.radius;
      const buttonFontSize = cfg.fontSize;
      // ... buttons config ...
      this.callbacks.onClaimPanelOverlay?.({
        visible: true,
        x: 0,
        y: 0,
        width: layout.canvas.width,
        height: layout.canvas.height,
        radius: 0,
        borderWidth: 0,
        shadowY: 0,
        shadowBlur: 0,
        tileX: cfg.tileX,
        tileY,
        tileWidth: cfg.tileWidth,
        tileHeight: cfg.tileHeight,
        tileDataUrl: this.isClaimWindowVisible ? this.claimTileDataUrl : undefined,
        pickButton: pickButtonConfig,
        callButton: callButtonConfig,
        skipButton: skipButtonConfig,
        mahjongButton: mahjongButtonConfig,
      });
      return;
    }
```

**AFTER:**
```typescript
  private publishClaimPanel(): void {
    const layout = this.lastLayout;
    if (!layout) return;

    if (this.instructionPhase === GamePhaseEnum.PLAYING || this.instructionPhase === GamePhaseEnum.CLAIM) {
      /* OLDCODE
      const cfg = this.getActionButtonsConfig(layout, !!this.claimTileDataUrl);
      OLDCODE */
      /* NEWCODE */
      const activeTileDataUrl = this.latestDiscardTileDataUrl || this.claimTileDataUrl;
      const cfg = this.getActionButtonsConfig(layout, !!activeTileDataUrl);
      /* NEWCODE */
      const buttonRadius = cfg.radius;
      const buttonFontSize = cfg.fontSize;
      // ... buttons config ...
      /* OLDCODE
        tileDataUrl: this.isClaimWindowVisible ? this.claimTileDataUrl : undefined,
      OLDCODE */
      /* NEWCODE */
        tileDataUrl: activeTileDataUrl,
      /* NEWCODE */
        pickButton: pickButtonConfig,
        callButton: callButtonConfig,
        skipButton: skipButtonConfig,
        mahjongButton: mahjongButtonConfig,
      });
      return;
    }
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change 1: Add helper method `updateLatestDiscardVisual`
**Location:** Around line 4985

**BEFORE:**
```typescript
  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
```

**AFTER:**
```typescript
  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }

  /* NEWCODE */
  // Generates data URL for any discarded tile and displays it between the buttons
  private updateLatestDiscardVisual(tile: any): void {
    if (!tile) return;
    try {
      const texture = this.resolveTileTexture(tile);
      const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);
      if (dataUrl) {
        this.uiLayoutManager.setLatestDiscardTile(dataUrl);
      }
    } catch {
      // Safe fallback
    }
  }
  /* NEWCODE */
```

---

#### Change 2: Update visual when an opponent discards a tile
**Location:** In `processOpponentDiscard` around line 9785

**BEFORE:**
```typescript
  private processOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.tablePhase === GamePhaseEnum.PASSING || !this.layout) return;

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(payload.tile as any);
```

**AFTER:**
```typescript
  private processOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.tablePhase === GamePhaseEnum.PASSING || !this.layout) return;

    this.playHaptic("tile-discard");
    this.playTileDiscardVoice(payload.tile as any);

    /* NEWCODE */
    // Display enlarged visual of opponent's discarded tile at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
    /* NEWCODE */
```

---

#### Change 3: Update visual when local player discards a tile
**Location:** In `onLocalPlayerDiscard` around line 10900

**BEFORE:**
```typescript
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!);
```

**AFTER:**
```typescript
    this.clearHintHighlights();
    this.callbacks.onSelectionChanged([...this.selectedIds]);
    /* NEWCODE */
    // Display enlarged visual of local player's discarded tile at center of buttons
    this.updateLatestDiscardVisual(runtime.vm);
    /* NEWCODE */
    this.callbacks.onLocalPlayerDiscard(runtime.vm.tile_id!);
```

---

#### Change 4: Update visual on initial/bulk discard load
**Location:** In `handleDiscardsSet` around line 9970

**BEFORE:**
```typescript
  private handleDiscardsSet(tiles: GameTileEntityGSDto[]): void {
    this.latestDiscards = tiles;
    if (this.deferClaimVisualUpdate({ type: "discards", payload: tiles })) return;
    this.renderDiscardsSet(tiles);
  }
```

**AFTER:**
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

---

## 4. Key Developer Principles (6-Month Developer Friendly)
1. **Clear and simple logic**: Only 1 string property `latestDiscardTileDataUrl` tracks the tile image.
2. **Zero side-effects on buttons**: `CALL` and `SKIP` buttons retain their exact existing enable/disable rules (`isClaimWindowVisible`).
3. **No breaking changes**: All existing methods and listeners remain intact; previous code is commented out with `OLDCODE` and new additions marked with `NEWCODE`.
