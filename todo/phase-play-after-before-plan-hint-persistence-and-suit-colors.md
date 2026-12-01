# Upgraded Before & After Plan: Hint Persistence and Suit Colors with Reusable Tailwind & Theme Classes

## 1. Plan Overview & Architectural Shift

The user requested:
> *Is it required that much custom CSS as we are using Tailwind and we have setup theme? Can we use the reusable CSS classes and properties instead of creating new styles?*

### Upgraded Approach:
Instead of adding tens of lines of custom SCSS in `style.scss`, we leverage:
1. **Existing Tailwind v4 Theme Tokens (`tw:` prefix):**
   - `tw:bg-primary`: Automatically uses `var(--mat-sys-primary)` = **Mahjfit Fuchsia (`#B92A90`)**.
   - `tw:text-on-primary` / `tw:text-white`: Pure white for Suit 1.
   - `tw:text-green-300`: High-contrast green for Suit 2.
   - `tw:text-sky-300`: High-contrast blue for Suit 3.
   - `tw:text-white/80`: Muted text for parenthetical descriptions like `(Any 2 suits)`.
2. **Reusable Tailwind Utility Classes:**
   - Tooltip shell: `tw:absolute tw:flex tw:items-center tw:gap-2 tw:bg-primary tw:text-white tw:px-3 tw:py-1.5 tw:rounded-lg tw:shadow-lg tw:border tw:border-white/20 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:select-none tw:z-300 tw:cursor-pointer tw:pointer-events-auto`
   - Distance badge: `tw:shrink-0 tw:bg-black/30 tw:border tw:border-white/20 tw:text-white tw:px-1.5 tw:py-0.5 tw:rounded tw:text-[11px] tw:font-bold`
     - Ready state: `tw:bg-green-600`
     - Warning state: `tw:bg-red-600`
   - Close button (`×`): `tw:bg-transparent tw:border-0 tw:text-white/70 hover:tw:text-white hover:tw:bg-white/20 tw:rounded tw:px-1 tw:py-0.5 tw:text-sm tw:leading-none tw:cursor-pointer tw:transition-colors`
3. **Minimal SCSS:**
   - Only retain the dynamic transform classes for screen-edge alignment (`&--align-right`, `&--align-left`, `&--top`, `&--bottom`) and the tiny 6px arrow triangle that points to the Phaser bulb coordinates.
   - All visual colors, padding, borders, typography, badges, and button styles are handled via reusable Tailwind utilities.

---

## 2. Files to Modify

1. `src/app/module/business/game/phaser/component.ts`:
   - Remove 4.5s auto-dismiss timer so hints remain until clicked off.
   - Add `parseHintLabelSegments()` helper to return tokens with Tailwind color classes (`tw:text-white`, `tw:text-green-300`, `tw:text-sky-300`, `tw:text-white/80`).
   - Add `onCloseHintTooltip()` handler.

2. `src/app/module/business/game/phaser/template.html`:
   - Replace custom classes on the tooltip elements with Tailwind `tw:` utility classes and theme tokens (`tw:bg-primary`, `tw:text-white`, etc.).
   - Render colored suit segments dynamically.
   - Add reusable Tailwind-styled `×` close button.

3. `src/app/module/business/game/phaser/style.scss`:
   - Strip out redundant custom rules (badge, title, close button, padding, colors) and keep only the placement transforms and arrow positioning.
   - Remove mobile `pointer-events: none !important` so touch dismiss works on mobile.

---

## 3. Detailed Before & After Code Snippets

---

### File 1: `src/app/module/business/game/phaser/component.ts`

#### Part A: Remove Auto-Dismiss Timer & Add Tailwind-Powered Label Segmenter (lines ~384–408)

