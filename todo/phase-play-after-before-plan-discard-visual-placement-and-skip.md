# Phase Play - Before & After Plan: Discard Visual Placement & Skip Flow

## 1. Goal & Context
1. **Disappear upon Successful Placement**: When any player (local player or opponent) discards a tile, the enlarged visual appears at the center of the action buttons. When the tile completes its flight animation and is successfully placed into the discard area, the visual should disappear (if no claim window is pending for the user).
2. **Disappear immediately on SKIP**: When a tile is claimable and the user clicks the **SKIP** button, the enlarged discarded tile visual must become invisible immediately.

---

## 2. Root Cause & Solution Analysis
1. **Placement Timing**:
   - For opponent discards (`processOpponentDiscard`), the tile flight completes after `flightDuration = this.animationDuration`. In the completion timeout, if no claim window is active (`!this.stateManager.isClaimWindowVisible`), clear `setLatestDiscardTile(undefined)`.
   - For local player discards (`handleLocalPlayerDiscard`), the tile drop completes after `duration`. In the completion timeout, clear `setLatestDiscardTile(undefined)`.
2. **Skip Click & Claim Hide**:
   - In `scene.ts`, handle `ui:skip-clicked` by calling `this.uiLayoutManager.setLatestDiscardTile(undefined)`.
   - In `scene.ts`, in `hideClaimWindow`, call `this.uiLayoutManager.setLatestDiscardTile(undefined)`.
   - In `ui.ts`, in `updateClaimWindow(show, dataUrl)`, when `show` is `false`, clear `this.latestDiscardTileDataUrl = undefined`.

---

## 3. Affected Files
1. `src/app/module/business/game/phaser/layout/ui.ts`
2. `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/layout/ui.ts`

#### Change 1: Clear `latestDiscardTileDataUrl` when claim window closes
**Location:** `updateClaimWindow` (around line 2771)

**BEFORE:**
```typescript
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

**AFTER:**
```typescript
  /* OLDCODE
  updateClaimWindow(show: boolean, dataUrl?: string): void {
    this.isClaimWindowVisible = show;
    this.claimTileDataUrl = dataUrl;
    if (dataUrl) {
      this.latestDiscardTileDataUrl = dataUrl;
    }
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
    } else if (!show) {
      this.latestDiscardTileDataUrl = undefined;
    }
    this.publishClaimPanel();
    this.publishInstructionPanel();
  }
  /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change 1: Clear visual when `ui:skip-clicked` fires
**Location:** Around line 1025

**BEFORE:**
```typescript
    this.game.events.on("ui:skip-clicked", () => this.playSfx("skip"), this);
```

**AFTER:**
```typescript
    /* OLDCODE
    this.game.events.on("ui:skip-clicked", () => this.playSfx("skip"), this);
    OLDCODE */
    /* NEWCODE */
    this.game.events.on("ui:skip-clicked", () => {
      this.playSfx("skip");
      // Hide discarded tile visual immediately when skip is clicked
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, this);
    /* NEWCODE */
```

---

#### Change 2: Clear visual in `hideClaimWindow`
**Location:** `hideClaimWindow` (around line 5035)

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
  /* OLDCODE
  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private hideClaimWindow(): void {
    this.uiLayoutManager.updateClaimWindow(false);
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */
```

---

#### Change 3: Clear visual when opponent tile finishes landing in discard grid
**Location:** `processOpponentDiscard` (around line 10006)

**BEFORE:**
```typescript
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
    }, flightDuration);
```

**AFTER:**
```typescript
    /* OLDCODE
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
    }, flightDuration);
    OLDCODE */
    /* NEWCODE */
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear if no claim window is active
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
    }, flightDuration);
    /* NEWCODE */
```

---

#### Change 4: Clear visual when local player tile finishes landing in discard grid
**Location:** `handleLocalPlayerDiscard` (around line 11106)

**BEFORE:**
```typescript
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);
```

**AFTER:**
```typescript
    /* OLDCODE
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
    }, duration);
    OLDCODE */
    /* NEWCODE */
    setTimeout(() => {
      this.layoutRackTiles(true);
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, duration);
    /* NEWCODE */
```
