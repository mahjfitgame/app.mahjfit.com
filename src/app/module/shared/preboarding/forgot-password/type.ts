// file: src/app/module/shared/preboarding/forgot-password/type.ts
import { AuthorisationRoleEnum } from "@bfw/api-sdk/graphql/endpoints/shared";
import { CrudUiInputInfoType, CrudStateMutationUiInputObjType } from "@base/crud/type";

export interface ForgotPasswordMutationUiInputObjType extends CrudStateMutationUiInputObjType {
    un_pe_pm: CrudUiInputInfoType,
    arole_id: CrudUiInputInfoType,
    pass_recover_url: CrudUiInputInfoType,
}
export type ForgotPasswordMutationFieldObjType = ForgotPasswordMutationUiInputObjType;
export interface ForgotPasswordMutationFormModelType {
    un_pe_pm: string,
    arole_id: AuthorisationRoleEnum,
    pass_recover_url: string,
}

export type ForgotPasswordMutationFormErrorType = Record<keyof ForgotPasswordMutationFormModelType, string | null>;
