# Phase 23 — Fix iOS Safari Safe Area Tinting After Toast Alerts (`theme-color` Only)

## Goal
Prevent iOS Safari from sampling red/yellow/blue toast alert colors (`ngx-toastr`) into the top safe-area / status bar while keeping the Capacitor mobile app's toast position **100% unchanged** and supporting both **light** and **dark** modes.

---

## 1. `src/index.html`

### Before (`L20-L24` & pre-paint script)
- No `<meta name="theme-color">` tags.

### After
- Added light and dark `<meta name="theme-color">` tags:
  - `#FFFFFF` for `(prefers-color-scheme: light)`
  - `#14172B` for `(prefers-color-scheme: dark)`
- Updated the pre-paint inline script to sync `meta[name="theme-color"]` before first paint when an explicit `light`/`dark` mode is stored.

---

## 2. `src/app/base/theme/state.ts`

### Before (`L143-L148`)
- `themeEffect` only updated `data-bfw-theme-mode` and `data-bfw-theme-preference` on `document.body`.

### After
- `themeEffect` also updates `meta[name="theme-color"]` `content` (`#14172B` for `dark`, `#FFFFFF` for `light`), keeping iOS Safari / Android Chrome status bars synced whenever the user switches theme or system mode changes.
- `.toast-container` CSS is **not** modified, so Capacitor iOS/Android toast positioning remains 100% untouched.
