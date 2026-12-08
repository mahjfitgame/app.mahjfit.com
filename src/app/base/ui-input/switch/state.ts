import { computed, Service, signal } from '@angular/core';
import { UiInputSwitchConfigType, UiInputSwitchValueType } from '@base/ui-input/switch/type';

@Service({ autoProvided: false })
export class UiInputSwitchState {
  private readonly _config = signal<UiInputSwitchConfigType | null>(null);
  public readonly config = this._config.asReadonly();

  public readonly onValue = computed<UiInputSwitchValueType>(
    () => this.config()?.option()?.on ?? true,
  );

  public readonly offValue = computed<UiInputSwitchValueType>(
    () => this.config()?.option()?.off ?? false,
  );

  /** A missing value renders in the off position, matching the former CRUD template. */
  public readonly checked = computed<boolean>(
    () => (this.config()?.value() ?? this.offValue()) === this.onValue(),
  );

  public bind(config: UiInputSwitchConfigType): void {
    this._config.set(config);
  }

  public setChecked(checked: boolean): void {
    this.config()?.value.set(checked ? this.onValue() : this.offValue());
  }
}
