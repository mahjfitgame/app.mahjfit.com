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
import { PlatformService } from '@libs/platform/service';

export interface SplashScreenModuleOptions {
  /** Return true to skip showing the splash screen for the given pathname at initial bootstrap. */
  skipForPath?: (pathname: string) => boolean;
  /** When true, only skip the splash screen when <app-root> already contains SSR-rendered DOM. */
  onlySkipWhenSsrRendered?: boolean;
}
/* NEWCODE */

/* OLDCODE
function provideSplashScreenComponent(): void {
OLDCODE */
/* NEWCODE */
function provideSplashScreenComponent(options?: SplashScreenModuleOptions): void {
/* NEWCODE */
    /* NEWCODE: Skip splash screen DOM injection during SSR */
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
        return;
    }
    /* NEWCODE */

    /* NEWCODE: Keep the base splash module generic; app.config.ts opts in to skipping on public SSR pages */
    const document = inject(DOCUMENT);
    const platform = inject(PlatformService);

    if (options?.skipForPath && !platform.isNative) {
        const pathname = document.defaultView?.location.pathname ?? '/';
        const appRoot = document.querySelector('app-root');
        const hasSsrContent = !!(appRoot && appRoot.childElementCount > 0);
        const canSkip = options.onlySkipWhenSsrRendered === true ? hasSsrContent : true;

        if (canSkip && options.skipForPath(pathname)) {
            return;
        }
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

/* OLDCODE
export function provideSplashScreenModule(): EnvironmentProviders {
  return provideEnvironmentInitializer(provideSplashScreenComponent);
}
OLDCODE */
/* NEWCODE */
export function provideSplashScreenModule(options?: SplashScreenModuleOptions): EnvironmentProviders {
  return provideEnvironmentInitializer(() => provideSplashScreenComponent(options));
}
/* NEWCODE */