##### BEFORE:
```typescript
  /* NEWCODE */
  // Controls auto-dismissal of the hand suggestion tooltip after some time (4.5s)
  readonly isHintTooltipVisible = signal<boolean>(false);
  private hintTooltipDismissTimer?: any;

  private startHintTooltipDismissTimer(): void {
    if (this.hintTooltipDismissTimer !== undefined) {
      clearTimeout(this.hintTooltipDismissTimer);
      this.hintTooltipDismissTimer = undefined;
    }
    this.isHintTooltipVisible.set(true);
    this.hintTooltipDismissTimer = setTimeout(() => {
      this.isHintTooltipVisible.set(false);
      this.hintTooltipDismissTimer = undefined;
    }, 4500);
  }

  private clearHintTooltipDismissTimer(): void {
    if (this.hintTooltipDismissTimer !== undefined) {
      clearTimeout(this.hintTooltipDismissTimer);
      this.hintTooltipDismissTimer = undefined;
    }
    this.isHintTooltipVisible.set(false);
  }
  /* NEWCODE */
```

##### AFTER:
```typescript
  /* OLDCODE
  // Controls auto-dismissal of the hand suggestion tooltip after some time (4.5s)
  readonly isHintTooltipVisible = signal<boolean>(false);
  private hintTooltipDismissTimer?: any;

  private startHintTooltipDismissTimer(): void {
    if (this.hintTooltipDismissTimer !== undefined) {
      clearTimeout(this.hintTooltipDismissTimer);
      this.hintTooltipDismissTimer = undefined;
    }
    this.isHintTooltipVisible.set(true);
    this.hintTooltipDismissTimer = setTimeout(() => {
      this.isHintTooltipVisible.set(false);
      this.hintTooltipDismissTimer = undefined;
    }, 4500);
  }

  private clearHintTooltipDismissTimer(): void {
    if (this.hintTooltipDismissTimer !== undefined) {
      clearTimeout(this.hintTooltipDismissTimer);
      this.hintTooltipDismissTimer = undefined;
    }
    this.isHintTooltipVisible.set(false);
  }
  OLDCODE */
  /* NEWCODE */
  // Controls visibility of the hint tooltip (stays open until clicked off)
  readonly isHintTooltipVisible = signal<boolean>(false);

  private showHintTooltip(): void {
    this.isHintTooltipVisible.set(true);
  }

  private hideHintTooltip(): void {
    this.isHintTooltipVisible.set(false);
  }

  /**
   * Tokenizes NMJL hand label into colored suit segments using reusable Tailwind text utility classes:
   * - Suit 1: tw:text-white (White)
   * - Suit 2: tw:text-green-300 (Green)
   * - Suit 3: tw:text-sky-300 (Blue)
   * - Notes / Parentheses: tw:text-white/80 (Muted)
   */
  private parseHintLabelSegments(label: string): { text: string; cssClass: string }[] {
    if (!label) return [];

    // Separate main hand tile groups from parenthetical notes like (Any 2 suits) or (Concealed)
    const parenMatch = label.match(/^(.*?)\s*(\([^)]+\))\s*$/);
    const mainText = parenMatch ? parenMatch[1].trim() : label.trim();
    const parenText = parenMatch ? parenMatch[2].trim() : '';

    // Determine suit count from parenthetical description
    let suitCount = 1;
    const lowerParen = parenText.toLowerCase();
    if (lowerParen.includes('3 suits') || lowerParen.includes('three suits')) {
      suitCount = 3;
    } else if (lowerParen.includes('2 suits') || lowerParen.includes('two suits')) {
      suitCount = 2;
    } else if (lowerParen.includes('1 suit') || lowerParen.includes('one suit')) {
      suitCount = 1;
    }

    const tokens = mainText.split(/\s+/).filter(Boolean);
    const segments: { text: string; cssClass: string }[] = [];

    // Separate flower tokens (F, FF, FFF, FFFF) from number/dragon groups
    const flowerTokens: string[] = [];
    const nonFlowerTokens: string[] = [];
    for (const t of tokens) {
      if (/^F+$/i.test(t)) {
        flowerTokens.push(t);
      } else {
        nonFlowerTokens.push(t);
      }
    }

    // Flowers are rendered in Suit 1 (White)
    if (flowerTokens.length > 0) {
      segments.push({ text: flowerTokens.join(' '), cssClass: 'tw:text-white tw:font-bold' });
    }

    if (nonFlowerTokens.length > 0) {
      if (suitCount === 1) {
        segments.push({ text: nonFlowerTokens.join(' '), cssClass: 'tw:text-white tw:font-bold' });
      } else if (suitCount === 2) {
        // Divide non-flower tokens into 2 suits: Suit 1 (White), Suit 2 (Green)
        const mid = Math.ceil(nonFlowerTokens.length / 2);
        const suit1 = nonFlowerTokens.slice(0, mid).join(' ');
        const suit2 = nonFlowerTokens.slice(mid).join(' ');
        if (suit1) segments.push({ text: suit1, cssClass: 'tw:text-white tw:font-bold' });
        if (suit2) segments.push({ text: suit2, cssClass: 'tw:text-green-300 tw:font-bold' });
      } else {
        // Divide non-flower tokens into 3 suits: Suit 1 (White), Suit 2 (Green), Suit 3 (Blue)
        const n = nonFlowerTokens.length;
        if (n <= 3) {
          if (n >= 1) segments.push({ text: nonFlowerTokens[0], cssClass: 'tw:text-white tw:font-bold' });
          if (n >= 2) segments.push({ text: nonFlowerTokens[1], cssClass: 'tw:text-green-300 tw:font-bold' });
          if (n >= 3) segments.push({ text: nonFlowerTokens[2], cssClass: 'tw:text-sky-300 tw:font-bold' });
        } else {
          // 4+ groups (e.g. 11 22 333 4444 or 2026 222 6666): split into 3 parts
          const p1 = Math.floor(n / 3);
          const p2 = Math.floor((2 * n) / 3);
          const part1 = nonFlowerTokens.slice(0, p1).join(' ') || nonFlowerTokens[0];
          const part2 = nonFlowerTokens.slice(p1, p2).join(' ');
          const part3 = nonFlowerTokens.slice(p2).join(' ');
          if (part1) segments.push({ text: part1, cssClass: 'tw:text-white tw:font-bold' });
          if (part2) segments.push({ text: part2, cssClass: 'tw:text-green-300 tw:font-bold' });
          if (part3) segments.push({ text: part3, cssClass: 'tw:text-sky-300 tw:font-bold' });
        }
      }
    }

    if (parenText) {
      segments.push({ text: parenText, cssClass: 'tw:text-white/80 tw:text-[11px] tw:font-normal' });
    }

    return segments;
  }
  /* NEWCODE */
```

