import { inject, Service } from '@angular/core';
import { UiInputFlagState } from '@base/ui-input/flag/state';
import { UiInputFlagValueType } from '@base/ui-input/flag/type';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { DateTimeService } from '@libs/date-time/service';

@Service({ autoProvided: false })
export class UiInputFlagService {
  public readonly state = inject(UiInputFlagState);
  private readonly dateTime = inject(DateTimeService);

  public pickerValue(): Date | null {
    return this.dateTime.owlDateTimeValue(this.valueHolder());
  }

  public onToggle(checked: boolean): void {
    if (!checked) {
      this.state.setValue(this.state.offValue());
      return;
    }

    this.onDateTimeChange(new Date());
  }

  public onDateTimeChange(value: Date | string | null): void {
    const holder = this.valueHolder();

    switch (this.state.mode()) {
      case UiInputDatetimeModeEnum.DATE:
        this.dateTime.owlDateChange(holder, value);
        break;
      case UiInputDatetimeModeEnum.TIME:
        this.dateTime.owlTimeChange(holder, value);
        break;
      default:
        this.dateTime.owlDateTimeChange(holder, value);
    }

    this.state.setValue(holder.value);
  }

  public onClear(event: Event): void {
    event.stopPropagation();
    this.state.setValue(this.state.clearedValue());
  }

  private valueHolder(): { value: UiInputFlagValueType } {
    return { value: this.state.value() };
  }
}
