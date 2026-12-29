// file: src/app/base/ui-input/form/provider.ts
import { Provider } from '@angular/core';
import { UiInputFormUtility } from './utility';
import { UiInputFormValidation } from './validation';
import { UiInputFormService } from './service';

export const UI_INPUT_FORM_HELPER_PROVIDER: Provider[] = [
    UiInputFormUtility,
    UiInputFormValidation,
];

export const UI_INPUT_FORM_PROVIDER: Provider[] = [
    ...UI_INPUT_FORM_HELPER_PROVIDER,
    UiInputFormService,
];

