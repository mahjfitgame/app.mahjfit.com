# Before & After Plan: Backend `label_segments` Integration, Mahjfit Fuchsia Hint Card & Action-Based Dismiss

## 1. Context & Requirements

- **Backend Update (`@bfw/api-sdk`):**
  The backend (`api.mahjfit.com`) now includes `label_segments: GameHandSuggestionSegmentOutputDto[]` on `GameHandSuggestionItemOutputDto`:
  ```ts
  export interface GameHandSuggestionSegmentOutputDto {
    text: string;
    suit_index?: number | null; // 1 = White, 2 = Green, 3 = Blue, 0 = Neutral/Flower/Wind/Separator/Note
    matched_suit?: string | null; // "BAM" | "DOT" | "CRAK" | null
    kind: string; // "GROUP" | "FLOWER" | "SEPARATOR" | "NOTE"
  }
  ```
- **User Requirements:**
  1. **Query `label_segments`:** Include `label_segments { text suit_index matched_suit kind }` in `hand_suggestions.suggestions`.
  2. **Mahjfit Fuchsia (`#B92A90`) & Suit Colors:**
     - Always render the hint card and arrow with Mahjfit Fuchsia (`#B92A90`) in both light and dark modes (fixing dark mode `--mat-sys-primary` resolving to pale `#E97BC5`).
     - Render `label_segments` directly when present; fall back to `parseHintLabelSegments(label)` only when `label_segments` is `null` or empty.
     - High-contrast colors on `#B92A90`:
       - `suit_index === 1`: White (`#FFFFFF`)
       - `suit_index === 2`: Bright Mint Green (`#86EFAC`)
       - `suit_index === 3`: Bright Sky Blue (`#7DD3FC`)
       - `suit_index === 0` or `null` (`FLOWER`, `GROUP`): White (`#FFFFFF`)
       - `SEPARATOR` (`OR`, `+`, `=`): Muted White (`tw:text-white/75`)
       - `NOTE` (`(Any 3 suits)`): Smaller Muted White (`tw:text-white/85 tw:text-[11px]`)
  3. **No Tooltip When Hint Is Not Available:**
     - When `suggestions` is empty / hints are disabled, **do not** show any "Hints Not Enabled" warning tooltip. Simply keep the tooltip hidden.
  4. **Persistence & Dismiss Behavior:**
     - **No** auto-dismiss timer, **no** hover-leave close, and **no** dismiss on random clicks on the table felt.
     - **Dismiss only when:**
       - User clicks the Close (`×`) button, OR
       - User cycles the Hint button off (`0 -> 1 -> 2 -> 0`), OR
       - User performs a game/rack action: sort rack tiles, move/reorder rack tiles, pick tile, discard tile, Charleston pass/vote, call/skip/Mahjong claim, joker exchange, or move tiles to exposure.
     - While the hint stays open across opponent turns/server pushes, `hand_suggestions` (`raw_distance`, `highlight_tile_ids`, `needed_tiles`, `label_segments`) updates **in-place** without closing the hint card.
  5. **Keep code simple & beginner-friendly** (easy for a developer with 6 months of experience to read and maintain).

---

## 2. Invariants Followed

1. **Do NOT read or follow `todo/Frontend Development.txt`.**
2. **Do NOT remove existing code**: Wrap replaced blocks in `/* OLDCODE ... OLDCODE */` (or `<!-- OLDCODE ... OLDCODE -->` in HTML) and label new code with `/* NEWCODE ... NEWCODE */` (or `<!-- NEWCODE ... NEWCODE -->`).

---

## 3. Files to Modify

1. `src/app/module/business/game/state/state.ts`
2. `src/app/module/business/game/phaser/scenes/scene.ts`
3. `src/app/module/business/game/phaser/component.ts`
4. `src/app/module/business/game/phaser/template.html`
5. `src/app/module/business/game/phaser/style.scss`

---

## 4. Before & After Code Snippets

---

### File 1: `src/app/module/business/game/state/state.ts`

#### Part A: Import `GameHandSuggestionSegmentOutputDto` (line ~11)

