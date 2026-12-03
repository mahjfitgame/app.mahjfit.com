# Open Area Layout + Home Module: Implementation Plan (simplified)

> Status: **IMPLEMENTED 2026-12-03 (P0–P6).** See §9 for what differed from the plan.
> Date: 2026-12-02 · Branch: `me` · Revision 10 (implemented, see §9)

## 0. Goal

Turn the approved trial page `src/app/area/open/design-html/` into the real implementation:

| Trial (design-html) | Goes to |
| :--- | :--- |
| `<header>` + `<footer>` | `src/app/area/open/template.html` (default layout for every open page) |
| Hamburger menu items | `src/app/area/open/template.html` (must stay there, see §1 F4) |
| Footer link columns | `src/app/area/open/nav/template.html` (same idea as `private/nav`) |
| `<main>` sections (hero, workout, love, beta) | `src/app/module/business/home/template.html` |

### Simplification rules (revision 2)

- **Copy, menus and content are written directly in the HTML.** No types, no const arrays, no
  i18n keys for this content. It will come from an API later, and the shape isn't known yet.
- **Social and app store urls are written directly in the HTML too** (revision 4). No env keys and
  no `libs/src/conf` changes. They are `href="#"` until you have the real urls; each one is a
  one-line change in `open/template.html`.
- **Menus are public pages only.** The signed-in menu items from the design (Start New Game, Daily
  Workout, Leaderboard, My Account, My Friends, Settings, the header quick actions, and the footer's
  Leaderboards / Challenges) are **left out**. A separate signed-in header menu will be designed later.

| Menu | Items |
| :--- | :--- |
| Header hamburger (everyone, signed in or not) | Play For Free · Premium Plan · ─ · How to Play · FAQs · Contact Us |
| Footer "Game" | Play For Free · Premium Plan |
| Footer "Support" | FAQs · Contact Us · Privacy · Terms |

"Play For Free" links to `/game` (the guard sends signed-out users to sign in). Every other page
doesn't exist yet, so it's `href="#"` until the page is built.
- **The newsletter form is HTML only.** `(submit)` just prevents the page reload. Saving through an
  API comes later.
- **TypeScript only where something has to work:** route urls, the "bare" switch for full-screen
  pages, and the signed-in user's name and initial.

The pixel-perfect bar is the design-html page as it renders today. **Every `tw:` class is copied
over unchanged.**

---

## 1. Findings that still shape the code

| # | Finding | Handling |
|---|---|---|
| F1 | `src/theme/open/_layout.scss:78-111` styles direct `open-area-layout-component > header / main / footer` (solid header, 1200px main and footer). The trial never triggered these rules. | Wrap everything in one root `<div>`, like `private/template.html:2`. The theme file isn't touched. |
| F2 | `/game`, `/game/:gkeyid`, `/403`, `/404`, `/503` are children of the open layout and are full-screen designs. | `bare` mode: no header/footer for those pages. A short registry-key list in `open/const.ts`; the modules themselves aren't touched. |
| F3 | Moving `<router-outlet>` between `@if` branches re-creates the routed component, which for `/game` means a second `GameState`, a second socket join and a second Phaser board (INV-004, INV-013). | **Exactly one `<router-outlet>`, never inside an `@if`.** Only the header and footer are conditional. |
| F4 | `mat-menu` only handles `mat-menu-item`s in its own template (keyboard focus, arrow keys). | Hamburger items stay inline in `open/template.html` and read `nav.state`, the same way private's avatar menu reads `nav.state.onboardingNav`. |
| F7 | `/open/assets/brand/logo/logo-tagline.svg` (footer) was missing. | **Resolved**: you added it (`public/open/assets/brand/logo/logo-tagline.svg`, 13 KB). |
| F8 | `ctxp.state.user_monogram_avatar` falls back to `Math.random()`, so it changes on every render. | `state.ts` exposes `userFirstName` / `userInitial` as `computed`s. |
| F9 | `FoundationModuleStateType` (`libs/src/foundation/module/type.ts:458-464`) requires `conf`, `log`, `gpbs`, `ctxp` **and** `api`. A state class without `gpbs` / `api` fails to compile (TS2420). | Both new states (§3.5, §3.15) inject all five, same as `PrivateAreaLayoutState` and `UrlState`. |
| F10 | The game hard-codes `router.navigate(['/home'])` in 4 places (Exit Game button, game start failure, "No game found" ×2). With Home at `/`, `/home` falls through `'**'` to `/404`. | §3.21: the 4 calls switch to `HomeRoute.absolutePathArr()` (`OLDCODE`/`NEWCODE`). |
| F11 | `FoundationModulePath.of(key)` returns `'/'` for a key that isn't in the path map (`segments()` falls back to `''`). An unregistered key in the bare list would make **Home** bare. | Every bare key must be a row in `OpenAreaRegistry.modules`; noted in §3.4. |

Dropped from revision 1 because they're no longer needed: the typed nav model, the placeholder
resolver, `HomeRoute.resolve()` (no module i18n to wait for), the
`GL.AREA.OPEN` i18n block, newsletter state, fit-level state, and the `home/type.ts` content arrays.

---

## 2. File list

| File | Action | Size |
| :--- | :--- | :--- |
| `src/app/area/open/const.ts` | **Rewrite**: store key + bare key list | ~20 lines |
| `src/app/area/open/state.ts` | **New**: `hideHeaderFooter`, `userFirstName`, `userInitial` | ~70 lines |
| `src/app/area/open/service.ts` | **New**: deps + 3 urls (home, sign in, sign up) | ~35 lines |
| `src/app/area/open/component.ts` | **Rewrite** | ~40 lines |
| `src/app/area/open/template.html` | **Rewrite**: header + `<main>` + footer | HTML |
| `src/app/area/open/style.scss` | **Rewrite**: comment only | 2 lines |
| `src/app/area/open/route.ts` | **Edit** (`OLDCODE`/`NEWCODE`): doc comment only, `default_child_key` stays out | comment |
| `src/app/area/open/registry.ts` | **Edit** (`OLDCODE`/`NEWCODE`), last phase: drop `DesignHtmlRoute` | 6 lines |
| `src/app/area/open/nav/state.ts` | **New**: `gameUrl` (menu urls) | ~20 lines |
| `src/app/area/open/nav/service.ts` | **New**: state + position enum | ~12 lines |
| `src/app/area/open/nav/provider.ts` | **New**: `OPEN_NAV_PROVIDER` | ~8 lines |
| `src/app/area/open/nav/component.ts` | **New** | ~35 lines |
| `src/app/area/open/nav/template.html` | **New**: footer columns | HTML |
| `src/app/area/open/nav/style.scss` | **New**: empty | — |
| `src/app/module/business/home/component.ts` | **Rewrite** | ~30 lines |
| `src/app/module/business/home/template.html` | **Rewrite**: 4 body sections | HTML |
| `src/app/module/business/home/style.scss` | **Rewrite**: `:host` flex column | ~10 lines |
| `src/app/module/business/home/state.ts` | **Rewrite**: bare skeleton | ~30 lines |
| `src/app/module/business/home/service.ts` | **Rewrite**: i18n hook + `signupUrl` | ~45 lines |
| `src/app/module/business/home/const.ts` | **Keep** (store key + i18n key, unchanged) | — |
| `src/app/module/business/home/slug.ts` | **Edit** (`OLDCODE`/`NEWCODE`): `SLUG_HOME = ''` | 4 lines |
| `src/app/module/business/home/route.ts` | **Edit** (`OLDCODE`/`NEWCODE`): doc comment above `nav()` | comment |
| `src/app/module/business/home/provider.ts` | **Keep** unchanged | — |
| `src/app/module/business/home/i18n/*.json` | **Rewrite**: keep only `HOME.MODULE.{TITLE,HINT}` | — |
| `public/i18n-runtime/app/module/business/home/*.json` | **Generated**: `npm run sync.i18n` (every `build*` / `start*` script runs it) copies the home i18n here. Not hand edited, but it shows up in `git diff` | — |
| `src/app/module/business/game/component.ts` | **Edit** (`OLDCODE`/`NEWCODE`): `/home` → `HomeRoute.absolutePathArr()` (line ~96), §3.21 | 1 call + import |
| `src/app/module/business/game/state/state.ts` | **Edit** (`OLDCODE`/`NEWCODE`): same, lines ~1779 and ~1822, §3.21 | 2 calls + import |
| `src/app/module/business/game/phaser/component.ts` | **Edit** (`OLDCODE`/`NEWCODE`): same, `onExitGame()` line ~3870, §3.21 | 1 call + import |
| `src/app/area/open/design-html/route.ts` | **Edit** (`OLDCODE`/`NEWCODE`), P0: `url_slug: ''` → `'design-html'` (temporary, deleted in P5) | 1 line |
| `src/app/area/open/type.ts` | **Not created** | — |
| `src/app/area/open/design-html/` | **Delete**, last phase, after the pixel check | — |

