# Before & After Plan: Collapsible Header for All Devices (Desktop, Tablet & Mobile)

## 1. Context & User Goal
- **User Request:**
  "For desktop and tablet devices where it full header and actions are manage with separate icons, no action button. Means the header design is same as it now.
  Just need to hide and show that heade collapse, so make the current header collapsable same like mobile device. we don't have to change the layout of header for now.
  Default invisible and when click on arrow down it visible the header and when click arrow up"
- **Goal:**
  - Preserve the existing header layout designs (Desktop/Tablet keep full header with separate action icons; Mobile keeps compact layout with 3-dot action button).
  - Enable header collapse/expand on **all devices** (Desktop, Tablet, Mobile) identically:
    - Default: Collapsed (invisible header bar).
    - Down arrow (`keyboard_arrow_down`): Clicking it expands the header bar.
    - Up arrow (`keyboard_arrow_up`): Clicking it collapses the header bar.
    - Wall counter remains visible at all times in its designated position.

---

## 2. Invariants & Rules
1. **Strictly DO NOT read or follow `todo/Frontend Development.txt`**.
2. **Strictly NEVER remove existing code**: Comment out existing code with `/* OLDCODE ... OLDCODE */` and wrap new code with `/* NEWCODE ... NEWCODE */`.
3. Code must be simple, clear, and easy to maintain by a 6-month developer.
4. Verify with `npx tsc -p tsconfig.app.json --noEmit`.

---

## 3. Analysis: Before vs. After

### Area 1: Header Collapse & Toggle (`src/app/module/business/game/phaser/scenes/scene.ts`)
#### Before:
- `toggleMobileHeader()` had guard `if (!this.layout?.metrics.isMobile) return;` which disabled collapse/expand on desktop and tablet.
- `layoutMobileHeaderToggle()` had guard `if (!this.layout || !this.layout.metrics.isMobile)` which hid the toggle button on desktop and tablet.
- `setMobileHeaderVisible(!this.mobileHeaderCollapsed || !this.layout.metrics.isMobile)` kept desktop header permanently visible.
- `onMobileHeaderChanged(this.layout.metrics.isMobile && this.mobileHeaderCollapsed)` only notified host for mobile.

#### After:
- `toggleMobileHeader()` allows toggling on all devices when `this.layout` exists.
- `layoutMobileHeaderToggle()` renders the down/up toggle arrow button on all devices:
  - In landscape: Centered in the gap between `leftExposure` and `topExposure` (`(leftExposureRight + topExposure.x) / 2`), matching the wall counter symmetrically.
  - In portrait: Positioned below top exposure on the left (`topExposure.x + 18`, `topExposure.y + topExposure.height + 22`).
- `setMobileHeaderVisible(!this.mobileHeaderCollapsed)` controls header overlay visibility on all devices (hidden by default, shown when expanded).
- `onMobileHeaderChanged(this.mobileHeaderCollapsed)` applies `.mobile-header-collapsed` to hide logo and header elements on all devices when collapsed.

---

### Area 2: Dropdown Cleanup on Collapse (`src/app/module/business/game/phaser/layout/ui.ts`)
#### Before:
- `closeMobileDrawers()` only reset mobile drawer states.
#### After:
- `closeMobileDrawers()` also resets `this.activeHudDropdown = undefined;` so desktop settings dropdown closes if open when collapsing.

---

### Area 3: Hint Tooltip Dismiss on Collapse (`src/app/module/business/game/phaser/component.ts`)
#### Before:
- `setMobileHeaderCollapsed(collapsed)` only toggled host class and logo hidden state.
#### After:
- `setMobileHeaderCollapsed(collapsed)` additionally dismisses the hint tooltip if `collapsed === true`.

---

### Area 4: Table Uses Space & Header Overlays Table (`src/app/module/business/game/phaser/layout/game.ts` & `ui.ts`)
#### Before:
- `tableOuter.y` was set to `safeTop + hudHeight` on desktop and tablet, reserving 54-86px permanently at the top and leaving an empty blue blank area when collapsed.
- `scene.ts` drew a static blue rectangle on `gBg` at `(hud.x, hud.y, hud.width, hud.height)`.
- `ui.ts` restricted `mobileHeaderBackground` to `layout.metrics.isMobile`.

#### After:
- `tableOuter.y` is set to `safeTop` on desktop and tablet (matching mobile), allowing the table, top exposure, and full-height side exposures to utilize the entire screen height without any blank blue space.
- Static header fill on `gBg` removed.
- `ui.ts` enables `mobileHeaderBackground` (depth 20) on all devices when expanded, overlaying the table cleanly, and hiding when collapsed.

---

## 4. Verification Plan
- Run `npx tsc -p tsconfig.app.json --noEmit` to verify type safety.
