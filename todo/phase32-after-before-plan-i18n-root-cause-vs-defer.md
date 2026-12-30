# Phase 32 — Before / After Plan: Root-Cause i18n Fix vs `@defer (on idle)` Across `src/app`

## Problem Statement
When a page loads initially (or navigates to a module before its JSON finishes fetching), raw translation keys (e.g. `BM_DASHBOARD.TAGLINE`, `BM_NEW_GAME.MODULE.TITLE`, `HTTP_STATUS_FORBIDDEN.MODULE.TITLE`, `GL.APP.TITLE`) flash briefly on screen.

Today, [src/app/module/shared/http-status/forbidden/template.html](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/shared/http-status/forbidden/template.html) (and 10 other templates) work around this with `@defer (on idle) { ... } @placeholder (minimum 400ms) { ... }`.

### Measured Facts from This Codebase
- **75 HTML templates** in `src/app/` use `transloco`:
  - **7 public SSR SEO pages:** `home`, `how-to-play`, `faq`, `contact-us`, `privacy-policy`, `terms-of-service`, `cookie-policy`
  - **10 business app pages/dialogs:** `dashboard`, `dashboard/join-dialog`, `friends`, `new-game`, `premium-plan`, `profile`, `profile/account`, `profile/game-preference`, `profile/overview`, `progress-card`
  - **8 shared preboarding / onboarding / HTTP status pages:** `forbidden`, `not-found`, `service-unavailable`, `signout`, `forgot-password`, `recover-password`, `signin`, `signup` *(most already use `@defer (on idle)`)*
  - **7 area layout / nav templates:** `area/auth`, `area/auth/nav`, `area/open`, `area/open/header-slot`, `area/open/nav`, `area/private`, `area/private/nav`
  - **20 base CRUD templates:** `src/app/base/crud/**`
  - **19 base `ui-input` templates:** `src/app/base/ui-input/**`
  - **4 other base templates:** `confirmation-dialog`, `cookie-consent`, `image-slideshow`, `internationalization`
- **i18n bundle size (measured from `public/i18n-runtime/registry.json`):**
  - Total registered modules: **23** (`global`: **1**, missing `en.json`: **0**)
  - Total size of **all 23 `en.json` files combined**: **56.1 KB uncompressed** (~12–15 KB gzipped)
  - Global bundle alone: **10.6 KB**
- **Existing bugs causing raw key flashes:**
  1. **Fire-and-forget module fetch:** `I18nService.useModule(key)` subscribes without blocking first render; Transloco's default missing handler echoes the raw key (`FOO.BAR`) until the HTTP call finishes.
  2. **Uncached `registry.json`:** `I18nService.loadRegistry()` re-fetches `/i18n-runtime/registry.json` on every single `loadModule()` call instead of caching it in memory.
  3. **No `TransferState` from SSR → browser:** `ServerI18nLoader` already loads **all 23 bundles** on the server from disk, but throws them away instead of handing them to the browser via Angular `TransferState`.
  4. **Unfiltered `GL.APP.TITLE` fallback:** `WebPageTitleService.apply()` sets `document.title` to `appName` without guarding against an echoed `GL.*` key.

---

## Side-by-Side Comparison

