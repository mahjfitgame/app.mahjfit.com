# Phase 1 & 2: Dynamic SEO + SSR Implementation Plan (English Only)

**Goal:** Make all public static and upcoming dynamic database-driven pages indexable and rankable on **Google** and **AI Search** (ChatGPT, Perplexity, Claude) using **English (`en`)** for now (multi-language `hreflang` URLs will be added later).

**Style Rule:** All code snippets are written in simple, straightforward Angular/TypeScript so any developer (6+ months experience) can understand and maintain them.

---

## Overview of Phases

- **Phase 1 (On-Page SEO, Dynamic Route Structure & Crawl Files):**
  1. Default fallback meta tags in `src/index.html`
  2. Simple `RouteSeoService` wired in `src/app/app.config.ts` (with clean canonical URLs)
  3. Route-level SEO & rich JSON-LD (`SoftwareApplication`, `FAQPage`, `HowTo`) for Google + AI
  4. Upcoming dynamic DB public route template (`/blog/:slug`, `/tournament/:slug`, etc.)
  5. `public/robots.txt` and `public/llms.txt`
- **Phase 2 (Robust Angular SSR + Real Status Codes + Dynamic Sitemap):**
  1. Separate Web SSR config in `angular.json` (keeps Capacitor iOS/Android builds safe!)
  2. `src/app/app.routes.server.ts` (`RenderMode.Server` for public pages, `RenderMode.Client` for `/game/**` & private areas, real HTTP `404` for `/404` and `**`)
  3. `src/main.server.ts`, `src/app/app.config.server.ts`, and `src/server.ts` (with cached `/sitemap.xml`)
  4. Guard browser-only code (`AppService`, `UrlState`, Transloco `en` SSR wait)
- **Phase 3 (BFW API Backend Contract):**
  - Public unauthenticated endpoints for dynamic pages, SEO metadata, and sitemap URLs.

---

## Phase 1: On-Page SEO, Dynamic Route Structure & Crawl Files

### 1.1 Default Fallback Meta Tags — `src/index.html`

**Before (`src/index.html`):**
```html
<head>
  <meta charset="utf-8" />
  <title>Mahjfit</title>
  <base href="/" />
```

**After (`src/index.html`):**
```html
<head>
  <meta charset="utf-8" />
  <title>Mahjfit — Play American Mahjong Online</title>
  <base href="/" />
  <!-- NEWCODE: Default SEO fallback tags (overwritten dynamically per route) -->
  <meta name="description" content="Play American Mahjong online with friends or AI bots following NMJL rules. Practice Charleston, learn hands, and track your progress." />
  <meta name="robots" content="index, follow" />
  <meta property="og:site_name" content="Mahjfit" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="https://app.mahjfit.com/assets/seo/og-default.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <!-- NEWCODE -->
```

---

### 1.2 Simple Route SEO Service — `libs/src/web-page/on-page-seo/route-seo.service.ts` *(New File)*

Listens to route changes, strips query parameters (`?utm_...`) from canonical URLs so Google never splits ranking across duplicate URLs, and updates `WebPageOnPageSeoService`.

**Before:**
*(File does not exist yet)*

**After (`libs/src/web-page/on-page-seo/route-seo.service.ts`):**
```ts
import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { WebPageOnPageSeoService } from './service';
import { OnPageSeoType } from './type';
import { RI_PRIVATE_PAGE, RI_PUBLIC_PAGE } from './const';

@Injectable({ providedIn: 'root' })
export class RouteSeoService {
  private readonly router = inject(Router);
  private readonly seo = inject(WebPageOnPageSeoService);
  private readonly doc = inject(DOCUMENT);

  /** Call once at app startup from app.config.ts */
  public startListening(): void {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.applySeoFromCurrentRoute();
      });
  }

  /** Reads `data.seo` from the active route and applies meta, canonical, OG & JSON-LD */
  public applySeoFromCurrentRoute(): void {
    const leaf = this.getDeepestRoute(this.router.routerState.snapshot.root);
    const routeSeo = (leaf.data?.['seo'] as OnPageSeoType | undefined) ?? {};
    const isPublic = leaf.data?.['isPublic'] === true;

    const origin = this.doc.location?.origin || 'https://app.mahjfit.com';
    const cleanPath = this.cleanPath(this.router.url);

    const finalSeo: OnPageSeoType = {
      robots: isPublic ? RI_PUBLIC_PAGE : RI_PRIVATE_PAGE,
      canonicalUrl: `${origin}${cleanPath}`,
      ...routeSeo,
    };

    this.seo.update(finalSeo);
  }

  /** Strips ?query and #hash and trailing slash so canonical URL is always clean */
  private cleanPath(url: string): string {
    const path = url.split('?')[0].split('#')[0];
    if (path.length > 1 && path.endsWith('/')) {
      return path.slice(0, -1);
    }
    return path || '/';
  }

  private getDeepestRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    let current = route;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return current;
  }
}
```

