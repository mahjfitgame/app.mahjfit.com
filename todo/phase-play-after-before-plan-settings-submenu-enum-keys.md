# Phase Play – Before & After Plan: Enum Action Keys for Settings Submenu

## 1. Overview

Currently, Settings submenu items (such as **Auto Pick** and **Game Audio**) are identified by comparing display text strings (`"Turn On Auto Pick"`, `"Turn Off Auto Pick"`, `"Turn On Game Audio"`, `"Turn Off Game Audio"`). Comparing display labels is brittle if wording changes or if translations are added.

This upgrade introduces `SettingsSubmenuActionEnum` and an optional `itemKeys?: readonly string[]` field on `MobileDrawerOverlayState`:
- The UI still displays the human-readable label (`items[i]`).
- Click handlers receive the stable enum key (`itemKeys?.[i] ?? item`) and switch on `SettingsSubmenuActionEnum`.
- All other menus (Hamburger, Sort, Hint, Root Mobile Drawer) continue working unchanged because `itemKeys` is optional.

---

## 2. Files to Modify

1. `src/app/module/business/game/phaser/scenes/type.ts`
2. `src/app/module/business/game/phaser/template.html`
3. `src/app/module/business/game/phaser/layout/ui.ts`

---

## 3. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/scenes/type.ts`

#### 1A. Add `SettingsSubmenuActionEnum`
**Before** (around line 325):
```ts
export type HamburgerMenuActionKey =
  | "gameplay-settings"
  | "play-history"
  | "account-billing"
  | "restart-game"
  | "quit-exit"
  | "log-out";
```

**After**:
```ts
export type HamburgerMenuActionKey =
  | "gameplay-settings"
  | "play-history"
  | "account-billing"
  | "restart-game"
  | "quit-exit"
  | "log-out";

/* NEWCODE */
export enum SettingsSubmenuActionEnum {
  BACK = "settings:back",
  TOGGLE_AUTO_PICK = "settings:toggle-auto-pick",
  TOGGLE_MICROPHONE = "settings:toggle-microphone",
  TOGGLE_GAME_AUDIO = "settings:toggle-game-audio",
  CHANGE_BACKGROUND = "settings:change-background",
  CHANGE_TILES = "settings:change-tiles",
  RESTART_GAME = "settings:restart-game",
  CALL_DEAD_HAND = "settings:call-dead-hand",
  HELP = "settings:help",
}
/* NEWCODE */
```

#### 1B. Add optional `itemKeys` to `MobileDrawerOverlayState`
**Before** (lines 625–633):
```ts
export interface MobileDrawerOverlayState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly items: readonly string[];
}
```

**After**:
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

---

### File 2: `src/app/module/business/game/phaser/template.html`

**Before** (lines 250–255):
```html
  <!-- NEWCODE -->
  @for (item of state.items; track item) {
  <div class="mobile-drawer-overlay__item" (pointerdown)="onMobileDrawerItemPointerDown($event, item)"
    (pointerup)="onMobileDrawerItemPointerUp($event, item)" (click)="onMobileDrawerItemDomClick($event, item)">{{ item }}</div>
  }
  <!-- NEWCODE -->
```

**After**:
```html
  <!-- OLDCODE
  @for (item of state.items; track item) {
  <div class="mobile-drawer-overlay__item" (pointerdown)="onMobileDrawerItemPointerDown($event, item)"
    (pointerup)="onMobileDrawerItemPointerUp($event, item)" (click)="onMobileDrawerItemDomClick($event, item)">{{ item }}</div>
  }
  OLDCODE -->
  <!-- NEWCODE -->
  @for (item of state.items; track $index; let i = $index) {
  @let actionKey = state.itemKeys?.[i] ?? item;
  <div class="mobile-drawer-overlay__item" (pointerdown)="onMobileDrawerItemPointerDown($event, actionKey)"
    (pointerup)="onMobileDrawerItemPointerUp($event, actionKey)" (click)="onMobileDrawerItemDomClick($event, actionKey)">{{ item }}</div>
  }
  <!-- NEWCODE -->
```

---

