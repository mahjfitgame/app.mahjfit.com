// file: src/app/base/ui-input/form/component.ts
import {
    Component,
    computed,
    contentChildren,
    inject,
    input,
    output,
    TemplateRef,
} from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule } from '@jsverse/transloco';

import { UiInputAutosuggestComponent } from '@base/ui-input/autosuggest/component';
import { UiInputSelectComponent } from '@base/ui-input/select/component';
import { UiInputButtonSelectComponent } from '@base/ui-input/button-select/component';
import { UiInputRadioComponent } from '@base/ui-input/radio/component';
import { UiInputTextComponent } from '@base/ui-input/text/component';
import { UiInputTextareaComponent } from '@base/ui-input/textarea/component';
import { UiInputPasswordComponent } from '@base/ui-input/password/component';
import { UiInputEmailComponent } from '@base/ui-input/email/component';
import { UiInputUrlComponent } from '@base/ui-input/url/component';
import { UiInputTelComponent } from '@base/ui-input/tel/component';
import { UiInputNumberComponent } from '@base/ui-input/number/component';
import { UiInputCheckboxComponent } from '@base/ui-input/checkbox/component';
import { UiInputColorComponent } from '@base/ui-input/color/component';
import { UiInputFileRegularComponent } from '@base/ui-input/file/regular/component';
import { UiInputFileAdvanceComponent } from '@base/ui-input/file/advance/component';
import { UiInputSliderComponent } from '@base/ui-input/slider/component';
import { UiInputRangeComponent } from '@base/ui-input/range/component';
import { UiInputSwitchComponent } from '@base/ui-input/switch/component';
import { UiInputFlagComponent } from '@base/ui-input/flag/component';
import { UiInputDatetimeComponent } from '@base/ui-input/datetime/component';

import { UiInputSlotDirective } from './directive';
import { UiInputFormService } from './service';
import { UI_INPUT_FORM_PROVIDER } from './provider';
import type { UiInputObjInputType, UiInputObjType } from './type';

@Component({
    selector: 'ui-input-form-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    providers: [
        UI_INPUT_FORM_PROVIDER,
    ],
    imports: [
        KeyValuePipe,
        NgTemplateOutlet,
        TranslocoModule,
        MatIconModule,
        MatButtonModule,
        MatInputModule,
        MatFormFieldModule,
        MatDividerModule,
        MatTooltipModule,
        UiInputAutosuggestComponent,
        UiInputSelectComponent,
        UiInputButtonSelectComponent,
        UiInputRadioComponent,
        UiInputTextComponent,
        UiInputTextareaComponent,
        UiInputPasswordComponent,
        UiInputEmailComponent,
        UiInputUrlComponent,
        UiInputTelComponent,
        UiInputNumberComponent,
        UiInputCheckboxComponent,
        UiInputColorComponent,
        UiInputFileRegularComponent,
        UiInputFileAdvanceComponent,
        UiInputSliderComponent,
        UiInputRangeComponent,
        UiInputSwitchComponent,
        UiInputFlagComponent,
        UiInputDatetimeComponent,
    ],
})
export class UiInputFormComponent {
    public readonly service = inject(UiInputFormService);

    // slot directives projected into content
    public readonly slotDirectives = contentChildren(UiInputSlotDirective);

    // accepts object OR array of objects
    public readonly uiInputObj = input<UiInputObjInputType>(null);

    // accepts the signal-forms FieldTree driving this form
    public readonly formState = input<FieldTree<Record<string, any>> | null>(null);

    // whether to wrap in <form> (default true) or <div> (false)
    public readonly withForm = input<boolean>(true);

    // optional id attribute for the <form> element
    public readonly formId = input<string | null>(null);

    // optional enctype attribute for the <form> element (e.g. multipart/form-data)
    public readonly formEnctype = input<string | null>(null);

    // slot prefix prepended when looking up slot keys (e.g. crud prefix)
    public readonly slotPrefix = input<string>('');

    // optional slot resolver callback (e.g. service.slotResolver for CRUD)
    public readonly slotResolver = input<
        ((key: string) => { templateRef: TemplateRef<any> } | TemplateRef<any> | any) | null
    >(null);

    // optional upload record for file previews
    public readonly uploadRecord = input<Record<string, any> | null>(null);

    // whether existing uploaded files can be deleted
    public readonly canDeleteExisting = input<boolean>(false);

    // Outputs
    public readonly formSubmit = output<SubmitEvent | Event>();
    public readonly formReset = output<Event>();
    public readonly uploadDelete = output<string>();

    // always gives array, so template stays simple
    public readonly uiInputObjList = computed<UiInputObjType[]>(() => {
        const value = this.uiInputObj();
        if (!value) return [];
        return Array.isArray(value) ? value : [value];
    });

    public getSlotTemplate(portalKey: string): TemplateRef<any> | null {
        if (!portalKey) return null;
        const resolver = this.slotResolver();
        if (resolver) {
            const resolved: any = resolver(portalKey);
            if (resolved) {
                return resolved.templateRef ?? (resolved instanceof TemplateRef ? resolved : null);
            }
        }
        const found = this.slotDirectives().find((s) => s.name() === portalKey);
        return found ? found.templateRef : null;
    }

    public onSubmit(event: SubmitEvent | Event): void {
        event.preventDefault();
        this.formSubmit.emit(event);
    }

    public onReset(event: Event): void {
        this.formReset.emit(event);
    }

    public onUploadDelete(fkey: string): void {
        this.uploadDelete.emit(fkey);
    }
}
