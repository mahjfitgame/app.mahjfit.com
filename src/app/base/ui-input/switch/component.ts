import { Component, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputSwitchService } from '@base/ui-input/switch/service';
import { UiInputSwitchState } from '@base/ui-input/switch/state';
import { UiInputSwitchOptionType, UiInputSwitchValueType } from '@base/ui-input/switch/type';

@Component({
  selector: 'ui-input-switch-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [
    FormsModule,
    TranslocoModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatIconModule,
  ],
  providers: [UiInputSwitchState, UiInputSwitchService],
})
export class UiInputSwitchComponent {
  public readonly service = inject(UiInputSwitchService);

  public readonly value = model<UiInputSwitchValueType>(null);
  public readonly dependentFieldValue = input<any>(null);
  public readonly option = input<UiInputSwitchOptionType | null>(null);

  public readonly onLabel = input<string>('GL.FIELD.SWITCH.ON');
  public readonly offLabel = input<string>('GL.FIELD.SWITCH.OFF');

  public readonly name = input<string>('');
  public readonly inputId = input<string>('');
  public readonly label = input<string>('');
  public readonly hint = input<string>('');
  public readonly error = input<string>('');
  public readonly iconPrepend = input<string>('');
  public readonly iconAppend = input<string>('');
  public readonly required = input<boolean>(false);
  public readonly disabled = input<boolean>(false);

  public readonly errorMatcher: ErrorStateMatcher = { isErrorState: () => !!this.error() };

  constructor() {
    this.service.state.bind({
      value: this.value,
      option: this.option,
    });
  }
}
