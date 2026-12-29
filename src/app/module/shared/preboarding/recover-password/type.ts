// file: src/app/module/shared/preboarding/recover-password/type.ts

import { CrudUiInputInfoType, CrudStateMutationUiInputObjType } from '@base/crud/type';

export interface RecoverPasswordMutationUiInputObjType extends CrudStateMutationUiInputObjType {
    un_pe_pm: CrudUiInputInfoType;
    identify: CrudUiInputInfoType;
    identify_confirm: CrudUiInputInfoType;
    pass_recover_token: CrudUiInputInfoType;
}
export type RecoverPasswordMutationFieldObjType = RecoverPasswordMutationUiInputObjType;

export interface RecoverPasswordMutationFormModelType {
    un_pe_pm: string;
    identify: string;
    identify_confirm: string;
    pass_recover_token: string;
}

export type RecoverPasswordMutationFormErrorType = Record<keyof RecoverPasswordMutationFormModelType, string | null>;
