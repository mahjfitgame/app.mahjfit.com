# Phase 25 — Mobile & Desktop Game Dropdown Menu: Analysis, Upgrade Plan & Before/After Diff

> **Status:** Planning only — NO application code has been modified yet. Review and approve before applying.

---

## 1. Problem Statement

In the Game Play Area (especially **iOS Safari**):
1. Tapping **`Settings`** in the mobile action drawer triggers **`Quit Game`** instead.
2. Inside the **Settings submenu**, tapping directly on the option text fails/misses, and only tapping outside the text works.
3. Every dropdown menu option should be reliably interactive across its **entire horizontal row** (text + surrounding whitespace).

---

## 2. Root Cause Analysis (Verified Against Current Source)

There are **two overlapping, misaligned menus** active at the same time:

| Layer | File | Z-index / Depth | State |
| :--- | :--- | :--- | :--- |
| Visible Angular HTML overlay (`.mobile-drawer-overlay`) | `phaser/template.html` + `phaser/style.scss` | `z-index: 250` | Visible & interactive |
| Duplicate Phaser canvas menu (`mobileActionMenuContainer`) | `phaser/layout/ui.ts` | `depth: 260 / 261` | **Still visible (`alpha: 1`) & interactive!** |

### A. Why tapping `Settings` triggers `Quit Game` in Safari
- **Coordinate collision:**
  - HTML overlay (`paddingTop: 58px`, row height `16px × 1.55 + 20px = 44.8px`):
    - Index 3 (**`Settings`**) sits at `y ≈ 192px – 237px`.
    - Index 4 (`Quit Game`) sits at `y ≈ 237px – 282px`.
  - Phaser canvas menu (`rowStartY = clamp(hud.height * 1.38, 70, 90)`, row step `drawerRowFont + rowGap ≈ 25–36px`):
    - Index 4 (**`Quit Game`**) sits at `y ≈ 170px – 234px` — **directly behind HTML `Settings`**.
- **Event leak in iOS Safari:**
  - `onMobileDrawerItemPointerDown()` (`component.ts:2700`) calls `event.stopPropagation()` on `pointerdown`, **without `event.preventDefault()`** on touch.
  - Stopping Angular's `pointerdown`/`pointerup` does **not** stop Safari's underlying `touchstart`/`touchend` (or compatibility mouse) events from reaching Phaser's canvas listeners.
  - Phaser hit-tests its own `mobileActionMenuItems[4]` / `mobileActionMenuIcons[4]` (`Quit Game`) and triggers `settingsMenuActionForLabel("Quit Game")` → `"quit-exit"` → **Quit Game confirmation**.

### B. Why Settings submenu taps fail on text & feel broken
1. **Phaser's duplicate submenu hit areas** (`ui.ts:976-1003`) only make the small `Text` glyph bounds and small `Image` icon interactive — never the full horizontal row — and they don't line up with the HTML rows.
2. **No event shield on drawer container / whitespace:** Taps on panel padding, title, or gaps leak straight through to Phaser.
3. **`track $index` DOM reuse (`template.html:182`):** Switching Root → Settings synchronously reuses the exact same `<div>` DOM nodes at indices `0..4`, allowing an in-flight touch/click to land on a newly swapped row.
4. **Brittle triple-event race (`component.ts:2695-2743`):** Mixing `pointerdown` + `pointerup` + `click` with a hardcoded `350ms` window, no `pointerId` check, and no `pointercancel` cleanup (`isDesktopMouseOrKeyboard` is computed and unused).
5. **Non-semantic `<div>` rows with negative margins (`style.scss:452-467`):** `margin: 0 -18px; padding: 10px 18px;` inside `overflow-x: hidden` instead of clean full-width `<button type="button">` rows.
6. **Close button (`×`) only listens to `(click)`** without stopping `pointerdown`/`touchstart`.

### C. Existing Action Handler Verification (No Broken Menu Actions)
Verified every item in `handleHtmlDrawerItem()` (`ui.ts:721-826`):

