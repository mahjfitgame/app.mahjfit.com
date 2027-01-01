# Phase 33 — Architecture & Before / After Plan: Separate Optional `bundle.i18n` (Public Bundle + Private Route-Based Loading + Future API Overrides)

## Executive Verdict

**Yes — this is a stable, standard, and scalable multi-project framework design**, **provided you keep 4 guardrails:**

1. **Do NOT wrap public SSR/SEO text in `@defer (on idle)`.** Public pages already get the pre-merged `public` bundle + SSR `TransferState` on frame 1 — putting `@defer` on them would make SSR emit skeleton `<div>` placeholders instead of real `<h1>`/body text, hurting SEO and LCP. Keep `@defer` + `@placeholder` only for **heavy components** or **non-SEO private/auth sections** if desired.
2. **Never import `const.ts` inside eager `route.ts` files** (verified: `src/app/module/shared/preboarding/signin/const.ts` imports `@bfw/api-sdk/graphql/endpoints/shared` enums). Pass a pure string key (`i18nKey: 'app.module.shared.preboarding.signin'`) or isolate `I18N_KEY` in its own tiny file so `route.ts` stays lightweight.
3. **Track `loadedModuleKeys[]` (not just a boolean `'all'` flag)** in `bundles/manifest.json` and SSR `TransferState`. That lets the browser know *exactly* which modules are already inside the `public` bundle (0 extra HTTP calls) and which `private`/`auth`/`protected` modules still need lazy route loading.
4. **Build a layered merge contract now for future API/server translations** (`en.json` fallback → static `{lang}.json` bundle or module → SSR `TransferState` → optional remote API override with timeout + ETag/version cache + non-fatal fallback).

> **Working-tree note:** Currently, Phase 32's edits placed `BUNDLE_MODE = 'all'` directly inside `tools/sync-i18n.mjs`. This plan separates `sync.i18n` (copy-only, untouched) from a **new, optional `tools/bundle-i18n.mjs` (`bundle.i18n`)**. No source files were modified to create this plan.

---

## Measured Bundle Sizes (This Repository)

Measured across all **23 registered modules** in `public/i18n-runtime/registry.json` (`en.json`, `0` missing files):

| Scope | Modules Included | Raw Total | Merged (1 file) | **Gzipped** |
|---|---:|---:|---:|---:|
| **`public`** *(SEO / SSR)* | **8** (`global`, `area/open`, `base/cookie-consent`, `base/internationalization`, `home`, `how-to-play`, `faq`, `contact-us`) | 37.4 KB | 29.9 KB | **11.6 KB** |
| **`private`** *(auth / protected / app / crud / http-status)* | **15** (remaining modules) | 18.7 KB | 14.2 KB | **4.9 KB** |
| **`all`** *(optional combined)* | **23** | 56.0 KB | 44.1 KB | **15.6 KB** |

*(Note: `privacy-policy`, `terms-of-service`, `cookie-policy`, and `premium-plan` currently have no `i18n/` directory; `bundle-i18n.mjs` automatically picks them up as soon as one is added.)*

---

## Architecture Diagram

```mermaid
flowchart TD
    SRC["src/**/i18n/*.json (single authoring source)"] --> SYNC["tools/sync-i18n.mjs (npm run sync.i18n)<br/>Copy-only + registry.json (unchanged)"]
    SYNC --> OPT{"Optional: npm run bundle.i18n<br/>tools/bundle-i18n.mjs"}
    OPT -->|Enabled| MAN["public/i18n-runtime/bundles/<br/>manifest.json + public/{lang}.json (+ optional all/)"]
    OPT -->|Skipped / useBundle: false| PERMOD["Per-module JSON files<br/>(zero breakage)"]

    MAN --> SSR["ServerI18nLoader (SSR)<br/>Reads public/{lang}.json (+ optional API)<br/>Writes dict + coveredKeys to TransferState"]
    SSR --> BOOT["Browser I18nLoader<br/>1. Check TransferState (0 HTTP)<br/>2. Else if useBundle: fetch public/{lang}.json<br/>3. Else: fetch global items from registry.json"]

    BOOT --> API["Optional Layer 4: I18nRemoteSource<br/>(API / Server overrides, TTL + ETag, safe fallback)"]

    NAV["Navigate to Private / Auth Route"] --> RES["i18nResolve(i18nKey)<br/>(covered by bundle? -> instant of(true)<br/>not covered? -> fetch module JSON + optional API)"]
    RES --> API
```

