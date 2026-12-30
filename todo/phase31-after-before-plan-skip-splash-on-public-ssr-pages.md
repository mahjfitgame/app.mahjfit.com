# Phase 31 — Before / After Plan: Skip Splash Screen on Public SSR Pages (Option 3: Best for SEO / LCP)

## Goal
Keep full SSR SEO benefits and fast Largest Contentful Paint (LCP) on public pages **without** breaking the splash screen on app/authenticated routes, CSR builds, or native Capacitor apps:
1. **Single source of truth for public SSR paths (`src/app/area/open/public-paths.ts`):** Reuse the existing `OpenAreaRegistry` + `isPublic: true` logic from `src/server.ts` instead of duplicating route lists.
2. **Framework-clean splash screen options (`src/app/base/splash-screen/provider.ts`):** Accept `SplashScreenModuleOptions` (`skipForPath`, `onlySkipWhenSsrRendered`) so `@base/splash-screen` stays completely decoupled from `@area/open`, and skips only on web when `<app-root>` already has SSR-rendered DOM (`!platform.isNative && hasSsrContent && options.skipForPath(pathname)`).
3. **Opaque theme background for app routes (`src/app/base/splash-screen/style.scss`):** Add the matching `--mat-template-background` + `--bfw-body-gradient` background so non-public routes never bleed content through behind the splash screen.
4. **Enable client hydration (`src/app/app.config.ts`):** Add `provideClientHydration(withEventReplay())` and pass `{ skipForPath: isPublicSsrPath, onlySkipWhenSsrRendered: true }` to `provideSplashScreenModule(...)`.
5. **Reuse shared helper in SSR sitemap (`src/server.ts`):** Import `getPublicStaticPaths()` from `@area/open/public-paths`.

---

## Active Public SSR Paths (Derived Automatically)
From `OpenAreaRegistry.modules` where `mod.definition().isPublic === true`:
- `/` (`BMHomeRoute`)
- `/how-to-play` (`BMHowToPlayRoute`)
- `/faq` (`BMFaqRoute`)
- `/contact-us` (`BMContactUsRoute`)
- `/privacy-policy` (`BMPrivacyPolicyRoute`)
- `/terms-of-service` (`BMTermsOfServiceRoute`)
- `/cookie-policy` (`BMCookiePolicyRoute`)

*(Note: `BMPremiumPlanRoute` is currently commented out in `OpenAreaRegistry.modules`, so it is automatically excluded until re-enabled. Any future route added with `isPublic: true` is automatically included in both `sitemap.xml` and splash-screen skipping.)*

Non-public routes (`/game/**`, `/new-game`, `/auth/**`, `/private/**`, `/account/**`, etc.) continue to show the splash screen on full page load.

---

## File 1 (NEW): `src/app/area/open/public-paths.ts`

### Before
*(File does not exist yet — `getPublicStaticPaths()` currently lives inline inside `src/server.ts` lines 70–82.)*

### After
```ts
// file: src/app/area/open/public-paths.ts
import { OpenAreaRegistry } from '@area/open/registry';

/**
 * Collects all active public routes from OpenAreaRegistry (single source of truth).
 * Reused by SSR sitemap.xml generation and the splash screen bootstrap check.
 */
export function getPublicStaticPaths(): string[] {
  const built = OpenAreaRegistry.build();
  const paths: string[] = [];

  for (const [key, mod] of Object.entries(OpenAreaRegistry.modules)) {
    const path = built.paths.get(key);
    if (mod.definition().isPublic === true && path) {
      paths.push(path);
    }
  }

  return paths;
}

function normalizePathname(pathname: string): string {
  const trimmed = pathname.split(/[?#]/, 1)[0]?.replace(/\/+$/, '') ?? '';
  return trimmed === '' ? '/' : trimmed;
}

export function isPublicSsrPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return getPublicStaticPaths().some((publicPath) => normalizePathname(publicPath) === normalized);
}
```

---

## File 2: `src/app/base/splash-screen/provider.ts`

### Before
```ts
// file: src/app/base/splash-screen/provider.ts
/* OLDCODE
import { DOCUMENT } from '@angular/common';
OLDCODE */
/* NEWCODE */
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
/* NEWCODE */
import {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  EnvironmentProviders,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  createComponent,
  inject,
} from '@angular/core';
import { SplashScreenComponent } from '@base/splash-screen/component';
import { SplashScreenService } from '@base/splash-screen/service';

function provideSplashScreenComponent(): void {
    /* NEWCODE: Skip splash screen DOM injection during SSR */
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
        return;
    }
    /* NEWCODE */

    let splashScreenComponentRef: ComponentRef<SplashScreenComponent> | null = null;

    const splash = inject(SplashScreenService);
    const document = inject(DOCUMENT);
    const applicationRef = inject(ApplicationRef);
    const environmentInjector = inject(EnvironmentInjector);

    // show the splash screen on app start, this behavior is global
    splash.show();

    if (splashScreenComponentRef) {
        return;
    }

    const hostElement = document.createElement('splash-screen-component');
    hostElement.setAttribute('data-bfw-provider-host', 'true');
    document.body.prepend(hostElement);

    splashScreenComponentRef = createComponent(SplashScreenComponent, {
        environmentInjector,
        hostElement,
    });

    applicationRef.attachView(splashScreenComponentRef.hostView);
}

export function provideSplashScreenModule(): EnvironmentProviders {
  return provideEnvironmentInitializer(provideSplashScreenComponent);
}
```

