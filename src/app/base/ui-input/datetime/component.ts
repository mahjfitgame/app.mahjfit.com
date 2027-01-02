import { Component, inject, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ScrollStrategy } from '@angular/cdk/overlay';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
    OwlDateTimeModule,
    OwlNativeDateTimeModule,
} from '@danielmoncada/angular-datetime-picker';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputDatetimeService } from '@base/ui-input/datetime/service';
import { UiInputDatetimeState } from '@base/ui-input/datetime/state';
import {
    UiInputDatetimeModeEnum,
    UiInputDatetimePickerModeEnum,
    UiInputDatetimeStartViewEnum,
} from '@base/ui-input/datetime/enum';
import {
    UiInputDatetimeEventType,
    UiInputDatetimeFilterType,
    UiInputDatetimeValueType,
} from '@base/ui-input/datetime/type';
import { provideDateTimeFormat } from '@libs/date-time/provider';
/* NEWCODE */
import { LazyStyleService } from '@libs/web-page/lazy-style/service';
import { DATETIME_PICKER_STYLE } from '@base/ui-input/datetime/third-party-style';
/* NEWCODE */

@Component({
    selector: 'ui-input-datetime-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        FormsModule,
        TranslocoModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatIconModule,
        OwlDateTimeModule,
        OwlNativeDateTimeModule,
    ],
    providers: [
        provideDateTimeFormat(),
        UiInputDatetimeState,
        UiInputDatetimeService,
    ],
})
export class UiInputDatetimeComponent {
    public readonly service = inject(UiInputDatetimeService);

    // value is the scalar value, or the first value when mode is datetime_range
    public readonly value = model<UiInputDatetimeValueType>(null);
    public readonly rangeEndValue = model<UiInputDatetimeValueType>(null);
    public readonly dependentFieldValue = input<any>(null);
    public readonly mode = input<UiInputDatetimeModeEnum>(UiInputDatetimeModeEnum.DATETIME);

    // input[owlDateTime]
    public readonly min = input<UiInputDatetimeValueType>(null);
    public readonly max = input<UiInputDatetimeValueType>(null);
    public readonly filter = input<UiInputDatetimeFilterType | null>(null);
    public readonly rangeSeparator = input<string>(' - ');
    public readonly readonlyInput = input<boolean>(true);

    // owl-date-time
    public readonly pickerMode = input<UiInputDatetimePickerModeEnum>(
        UiInputDatetimePickerModeEnum.POPUP,
    );
    public readonly startView = input<UiInputDatetimeStartViewEnum>(
        UiInputDatetimeStartViewEnum.MONTH,
    );
    public readonly startAt = input<UiInputDatetimeValueType>(null);
    public readonly endAt = input<UiInputDatetimeValueType>(null);
    public readonly showCalendarWeeks = input<boolean>(false);
    public readonly yearOnly = input<boolean>(false);
    public readonly multiyearOnly = input<boolean>(false);
    public readonly firstDayOfWeek = input<number>(0);
    public readonly hideOtherMonths = input<boolean>(false);
    public readonly hour12Timer = input<boolean>(true);
    public readonly showSecondsTimer = input<boolean>(true);
    public readonly stepHour = input<number>(1);
    public readonly stepMinute = input<number>(1);
    public readonly stepSecond = input<number>(1);
    public readonly opened = input<boolean>(false);
    public readonly backdropClass = input<string | string[]>([]);
    public readonly panelClass = input<string | string[]>([]);
    public readonly scrollStrategy = input<ScrollStrategy | undefined>(undefined);

    // Material field chrome
    public readonly name = input<string>('');
    public readonly inputId = input<string>('');
    public readonly label = input<string>('');
    public readonly placeholder = input<string>('');
    public readonly hint = input<string>('');
    public readonly error = input<string>('');
    public readonly iconPrepend = input<string>('');
    public readonly iconAppend = input<string>('');
    public readonly required = input<boolean>(false);
    public readonly disabled = input<boolean>(false);
    public readonly clearable = input<boolean>(true);

    // Owl events, forwarded so standalone and CRUD callers keep the full event surface
    public readonly dateTimeInput = output<UiInputDatetimeEventType>();
    public readonly dateTimeChange = output<UiInputDatetimeEventType>();
    public readonly beforePickerOpen = output<void>();
    public readonly afterPickerOpen = output<void>();
    public readonly afterPickerClosed = output<void>();
    public readonly yearSelected = output<Date>();
    public readonly monthSelected = output<Date>();
    public readonly dateSelected = output<Date>();

    public readonly errorMatcher: ErrorStateMatcher = { isErrorState: () => !!this.error() };

    constructor() {
        // NEWCODE: third-party css arrives with the field
        inject(LazyStyleService).load(DATETIME_PICKER_STYLE);

        this.service.state.bind({
            value: this.value,
            rangeEndValue: this.rangeEndValue,
            mode: this.mode,
            min: this.min,
            max: this.max,
            startAt: this.startAt,
            endAt: this.endAt,
        });
    }
}