Not touched: `env/**` (all env files; `debug.env.ts` has uncommitted changes of yours),
`libs/src/conf/**`, `src/theme/**`, `src/lang/i18n/*.json`, `module/shared/http-status/**`.
In `module/business/game/**` only the 4 `/home` redirects change (§3.21), nothing else.

**Code-preservation rule:** the trial files in `area/open/` and `module/business/home/` are fully
rewritten, and `design-html/` is deleted in P5, as you asked. This is an **explicit, approved
exception** to AGENTS.md invariant 2 for these files only. Every edit to any other real file
(`route.ts`, `registry.ts`, `slug.ts`, `design-html/route.ts`, the 3 game files) is marked
`OLDCODE`/`NEWCODE`.

### 2.1 File-by-file match with `src/app/area/private/`

| File | Private | Open (this plan) | Same pattern? |
| :--- | :--- | :--- | :--- |
| `component.ts` | `PrivateAreaLayoutComponent`. Provides layout state, layout service and `PRIVATE_NAV_PROVIDER`. Injects `service` and `nav`. Logs in `ngOnInit` / `ngOnDestroy`. | `OpenAreaLayoutComponent`. Provides layout state, layout service and `OPEN_NAV_PROVIDER`. Injects `service` and `nav`. Logs in `ngOnInit` / `ngOnDestroy`. | Yes |
| `const.ts` | `PRIVATE_AREA_STATE_STORE_KEY = 'pal'`, `PAL_*` | `OPEN_AREA_STATE_STORE_KEY = 'oal'`, `OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS` | Yes |
| `state.ts` | `PrivateAreaLayoutState extends SignalStateService`, injects conf / log / gpbs / ctxp / api, same `████` sections | `OpenAreaLayoutState extends SignalStateService`, injects conf / log / gpbs / ctxp / api (+ `url`), all the same `████` sections (empty ones marked `n/a`). Only computeds (`bare`, `userFirstName`, `userInitial`). | Yes |
| `service.ts` | `PrivateAreaLayoutService`: `FoundationNavPositionEnum`, `state`, conf / log / ctxp / utility | `OpenAreaLayoutService`: the same fields, plus 3 urls | Yes |
| `template.html` | Root `<div>`, `██ [n] ██` sections, `<private-nav-component [position]="service.FoundationNavPositionEnum…">`, inline `mat-menu` reading `nav.state` | Root `<div>`, `██ [1-3] ██` sections, `<open-nav-component [position]="service.FoundationNavPositionEnum.BOTTOM">`, inline hamburger `mat-menu` reading `nav.state` | Yes |
| `style.scss` | File comment only | File comment only | Yes |
| `route.ts` | `default_child_key: 'DASHBOARD'` (redirects `/private`) | No `default_child_key`: Home owns `''` and renders at `/` (§3.10) | Same shape, different by design |
| `registry.ts` | `modules` + `navs()` + `build()` | Already the same shape. Only the `DesignHtmlRoute` row is commented out (P5). | Yes |
| `slug.ts` | `SLUG_PRIVATE_AREA` | `SLUG_OPEN_AREA` (unchanged) | Yes |
| `nav/state.ts` | `PrivateNavState`: plain `@Service`, menus from the registry | `OpenNavState`: plain `@Service`, `gameUrl` only (menus are HTML for now) | Yes |
| `nav/service.ts` | `PrivateNavService`: `FoundationNavPositionEnum`, `state`, expand helpers | `OpenNavService`: `FoundationNavPositionEnum`, `state` | Yes, smaller |
| `nav/provider.ts` | `PRIVATE_NAV_PROVIDER = [State, Service]` | `OPEN_NAV_PROVIDER = [State, Service]` | Yes |
| `nav/component.ts` | `service = inject(PrivateNavService)`, `position` input, no providers | `service = inject(OpenNavService)`, `position` input, no providers | Yes |
| `nav/template.html` | `@if (position() === service.FoundationNavPositionEnum.X)` | `@if (position() === service.FoundationNavPositionEnum.BOTTOM)` | Yes |
| `nav/style.scss` | Empty | Empty | Yes |
| `enum.ts` | `PrivateAreaLayoutSlotEnum` (portal slots) | **Not created**: the open layout has no portal slots | Not needed |
| `type.ts` | Module info and portal slot types | **Not created**: no types (your rule: plain HTML) | Not needed |
| `directive.ts` | `PrivateAreaLayoutDirective` (portal slots) | **Not created**: no portal slots | Not needed |

These three files can be added later in the same shape, if a page ever needs to push content into
the open header or footer.

Dropped from the current trial `open/component.ts`: `NotifyBannerComponent`. It's imported, but its
markup is already commented out in the trial template.

---

## 3. Code, file by file

### 3.1-3.3 Config: removed in revision 4

There are no `env/default.env.ts` or `libs/src/conf` changes. The social and app store urls are
plain `href`s in `open/template.html` (§3.8). The numbering below is kept so the other section
references still match.

---

### 3.4 `src/app/area/open/const.ts` (REWRITE)

```ts
// file: src/app/area/open/const.ts
import { GameRoute } from '@module/business/game/route';
import { HttpStatusForbiddenRoute } from '@module/shared/http-status/forbidden/route';
import { HttpStatusNotFoundRoute } from '@module/shared/http-status/not-found/route';
import { HttpStatusServiceUnavailableRoute } from '@module/shared/http-status/service-unavailable/route';
import { DesignHtmlRoute } from '@area/open/design-html/route'; // ⚠ TEMPORARY, removed in P5

export const OPEN_AREA_STATE_STORE_KEY = 'oal' as const;

// OAL: open area layout (same prefix style as private's PAL_)
/**
 * pages that render EDGE TO EDGE: no open header, no open footer.
 * ⚠ GAME also covers GAME_INSTANCE, /game/:gkeyid is a prefix match of /game
 * ⚠ every key MUST be a row in OpenAreaRegistry.modules. FoundationModulePath.of()
 *   answers '/' for an unknown key, and '/' would make HOME bare
 * ⚠ unknown urls are covered too: '**' redirects to /404, which is in this list
 */
export const OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS: readonly string[] = [
    GameRoute.registryKey,
    HttpStatusForbiddenRoute.registryKey,
    HttpStatusNotFoundRoute.registryKey,
    HttpStatusServiceUnavailableRoute.registryKey,

    // ⚠ TEMPORARY (P2 → P5): the design-html reference renders at /design-html with its
    // own header/footer, so it must not get the open layout's as well
    DesignHtmlRoute.registryKey,
];
```

In P5 the `DesignHtmlRoute` import and its row are wrapped in `OLDCODE`, the same way as §3.11.

### 3.5 `src/app/area/open/state.ts` (NEW)

```ts
// file: src/app/area/open/state.ts
import { computed, inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { UrlState } from "@libs/url/state";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { FoundationModulePath } from "@libs/foundation/module/path";
import { OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS, OPEN_AREA_STATE_STORE_KEY } from "@area/open/const";

@Service({ autoProvided: false })
export class OpenAreaLayoutState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    /** ⚠ all five are REQUIRED by FoundationModuleStateType (F9), drop one and it won't compile */
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);
    /** app-wide route signals (root singleton, provideUrlModule). ⚠ must stay above `hideHeaderFooter` */
    public readonly url = inject(UrlState);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = OPEN_AREA_STATE_STORE_KEY;

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████

    /**
     * true = header and footer are hidden. ⚠ the <router-outlet> never moves
     * url.routeUrl() re-derives once per navigation, so this does too
     */
    public readonly hideHeaderFooter = computed<boolean>(() => {
        const path = this.url.routeUrl().split(/[?#;]/)[0];

        return OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS.some((key) => {
            const base = FoundationModulePath.of(key);
            return path === base || path.startsWith(`${base}/`);
        });
    });

    /**
     * ⚠ not user_monogram_avatar, that getter falls back to Math.random()
     * ⚠ not user_fullname as the fallback either: it falls back to the EMAIL, which
     *   would render "Welcome back, jane@example.com!". username or nothing
     */
    public readonly userFirstName = computed<string>(() =>
        this.ctxp.state.statefulInfo()?.user?.fname?.trim() || this.ctxp.state.user_username || ''
    );
    public readonly userInitial = computed<string>(() => this.userFirstName().charAt(0).toUpperCase());

    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████
    // n/a. no setters: hideHeaderFooter and the user name are derived (computed), nothing to reset on destroy

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // n/a

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    // n/a
}
```

### 3.6 `src/app/area/open/service.ts` (NEW)

```ts
// file: src/app/area/open/service.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { UtilityService } from "@libs/utility/service";
import { FoundationNavPositionEnum } from "@libs/foundation/nav/enum";
import { OpenAreaLayoutState } from "@area/open/state";
import { HomeRoute } from "@module/business/home/route";
import { SigninRoute } from "@module/shared/preboarding/signin/route";
import { SignupRoute } from "@module/shared/preboarding/signup/route";

@Service({ autoProvided: false })
export class OpenAreaLayoutService {

    public FoundationNavPositionEnum = FoundationNavPositionEnum;

    public readonly state = inject(OpenAreaLayoutState);

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly utility = inject(UtilityService);

    /**
     * logo + auth links. menu urls live in nav/state.ts
     * ⚠ class fields are safe (Rule 7): DI builds this after AreaRoute.routes() filled FoundationModulePath
     */
    public readonly homeUrl = HomeRoute.absolutePathArr();
    public readonly signinUrl = SigninRoute.absolutePathArr();
    public readonly signupUrl = SignupRoute.absolutePathArr();

    constructor() {}
}
```

