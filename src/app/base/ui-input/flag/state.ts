import { computed, inject, Service, signal } from '@angular/core';
import type { PickerType } from '@danielmoncada/angular-datetime-picker';
import {
  UiInputFlagConfigType,
  UiInputFlagModeType,
  UiInputFlagValueType,
} from '@base/ui-input/flag/type';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { DateTimeService } from '@libs/date-time/service';

@Service({ autoProvided: false })
export class UiInputFlagState {
  private readonly dateTime = inject(DateTimeService);

  private readonly _config = signal<UiInputFlagConfigType | null>(null);
  public readonly config = this._config.asReadonly();

  public readonly value = computed<UiInputFlagValueType>(() => this.config()?.value() ?? null);

  public readonly mode = computed<UiInputFlagModeType>(
    () => this.config()?.mode() ?? UiInputDatetimeModeEnum.DATETIME,
  );

  public readonly modeConfig = computed<{ pickerType: PickerType; triggerIcon: string }>(() => {
    switch (this.mode()) {
      case UiInputDatetimeModeEnum.DATE:
        return { pickerType: 'calendar', triggerIcon: 'today' };
      case UiInputDatetimeModeEnum.TIME:
        return { pickerType: 'timer', triggerIcon: 'schedule' };
      default:
        return { pickerType: 'both', triggerIcon: 'calendar_clock' };
    }
  });

  public readonly displayValue = computed<string>(() => {
    const holder = { value: this.value() };

    switch (this.mode()) {
      case UiInputDatetimeModeEnum.DATE:
        return this.dateTime.owlDateDisplayValue(holder);
      case UiInputDatetimeModeEnum.TIME:
        return this.dateTime.owlTimeDisplayValue(holder);
      default:
        return this.dateTime.owlDateTimeDisplayValue(holder);
    }
  });

  public readonly offValue = computed<UiInputFlagValueType>(() => {
    return null;
  });

  public readonly clearedValue = computed<UiInputFlagValueType>(() => {
    return '';
  });

  public readonly isOn = computed<boolean>(() => {
    const value = this.config()?.value();

    return value !== null && value !== undefined && value !== this.offValue();
  });

  public readonly isCleared = computed<boolean>(
    () => this.isOn() && this.config()?.value() === this.clearedValue(),
  );

  public readonly hasDateTime = computed<boolean>(() => this.isOn() && !this.isCleared());

  /** Null means the template should display the formatted date-time instead. */
  public readonly displayLabelKey = computed<string | null>(() => {
    const label = this.config()?.flagLabel();

    if (!this.isOn()) return label?.is_null || 'GL.FIELD.FLAG.NOT_SET';

    if (this.config()?.labelOnly()) return label?.is_datetime || 'GL.FIELD.FLAG.SET';

    return this.isCleared() && label?.is_datetime ? label.is_datetime : null;
  });

  public bind(config: UiInputFlagConfigType): void {
    this._config.set(config);
  }

  public setValue(value: UiInputFlagValueType): void {
    this.config()?.value.set(value);
  }
}
