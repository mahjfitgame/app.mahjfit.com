// file: src/app/base/ui-input/checkbox/service.ts
import { inject, Service } from '@angular/core';
import { UiInputCheckboxState } from '@base/ui-input/checkbox/state';

/**
 * What the component and the template talk to: state.ts is injected here and reached as
 * service.state.* from the markup, the same way every other module here is layered.
 */
@Service({ autoProvided: false })
export class UiInputCheckboxService {

    // ████ DEPENDENCIES ██████████████████████████████████████████████████

    public readonly state = inject(UiInputCheckboxState);

    // ████ EVENTS ████████████████████████████████████████████████████████

    /** one row flipped. (change) hands back MatCheckboxChange - only .checked matters */
    public onToggle(key: any, checked: boolean): void {
        this.state.toggle(key, checked);
    }

    /** the header row: every real option, or none of them */
    public onToggleAll(): void {
        this.state.toggleAll();
    }
}