---

#### Part B: Update `hintTooltipOverlay` and Click/Dismiss Handlers (lines ~540–588)

##### BEFORE:
```typescript
    return {
      visible: true,
      x: pos.x,
      y: pos.y,
      right: pos.right,
      arrowLeft: pos.arrowLeft,
      arrowRight: pos.arrowRight,
      align: pos.align,
      placement: pos.placement,
      label: suggestion.label || `Hand #${mode}`,
      distanceText,
      isReady: dist === 0,
      isWarning: false,
    };
  });

  // Clicking the popup box cycles to the next hand, dismisses warning, or closes it
  onHintTooltipClick(): void {
    if (this.gameState.hint_unavailable()) {
      this.gameState.clearHintMode();
      this.clearHintTooltipDismissTimer();
      return;
    }
    this.gameState.cycleHintMode();
    if (this.gameState.hint_cycle_mode() > 0) {
      this.startHintTooltipDismissTimer();
    } else {
      this.clearHintTooltipDismissTimer();
    }
    this.tableScene?.updateRackTileHighlights();
  }
```

##### AFTER:
```typescript
    /* OLDCODE
    return {
      visible: true,
      x: pos.x,
      y: pos.y,
      right: pos.right,
      arrowLeft: pos.arrowLeft,
      arrowRight: pos.arrowRight,
      align: pos.align,
      placement: pos.placement,
      label: suggestion.label || `Hand #${mode}`,
      distanceText,
      isReady: dist === 0,
      isWarning: false,
    };
    OLDCODE */
    /* NEWCODE */
    const rawLabel = suggestion.label || `Hand #${mode}`;
    const segments = this.parseHintLabelSegments(rawLabel);

    return {
      visible: true,
      x: pos.x,
      y: pos.y,
      right: pos.right,
      arrowLeft: pos.arrowLeft,
      arrowRight: pos.arrowRight,
      align: pos.align,
      placement: pos.placement,
      label: rawLabel,
      segments,
      distanceText,
      isReady: dist === 0,
      isWarning: false,
    };
    /* NEWCODE */
  });

  /* OLDCODE
  // Clicking the popup box cycles to the next hand, dismisses warning, or closes it
  onHintTooltipClick(): void {
    if (this.gameState.hint_unavailable()) {
      this.gameState.clearHintMode();
      this.clearHintTooltipDismissTimer();
      return;
    }
    this.gameState.cycleHintMode();
    if (this.gameState.hint_cycle_mode() > 0) {
      this.startHintTooltipDismissTimer();
    } else {
      this.clearHintTooltipDismissTimer();
    }
    this.tableScene?.updateRackTileHighlights();
  }
  OLDCODE */
  /* NEWCODE */
  // Clicking the popup box body cycles to the next hand or closes it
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

  // Clicking the close (×) icon immediately dismisses the hint
  onCloseHintTooltip(event?: Event): void {
    event?.stopPropagation?.();
    this.gameState.clearHintMode();
    this.hideHintTooltip();
    this.tableScene?.updateRackTileHighlights();
  }
  /* NEWCODE */
