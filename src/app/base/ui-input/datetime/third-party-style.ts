// file: src/app/base/ui-input/datetime/third-party-style.ts
// NEWCODE: datetime picker css, used by the datetime and flag fields. theme overrides stay global
import pickerCss from '@danielmoncada/angular-datetime-picker/assets/style/picker.min.css' with { loader: 'text' };
import { LazyStyleType } from '@libs/web-page/lazy-style/type';

export const DATETIME_PICKER_STYLE: LazyStyleType = { id: 'bfw-datetime-picker-style', css: pickerCss };
