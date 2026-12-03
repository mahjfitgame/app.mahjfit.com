// file: src/app/base/ui-input/slider/service.ts
import { inject, Service } from '@angular/core';
import { UiInputSliderState } from '@base/ui-input/slider/state';

/**
 * What the component and the template talk to: state.ts is injected here and reached as
 * service.state.* from the markup, the same way every other module here is layered.
 */
@Service({ autoProvided: false })
export class UiInputSliderService {

    // ████ DEPENDENCIES ██████████████████████████████████████████████████

    public readonly state = inject(UiInputSliderState);

    // ████ EVENTS ████████████████████████████████████████████████████████

    /** (valueChange) off matSliderThumb - already a parsed number, nothing left to guard */
    public onChange(value: number): void {
        this.state.setValue(value);
    }
}
