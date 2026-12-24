// file: src/app/base/ui-input/form/const.ts

/** Stricter than HTML5/Angular email(): requires a dot and a TLD of 2+ letters (user@domain.com, not user@domaincom). */
export const UI_INPUT_FORM_EMAIL_PATTERN =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