| Criteria | Approach A: Root-Cause i18n Fix *(Recommended)* | Approach B: `@defer (on idle)` + `@placeholder (minimum 400ms)` Across All 75 Templates |
|---|---|---|
| **Files changed** | **4–5 core files** in `src/app/base/internationalization/` (+ 1 line in `libs/src/web-page/title/service.ts`) | **75 HTML templates** across `src/app/` |
| **Eliminates raw key flash on slow 3G/4G?** | **Yes — 100%** (never renders raw keys even if a request takes 2s) | **No** (if JSON takes > 400ms, raw keys still flash when `@defer` activates) |
| **Public SSR SEO / LCP impact** | **Improves** (real translated HTML on SSR + zero re-fetch via `TransferState`, zero `GL.APP.TITLE` flash) | **Severe regression** (SSR renders `@placeholder` skeleton divs instead of `<h1>`, body text, FAQs, policies — harms SEO & LCP) |
| **UX inside forms (`ui-input/*`) & tables (`crud/*`)** | **Instant, zero flicker** | **400ms pulsing skeleton inside every field, button, nav link, and table row** |
| **Accessibility & focus** | **Unchanged, clean** | Risks delaying labels, `aria-label`, and initial focus targets |
| **Unit tests (`*.spec.ts`)** | **Zero breakage** | Can break tests querying DOM synchronously after `fixture.detectChanges()` |
| **Maintenance cost** | **One place** (new modules automatically covered) | Every new template & every key must manually repeat `@defer` + sized skeleton CSS |
| **Existing `@defer` blocks in `forbidden`, `not-found`, etc.** | Safe to keep or simplify later | Must stay in sync manually |

---

## Approach A (Recommended): Root-Cause i18n Fix — Before / After Snippets

### File 1 (NEW): `src/app/base/internationalization/missing-handler.ts`

