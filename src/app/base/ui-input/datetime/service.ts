import { inject, Service } from '@angular/core';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { UiInputDatetimeState } from '@base/ui-input/datetime/state';
import { UiInputDatetimeValueType } from '@base/ui-input/datetime/type';
import { DateTimeService } from '@libs/date-time/service';

@Service({ autoProvided: false })
export class UiInputDatetimeService {
    public readonly state = inject(UiInputDatetimeState);
    private readonly dateTime = inject(DateTimeService);

    public onDateTimeChange(value: unknown): void {
        if (this.state.isRange()) {
            const range = Array.isArray(value) ? value : [];

            this.state.setValue(
                this.formatValue(range[0] ?? null, UiInputDatetimeModeEnum.DATETIME),
            );
            this.state.setRangeEndValue(
                this.formatValue(range[1] ?? null, UiInputDatetimeModeEnum.DATETIME),
            );
            return;
        }

        const mode = this.state.config()?.mode() ?? UiInputDatetimeModeEnum.DATETIME;
        const scalarMode =
            mode === UiInputDatetimeModeEnum.DATETIME_RANGE
                ? UiInputDatetimeModeEnum.DATETIME
                : mode;

        this.state.setValue(this.formatValue(value, scalarMode));
    }

    public onClear(event: Event): void {
        event.stopPropagation();
        this.state.clear();
    }

    private formatValue(
        value: unknown,
        mode: Exclude<UiInputDatetimeModeEnum, UiInputDatetimeModeEnum.DATETIME_RANGE>,
    ): UiInputDatetimeValueType {
        const holder: { value: UiInputDatetimeValueType } = { value: null };
        const input = value instanceof Date || typeof value === 'string' ? value : null;

        switch (mode) {
            case UiInputDatetimeModeEnum.DATE:
                this.dateTime.owlDateChange(holder, input);
                break;
            case UiInputDatetimeModeEnum.TIME:
                this.dateTime.owlTimeChange(holder, input);
                break;
            default:
                this.dateTime.owlDateTimeChange(holder, input);
        }

        return holder.value;
    }
}