| Menu | Item | Handled by `handleHtmlDrawerItem()`? |
| :--- | :--- | :--- |
| Hamburger | `Reload Game`, `Restart Game`, `Quit Game` / `Quit/exit` | Yes |
| Mobile root | `Sort by rank`, `Sort by suit`, `Hint`, `Card`, `Settings`, `Quit Game` | Yes |
| Settings submenu | `‹ Back` / `BACK`, `TOGGLE_AUTO_PICK`, `TOGGLE_GAME_AUDIO`, `TOGGLE_BACKGROUND_MUSIC`, `RESTART_GAME`, `CALL_DEAD_HAND`, `HELP` | Yes |
| Desktop dropdown | Same `SettingsSubmenuActionEnum` entries + `Get A Hint` | Yes |
| Settings submenu | `TOGGLE_MICROPHONE` | **No** (already a no-op in both Phaser and HTML; unchanged) |

---

## 3. Coding Standards & Scope Rules

- **Framework / style rules:** Tailwind CSS v4 with `tw:` prefix for styling; minimal `style.scss` (only `-webkit-overflow-scrolling: touch;` for legacy iOS momentum scrolling).
- **Zero edits to `src/theme/`.**
- **Simple, readable code:** Plain methods, no complex gesture state machine, easy for a 6-month developer to maintain.
- **Preservation rule:** Comment out all replaced code with `OLDCODE` and mark replacements with `NEWCODE`.
- **Keep existing class/data hooks:** Keep `.mobile-drawer-overlay` and `[attr.data-tour-drawer-item]` so `onDocumentPointerDown()` and `measureDrawerTourTargets()` continue working cleanly.

---

## 4. Before / After Plan (File by File)

### File 1: `src/app/module/business/game/phaser/scenes/type.ts`
**Why:** Adds an optional `menuKey` so Angular knows when the menu switches between `"actions"`, `"settings"`, `"hamburger"`, and `"dropdown-*"` and creates fresh `<button>` nodes instead of reusing DOM nodes across menus.

#### Before (`L681-L693`)
```ts
export interface MobileDrawerOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly items: readonly string[];
  /* NEWCODE */
  readonly itemKeys?: readonly string[];
  /* NEWCODE */
}
```

#### After
```ts
export interface MobileDrawerOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly items: readonly string[];
  /* NEWCODE */
  readonly itemKeys?: readonly string[];
  /** Identifies which menu is open (e.g. "actions", "settings", "hamburger"). */
  readonly menuKey?: string;
  /* NEWCODE */
}
```

---

### File 2: `src/app/module/business/game/phaser/layout/ui.ts`
**Why:** Makes the HTML overlay the **single source of truth** for visuals and taps. Disables interactivity and hides the duplicate Phaser menu objects (keeping them in place rather than deleting them, so rollback is trivial and zero null-reference risk is introduced).

#### Change 2a — `layoutHamburgerDrawer()` (`L1349-L1362`)
**Before**
```ts
    this.hamburgerMenuContainer
      .setPosition(drawerX, drawerY)
      // Native HTML owns the visual drawer. This transparent container keeps
      // the existing Phaser menu-item interactions without duplicate UI.
      .setAlpha(0.001)
      .setVisible(true);
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x: drawerX,
      y: drawerY,
      width,
      height,
      title: "",
      items: this.hamburgerMenuItems.map((item) => item.text),
    });
```
**After**
```ts
    /* OLDCODE ... OLDCODE */
    /* NEWCODE: HTML overlay owns both visuals and taps; disable Phaser drawer hit areas */
    this.hamburgerMenuItems.forEach((item) => item.disableInteractive());
    this.hamburgerMenuCloseText.disableInteractive();
    this.hamburgerMenuContainer
      .setPosition(drawerX, drawerY)
      .setVisible(false);
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x: drawerX,
      y: drawerY,
      width,
      height,
      title: "",
      items: this.hamburgerMenuItems.map((item) => item.text),
      menuKey: "hamburger",
    });
    /* NEWCODE */
```