##### BEFORE:
```typescript
/* NEWCODE */
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

##### AFTER:
```typescript
/* OLDCODE
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

---

#### Part B: Remove "Hint Unavailable" Warning Tooltip & Expose `isHintOpen` (lines ~1125–1183)

##### BEFORE:
```typescript
    // Hint cycle mode: 0 = Off, 1 = Show Hand 1, 2 = Show Hand 2
    private readonly _hintCycleMode = signal<number>(0);
    public readonly hint_cycle_mode = this._hintCycleMode.asReadonly();

    // Shows warning tooltip if player clicks bulb in a game without hints enabled
    private readonly _hintUnavailable = signal<boolean>(false);
    public readonly hint_unavailable = this._hintUnavailable.asReadonly();
    private hintUnavailableTimer?: any;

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
            console.warn('[HINT] No hand suggestions available for current game. Personal state:', this.personal());
            this._hintCycleMode.set(0);
            this._hintUnavailable.set(true);
            if (this.hintUnavailableTimer) clearTimeout(this.hintUnavailableTimer);
            this.hintUnavailableTimer = setTimeout(() => {
                this._hintUnavailable.set(false);
            }, 3500);
            return;
        }

        // Hints are available, clear warning and cycle to next hand
        this._hintUnavailable.set(false);
        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
    }

    // Turn off hints (called on 3rd click, or when player picks, discards, or sorts)
    public clearHintMode(): void {
        if (this._hintCycleMode() !== 0) {
            this._hintCycleMode.set(0);
        }
        if (this._hintUnavailable()) {
            this._hintUnavailable.set(false);
        }
    }
```

##### AFTER:
```typescript
    // Hint cycle mode: 0 = Off, 1 = Show Hand 1, 2 = Show Hand 2
    private readonly _hintCycleMode = signal<number>(0);
    public readonly hint_cycle_mode = this._hintCycleMode.asReadonly();

    /* OLDCODE
    // Shows warning tooltip if player clicks bulb in a game without hints enabled
    private readonly _hintUnavailable = signal<boolean>(false);
    public readonly hint_unavailable = this._hintUnavailable.asReadonly();
    private hintUnavailableTimer?: any;
    OLDCODE */
    /* NEWCODE */
    // Explicit toggle state indicating whether a hint hand is currently open
    public readonly isHintOpen = computed<boolean>(() => {
        return this._hintCycleMode() > 0 && this.active_hint_suggestion() !== null;
    });
    /* NEWCODE */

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
        /* OLDCODE
        if (suggestions.length === 0) {
            console.warn('[HINT] No hand suggestions available for current game. Personal state:', this.personal());
            this._hintCycleMode.set(0);
            this._hintUnavailable.set(true);
            if (this.hintUnavailableTimer) clearTimeout(this.hintUnavailableTimer);
            this.hintUnavailableTimer = setTimeout(() => {
                this._hintUnavailable.set(false);
            }, 3500);
            return;
        }

        // Hints are available, clear warning and cycle to next hand
        this._hintUnavailable.set(false);
        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
        OLDCODE */
        /* NEWCODE */
        // When hints are not available, keep hint off and show nothing in tooltip
        if (suggestions.length === 0) {
            this._hintCycleMode.set(0);
            return;
        }

        const totalHands = Math.min(suggestions.length, 2);
        const currentMode = this.hint_cycle_mode();
        const nextMode = (currentMode + 1) % (totalHands + 1);
        this._hintCycleMode.set(nextMode);
        /* NEWCODE */
    }

    // Turn off hints (called on close button, cycling off, or rack/game actions)
    public clearHintMode(): void {
        if (this._hintCycleMode() !== 0) {
            this._hintCycleMode.set(0);
        }
        /* OLDCODE
        if (this._hintUnavailable()) {
            this._hintUnavailable.set(false);
        }
        OLDCODE */
    }
