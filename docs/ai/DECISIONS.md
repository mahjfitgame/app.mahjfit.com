# Architectural Decisions Record: Mahjfit Client

This document records the architectural and design decisions established from existing codebase documentation, comments, commit history, and verified implementation evidence.

---

### DEC-001: Hybrid Phaser 4 Canvas + Angular HTML Overlays
- **Decision**: Render table graphics, tiles, wood textures, discard containers, and animations inside a Phaser 4 WebGL/Canvas canvas, while rendering interactive HUD controls, instruction panels, claim buttons, modals, and debug tools as Angular HTML/CSS overlays positioned absolutely above the canvas.
- **Date / Origin**: Inception / Core application architecture.
- **Evidence**:
  - `src/app/module/business/game/phaser/component.ts` (Instantiates `Phaser.Game` inside `#host`).
  - `src/app/module/business/game/phaser/template.html` (Embeds `#host` canvas followed by `@if` HTML overlay elements).
  - `src/app/module/business/game/phaser/layout/ui.ts` (Calculates absolute pixel bounding boxes passed to Angular signals).
- **Rationale**: Phaser provides fast, hardware-accelerated 2D tile manipulation, sprite batching, and tweening. Angular HTML overlays provide crisp vector typography, accessibility, standard browser input handling, and seamless integration with Angular Signals without requiring complex canvas text rendering or font rasterization.
- **Status**: **ACTIVE**

---

### DEC-002: Server-Authoritative State Synchronization via WebSockets
- **Decision**: The backend NestJS server owns all game state transitions. The client never locally mutates or commits gameplay facts (discards, turns, picks, claims). The client emits intents via WebSocket (`publishAction*`) and updates its reactive state only upon receiving verified server broadcast frames (`subscribePlay`, `subscribePersonal`).
- **Date / Origin**: 2026 Architectural review.
- **Evidence**:
  - `docs/game-architecture-analysis-report.md` (Decision table: "Game truth: The server is authoritative for turn, tiles, wall, claims, passes, scores, and legal actions. Phaser: Renderer + input-intent emitter only.")
  - `src/app/module/business/game/state/state.ts` (Methods `publishDiscardTile`, `publishPickTile`, `publishClaimAction` send actions to `api.sdk.graphql.ws` without locally mutating `_play` or `_personal`).
- **Rationale**: Eliminates cheating, client desynchronization, and split-brain states across multiplayer participants.
- **Status**: **ACTIVE**

---

### DEC-003: Component-Scoped Game Services via `BM_GAME_PROVIDER`
- **Decision**: Scope `BMGameState`, `BMGameService`, `GameHeptic`, and `BMGameRoute` to `BMGameComponent` via `BM_GAME_PROVIDER` rather than root singletons (`providedIn: 'root'`).
- **Date / Origin**: Initial game modularization.
- **Evidence**:
  - `src/app/module/business/game/provider.ts` (`BM_GAME_PROVIDER = [BMGameRoute, BMGameState, GameHeptic, BMGameService]`).
  - `src/app/module/business/game/component.ts` (Line 26: `providers: [BM_GAME_PROVIDER]`).
  - `src/app/module/business/game/state/state.ts` (`@Service({ autoProvided: false })`).
- **Rationale**: Ensures complete state isolation between game instances. When a user exits to `/home` or starts a new game, the entire state tree, timers, and WebSocket listeners are torn down and garbage-collected.
- **Status**: **ACTIVE**

---

### DEC-004: Strict Code Preservation Policy (`OLDCODE` / `NEWCODE`)
- **Decision**: When altering existing logic or styles, developers and AI agents must NOT delete existing code. Instead, previous code must be commented out and labeled with `OLDCODE`, while replacement code is tagged with `NEWCODE`.
- **Date / Origin**: Workspace rules (`.agents/AGENTS.md`).
- **Evidence**:
  - `.agents/AGENTS.md` (Line 2: "Do not remove the existing code just comment out the code and add comment 'OLDCODE', and with the new code add the comment 'NEWCODE'").
  - Ubiquitous instances throughout `service.ts`, `scene.ts`, `template.html`, and `ui.ts`.