#### Change 2b — `layoutMobileActionDrawer()` (`L1596-L1610`) — **Main Safari Fix**
**Before**
```ts
    this.mobileActionMenuContainer
      .setPosition(drawerX, drawerY)
      .setDepth(260)
      .setVisible(true);
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x: drawerX,
      y: drawerY,
      width,
      height,
      title: drawerTitle,
      items: drawerItems.map((item) => item.label),
      itemKeys: isSettingsSubmenu
        ? drawerItems.map((item) => item.submenuKey ?? item.label)
        : undefined,
    });
```
**After**
```ts
    /* OLDCODE ... OLDCODE */
    /* NEWCODE: HTML overlay owns both visuals and taps so Safari cannot tap through to Quit Game */
    this.mobileActionMenuItems.forEach((label) => label.disableInteractive());
    this.mobileActionMenuIcons.forEach((icon) => icon.disableInteractive());
    this.mobileActionMenuCloseText.disableInteractive();
    this.mobileActionMenuContainer
      .setPosition(drawerX, drawerY)
      .setVisible(false);
    this.mobileActionMenuBg.setVisible(false);
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x: drawerX,
      y: drawerY,
      width,
      height,
      title: drawerTitle,
      items: drawerItems.map((item) => item.label),
      itemKeys: isSettingsSubmenu
        ? drawerItems.map((item) => item.submenuKey ?? item.label)
        : undefined,
      menuKey: isSettingsSubmenu ? "settings" : "actions",
    });
    /* NEWCODE */
```

#### Change 2c — `layoutHudDropdown()` (`L3978-L4060`)
**Before**
- Sets `this.hudDropdownBg.setVisible(true).setAlpha(0.001)` and spawns invisible interactive Phaser `text` objects behind the HTML dropdown.

**After**
```ts
    /* OLDCODE ... OLDCODE */
    /* NEWCODE: HTML overlay owns both visuals and clicks; no duplicate Phaser hit targets */
    this.hudDropdownBg.clear();
    this.hudDropdownBg.setVisible(false);
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x,
      y: y + pointerHeight,
      width,
      height,
      title: action.label.toUpperCase(),
      items: dropdownItems ?? [],
      itemKeys: dropdownKeys,
      menuKey: `dropdown-${action.key}`,
    });
    /* NEWCODE */
```

#### Change 2d — `layoutHudDropdownFromCurrentVisibility()` & `layoutHudDropdownFromCurrentAction()` (`L4180-L4198`)
**Before**
```ts
    this.hudDropdownBg?.setVisible(Boolean(this.activeHudDropdown));
    for (const item of this.hudDropdownItems) {
      item.setVisible(Boolean(this.activeHudDropdown));
    }
```
**After**
```ts
    /* OLDCODE ... OLDCODE */
    /* NEWCODE: HTML overlay renders dropdown; keep Phaser dropdown hidden */
    this.hudDropdownBg?.setVisible(false);
    for (const item of this.hudDropdownItems) {
      item.setVisible(false);
    }
    /* NEWCODE */
```

---

### File 3: `src/app/module/business/game/phaser/component.ts`
**Why:** Replaces the fragile 3-event race with one simple `(click)` handler, adds a `180ms` transition guard so a double-tap during `Root -> Settings` cannot trigger a newly swapped item, adds Escape-key close, and provides `trackDrawerItem()` for Angular `@for`.

#### Change 3a — `setMobileDrawerOverlay()` (`L2628-L2630`)
**Before**
```ts
  private setMobileDrawerOverlay(state: MobileDrawerOverlayState): void {
    this.mobileDrawerState.set(state);
  }
```
**After**
```ts
  private setMobileDrawerOverlay(state: MobileDrawerOverlayState): void {
    /* NEWCODE: Record when a menu opens or switches so a trailing tap cannot hit a newly swapped row */
    const nextKey = state.visible ? (state.menuKey ?? state.title ?? "open") : "";
    if (nextKey !== this.lastDrawerMenuKey) {
      this.lastDrawerMenuKey = nextKey;
      this.drawerMenuChangedAt = Date.now();
    }
    /* NEWCODE */
    this.mobileDrawerState.set(state);
  }
```

