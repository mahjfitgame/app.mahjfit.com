// file: src/app/module/shared/geo/country-phone-code/utility.ts
import { inject, Service } from '@angular/core';
import {
    CountryPhoneCode,
    CountryPhoneCodeFindInputDto,
    CountryPhoneCodeFindOutputSelectionSchema,
} from '@bfw/api-sdk/graphql/endpoints/shared';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { UiInputTypeEnum } from '@base/ui-input/form/enum';
import type { UiInputAutosuggestType, UiInputInfoType, UiInputValueLoaderType } from '@base/ui-input/form/type';
import type { UiInputOptionLoaderType, UiInputOptionTemplateType } from '@base/ui-input/type';
import type { UiInputAutosuggestOptionItemType } from '@base/ui-input/autosuggest/type';

import type { GeoCountryPhoneCodeRecordType } from './type';

/**
 * The country-code picker for every *_cc field (user.primary_mobile_cc, whatsapp_cc, recovery_mobile_cc).
 * Key = the dial code TEXT without "+" ("91"), because that is what the user row stores.
 */
@Service()
export class GeoCountryPhoneCodeUtility {
    private readonly api = inject(BfwApiService);

    // ████ SELECTION ███████████████████████████████████████████████████
    public readonly selection = {
        id: true,
        phone_code: true,
        fr_country: { name: true, emoji: true },
    };

    // ████ FIELD ███████████████████████████████████████████████████████
    /** a ready ui-input field; a new object per call, because the form writes finfo.value / finfo.option */
    public field(label: string): UiInputInfoType {
        return {
            label,
            type: UiInputTypeEnum.AUTOSUGGEST,
            placeholder: 'GL.FIELD.PHONE_CODE.PLACEHOLDER',
            colspan: 4,
            value: null,
            default: null,
            option_loader: this.optionLoader,
            value_loader: this.valueLoader,
            autosuggest: { ...this.autosuggest },
            template: this.template,
        };
    }

    public readonly autosuggest: UiInputAutosuggestType = {
        min_length: 1,
        debounce: 300,
        require_selection: true,
        max_selection: 1,
        custom_value: false,
    };

    /** one row: flag · +code · country */
    public readonly template: UiInputOptionTemplateType = {
        option: (item: UiInputAutosuggestOptionItemType) => `
            <div class="tw:flex tw:w-full tw:items-center tw:gap-3">
                <span class="tw:w-6 tw:shrink-0 tw:text-center tw:text-lg tw:leading-none">${item['flag'] ?? ''}</span>
                <span class="tw:w-14 tw:shrink-0 tw:text-sm tw:font-medium tw:tabular-nums" dir="ltr">+${item['code'] ?? ''}</span>
                <span class="tw:min-w-0 tw:truncate tw:text-sm tw:opacity-70">${item['country'] ?? ''}</span>
            </div>`,
    };

    // ████ HELPER ██████████████████████████████████████████████████████
    /** "+91" / " 91 " → "91"; empty → null */
    public static normalize(code: unknown): string | null {
        if (code === null || code === undefined) return null;
        return String(code).trim().replace(/^\+/, '') || null;
    }

    // ████ LOADERS █████████████████████████████████████████████████████
    /** search by code ("+91", "91") or country name; this sdk has find only, and its where is AND-only */
    public readonly optionLoader: UiInputOptionLoaderType<Map<string, UiInputAutosuggestOptionItemType>> = async ({ query = '', abortSignal }) => {
        this.api.sdk.graphql.initialize(CountryPhoneCode);
        const text = GeoCountryPhoneCodeUtility.normalize(query) ?? '';
        const byCode = /^\d+$/.test(text);

        const selection: CountryPhoneCodeFindOutputSelectionSchema = { rows: this.selection };
        const filter: CountryPhoneCodeFindInputDto = {
            take: 20,
            where: [byCode
                ? { active: { nulls: true }, phone_code: { like: `${text}%` } }
                : { active: { nulls: true }, fr_country: [{ name: { like: `%${text}%` } }] }],
        };

        const http = await this.api.sdk.graphql.countryPhoneCode.find({ selection, filter, signal: abortSignal });
        return this.toOptions(http.data?.rows ?? []);
    };

    /** names saved codes: where phone_code into [...]; no active filter, a saved inactive code still needs its name */
    public readonly valueLoader: UiInputValueLoaderType = async (value: unknown) => {
        return Object.fromEntries(await this.findByCodes(Array.isArray(value) ? value : [value]));
    };

    /** code → option row (flag, country), also used to show saved numbers */
    public async findByCodes(codes: unknown[]): Promise<Map<string, UiInputAutosuggestOptionItemType>> {
        const keys = [...new Set(codes.map((code) => GeoCountryPhoneCodeUtility.normalize(code)).filter((code) => code !== null))] as string[];
        if (keys.length === 0) return new Map();
        this.api.sdk.graphql.initialize(CountryPhoneCode);

        const selection: CountryPhoneCodeFindOutputSelectionSchema = { rows: this.selection };
        const http = await this.api.sdk.graphql.countryPhoneCode.find({
            selection,
            filter: { where: [{ phone_code: { into: keys } }] },
        });
        return this.toOptions(http.data?.rows ?? []);
    }

    /** one option per dial code; shared codes ("1") keep the first country */
    private toOptions(records: GeoCountryPhoneCodeRecordType[]): Map<string, UiInputAutosuggestOptionItemType> {
        const out = new Map<string, UiInputAutosuggestOptionItemType>();
        for (const record of records) {
            const code = GeoCountryPhoneCodeUtility.normalize(record.phone_code);
            if (!code || out.has(code)) continue;
            const flag = record.fr_country?.emoji ?? '';
            out.set(code, {
                key: code,
                label: `${flag} +${code}`.trim(),
                code,
                flag,
                country: record.fr_country?.name ?? '',
            });
        }
        return out;
    }
}
