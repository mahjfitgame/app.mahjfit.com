// file: src/app/base/ui-input/range/service.ts
import { inject, Service } from '@angular/core';
import { UiInputRangeState } from '@base/ui-input/range/state';

@Service({ autoProvided: false })
export class UiInputRangeService {
    public readonly state = inject(UiInputRangeState);

    public onFromChange(value: number): void {
        this.state.setFromValue(value);
    }

    public onToChange(value: number): void {
        this.state.setToValue(value);
    }
}
