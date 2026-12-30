// file: libs/src/web-page/on-page-seo/route-seo.service.ts
import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { WebPageOnPageSeoService } from './service';
import { OnPageSeoType } from './type';
import { RI_PRIVATE_PAGE, RI_PUBLIC_PAGE } from './const';

@Injectable({ providedIn: 'root' })
export class RouteSeoService {
  private readonly router = inject(Router);
  private readonly seo = inject(WebPageOnPageSeoService);
  private readonly doc = inject(DOCUMENT);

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

    /* OLDCODE
    const origin = this.doc.location?.origin || 'https://app.mahjfit.com';
    OLDCODE */
    /* NEWCODE */
    const origin = this.doc.location?.origin || 'https://mahjfit.com';
    const cleanPath = this.cleanPath(this.router.url);

    const finalSeo: OnPageSeoType = {
      robots: isPublic ? RI_PUBLIC_PAGE : RI_PRIVATE_PAGE,
      canonicalUrl: `${origin}${cleanPath}`,
      ...routeSeo,
    };

    this.seo.update(finalSeo);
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