#### Change 3b — Close, Backdrop Shield & Escape Key (`L2664-L2666`)
**Before**
```ts
  public onMobileDrawerClose(): void {
    this.phaser?.events.emit("mobile-drawer:close");
  }
```
**After**
```ts
  /* OLDCODE
  public onMobileDrawerClose(): void {
    this.phaser?.events.emit("mobile-drawer:close");
  }
  OLDCODE */
  /* NEWCODE */
  public onMobileDrawerClose(event?: Event): void {
    event?.stopPropagation();
    this.phaser?.events.emit("mobile-drawer:close");
  }

  /** Stops pointer/touch events inside the menu from reaching the Phaser canvas underneath. */
  public stopDrawerEvent(event: Event): void {
    event.stopPropagation();
  }

  /** Closes the open menu when tapping the backdrop outside the menu panel. */
  public onMobileDrawerBackdropTap(event: Event): void {
    event.stopPropagation();
    this.onMobileDrawerClose();
  }

  @HostListener("document:keydown.escape")
  public onDocumentEscape(): void {
    if (this.mobileDrawerState()?.visible) {
      this.onMobileDrawerClose();
    }
  }
  /* NEWCODE */
```

#### Change 3c — Single Clean Click Handler + `trackDrawerItem()` (`L2695-L2749`)
**Before**
- `drawerItemPointerStart`, `drawerItemPointerHandledAt`, `drawerItemLastPointerType`
- `onMobileDrawerItemPointerDown()` (mouse immediate click vs touch start)
- `onMobileDrawerItemPointerUp()` (12px move check + `preventDefault()`)
- `onMobileDrawerItemDomClick()` (350ms dedup guard; unused `isDesktopMouseOrKeyboard`)
- `onMobileDrawerItemClick(item)`

**After**
```ts
  /* OLDCODE ... OLDCODE */
  /* NEWCODE: Single clean click handler for full-row <button> items (no pointer/click race) */
  private lastDrawerMenuKey = "";
  private drawerMenuChangedAt = 0;
  private readonly drawerTransitionGuardMs = 180;

  public onMobileDrawerItemDomClick(event: MouseEvent, item: string): void {
    event.stopPropagation();
    // Ignore accidental double-tap right after opening or switching Root -> Settings
    if (Date.now() - this.drawerMenuChangedAt < this.drawerTransitionGuardMs) {
      return;
    }
    this.onMobileDrawerItemClick(item);
  }

  public onMobileDrawerItemClick(item: string): void {
    this.phaser?.events.emit("hamburger:html-action", item);
  }

  public trackDrawerItem(index: number, item: string): string {
    const drawer = this.mobileDrawerState();
    const menuKey = drawer?.menuKey ?? "menu";
    const actionKey = drawer?.itemKeys?.[index] ?? item;
    return `${menuKey}:${actionKey}`;
  }
  /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/template.html`
**Why:** Full-row semantic `<button type="button" role="menuitem">` items styled with Tailwind `tw:`, transparent full-screen backdrop shielding Phaser from outside taps, event stoppers on the panel itself, and `44×44px` close button.

#### Before (`L173-L190`)
```html
@if (mobileDrawerState(); as state) {
@if (state.visible) {
<div class="mobile-drawer-overlay" aria-hidden="false" [style.display]="'block'" [style.left.px]="state.x"
  [style.top.px]="state.y" [style.width.px]="state.width" [style.height.px]="getMobileDrawerHeight(state)"
  [style.maxHeight.px]="getMobileDrawerMaxHeight(state)" [style.paddingTop]="state.title ? '16px' : '58px'">
  <div class="mobile-drawer-overlay__close" (click)="onMobileDrawerClose()">×</div>
  @if (state.title) {
  <div class="mobile-drawer-overlay__title" [style.color]="'#0b56b3'">{{ state.title }}</div>
  }
  @for (item of state.items; track $index; let i = $index) {
  @let actionKey = state.itemKeys?.[i] ?? item;
  <div class="mobile-drawer-overlay__item" [attr.data-tour-drawer-item]="actionKey"
    (pointerdown)="onMobileDrawerItemPointerDown($event, actionKey)"
    (pointerup)="onMobileDrawerItemPointerUp($event, actionKey)"
    (click)="onMobileDrawerItemDomClick($event, actionKey)">{{ item }}</div>
  }
</div>
}
}
```