### File 3: `src/app/module/business/game/phaser/layout/ui.ts`

#### 3A. Import `SettingsSubmenuActionEnum`
**Before** (line 16):
```ts
import { HamburgerMenuActionKey, HudActionKey, HudImageButton, InstructionPanelButtonState, LayoutStaticUiOptions, PassButtonStateOptions, PlayerLabelOverlayState, PointsOverlayState, TableSeat, UiLayoutCallbacks, WallCountOverlayState } from "../scenes/type";
```

**After**:
```ts
/* OLDCODE
import { HamburgerMenuActionKey, HudActionKey, HudImageButton, InstructionPanelButtonState, LayoutStaticUiOptions, PassButtonStateOptions, PlayerLabelOverlayState, PointsOverlayState, TableSeat, UiLayoutCallbacks, WallCountOverlayState } from "../scenes/type";
OLDCODE */
/* NEWCODE */
import { HamburgerMenuActionKey, HudActionKey, HudImageButton, InstructionPanelButtonState, LayoutStaticUiOptions, PassButtonStateOptions, PlayerLabelOverlayState, PointsOverlayState, SettingsSubmenuActionEnum, TableSeat, UiLayoutCallbacks, WallCountOverlayState } from "../scenes/type";
/* NEWCODE */
```

#### 3B. Add `getSettingsSubmenuEntries()` helper
**Before** (lines 4864–4876):
```ts
  private getSettingsItems(): readonly string[] {
    return [
      this.getAutoPickLabel(),
      "Turn On Microphone",
      /* OLDCODE
      "Turn On Game Audio",
      OLDCODE */
      /* NEWCODE */
      this.getGameAudioLabel(),
      /* NEWCODE */
      "Change Background",
      "Change Tiles",
      "Restart Game",
      "Call Dead Hand",
      "Help",
    ];
  }
```

**After**:
```ts
  /* NEWCODE */
  private getSettingsSubmenuEntries(): readonly {
    readonly key: SettingsSubmenuActionEnum;
    readonly label: string;
  }[] {
    return [
      { key: SettingsSubmenuActionEnum.TOGGLE_AUTO_PICK, label: this.getAutoPickLabel() },
      { key: SettingsSubmenuActionEnum.TOGGLE_MICROPHONE, label: "Turn On Microphone" },
      { key: SettingsSubmenuActionEnum.TOGGLE_GAME_AUDIO, label: this.getGameAudioLabel() },
      { key: SettingsSubmenuActionEnum.CHANGE_BACKGROUND, label: "Change Background" },
      { key: SettingsSubmenuActionEnum.CHANGE_TILES, label: "Change Tiles" },
      { key: SettingsSubmenuActionEnum.RESTART_GAME, label: "Restart Game" },
      { key: SettingsSubmenuActionEnum.CALL_DEAD_HAND, label: "Call Dead Hand" },
      { key: SettingsSubmenuActionEnum.HELP, label: "Help" },
    ];
  }
  /* NEWCODE */

  private getSettingsItems(): readonly string[] {
    return this.getSettingsSubmenuEntries().map((entry) => entry.label);
  }
```

#### 3C. Emit `itemKeys` in `layoutHudDropdown()` and `layoutMobileActionDrawer()`
**Before** (`layoutHudDropdown`):
```ts
    const dropdownItems = action.key === "settings" ? this.getSettingsItems() : action.items;
    ...
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x,
      y: y + pointerHeight,
      width,
      height,
      title: action.label.toUpperCase(),
      items: dropdownItems ?? [],
    });
```

**After** (`layoutHudDropdown`):
```ts
    /* OLDCODE
    const dropdownItems = action.key === "settings" ? this.getSettingsItems() : action.items;
    OLDCODE */
    /* NEWCODE */
    const settingsEntries = action.key === "settings" ? this.getSettingsSubmenuEntries() : undefined;
    const dropdownItems = settingsEntries ? settingsEntries.map((entry) => entry.label) : action.items;
    const dropdownKeys = settingsEntries ? settingsEntries.map((entry) => entry.key) : undefined;
    /* NEWCODE */
    ...
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x,
      y: y + pointerHeight,
      width,
      height,
      title: action.label.toUpperCase(),
      items: dropdownItems ?? [],
      /* NEWCODE */
      itemKeys: dropdownKeys,
      /* NEWCODE */
    });
```

