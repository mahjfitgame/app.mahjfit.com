// file: libs/src/web-page/lazy-style/service.spec.ts
// NEWCODE
import { CSP_NONCE, DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LazyStyleService } from './service';

describe('LazyStyleService', () => {
    let document: Document;

    const setup = (nonce: string | null = null): LazyStyleService => {
        document = globalThis.document.implementation.createHTMLDocument();
        document.head.innerHTML = '<meta charset="utf-8"><link rel="stylesheet" href="styles.css">';
        TestBed.configureTestingModule({
            providers: [
                { provide: DOCUMENT, useValue: document },
                { provide: CSP_NONCE, useValue: nonce },
            ],
        });
        return TestBed.inject(LazyStyleService);
    };

    const tags = (): string[] => Array.from(document.head.children, (el) => el.id || el.tagName);

    it('adds the style after the meta tags and before the app stylesheet', () => {
        setup().load({ id: 'a', css: '.a{}' });

        expect(tags()).toEqual(['META', 'a', 'LINK']);
        expect(document.getElementById('a')?.textContent).toBe('.a{}');
    });

    it('adds a stylesheet only once per id', () => {
        const service = setup();
        service.load({ id: 'a', css: '.a{}' });
        service.load({ id: 'a', css: '.a{}' });

        expect(document.head.querySelectorAll('style').length).toBe(1);
    });

    it('appends when the page has no stylesheet yet', () => {
        const service = setup();
        document.head.innerHTML = '<meta charset="utf-8">';
        service.load({ id: 'a', css: '.a{}' });

        expect(tags()).toEqual(['META', 'a']);
    });

    it('carries the CSP nonce', () => {
        setup('abc').load({ id: 'a', css: '.a{}' });

        expect(document.getElementById('a')?.getAttribute('nonce')).toBe('abc');
    });
});
