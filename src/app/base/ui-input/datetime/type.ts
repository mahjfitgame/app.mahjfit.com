import { Signal, WritableSignal } from '@angular/core';
import type {
    OwlDateTimeInputDirective,
    PickerType,
    SelectMode,
} from '@danielmoncada/angular-datetime-picker';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';

export type UiInputDatetimeValueType = Date | string | number | null;

export type UiInputDatetimeFilterType = (date: Date | null) => boolean;

export interface UiInputDatetimeEventType {
    source: OwlDateTimeInputDirective<Date>;
    value: Date | Array<Date | null> | null;
    input: HTMLInputElement;
}

/** Internal live values used by the datetime state. */
export interface UiInputDatetimeConfigType {
    value: WritableSignal<UiInputDatetimeValueType>;
    rangeEndValue: WritableSignal<UiInputDatetimeValueType>;
    mode: Signal<UiInputDatetimeModeEnum>;
    min: Signal<UiInputDatetimeValueType>;
    max: Signal<UiInputDatetimeValueType>;
    startAt: Signal<UiInputDatetimeValueType>;
    endAt: Signal<UiInputDatetimeValueType>;
}

export interface UiInputDatetimeModeConfigType {
    pickerType: PickerType;
    selectMode: SelectMode;
    triggerIcon: string;
}
