# Before & After Plan: Hand Suggestions and Tile Highlighting

## 1. Feature Overview & How It Works

This feature gives the player hints in bot/training games by clicking the **Hint (bulb)** icon:

- **1st Click:** Shows **Hand #1** (the best winning hand).
  - The tiles in the player's rack that belong to this hand turn **soft yellow**.
  - A small dark popup box (tooltip) appears above the bulb icon showing the hand name (for example, `"Consecutive #2"`) and how many tiles are left to win.
- **2nd Click:** Shows **Hand #2** (the second best alternative hand).
  - The tiles in the rack update to highlight Hand #2.
  - The popup box updates with Hand #2's name.
- **3rd Click:** **Turns off hints.**
  - All tiles return to normal white color.
  - The popup box disappears.
- **4th Click:** Cycles back to Hand #1 (`0 -> 1 -> 2 -> 0 -> 1 -> 2`).

If the player draws a tile, discards a tile, or passes tiles in Charleston while a hint is active, the highlights and popup automatically update with fresh data from the server.

---

## 2. Files to Modify

1. `src/app/module/business/game/state/state.ts`
   - Ask the server for `hand_suggestions` in GraphQL.
   - Add a counter signal (`0 = off`, `1 = hand 1`, `2 = hand 2`) and a helper to cycle between them.
   - Expose the current highlighted tile IDs.

2. `src/app/module/business/game/phaser/layout/ui.ts`
   - Add a small helper function to get the exact screen position of the bulb icon so the popup box knows where to appear.

3. `src/app/module/business/game/phaser/scenes/scene.ts`
   - When the bulb icon is clicked, cycle the hint mode and play the sound.
   - Color highlighted tiles in soft yellow (`0xfff08a`) and unhighlighted tiles in normal white.
   - Re-check highlights when rack tiles change.

4. `src/app/module/business/game/phaser/component.ts`
   - Compute the popup box data (position, hand name, and tiles left).
   - Let the user click the popup box to cycle to the next hand.

5. `src/app/module/business/game/phaser/template.html`
   - Add the popup box HTML element right above the bulb icon.

6. `src/app/module/business/game/phaser/style.scss`
   - Add simple CSS styling for the dark popup box and its downward pointing arrow.

---

## 3. Detailed Before & After Code Snippets

---

### File 1: `src/app/module/business/game/state/state.ts`

#### Part A: Add `hand_suggestions` to GraphQL selection (around lines 1351–1358)

##### BEFORE:
```typescript
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true
            },
```

##### AFTER:
```typescript
            /* OLDCODE
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true
            },
            OLDCODE */
            /* NEWCODE */
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true,
                // Ask backend for hand suggestions and tile highlights
                hand_suggestions: {
                    suggestions: {
                        rule_id: true,
                        label: true,
                        raw_distance: true,
                        is_concealed: true,
                        highlight_tile_ids: true,
                        needed_tiles: true,
                    }
                }
            },
            /* NEWCODE */
```

---

#### Part B: Add Hint Signals and Helper (around lines 1056–1070)

##### BEFORE:
```typescript
    public readonly personal_seat_rack_second_exposures_meld = computed<GameRackExposuresMeldEntityGSDto[]>(() => {
        const personal = this.personal();
        const seats = personal?.seats;
        if (!seats) return [];
        const firstSeat = Object.values(seats)[0];
        const racks = firstSeat?.racks;
        if (!racks) return [];
        const secondRack = racks[GameRackIDEnumAddon.RACK_SECOND];
        return secondRack?.exposures?.meld ?? [];
    });
```

##### AFTER:
```typescript
    public readonly personal_seat_rack_second_exposures_meld = computed<GameRackExposuresMeldEntityGSDto[]>(() => {
        const personal = this.personal();
        const seats = personal?.seats;
        if (!seats) return [];
        const firstSeat = Object.values(seats)[0];
        const racks = firstSeat?.racks;
        if (!racks) return [];
        const secondRack = racks[GameRackIDEnumAddon.RACK_SECOND];
        return secondRack?.exposures?.meld ?? [];
    });

    /* NEWCODE */
    // Raw hand suggestions list received from backend
    public readonly personal_hand_suggestions = computed<GameHandSuggestionsOutputDto | null>(() => {
        return this.personal()?.hand_suggestions ?? null;
    });

    // Hint cycle mode: 0 = Off, 1 = Show Hand 1, 2 = Show Hand 2
    private readonly _hintCycleMode = signal<number>(0);
    public readonly hint_cycle_mode = this._hintCycleMode.asReadonly();

    // The currently active hand suggestion based on click count
    public readonly active_hint_suggestion = computed<GameHandSuggestionItemOutputDto | null>(() => {
        const mode = this.hint_cycle_mode();
        if (mode === 0) return null;

        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        if (suggestions.length === 0) return null;

        // Mode 1 picks index 0 (best hand), Mode 2 picks index 1 (alternative hand)
        const targetIndex = mode - 1;
        return suggestions[targetIndex] ?? suggestions[0] ?? null;
    });

    // List of tile IDs in the rack that should be highlighted in yellow
    public readonly active_highlight_tile_ids = computed<number[]>(() => {
        return this.active_hint_suggestion()?.highlight_tile_ids ?? [];
    });

    // Switch to next hint on click: 0 -> 1 -> 2 -> 0
    public cycleHintMode(): void {
        const suggestions = this.personal_hand_suggestions()?.suggestions ?? [];
        if (suggestions.length === 0) {
            this._hintCycleMode.set(0);
            return;
        }

        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
    }

    // Turn off hints
    public clearHintMode(): void {
        this._hintCycleMode.set(0);
    }
    /* NEWCODE */
```