- **Rationale**: Allows rapid comparison, instant rollback during pair-programming, and transparent audit trails in active working files.
- **Status**: **ACTIVE & MANDATORY**

---

### DEC-005: Four-Area Modular Architecture & Route Segregation
- **Decision**: Isolate top-level application concerns into four distinct Area Registries (`AuthAreaRegistry`, `OpenAreaRegistry`, `PrivateAreaRegistry`, `ProtectedAreaRegistry`). Own the catch-all `**` wildcard route strictly at the root level of `AreaRoute` pointing to `HttpStatusNotFoundRoute`.
- **Date / Origin**: 2026-08-16 fix documented in `src/app/area/route.ts`.
- **Evidence**:
  - `src/app/area/route.ts` (Lines 50-56: "OWNED HERE, so no module can ever place a route after it. A module contributing '**' mid array is what made /503 unreachable on 2026-08-16").
- **Rationale**: Guarantees deterministic route evaluation and prevents individual feature modules from preempting critical fallback routes.
- **Status**: **ACTIVE**

---

### DEC-006: Tailwind CSS v4 with Global `tw:` Prefix
- **Decision**: Adopt Tailwind CSS v4 using the `@import "tailwindcss" prefix(tw);` directive, requiring all Tailwind utility classes to bear the `tw:` prefix.
- **Date / Origin**: Frontend styling migration.
- **Evidence**:
  - `src/tailwind.css` (Line 12: `@import "tailwindcss" prefix(tw);`).
  - `.agents/style-typography.md` (Mandatory design system rules).
- **Rationale**: Prevents name collisions between Tailwind utility classes and Angular Material classes, legacy CSS components, or Phaser style tokens.
- **Status**: **ACTIVE & MANDATORY**

---

### DEC-007: Pre-Packed Texture Atlases (1x and 2x) for Sharp Rendering
- **Decision**: Pack all 152 Mahjong tile textures into sprite atlases (`tiles_1x` and `tiles_2x`) and select the appropriate resolution dynamically based on device display width and pixel ratio.
- **Date / Origin**: Asset pipeline optimization.
- **Evidence**:
  - `src/app/module/business/game/const.ts` (`TILE_ATLAS_1X_KEY`, `TILE_ATLAS_2X_KEY`).
  - `src/app/module/business/game/service.ts` (`selectTileAtlas`).
  - `public/assets/game/tiles/1x/` and `public/assets/game/tiles/2xnew/`.
- **Rationale**: Reduces hundreds of individual HTTP texture requests to two cached atlas files. Provides crisp tile iconography on Retina mobile and tablet screens while conserving GPU memory on low-power mobile devices.
- **Status**: **ACTIVE**

---

### DEC-008: Audio Sprites for Low-Latency Sound Playback
- **Decision**: Bundle tile announcement speech and UI sound effects into audio sprites (`tiles.json` / `effects.json`) with WebM and MP3 formats, managed by `PhaserSound`.
- **Date / Origin**: Audio performance optimization.
- **Evidence**:
  - `src/app/module/business/game/phaser/sound.ts` (`audioSprite('tiles')`, `audioSprite('effects')`).
  - `public/assets/sounds/tiles.json`, `effects.json`.
- **Rationale**: Prevents mobile audio latency, eliminates audio playback limits on iOS WebViews, and ensures immediate feedback when tiles are discarded or picked.
- **Status**: **ACTIVE**

---

### DEC-009: Vitest as Application Unit Test Framework
- **Decision**: Use Vitest (`vitest: ^4.0.8`) with JSDOM as the primary unit test runner instead of Karma / Jasmine.
- **Date / Origin**: Modernization of Angular build and test pipeline.
- **Evidence**:
  - `package.json` (`"test": "npm run sync.i18n && ng test"` with `vitest` in `devDependencies`).
  - `src/app/module/business/game/phaser/claim-queue.spec.ts` (Imports `describe, it, expect, vi` from `vitest`).
- **Rationale**: Dramatically faster execution, instantaneous watch mode, modern ESM support, and compatibility with modern Node environments.
- **Status**: **ACTIVE**