#### After
```html
<!-- OLDCODE ... OLDCODE -->
<!-- NEWCODE: Full-row interactive <button> dropdown styled with Tailwind CSS + backdrop shielding Phaser -->
@if (mobileDrawerState(); as state) {
@if (state.visible) {
<div class="tw:fixed tw:inset-0 tw:z-249 tw:bg-transparent tw:pointer-events-auto" aria-hidden="true"
  (pointerdown)="stopDrawerEvent($event)" (pointerup)="stopDrawerEvent($event)"
  (touchstart)="stopDrawerEvent($event)" (touchend)="stopDrawerEvent($event)"
  (click)="onMobileDrawerBackdropTap($event)"></div>

<div class="mobile-drawer-overlay tw:absolute tw:z-250 tw:flex tw:flex-col tw:box-border tw:overflow-hidden tw:rounded-[22px] tw:bg-white tw:text-[#264089] tw:shadow-[0_8px_14px_rgb(7_20_47_/_28%)] tw:pointer-events-auto tw:font-['Outfit',Arial,sans-serif]"
  role="menu" aria-hidden="false" [style.left.px]="state.x" [style.top.px]="state.y" [style.width.px]="state.width"
  [style.maxHeight.px]="getMobileDrawerMaxHeight(state)"
  (pointerdown)="stopDrawerEvent($event)" (pointerup)="stopDrawerEvent($event)"
  (touchstart)="stopDrawerEvent($event)" (touchend)="stopDrawerEvent($event)"
  (click)="stopDrawerEvent($event)">
  <div class="tw:flex tw:shrink-0 tw:items-center tw:gap-1 tw:px-2 tw:pt-2 tw:pb-1">
    <button type="button" aria-label="Close menu"
      class="tw:flex tw:h-11 tw:w-11 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:border-0 tw:bg-transparent tw:text-[30px] tw:font-bold tw:leading-none tw:text-[#B92A90] tw:cursor-pointer tw:touch-manipulation tw:transition-colors tw:hover:bg-[#F7DCEF]/60 tw:active:bg-[#F7DCEF]"
      (click)="onMobileDrawerClose($event)">×</button>
    @if (state.title) {
    <div class="tw:min-w-0 tw:truncate tw:text-[20px] tw:font-bold tw:text-[#264089]">{{ state.title }}</div>
    }
  </div>

  <div class="mobile-drawer-overlay__list tw:flex-1 tw:min-h-0 tw:overflow-y-auto tw:overflow-x-hidden tw:overscroll-contain tw:touch-pan-y tw:pb-2.5">
    @for (item of state.items; track trackDrawerItem($index, item); let i = $index) {
    @let actionKey = state.itemKeys?.[i] ?? item;
    <button type="button" role="menuitem" [attr.data-tour-drawer-item]="actionKey"
      class="tw:flex tw:w-full tw:min-h-[44px] tw:items-center tw:box-border tw:border-0 tw:bg-transparent tw:px-[18px] tw:py-2.5 tw:text-left tw:text-[16px] tw:font-semibold tw:leading-snug tw:text-[#B92A90] tw:cursor-pointer tw:touch-manipulation tw:select-none tw:transition-colors tw:hover:bg-[#F7DCEF]/60 tw:active:bg-[#F7DCEF] tw:focus-visible:outline-2 tw:focus-visible:outline-offset-[-2px] tw:focus-visible:outline-[#B92A90]"
      (click)="onMobileDrawerItemDomClick($event, actionKey)">
      <span class="tw:pointer-events-none tw:truncate">{{ item }}</span>
    </button>
    }
  </div>
</div>
}
}
<!-- NEWCODE -->
```

> **Note on `track`:** Angular does not allow referencing `@if (...; as state)` or `@let` variables inside a `track` expression (`NG8009` / `NG8016`). Using `trackDrawerItem($index, item)` avoids both errors and stays very easy to read.

---

### File 5: `src/app/module/business/game/phaser/style.scss`
**Why:** Moves styling to Tailwind CSS and removes the clipped negative-margin hack while keeping only `-webkit-overflow-scrolling: touch;` for older iOS Safari momentum scrolling. Old CSS stays commented out under `/* OLDCODE ... OLDCODE */` (with no nested comments).

