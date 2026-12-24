// file: src/app/module/business/profile/game-preference/const.ts
import { UserGamePreferencesUploadFileFieldEnum } from '@bfw/api-sdk/graphql/endpoints/business';
import type { BMProfileGamePreferenceUploadKeyType } from '@module/business/profile/game-preference/type';

export const BM_PROFILE_GAME_PREFERENCE_STATE_STORE_KEY = 'bmprogpref' as const;

// NEWCODE
/** the form's upload keys → the sdk's file_field */
export const BM_PROFILE_GAME_PREFERENCE_UPLOAD_FILE_FIELD: Record<BMProfileGamePreferenceUploadKeyType, UserGamePreferencesUploadFileFieldEnum> = {
    file_rule_card_a: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_A,
    file_rule_card_b: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_B,
    file_rule_card_c: UserGamePreferencesUploadFileFieldEnum.FILE_RULE_CARD_C,
};