---

### 1.3 Wire `RouteSeoService` in `src/app/app.config.ts`

**Before (`src/app/app.config.ts`):**
```ts
import { provideWebPageTitleModule } from '@libs/web-page/title/provider';

export const appConfig: ApplicationConfig = {
  providers: [
    ...
    provideWebPageTitleModule(),
    ...
  ],
};
```

**After (`src/app/app.config.ts`):**
```ts
import { inject, provideAppInitializer } from '@angular/core';
import { provideWebPageTitleModule } from '@libs/web-page/title/provider';
/* NEWCODE */
import { RouteSeoService } from '@libs/web-page/on-page-seo/route-seo.service';
/* NEWCODE */

export const appConfig: ApplicationConfig = {
  providers: [
    ...
    provideWebPageTitleModule(),
    /* NEWCODE: Automatically update meta/OG/canonical/JSON-LD on every route change */
    provideAppInitializer(() => {
      inject(RouteSeoService).startListening();
    }),
    /* NEWCODE */
    ...
  ],
};
```

---

### 1.4 Add SEO & Rich JSON-LD to Public Routes

AI search engines (ChatGPT, Perplexity, Google AI Overviews) extract answers directly from **rich JSON-LD** (`FAQPage` with real Q&As, `SoftwareApplication`, `HowTo`).

**Before (`src/app/module/business/faq/route.ts`):**
```ts
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/faq/component').then((c) => c.BMFaqComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'faq',
            actions: this.actionPrivilege(),
        };
    }
```

**After (`src/app/module/business/faq/route.ts`):**
```ts
    public static override definition(): FoundationModuleRouteDefinitionType {
        return {
            registryKey: this.registryKey,
            component: () => import('@module/business/faq/component').then((c) => c.BMFaqComponent),
            canMatch: [],
            canActivate: [],
            canActivateChild: [],
            canDeactivate: [],
            resolve: this.resolve(),
            breadcrumbAlias: 'faq',
            actions: this.actionPrivilege(),
            /* NEWCODE: Public SEO + FAQPage JSON-LD for Google & AI */
            data: {
              isPublic: true,
              seo: {
                description: 'Frequently asked questions about playing American Mahjong online on Mahjfit.',
                keywords: 'american mahjong faq, nmjl rules, mahjfit help',
                openGraph: {
                  title: 'FAQ | Mahjfit',
                  description: 'Answers to common questions about Mahjfit and American Mahjong.',
                  type: 'website',
                  image: 'https://app.mahjfit.com/assets/seo/og-default.png',
                },
                jsonLd: {
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: [
                    {
                      '@type': 'Question',
                      name: 'Does Mahjfit follow official NMJL American Mahjong rules?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Yes, Mahjfit follows National Mah Jongg League (NMJL) rules including Charleston passing, calling, and Joker exchanges.',
                      },
                    },
                  ],
                },
              },
            },
            /* NEWCODE */
        };
    }
```
*(Apply `isPublic: true` + `seo` similarly on `BMHomeRoute` with `SoftwareApplication` JSON-LD, `BMHowToPlayRoute` with `HowTo` JSON-LD, `BMPremiumPlanRoute`, `BMContactUsRoute`, `BMPrivacyPolicyRoute`, `BMTermsOfServiceRoute`, and `BMCookiePolicyRoute`.)*

