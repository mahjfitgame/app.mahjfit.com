// file: src/app/module/shared/preboarding/signup/type.ts
import { AuthorisationRoleEnum, SigninStepEnum, UserMultiFactorAuthenticationTypeEnumAddon } from "@bfw/api-sdk/graphql/endpoints/shared";
import { CrudUiInputInfoType, CrudStateMutationUiInputObjType } from "src/app/base/crud/type";

export interface SignupMutationUiInputObjType extends CrudStateMutationUiInputObjType {
    arole_id: CrudUiInputInfoType,
    connsrc_id: CrudUiInputInfoType,
    identify: CrudUiInputInfoType,
    identify_confirm: CrudUiInputInfoType,
    primary_email: CrudUiInputInfoType,
    primary_mobile: CrudUiInputInfoType,
    primary_mobile_cc: CrudUiInputInfoType,
    username: CrudUiInputInfoType
}
export interface SignupMutationFormModelType {
    arole_id: AuthorisationRoleEnum,
    connsrc_id: number,
    identify: string,
    identify_confirm: string,
    primary_email: string,
    primary_mobile: string,
    primary_mobile_cc: string,
    username: string
}

export type SignupMutationFormErrorType = Record<keyof SignupMutationFormModelType, string | null>;