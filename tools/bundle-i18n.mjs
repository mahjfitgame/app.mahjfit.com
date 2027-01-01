// file: ./tools/bundle-i18n.mjs
// Optional standalone i18n bundler.
// Reads public/i18n-runtime/registry.json (created by npm run sync.i18n) and emits
// scope-based merged bundles under public/i18n-runtime/bundles/{scope}/{lang}.json
// plus public/i18n-runtime/bundles/manifest.json with content hashes and covered module keys.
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
    scopes: {
        public: ['@global'],
    },
};

function isPlainObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mergeInto(target, source) {
    if (!isPlainObject(source)) {
        return;
    }

    for (const key of Object.keys(source)) {
        const srcVal = source[key];
        const tgtVal = target[key];

        if (isPlainObject(srcVal)) {
            target[key] = isPlainObject(tgtVal) ? tgtVal : {};
            mergeInto(target[key], srcVal);
        } else {
            target[key] = srcVal;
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
    if (rules.includes('*')) {
        return items;
    }

    return items.filter((item) =>
        rules.some((rule) => (rule === '@global' ? item.global === true : item.key === rule)),
    );
}

async function main() {
    const registry = await readJson(REGISTRY_FILE);
    if (!registry?.items || !Array.isArray(registry.items)) {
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
            for (const lang of item.langs) {
                langSet.add(lang);
            }
        }

        const files = {};
        for (const lang of Array.from(langSet).sort()) {
            const merged = {};
            for (const item of items) {
                const modDir = path.join(PROJECT_ROOT, PUBLIC_DIR, item.path.replace(/^\/+/, ''));
                const fallbackJson = await readJson(path.join(modDir, `${defaultLang}.json`));
                if (fallbackJson) {
                    mergeInto(merged, fallbackJson);
                }

                if (lang !== defaultLang) {
                    const langJson = await readJson(path.join(modDir, `${lang}.json`));
                    if (langJson) {
                        mergeInto(merged, langJson);
                    }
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

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