### 3.7 `src/app/area/open/component.ts` (REWRITE)

```ts
// file: src/app/area/open/component.ts
import { Component, inject, OnDestroy, OnInit } from "@angular/core";
import { RouterLink, RouterOutlet } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from "@angular/material/menu";
import { OpenAreaLayoutService } from "@area/open/service";
import { OpenAreaLayoutState } from "@area/open/state";
import { OpenNavComponent } from "@area/open/nav/component";
import { OpenNavService } from "@area/open/nav/service";
import { OPEN_NAV_PROVIDER } from "./nav/provider";

@Component({
    selector: 'open-area-layout-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        RouterOutlet,
        RouterLink,

        MatButtonModule,
        MatDividerModule,
        MatIconModule,
        MatMenuModule,

        OpenNavComponent,
    ],
    providers: [
        OpenAreaLayoutState,
        OpenAreaLayoutService,

        /**
         * ⚠ provided HERE, not on OpenNavComponent, so the hamburger menu and the
         * footer columns read ONE instance (same as private's PRIVATE_NAV_PROVIDER)
         */
        OPEN_NAV_PROVIDER,
    ],
})
export class OpenAreaLayoutComponent implements OnInit, OnDestroy {
    public readonly service = inject(OpenAreaLayoutService);

    /** the area's menus. footer renders <open-nav-component />, the hamburger reads nav.state */
    public readonly nav = inject(OpenNavService);

    constructor() {}

    public async ngOnInit(): Promise<void> {
        this.service.log.debug('[OpenAreaLayoutComponent] initialized');
    }

    public async ngOnDestroy(): Promise<void> {
        // no state.setDefault(): the open state has no setters, everything is computed
        this.service.log.debug('[OpenAreaLayoutComponent] destroyed');
    }
}
```

### 3.8 `src/app/area/open/template.html` (REWRITE)

Classes are verbatim from `design-html/template.html` (header :4-124, footer :281-383). The comments
mark every non-class change.