```

---

#### Part C: Add `label_segments` to GraphQL `commonSelectionFields` (lines ~1495–1504)

##### BEFORE:
```typescript
                // Hand suggestions and tile highlights from server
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
```

##### AFTER:
```typescript
                // Hand suggestions and tile highlights from server
                hand_suggestions: {
                    suggestions: {
                        rule_id: true,
                        label: true,
                        raw_distance: true,
                        is_concealed: true,
                        highlight_tile_ids: true,
                        needed_tiles: true,
                        /* NEWCODE */
                        label_segments: {
                            text: true,
                            suit_index: true,
                            matched_suit: true,
                            kind: true,
                        },
                        /* NEWCODE */
                    }
                }
```

> **Note:** Existing `this.clearHintMode()` calls in `state.ts` action publishers (`publishCharlestone`, `publishCharlestoneSecondRoundVote`, `publishPickTile`, `publishDiscardTile`, `publishClaimAction`, `publishReverseCallTile`, `publishJokerExchange`, `publishMoveTilesToExposurePanel`, `publishOderPersonalRackTiles`, `publishMahjongDeclare`) remain intact so sorting, picking, discarding, claiming, moving to exposure, and passing continue dismissing the hint automatically when those actions occur.

---

### File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Dismiss Hint When Moving/Reordering a Rack Tile (line ~3153)

##### BEFORE:
```typescript
  /* NEWCODE */
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    // Flag that player has manually customized their rack layout
    this.hasUserManualRackOrder = true;

    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();
  }
  /* NEWCODE */
```

##### AFTER:
```typescript
  /* OLDCODE
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    // Flag that player has manually customized their rack layout
    this.hasUserManualRackOrder = true;

    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();
  }
  OLDCODE */
  /* NEWCODE */
  private moveRackTileToIndex(tileId: number, targetIndex: number): void {
    // Flag that player has manually customized their rack layout
    this.hasUserManualRackOrder = true;

    this.removeFromRackOrder(tileId);

    const safeIndex = Phaser.Math.Clamp(targetIndex, 0, this.rackOrder.length);
    this.rackOrder.splice(safeIndex, 0, tileId);

    this.reindexRackRuntimeSlots();

    // Dismiss active hint when player moves a rack tile
    this.clearHintHighlights();
  }
  /* NEWCODE */
```

---

### File 3: `src/app/module/business/game/phaser/component.ts`

#### Part A: Import `GameHandSuggestionSegmentOutputDto` (line ~33)

##### BEFORE:
```typescript
/* NEWCODE */
import { BotLevelModeEnum, GameDeadHandReasonEnum, GamePhaseFirstRoundDirectionEnum, GameTileEntity, GameTileEntityGSDto, TileCategoryEnum, GamePlayActionEnum, TileCategoryEnumAddon, TileTypeEnumAddon, GamePhaseEnum, GameRackIDEnumAddon, GamePlayActionEnumAddon, GameTurnStageEnum, GameTileOrderEnumAddon, GameCharlestoneStageEnum } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

##### AFTER:
```typescript
/* OLDCODE
import { BotLevelModeEnum, GameDeadHandReasonEnum, GamePhaseFirstRoundDirectionEnum, GameTileEntity, GameTileEntityGSDto, TileCategoryEnum, GamePlayActionEnum, TileCategoryEnumAddon, TileTypeEnumAddon, GamePhaseEnum, GameRackIDEnumAddon, GamePlayActionEnumAddon, GameTurnStageEnum, GameTileOrderEnumAddon, GameCharlestoneStageEnum } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { BotLevelModeEnum, GameDeadHandReasonEnum, GameHandSuggestionSegmentOutputDto, GamePhaseFirstRoundDirectionEnum, GameTileEntity, GameTileEntityGSDto, TileCategoryEnum, GamePlayActionEnum, TileCategoryEnumAddon, TileTypeEnumAddon, GamePhaseEnum, GameRackIDEnumAddon, GamePlayActionEnumAddon, GameTurnStageEnum, GameTileOrderEnumAddon, GameCharlestoneStageEnum } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

---

#### Part B: Simple `mapBackendHintSegments()` & `OR`-aware `parseHintLabelSegments()` Fallback (lines ~426–535)

##### BEFORE:
```typescript
  private parseHintLabelSegments(label: string): { text: string; cssClass: string }[] {
    if (!label) return [];

    // Separate main hand tile groups from parenthetical notes like (Any 2 suits) or (Concealed)
    const parenMatch = label.match(/^(.*?)\s*(\([^)]+\))\s*$/);
    ...
