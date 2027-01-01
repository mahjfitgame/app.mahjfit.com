// file: src/app/module/business/profile/game-preference/type.ts
import type {
    UserGamePreferencesEntity,
    UserGamePreferencesUpdateInputSetsDto,
} from '@bfw/api-sdk/graphql/endpoints/business';
import type { FileAccessUrlType } from '@base/ui-input/file/type';

// OLDCODE
// export type BMProfileGamePreferenceRecordType = UserGamePreferencesEntity;

export type BMProfileGamePreferenceUploadKeyType = 'file_rule_card_a' | 'file_rule_card_b' | 'file_rule_card_c';

/** rule card file columns are not in the sdk yet */
export type BMProfileGamePreferenceRecordType = UserGamePreferencesEntity
    & { [K in BMProfileGamePreferenceUploadKeyType]?: string }
    & { [K in `${BMProfileGamePreferenceUploadKeyType}_url`]?: FileAccessUrlType };

/** the saved file NAME until a new file is picked, then that File */
export type BMProfileGamePreferenceUploadModelType = Record<BMProfileGamePreferenceUploadKeyType, string | File | null>;

export type BMProfileGamePreferenceRuleCardType = {
    key: BMProfileGamePreferenceUploadKeyType;
    label: string;
    url: FileAccessUrlType | null;
};

/** the columns the form edits; each must exist on UserGamePreferencesUpdateInputSetsDto */
/* OLDCODE
export type BMProfileGamePreferenceFormKeyType = 'tilest_id' | 'auto_pick' | 'sound_off';
OLDCODE */
/* NEWCODE */
export type BMProfileGamePreferenceFormKeyType =
    | 'tilest_id'
    | 'auto_pick'
    | 'action_audio_off'
    | 'background_audio_off'
    | 'grule_id'
    | 'botlvl_id'
    | 'mode'
    | 'allow_join'
    | 'hint';
/* NEWCODE */

export type BMProfileGamePreferenceFormModelType = {
    [K in BMProfileGamePreferenceFormKeyType]: NonNullable<UserGamePreferencesUpdateInputSetsDto[K]> | null;
};