```html
<!-- file: src/app/area/open/template.html -->
<!--
  ⚠ DESIGN SENSITIVE. header and footer are moved verbatim from design-html.
  ⚠ ONE <router-outlet>, NEVER inside an @if (it would re-create /game).
  ⚠ the root <div> keeps theme/open/_layout.scss's `> header|main|footer` rules off.
-->
@let hideHeaderFooter = service.state.hideHeaderFooter();
<div [class]="hideHeaderFooter ? '' : 'tw:flex tw:flex-col tw:min-h-dvh'">

  @if (!hideHeaderFooter) {
  <!-- ██ [1] ██ HEADER ████████ -->
  <header class="tw:sticky tw:top-0 tw:z-30 tw:w-full tw:bg-transparent tw:backdrop-blur-md tw:transition-all tw:duration-300">
    <!-- NEW wrapper: safe-area insets (INV-012). 0px on desktop -->
    <div class="bfw-safe-area-pt bfw-safe-area-px">
      <div class="tw:max-w-7xl tw:mx-auto tw:flex tw:items-center tw:justify-between tw:px-4 tw:sm:px-6 tw:py-2">

        <!-- Left: hamburger. ⚠ items stay HERE, mat-menu needs them as its own content -->
        <div class="tw:flex-1 tw:flex tw:items-center">
          <button
            mat-icon-button
            [matMenuTriggerFor]="appNavMenu"
            aria-label="Navigation Menu"
            class="tw:inline-flex! tw:items-center! tw:justify-center! tw:w-12! tw:h-12! tw:p-0! tw:text-primary!"
          >
            <mat-icon class="material-symbols-rounded tw:flex! tw:items-center! tw:justify-center! tw:text-3xl! tw:leading-none!">menu</mat-icon>
          </button>

          <!--
            PUBLIC menu, same for everyone. item markup and classes follow the design's
            two groups (game items: primary icon + font-medium, help items: plain).
            ⚠ signed-in items come later as their own menu, do not add them here yet
          -->
          <mat-menu #appNavMenu="matMenu" xPosition="after" class="tw:min-w-64!">
            <div class="tw:px-4 tw:py-2.5 tw:border-b tw:border-black/5 tw:dark:border-white/10 tw:mb-1">
              <span class="tw:block tw:text-xs tw:font-bold tw:uppercase tw:tracking-wider tw:text-secondary">Mahjfit Menu</span>
            </div>

            <a mat-menu-item [routerLink]="nav.state.gameUrl">
              <mat-icon class="material-symbols-rounded tw:text-primary!">play_circle</mat-icon>
              <span class="tw:font-medium">Play For Free</span>
            </a>
            <a mat-menu-item href="#">
              <mat-icon class="material-symbols-rounded tw:text-primary!">diamond</mat-icon>
              <span class="tw:font-medium">Premium Plan</span>
            </a>

            <mat-divider class="tw:my-1!"></mat-divider>

            <a mat-menu-item href="#">
              <mat-icon class="material-symbols-rounded">menu_book</mat-icon>
              <span>How to Play</span>
            </a>
            <a mat-menu-item href="#">
              <mat-icon class="material-symbols-rounded">help_outline</mat-icon>
              <span>FAQs</span>
            </a>
            <a mat-menu-item href="#">
              <!-- NEW item, not in the design: `mail` icon chosen to match the help group -->
              <mat-icon class="material-symbols-rounded">mail</mat-icon>
              <span>Contact Us</span>
            </a>
          </mat-menu>
        </div>

        <!-- Center: logo -->
        <div class="tw:flex-1 tw:flex tw:justify-center">
          <a [routerLink]="service.homeUrl" class="tw:inline-block tw:w-fit tw:no-underline tw:hover:opacity-90 tw:transition-opacity">
            <img src="/open/assets/brand/logo/logo-primary.svg" alt="MAHJFIT" class="tw:h-8 tw:sm:h-12" />
          </a>
        </div>

        <!-- Right: sign in / user -->
        <div class="tw:flex-1 tw:flex tw:items-center tw:justify-end tw:gap-4">
          @if (service.ctxp.state.authenticated()) {
            <div class="tw:flex tw:items-center tw:gap-3 tw:sm:gap-4">
              <a href="#" class="tw:flex tw:items-center tw:gap-3 tw:sm:gap-4 tw:no-underline tw:hover:opacity-90 tw:transition-opacity tw:group">
                <!-- CHANGED: was the literal "C" -->
                <div class="tw:flex tw:items-center tw:justify-center tw:w-11 tw:h-11 tw:sm:w-12 tw:sm:h-12 tw:rounded-full tw:bg-primary tw:text-white tw:font-bold tw:text-xl tw:shadow-md tw:shrink-0 tw:group-hover:scale-105 tw:transition-transform">
                  {{ service.state.userInitial() }}
                </div>

                <div class="tw:hidden tw:md:flex tw:flex-col tw:text-left">
                  <span class="tw:text-xs tw:font-medium tw:text-on-surface/80 tw:leading-none">Welcome back,</span>
                  <!-- CHANGED: was the literal "Carolyn!" -->
                  <span class="tw:text-lg tw:sm:text-xl tw:font-bold tw:text-secondary tw:leading-tight">{{ service.state.userFirstName() }}!</span>
                  <div class="tw:flex tw:items-center tw:gap-1.5 tw:text-[10px] tw:sm:text-xs tw:font-bold tw:tracking-wider tw:uppercase tw:mt-0.5">
                    <span class="tw:text-secondary">LEVEL 1: WARM UP</span>
                  </div>
                </div>
              </a>
              <!-- REMOVED: design's My Account / My Friends quick actions (signed-in menu, comes later) -->
            </div>
          } @else {
            <a [routerLink]="service.signinUrl" class="tw:hidden tw:sm:inline tw:text-primary tw:hover:text-secondary tw:font-bold tw:text-sm tw:uppercase tw:tracking-wider tw:no-underline tw:hover:underline tw:transition-colors">Sign In</a>
            <span class="tw:hidden tw:sm:inline tw:text-primary/20">|</span>
            <a [routerLink]="service.signupUrl" class="tw:hidden tw:sm:inline tw:text-primary tw:hover:text-secondary tw:font-bold tw:text-sm tw:uppercase tw:tracking-wider tw:no-underline tw:hover:underline tw:transition-colors">Sign Up</a>
            <!-- tw:sm:hidden! needs `!`: material's button css is unlayered and sets display: inline-flex -->
            <a mat-flat-button [routerLink]="service.signinUrl" class="tw:sm:hidden! tw:shrink-0 tw:px-4!">Sign In</a>
          }
        </div>
      </div>
    </div>
  </header>
  }

  <!-- ██ [2] ██ MAIN. same classes as the trial's <main>; hideHeaderFooter = display:contents -->
  <main [class]="hideHeaderFooter ? 'tw:contents' : 'tw:flex-1 tw:flex tw:flex-col tw:w-full'">
    <router-outlet />
  </main>

  @if (!hideHeaderFooter) {
  <!-- ██ [3] ██ FOOTER ████████ -->
  <footer class="bfw-footer tw:w-full tw:mt-auto tw:border-t tw:border-black/5 tw:dark:border-white/10">
    <div class="bfw-safe-area-px">
      <div class="tw:max-w-7xl tw:mx-auto tw:px-6 tw:py-3 tw:grid tw:grid-cols-2 tw:md:grid-cols-12 tw:gap-8 tw:lg:gap-10">

        <!-- 1st column: brand -->
        <div class="tw:col-span-2 tw:md:col-span-4 tw:lg:col-span-3 tw:flex tw:flex-col tw:items-center tw:text-center tw:md:items-start tw:md:text-left tw:gap-2">
          <a [routerLink]="service.homeUrl" class="tw:inline-flex tw:items-center tw:gap-3.5 tw:w-fit tw:no-underline tw:hover:opacity-90 tw:transition-opacity">
            <img src="/open/assets/brand/icons/app-icon-flower.png" alt="MAHJFIT ICON" class="tw:h-14 tw:w-auto tw:object-contain" />
            <img src="/open/assets/brand/logo/logo-tagline.svg" alt="MAHJFIT LOGO" class="tw:h-14 tw:w-auto tw:object-contain" />
          </a>
          <p class="tw:text-sm tw:sm:text-base tw:leading-relaxed tw:font-medium tw:text-on-surface/80">
            Elevate your Mahjong experience with MAHJFIT. Play, compete, and track your progress all in one unified platform.
          </p>
        </div>

        <!-- 2nd + 3rd column: Game / Support. nav host is display:contents, the columns stay grid items -->
        <open-nav-component [position]="service.FoundationNavPositionEnum.BOTTOM" />

        <!-- 4th column: subscribe. ⚠ HTML only, saving through the api comes later -->
        <div class="tw:col-span-2 tw:md:col-span-12 tw:lg:col-span-5 tw:flex tw:flex-col tw:items-center tw:text-center tw:lg:items-start tw:lg:text-left tw:gap-2">
          <h3 class="tw:text-xl tw:sm:text-2xl tw:font-black tw:uppercase tw:tracking-tight">Stay in the Game</h3>
          <p class="tw:text-sm tw:sm:text-base tw:leading-relaxed tw:font-medium tw:text-on-surface/80">
            Subscribe for exclusive Mahjong tips, early access, and premium rewards.
          </p>
          <form class="tw:w-full tw:max-w-md tw:lg:max-w-none tw:flex tw:flex-col tw:sm:flex-row tw:lg:flex-col tw:xl:flex-row tw:gap-3 tw:mt-1" (submit)="$event.preventDefault()">
            <input
              type="email"
              name="email"
              autocomplete="email"
              aria-label="Email address"
              placeholder="Enter your email address"
              class="tw:w-full tw:min-w-0 tw:flex-1 tw:rounded-md tw:px-4 tw:py-3 tw:text-sm tw:bg-white/80 tw:dark:bg-white/10 tw:border tw:border-black/15 tw:dark:border-white/20 tw:dark:text-white tw:dark:placeholder:text-white/50 tw:outline-none tw:focus:border-primary tw:focus:ring-2 tw:focus:ring-primary/20 tw:transition-all"
            />
            <button
              mat-flat-button
              color="primary"
              type="submit"
              class="tw:h-12! tw:rounded-md! tw:px-7! tw:uppercase tw:font-bold tw:text-xs tw:sm:text-sm tw:tracking-wider tw:shrink-0 tw:shadow-md tw:hover:shadow-lg tw:transition-shadow"
            >
              Subscribe
            </button>
          </form>
        </div>

        <!-- Get The App: replace "#" with the real store urls -->
        <div class="tw:col-span-2 tw:md:col-span-12 tw:flex tw:flex-col tw:items-center tw:text-center tw:gap-2">
          <h4 class="bfw-blink tw:text-sm tw:font-bold tw:uppercase tw:tracking-widest">Get The App</h4>
          <div class="tw:flex tw:flex-wrap tw:items-center tw:justify-center tw:gap-3">
            <a href="#" class="bfw-app-button tw:block tw:hover:-translate-y-0.5 tw:transition-transform">
              <img src="/assets/app-store-button.png" alt="Download on App Store" class="tw:h-10 tw:sm:h-11 tw:object-contain tw:object-left" />
            </a>
            <a href="#" class="bfw-app-button tw:block tw:hover:-translate-y-0.5 tw:transition-transform">
              <img src="/assets/google-play-store-button.png" alt="Get it on Google Play" class="tw:h-10 tw:sm:h-11 tw:object-contain tw:object-left" />
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- bottom divider & copyright -->
    <div class="bfw-footer-bottom tw:border-t tw:border-black/10 tw:dark:border-white/10">
      <div class="bfw-safe-area-pb bfw-safe-area-px">
        <div class="tw:max-w-7xl tw:mx-auto tw:px-6 tw:py-2 tw:flex tw:flex-col tw:md:flex-row tw:justify-between tw:items-center tw:gap-2 tw:md:gap-4">
          <div class="tw:text-sm tw:font-medium tw:tracking-wide tw:text-on-surface/70">
            &copy; {{ service.utility.currentYear() }} MAHJFIT. All rights reserved.
          </div>
          <!-- social: replace "#" with the real profile urls -->
          <div class="tw:flex tw:items-center tw:gap-2">
            <a href="#" aria-label="Instagram" class="bfw-social-link tw:flex tw:items-center tw:justify-center tw:w-10 tw:h-10 tw:rounded-full tw:text-on-surface/70 tw:hover:text-primary tw:hover:bg-primary/10 tw:hover:-translate-y-0.5 tw:transition-all tw:no-underline">
              <!-- <svg> VERBATIM from design-html/template.html:364-366 -->
            </a>
            <a href="#" aria-label="Facebook" class="bfw-social-link tw:flex tw:items-center tw:justify-center tw:w-10 tw:h-10 tw:rounded-full tw:text-on-surface/70 tw:hover:text-primary tw:hover:bg-primary/10 tw:hover:-translate-y-0.5 tw:transition-all tw:no-underline">
              <!-- <svg> VERBATIM from design-html/template.html:370-372 -->
            </a>
            <a href="#" aria-label="X (Twitter)" class="bfw-social-link tw:flex tw:items-center tw:justify-center tw:w-10 tw:h-10 tw:rounded-full tw:text-on-surface/70 tw:hover:text-primary tw:hover:bg-primary/10 tw:hover:-translate-y-0.5 tw:transition-all tw:no-underline">
              <!-- <svg> VERBATIM from design-html/template.html:376-378 -->
            </a>
          </div>
        </div>
      </div>
    </div>
  </footer>
  }
</div>
```

### 3.9 `src/app/area/open/style.scss` (REWRITE)

```scss
// file: src/app/area/open/style.scss
```

Same as `private/style.scss`: only the file comment. The layout rules live in `src/theme/open/`.

### 3.10 Home at `/`: `open/route.ts`, `home/slug.ts`, `home/route.ts` (EDIT, comments + 1 value)

Decision Q2: **Home renders directly at `/`. There is no `/home` url and no redirect.** It works the
same way design-html works today: Home owns `url_slug: ''` (a leaf, so the builder emits
`pathMatch: 'full'`), and `OpenAreaRoute` keeps **no** `default_child_key`, because a second
`path: ''` redirect entry would self-redirect.

`src/app/module/business/home/slug.ts`
```ts
// file: src/app/module/business/home/slug.ts
/* OLDCODE
export const SLUG_HOME: string = 'home' as const;
OLDCODE */
/* NEWCODE */
// ⚠ '' = home renders at '/'. there is no /home url
export const SLUG_HOME: string = '' as const;
/* NEWCODE */
```

`src/app/module/business/home/route.ts`: only the doc comment above `nav()` changes.
```ts
    /**
     * DATA OWNED. ⚠ THE SEAM
     *
     * OLDCODE
     * ⚠ '/' no longer renders home in place, OpenAreaRoute.default_child_key
     * redirects it here. /home is the canonical url
     * OLDCODE
     *
     * NEWCODE
     * ⚠ url_slug '' : home renders IN PLACE at '/', no redirect, no /home url.
     * a leaf, so the builder emits pathMatch:'full'. this is why
     * OpenAreaRoute.nav() has NO default_child_key
     * NEWCODE
     */
```

`src/app/area/open/route.ts`: `//default_child_key: 'HOME',` **stays commented out, unchanged**.
Only the "⚠ TEMPORARY" paragraph in the doc block above `nav()` changes, because it points at
design-html.
```ts
     * OLDCODE
     * ⚠ TEMPORARY — default_child_key is OUT while DesignHtmlRoute exists,
     * ... (whole paragraph, unchanged) ...
     * deleted — without it '/' goes to /404 again.
     * OLDCODE
     *
     * NEWCODE
     * ⚠ default_child_key is OUT on purpose: HomeRoute owns url_slug '' and
     * renders at '/' directly. adding default_child_key here would emit a
     * SECOND path:'' entry (a redirectTo) ahead of it and self-redirect
     * NEWCODE
```

