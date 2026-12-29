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
