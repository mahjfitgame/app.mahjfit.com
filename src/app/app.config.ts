// file: src/app/app.config.ts
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
/* NEWCODE: Hydrate SSR HTML in place and replay clicks/taps captured before hydration finishes */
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
import { provideLogModule } from '@libs/log/provider';
import { routes } from '@app/app.routes';
import { provideNotifyModule } from '@base/notify/provider';
import { provideI18nModule } from '@base/internationalization/provider';
import { i18nInterceptor } from '@base/internationalization/interceptor';
import { provideSqliteModule } from '@libs/sqlite/provider';
import { provideSplashScreenModule } from '@base/splash-screen/provider';
/* NEWCODE */
import { isPublicSsrPath } from '@area/open/public-paths';
/* NEWCODE */
import { provideThemeModule } from '@base/theme/provider';
import { provideAppModule } from '@app/app.provider';
import { provideNavigationProgressModule } from '@base/global-progress-bar/provider';
import { provideUrlModule } from '@libs/url/provider';
import { provideWebPageTitleModule } from '@libs/web-page/title/provider';
/* NEWCODE */
import { RouteSeoService } from '@libs/web-page/on-page-seo/route-seo.service';
/* NEWCODE */

export const appConfig: ApplicationConfig = {
  providers: [
    // this waits for the persisted theme and applies the selected mode on <body>
    // it holds bootstrap so the splash screen and layout render in the correct theme
    provideThemeModule(),

    // this perform splash.show(); at app start
    // must be at the start so all process go after it and user experience stay consistent
    /* OLDCODE
    provideSplashScreenModule(),
    OLDCODE */
    /* NEWCODE: Skip splash screen on public SSR routes (when SSR DOM is already rendered on web) for best SEO/LCP */
    provideSplashScreenModule({
      skipForPath: isPublicSsrPath,
      onlySkipWhenSsrRendered: true,
    }),
    /* NEWCODE */

    provideHttpClient(withXhr(), withInterceptors([i18nInterceptor])),
    provideBrowserGlobalErrorListeners(),
    { provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: false } },
    provideRouter(
        routes,
        withComponentInputBinding(),

        /**
         * ⚠ VERIFY BEFORE TRUSTING (§H1). scrollPositionRestoration restores
         * through ViewportScroller, which scrolls the DOCUMENT. the private
         * area renders inside <mat-sidenav-container>, so if the drawer is the
         * scroll container this is a silent no-op. check in the console:
         *   [document.scrollingElement.scrollTop,
         *    document.querySelector('.mat-drawer-content').scrollTop]
         */
        withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),

        /** ⚠ @developerPreview 20.0, can change shape across a minor. one line to remove */
        withViewTransitions({ skipInitialTransition: true }),

        /** logs then redirects to /503, with a loop guard. see the route class */
        withNavigationErrorHandler(HttpStatusServiceUnavailableRoute.navigationErrorHandler),
    ),

    // route state and URL sync, root scope — depends on Router above
    provideUrlModule(),

    // the global bar follows navigation, so a resolver's wait is visible rather
    // than reading as a frozen app — depends on Router above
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
    /* OLDCODE
    provideI18nModule(),
    OLDCODE */
    /* NEWCODE: Public SEO/SSR area uses optional 'public' bundle; private/auth routes stay lazy via i18nResolve() */
    provideI18nModule({
      useBundle: true,
      bundleScope: 'public',
      useRemoteApi: false,
      silentMissing: true,
    }),
    /* NEWCODE */

    /* NEWCODE: Reuse SSR DOM on public pages instead of tearing down and re-painting <app-root> */
    provideClientHydration(withEventReplay()),
    /* NEWCODE */

    // keep this at the last as all defualt providers should load first so its become available for execution
    // this is main app initializer and include  all required process
    provideAppModule(),
  ],
};
