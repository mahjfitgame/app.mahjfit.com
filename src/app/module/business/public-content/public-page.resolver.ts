// file: src/app/module/business/public-content/public-page.resolver.ts
import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { WebPageTitleService } from '@libs/web-page/title/service';
import { WebPageOnPageSeoService } from '@libs/web-page/on-page-seo/service';
import { RI_PRIVATE_PAGE, RI_PUBLIC_PAGE } from '@libs/web-page/on-page-seo/const';

export interface PublicPageResponse {
  slug: string;
  title: string;
  contentHtml: string;
  updatedAt?: string;
  seo: {
    title: string;
    description: string;
    keywords?: string;
    ogImage?: string;
    noIndex?: boolean;
    jsonLd?: Record<string, unknown>;
  };
}

/**
 * Reusable resolver for upcoming dynamic DB-driven public routes
 * (e.g. /blog/:slug, /tournament/:slug).
 * Sets <title> and <meta> immediately so SSR sends complete SEO HTML.
 */
export const publicPageResolver: ResolveFn<PublicPageResponse | null> = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const titleService = inject(WebPageTitleService);
  const seoService = inject(WebPageOnPageSeoService);

  const slug = route.paramMap.get('slug') ?? '';

  return http.get<PublicPageResponse>(`/api/public/pages/${slug}`).pipe(
    map((page) => {
      titleService.setTitleText(page.seo.title || page.title);
      seoService.update({
        description: page.seo.description,
        keywords: page.seo.keywords,
        robots: page.seo.noIndex ? RI_PRIVATE_PAGE : RI_PUBLIC_PAGE,
        openGraph: {
          title: page.seo.title || page.title,
          description: page.seo.description,
          image: page.seo.ogImage,
          type: 'article',
        },
        jsonLd: page.seo.jsonLd,
      });
      return page;
    }),
    catchError(() => {
      router.navigate(['/404']);
      return of(null);
    }),
  );
};