---

### 1.5 Structure Upcoming Dynamic Public Routes (`/blog/:slug`, `/tournament/:slug`, etc.)

When you add dynamic DB-driven public pages, use a simple **Route Resolver** so SSR waits for the BFW API response before sending HTML, and redirects to `/404` if the slug does not exist.

**Before:**
*(Does not exist yet)*

**After (`src/app/module/business/public-content/public-page.resolver.ts` — Template for upcoming dynamic routes):**
```ts
import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { WebPageTitleService } from '@libs/web-page/title/service';
import { WebPageOnPageSeoService } from '@libs/web-page/on-page-seo/service';

export interface PublicPageResponse {
  slug: string;
  title: string;
  contentHtml: string;
  seo: {
    title: string;
    description: string;
    keywords?: string;
    ogImage?: string;
    noIndex?: boolean;
    jsonLd?: Record<string, unknown>;
  };
}

export const publicPageResolver: ResolveFn<PublicPageResponse | null> = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const titleService = inject(WebPageTitleService);
  const seoService = inject(WebPageOnPageSeoService);

  const slug = route.paramMap.get('slug') ?? '';

  return http.get<PublicPageResponse>(`/api/public/pages/${slug}`).pipe(
    map((page) => {
      // Set <title> and <meta> immediately (works on both SSR and Browser)
      titleService.setTitleText(page.seo.title || page.title);
      seoService.update({
        description: page.seo.description,
        keywords: page.seo.keywords,
        robots: page.seo.noIndex ? 'noindex, nofollow' : 'index, follow',
        openGraph: {
          title: page.seo.title || page.title,
          description: page.seo.description,
          image: page.seo.ogImage,
          type: 'article',
        },
        jsonLd: page.seo.jsonLd,
      });
      return page;
    }),
    catchError(() => {
      router.navigate(['/404']);
      return of(null);
    }),
  );
};
```

---

### 1.6 Crawl & AI Files — `public/robots.txt` and `public/llms.txt` *(New Files)*

**Before:**
*(Files do not exist yet)*

**After (`public/robots.txt`):**
```txt
User-agent: *
Allow: /
Disallow: /auth/
Disallow: /private/
Disallow: /account/
Disallow: /game/

Sitemap: https://app.mahjfit.com/sitemap.xml
```

**After (`public/llms.txt`):**
```markdown
# Mahjfit

> Mahjfit is an online American Mahjong platform (NMJL rules) for playing with friends or AI bots, practicing Charleston, and tracking progress on Web, iOS, and Android.

## Key Public Pages
- [Home](https://app.mahjfit.com/): Overview of Mahjfit and American Mahjong gameplay.
- [How to Play](https://app.mahjfit.com/how-to-play): Rules, Charleston passing, and tile guide.
- [FAQ](https://app.mahjfit.com/faq): Frequently asked questions.
- [Premium Plans](https://app.mahjfit.com/premium-plan): Subscription features and pricing.
```

---

## Phase 2: Robust Angular SSR + Real Status Codes + Dynamic Sitemap

### 2.1 Keep Capacitor Mobile Builds Safe — `angular.json` & `package.json`

We add a dedicated `"ssr"` configuration (or separate build target) so **Capacitor iOS/Android builds (`npm run build.prod`) remain 100% browser-only and untouched**.

**Before (`angular.json`):**
```json
            "production": {
              ...
              "serviceWorker": false
            },
```

**After (`angular.json`):**
```json
            "production": {
              ...
              "serviceWorker": false
            },
            /* NEWCODE: Web SSR production configuration (Capacitor keeps using "production") */
            "ssr": {
              "server": "src/main.server.ts",
              "outputMode": "server",
              "ssr": {
                "entry": "src/server.ts"
              },
              "outputHashing": "all",
              "optimization": true,
              "sourceMap": false,
              "baseHref": "/",
              "fileReplacements": [
                {
                  "replace": "env/env.ts",
                  "with": "env/production.env.ts"
                }
              ],
              "serviceWorker": false
            },
            /* NEWCODE */
```

