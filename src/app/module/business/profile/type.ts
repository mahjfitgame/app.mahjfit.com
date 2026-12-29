// file: src/app/module/business/profile/type.ts
import type { UserEntity } from '@bfw/api-sdk/graphql/endpoints/shared';

/** a phone number ready to show: "+91 98765 43210", the country flag and name */
export interface BMProfilePhoneType {
    text: string;
    flag: string | null;
    country: string | null;
}

/** the shell's User row (BMProfileState.me) */
export type BMProfileUserRecordType = UserEntity;
