// file: src/app/base/ui-input/file/advance/state.ts
import { computed, inject, Service, signal } from '@angular/core';
import type { Body, Meta } from '@uppy/core';
import type { DashboardOptions } from '@uppy/dashboard';
import { I18nState } from '@base/internationalization/state';
import { ThemeState } from '@base/theme/state';
import { FileAdvanceType } from '@base/ui-input/file/type';
import { UiInputFileAdvanceConfigType } from '@base/ui-input/file/advance/type';
import {
    UI_INPUT_FILE_ADVANCE_DEFAULT,
    UI_INPUT_FILE_ADVANCE_LOCALE,
    UI_INPUT_FILE_ADVANCE_LOCALE_FALLBACK,
} from '@base/ui-input/file/advance/const';

/**
 * Every signal and computed of this control. Injected by service.ts, which is what
 * the component and the template talk to.
 *
 * Provided by the component -> one per rendered field, destroyed with it.
 */
@Service({ autoProvided: false })
export class UiInputFileAdvanceState {
    private readonly i18n = inject(I18nState);
    private readonly theme = inject(ThemeState);

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████

    /** the component's inputs, set once by bind() - a signal, so no computed caches a pre-bind null */
    private readonly _config = signal<UiInputFileAdvanceConfigType | null>(null);
    public readonly config = this._config.asReadonly();

    // ████ COMPUTED PROPERTIES █████████████████████████████████████████

    /** the union resolved once - nothing else branches on `true` */
    public readonly advance = computed<FileAdvanceType>(() => {
        const config = this.config()?.config() ?? true;
        return config === true || !config ? UI_INPUT_FILE_ADVANCE_DEFAULT : config;
    });

    public readonly value = computed(() => this.config()?.value() ?? null);

    /** a picked File/File[] - a persisted filename string is not one */
    public readonly hasPickedValue = computed<boolean>(() => {
        const value = this.value();
        return value instanceof File || (Array.isArray(value) && value.length > 0);
    });

    /**
     * Locale only - NO restrictions. Type/size/count/dimension come from the field's
     * `validation` and CrudValidation checks the form value, exactly as for the regular control.
     */
    public readonly uppyOptions = computed(() => ({
        locale: UI_INPUT_FILE_ADVANCE_LOCALE[this.i18n.lang()] ?? UI_INPUT_FILE_ADVANCE_LOCALE_FALLBACK,
    }));

    public readonly dashboardProps = computed<DashboardOptions<Meta, Body>>(() => ({
        inline: true,
        width: '100%',
        height: this.advance().height ?? 320,
        theme: this.theme.isDarkMode() ? 'dark' : 'light',
        disabled: this.config()?.disabled() ?? false,
        // CRUD's Save uploads - Uppy never does. ⚠ the two flags a future upload mode flips
        hideUploadButton: true,
        disableStatusBar: true,
        proudlyDisplayPoweredByUppy: false,
    }));

    // ████ SIGNAL METHODS ██████████████████████████████████████████████

    /** called once, from the component's constructor */
    public bind(config: UiInputFileAdvanceConfigType): void {
        this._config.set(config);
    }

    /** single = File, multiple = File[], empty = null - same contract as the regular control. Returns what it wrote. */
    public setValue(files: File[]): File | File[] | null {
        const multiple = this.config()?.multiple() ?? false;
        const next = files.length === 0 ? null : multiple ? files : files[0];

        this.config()?.value.set(next);
        return next;
    }
}
