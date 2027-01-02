import { Component, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { OwlDateTimeModule, OwlNativeDateTimeModule } from '@danielmoncada/angular-datetime-picker';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputFlagService } from '@base/ui-input/flag/service';
import { UiInputFlagState } from '@base/ui-input/flag/state';
import {
  UiInputFlagLabelType,
  UiInputFlagModeType,
  UiInputFlagValueType,
} from '@base/ui-input/flag/type';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { provideDateTimeFormat } from '@libs/date-time/provider';
/* NEWCODE */
import { LazyStyleService } from '@libs/web-page/lazy-style/service';
import { DATETIME_PICKER_STYLE } from '@base/ui-input/datetime/third-party-style';
/* NEWCODE */

@Component({
  selector: 'ui-input-flag-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [
    FormsModule,
    TranslocoModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule,
    OwlDateTimeModule,
    OwlNativeDateTimeModule,
  ],
  providers: [provideDateTimeFormat(), UiInputFlagState, UiInputFlagService],
})
export class UiInputFlagComponent {
  public readonly service = inject(UiInputFlagService);

  public readonly value = model<UiInputFlagValueType>(null);
  public readonly dependentFieldValue = input<any>(null);
  public readonly mode = input<UiInputFlagModeType>(UiInputDatetimeModeEnum.DATETIME);
  public readonly flagLabel = input<UiInputFlagLabelType | null>(null);
  public readonly min = input<UiInputFlagValueType>(null);
  public readonly max = input<UiInputFlagValueType>(null);

  public readonly name = input<string>('');
  public readonly inputId = input<string>('');
  public readonly label = input<string>('');
  public readonly hint = input<string>('');
  public readonly error = input<string>('');
  public readonly iconPrepend = input<string>('');
  public readonly iconAppend = input<string>('');
  public readonly required = input<boolean>(false);
  public readonly disabled = input<boolean>(false);
  public readonly clearable = input<boolean>(false);
  public readonly labelOnly = input<boolean>(false);

  public readonly errorMatcher: ErrorStateMatcher = { isErrorState: () => !!this.error() };

  constructor() {
    // NEWCODE: third-party css arrives with the field
    inject(LazyStyleService).load(DATETIME_PICKER_STYLE);

    this.service.state.bind({
      value: this.value,
      mode: this.mode,
      flagLabel: this.flagLabel,
      clearable: this.clearable,
      labelOnly: this.labelOnly,
    });
  }
}