**Before (`package.json` scripts):**
```json
    "build.prod": "npm run sync.i18n &&  ng build --configuration production && node workbox.build.js",
```

**After (`package.json` scripts):**
```json
    "build.prod": "npm run sync.i18n &&  ng build --configuration production && node workbox.build.js",
    /* NEWCODE: Web SSR build and start commands for VPS-3 */
    "build.ssr": "npm run sync.i18n && ng build --configuration ssr",
    "serve.ssr": "node dist/bfw-angular-pwa/server/server.mjs",
    /* NEWCODE */
```

---

### 2.2 Server Routes (Real `404` + Skip SSR on `/game/**` & Private Areas) — `src/app/app.routes.server.ts` *(New File)*

This prevents **Soft 404s** on Google and prevents **Phaser/Canvas** from running on Node.js.

**Before:**
*(File does not exist yet)*

**After (`src/app/app.routes.server.ts`):**
```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Client-only routes (Phaser WebGL, login, admin, user dashboard)
  { path: 'game/**', renderMode: RenderMode.Client },
  { path: 'new-game', renderMode: RenderMode.Client },
  { path: 'auth/**', renderMode: RenderMode.Client },
  { path: 'private/**', renderMode: RenderMode.Client },
  { path: 'account/**', renderMode: RenderMode.Client },

  // Real HTTP 404 status for missing pages (prevents Google Soft 404 penalty)
  { path: '404', renderMode: RenderMode.Server, status: 404 },

  // All public SEO pages render full HTML on the server
  { path: '**', renderMode: RenderMode.Server },
];
```

---

### 2.3 Server Bootstrap Files — `src/app/app.config.server.ts` & `src/main.server.ts` *(New Files)*

**Before:**
*(Files do not exist yet)*

**After (`src/app/app.config.server.ts`):**
```ts
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
```

**After (`src/main.server.ts`):**
```ts
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { AppComponent } from '@app/app.component';
import { config } from '@app/app.config.server';

const bootstrap = (context: BootstrapContext) =>
  bootstrapApplication(AppComponent, config, context);

export default bootstrap;
```

---

### 2.4 Guard Browser-Only Code & Wait for English Translations During SSR

On the SSR server:
1. Skip `localStorage`, `SplashScreenService`, SQLite WASM, and `clientServerHandShake()`.
2. Wait for `transloco.load('en')` so Googlebot & AI crawlers see real English text (never raw `GL.*` keys).

**Before (`src/app/app.service.ts`):**
```ts
    private async initializeOnce(): Promise<boolean> {
        this.splash.stream = 10;

        try {
            await this.ps.init();
```

**After (`src/app/app.service.ts`):**
```ts
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { TranslocoService } from '@jsverse/transloco';
// ... inside AppService:
    private readonly platformId = inject(PLATFORM_ID);
    private readonly transloco = inject(TranslocoService);

    private async initializeOnce(): Promise<boolean> {
        /* NEWCODE: On SSR server, load 'en' translations and skip browser-only init */
        if (!isPlatformBrowser(this.platformId)) {
            await firstValueFrom(this.transloco.load('en'));
            this.state.setStartupSucceeded(true);
            return true;
        }
        /* NEWCODE */

        /* OLDCODE
        this.splash.stream = 10;
        OLDCODE */
        this.splash.stream = 10;
```

**Before (`libs/src/url/state.ts`):**
```ts
    () => UrlState.parseOrigin(window.location.href, this.tldLabelCount),
```

**After (`libs/src/url/state.ts`):**
```ts
    /* NEWCODE: Safe fallback on Node.js SSR where window is undefined */
    () => {
      const href = typeof window !== 'undefined' ? window.location.href : 'https://app.mahjfit.com/';
      return UrlState.parseOrigin(href, this.tldLabelCount);
    },
    /* NEWCODE */
```

---

### 2.5 SSR Express Server + Cached Dynamic `/sitemap.xml` — `src/server.ts` *(New File)*

Includes **in-memory caching (15 min)** and a **3-second API timeout** so `/sitemap.xml` never crashes even if BFW API is slow.

**Before:**
*(File does not exist yet)*