```

##### AFTER:
```typescript
  /* NEWCODE */
  /**
   * Maps backend `label_segments` to high-contrast Tailwind text classes
   * designed for the Mahjfit Fuchsia (#B92A90) tooltip background.
   */
  private mapBackendHintSegments(
    backendSegments: readonly GameHandSuggestionSegmentOutputDto[],
  ): { text: string; cssClass: string }[] {
    const result: { text: string; cssClass: string }[] = [];

    for (const seg of backendSegments) {
      if (!seg || !seg.text) continue;

      const kind = (seg.kind || "GROUP").toUpperCase();

      if (kind === "NOTE") {
        result.push({ text: seg.text, cssClass: "tw:text-white/85 tw:text-[11px] tw:font-normal" });
        continue;
      }

      if (kind === "SEPARATOR") {
        result.push({ text: seg.text, cssClass: "tw:text-white/75 tw:font-semibold" });
        continue;
      }

      if (kind === "FLOWER") {
        result.push({ text: seg.text, cssClass: "tw:text-white tw:font-bold" });
        continue;
      }

      // Suit colors for tile groups: Suit 1 = White, Suit 2 = Mint Green, Suit 3 = Sky Blue
      if (seg.suit_index === 2) {
        result.push({ text: seg.text, cssClass: "tw:text-[#86EFAC] tw:font-bold" });
      } else if (seg.suit_index === 3) {
        result.push({ text: seg.text, cssClass: "tw:text-[#7DD3FC] tw:font-bold" });
      } else {
        // suit_index === 1, 0, or null -> White
        result.push({ text: seg.text, cssClass: "tw:text-white tw:font-bold" });
      }
    }

    return result;
  }
  /* NEWCODE */
