// file: src/app/base/ui-input/form/directive.ts
import { Directive, inject, input, TemplateRef } from '@angular/core';

@Directive({
    selector: 'ng-template[uiInputSlot]',
    standalone: true,
})
export class UiInputSlotDirective {
    public readonly name = input.required<string>({ alias: 'uiInputSlot' });
    public readonly templateRef = inject(TemplateRef<any>);
}