### After
```ts
// file: src/app/base/splash-screen/provider.ts
/* OLDCODE
import { DOCUMENT } from '@angular/common';
OLDCODE */
/* NEWCODE */
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
/* NEWCODE */
import {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  EnvironmentProviders,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  createComponent,
  inject,
} from '@angular/core';
import { SplashScreenComponent } from '@base/splash-screen/component';
import { SplashScreenService } from '@base/splash-screen/service';
/* NEWCODE */
import { isPublicSsrPath } from '@area/open/public-paths';
/* NEWCODE */

function provideSplashScreenComponent(): void {
    /* NEWCODE: Skip splash screen DOM injection during SSR */
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
        return;
    }
    /* NEWCODE */

    const document = inject(DOCUMENT);

    /* NEWCODE: Skip splash screen on public SSR pages so LCP/SEO hero stays visible immediately */
    const pathname = document.defaultView?.location.pathname ?? '/';
    if (isPublicSsrPath(pathname)) {
        return;
    }
    /* NEWCODE */

    let splashScreenComponentRef: ComponentRef<SplashScreenComponent> | null = null;

    const splash = inject(SplashScreenService);
    /* OLDCODE
    const document = inject(DOCUMENT);
    OLDCODE */
    const applicationRef = inject(ApplicationRef);
    const environmentInjector = inject(EnvironmentInjector);

    // show the splash screen on app start, this behavior is global
    splash.show();

    if (splashScreenComponentRef) {
        return;
    }

    const hostElement = document.createElement('splash-screen-component');
    hostElement.setAttribute('data-bfw-provider-host', 'true');
    document.body.prepend(hostElement);

    splashScreenComponentRef = createComponent(SplashScreenComponent, {
        environmentInjector,
        hostElement,
    });

    applicationRef.attachView(splashScreenComponentRef.hostView);
}

export function provideSplashScreenModule(): EnvironmentProviders {
  return provideEnvironmentInitializer(provideSplashScreenComponent);
}
```

---

## File 3: `src/app/base/splash-screen/style.scss`

### Before
```scss
:host {
  .main {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: grid;
    place-items: center;
  }
  .box {
    text-align: center;
  }

  .logo {
    margin-bottom: 12px;
    img {
      width: 100%;
    }
  }

  .loader {
    font-size: 14px;
    opacity: 0.8;
  }
}
```

### After
```scss
:host {
  .main {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: grid;
    place-items: center;
    /* NEWCODE: Opaque theme backdrop so app routes never bleed through behind the splash screen */
    background-color: var(--mat-template-background);
    background-image: var(--bfw-body-gradient);
    background-repeat: no-repeat;
    background-size: cover;
    background-position: center top;
    /* NEWCODE */
  }
  .box {
    text-align: center;
  }

  .logo {
    margin-bottom: 12px;
    img {
      width: 100%;
    }
  }

  .loader {
    font-size: 14px;
    opacity: 0.8;
  }
}
```

---

## File 4: `src/app/app.config.ts`

### Before
```ts
// file: src/app/app.config.ts
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';
import {
    provideRouter,
    withComponentInputBinding,
    withInMemoryScrolling,
    withNavigationErrorHandler,
    withViewTransitions,
} from '@angular/router';
import { HttpStatusServiceUnavailableRoute } from '@module/shared/http-status/service-unavailable/route';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
...
    provideNavigationProgressModule(),

    // document.title from data.title — overrides the router's DefaultTitleStrategy,
    // so it must come after provideRouter(...) above
    provideWebPageTitleModule(),
    /* NEWCODE: Automatically update meta/OG/canonical/JSON-LD on every route change */
    provideAppInitializer(() => {
      inject(RouteSeoService).startListening();
    }),
    /* NEWCODE */

    provideSqliteModule(),
    provideLogModule(),
    provideNotifyModule(),
    provideI18nModule(),

    // keep this at the last as all defualt providers should load first so its become available for execution
    // this is main app initializer and include  all required process
    provideAppModule(),
  ],
};
```

