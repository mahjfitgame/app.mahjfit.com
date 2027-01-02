// file: libs/src/captcha/component.ts
import { afterNextRender, Component, ElementRef, inject, OnDestroy, viewChild } from '@angular/core';
import { CaptchaService } from '@libs/captcha/service';

/** put <captcha-component /> above the submit button of a form */
@Component({
    selector: 'captcha-component',
    standalone: true,
    /* OLDCODE
    template: '<div #box style="display: flex; justify-content: left"></div>',
    OLDCODE */
    /* NEWCODE */
    template: '<div #box class="tw:flex tw:justify-start tw:min-h-[65px]"></div>',
    /* NEWCODE */
})
export class CaptchaComponent implements OnDestroy {
    private readonly captcha = inject(CaptchaService);
    private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');

    constructor() {
        // runs in the browser only, so server side rendering is safe
        afterNextRender(() => this.captcha.show(this.box().nativeElement));
    }

    public ngOnDestroy(): void {
        this.captcha.remove();
    }
}