```

---

#### Part C: Update Effect in `component.ts` (lines ~1540–1549)

##### BEFORE:
```typescript
    effect(() => {
      const mode = this.gameState.hint_cycle_mode();
      const unavailable = this.gameState.hint_unavailable();
      const ids = this.gameState.active_highlight_tile_ids();
      if (mode > 0 || unavailable) {
        this.startHintTooltipDismissTimer();
      } else {
        this.clearHintTooltipDismissTimer();
      }
      if (!this.phaser || !this.sceneReady() || !this.tableScene) return;
      this.tableScene.updateRackTileHighlights();
    });
```

##### AFTER:
```typescript
    /* OLDCODE
    effect(() => {
      const mode = this.gameState.hint_cycle_mode();
      const unavailable = this.gameState.hint_unavailable();
      const ids = this.gameState.active_highlight_tile_ids();
      if (mode > 0 || unavailable) {
        this.startHintTooltipDismissTimer();
      } else {
        this.clearHintTooltipDismissTimer();
      }
      if (!this.phaser || !this.sceneReady() || !this.tableScene) return;
      this.tableScene.updateRackTileHighlights();
    });
    OLDCODE */
    /* NEWCODE */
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
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/template.html`

#### Lines ~652–685: Using Tailwind Utilities & Theme Variables

##### BEFORE:
```html
<div class="hint-callout-tooltip" [class.hint-callout-tooltip--bottom]="hint.placement === 'bottom'"
  [class.hint-callout-tooltip--top]="hint.placement === 'top'"
  [class.hint-callout-tooltip--align-right]="hint.align === 'right'"
  [class.hint-callout-tooltip--align-left]="hint.align === 'left'"
  [class.hint-callout-tooltip--align-center]="hint.align === 'center'"
  [style.left]="hint.align === 'right' ? 'auto' : (hint.x + 'px')"
  [style.right]="hint.align === 'right' ? (hint.right + 'px') : 'auto'" [style.top.px]="hint.y"
  (pointerdown)="$event.stopPropagation(); onHintTooltipClick()">
  <div class="hint-callout-content">
    <span class="hint-callout-title">{{ hint.label }}</span>
    <span class="hint-callout-badge" [class.hint-callout-badge--ready]="hint.isReady"
      [class.hint-callout-badge--warning]="hint.isWarning">
      {{ hint.distanceText }}
    </span>
  </div>
  <div class="hint-callout-arrow" [style.left]="hint.arrowLeft != null ? (hint.arrowLeft + 'px') : ''"
    [style.right]="hint.arrowRight != null ? (hint.arrowRight + 'px') : ''">
  </div>
