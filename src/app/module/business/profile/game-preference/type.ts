// file: src/app/module/business/profile/game-preference/type.ts
import type {
    UserGamePreferencesEntity,
    UserGamePreferencesUpdateInputSetsDto,
} from '@bfw/api-sdk/graphql/endpoints/business';

export type BMProfileGamePreferenceRecordType = UserGamePreferencesEntity;

/** the columns the form edits; each must exist on UserGamePreferencesUpdateInputSetsDto */
export type BMProfileGamePreferenceFormKeyType = 'tilest_id' | 'auto_pick' | 'sound_off';

export type BMProfileGamePreferenceFormModelType = {
    [K in BMProfileGamePreferenceFormKeyType]: NonNullable<UserGamePreferencesUpdateInputSetsDto[K]> | null;
};