### 3.11 `src/app/area/open/registry.ts` (EDIT, last phase only)

```ts
/* OLDCODE
import { DesignHtmlRoute } from '@area/open/design-html/route';
OLDCODE */
...
        /* OLDCODE
        // ⚠ TEMPORARY — see design-html/route.ts. Pull this row out again once
        [DesignHtmlRoute.registryKey]: DesignHtmlRoute,
        OLDCODE */
```

---

### 3.12 `src/app/area/open/nav/{state,service,provider}.ts` (NEW)

Same three files and the same roles as `private/nav`. They're kept tiny: the menus are hardcoded HTML
today, so the state only holds the one real url. When menus come from the API, they get filled in
here, the same way `PrivateNavState` builds `startNav` / `bottomNav`.

```ts
// file: src/app/area/open/nav/state.ts
import { Service } from '@angular/core';
import { GameRoute } from '@module/business/game/route';

/**
 * @OpenNavState
 * the open area's menus
 *
 * ⚠ provided on OpenAreaLayoutComponent, not on OpenNavComponent, so the
 * hamburger menu (layout template) and the footer columns (nav template) read ONE instance
 *
 * ⚠ menus are static HTML today. the menu items move in here once they come from the api
 */
@Service({ autoProvided: false })
export class OpenNavState {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    // n/a. FoundationNavService comes in here once menus are built from OpenAreaRegistry

    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** "Play For Free", hamburger + footer. ⚠ class field is safe (Rule 7) */
    public readonly gameUrl = GameRoute.absolutePathArr();
}
```

```ts
// file: src/app/area/open/nav/service.ts
import { inject, Service } from '@angular/core';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { OpenNavState } from '@area/open/nav/state';

@Service({ autoProvided: false })
export class OpenNavService {
    public FoundationNavPositionEnum = FoundationNavPositionEnum;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly state = inject(OpenNavState);
}
```

```ts
// file: src/app/area/open/nav/provider.ts
import { Provider } from '@angular/core';
import { OpenNavService } from './service';
import { OpenNavState } from './state';

export const OPEN_NAV_PROVIDER: Provider[] = [
    OpenNavState,
    OpenNavService
];
```

### 3.13 `src/app/area/open/nav/component.ts` (NEW)

```ts
// file: src/app/area/open/nav/component.ts
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OpenNavService } from '@area/open/nav/service';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';

/**
 * @OpenNavComponent
 * the open area's menus, one branch per nav_position
 *
 *   BOTTOM — footer Game / Support columns (the only branch used today)
 *   TOP    — NOT here: the hamburger is a mat-menu, its items live in open/template.html
 *            and read nav.state (same as private's avatar menu)
 *
 * ⚠ NO providers. OpenNavState and OpenNavService are provided by
 * OpenAreaLayoutComponent (same as private/nav)
 *
 * ⚠ host is display:contents so the columns stay grid items of the footer grid
 */
@Component({
    selector: 'open-nav-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    host: { class: 'tw:contents' },
    imports: [
        RouterLink,
    ],
})
export class OpenNavComponent {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly service = inject(OpenNavService);

    /** ⚠ an input, to load specific position of nav */
    public readonly position = input.required<FoundationNavPositionEnum>();
}
```

### 3.14 `src/app/area/open/nav/template.html` + `style.scss` (NEW)

```html
<!-- file: src/app/area/open/nav/template.html -->
<!-- ⚠ DESIGN SENSITIVE. classes verbatim from design-html/template.html:298-317 -->
@if (position() === service.FoundationNavPositionEnum.BOTTOM) {
  <!-- Game. REMOVED from the design: Leaderboards, Challenges (signed-in pages, come later) -->
  <div class="tw:col-span-1 tw:md:col-span-4 tw:lg:col-span-2 tw:flex tw:flex-col tw:gap-2 tw:sm:gap-4">
    <h4 class="tw:text-lg tw:font-bold tw:uppercase tw:tracking-widest">Game</h4>
    <!-- aria-label: NEW, no visual change. two <nav> landmarks need names (private labels its footer nav too) -->
    <nav class="tw:flex tw:flex-col tw:gap-3" aria-label="Game">
      <a [routerLink]="service.state.gameUrl" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">Play For Free</a>
      <a href="#" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">Premium Plan</a>
    </nav>
  </div>

  <!-- Support -->
  <div class="tw:col-span-1 tw:md:col-span-4 tw:lg:col-span-2 tw:flex tw:flex-col tw:gap-2 tw:sm:gap-4">
    <h4 class="tw:text-lg tw:font-bold tw:uppercase tw:tracking-widest">Support</h4>
    <nav class="tw:flex tw:flex-col tw:gap-3" aria-label="Support">
      <a href="#" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">FAQs</a>
      <a href="#" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">Contact Us</a>
      <a href="#" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">Privacy</a>
      <a href="#" class="tw:text-sm tw:sm:text-base tw:font-medium tw:text-on-surface/80 tw:hover:text-primary tw:no-underline tw:transition-colors">Terms</a>
    </nav>
  </div>
}
```

```scss
// file: src/app/area/open/nav/style.scss
```

---

### 3.15 `src/app/module/business/home/state.ts` (REWRITE)

A bare module skeleton, kept so the module follows the standard state/service/provider shape.

```ts
// file: src/app/module/business/home/state.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { HOME_STATE_STORE_KEY } from "./const";

@Service({ autoProvided: false })
export class HomeState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    /** ⚠ all five are REQUIRED by FoundationModuleStateType (F9) */
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = HOME_STATE_STORE_KEY;

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████
    // n/a. home content signals go here when the api exists

    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████
    // n/a

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // n/a

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    // n/a
}
```

### 3.16 `src/app/module/business/home/service.ts` (REWRITE)

```ts
// file: src/app/module/business/home/service.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { I18nService } from "@base/internationalization/service";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";
import { SignupRoute } from "@module/shared/preboarding/signup/route";
import { HOME_I18N_KEY } from "./const";
import { HomeState } from "./state";

@Service({ autoProvided: false })
export class HomeService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);

    public readonly state = inject(HomeState);

    // ████ MODULE PROPERTIES ███████████████████████████████████████████

    /** both "Create Your Free Account" CTAs. ⚠ class field is safe (Rule 7) */
    public readonly signupUrl = SignupRoute.absolutePathArr();

    constructor() {
        // █████ FoundationModuleServiceType
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████

    public initI18n(): void {
        this.i18n.useModule(HOME_I18N_KEY);
    }
    public setModuleInfo(): void {
        // the open layout has no module title bar
    }
    public alterBreadcrumb(): void {
        // the open layout has no breadcrumb
    }
}
```

### 3.17 `src/app/module/business/home/component.ts` (REWRITE)

```ts
// file: src/app/module/business/home/component.ts
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { HomeService } from './service';
import { HOME_PROVIDER } from './provider';

@Component({
    selector: 'home-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        NgTemplateOutlet,
        RouterLink,
        MatButtonModule,
    ],
    providers: [
        HOME_PROVIDER,
    ],
})
export class HomeComponent {
    protected readonly service = inject(HomeService);
}
```

### 3.18 `src/app/module/business/home/style.scss` (REWRITE)

```scss
// file: src/app/module/business/home/style.scss
/*
⚠ PIXEL PARITY. in the trial the sections were direct flex items of
<main class="tw:flex-1 tw:flex tw:flex-col tw:w-full">. now <home-component>
is that flex item, so it recreates the same column for its sections
(custom elements default to display:inline)
*/
:host {
    display: flex;
    flex-direction: column;
    flex: 1 1 0%;
    width: 100%;
}
```

### 3.19 `src/app/module/business/home/template.html` (REWRITE)

Body only: trial lines 129-276, classes unchanged. The two `@for` loops are written out as plain
`<li>`s. The only other changes: both CTA `<button>`s become `<a mat-flat-button [routerLink]>` so they
navigate, and the inline dot icon is a local `<ng-template>` so it isn't pasted four times.