</div>
```

##### AFTER:
```html
<!-- OLDCODE
<div class="hint-callout-tooltip" [class.hint-callout-tooltip--bottom]="hint.placement === 'bottom'"
  [class.hint-callout-tooltip--top]="hint.placement === 'top'"
  [class.hint-callout-tooltip--align-right]="hint.align === 'right'"
  [class.hint-callout-tooltip--align-left]="hint.align === 'left'"
  [class.hint-callout-tooltip--align-center]="hint.align === 'center'"
  [style.left]="hint.align === 'right' ? 'auto' : (hint.x + 'px')"
  [style.right]="hint.align === 'right' ? (hint.right + 'px') : 'auto'" [style.top.px]="hint.y"
  (pointerdown)="$event.stopPropagation(); onHintTooltipClick()">
  <div class="hint-callout-content">
    <span class="hint-callout-title">{{ hint.label }}</span>
    <span class="hint-callout-badge" [class.hint-callout-badge--ready]="hint.isReady"
      [class.hint-callout-badge--warning]="hint.isWarning">
      {{ hint.distanceText }}
    </span>
  </div>
  <div class="hint-callout-arrow" [style.left]="hint.arrowLeft != null ? (hint.arrowLeft + 'px') : ''"
    [style.right]="hint.arrowRight != null ? (hint.arrowRight + 'px') : ''">
  </div>
