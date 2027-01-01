// file: libs/src/web-page/on-page-seo/route-seo.service.ts
/* OLDCODE
import { DOCUMENT } from '@angular/common';
OLDCODE */
import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { WebPageOnPageSeoService } from './service';
import { OnPageSeoType } from './type';
import { RI_PRIVATE_PAGE, RI_PUBLIC_PAGE } from './const';
/* NEWCODE */
import { environment } from '../../../../env/env';
/* NEWCODE */

@Injectable({ providedIn: 'root' })
export class RouteSeoService {
  private readonly router = inject(Router);
  private readonly seo = inject(WebPageOnPageSeoService);
  /* OLDCODE
  private readonly doc = inject(DOCUMENT);
  OLDCODE */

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

    /* OLDCODE: behind the production proxy the request origin is http://, or the www host
    const origin = this.doc.location?.origin || 'https://mahjfit.com';
    OLDCODE */
    /* NEWCODE: always the public website address, also for the native apps */
    const origin = environment.APP_HOST_WEBSITE_DOMAIN;
    /* NEWCODE */
    const cleanPath = this.cleanPath(this.router.url);

    const finalSeo: OnPageSeoType = {
      robots: isPublic ? RI_PUBLIC_PAGE : RI_PRIVATE_PAGE,
      canonicalUrl: `${origin}${cleanPath}`,
      ...routeSeo,
    };

    /* OLDCODE
    this.seo.update(finalSeo);
    OLDCODE */
    /* NEWCODE: og:url = canonical, so shared links point to the clean address. Set on every route, with or without route openGraph */
    /* OLDCODE
    this.seo.update({
      ...finalSeo,
      openGraph: { ...finalSeo.openGraph, url: finalSeo.canonicalUrl },
    });
    OLDCODE */
    /* NEWCODE: twitter tags follow openGraph, so no route keeps the previous page's card */
    const { title, description, image } = finalSeo.openGraph ?? {};
    this.seo.update({
      ...finalSeo,
      openGraph: { ...finalSeo.openGraph, url: finalSeo.canonicalUrl },
      twitter: { card: 'summary_large_image', title, description, image, ...finalSeo.twitter },
    });
    /* NEWCODE */
    /* NEWCODE */
  }

  /** Strips ?query, #hash, and trailing slash so canonical URL is always clean */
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
