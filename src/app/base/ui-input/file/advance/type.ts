// file: src/app/base/ui-input/file/advance/type.ts
import { Signal, WritableSignal } from '@angular/core';
import type { Body, Meta, Uppy } from '@uppy/core';
import { FileAdvanceType } from '@base/ui-input/file/type';

export type UiInputFileAdvanceUppyType = Uppy<Meta, Body>;

/**
 * █ INTERNAL ██████████████████████████████████████████████████████████
 * The component's inputs as signals, handed to state.bind() once from its constructor.
 */
export interface UiInputFileAdvanceConfigType {
    /** same contract as the regular control: File, File[] (multiple), the persisted filename string, or null */
    value: WritableSignal<File | File[] | string | null>;
    multiple: Signal<boolean>;
    disabled: Signal<boolean>;
    config: Signal<boolean | FileAdvanceType>;
}