</div>
OLDCODE -->
<!-- NEWCODE -->
<!-- Reusable Tailwind styling with theme primary (#B92A90) and NMJL suit colors -->
<div class="hint-callout-tooltip tw:absolute tw:flex tw:items-center tw:gap-2 tw:bg-primary tw:text-white tw:px-3 tw:py-1.5 tw:rounded-lg tw:shadow-lg tw:border tw:border-white/20 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:select-none tw:z-300 tw:cursor-pointer tw:pointer-events-auto tw:max-w-[calc(100vw-32px)]"
  [class.hint-callout-tooltip--bottom]="hint.placement === 'bottom'"
  [class.hint-callout-tooltip--top]="hint.placement === 'top'"
  [class.hint-callout-tooltip--align-right]="hint.align === 'right'"
  [class.hint-callout-tooltip--align-left]="hint.align === 'left'"
  [class.hint-callout-tooltip--align-center]="hint.align === 'center'"
  [style.left]="hint.align === 'right' ? 'auto' : (hint.x + 'px')"
  [style.right]="hint.align === 'right' ? (hint.right + 'px') : 'auto'" [style.top.px]="hint.y"
  (pointerdown)="$event.stopPropagation(); onHintTooltipClick()">
  
  <!-- Hand title with color-coded suit spans -->
  <span class="tw:max-w-[calc(100vw-160px)] tw:overflow-hidden tw:text-ellipsis tw:tracking-wide">
    @if (hint.segments && hint.segments.length > 0) {
      @for (seg of hint.segments; track $index) {
        <span [class]="seg.cssClass">{{ seg.text }} </span>
      }
    } @else {
      <span class="tw:text-white tw:font-bold">{{ hint.label }}</span>
    }
  </span>

  <!-- Distance / Ready status badge -->
  <span class="tw:shrink-0 tw:bg-black/30 tw:border tw:border-white/20 tw:text-white tw:px-1.5 tw:py-0.5 tw:rounded tw:text-[11px] tw:font-bold"
    [class.tw:bg-green-600!]="hint.isReady"
    [class.tw:bg-red-600!]="hint.isWarning">
    {{ hint.distanceText }}
  </span>

  <!-- Click-to-dismiss close button -->
  <button type="button"
    class="tw:bg-transparent tw:border-0 tw:text-white/70 hover:tw:text-white hover:tw:bg-white/20 tw:rounded tw:px-1 tw:py-0.5 tw:text-sm tw:leading-none tw:cursor-pointer tw:transition-colors"
    (pointerdown)="$event.stopPropagation(); onCloseHintTooltip($event)"
    title="Dismiss hint">
    &times;
  </button>

  <!-- Triangular arrow pointing to bulb button -->
  <div class="hint-callout-arrow" [style.left]="hint.arrowLeft != null ? (hint.arrowLeft + 'px') : ''"
    [style.right]="hint.arrowRight != null ? (hint.arrowRight + 'px') : ''">
  </div>
</div>
<!-- NEWCODE -->
```

---

### File 3: `src/app/module/business/game/phaser/style.scss`

#### Lines ~2090–2231: Simplified Minimal SCSS (Arrow & Placement only)

##### BEFORE:
```scss
// Dynamic hint callout tooltip (positions top or bottom, and fits cleanly inside the screen)
.hint-callout-tooltip {
  position: absolute;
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
  @media (max-width: 960px) {
    pointer-events: none !important;
  }
  white-space: nowrap;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;

  &--align-center { transform: translate(-50%, -100%); }
  &--align-right { transform: translateY(-100%); }
  &--align-left { transform: translateY(-100%); }

  transform: translate(-50%, -100%);

  &--bottom {
    transform: translate(-50%, 0);
    &.hint-callout-tooltip--align-right { transform: none; }
    &.hint-callout-tooltip--align-left { transform: none; }
    .hint-callout-arrow {
      top: -6px;
      bottom: auto;
      border-top: none;
      border-bottom: 6px solid #1a1a1a;
    }
  }

  &--top {
    &.hint-callout-tooltip--align-right { transform: translateY(-100%); }
    &.hint-callout-tooltip--align-left { transform: translateY(-100%); }
    .hint-callout-arrow {
      bottom: -6px;
      top: auto;
      border-top: 6px solid #1a1a1a;
      border-bottom: none;
    }
  }

  .hint-callout-content { ... }
  .hint-callout-title { ... }
  .hint-callout-badge { ... }
  .hint-callout-arrow { ... }
  ...
}
```

##### AFTER:
```scss
/* OLDCODE
.hint-callout-tooltip {
  position: absolute;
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
  @media (max-width: 960px) {
    pointer-events: none !important;
  }
  white-space: nowrap;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;
  ...
OLDCODE */
/* NEWCODE */
// Hint popup tooltip placement transforms and arrow pointing to bulb
// (Visual styling is handled via Tailwind 'tw:' utilities and theme tokens in template.html)
.hint-callout-tooltip {
  // Placement transforms based on bulb position
  &--align-center {
    transform: translate(-50%, -100%);
  }

  &--align-right {
    transform: translateY(-100%);
  }

  &--align-left {
    transform: translateY(-100%);
  }

  // Default placed on top
  transform: translate(-50%, -100%);

  // When placed on bottom side of the bulb icon:
  &--bottom {
    transform: translate(-50%, 0);

    &.hint-callout-tooltip--align-right {
      transform: none;
    }

    &.hint-callout-tooltip--align-left {
      transform: none;
    }

    .hint-callout-arrow {
      top: -6px;
      bottom: auto;
      border-top: none;
      border-bottom: 6px solid var(--mat-sys-primary);
    }
  }

  // When placed on top side of the bulb icon:
  &--top {
    &.hint-callout-tooltip--align-right {
      transform: translateY(-100%);
    }

    &.hint-callout-tooltip--align-left {
      transform: translateY(-100%);
    }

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

  &--align-right {
    .hint-callout-arrow {
      left: auto;
      transform: translateX(50%);
    }
  }

  &--align-left {
    .hint-callout-arrow {
      right: auto;
      transform: translateX(-50%);
    }
  }
}
/* NEWCODE */
```

---

## 4. Key Improvements with this Plan

1. **Zero New Custom CSS Classes:** We do not create `.hint-suit-white`, `.hint-suit-green`, `.hint-callout-close`, etc. Everything uses standard Tailwind utilities (`tw:text-white`, `tw:text-green-300`, `tw:text-sky-300`, `tw:rounded-lg`, `tw:bg-primary`, etc.).
2. **Built-in Theme Color:** Uses `tw:bg-primary` which directly maps to `var(--mat-sys-primary)` (`#B92A90`). If theme primary changes or adapts to dark mode, the hint tooltip automatically stays in sync!
3. **80% Less CSS in `style.scss`:** Reduced from ~140 lines of custom CSS down to only the coordinate transforms and triangular arrow pseudo-element.
4. **Mobile Usability:** Removed `pointer-events: none !important` so both desktop and mobile users can tap to dismiss or cycle hints easily.
