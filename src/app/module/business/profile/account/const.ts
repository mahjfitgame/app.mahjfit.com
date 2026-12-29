// file: src/app/module/business/profile/account/const.ts
import { UserUploadFileFieldEnum } from '@bfw/api-sdk/graphql/endpoints/shared';
import type { BMProfileAccountUploadKeyType } from '@module/business/profile/account/type';

export const BM_PROFILE_ACCOUNT_STATE_STORE_KEY = 'bmproacc' as const;

// NEWCODE
/** the form's upload keys → the sdk's file_field */
export const BM_PROFILE_ACCOUNT_UPLOAD_FILE_FIELD: Record<BMProfileAccountUploadKeyType, UserUploadFileFieldEnum> = {
    file_profile_photo: UserUploadFileFieldEnum.FILE_PROFILE_PHOTO,
};