---

#### Part C: Enable Hints When Creating Bot Game (in `createGame`, around line 1471)

##### BEFORE:
```typescript
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.PUBLIC,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
            }
```

##### AFTER:
```typescript
            /* OLDCODE
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.PUBLIC,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
            }
            OLDCODE */
            /* NEWCODE */
            // Enable hints by sending a timestamp and setting bot mode
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.ONLY_BOT,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
                hint: new Date().toISOString() as any, // Send timestamp to turn on hints
            }
            /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/layout/ui.ts`

#### Helper to get screen position of bulb icon (around line 3420)

##### BEFORE:
```typescript
    const action = this.hudActions.find((item) => item.key === this.activeHudDropdown);
    const button = this.hudActionButtons.find(
      (item) => item.key === this.activeHudDropdown,
    );
```

##### AFTER:
```typescript
    const action = this.hudActions.find((item) => item.key === this.activeHudDropdown);
    const button = this.hudActionButtons.find(
      (item) => item.key === this.activeHudDropdown,
    );

    /* NEWCODE */
  // Returns screen coordinates of the bulb icon for popup positioning
  getHintButtonPosition(): { x: number; y: number; width: number; height: number } | null {
    const hintButton = this.hudActionButtons.find((btn) => btn.key === "hint");
    if (!hintButton || !hintButton.image || !this.hudActionsContainer) return null;

    const containerX = this.hudActionsContainer.x;
    const containerY = this.hudActionsContainer.y;
    const buttonX = containerX + hintButton.image.x;
    const buttonY = containerY + hintButton.image.y;
    const size = hintButton.image.displayWidth || 40;

    return {
      x: buttonX,
      y: buttonY,
      width: size,
      height: size,
    };
  }
  /* NEWCODE */
```

---

### File 3: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Part A: Connect the Bulb icon click (lines 1226–1232)

##### BEFORE:
```typescript
    /* NEWCODE */
    if (action === "hint") {
      this.playSfx("hint");
      // TODO: connect hint engine.
      return;
    }
    /* NEWCODE */
```

##### AFTER:
```typescript
    /* OLDCODE
    if (action === "hint") {
      this.playSfx("hint");
      // TODO: connect hint engine.
      return;
    }
    OLDCODE */
    /* NEWCODE */
    if (action === "hint") {
      // 1. Play hint sound
      this.playSfx("hint");

      // 2. Cycle hint: 0 (Off) -> 1 (Hand 1) -> 2 (Hand 2) -> 0 (Off)
      this.gameService.state.cycleHintMode();

      // 3. Update yellow highlights on tiles
      this.updateRackTileHighlights();
      return;
    }
    /* NEWCODE */
```

---

#### Part B: Add `updateRackTileHighlights()` and Hook Rack Updates (around line 10310)

##### BEFORE:
```typescript
      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );
```

##### AFTER:
```typescript
      this.animationManager.layoutRackTile(
        runtime.image,
        tileWidth,
        tileHeight,
        targetX,
        targetY,
        animate,
      );

      /* NEWCODE */
      // Re-apply highlight color after laying out tiles
      this.updateRackTileHighlights();
      /* NEWCODE */
```

```typescript
  /* NEWCODE */
  // Highlights winning hand tiles in soft yellow, or resets them to normal white
  public updateRackTileHighlights(): void {
    const highlightIds = this.gameService.state.active_highlight_tile_ids();
    const isHintActive = this.gameService.state.hint_cycle_mode() > 0;

    for (const [id, runtime] of this.tileMap.entries()) {
      if (runtime.zone !== "rack") continue;

      // Do not overwrite selected tile color if the user lifted it to play/pass
      if (runtime.selected) continue;

      const numId = Number(id);
      if (isHintActive && highlightIds.includes(numId)) {
        // Soft yellow tint on matching tiles (matches reference site)
        runtime.image.setTint(0xfff08a);
      } else {
        // Normal clean white tile
        runtime.image.clearTint();
      }
    }
  }

  // Returns position of bulb icon for the popup box
  public getHintButtonPosition(): { x: number; y: number; width: number; height: number } | null {
    return this.uiLayoutManager?.getHintButtonPosition() ?? null;
  }
  /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/component.ts`

#### Computed state for the popup tooltip box

