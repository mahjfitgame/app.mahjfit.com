import { Signal, WritableSignal } from '@angular/core';

/** Values a switch can store. */
export type UiInputSwitchValueType = string | number | boolean | null;

/** Stored values for each toggle position. Missing values fall back to true/false. */
export interface UiInputSwitchOptionType {
  on?: Exclude<UiInputSwitchValueType, null>;
  off?: Exclude<UiInputSwitchValueType, null>;
}

/** Internal live values bound to the switch state. */
export interface UiInputSwitchConfigType {
  value: WritableSignal<UiInputSwitchValueType>;
  option: Signal<UiInputSwitchOptionType | null>;
}
