// file: src/app/module/business/profile/account/type.ts
import type { UserUpdateInputSetsDto } from '@bfw/api-sdk/graphql/endpoints/shared';

/** the columns the Account form edits; each must exist on UserUpdateInputSetsDto */
export type BMProfileAccountFormKeyType =
    | 'fname' | 'mname' | 'lname' | 'username' | 'url_slug'
    | 'primary_email' | 'recovery_email'
    | 'primary_mobile_cc' | 'primary_mobile' | 'whatsapp_cc' | 'whatsapp'
    | 'recovery_mobile_cc' | 'recovery_mobile';

export type BMProfileAccountFormModelType = {
    [K in BMProfileAccountFormKeyType]: NonNullable<UserUpdateInputSetsDto[K]> | null;
};

/** the sdk uploads the profile photo only */
export type BMProfileAccountUploadKeyType = 'file_profile_photo';

/** the saved file NAME until a new file is picked, then that File */
export type BMProfileAccountUploadModelType = Record<BMProfileAccountUploadKeyType, string | File | null>;