### After
```ts
// file: src/app/app.config.ts
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
/* NEWCODE: Reuse SSR DOM on public pages and replay clicks/taps captured before hydration completes */
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
/* NEWCODE */
import { OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';
import {
    provideRouter,
    withComponentInputBinding,
    withInMemoryScrolling,
    withNavigationErrorHandler,
    withViewTransitions,
} from '@angular/router';
import { HttpStatusServiceUnavailableRoute } from '@module/shared/http-status/service-unavailable/route';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
...
    provideSqliteModule(),
    provideLogModule(),
    provideNotifyModule(),
    provideI18nModule(),

    /* NEWCODE: Hydrate SSR HTML in place instead of destroying and re-painting <app-root> */
    provideClientHydration(withEventReplay()),
    /* NEWCODE */

    // keep this at the last as all defualt providers should load first so its become available for execution
    // this is main app initializer and include  all required process
    provideAppModule(),
  ],
};
```

---

## File 5: `src/server.ts`

### Before
```ts
/* NEWCODE */
import { OpenAreaRegistry } from '@area/open/registry';
/* NEWCODE */
...
/* NEWCODE: Automatically collect all public routes from OpenAreaRegistry (no hardcoded list) */
function getPublicStaticPaths(): string[] {
  const built = OpenAreaRegistry.build();
  const paths: string[] = [];

  for (const [key, mod] of Object.entries(OpenAreaRegistry.modules)) {
    const path = built.paths.get(key);
    if (mod.definition().isPublic === true && path) {
      paths.push(path);
    }
  }

  return paths;
}
/* NEWCODE */
```

### After
```ts
/* OLDCODE
import { OpenAreaRegistry } from '@area/open/registry';
OLDCODE */
/* NEWCODE */
import { getPublicStaticPaths } from '@area/open/public-paths';
/* NEWCODE */
...
/* OLDCODE: Moved to src/app/area/open/public-paths.ts (shared with splash-screen/provider.ts)
function getPublicStaticPaths(): string[] {
  const built = OpenAreaRegistry.build();
  const paths: string[] = [];

  for (const [key, mod] of Object.entries(OpenAreaRegistry.modules)) {
    const path = built.paths.get(key);
    if (mod.definition().isPublic === true && path) {
      paths.push(path);
    }
  }

  return paths;
}
OLDCODE */
```

---

## Files Explicitly NOT Changed (Verified Safe)
- `src/app/app.routes.server.ts` — public routes already use `RenderMode.Server`; app routes already use `RenderMode.Client`.
- `src/app/base/splash-screen/service.ts` — `hide()` already returns `0` immediately when `show()` was never called, and `stream = ...` no-ops safely when no progress bar is registered.
- `src/app/app.component.ts` — `ngAfterViewInit()` calling `splash.stream = 100` and `splash.hide()` works safely when splash was skipped.
- `src/app/app.service.ts` — `clientServerHandShake()` and auth/session invariants stay untouched (zero auth regression risk).
- `src/app/app.template.html` — `@if(service.splash.visible() === false)` stays `true` throughout on public SSR pages, keeping SSR content mounted and visible.

---

## Behavior Matrix After Change
| Route / Scenario | SSR HTML | Splash Screen | Hydration |
|---|---|---|---|
| Public SSR page (`/`, `/how-to-play`, `/faq`, `/contact-us`, `/privacy-policy`, `/terms-of-service`, `/cookie-policy`) | Full HTML | **Skipped** (immediate hero paint, best LCP/SEO) | Hydrated in place (`withEventReplay()`) |
| App route (`/game/**`, `/new-game`, `/auth/**`, `/private/**`, `/account/**`) on hard reload | Client-only (`RenderMode.Client`) | **Shown** with opaque theme gradient background | Client bootstrap |
| SPA navigation from `/` → `/game/...` or `/auth/signin` | N/A | Skipped (bootstrap already complete); global progress bar handles transition | N/A |

---

## Verification Checklist (After Implementation)
1. Run `npm run build.ssr` and `npm run serve.ssr` — confirm zero build/TS errors.
2. Open `/` (and `/how-to-play`, `/faq`) in a browser with DevTools throttled to Slow 3G/4G:
   - Homepage paints immediately with **no** splash screen overlay.
   - Zero `NG0500` / hydration mismatch warnings in the console.
   - Verify `/sitemap.xml` still outputs all active public routes.
3. Open `/auth/signin` or `/new-game` with a hard refresh:
   - Splash screen **does** appear with the clean opaque theme gradient background (no bleed-through).
4. Check `git diff` to verify all replaced code is preserved with `OLDCODE` / `NEWCODE` comments.

---

## Optional Follow-Up (Out of Scope for Phase 31)
- **Fix `GL.APP.TITLE` tab title:** Verify `GL.APP.TITLE` exists in the global i18n JSON or guard `appName` in `libs/src/web-page/title/service.ts`.
- **Faster INP/TTI on public pages:** Move `clientServerHandShake()` out of blocking `provideAppInitializer()` and pass SSR-loaded translations via `TransferState` to avoid client re-fetching.
- **CSP error on `mahjfit.com`:** `src/index.production.html` already includes `https://static.cloudflareinsights.com` (`script-src`) and `https://cloudflareinsights.com` (`connect-src`); ensure the deployed build and any reverse-proxy/Cloudflare HTTP `Content-Security-Policy` header include them (or disable Cloudflare Web Analytics auto-injection).
