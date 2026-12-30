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

/**
 * Returns true when the given pathname matches an active public OpenAreaRegistry route
 * (e.g. '/', '/how-to-play', '/faq', '/contact-us', '/privacy-policy', '/terms-of-service', '/cookie-policy').
 */
export function isPublicSsrPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return getPublicStaticPaths().some((publicPath) => normalizePathname(publicPath) === normalized);
}