### Layered Precedence (Future-Proof for Server / API)

| Priority | Layer | Source | Behavior on failure |
|---:|---|---|---|
| 1 (lowest) | Default fallback | Static `en.json` | Empty `{}` |
| 2 | Active language | Static `bundles/{scope}/{lang}.json` *(if bundled)* **or** per-module `{lang}.json` | Falls back to layer 1 (`en.json`) |
| 3 | SSR handoff | Angular `TransferState` (carries layers 1+2, and layer 4 if fetched on SSR) | Browser fetches layer 2 normally |
| 4 (highest) | Remote API / CMS *(future)* | Pluggable `I18nRemoteSource` token (`merge: true` override) | Timeout + logs warning + keeps layers 1–3 intact |

---

## Pros & Cons

### Pros
- **Clean separation of concerns:** `sync.i18n` stays a pure, zero-magic file copier; `bundle.i18n` is a separate opt-in optimization tool.
- **Scales across any project size:**
  - Small/medium public SEO sites → `useBundle: true, bundleScope: 'public'` (only **11.6 KB gzipped** on Mahjfit!).
  - Massive ERP/admin back-office with 200+ private modules → private modules stay unbundled and load strictly on route navigation via `i18nResolve()`.
  - Projects that don't want bundling at all → simply skip `bundle.i18n` and set `useBundle: false`.
- **Best SSR + SEO + LCP:** Public pages render real translated HTML on the server and hydrate with **0 client HTTP requests** via `TransferState`.
- **Minimal code difference across cloned projects:** Only `provideI18nModule({ useBundle, bundleScope })` and `i18n.bundle.config.json` change per project; `src/app/base/internationalization/` stays identical across every repo.
- **Future API/server ready:** Dynamic API overrides plug into one adapter token (`I18N_REMOTE_SOURCE`) and apply consistently on top of **both** bundled public pages and lazy private modules — without touching routes or templates.
- **Safe fallback everywhere:** `SilentMissingHandler` prevents raw key leaks in production, while dev mode still logs clear warnings.

### Cons (and Mitigations)
- **Two tools to maintain (`sync.i18n` + `bundle.i18n`):**
  - *Mitigation:* `bundle-i18n.mjs` reads `registry.json` produced by `sync-i18n.mjs` (never duplicates directory scanning or copy logic).
- **Private route navigation waits on module JSON before activating:**
  - *Mitigation:* Global progress bar covers first visit, `I18nService` caches + deduplicates in-flight requests, and `registry.json` is fetched once with error-resetting `shareReplay(1)`.
- **Public vs. private scope list can drift if a new public page is added:**
  - *Mitigation:* Auto-include `src/lang/i18n`, `area/open`, `base/cookie-consent`, `base/internationalization`, plus explicit module keys (and optionally verify against `isPublic: true` routes in a quick dev check).
- **Private routes must declare their `i18nKey` (or `resolve()`):**
  - *Mitigation:* Support optional `i18nKey?: string` in `FoundationModuleRouteDefinitionType` (or keep `i18nResolve()` one-liner in `route.ts`), **always using a plain string literal** (never importing `const.ts`).
- **Keeping `@defer (on idle)` on text introduces a 400 ms artificial skeleton and breaks SEO if used on public SSR pages:**
  - *Mitigation:* Reserve `@defer` + `@placeholder` for **heavy components** and (optionally) non-SEO private screens only. Never wrap public SSR headings/content in `@defer (on idle)`.
- **Future API translation latency can delay SSR TTFB or initial boot:**
  - *Mitigation:* Use a strict timeout (e.g. `1500 ms`), ETag / versioned caching (browser `localStorage`/CacheStorage + server in-memory TTL), and non-fatal fallback so a slow/down API **never** blocks rendering or triggers `/503`.
- **Two-copy rule on `bundles/`:**
  - *Mitigation:* `bundle-i18n.mjs` writes content-hashed filenames (or `?v=<hash>` in `bundles/manifest.json`) so CDN/service-worker caches automatically bust on deploy.

---

## Before / After Code Snippets

*(All "Before" snippets match the exact current working tree as of Dec 31, 2026.)*

---

### File 1: `tools/sync-i18n.mjs` (Restore to pure copy-only)

