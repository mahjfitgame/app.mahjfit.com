// file: src/app/base/ui-input/slider/component.ts
import { Component, inject, input, model } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputSliderService } from '@base/ui-input/slider/service';
import { UiInputSliderState } from '@base/ui-input/slider/state';

@Component({
    selector: 'ui-input-slider-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        // for <mat-label> ALONE - this control draws no <mat-form-field>, the same way
        // @base/ui-input/radio does
        MatFormFieldModule,
        MatSliderModule,
        MatIconModule,
    ],
    providers: [
        UiInputSliderState,
        UiInputSliderService,
    ],
})
export class UiInputSliderComponent {
    public readonly service = inject(UiInputSliderService);

    // ████ VALUE █████████████████████████████████████████████████████████
    public readonly value = model<number | null>(null);
    public readonly dependentFieldValue = input<any>(null);

    // ████ TRACK ██████████████████████████████████████████████████████████
    public readonly min = input<number>(0);
    public readonly max = input<number>(100);
    public readonly step = input<number>(1);

    // ████ CHROME ████████████████████████████████████████████████████████
    public readonly name = input<string>('');
    public readonly inputId = input<string>('');
    public readonly label = input<string>('');
    public readonly hint = input<string>('');
    public readonly error = input<string>('');
    public readonly iconPrepend = input<string>('');
    public readonly iconAppend = input<string>('');
    public readonly disabled = input<boolean>(false);

    constructor() {
        this.service.state.bind({
            value: this.value,
            min: this.min,
        });
    }
}
