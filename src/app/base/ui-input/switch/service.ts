import { inject, Service } from '@angular/core';
import { UiInputSwitchState } from '@base/ui-input/switch/state';

@Service({ autoProvided: false })
export class UiInputSwitchService {
  public readonly state = inject(UiInputSwitchState);

  public onChange(checked: boolean): void {
    this.state.setChecked(checked);
  }
}
