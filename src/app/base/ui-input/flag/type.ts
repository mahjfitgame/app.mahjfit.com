import { Signal, WritableSignal } from '@angular/core';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';

/** Raw values accepted by the flag and the Owl date-time picker. */
export type UiInputFlagValueType = Date | string | number | null;

/** Scalar date/time modes supported by a flag when it is switched on. */
export type UiInputFlagModeType =
  | UiInputDatetimeModeEnum.DATE
  | UiInputDatetimeModeEnum.TIME
  | UiInputDatetimeModeEnum.DATETIME;

/** Optional translation keys shown for the two flag states. */
export interface UiInputFlagLabelType {
  is_null?: string;
  is_datetime?: string;
}

/** Internal live values bound to the flag state. */
export interface UiInputFlagConfigType {
  value: WritableSignal<UiInputFlagValueType>;
  mode: Signal<UiInputFlagModeType>;
  flagLabel: Signal<UiInputFlagLabelType | null>;
  clearable: Signal<boolean>;
  labelOnly: Signal<boolean>;
}