#### Before
```js
const PUBLIC_DIR = 'public';
const PUBLIC_URL_ROOT = 'i18n-runtime';
const PUBLIC_OUTPUT_ROOT = `${PUBLIC_DIR}/${PUBLIC_URL_ROOT}`;

/* NEWCODE: Single framework switch for bundle strategy.
 * - 'all'   : merge every module into one bundles/{lang}.json (best for small/medium apps: 1 request, zero route config).
 * - 'split' : merge only global:true modules into bundles/{lang}.json; page modules load lazily via i18nResolve().
 */
const BUNDLE_MODE = 'all';
const DEFAULT_LANG = 'en';
const BUNDLES_DIR_NAME = 'bundles';
const BUNDLES_OUTPUT_ROOT = `${PUBLIC_OUTPUT_ROOT}/${BUNDLES_DIR_NAME}`;
/* NEWCODE */
...
    /* NEWCODE: Emit merged per-language bundles alongside per-module files */
    const { langs, bundles } = await buildMergedBundles(registry);
    /* NEWCODE */

    await fs.writeFile(
        REGISTRY_FILE,
        JSON.stringify(
            {
                generated_at: new Date().toISOString(),
                /* NEWCODE */
                bundle_mode: BUNDLE_MODE,
                bundles,
                /* NEWCODE */
                items: registry
            },
            null,
            2
        ),
        'utf8'
    );
```

#### After
```js
// Restored to its original pure copy-only responsibility:
// scans SOURCE_ROOTS, copies per-module JSON files into public/i18n-runtime/,
// and writes public/i18n-runtime/registry.json ({ generated_at, items }).
// Bundling is handled separately by tools/bundle-i18n.mjs (npm run bundle.i18n).
const PUBLIC_DIR = 'public';
const PUBLIC_URL_ROOT = 'i18n-runtime';
const PUBLIC_OUTPUT_ROOT = `${PUBLIC_DIR}/${PUBLIC_URL_ROOT}`;
...
    await fs.writeFile(
        REGISTRY_FILE,
        JSON.stringify(
            {
                generated_at: new Date().toISOString(),
                items: registry
            },
            null,
            2
        ),
        'utf8'
    );

    console.log(`i18n synced: ${registry.length} module(s)`);
    console.log(`registry: ${toPosixPath(path.relative(PROJECT_ROOT, REGISTRY_FILE))}`);
```

---

### File 2 (NEW): `tools/bundle-i18n.mjs` (Separate optional bundler)

#### Before
*(Does not exist — bundling was previously coupled inside `tools/sync-i18n.mjs`.)*

