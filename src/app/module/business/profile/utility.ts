// file: src/app/module/business/profile/utility.ts
import { Service } from '@angular/core';
import type { UiInputAutosuggestOptionItemType } from '@base/ui-input/autosuggest/type';
import { GeoCountryPhoneCodeUtility } from '@module/shared/geo/country-phone-code/utility';
import { BMProfileAccountStatusEnum } from '@module/business/profile/enum';
import type { BMProfilePhoneType } from '@module/business/profile/type';

@Service({ autoProvided: false })
export class BMProfileUtility {
    /** suspended date = suspended · active null = ACTIVE, date = inactive */
    public getAccountStatus(row: { suspended?: unknown; active?: unknown } | null): BMProfileAccountStatusEnum {
        if (row?.suspended) return BMProfileAccountStatusEnum.SUSPENDED;
        if (row?.active) return BMProfileAccountStatusEnum.INACTIVE;
        return BMProfileAccountStatusEnum.ACTIVE;
    }

    /** a number ready to show; flag + country come from the phone-code lookup when it has loaded */
    public getPhone(
        num: string | null | undefined,
        cc: string | null | undefined,
        codes?: Map<string, UiInputAutosuggestOptionItemType> | null,
    ): BMProfilePhoneType | null {
        if (!num) return null;
        const code = GeoCountryPhoneCodeUtility.normalize(cc);
        const row = code ? codes?.get(code) : null;
        return {
            text: code ? `+${code} ${num}` : num,
            flag: row?.['flag'] || null,
            country: row?.['country'] || null,
        };
    }
}
