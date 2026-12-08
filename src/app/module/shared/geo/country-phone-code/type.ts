// file: src/app/module/shared/geo/country-phone-code/type.ts

/** one phone-code row as GeoCountryPhoneCodeUtility.selection selects it (also the shape of every fr_*_country_phone_code) */
export interface GeoCountryPhoneCodeRecordType {
    id?: number | null;
    phone_code?: string | null;
    fr_country?: {
        name?: string | null;
        emoji?: string | null;
    } | null;
}