#### After
```js
// file: ./tools/bundle-i18n.mjs
// Optional standalone bundler. Reads public/i18n-runtime/registry.json generated by sync-i18n.mjs
// and emits scope-based merged bundles + bundles/manifest.json.
// Never modifies registry.json or per-module files.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const PROJECT_ROOT = process.cwd();
const PUBLIC_DIR = 'public';
const PUBLIC_URL_ROOT = 'i18n-runtime';
const RUNTIME_DIR = path.join(PROJECT_ROOT, PUBLIC_DIR, PUBLIC_URL_ROOT);
const REGISTRY_FILE = path.join(RUNTIME_DIR, 'registry.json');
const BUNDLES_DIR = path.join(RUNTIME_DIR, 'bundles');
const MANIFEST_FILE = path.join(BUNDLES_DIR, 'manifest.json');
const CONFIG_FILE = path.join(PROJECT_ROOT, 'tools/i18n.bundle.config.json');

const DEFAULT_CONFIG = {
    defaultLang: 'en',
    // Projects can define any scopes (e.g. 'public', 'all', 'private').
    // 'match' entries match registry item.key OR item.global === true via '@global'.
    scopes: {
        public: ['@global'],
        all: ['*'],
    },
};

function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
}

function mergeInto(target, source) {
    if (!isPlainObject(source)) return;
    for (const key of Object.keys(source)) {
        const src = source[key];
        const tgt = target[key];
        if (isPlainObject(src)) {
            target[key] = isPlainObject(tgt) ? tgt : {};
            mergeInto(target[key], src);
        } else {
            target[key] = src;
        }
    }
}

async function readJson(filePath, fallback = null) {
    try {
        return JSON.parse(await fs.readFile(filePath, 'utf8'));
    } catch {
        return fallback;
    }
}

function selectItems(items, rules) {
    if (rules.includes('*')) return items;
    return items.filter((item) =>
        rules.some((rule) => (rule === '@global' ? item.global === true : item.key === rule)),
    );
}

async function main() {
    const registry = await readJson(REGISTRY_FILE);
    if (!registry?.items) {
        throw new Error('registry.json not found. Run "npm run sync.i18n" first.');
    }

    const userConfig = (await readJson(CONFIG_FILE)) ?? {};
    const defaultLang = userConfig.defaultLang ?? DEFAULT_CONFIG.defaultLang;
    const scopeMap = userConfig.scopes ?? DEFAULT_CONFIG.scopes;

    await fs.rm(BUNDLES_DIR, { recursive: true, force: true });
    await fs.mkdir(BUNDLES_DIR, { recursive: true });

    const manifest = {
        generated_at: new Date().toISOString(),
        default_lang: defaultLang,
        scopes: {},
    };

    for (const [scopeName, rules] of Object.entries(scopeMap)) {
        const items = selectItems(registry.items, rules);
        const scopeDir = path.join(BUNDLES_DIR, scopeName);
        await fs.mkdir(scopeDir, { recursive: true });

        const langSet = new Set([defaultLang]);
        for (const item of items) {
            for (const l of item.langs) langSet.add(l);
        }

        const files = {};
        for (const lang of Array.from(langSet).sort()) {
            const merged = {};
            for (const item of items) {
                const modDir = path.join(PROJECT_ROOT, PUBLIC_DIR, item.path.replace(/^\/+/, ''));
                const fb = await readJson(path.join(modDir, `${defaultLang}.json`));
                if (fb) mergeInto(merged, fb);
                if (lang !== defaultLang) {
                    const cur = await readJson(path.join(modDir, `${lang}.json`));
                    if (cur) mergeInto(merged, cur);
                }
            }

            const payload = JSON.stringify(merged);
            const hash = crypto.createHash('sha256').update(payload).digest('hex').slice(0, 8);
            const outFile = path.join(scopeDir, `${lang}.json`);
            await fs.writeFile(outFile, payload, 'utf8');
            files[lang] = {
                url: `/${PUBLIC_URL_ROOT}/bundles/${scopeName}/${lang}.json?v=${hash}`,
                hash,
            };
        }

        manifest.scopes[scopeName] = {
            keys: items.map((item) => item.key),
            files,
        };
    }

    await fs.writeFile(MANIFEST_FILE, JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`i18n bundled: scopes=[${Object.keys(manifest.scopes).join(', ')}]`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
```

---

### File 3 (NEW): `tools/i18n.bundle.config.json` (Per-project configuration)

#### Before
*(Does not exist — each cloned project can customize this file without touching framework code.)*

#### After
```json
{
  "defaultLang": "en",
  "scopes": {
    "public": [
      "@global",
      "app.area.open",
      "app.base.cookie-consent",
      "app.base.internationalization",
      "app.module.business.home",
      "app.module.business.how-to-play",
      "app.module.business.faq",
      "app.module.business.contact-us"
    ]
  }
}
```

*(Note: A future project that wants zero private bundling keeps only `"public"`. A small project that wants everything bundled adds `"all": ["*"]` and sets `bundleScope: 'all'` in `app.config.ts`.)*

---

### File 4: `package.json`

#### Before
```json
    "sync.i18n": "node tools/sync-i18n.mjs",
    "watch.i18n": "chokidar \"src/app/**/i18n/*.json\" \"libs/src/**/i18n/*.json\" -c \"npm run sync.i18n\"",
    "build": "npm run sync.i18n && ng build && node workbox.build.js",
    ...
    "build.prod": "npm run sync.i18n &&  ng build --configuration production && node workbox.build.js",
    "build.ssr": "npm run sync.i18n && ng build --configuration ssr && node workbox.build.js",
```

#### After
```json
    "sync.i18n": "node tools/sync-i18n.mjs",
    "bundle.i18n": "node tools/bundle-i18n.mjs",
    "watch.i18n": "chokidar \"src/app/**/i18n/*.json\" \"libs/src/**/i18n/*.json\" -c \"npm run sync.i18n\"",
    "build": "npm run sync.i18n && ng build && node workbox.build.js",
    ...
    "build.prod": "npm run sync.i18n && npm run bundle.i18n && ng build --configuration production && node workbox.build.js",
    "build.ssr": "npm run sync.i18n && npm run bundle.i18n && ng build --configuration ssr && node workbox.build.js",
```

