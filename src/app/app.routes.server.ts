// file: src/app/app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Client-only routes (Phaser WebGL, login, admin, user dashboard)
  { path: 'game/**', renderMode: RenderMode.Client },
  { path: 'new-game', renderMode: RenderMode.Client },
  /* OLDCODE
  { path: 'auth/**', renderMode: RenderMode.Client },
  OLDCODE */
  /* NEWCODE: Preboarding auth pages render full HTML on the server for SSR/SEO; signout and other auth routes stay client-only */
  { path: 'auth/signin', renderMode: RenderMode.Server },
  { path: 'auth/signup', renderMode: RenderMode.Server },
  { path: 'auth/forgot-password', renderMode: RenderMode.Server },
  { path: 'auth/recover-password/:publicid', renderMode: RenderMode.Server },
  { path: 'auth/**', renderMode: RenderMode.Client },
  /* NEWCODE */
  { path: 'private/**', renderMode: RenderMode.Client },
  { path: 'account/**', renderMode: RenderMode.Client },

  // Real HTTP 404 status for missing pages (prevents Google Soft 404 penalty)
  { path: '404', renderMode: RenderMode.Server, status: 404 },

  // All public SEO pages render full HTML on the server
  { path: '**', renderMode: RenderMode.Server },
];