```
*(In `parseHintLabelSegments(label)`: wrap the existing implementation in `OLDCODE`/`NEWCODE` with a simple `OR`-connector split so fallback hands with `OR` also color both halves properly; and update `tw:text-green-300` -> `tw:text-[#86EFAC]` and `tw:text-sky-300` -> `tw:text-[#7DD3FC]` to match the backend mapper.)*

---

#### Part C: Update `hintTooltipOverlay()`, `onHintTooltipClick()`, `onCloseHintTooltip()`, and `effect()` (lines ~548–767 and ~1737–1748)

##### BEFORE:
```typescript
    // If hints are not enabled for this game session, show helpful guidance
    if (this.gameState.hint_unavailable()) {
      const pos = getDynamicPosition();
      return {
        visible: true,
        x: pos.x,
        y: pos.y,
        right: pos.right,
        arrowLeft: pos.arrowLeft,
        arrowRight: pos.arrowRight,
        align: pos.align,
        placement: pos.placement,
        label: "Hints Not Enabled",
        segments: [{ text: "Hints Not Enabled", cssClass: "tw:text-white tw:font-bold" }],
        distanceText: "Start a new Bot game to enable hints",
        isReady: false,
        isWarning: true,
      };
    }

    const mode = this.gameState.hint_cycle_mode();
    const suggestion = this.gameState.active_hint_suggestion();
    ...
    const rawLabel = suggestion.label || `Hand #${mode}`;
    const segments = this.parseHintLabelSegments(rawLabel);
```

##### AFTER:
```typescript
    /* OLDCODE
    // If hints are not enabled for this game session, show helpful guidance
    if (this.gameState.hint_unavailable()) {
      const pos = getDynamicPosition();
      return {
        visible: true,
        x: pos.x,
        y: pos.y,
        right: pos.right,
        arrowLeft: pos.arrowLeft,
        arrowRight: pos.arrowRight,
        align: pos.align,
        placement: pos.placement,
        label: "Hints Not Enabled",
        segments: [{ text: "Hints Not Enabled", cssClass: "tw:text-white tw:font-bold" }],
        distanceText: "Start a new Bot game to enable hints",
        isReady: false,
        isWarning: true,
      };
    }
    OLDCODE */

    const mode = this.gameState.hint_cycle_mode();
    const suggestion = this.gameState.active_hint_suggestion();
    ...
    /* OLDCODE
    const rawLabel = suggestion.label || `Hand #${mode}`;
    const segments = this.parseHintLabelSegments(rawLabel);
    OLDCODE */
    /* NEWCODE */
    const rawLabel = suggestion.label || `Hand #${mode}`;
    const hasBackendSegments =
      Array.isArray(suggestion.label_segments) && suggestion.label_segments.length > 0;
    const segments = hasBackendSegments
      ? this.mapBackendHintSegments(suggestion.label_segments!)
      : this.parseHintLabelSegments(rawLabel);
    /* NEWCODE */
```

And for `onHintTooltipClick()` and `effect()` (lines ~742–758 and ~1737–1748):

##### BEFORE:
```typescript
  onHintTooltipClick(): void {
    if (this.gameState.hint_unavailable()) {
      this.gameState.clearHintMode();
      this.hideHintTooltip();
      return;
    }
    this.gameState.cycleHintMode();
    if (this.gameState.hint_cycle_mode() === 0) {
      this.hideHintTooltip();
    }
    this.tableScene?.updateRackTileHighlights();
  }
```
```typescript
    effect(() => {
      const mode = this.gameState.hint_cycle_mode();
      const unavailable = this.gameState.hint_unavailable();
      const ids = this.gameState.active_highlight_tile_ids();
      if (mode > 0 || unavailable) {
        this.showHintTooltip();
      } else {
        this.hideHintTooltip();
      }
      if (!this.phaser || !this.sceneReady() || !this.tableScene) return;
      this.tableScene.updateRackTileHighlights();
    });
```

##### AFTER:
```typescript
  /* OLDCODE
  onHintTooltipClick(): void {
    if (this.gameState.hint_unavailable()) {
      this.gameState.clearHintMode();
      this.hideHintTooltip();
      return;
    }
    this.gameState.cycleHintMode();
    if (this.gameState.hint_cycle_mode() === 0) {
      this.hideHintTooltip();
    }
    this.tableScene?.updateRackTileHighlights();
  }
  OLDCODE */
  /* NEWCODE */
  onHintTooltipClick(): void {
    this.gameState.cycleHintMode();
    if (!this.gameState.isHintOpen()) {
      this.hideHintTooltip();
    }
    this.tableScene?.updateRackTileHighlights();
  }
  /* NEWCODE */
```
```typescript
    /* OLDCODE
    effect(() => {
      const mode = this.gameState.hint_cycle_mode();
      const unavailable = this.gameState.hint_unavailable();
      const ids = this.gameState.active_highlight_tile_ids();
      if (mode > 0 || unavailable) {
        this.showHintTooltip();
      } else {
        this.hideHintTooltip();
      }
      if (!this.phaser || !this.sceneReady() || !this.tableScene) return;
      this.tableScene.updateRackTileHighlights();
    });
    OLDCODE */
    /* NEWCODE */
    effect(() => {
      const isOpen = this.gameState.isHintOpen();
      const _ids = this.gameState.active_highlight_tile_ids();
      if (isOpen) {
        this.showHintTooltip();
      } else {
        this.hideHintTooltip();
      }
      if (!this.phaser || !this.sceneReady() || !this.tableScene) return;
      this.tableScene.updateRackTileHighlights();
    });
    /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/template.html`

#### Use Mahjfit Fuchsia `#B92A90` Background Regardless of Light/Dark Mode (line ~685)

##### BEFORE:
```html
<!-- Reusable Tailwind styling with theme primary (#B92A90) and NMJL suit colors -->
<div class="hint-callout-tooltip tw:absolute tw:flex tw:items-center tw:gap-2 tw:bg-primary tw:text-white tw:px-3 tw:py-1.5 tw:rounded-lg tw:shadow-lg tw:border tw:border-white/20 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:select-none tw:z-300 tw:cursor-pointer tw:pointer-events-auto tw:max-w-[calc(100vw-32px)]"
```

##### AFTER:
```html
<!-- OLDCODE
<div class="hint-callout-tooltip tw:absolute tw:flex tw:items-center tw:gap-2 tw:bg-primary tw:text-white tw:px-3 tw:py-1.5 tw:rounded-lg tw:shadow-lg tw:border tw:border-white/20 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:select-none tw:z-300 tw:cursor-pointer tw:pointer-events-auto tw:max-w-[calc(100vw-32px)]"
OLDCODE -->
<!-- NEWCODE -->
<!-- Mahjfit Fuchsia (#B92A90) background kept consistent across light and dark modes -->
<div class="hint-callout-tooltip tw:absolute tw:flex tw:items-center tw:gap-2 tw:bg-[#B92A90] tw:text-white tw:px-3 tw:py-1.5 tw:rounded-lg tw:shadow-lg tw:border tw:border-white/20 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:select-none tw:z-300 tw:cursor-pointer tw:pointer-events-auto tw:max-w-[calc(100vw-32px)]"
<!-- NEWCODE -->
```

---

### File 5: `src/app/module/business/game/phaser/style.scss`

#### Match Callout Arrow Border Color to Mahjfit Fuchsia (`#B92A90`) (lines ~2283, 2300, 2315)

##### BEFORE:
```scss
  // When placed on bottom side of the bulb icon:
  &--bottom {
    ...
    .hint-callout-arrow {
      top: -6px;
      bottom: auto;
      border-top: none;
      border-bottom: 6px solid var(--mat-sys-primary);
    }
  }

  // When placed on top side of the bulb icon:
  &--top {
    ...
    .hint-callout-arrow {
      bottom: -6px;
      top: auto;
      border-top: 6px solid var(--mat-sys-primary);
      border-bottom: none;
    }
  }

  // Arrow triangle pointing to bulb icon
  .hint-callout-arrow {
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    border-top: 6px solid var(--mat-sys-primary);
    border-bottom: none;
  }
```

##### AFTER:
```scss
  // When placed on bottom side of the bulb icon:
  &--bottom {
    ...
    .hint-callout-arrow {
      top: -6px;
      bottom: auto;
      border-top: none;
      /* OLDCODE
      border-bottom: 6px solid var(--mat-sys-primary);
      OLDCODE */
      /* NEWCODE */
      border-bottom: 6px solid #B92A90;
      /* NEWCODE */
    }
  }

  // When placed on top side of the bulb icon:
  &--top {
    ...
    .hint-callout-arrow {
      bottom: -6px;
      top: auto;
      /* OLDCODE
      border-top: 6px solid var(--mat-sys-primary);
      OLDCODE */
      /* NEWCODE */
      border-top: 6px solid #B92A90;
      /* NEWCODE */
      border-bottom: none;
    }
  }

  // Arrow triangle pointing to bulb icon
  .hint-callout-arrow {
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    /* OLDCODE
    border-top: 6px solid var(--mat-sys-primary);
    OLDCODE */
    /* NEWCODE */
    border-top: 6px solid #B92A90;
    /* NEWCODE */
    border-bottom: none;
  }
```

---

## 5. Verification Plan (Once Approved)
1. Apply edits to the 5 files above using `OLDCODE` / `NEWCODE` comments.
2. Run `npx tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
3. Verify in-game:
   - Hint shows `label_segments` colors on `#B92A90` (Mahjfit Fuchsia) in both light and dark modes (e.g., `11 33` white, `111 333` mint green, `5555` sky blue, `OR` muted white).
   - No tooltip appears when hints are disabled (`suggestions` empty).
   - Hint stays open while idle or clicking empty table space, updates in-place across opponent turns, and dismisses when clicking `×`, cycling off, sorting, moving a rack tile, picking, or discarding.