#### Before (`L396-L467`)
- `.mobile-drawer-overlay`, `.mobile-drawer-overlay__close`, `.mobile-drawer-overlay__title`, `.mobile-drawer-overlay__item` (with `margin: 0 -18px; padding: 10px 18px; white-space: nowrap;`).

#### After
```scss
/* OLDCODE
...previous 4 rules preserved verbatim without inner comment tokens...
OLDCODE */
/* NEWCODE: All layout/colors moved to Tailwind CSS in template.html; keep only iOS momentum scrolling */
.mobile-drawer-overlay__list {
  -webkit-overflow-scrolling: touch;
}
/* NEWCODE */
```

---

## 5. Risk & Existing-Behavior Safety Check

| Area | Impact | Risk | Notes |
| :--- | :--- | :--- | :--- |
| **Desktop HUD dropdown height** | New natural height is `56px (header) + 10px (bottom pad) + N × 44px = 66 + 44N` vs old `68 + 44N` | **Low** | Within 2 px of existing anchor calculation in `layoutHudDropdown()` (`ui.ts:3941`). |
| **Tapping trigger icon while menu is open** | Backdrop (`z-249`) intercepts outside tap and closes menu cleanly | **Low** | Prevents instant close-then-reopen flicker. Confirm you prefer this over toggle-while-open. |
| **Desktop mouse feel** | Switches from firing on `pointerdown` to firing on `click` | **Low** | Standard web/menu UX; allows hover/cancel before releasing. |
| **Mobile drag/scroll inside tall submenu** | `tw:touch-pan-y` + native `<button>` `(click)` | **Low** | iOS Safari naturally cancels `click` when the finger scrolls, and `tw:touch-manipulation` eliminates the 300 ms tap delay. |
| **Tour overlay (`measureDrawerTourTargets`)** | Still finds `.mobile-drawer-overlay` and `[data-tour-drawer-item]` | **None** | Highlight boxes now accurately match the full-width `<button>` rows. |
| **Existing theme / dark mode** | Uses explicit white card surface (`tw:bg-white`), Fuchsia `#B92A90`, Blue `#264089` matching prior CSS | **None** | Zero changes to `src/theme/`. |
| **Legacy `TOGGLE_MICROPHONE` item** | Still has no handler in `handleHtmlDrawerItem()` | **None (unchanged)** | Out of scope for this fix. |

---

## 6. Verification Checklist (Once Applied)

1. **Automated checks:**
   - `tsc -p tsconfig.app.json --noEmit` (TypeScript)
   - `ngc -p tsconfig.app.json --noEmit` (Angular template compiler)
   - `sass.js` syntax check on `style.scss`
   - Vitest specs under `src/app/module/business/game/`
   - `npm run build.debug` on local machine
2. **Manual checks (iOS Safari + Desktop):**
   - Mobile: Tap **`Settings`** on text, left edge, and right whitespace → always opens Settings submenu, **never** `Quit Game`.
   - Mobile Settings submenu: Tap every option on text and far-right whitespace → triggers the exact action.
   - Mobile: Tap title, close `×`, panel padding, and outside backdrop → never taps tiles/board underneath.
   - Mobile: Scroll vertically inside tall submenu → scrolls smoothly without firing an item.
   - Desktop: Hover highlights full row, click anywhere across row works, `Tab` / `Enter` / `Escape` work.
   - Hamburger drawer & desktop Settings dropdown align properly and trigger every action.

---

## 7. Open Decisions Before Applying

Please confirm:
1. **Scope:** Apply across **all 3 menus** that share `.mobile-drawer-overlay` (mobile action drawer + hamburger drawer + desktop dropdown), as shown above?
2. **Height:** Use **natural CSS height** (`height: auto` + `maxHeight`) as shown above, or keep `[style.height.px]="getMobileDrawerHeight(state)"`?
3. **Transition guard:** Keep the `180ms` guard (`drawerTransitionGuardMs`) so rapid double-tap on `Settings` can't immediately trigger the newly opened submenu item?
4. **Backdrop behavior:** Tapping outside (including on the trigger icon while open) closes the menu cleanly. OK?
