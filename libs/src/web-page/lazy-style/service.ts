// file: libs/src/web-page/lazy-style/service.ts
// NEWCODE
import { CSP_NONCE, DOCUMENT, Service, inject } from '@angular/core';
import { LazyStyleType } from './type';

/**
 * Loads a third-party stylesheet only when the feature that needs it is first created, so it
 * stays out of the global stylesheet every page downloads. Import the css as text so it ships
 * inside the feature's lazy chunk and is applied before the first paint of the feature:
 *
 *     import css from 'pkg/style.css' with { loader: 'text' };
 *
 * The style goes BEFORE the app's own stylesheets, so theme overrides keep winning at equal
 * specificity. It is never removed.
 */
@Service()
export class LazyStyleService {
    private readonly document = inject(DOCUMENT);
    private readonly nonce = inject(CSP_NONCE, { optional: true });

    public load({ id, css }: LazyStyleType): void {
        // also finds a style rendered by the server, so hydration does not add it twice
        if (this.document.getElementById(id)) return;

        const style = this.document.createElement('style');
        style.id = id;
        style.textContent = css;
        if (this.nonce) style.setAttribute('nonce', this.nonce);

        // before the first stylesheet, not the first child: <meta charset> and the CSP tag
        // must stay at the top of <head>
        const head = this.document.head;
        head.insertBefore(style, head.querySelector('style, link[rel="stylesheet"]'));
    }
}