**Before** (`mobileActionDrawerItems()` & `layoutMobileActionDrawer()`):
```ts
  private mobileActionDrawerItems(): readonly {
    readonly label: string;
    readonly action: HudActionKey;
    readonly normalTexture: string;
    readonly activeTexture: string;
    readonly isSubmenuItem: boolean;
  }[]
```
and in `layoutMobileActionDrawer()`:
```ts
    this.callbacks.onMobileDrawerOverlay?.({
      visible: true,
      x: drawerX,
      y: drawerY,
      width,
      height,
      title: drawerTitle,
      items: drawerItems.map((item) => item.label),
    });
```

**After**:
Add `readonly submenuKey?: SettingsSubmenuActionEnum;` to the row item in `mobileActionDrawerItems()`, populate `submenuKey: SettingsSubmenuActionEnum.BACK` for `"‹ Back"` and `submenuKey: entry.key` for each entry in `this.getSettingsSubmenuEntries()`, store `label.setData("submenuKey", item.submenuKey)` in `layoutMobileActionDrawer()`, and emit:
```ts
      items: drawerItems.map((item) => item.label),
      /* NEWCODE */
      itemKeys: isSettingsSubmenu
        ? drawerItems.map((item) => item.submenuKey ?? item.label)
        : undefined,
      /* NEWCODE */
```

#### 3D. Replace label string comparisons with `SettingsSubmenuActionEnum` switch
**Before** (`handleHtmlDrawerItem` in `ui.ts`):
```ts
    if (label === "Turn On Auto Pick" || label === "Turn Off Auto Pick") {
      const nextEnabled = label === "Turn On Auto Pick";
      this.callbacks.onToggleAutoPick?.(nextEnabled);
      this.closeMobileDrawers();
      return;
    }
    if (label === "Turn On Game Audio" || label === "Turn Off Game Audio") {
      const nextEnabled = label === "Turn On Game Audio";
      this.callbacks.onToggleGameAudio?.(nextEnabled);
      this.closeMobileDrawers();
      return;
    }
```

**After**:
```ts
    /* NEWCODE */
    switch (label) {
      case SettingsSubmenuActionEnum.BACK:
        this.mobileActionSubmenu = undefined;
        this.renderOpenMenusNow();
        return;
      case SettingsSubmenuActionEnum.TOGGLE_AUTO_PICK:
        this.callbacks.onToggleAutoPick?.(!this.autoPickEnabled);
        this.closeMobileDrawers();
        return;
      case SettingsSubmenuActionEnum.TOGGLE_GAME_AUDIO:
        this.callbacks.onToggleGameAudio?.(!this.gameAudioEnabled);
        this.closeMobileDrawers();
        return;
      case SettingsSubmenuActionEnum.RESTART_GAME:
        this.closeMobileDrawers();
        this.callbacks.onHamburgerMenuAction?.("restart-game");
        return;
      case SettingsSubmenuActionEnum.CALL_DEAD_HAND:
        this.closeMobileDrawers();
        this.callbacks.onHudAction?.("dead-hand");
        return;
      case SettingsSubmenuActionEnum.HELP:
        this.closeMobileDrawers();
        this.callbacks.onHudAction?.("help");
        return;
    }
    /* NEWCODE */
```
(And update the Phaser fallback handlers in `createMobileActionMenu` and `layoutHudDropdown` to read `submenuKey` and dispatch via the same enum.)

---

## 4. Verification Plan

1. `tsc --noEmit` (Node v24.16.0): 0 TypeScript errors.
2. Desktop & Mobile Settings submenu:
   - Clicking **Turn On/Off Auto Pick** triggers `setAutoPick(!this.autoPickEnabled)`.
   - Clicking **Turn On/Off Game Audio** triggers `setGameAudio(!this.gameAudioEnabled)`.
   - Clicking **Restart Game**, **Call Dead Hand**, **Help**, and **‹ Back** continues to work identically.