---

### DEC-010: Debug Sidebar Panel & Raw Payload Diagnostic Tool
- **Decision**: Implement a collapsible developer debug sidebar directly in the game shell when `environment.DEBUG === true`, exposing live signals, server revisions, raw payloads, and a single-click email reporter.
- **Date / Origin**: Commit `f4f24ec: Added new development tab in the debug panel to trace the proper state`.
- **Evidence**:
  - Git commit `f4f24ec`.
  - `src/app/module/business/game/component.ts` (`isDebugEnvironment`, `toggleDebug`, `sendDebugEmail`).
  - `src/app/module/business/game/template.html` (`<aside class="debug-panel">`).
  - `src/app/module/business/game/state/state.ts` (`captureDevelopmentPayload`, `development_with_actual_tiles`).
- **Rationale**: Provides immediate diagnosis of state desynchronization during QA and bot simulation without requiring attached IDE debuggers or invasive console logging.
- **Status**: **ACTIVE**

---

### DEC-011: Open Area Layout Mirrors the Private Area (Shell + `nav/` + Body-Only Modules)
- **Decision**: The open area gets a real layout shell (`src/app/area/open/{component,state,service,const,template}`) and an `open/nav/` folder with the same six files and roles as `private/nav/` (state + service provided on the layout via `OPEN_NAV_PROVIDER`, component with a `position` input and no providers). Each module under `src/app/module/business/` holds only its body.
- **Date / Origin**: 2026-12-03, from the approved `design-html` trial. Plan: `docs/OPEN_AREA_LAYOUT_PLAN.md`.
- **Evidence**: `src/app/area/open/component.ts` (providers), `src/app/area/open/nav/*`, `src/app/module/business/home/template.html`.
- **Rationale**: One pattern across areas; the header/footer are written once for every open page.
- **Status**: **ACTIVE**

---

### DEC-012: Static HTML for Open-Area Content Until the API Exists
- **Decision**: Menus, copy, and social / app-store links are written directly in the HTML. No `type.ts`, no const arrays, no i18n keys and no env/config keys for this content. Placeholder pages use `href="#"`. The newsletter form is HTML only.
- **Date / Origin**: 2026-12-02, user direction while reviewing the plan (revisions 2–4).
- **Evidence**: `src/app/area/open/template.html`, `src/app/area/open/nav/template.html`, `src/app/module/business/home/template.html`.
- **Rationale**: The content will come from an API whose shape isn't known yet; typed models now would be rewritten later. When it lands, menu items move into `OpenNavState` the same way `PrivateNavState` builds its menus.
- **Status**: **ACTIVE (temporary until the content API exists)**

---

### DEC-013: Home Renders at `/` (No `/home` URL) and Full-Screen Pages Hide the Header/Footer
- **Decision**:
  1. `BMHomeRoute` owns `url_slug: ''` and renders in place at `/`; `OpenAreaRoute` keeps no `default_child_key` (a second `path: ''` redirect entry would self-redirect).
  2. The open layout hides its header/footer for `/game`, `/game/:gkeyid`, `/403`, `/404`, `/503` via a URL-derived `noHeaderFooter` computed, without editing those modules and without moving the `<router-outlet>`.
  3. `design-html/` is kept as physical reference code but unregistered (no registry row).
- **Date / Origin**: 2026-12-02/03, user answers Q1 (hide header/footer on full-screen pages: yes), Q2 (no `/home`), and the P5 instruction to keep `design-html` unwired.
- **Evidence**: `src/app/module/business/home/slug.ts`, `src/app/area/open/route.ts` (doc block), `src/app/area/open/state.ts` (`noHeaderFooter`), `src/app/area/open/registry.ts` (OLDCODE row), `no_header_footer` on each page's `nav()`.
- **Rationale**: Cleaner public URL; the game and status pages are full-screen designs; a single outlet avoids re-creating `BMGameComponent` (INV-004, INV-013).
- **Status**: **ACTIVE**

---

