// file: src/app/base/ui-input/form/service.ts
import { inject, Service } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { UiInputTypeEnum } from './enum';
import {
    UiInputDatetimeModeEnum,
    UiInputDatetimePickerModeEnum,
    UiInputDatetimeStartViewEnum,
} from '@base/ui-input/datetime/enum';
import { UiInputFormUtility } from './utility';
import { UiInputFormValidation } from './validation';
import type { UiInputInfoType, UiInputObjType } from './type';

@Service({ autoProvided: false })
export class UiInputFormService {
    public readonly utility = inject(UiInputFormUtility);
    public readonly validation = inject(UiInputFormValidation);

    public readonly UiInputTypeEnum = UiInputTypeEnum;
    public readonly UiInputDatetimeModeEnum = UiInputDatetimeModeEnum;
    public readonly UiInputDatetimePickerModeEnum = UiInputDatetimePickerModeEnum;
    public readonly UiInputDatetimeStartViewEnum = UiInputDatetimeStartViewEnum;

    public readonly emptyOptionBag = Object.freeze({});

    /**
     * Handles value changes for any input control within the form generator.
     * Updates field model, synchronizes signal form state (FieldTree), handles dependent field mutations,
     * and triggers field on_change hooks.
     */
    public onValueChange(
        uiInputObj: UiInputObjType,
        fkey: string,
        finfo: UiInputInfoType,
        value: any,
        formState?: FieldTree<Record<string, any>> | null,
    ): void {
        const previousValue = finfo.value;

        const syncFormValue = (
            field: string,
            fieldValue: any,
            markAsDirty = false,
        ): void => {
            if (!formState) return;

            const fieldTree = (formState as any)?.[field];
            if (typeof fieldTree !== 'function') return;

            const fieldState = fieldTree();
            fieldState.value.set(fieldValue);

            if (markAsDirty) {
                fieldState.markAsDirty();
            }
        };

        finfo.value = value;
        syncFormValue(fkey, value, true);

        const patchDependentFieldInfo = (
            targetField: string,
            changes: Partial<UiInputInfoType>,
        ): void => {
            const dependentField = uiInputObj[targetField];
            if (!dependentField) return;
            Object.assign(dependentField, changes);
        };

        const setDependentFieldValue = (
            targetField: string,
            dependentValue: any,
            options?: { emitChange?: boolean },
        ): void => {
            const dependentField = uiInputObj[targetField];
            if (!dependentField) return;

            if (options?.emitChange) {
                this.onValueChange(
                    uiInputObj,
                    targetField,
                    dependentField,
                    dependentValue,
                    formState,
                );
                return;
            }

            dependentField.value = dependentValue;
            syncFormValue(targetField, dependentValue);
        };

        void finfo.on_change?.({
            value,
            previousValue,
            fkey,
            finfo,
            uiInputObj,
            setDependentFieldValue,
            patchDependentFieldInfo,
        });
    }
}