*(Wait: if a project doesn't want bundling at all, simply remove `npm run bundle.i18n &&` from its build scripts and set `useBundle: false` in `provideI18nModule()`.)*

---

### File 5: `src/app/base/internationalization/const.ts`

#### Before
```ts
export const I18N_RUNTIME_DIR = 'i18n-runtime' as const;

/* NEWCODE: Merged per-language bundle path & SSR TransferState keys */
export const I18N_BUNDLES_DIR = 'bundles' as const;
export const I18N_STATE_KEY_PREFIX = 'bfw-i18n-' as const;
export const I18N_STATE_MODE_KEY = 'bfw-i18n-mode' as const;
/* NEWCODE */
```

#### After
```ts
export const I18N_RUNTIME_DIR = 'i18n-runtime' as const;

/* NEWCODE: Separate optional bundle manifest & SSR TransferState keys */
export const I18N_BUNDLES_DIR = 'bundles' as const;
export const I18N_BUNDLES_MANIFEST_URL = `/${I18N_RUNTIME_DIR}/${I18N_BUNDLES_DIR}/manifest.json` as const;
export const I18N_STATE_KEY_PREFIX = 'bfw-i18n-' as const;
export const I18N_STATE_KEYS_PREFIX = 'bfw-i18n-keys-' as const;
export const I18N_REMOTE_TIMEOUT_MS = 1500 as const;
/* NEWCODE */
```

---

### File 6: `src/app/base/internationalization/type.ts`

#### Before
```ts
/* NEWCODE */
export type I18nBundleMode = 'all' | 'split';
/* NEWCODE */

export interface I18nRegistry {
    generated_at: string;
    /* NEWCODE */
    bundle_mode?: I18nBundleMode;
    bundles?: Record<string, string>;
    /* NEWCODE */
    items: I18nRegistryItem[];
}
```

#### After
```ts
/* NEWCODE: Separate bundle manifest, module options, and pluggable future API source */
export interface I18nBundleFileEntry {
    url: string;
    hash: string;
}

export interface I18nBundleScopeManifest {
    keys: string[];
    files: Record<string, I18nBundleFileEntry>;
}

export interface I18nBundleManifest {
    generated_at: string;
    default_lang: string;
    scopes: Record<string, I18nBundleScopeManifest>;
}

export interface I18nModuleOptions {
    /** Opt in to loading a pre-merged bundle generated by tools/bundle-i18n.mjs. Default: false. */
    useBundle?: boolean;
    /** Scope key defined in tools/i18n.bundle.config.json (e.g. 'public' or 'all'). Default: 'public'. */
    bundleScope?: string;
    /** Enable runtime API/server translation overrides (merged on top of static translations). */
    useRemoteApi?: boolean;
    /** Echo nothing ('') instead of raw keys in production via SilentMissingHandler. Default: true. */
    silentMissing?: boolean;
}

/** Contract for future backend/CMS dynamic translation overrides (global or per-module). */
export interface I18nRemoteSource {
    fetchGlobal?(lang: string): Promise<I18nTranslationObject> | import('rxjs').Observable<I18nTranslationObject>;
    fetchModule?(lang: string, moduleKey: string): Promise<I18nTranslationObject> | import('rxjs').Observable<I18nTranslationObject>;
}
/* NEWCODE */

export interface I18nRegistry {
    generated_at: string;
    items: I18nRegistryItem[];
}
```

---

### File 7 (NEW): `src/app/base/internationalization/tokens.ts`

#### Before
*(Does not exist — options and remote API overrides weren't injectable.)*

#### After
```ts
// file: src/app/base/internationalization/tokens.ts
import { InjectionToken } from '@angular/core';
import { I18nModuleOptions, I18nRemoteSource } from '@base/internationalization/type';

export const I18N_MODULE_OPTIONS = new InjectionToken<Required<I18nModuleOptions>>(
    'I18N_MODULE_OPTIONS',
    {
        providedIn: 'root',
        factory: () => ({
            useBundle: false,
            bundleScope: 'public',
            useRemoteApi: false,
            silentMissing: true,
        }),
    },
);

/** Optional adapter for future API/server dynamic translations. Swap in any project without editing loaders. */
export const I18N_REMOTE_SOURCE = new InjectionToken<I18nRemoteSource | null>(
    'I18N_REMOTE_SOURCE',
    {
        providedIn: 'root',
        factory: () => null,
    },
);
```

---

### File 8: `src/app/base/internationalization/runtime-cache.ts`

#### Before
```ts
export class I18nRuntimeCache {
    /** Languages whose full merged bundle (all registered modules) is already loaded in Transloco. */
    private readonly fullBundleLangs = new Set<string>();

    /** Detected bundle mode ('all' or 'split'). Defaults to 'split' until a full bundle confirms 'all'. */
    private bundleMode: I18nBundleMode = 'split';
...
```

#### After
```ts
// file: src/app/base/internationalization/runtime-cache.ts
import { Injectable } from '@angular/core';

/**
 * Root-scoped registry of which module keys are already loaded per language
 * (via public bundle, SSR TransferState, or prior route loads).
 * Avoids circular DI (I18nService -> TranslocoService -> I18nLoader).
 */
@Injectable({ providedIn: 'root' })
export class I18nRuntimeCache {
    private readonly loadedKeysByLang = new Map<string, Set<string>>();

    public markModulesLoaded(lang: string, moduleKeys: Iterable<string>): void {
        let set = this.loadedKeysByLang.get(lang);
        if (!set) {
            set = new Set<string>();
            this.loadedKeysByLang.set(lang, set);
        }
        for (const key of moduleKeys) {
            set.add(key);
        }
    }

    public hasModule(lang: string, moduleKey: string): boolean {
        return this.loadedKeysByLang.get(lang)?.has(moduleKey) ?? false;
    }

    public clear(): void {
        this.loadedKeysByLang.clear();
    }
}
```

---

### File 9: `src/app/base/internationalization/provider.ts`

#### Before
```ts
export function provideI18nModule() {
    return [
        provideTransloco({ ... }),
        { provide: TRANSLOCO_MISSING_HANDLER, useClass: SilentMissingHandler },
        provideAppInitializer(() => {
            const i18n = inject(I18nService);
            return i18n.init();
        })
    ];
}
```

#### After
```ts
export function provideI18nModule(options: I18nModuleOptions = {}) {
    const resolved: Required<I18nModuleOptions> = {
        useBundle: options.useBundle ?? false,
        bundleScope: options.bundleScope ?? 'public',
        useRemoteApi: options.useRemoteApi ?? I18N_USE_API,
        silentMissing: options.silentMissing ?? true,
    };

    return [
        { provide: I18N_MODULE_OPTIONS, useValue: resolved },
        provideTransloco({
            config: {
                availableLangs: I18N_ALLOWED_LANG,
                defaultLang: I18N_DEFAULT_LANG,
                fallbackLang: I18N_DEFAULT_LANG,
                reRenderOnLangChange: true,
                prodMode: !isDevMode(),
                missingHandler: {
                    logMissingKey: isDevMode(),
                },
            },
            loader: I18nLoader,
        }),
        ...(resolved.silentMissing
            ? [{ provide: TRANSLOCO_MISSING_HANDLER, useClass: SilentMissingHandler }]
            : []),
        provideAppInitializer(() => {
            const i18n = inject(I18nService);
            return i18n.init();
        }),
    ];
}
```

---

### File 10: `src/app/base/internationalization/server-loader.ts`

#### Before
```ts
      const registryPath = join(baseDir, I18N_RUNTIME_DIR, 'registry.json');
      const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as I18nRegistry;
      const bundleMode: I18nBundleMode = registry.bundle_mode === 'split' ? 'split' : 'all';
      const preMergedPath = join(baseDir, I18N_RUNTIME_DIR, I18N_BUNDLES_DIR, `${safeLang}.json`);
      ...
      this.transferState.set(makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`), merged);
      this.transferState.set(makeStateKey<I18nBundleMode>(I18N_STATE_MODE_KEY), bundleMode);