##### BEFORE:
```typescript
  readonly mahjongGameOver = computed(() => {
    return this.service.state.play_finished_reason() === GameFinishedReasonEnum.MAHJONG;
  });
```

##### AFTER:
```typescript
  readonly mahjongGameOver = computed(() => {
    return this.service.state.play_finished_reason() === GameFinishedReasonEnum.MAHJONG;
  });

  /* NEWCODE */
  // Controls the small dark popup box that sits above the bulb icon
  readonly hintTooltipOverlay = computed(() => {
    const mode = this.service.state.hint_cycle_mode();
    const suggestion = this.service.state.active_hint_suggestion();

    // If hint is turned off or no suggestion exists, hide the popup
    if (mode === 0 || !suggestion) {
      return { visible: false, x: 0, y: 0, label: "", distanceText: "", isReady: false };
    }

    // Get position of the bulb icon from the scene
    const btnPos = this.tableScene?.getHintButtonPosition();
    const posX = btnPos ? btnPos.x : window.innerWidth - 120;
    const posY = btnPos ? btnPos.y - btnPos.height / 2 - 12 : 60;

    // Build simple distance text like "1 tile away" or "MAHJONG READY"
    const dist = suggestion.raw_distance ?? 0;
    const distanceText = dist === 0 ? "MAHJONG READY" : dist === 1 ? "1 tile away" : `${dist} tiles away`;

    return {
      visible: true,
      x: Math.round(posX),
      y: Math.round(posY),
      label: suggestion.label || `Hand #${mode}`,
      distanceText,
      isReady: dist === 0,
    };
  });

  // Clicking the popup box cycles to the next hand or closes it
  onHintTooltipClick(): void {
    this.service.state.cycleHintMode();
    this.tableScene?.updateRackTileHighlights();
  }
  /* NEWCODE */
```

---

### File 5: `src/app/module/business/game/phaser/template.html`

#### Add the tooltip box right before the closing tags (around line 620)

##### BEFORE:
```html
@if (wallGameOver()) {
@if (discardAreaRect(); as discardArea) {
@if (isResultPopupHidden()) {
<div class="result-banner" [style.left.px]="discardArea.x" [style.top.px]="discardArea.y"
  [style.width.px]="discardArea.width" [style.height.px]="discardArea.height">
...
</div>
}
}
}
```

##### AFTER:
```html
@if (wallGameOver()) {
@if (discardAreaRect(); as discardArea) {
@if (isResultPopupHidden()) {
<div class="result-banner" [style.left.px]="discardArea.x" [style.top.px]="discardArea.y"
  [style.width.px]="discardArea.width" [style.height.px]="discardArea.height">
...
</div>
}
}
}

<!-- NEWCODE -->
<!-- Hint Popup Tooltip above Bulb Icon -->
@if (hintTooltipOverlay(); as hint) {
  @if (hint.visible) {
    <div class="hint-callout-tooltip"
         [style.left.px]="hint.x"
         [style.top.px]="hint.y"
         (pointerdown)="$event.stopPropagation(); onHintTooltipClick()">
      <div class="hint-callout-content">
        <span class="hint-callout-title">{{ hint.label }}</span>
        <span class="hint-callout-badge" [class.hint-callout-badge--ready]="hint.isReady">
          {{ hint.distanceText }}
        </span>
      </div>
      <!-- Downward arrow pointing directly to the bulb icon -->
      <div class="hint-callout-arrow"></div>
    </div>
  }
}
<!-- NEWCODE -->
```

---

### File 6: `src/app/module/business/game/phaser/style.scss`

#### Add styling for the dark callout tooltip box

##### BEFORE:
*(End of file)*

##### AFTER:
```scss
/* NEWCODE */
// Hint popup callout box (matches reference design)
.hint-callout-tooltip {
  position: absolute;
  transform: translate(-50%, -100%);
  background-color: #1a1a1a;
  color: #ffffff;
  padding: 6px 12px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  z-index: 300;
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  white-space: nowrap;

  .hint-callout-content {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .hint-callout-title {
    color: #ffffff;
    font-weight: 600;
  }

  .hint-callout-badge {
    background: #333333;
    color: #ffd54f;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;

    &--ready {
      background: #2e7d32;
      color: #ffffff;
    }
  }

  // Downward triangle pointing to the bulb
  .hint-callout-arrow {
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    border-top: 6px solid #1a1a1a;
  }
}
/* NEWCODE */
```

---

## 4. Summary & Verification Steps

1. **Click 1:** Tap the bulb icon $\rightarrow$ Hand 1 tiles highlight in soft yellow, and tooltip shows `[Hand Name] [X tiles away]` above the bulb.
2. **Click 2:** Tap the bulb icon $\rightarrow$ Hand 2 tiles highlight in soft yellow, and tooltip shows Hand 2.
3. **Click 3:** Tap the bulb icon $\rightarrow$ All highlights clear, tiles return to normal white, and tooltip disappears.
4. **Drawing/Discarding:** With hint open, draw or discard a tile $\rightarrow$ Highlights update automatically with fresh calculations from backend WebSocket.
