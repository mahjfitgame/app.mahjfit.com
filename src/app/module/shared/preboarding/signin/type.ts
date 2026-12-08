// file: src/app/module/shared/preboarding/signin/type.ts
import { SigninStepEnum, UserMultiFactorAuthenticationTypeEnumAddon } from "@bfw/api-sdk/graphql/endpoints/shared";
import { CrudUiInputInfoType, CrudStateMutationUiInputObjType } from "@base/crud/type";

export interface SigninMutationUiInputObjType extends CrudStateMutationUiInputObjType {
  un_pe_pm: CrudUiInputInfoType,
  identify: CrudUiInputInfoType,
  keep_logged: CrudUiInputInfoType,
  mfa_option: CrudUiInputInfoType,
  mfa_vi: CrudUiInputInfoType,
}
export type SigninMutationFieldObjType = SigninMutationUiInputObjType;
export interface SigninMutationFormModelType {
  un_pe_pm: string,
  identify: string,
  keep_logged: boolean,
  mfa_option: UserMultiFactorAuthenticationTypeEnumAddon, // considering email as a default
  mfa_vi: string
}

export type SigninMutationFormErrorType = Record<keyof SigninMutationFormModelType, string | null>;

export type SigninStepResponseType = Record<SigninStepEnum, any>;

export type SigninStepSequenceType = Partial<Record<SigninStepEnum, SigninStepEnum | null>>;

export type SigninAvailableMultiFactorAuthenticationType = Partial<Record<keyof UserMultiFactorAuthenticationTypeEnumAddon, string>>;