```html
<!-- file: src/app/module/business/home/template.html -->
<!-- ⚠ DESIGN SENSITIVE. verbatim from design-html/template.html:129-276. header/footer/<main> belong to open/template.html -->

<!-- ██ [1] ██ HERO -->
<section class="tw:flex tw:items-center tw:justify-center tw:w-full tw:px-2 tw:sm:px-4 tw:md:px-6 tw:pt-4 tw:sm:pt-6 tw:md:pt-10">
  <div class="tw:relative tw:w-full tw:max-w-lg tw:md:max-w-5xl tw:mx-auto tw:scheme-light">
    <picture>
      <source media="(min-width: 60rem)" srcset="/assets/home/bg-hero-section.png" width="1446" height="676" />
      <img
        src="/assets/home/bg-hero-section-vertical.png"
        width="900"
        height="1350"
        alt="MahjFit on laptop, tablet and phone"
        fetchpriority="high"
        class="tw:block tw:w-full tw:h-auto tw:select-none tw:pointer-events-none"
      />
    </picture>

    <div class="tw:absolute tw:inset-x-0 tw:top-0 tw:flex tw:flex-col tw:px-4 tw:pt-5 tw:sm:px-12 tw:sm:pt-10
                tw:md:inset-y-0 tw:md:right-auto tw:md:w-1/2 tw:md:justify-center tw:md:pl-10 tw:md:pr-0 tw:md:pt-0">
      <p class="tw:text-xs tw:sm:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:tracking-wide tw:text-white">
        Join the free beta
      </p>

      <h1 class="tw:mt-1 tw:sm:mt-2 tw:text-2xl/7 tw:sm:text-4xl tw:md:text-5xl tw:font-semibold tw:tracking-tight tw:whitespace-nowrap">
        <span class="tw:block tw:text-secondary">Train Your Brain.</span>
        <span class="tw:block tw:text-primary">Elevate Your Game.</span>
      </h1>

      <p class="tw:mt-1.5 tw:sm:mt-4 tw:md:mt-3 tw:text-sm tw:sm:text-lg tw:md:text-base tw:font-bold tw:leading-snug tw:text-secondary">
        The daily workout for American mahjong players.
      </p>

      <p class="tw:mt-1 tw:sm:mt-2 tw:md:max-w-md tw:text-xs tw:sm:text-base tw:leading-snug tw:sm:leading-normal tw:text-secondary">
        Make time for your mind. Practice your mahjong skills, challenge your thinking, and bring more confidence to your next game with friends.
      </p>

      <!-- CHANGED: <button> -> <a [routerLink]>. tw:normal-case: the theme uppercases button labels -->
      <a
        mat-flat-button
        color="primary"
        [routerLink]="service.signupUrl"
        class="tw:mt-3 tw:sm:mt-6 tw:w-full tw:md:w-fit tw:h-auto! tw:py-2! tw:sm:py-3.5! tw:md:px-7! tw:md:py-4! tw:shadow-lg tw:hover:scale-102 tw:active:scale-98 tw:transition-transform"
      >
        <span class="tw:text-sm tw:sm:text-xl tw:md:text-lg tw:font-semibold tw:leading-tight tw:normal-case tw:whitespace-nowrap">Create Your Free Account</span>
      </a>

      <p class="tw:mt-1.5 tw:sm:mt-3 tw:md:mt-5 tw:text-center tw:md:text-left tw:text-xs tw:sm:text-sm tw:leading-snug tw:text-secondary">
        Free during beta. All available features included.
      </p>
    </div>
  </div>
</section>

<!-- ██ [2] ██ DAILY WORKOUT -->
<section class="tw:w-full tw:px-2 tw:sm:px-4 tw:md:px-6 tw:pt-1 tw:pb-4 tw:md:pt-0 tw:md:pb-6">
  <div class="tw:max-w-lg tw:md:max-w-5xl tw:mx-auto tw:px-3 tw:sm:px-4 tw:md:px-5">
    <div class="tw:grid tw:md:grid-cols-2 tw:overflow-hidden tw:rounded-3xl tw:md:rounded-4xl tw:border tw:border-primary/20 tw:bg-surface tw:shadow-md">

      <div class="tw:relative tw:aspect-3/2 tw:md:aspect-auto">
        <img
          src="/assets/home/beta-features-lifestyle-800.webp"
          srcset="/assets/home/beta-features-lifestyle-800.webp 800w, /assets/home/beta-features-lifestyle-1600.webp 1600w"
          sizes="(min-width: 37.5rem) 512px, 100vw"
          width="1600"
          height="1067"
          alt="Player smiling at MahjFit on a tablet"
          loading="lazy"
          decoding="async"
          class="tw:absolute tw:inset-0 tw:size-full tw:object-cover tw:object-right"
        />
      </div>

      <div class="tw:flex tw:flex-col tw:justify-center tw:px-5 tw:py-6 tw:md:px-6 tw:md:py-8">
        <h2 class="tw:text-2xl tw:font-semibold tw:text-center tw:text-secondary">Your Daily MahjFit Workout</h2>

        <ul class="tw:mt-3 tw:md:mt-4">
          <li class="tw:group tw:flex tw:gap-3 tw:border-primary/30 tw:not-first:border-t tw:md:not-first:border-t-0">
            <ng-container *ngTemplateOutlet="DotIcon" />
            <div class="tw:flex-1 tw:py-3 tw:md:py-3.5 tw:border-primary/30 tw:md:border-t tw:md:group-first:border-t-0">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:text-secondary">Practice solo or with friends</h3>
              <p class="tw:mt-0.5 tw:text-sm tw:md:text-base tw:text-on-surface">Practice against bots or invite friends to a private game.</p>
            </div>
          </li>
          <li class="tw:group tw:flex tw:gap-3 tw:border-primary/30 tw:not-first:border-t tw:md:not-first:border-t-0">
            <ng-container *ngTemplateOutlet="DotIcon" />
            <div class="tw:flex-1 tw:py-3 tw:md:py-3.5 tw:border-primary/30 tw:md:border-t tw:md:group-first:border-t-0">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:text-secondary">Try 2-player Siamese</h3>
              <p class="tw:mt-0.5 tw:text-sm tw:md:text-base tw:text-on-surface">Two hands. More strategy. A fresh challenge.</p>
            </div>
          </li>
          <li class="tw:group tw:flex tw:gap-3 tw:border-primary/30 tw:not-first:border-t tw:md:not-first:border-t-0">
            <ng-container *ngTemplateOutlet="DotIcon" />
            <div class="tw:flex-1 tw:py-3 tw:md:py-3.5 tw:border-primary/30 tw:md:border-t tw:md:group-first:border-t-0">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:text-secondary">Make every game count</h3>
              <p class="tw:mt-0.5 tw:text-sm tw:md:text-base tw:text-on-surface">Earn winning-hand points, build daily streaks, and take on Weekly Workout Challenges.</p>
            </div>
          </li>
          <li class="tw:group tw:flex tw:gap-3 tw:border-primary/30 tw:not-first:border-t tw:md:not-first:border-t-0">
            <ng-container *ngTemplateOutlet="DotIcon" />
            <div class="tw:flex-1 tw:py-3 tw:md:py-3.5 tw:border-primary/30 tw:md:border-t tw:md:group-first:border-t-0">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:text-secondary">Enjoy ad-free play</h3>
              <p class="tw:mt-0.5 tw:text-sm tw:md:text-base tw:text-on-surface">Keep your attention on the game.</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</section>

<!-- ██ [3] ██ WHY YOU'LL LOVE IT -->
<section class="tw:w-full tw:px-2 tw:sm:px-4 tw:md:px-6 tw:pb-4 tw:md:pb-6">
  <div class="tw:max-w-lg tw:md:max-w-5xl tw:mx-auto tw:px-3 tw:sm:px-4 tw:md:px-5">
    <div class="tw:overflow-hidden tw:rounded-3xl tw:md:rounded-4xl tw:bg-secondary-container tw:shadow-md">
      <div class="tw:bg-tertiary/35 tw:dark:bg-tertiary/15 tw:px-4 tw:pt-7 tw:pb-5 tw:md:px-16 tw:md:pt-8 tw:md:pb-10">
        <h2 class="tw:text-2xl tw:font-semibold tw:text-center tw:text-secondary">Why You’ll Love It</h2>

        <ul class="tw:mt-6 tw:grid tw:gap-3 tw:md:grid-cols-3 tw:md:gap-14">
          <li class="tw:flex tw:items-center tw:gap-4 tw:rounded-xl tw:bg-surface/60 tw:px-5 tw:py-5 tw:md:flex-col tw:md:gap-0 tw:md:px-8 tw:md:pt-6 tw:md:pb-8 tw:md:text-center">
            <img src="/assets/home/brain-icon.svg" alt="" width="48" height="48" class="tw:size-12 tw:shrink-0 tw:object-contain" />
            <div class="tw:md:mt-4">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:md:text-balance tw:text-secondary">Keep your mind active</h3>
              <p class="tw:mt-1 tw:md:mt-2 tw:text-sm tw:md:text-base tw:leading-relaxed tw:md:leading-normal tw:md:text-balance tw:text-on-surface">Put memory, focus, and strategic thinking to work with every hand.</p>
            </div>
          </li>
          <li class="tw:flex tw:items-center tw:gap-4 tw:rounded-xl tw:bg-surface/60 tw:px-5 tw:py-5 tw:md:flex-col tw:md:gap-0 tw:md:px-8 tw:md:pt-6 tw:md:pb-8 tw:md:text-center">
            <img src="/assets/home/target-icon.svg" alt="" width="48" height="48" class="tw:size-12 tw:shrink-0 tw:object-contain" />
            <div class="tw:md:mt-4">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:md:text-balance tw:text-secondary">Bring practice to the table</h3>
              <p class="tw:mt-1 tw:md:mt-2 tw:text-sm tw:md:text-base tw:leading-relaxed tw:md:leading-normal tw:md:text-balance tw:text-on-surface">Build familiarity with different hands and practice between games or lessons with your mahjong teacher.</p>
            </div>
          </li>
          <li class="tw:flex tw:items-center tw:gap-4 tw:rounded-xl tw:bg-surface/60 tw:px-5 tw:py-5 tw:md:flex-col tw:md:gap-0 tw:md:px-8 tw:md:pt-6 tw:md:pb-8 tw:md:text-center">
            <img src="/assets/home/progress-icon.svg" alt="" width="48" height="48" class="tw:size-12 tw:shrink-0 tw:object-contain" />
            <div class="tw:md:mt-4">
              <h3 class="tw:text-sm tw:md:text-base tw:font-bold tw:uppercase tw:md:text-balance tw:text-secondary">See your progress grow</h3>
              <p class="tw:mt-1 tw:md:mt-2 tw:text-sm tw:md:text-base tw:leading-relaxed tw:md:leading-normal tw:md:text-balance tw:text-on-surface">Track points, follow your Fit Meter, and climb Fit Levels.</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</section>

<!-- ██ [4] ██ BETA CTA -->
<section class="tw:w-full tw:px-2 tw:sm:px-4 tw:md:px-6 tw:pb-6 tw:md:pb-10">
  <div class="tw:max-w-lg tw:md:max-w-5xl tw:mx-auto tw:px-3 tw:sm:px-4 tw:md:px-5">
    <div class="tw:flex tw:flex-col tw:items-center tw:rounded-3xl tw:md:rounded-4xl tw:border tw:border-primary/20 tw:bg-surface tw:shadow-md tw:px-6 tw:py-8 tw:md:px-10 tw:md:pt-8 tw:md:pb-10 tw:text-center">
      <h2 class="tw:text-2xl tw:font-semibold tw:text-balance tw:text-secondary">Help shape MahjFit from the first hand.</h2>

      <p class="tw:mt-4 tw:text-sm tw:md:text-base tw:text-on-surface">Play the beta and share your feedback.</p>
      <p class="tw:mt-3 tw:md:mt-0 tw:text-sm tw:md:text-base tw:text-balance tw:text-on-surface">Beta access is free. Free and Premium plans will be introduced at public launch.</p>

      <!-- CHANGED: <button> -> <a [routerLink]> -->
      <a
        mat-flat-button
        color="primary"
        [routerLink]="service.signupUrl"
        class="tw:mt-6 tw:md:mt-8 tw:w-full tw:md:w-fit tw:h-auto! tw:py-3.5! tw:md:px-7! tw:md:py-4! tw:shadow-lg tw:hover:scale-102 tw:active:scale-98 tw:transition-transform"
      >
        <span class="tw:text-base tw:md:text-lg tw:font-semibold tw:leading-tight tw:normal-case tw:whitespace-nowrap">Create Your Free Account</span>
      </a>
    </div>
  </div>
</section>

<!-- dot-icon.svg inlined so it takes the theme's primary colour (the file is navy, the design is magenta) -->
<ng-template #DotIcon>
  <svg class="tw:mt-3 tw:md:mt-3.5 tw:size-5 tw:md:size-6 tw:shrink-0 tw:text-primary" viewBox="0 0 23.94 23.94" fill="currentColor" aria-hidden="true">
    <!-- both <path>s VERBATIM from design-html/template.html:214-215 -->
  </svg>
</ng-template>
```