**After (`src/server.ts`):**
```ts
import { AngularNodeAppEngine, createNodeRequestHandler, writeResponseToNodeResponse } from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');
const app = express();
const angularApp = new AngularNodeAppEngine();

// Simple in-memory cache for sitemap.xml (15 minutes)
let cachedSitemapXml = '';
let sitemapCacheExpiresAt = 0;

app.get('/sitemap.xml', async (_req, res) => {
  const now = Date.now();
  if (cachedSitemapXml && now < sitemapCacheExpiresAt) {
    res.header('Content-Type', 'application/xml');
    res.send(cachedSitemapXml);
    return;
  }

  const baseUrl = 'https://app.mahjfit.com';
  const staticPaths = [
    '/',
    '/how-to-play',
    '/faq',
    '/premium-plan',
    '/contact-us',
    '/privacy-policy',
    '/terms-of-service',
    '/cookie-policy',
  ];

  let dynamicItems: Array<{ slug: string; updatedAt?: string }> = [];

  try {
    // 3-second timeout so sitemap never hangs
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    // Uncomment once BFW API endpoint is live:
    // const apiRes = await fetch('https://api-mahjfit-com.thatsend.dev/public/seo/sitemap', { signal: controller.signal });
    // if (apiRes.ok) dynamicItems = await apiRes.json();
    clearTimeout(timer);
  } catch {
    // Fallback to static paths if BFW API is temporarily unreachable
  }

  const staticXml = staticPaths
    .map((path) => `<url><loc>${baseUrl}${path}</loc></url>`)
    .join('');

  const dynamicXml = dynamicItems
    .map((item) => {
      const lastmod = item.updatedAt ? `<lastmod>${item.updatedAt}</lastmod>` : '';
      return `<url><loc>${baseUrl}${item.slug}</loc>${lastmod}</url>`;
    })
    .join('');

  cachedSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${staticXml}
  ${dynamicXml}
</urlset>`;
  sitemapCacheExpiresAt = now + 15 * 60 * 1000;

  res.header('Content-Type', 'application/xml');
  res.send(cachedSitemapXml);
});

app.use(express.static(browserDistFolder, { maxAge: '1y', index: false }));

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

const port = process.env['PORT'] || 4000;
app.listen(port, () => {
  console.log(`Mahjfit SSR server listening on http://localhost:${port}`);
});

export const reqHandler = createNodeRequestHandler(app);
```

---

## Phase 3: BFW API Backend Contract (NestJS)

When you add dynamic public pages in BFW API, add these **public (no-auth)** endpoints:

### 3.1 Get Public Page by Slug
* **Endpoint:** `GET /public/pages/:slug`
* **Auth:** None (Public)
* **404 Behavior:** Return HTTP `404` if slug does not exist.
* **Response JSON:**
```json
{
  "slug": "american-mahjong-guide",
  "title": "Complete American Mahjong Guide",
  "contentHtml": "<p>...</p>",
  "updatedAt": "2026-12-18T00:00:00Z",
  "seo": {
    "title": "Complete American Mahjong Guide | Mahjfit",
    "description": "Learn how to play American Mahjong step by step.",
    "keywords": "american mahjong, mahjong guide",
    "ogImage": "https://app.mahjfit.com/assets/seo/og-default.png",
    "noIndex": false,
    "jsonLd": {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": "Complete American Mahjong Guide"
    }
  }
}
```

### 3.2 Get Dynamic Sitemap URLs
* **Endpoint:** `GET /public/seo/sitemap`
* **Auth:** None (Public)
* **Response JSON:**
```json
[
  {
    "slug": "/blog/american-mahjong-guide",
    "updatedAt": "2026-12-18T00:00:00Z"
  }
]
```

---

## VPS-3 (Ubuntu 20.04) Deployment Checklist
1. Ensure **Node.js 20.19+ or 22.x** is installed.
2. Build Web SSR: `npm run build.ssr`
3. Start SSR with PM2: `pm2 start dist/bfw-angular-pwa/server/server.mjs --name mahjfit-ssr`
4. Configure **Nginx** to proxy `https://app.mahjfit.com` → `http://127.0.0.1:4000`.
