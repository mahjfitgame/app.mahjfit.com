// file: src/app/base/ui-input/range/state.ts
import { computed, Service, signal } from '@angular/core';
import { UiInputRangeConfigType } from '@base/ui-input/range/type';

@Service({ autoProvided: false })
export class UiInputRangeState {
    private readonly _config = signal<UiInputRangeConfigType | null>(null);
    public readonly config = this._config.asReadonly();

    public readonly renderFromValue = computed<number>(
        () => this.config()?.fromValue() ?? this.config()?.min() ?? 0,
    );

    public readonly renderToValue = computed<number>(
        () => this.config()?.toValue() ?? this.config()?.max() ?? 100,
    );

    public bind(config: UiInputRangeConfigType): void {
        this._config.set(config);
    }

    public setFromValue(value: number): void {
        this.config()?.fromValue.set(value);
    }

    public setToValue(value: number): void {
        this.config()?.toValue.set(value);
    }
}