### 3.20 `src/app/module/business/home/i18n/*.json` (REWRITE, all 6)

Only the module title and hint remain. The trial keys (`HEADING`, `SUBHEADING`, `DB_VERSION`,
`ACTION`) go away along with the trial template.

```json
{
  "HOME": {
    "MODULE": {
      "TITLE": "Home",
      "HINT": "Landing page of the application."
    }
  }
}
```

`npm run sync.i18n` (run by every `build*` / `start*` script) then rewrites
`public/i18n-runtime/app/module/business/home/*.json`. Expect those 6 files in `git diff`.

---

### 3.21 Game: the 4 `/home` redirects (EDIT, `OLDCODE`/`NEWCODE`) — F10

Without this, Exit Game and the "game not found" redirects land on `/404`.
`HomeRoute.absolutePathArr()` gives `['/']`, and it follows the slug if Home ever moves again.
Calling it inside a method is safe (Rule 7).

All 4 lines already sit inside an open `/* NEWCODE */` region (not inside an `OLDCODE` block
comment), so a nested `/* OLDCODE … OLDCODE */` is safe there. Checked 2026-12-02.

| File | Line (approx.) | Trigger |
| :--- | :--- | :--- |
| `src/app/module/business/game/component.ts` | 96 | `startGame()` failed for a `/game/:gkeyid` |
| `src/app/module/business/game/state/state.ts` | 1779 | GraphQL 200 with "No game found" / "Game start failed" |
| `src/app/module/business/game/state/state.ts` | 1822 | same, error path (or HTTP 400) |
| `src/app/module/business/game/phaser/component.ts` | 3870 | **Exit Game** button, `onExitGame()` |