### DEC-014: Profile Forms Use `ui-input` Field Objects; `form-fields` Removed
- **Decision**:
  1. Forms are `UiInputObjType` field objects rendered by `ui-input-form-component` (same as the reference project). `src/app/base/form-fields/` is deleted.
  2. Phone dial codes are stored and picked as the `phone_code` string (`"91"`), not a country-phone-code id.
  3. No profile banner/cover: the SDK has only `FILE_PROFILE_PHOTO`.
- **Date / Origin**: 2026-12-08, user direction while planning the profile module.
- **Evidence**: `src/app/module/business/profile/account/state.ts`, `src/app/module/shared/geo/country-phone-code/utility.ts`.
- **Rationale**: `ui-input` is identical to the reference's and already used by CRUD; the SDK's `*_cc` columns are strings.
- **Status**: **ACTIVE**


---

### FAQ: one nested query, plain-text answers
- **Decision**: load FAQs with a single `faqCategory.find` selecting `fr_faqs`; render `answer` as plain text (`whitespace-pre-line`), no `innerHTML`.
- **Date / Origin**: 2026-12-19, user choice while planning the FAQ page.
- **Evidence**: `src/app/module/business/faq/state.ts`, `template.html`.
- **Rationale**: one request, no client grouping, no HTML sanitising risk.
- **Status**: **ACTIVE**

---

### DEC-015: Session Expiry Follows the Server Clock (`servertime` Header + Gap)
- **Decision**:
  1. Every API response carries `servertime` (epoch ms, lowercase, no `x-` prefix, same naming as `reqresid`/`csrft`), exposed through CORS.
  2. The frontend keeps the gap "server minus device" (`ContextProfileState.serverTimeOffset`, runtime only), not the raw value: `server now = Date.now() + gap` stays current between responses.
  3. Expiry checks compare in server time (`getServerTimeNow() < exp`); cookie expiries are written in device time (`exp - gap`), because the browser deletes cookies by the device clock.
  4. `servertime` is never stored in the SDK server store (a stored clock is stale at once, same reason as `reqresid`).
- **Date / Origin**: 2026-12-24, ported from the parent codebase plan (`docs/server-time-header-v1.md`) at user direction.
- **Evidence**: `libs/src/context-profile/state.ts` (`_serverTime`, `_serverTimeOffset`, `localContextAuthenticated`), `src/app/app.service.ts` (`registerAfterApiResponseInterceptor`); backend `libs/library-app/src/req-res-cls/service.ts`; SDK `src/core/utility/response.ts`.
- **Rationale**: a wrong device clock must not sign a user out (or revoke a valid session through `AreaGuard.CanMatchUnauthenticated`). The value only steers the UI; the server still checks every token with its own clock.
- **Status**: **ACTIVE**

---

### DEC: Captcha on public forms through a `libs` library
- **Decision**: `AppSignup`, `AppSignin`, `AppStepSigninUser`, `AppForgotPassword` and `LeadCreate` require a captcha token, sent in the `captcha-token` request header. The API uses `@CaptchaProtected()` from `libs/library-app/src/captcha/`; the frontend uses `<captcha-component />` and `CaptchaService` from `libs/src/captcha/`.
- **Vendor**: Cloudflare Turnstile, kept in one file per repo (`cloudflare.turnstile.ts`, `cloudflare-turnstile.ts`). A vendor change also needs new CSP domains in `src/index.html` and `src/index.production.html`.
- **Switches**: API `CAPTCHA_ENABLED`, `CAPTCHA_SECRET_KEY`; frontend `CAPTCHA_SITE_KEY` (empty = off). The API blocks the request if the vendor cannot be reached.
- **Status**: **ACTIVE** in code, switched off on the API until keys are set.

## Third-party CSS loads with its feature (2027-01-02)

- **Decision**: a package stylesheet used by only some screens is not `@use`d in a theme. Declare it in `third-party-style.ts` beside the feature (`import css from '…' with { loader: 'text' }`) and load it with `LazyStyleService`. Theme overrides stay in the theme; the service inserts package CSS before the app stylesheets so they still win.
- **Why not component `styleUrl`**: Uppy's CSS exceeds the `anyComponentStyle` budget (32 kB).
