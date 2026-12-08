// file: src/app/base/ui-input/form/utility.ts
import { Service } from '@angular/core';
import type { UiInputObjType } from './type';

@Service()
export class UiInputFormUtility {
    public isNil(value: unknown): value is null | undefined {
        return value === null || value === undefined;
    }

    public isBlankValue(value: unknown): boolean {
        return this.isNil(value) || value === '';
    }

    public isValidationEmpty(value: unknown): boolean {
        return (
            this.isBlankValue(value) ||
            (Array.isArray(value) && value.length === 0)
        );
    }

    public toStringValue(value: unknown): string {
        return this.isNil(value) ? '' : String(value);
    }

    public toFiniteNumber(value: unknown): number | null {
        if (this.isBlankValue(value)) {
            return null;
        }

        if (typeof value === 'number') {
            return Number.isFinite(value) ? value : null;
        }

        const valueText = String(value).trim();

        if (!valueText) {
            return null;
        }

        const normalized = Number(valueText);

        return Number.isFinite(normalized) ? normalized : null;
    }

    public toValidDate(value: unknown): Date | null {
        if (this.isBlankValue(value)) {
            return null;
        }

        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? null : value;
        }

        const normalized = new Date(value as string | number);

        return Number.isNaN(normalized.getTime()) ? null : normalized;
    }

    public normalizeTimeString(value: unknown): string | null {
        if (this.isBlankValue(value)) {
            return null;
        }

        if (value instanceof Date && !Number.isNaN(value.getTime())) {
            const hh = String(value.getHours()).padStart(2, '0');
            const mm = String(value.getMinutes()).padStart(2, '0');
            const ss = String(value.getSeconds()).padStart(2, '0');

            return `${hh}:${mm}:${ss}`;
        }

        const normalized = String(value).trim();

        if (!normalized) {
            return null;
        }

        const parts = normalized.split(':');

        if (parts.length < 2 || parts.length > 3) {
            return normalized;
        }

        const hh = parts[0]?.padStart(2, '0');
        const mm = parts[1]?.padStart(2, '0');
        const ss = parts[2] != null ? parts[2].padStart(2, '0') : null;

        return ss == null ? `${hh}:${mm}` : `${hh}:${mm}:${ss}`;
    }

    public toArrayValue(value: unknown): any[] {
        if (Array.isArray(value)) {
            return value;
        }

        if (this.isBlankValue(value)) {
            return [];
        }

        if (typeof value !== 'string') {
            return [value];
        }

        const normalized = value.trim();

        if (!normalized) {
            return [];
        }

        if (normalized.startsWith('[') && normalized.endsWith(']')) {
            try {
                const parsed = JSON.parse(normalized);

                return Array.isArray(parsed) ? parsed : [parsed];
            } catch {
                // Invalid JSON-shaped input falls back to the same CSV handling as any other string.
            }
        }

        return normalized
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item !== '');
    }

    public toJsonValue(value: unknown): unknown {
        if (this.isBlankValue(value)) {
            return null;
        }

        if (typeof value === 'object') {
            return value;
        }

        if (typeof value !== 'string') {
            return value;
        }

        const normalized = value.trim();

        if (!normalized) {
            return null;
        }

        try {
            return JSON.parse(normalized);
        } catch {
            return normalized;
        }
    }

    public getByPath(value: unknown, path?: string): unknown {
        if (!path) {
            return undefined;
        }

        return path
            .split('.')
            .reduce<any>((current, key) => current?.[key], value);
    }

    public escapeHtml(value: unknown): string {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    public isOptionGroup(options: any): boolean {
        if (!options || Array.isArray(options) || typeof options !== 'object') {
            return false;
        }

        const first = Object.values(options)[0] as any;

        return (
            !!first &&
            typeof first === 'object' &&
            !Array.isArray(first) &&
            'option' in first
        );
    }

    public isSwitchOptionType(
        option?: any,
    ): option is Record<string, string | number | boolean> & {
        on: string | number | boolean;
        off: string | number | boolean;
    } {
        if (!option || Array.isArray(option) || typeof option !== 'object') {
            return false;
        }

        return (
            Object.prototype.hasOwnProperty.call(option, 'on') &&
            Object.prototype.hasOwnProperty.call(option, 'off')
        );
    }

    public resolveOption(
        option?: any,
    ): any {
        return typeof option === 'function' ? (option as () => any)() : option;
    }

    public flatOption(source?: any): Record<string, any> {
        const options: any = this.resolveOption(source);

        if (!this.isOptionGroup(options)) {
            return options ?? {};
        }

        return Object.values(options).reduce<Record<string, any>>(
            (flat, group: any) => Object.assign(flat, group?.option ?? {}),
            {},
        );
    }

    public getOptionValues(
        source?: any,
    ): Array<string | number | boolean> {
        const option = this.resolveOption(source);

        if (Array.isArray(option)) {
            return option.map((value) => this.parseKey(value));
        }

        if (!option || typeof option !== 'object') {
            return [];
        }

        return Object.keys(this.flatOption(option)).map((key) =>
            this.parseKey(key),
        );
    }

    public hasOptionValue(
        source: any,
        value: unknown,
    ): boolean {
        if (this.isNil(value)) {
            return false;
        }

        const normalizedValue = this.normalizeOptionValue(value);

        return this.getOptionValues(source).some((optionValue) =>
            Object.is(optionValue, normalizedValue),
        );
    }

    public getFirstOptionValue(
        source?: any,
    ): string | number | boolean | null {
        return this.getOptionValues(source)[0] ?? null;
    }

    public parseKey(
        key: string | number | symbol | boolean,
    ): string | number | boolean {
        const keyStr = String(key);

        if (keyStr === 'true') return true;
        if (keyStr === 'false') return false;
        if (!isNaN(Number(keyStr)) && keyStr.trim() !== '') return Number(keyStr);
        return keyStr;
    }

    public normalizeOptionValue(value: unknown): unknown {
        if (
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'boolean'
        ) {
            return this.parseKey(value);
        }

        return value;
    }

    /** Builds plain initial form model from field declarations and default overrides. */
    public buildModel(
        uiInputObj: UiInputObjType,
        defaults?: Record<string, any>,
    ): Record<string, any> {
        const model: Record<string, any> = {};
        for (const [key, finfo] of Object.entries(uiInputObj)) {
            if (finfo.type === 'none') continue;
            model[key] = defaults?.[key] !== undefined
                ? defaults[key]
                : finfo.default !== undefined
                    ? finfo.default
                    : finfo.value !== undefined
                        ? finfo.value
                        : null;
        }
        return model;
    }
}