Same shape in each place (`phaser/component.ts` uses double quotes, keep the file's own style):
```ts
// import, added next to the file's other imports
/* NEWCODE */
import { HomeRoute } from '@module/business/home/route';
/* NEWCODE */

// each call site
/* OLDCODE
this.router.navigate(['/home']);
OLDCODE */
/* NEWCODE */
// ⚠ home renders at '/' now, there is no /home url (it would fall through to /404)
this.router.navigate(HomeRoute.absolutePathArr());
/* NEWCODE */
```

Nothing else in `module/business/game/**` changes. `onStartNewGame()`'s `window.location.href = "/game"`
is still correct and is left alone.

### 3.22 `src/app/area/open/design-html/route.ts` (EDIT, P0, temporary)

Moves the reference off `/` so Home can own `''`. The whole folder is deleted in P5.
```ts
            /* OLDCODE
            url_slug: '',// design-html
            OLDCODE */
            /* NEWCODE */
            // ⚠ off '' so HomeRoute can own '/'. reference for the pixel check, deleted in P5
            url_slug: 'design-html',
            /* NEWCODE */
```

---

## 4. Execution order

| Phase | Work |
|---|---|
| **P0** | Routing: §3.22 (design-html moves to `/design-html`), §3.10 (Home takes over `''` and renders at `/`), §3.21 (the 4 game redirects). Until P2/P3 land, `/` shows the old home page. That's expected. |
| **P1** | (none: config step removed in revision 4) |
| **P2** | Open layout + nav: §3.4-3.9, §3.12-3.14. §3.4 already includes the temporary `DesignHtmlRoute` bare key (the list doesn't exist before P2), so `/design-html` keeps rendering exactly as today. |
| **P3** | Home: §3.15-3.20. |
| **P4** | Verify (§5). |
| **P5** | **After your sign-off:** delete `design-html/`, apply §3.11, and wrap the temporary `DesignHtmlRoute` import and bare key in `const.ts` in `OLDCODE`. Re-run `npm run build.debug`: no file may still import `@area/open/design-html/*`. |
| **P6** | Knowledge base: `FEATURE_MAP.md`, `ARCHITECTURE.md §2` (open shell + bare mode), `DECISIONS.md` (bare mode, single outlet, static HTML until the API exists), `SYSTEM_INVARIANTS.md` (one `<router-outlet>` in the open layout; Home is `/`, never hard-code `/home`, use `HomeRoute.absolutePathArr()`), `KNOWN_ISSUES.md` (`#` placeholder links; in bare mode `<main>` is `display: contents`, which drops its landmark role in some screen readers on `/game` and the status pages), `WORK_LOG.md`. |

---

## 5. Verification

**Pixel check:** compare `/design-html` and `/` as full-page screenshots, in light and dark, signed
out and signed in.

Widths follow the project's own breakpoints (`src/tailwind.css`: sm 600, md 960, lg 1280, xl 1680),
checking each one and the pixel just below it:
**360, 390, 599, 600, 768, 959, 960, 1279, 1280, 1440, 1679, 1680.**
(1680 matters: the newsletter form switches to `tw:xl:flex-row` there.)

**Expected differences.** These come from the decisions above. Anything **not** on this list is a bug:

| Where | Difference | Visible at |
| :--- | :--- | :--- |
| Header, signed in | Avatar letter and first name are real (were "C" / "Carolyn") | all widths (name from 960) |
| Header, signed in | My Account / My Friends quick actions removed | 1280 and up (`tw:lg:flex`) |
| Footer, Game column | Leaderboards and Challenges removed. Row height is unchanged because the Support column (4 links) is taller | all widths |
| Footer, Support column | "Privacy Policy" → "Privacy", "Terms of Service" → "Terms" | all widths |
| Footer, copyright | `© {{ currentYear() }}` (2026 today, so no diff until 2027) | all widths |
| Hamburger menu (open state only, not in full-page shots) | Public items only, "Premium Membership" → "Premium Plan", "FAQs & Support" → "FAQs", + Contact Us | when opened |
| Safe-area insets | Header/footer get `bfw-safe-area-*` padding | notched devices only, 0px in desktop browsers |

**Acceptance criteria**
1. `/` renders Home directly: header, body and footer, and the address bar stays `/` (no redirect).
   `/home` is not a route and goes to `/404`. The logo and footer brand links go to `/`.
2. `/game`, `/game/:gkeyid`, `/403`, `/404`, `/503` have no open header or footer, and look as they do today.
3. `/` → `/game` → `/` creates one `GameComponent` and one `Phaser.Game` per visit, with no duplicate socket join.
4. A hard refresh on `/game/<id>` never flashes the header.
5. Hamburger menu shows Play For Free, Premium Plan, a divider, How to Play, FAQs, Contact Us (same
   for signed-in and signed-out users). Arrow keys and Esc work, and "Play For Free" opens `/game`.
6. Sign In, Sign Up and both CTAs open the auth pages.
7. The social and store links are plain `href`s in `open/template.html`, and `git diff` shows no
   change under `env/` or `libs/src/conf/`.
8. Submitting the newsletter form doesn't reload the page.
9. The footer Game and Support columns sit in the same grid cells as the trial at every width.
   (The Game column is 2 links shorter than the design. That's expected, not a pixel diff to fix.)
10. In a game, **Exit Game** returns to `/` (Home, with header and footer), not `/404`. Opening
    `/game/<invalid-id>` also ends on `/`.
11. The private, protected and auth menus' borrowed "Home" entry links to `/`, and it is **not**
    highlighted on other pages (`'/'` is matched `exact`, `libs/src/foundation/nav/service.ts:104`).
12. The 403/404/503 "Home" button opens `/` (it uses `OpenAreaRoute.absolutePathArr()`).
13. Signed in with no first name: the header shows the username (or nothing), never the email address.

**Commands:** `npm run build.debug` · `npm test` · `git diff --stat`. Only the files in §2 should
appear, including the 3 game files and the 6 generated `public/i18n-runtime/app/module/business/home/*.json`.
`git diff` on the 3 game files shows only the 4 `OLDCODE`/`NEWCODE` blocks and the import.

---

## 6. Decisions (answered 2026-12-02)

| # | Question | Your answer | Where it's applied |
|---|---|---|---|
| Q1 | `/game` and the 403/404/503 pages without the header and footer? | **Yes** | §3.4 `OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS`, §3.5 `hideHeaderFooter` |
| Q2 | `/` redirects to `/home`, or Home renders directly at `/`? | **Home at `/`, no `/home` url** | §3.10 (`SLUG_HOME = ''`, no `default_child_key`) |
| Q3 | `logo-tagline.svg` missing from `public/` | **Added by you** | F7 resolved |

No open questions remain.

---

## 7. Revision 8: code-review fixes (2026-12-02)

Checked against the working tree (Angular / router 22.3.0).

| # | Issue found | Fix | Where |
|---|---|---|---|
| R1 | `OpenAreaLayoutState` and `HomeState` didn't inject `gpbs` / `api`, required by `FoundationModuleStateType`, so they wouldn't compile | Both inject all five deps | F9, §3.5, §3.15 |
| R2 | Game redirects to `/home` (Exit Game + 3 error paths) would hit `/404` | Use `HomeRoute.absolutePathArr()`, `OLDCODE`/`NEWCODE` | F10, §2, §3.21, §5 #10 |
| R3 | The pixel check said "no diff except avatar/name/year", but the quick actions and footer labels also change | Expected-differences table | §5 |
| R4 | Screenshot widths missed the project breakpoints (600/960/1280/1680) | Breakpoint and breakpoint-minus-1 widths | §5 |
| R5 | P0 used `OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS` before P2 created it. The P0 edits weren't in §2 and weren't marked | Bare key moved into §3.4 (P2); `design-html/route.ts` edit is §3.22 and listed in §2 | §2, §3.4, §3.22, §4 |
| R6 | `git diff --stat` would also list generated i18n-runtime files | Listed as expected | §2, §3.20, §5 |
| R7 | `userFirstName` fell back to `user_fullname`, which falls back to the email | Falls back to `user_username` | §3.5, §5 #13 |
| R8 | State files were missing the empty `████` sections that private has | Added as `n/a` | §3.5, §3.15 |
| R9 | Full rewrites conflict with AGENTS.md invariant 2 | Recorded as an explicit, approved exception for the trial files only | §2 |
| R10 | `of()` returns `'/'` for an unregistered key, which would make Home bare | Comment on the bare list | F11, §3.4 |

**Verified as correct, no change needed:**
- No header flash on a hard refresh of `/game`. `ActivateRoutes` and `lastSuccessfulNavigation.set()` run in the same synchronous `tap` (`_router-chunk.mjs` ~4100-4112), before change detection.
- Home `''` is a leaf, so it gets `pathMatch: 'full'` (`builder.ts:426`).
- Theme rules `> header|main|footer` are bypassed by the root `<div>`.
- Game host is `100vw`/`100dvh`, so the wrapper doesn't affect it.
- The flex column matches the trial's block flow: no edge margins, and the page is taller than the viewport.
- No double safe-area padding (`app.template.html` has none).
- `/game` sign-in guard (`CanMatchAuthenticatedOrRedirect`).
- `*ngTemplateOutlet` and `@let` match repo usage.
- No spec references the changed classes.

---

## 8. Final check (2026-12-02): passed, no changes needed

Every reference in the plan was checked against the working tree.

| Check | Result |
|---|---|
| Design line refs (header 4-124, body 129-276, footer 281-383, nav 298-317, social SVGs 364-378, dot paths 214-215) | All match the current `design-html/template.html` |
| Class-by-class diff, design vs plan (§3.8 + §3.14 vs design shell, §3.19 vs design body) | Only the planned differences: removed signed-in items (quick actions, the amber Leaderboard icon), the new `bfw-safe-area-*` wrappers, and `<main>` moved to a `[class]` binding. Body: identical |
| APIs used | `ctxp.state.authenticated()`, `statefulInfo()`, `user_username`, `utility.currentYear()`, `i18n.useModule()`, `FoundationModulePath.of()`, `UrlState.routeUrl()`, `SigninRoute` / `SignupRoute` / `GameRoute` / `HomeRoute.absolutePathArr()`: all exist with the signatures used |
| `FoundationModuleStateType` (conf, log, gpbs, ctxp, api) and `FoundationModuleServiceType` (initI18n, setModuleInfo, alterBreadcrumb) | Both new states and `HomeService` satisfy them |
| Path aliases `@area`, `@base`, `@module`, `@libs` | Present in `tsconfig.json` |
| 4 game `/home` redirects (§3.21) | All 4 are live code (TypeScript AST check), not inside a comment block |
| Circular imports (`GameState` → `HomeRoute` → `OpenAreaRoute`, `open/const` → `GameRoute`) | No cycle. `GameRoute` is already in the main bundle through `OpenAreaRegistry`, so there's no bundle-size change |
| Theme `open-area-layout-component > header/main/footer` | Bypassed by the root `<div>` (F1). The host stays `display: block` |
| Store key `'oal'` | Unique (only `open/const.ts`; `protected/const.ts` documents it) |
| 403/404/503 "Home" buttons | Already `OpenAreaRoute.absolutePathArr()`, so they reach `/` with no change |
| Home i18n | 6 files (ar, en, es, fr, gu, hi). `sync.i18n` script exists |

---

## 9. Implementation record (2026-12-03)

| Phase | Result |
|---|---|
| P0 | Done as planned (§3.10, §3.21, §3.22). |
| P2 / P3 | Done as planned. SVG paths were copied from `design-html/template.html` by script, not retyped. |
| P4 | `ng build --configuration debug` passes with no warnings. Pixel diff `/design-html` vs `/` at 390 / 599 / 960 / 1280 / 1440 / 1680px: header and body identical, footer differs only where §5 expects. Signed-in header not checked (local API handshake failed). `npm test` fails to compile because of a pre-existing `Phaser` namespace issue, see `docs/ai/KNOWN_ISSUES.md` DEF-006. |
| P5 | **Changed by request:** `design-html/` is **kept** as physical reference code, not deleted. Only its integration was removed (`OLDCODE`): the import and row in `open/registry.ts`, and the import and bare key in `open/const.ts`. Its own `route.ts` header now says "REFERENCE ONLY" and how to re-enable it. It is no longer in the bundle. |
| P6 | `docs/ai`: FEATURE_MAP (FEAT-019), ARCHITECTURE §2, DECISIONS (DEC-011..013), SYSTEM_INVARIANTS (INV-016..018), KNOWN_ISSUES (DEF-006, RISK-004), WORK_LOG (2026-12-03). |

**Rename (2026-12-03, after implementation):** `bare` → **`hideHeaderFooter`** and `OAL_BARE_REGISTRY_KEYS` → **`OAL_HIDE_HEADER_FOOTER_REGISTRY_KEYS`** (your choice; the new names say what the flag does). Code snippets above use the new names. Earlier prose that says "bare mode" means the same thing.