#### Before
*(Does not exist — Transloco uses its default handler, which returns the raw key string such as `BM_NEW_GAME.MODULE.TITLE` whenever a key isn't loaded yet.)*

#### After
```ts
// file: src/app/base/internationalization/missing-handler.ts
import { isDevMode } from '@angular/core';
import { Injectable } from '@angular/core';
import { TranslocoConfig, TranslocoMissingHandler } from '@jsverse/transloco';

/**
 * Returns an empty string instead of echoing raw i18n keys (e.g. "BM_HOME.TITLE")
 * while a bundle is still loading or if a key is temporarily absent.
 * Logs a warning in dev mode so real typos stay visible during development.
 */
@Injectable({ providedIn: 'root' })
export class SilentMissingHandler implements TranslocoMissingHandler {
  public handle(key: string, _config: TranslocoConfig): string {
    if (isDevMode()) {
      // Optional: downgrade or filter keys while module bundles are loading
      console.warn(`[i18n] Missing translation key: "${key}"`);
    }
    return '';
  }
}
```

*(Note: returning `''` guarantees **no user ever sees a raw key** anywhere — not in headings, buttons, placeholders, `aria-label`, or `document.title` — even on a completely missing key!)*

---

### File 2: `src/app/base/internationalization/provider.ts`

#### Before
```ts
// file: src/app/base/internationalization/provider.ts
import { inject, isDevMode, provideAppInitializer } from '@angular/core';
import { provideTransloco } from '@jsverse/transloco';
import { I18N_ALLOWED_LANG, I18N_DEFAULT_LANG } from '@base/internationalization/const';
import { I18nLoader } from '@base/internationalization/loader';
import { I18nService } from '@base/internationalization/service';

export function provideI18nModule() {
    return [
        provideTransloco({
            config: {
                availableLangs: I18N_ALLOWED_LANG,
                defaultLang: I18N_DEFAULT_LANG,
                fallbackLang: I18N_DEFAULT_LANG,
                reRenderOnLangChange: true,
                prodMode: !isDevMode(),
                missingHandler: {
                    logMissingKey: !isDevMode()
                }
            },
            loader: I18nLoader
        }),
        provideAppInitializer(() => {
            const i18n = inject(I18nService);
            return i18n.init();
        })
    ];
}
```

#### After
```ts
// file: src/app/base/internationalization/provider.ts
import { inject, isDevMode, provideAppInitializer } from '@angular/core';
/* OLDCODE
import { provideTransloco } from '@jsverse/transloco';
OLDCODE */
/* NEWCODE */
import { provideTransloco, TRANSLOCO_MISSING_HANDLER } from '@jsverse/transloco';
import { SilentMissingHandler } from '@base/internationalization/missing-handler';
/* NEWCODE */
import { I18N_ALLOWED_LANG, I18N_DEFAULT_LANG } from '@base/internationalization/const';
import { I18nLoader } from '@base/internationalization/loader';
import { I18nService } from '@base/internationalization/service';

export function provideI18nModule() {
    return [
        provideTransloco({
            config: {
                availableLangs: I18N_ALLOWED_LANG,
                defaultLang: I18N_DEFAULT_LANG,
                fallbackLang: I18N_DEFAULT_LANG,
                reRenderOnLangChange: true,
                prodMode: !isDevMode(),
                missingHandler: {
                    /* OLDCODE
                    logMissingKey: !isDevMode()
                    OLDCODE */
                    /* NEWCODE */
                    logMissingKey: isDevMode(),
                    /* NEWCODE */
                }
            },
            loader: I18nLoader
        }),
        /* NEWCODE: Never echo raw keys to the UI while translations are loading */
        { provide: TRANSLOCO_MISSING_HANDLER, useClass: SilentMissingHandler },
        /* NEWCODE */
        provideAppInitializer(() => {
            const i18n = inject(I18nService);
            return i18n.init();
        })
    ];
}
```

---

### File 3: `src/app/base/internationalization/server-loader.ts` (Add `TransferState` write)

#### Before
```ts
// inside ServerI18nLoader.getTranslation(lang)
      return of(merged);
    } catch {
      return of({});
    }
```

#### After
```ts
// file: src/app/base/internationalization/server-loader.ts
import { inject, Injectable, makeStateKey, TransferState } from '@angular/core';
...
export const i18nStateKey = (lang: string) => makeStateKey<Translation>(`bfw-i18n-${lang}`);

@Injectable()
export class ServerI18nLoader implements TranslocoLoader {
  private readonly transferState = inject(TransferState);

  public getTranslation(lang: string): Observable<Translation> {
    ...
      /* NEWCODE: Hand SSR-loaded translations to the browser to prevent re-fetch & raw key flash */
      this.transferState.set(i18nStateKey(safeLang), merged);
      /* NEWCODE */
      return of(merged);
    } catch {
      return of({});
    }
  }
}
```

---

### File 4: `src/app/base/internationalization/loader.ts` (Read `TransferState` + cache registry + optional full preload)

#### Before
```ts
    public getTranslation(lang: string): Observable<Translation> {
        const safeLang = this.safeLang(lang);

        return this.loadRegistry().pipe(
            switchMap((registry) => {
                const globalItems = registry.items.filter((item) => item.global);

                const requests: Observable<I18nTranslationObject>[] = globalItems.map((item) => {
                    return this.loadItemTranslation(item, safeLang);
                });
                ...
```

#### After
```ts
    private readonly transferState = inject(TransferState);
    private registryCache$: Observable<I18nRegistry> | null = null;

    public getTranslation(lang: string): Observable<Translation> {
        const safeLang = this.safeLang(lang);

        /* NEWCODE: Reuse SSR-transferred bundle immediately (zero HTTP delay, zero flash) */
        const stateKey = makeStateKey<Translation>(`bfw-i18n-${safeLang}`);
        if (this.transferState.hasKey(stateKey)) {
            const transferred = this.transferState.get(stateKey, {});
            this.transferState.remove(stateKey);
            return of(transferred);
        }
        /* NEWCODE */

        return this.loadRegistry().pipe(
            switchMap((registry) => {
                /* OLDCODE
                const globalItems = registry.items.filter((item) => item.global);

                const requests: Observable<I18nTranslationObject>[] = globalItems.map((item) => {
                    return this.loadItemTranslation(item, safeLang);
                });
                OLDCODE */
                /* NEWCODE: All 23 en.json bundles total only 56 KB (~12-15 KB gzipped) — load together on bootstrap so no route ever flashes raw keys */
                const items = registry.items;

                const requests: Observable<I18nTranslationObject>[] = items.map((item) => {
                    return this.loadItemTranslation(item, safeLang);
                });
                /* NEWCODE */
                ...
    }

    private loadRegistry(): Observable<I18nRegistry> {
        /* OLDCODE
        return this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError(() => {
                return of({
                    generated_at: '',
                    items: []
                });
            })
        );
        OLDCODE */
        /* NEWCODE: Cache registry.json once in memory instead of re-fetching per module */
        this.registryCache$ ??= this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError(() => of({ generated_at: '', items: [] })),
            shareReplay(1),
        );
        return this.registryCache$;
        /* NEWCODE */
    }
```

*(Note: When `TransferState` hits on SSR pages, `I18nService` should also mark all registry modules as loaded for that `lang` — or skip duplicate per-module fetches when `loadModule` finds keys already present — so client navigations make zero redundant HTTP requests!)*

---

### File 5 (Bonus): `src/app/base/internationalization/service.ts` (Cache `registry.json`)

#### Before
```ts
    private loadRegistry(): Observable<I18nRegistry> {
        return this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError(() => {
                return of({
                    generated_at: '',
                    items: []
                });
            })
        );
    }
```

#### After
```ts
    private registryCache$: Observable<I18nRegistry> | null = null;

    private loadRegistry(): Observable<I18nRegistry> {
        /* OLDCODE
        return this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError(() => {
                return of({
                    generated_at: '',
                    items: []
                });
            })
        );
        OLDCODE */
        /* NEWCODE: Avoid re-fetching registry.json on every module constructor */
        this.registryCache$ ??= this.http.get<I18nRegistry>(`/${I18N_RUNTIME_DIR}/registry.json`).pipe(
            catchError(() => of({ generated_at: '', items: [] })),
            shareReplay(1),
        );
        return this.registryCache$;
        /* NEWCODE */
    }
```

*(Bonus: in `libs/src/web-page/title/service.ts`, also guard `appName` against echoing `GL.APP.TITLE` when missing — e.g. fall back to `'Mahjfit'`.)*

---

## Approach B: `@defer (on idle)` + `@placeholder (minimum 400ms)` (Reference Pattern from `forbidden/template.html`)

### Example — `src/app/module/business/dashboard/template.html`

#### Before
```html
      <div class="tw:min-w-0">
        <h1 class="tw:m-0 tw:text-2xl tw:sm:text-4xl tw:font-bold tw:tracking-tight tw:text-secondary">{{
          'BM_DASHBOARD.TAGLINE' | transloco }}</h1>
        <p class="tw:m-0 tw:mt-1 tw:text-sm tw:sm:text-base tw:text-on-surface/70">{{ 'BM_DASHBOARD.START_HINT' |
          transloco }}</p>
      </div>
```

#### After
```html
      <div class="tw:min-w-0">
        <!-- OLDCODE
        <h1 class="tw:m-0 tw:text-2xl tw:sm:text-4xl tw:font-bold tw:tracking-tight tw:text-secondary">{{
          'BM_DASHBOARD.TAGLINE' | transloco }}</h1>
        <p class="tw:m-0 tw:mt-1 tw:text-sm tw:sm:text-base tw:text-on-surface/70">{{ 'BM_DASHBOARD.START_HINT' |
          transloco }}</p>
        OLDCODE -->
        <!-- NEWCODE: hide raw keys behind 400ms skeleton (does NOT wait for actual i18n fetch) -->
        @defer (on idle) {
        <h1 class="tw:m-0 tw:text-2xl tw:sm:text-4xl tw:font-bold tw:tracking-tight tw:text-secondary">{{
          'BM_DASHBOARD.TAGLINE' | transloco }}</h1>
        <p class="tw:m-0 tw:mt-1 tw:text-sm tw:sm:text-base tw:text-on-surface/70">{{ 'BM_DASHBOARD.START_HINT' |
          transloco }}</p>
        } @placeholder (minimum 400ms) {
        <div class="tw:animate-pulse" aria-hidden="true">
          <div class="tw:h-9 tw:w-3/4 tw:rounded-lg tw:bg-primary/10 tw:mb-2"></div>
          <div class="tw:h-4 tw:w-1/2 tw:rounded tw:bg-primary/10"></div>
        </div>
        }
        <!-- NEWCODE -->
      </div>
```

### Example — `src/app/module/business/new-game/template.html`

#### Before
```html
      <h1 class="tw:text-3xl tw:md:text-4xl tw:font-bold tw:tracking-tight tw:text-center tw:text-secondary {{ service.openUi.lgAndUp }}">
        {{ 'BM_NEW_GAME.MODULE.TITLE' | transloco }}
      </h1>
      <p class="tw:mt-1 tw:text-sm tw:md:text-base tw:text-center tw:text-on-surface {{ service.openUi.lgAndUp }}">{{ 'BM_NEW_GAME.MODULE.HINT' | transloco }}</p>
```

#### After
```html
      <!-- OLDCODE
      <h1 class="tw:text-3xl tw:md:text-4xl tw:font-bold tw:tracking-tight tw:text-center tw:text-secondary {{ service.openUi.lgAndUp }}">
        {{ 'BM_NEW_GAME.MODULE.TITLE' | transloco }}
      </h1>
      <p class="tw:mt-1 tw:text-sm tw:md:text-base tw:text-center tw:text-on-surface {{ service.openUi.lgAndUp }}">{{ 'BM_NEW_GAME.MODULE.HINT' | transloco }}</p>
      OLDCODE -->
      <!-- NEWCODE -->
      @defer (on idle) {
      <h1 class="tw:text-3xl tw:md:text-4xl tw:font-bold tw:tracking-tight tw:text-center tw:text-secondary {{ service.openUi.lgAndUp }}">
        {{ 'BM_NEW_GAME.MODULE.TITLE' | transloco }}
      </h1>
      <p class="tw:mt-1 tw:text-sm tw:md:text-base tw:text-center tw:text-on-surface {{ service.openUi.lgAndUp }}">{{ 'BM_NEW_GAME.MODULE.HINT' | transloco }}</p>
      } @placeholder (minimum 400ms) {
      <div class="tw:animate-pulse {{ service.openUi.lgAndUp }}" aria-hidden="true">
        <div class="tw:mx-auto tw:h-10 tw:w-2/3 tw:rounded-lg tw:bg-primary/10 tw:mb-2"></div>
        <div class="tw:mx-auto tw:h-4 tw:w-1/2 tw:rounded tw:bg-primary/10"></div>
      </div>
      }
      <!-- NEWCODE -->
```

### Why Approach B Should NOT Be Applied Globally
- **Public SSR pages (`home`, `how-to-play`, `faq`, `contact-us`, `privacy-policy`, `terms-of-service`, `cookie-policy`):** `@defer (on idle)` renders `@placeholder` skeleton HTML in the SSR response instead of real content — breaking SEO indexing and LCP.
- **`src/app/base/ui-input/*` (19 templates) & `src/app/base/crud/*` (20 templates):** Wrapping every label, hint, error, and table button in `@placeholder (minimum 400ms)` causes heavy visual flicker and breaks synchronous unit test queries.
- **Note on `src/app/module/business/new-game/component.spec.ts`:** Existing tests query form controls synchronously right after `detectChanges()`, so deferring the form body would break them.

---

## Recommendation
Implement **Approach A (Root-Cause i18n Fix)** across `src/app/base/internationalization/` (4–5 files):
- Solves raw key flashes for **all 75 templates** immediately — including `ui-input`, `crud`, navs, headers, and public SSR pages.
- Keeps full SEO/SSR HTML intact and eliminates redundant `registry.json` fetches.
- Optionally pair with **minimal `@defer (on idle)` only on CSR page headings** if you explicitly want a loading skeleton on slow networks (never on public SSR pages or base form/CRUD controls).

*(Wait for user approval before modifying any files.)*
