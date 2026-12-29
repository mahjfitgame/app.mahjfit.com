// file: tools/check-module-boundary.mjs
/**
 * Enforces the layering between src/app/{area,base,module} and libs/src.
 * See .agents/architecture.md → "Module placement".
 *
 *   shared ↛ business   framework modules never depend on project modules
 *   base   ↛ module/area area-agnostic building blocks stay area-agnostic
 *   libs   ↛ app         the internal library never reaches into the app
 *
 * `allow` lists KNOWN DEBT by file. It may only shrink: an allowlisted file
 * that no longer violates is reported (warning) so its entry gets removed.
 *
 * exit 0 = clean, exit 1 = at least one violation
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const PROJECT_ROOT = process.cwd();

const SCAN_ROOTS = [
    'src/app',
    'libs/src',
];

/** mirrors tsconfig.json "paths" */
const ALIASES = {
    '@app/': 'src/app/',
    '@area/': 'src/app/area/',
    '@base/': 'src/app/base/',
    '@module/': 'src/app/module/',
    '@lang/': 'src/lang/',
    '@theme/': 'src/theme/',
    '@libs/': 'libs/src/',
    'src/': 'src/',
};

const RULES = [
    {
        name: 'shared ↛ business',
        from: 'src/app/module/shared/',
        deny: ['src/app/module/business/'],
        allow: [],
    },
    {
        name: 'base ↛ module/area',
        from: 'src/app/base/',
        deny: ['src/app/module/', 'src/app/area/'],
        allow: [
            // KNOWN DEBT: crud is bound to the private area layout, decouple later
            'src/app/base/crud/component/component.ts',
            'src/app/base/crud/component/mutation/page/component.ts',
            'src/app/base/crud/component/mutation/end-side-bar/component.ts',
            'src/app/base/crud/component/listing-search/component.ts',
            'src/app/base/crud/component/view/page/component.ts',
            'src/app/base/crud/component/view/end-side-bar/component.ts',
            'src/app/base/crud/service/root.ts',
            'src/app/base/crud/child/type/service.ts',
        ],
    },
    {
        name: 'libs ↛ app',
        from: 'libs/src/',
        deny: ['src/app/'],
        allow: [
            // KNOWN DEBT: reads the auth/open area slugs
            'libs/src/context-profile/state.ts',
            // KNOWN DEBT: default definition() falls back to the not-found component
            'libs/src/foundation/module/route.ts',
            // KNOWN DEBT: drive the app's global progress bar
            'libs/src/foundation/module/type.ts',
            'libs/src/url/state.ts',
        ],
    },
];

/** static `from '…'` (incl. `import type`, `export … from`) and dynamic `import('…')` */
const SPECIFIER_REGEX = /\bfrom\s+(['"])([^'"]+)\1|\bimport\s*\(\s*(['"])([^'"]+)\3\s*\)/g;

const SKIP_DIRS = new Set(['node_modules', '.angular', 'dist', '.git']);

function toPosixPath(value) {
    return value.split(path.sep).join('/');
}

async function findTsFiles(dir, result = []) {
    let entries;
    try {
        entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
        return result;
    }

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) {
                await findTsFiles(fullPath, result);
            }
            continue;
        }

        if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
            result.push(fullPath);
        }
    }

    return result;
}

/** repo-relative posix path of an import target, or null for a package import */
function resolveSpecifier(specifier, fileRelPath) {
    if (specifier.startsWith('./') || specifier.startsWith('../')) {
        return toPosixPath(path.posix.normalize(path.posix.join(path.posix.dirname(fileRelPath), specifier)));
    }

    for (const [alias, target] of Object.entries(ALIASES)) {
        if (specifier.startsWith(alias)) {
            return target + specifier.slice(alias.length);
        }
    }

    return null;
}

function lineOf(source, index) {
    let line = 1;
    for (let i = 0; i < index; i++) {
        if (source.charCodeAt(i) === 10) {
            line++;
        }
    }
    return line;
}

async function main() {
    const files = [];
    for (const root of SCAN_ROOTS) {
        await findTsFiles(path.join(PROJECT_ROOT, root), files);
    }

    const violations = [];
    /** rule name → set of allowlisted files that did violate (still needed) */
    const allowUsed = new Map(RULES.map((rule) => [rule.name, new Set()]));

    for (const file of files) {
        const fileRelPath = toPosixPath(path.relative(PROJECT_ROOT, file));
        const rules = RULES.filter((rule) => fileRelPath.startsWith(rule.from));
        if (rules.length === 0) {
            continue;
        }

        const source = await fs.readFile(file, 'utf8');

        for (const match of source.matchAll(SPECIFIER_REGEX)) {
            const specifier = match[2] ?? match[4];
            const target = resolveSpecifier(specifier, fileRelPath);
            if (target === null) {
                continue;
            }

            for (const rule of rules) {
                if (!rule.deny.some((prefix) => target.startsWith(prefix))) {
                    continue;
                }

                if (rule.allow.includes(fileRelPath)) {
                    allowUsed.get(rule.name).add(fileRelPath);
                    continue;
                }

                violations.push({
                    at: `${fileRelPath}:${lineOf(source, match.index)}`,
                    rule: rule.name,
                    specifier,
                });
            }
        }
    }

    for (const rule of RULES) {
        for (const allowed of rule.allow) {
            if (!allowUsed.get(rule.name).has(allowed)) {
                console.warn(`⚠ stale allowlist entry, remove it: [${rule.name}] ${allowed}`);
            }
        }
    }

    if (violations.length > 0) {
        console.error(`✖ module boundary: ${violations.length} violation(s)`);
        for (const v of violations) {
            console.error(`  ${v.at}  ${v.rule}  →  ${v.specifier}`);
        }
        console.error('  see .agents/architecture.md → "Module placement"');
        process.exit(1);
    }

    console.log(`✔ module boundary: ${files.length} files checked`);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