```

#### After
```ts
      const options = this.options; // inject(I18N_MODULE_OPTIONS)
      const manifestPath = join(baseDir, I18N_RUNTIME_DIR, I18N_BUNDLES_DIR, 'manifest.json');
      let merged: I18nTranslationObject = {};
      let coveredKeys: string[] = [];

      // Fast path: if bundling is opted in and manifest exists, read the single scope bundle
      if (options.useBundle && existsSync(manifestPath)) {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as I18nBundleManifest;
        const scope = manifest.scopes[options.bundleScope];
        const fileRel = `${I18N_RUNTIME_DIR}/${I18N_BUNDLES_DIR}/${options.bundleScope}/${safeLang}.json`;
        const bundleFile = join(baseDir, fileRel);

        if (scope && existsSync(bundleFile)) {
          merged = JSON.parse(readFileSync(bundleFile, 'utf-8')) as I18nTranslationObject;
          coveredKeys = scope.keys;
        }
      }

      // Fallback (or when useBundle === false): read from registry.json
      if (coveredKeys.length === 0) {
        const registryPath = join(baseDir, I18N_RUNTIME_DIR, 'registry.json');
        const registry = JSON.parse(readFileSync(registryPath, 'utf-8')) as I18nRegistry;
        // On SSR, include all modules so any server-rendered route prints real text
        for (const item of registry.items) {
          const relPath = item.path.replace(/^\/+/, '');
          const fb = join(baseDir, relPath, `${I18N_DEFAULT_LANG}.json`);
          if (existsSync(fb)) this.mergeInto(merged, JSON.parse(readFileSync(fb, 'utf-8')));
          if (safeLang !== I18N_DEFAULT_LANG) {
            const cur = join(baseDir, relPath, `${safeLang}.json`);
            if (existsSync(cur)) this.mergeInto(merged, JSON.parse(readFileSync(cur, 'utf-8')));
          }
          coveredKeys.push(item.key);
        }
      }

      this.transferState.set(makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`), merged);
      this.transferState.set(makeStateKey<string[]>(`${I18N_STATE_KEYS_PREFIX}${safeLang}`), coveredKeys);
```

*(Note: `coveredKeys` is the key! If SSR loaded only the `public` bundle — 8 modules, `11.6 KB` gz — the browser marks **only those 8 keys** as loaded; private modules stay unbundled and load via `i18nResolve()` on navigation!)*

---

### File 11: `src/app/base/internationalization/loader.ts`

#### Before
```ts
        const stateKey = makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`);
        if (this.transferState.hasKey(stateKey)) {
            const transferred = this.transferState.get(stateKey, {});
            const modeKey = makeStateKey<I18nBundleMode>(I18N_STATE_MODE_KEY);
            ...
```

#### After (Core `getTranslation` flow)
```ts
    private readonly options = inject(I18N_MODULE_OPTIONS);
    private readonly remoteSource = inject(I18N_REMOTE_SOURCE);
    private manifest$: Observable<I18nBundleManifest | null> | null = null;

    public getTranslation(lang: string): Observable<Translation> {
        const safeLang = this.safeLang(lang);

        // Layer 3: SSR TransferState (0 HTTP requests on hydrated public pages)
        const stateKey = makeStateKey<Translation>(`${I18N_STATE_KEY_PREFIX}${safeLang}`);
        if (this.transferState.hasKey(stateKey)) {
            const transferred = this.transferState.get(stateKey, {});
            const keysKey = makeStateKey<string[]>(`${I18N_STATE_KEYS_PREFIX}${safeLang}`);
            const coveredKeys = this.transferState.get(keysKey, []);
            this.transferState.remove(stateKey);
            this.transferState.remove(keysKey);

            this.runtimeCache.markModulesLoaded(safeLang, coveredKeys);
            return this.mergeRemoteGlobal$(safeLang, transferred);
        }

        // Layer 2a: Optional pre-merged scope bundle (when useBundle: true and bundle.i18n was run)
        if (this.options.useBundle) {
            return this.loadBundleManifest().pipe(
                switchMap((manifest) => {
                    const scope = manifest?.scopes?.[this.options.bundleScope];
                    const entry = scope?.files?.[safeLang];
                    if (!scope || !entry) {
                        return this.loadGlobalFromRegistry$(safeLang);
                    }
                    return this.http.get<I18nTranslationObject>(entry.url).pipe(
                        map((bundle) => {
                            this.runtimeCache.markModulesLoaded(safeLang, scope.keys);
                            return bundle;
                        }),
                        catchError(() => this.loadGlobalFromRegistry$(safeLang)),
                    );
                }),
                switchMap((base) => this.mergeRemoteGlobal$(safeLang, base)),
            );
        }

        // Layer 2b: useBundle: false — standard global-only fetch via sync.i18n registry.json
        return this.loadGlobalFromRegistry$(safeLang).pipe(
            switchMap((base) => this.mergeRemoteGlobal$(safeLang, base)),
        );
    }

    // Layer 4: Optional future API/server override (timeout + non-fatal fallback)
    private mergeRemoteGlobal$(lang: string, base: I18nTranslationObject): Observable<I18nTranslationObject> {
        if (!this.options.useRemoteApi || !this.remoteSource?.fetchGlobal) {
            return of(base);
        }
        return from(this.remoteSource.fetchGlobal(lang)).pipe(
            timeout(I18N_REMOTE_TIMEOUT_MS),
            map((remote) => this.deepMerge(base, remote)),
            catchError((err) => {
                this.log.warn?.(`[i18n] Remote global override failed for "${lang}", using static`, err);
                return of(base);
            }),
        );
    }
```

---

### File 12: `src/app/base/internationalization/service.ts`

#### Key Delta (Before → After)

##### Before
```ts
        if (this.runtimeCache.hasFullBundle(lang)) {
            return of(true);
        }
```

##### After
```ts
        if (this.runtimeCache.hasModule(lang, moduleKey)) {
            return of(true);
        }
```
*(And in `loadModuleByItem$`, merge `this.remoteSource?.fetchModule?.(lang, item.key)` with `timeout(I18N_REMOTE_TIMEOUT_MS)` + non-fatal fallback when `this.options.useRemoteApi` is enabled — so **future API overrides work per-module on private routes too**!)*

---

### File 13: `src/app/app.config.ts`

#### Before
```ts
    provideI18nModule(),
```

#### After
```ts
    /* NEWCODE: Public SEO/SSR area uses optional 'public' bundle; private/auth routes stay lazy via i18nResolve() */
    provideI18nModule({
      useBundle: true,
      bundleScope: 'public',
      useRemoteApi: false, // Flip true + provide I18N_REMOTE_SOURCE when backend i18n API launches
      silentMissing: true,
    }),
    /* NEWCODE */
```

---

### File 14: Private / Auth Route Reference (`src/app/module/shared/preboarding/signin/route.ts`)

#### Before
```ts
            resolve: this.resolve(),
```

#### After
```ts
    // RESOLVE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /* NEWCODE: Pure string key (never import const.ts — avoids pulling SDK enums into eager route chunks) */
    public static override resolve(): FoundationModuleRouteResolveType {
        return i18nResolve('app.module.shared.preboarding.signin');
    }
    /* NEWCODE */
```

*(Note: If a private module already resolves data, combine with `{ ...this.required(load), ...i18nResolve('app.module.business.profile') }`.)*

*(Optional future enhancement in `libs/src/foundation/area/builder.ts`: add `i18nKey?: string` to `FoundationModuleRouteDefinitionType` so routes only declare one line without overriding `resolve()` — just pass the resolver function via an `InjectionToken` so `libs/` stays decoupled from `src/app/`.)*

---

## Rollout Checklist (When Approved)
1. Restore `tools/sync-i18n.mjs` to copy-only.
2. Create `tools/bundle-i18n.mjs` + `tools/i18n.bundle.config.json`, add `"bundle.i18n"` in `package.json`.
3. Add `tokens.ts` and update `const.ts`, `type.ts`, `runtime-cache.ts`, `provider.ts`, `server-loader.ts`, `loader.ts`, `service.ts`.
4. Update `app.config.ts` (`useBundle: true, bundleScope: 'public'`).
5. Add `i18nResolve('<key>')` to private / auth / non-public routes (using pure string keys, never importing `const.ts`).
6. Test all 4 modes:
   - **Bundled SSR public page** (`/`, `/faq`) → `TransferState` has only `public` 8 modules (~11.6 KB gz), 0 client HTTP calls, 0 raw keys, real SSR HTML.
   - **Unbundled private/auth route** (`/auth/signin`, `/account`, `/new-game`) → `i18nResolve` loads module JSON once before component renders, cached on revisit.
   - **`useBundle: false` (without running `bundle.i18n`)** → falls back seamlessly to `sync.i18n` per-module loading (zero crash).
   - **Simulated `I18N_REMOTE_SOURCE` override + timeout failure** → API keys override static keys when reachable, and gracefully fall back when down.
