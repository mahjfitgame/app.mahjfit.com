// file: src/app/area/open/public-paths.ts
/* OLDCODE
import { OpenAreaRegistry } from '@area/open/registry';
OLDCODE */
/* NEWCODE */
import { FoundationAreaEnum } from '@libs/foundation/enum';
import { AuthAreaRegistry } from '@area/auth/registry';
import { OpenAreaRegistry } from '@area/open/registry';

interface PublicRouteEntry {
  path: string;
  noindex: boolean;
}

function getPublicRouteEntries(): PublicRouteEntry[] {
  const entries: PublicRouteEntry[] = [];
  const seen = new Set<string>();
  const registries = [
    { area: FoundationAreaEnum.OPEN, registry: OpenAreaRegistry },
    { area: FoundationAreaEnum.AUTH, registry: AuthAreaRegistry },
  ];

  for (const { area, registry } of registries) {
    const built = registry.build();

    for (const [key, mod] of Object.entries(registry.modules)) {
      if (mod.area !== area) {
        continue;
      }

      const def = mod.definition();
      const path = built.paths.get(key);
      if (def.isPublic === true && path && !seen.has(path)) {
        seen.add(path);
        entries.push({
          path,
          noindex: def.seo?.robots?.includes('noindex') === true,
        });
      }
    }
  }

  return entries;
}
/* NEWCODE */

/**
 * Collects all active public static indexable routes from OpenAreaRegistry and AuthAreaRegistry
 * (single source of truth). Reused by SSR sitemap.xml generation.
 */
export function getPublicStaticPaths(): string[] {
  /* OLDCODE
  const built = OpenAreaRegistry.build();
  const paths: string[] = [];

  for (const [key, mod] of Object.entries(OpenAreaRegistry.modules)) {
    const path = built.paths.get(key);
    if (mod.definition().isPublic === true && path) {
      paths.push(path);
    }
  }

  return paths;
  OLDCODE */
  /* NEWCODE: Exclude parameterized routes (e.g. :publicid) and noindex pages from sitemap.xml */
  return getPublicRouteEntries()
    .filter((entry) => !entry.path.includes(':') && !entry.noindex)
    .map((entry) => entry.path);
  /* NEWCODE */
}

function normalizePathname(pathname: string): string {
  const trimmed = pathname.split(/[?#]/, 1)[0]?.replace(/\/+$/, '') ?? '';
  return trimmed === '' ? '/' : trimmed;
}

/* NEWCODE: Match both exact public paths and parameterized SSR routes (e.g. /auth/recover-password/:publicid) */
function matchesRoutePattern(pattern: string, pathname: string): boolean {
  const normalizedPattern = normalizePathname(pattern);
  if (!normalizedPattern.includes(':')) {
    return normalizedPattern === pathname;
  }

  const patternParts = normalizedPattern.split('/');
  const pathParts = pathname.split('/');
  if (patternParts.length !== pathParts.length) {
    return false;
  }

  return patternParts.every((part, index) => (part.startsWith(':') ? pathParts[index].length > 0 : part === pathParts[index]));
}
/* NEWCODE */

/**
 * Returns true when the given pathname matches an active public SSR route
 * in OpenAreaRegistry or AuthAreaRegistry (e.g. '/', '/faq', '/auth/signin', '/auth/recover-password/<id>').
 */
export function isPublicSsrPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  /* OLDCODE
  return getPublicStaticPaths().some((publicPath) => normalizePathname(publicPath) === normalized);
  OLDCODE */
  /* NEWCODE */
  return getPublicRouteEntries().some((entry) => matchesRoutePattern(entry.path, normalized));
  /* NEWCODE */
}
