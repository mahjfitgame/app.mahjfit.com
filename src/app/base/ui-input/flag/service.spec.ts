import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';
import { UiInputFlagService } from '@base/ui-input/flag/service';
import { UiInputFlagState } from '@base/ui-input/flag/state';
import {
  UiInputFlagLabelType,
  UiInputFlagModeType,
  UiInputFlagValueType,
} from '@base/ui-input/flag/type';
import { DateTimeService } from '@libs/date-time/service';

describe('UiInputFlagService date/time mode', () => {
  const dateTime = {
    owlDateDisplayValue: vi.fn(() => 'date-display'),
    owlTimeDisplayValue: vi.fn(() => 'time-display'),
    owlDateTimeDisplayValue: vi.fn(() => 'datetime-display'),
    owlDateValue: vi.fn(() => null),
    owlTimeValue: vi.fn(() => null),
    owlDateTimeValue: vi.fn(() => null),
    owlDateChange: vi.fn((holder: { value: UiInputFlagValueType }) => {
      holder.value = 'date-value';
    }),
    owlTimeChange: vi.fn((holder: { value: UiInputFlagValueType }) => {
      holder.value = 'time-value';
    }),
    owlDateTimeChange: vi.fn((holder: { value: UiInputFlagValueType }) => {
      holder.value = 'datetime-value';
    }),
  };

  let state: UiInputFlagState;
  let service: UiInputFlagService;
  let value: ReturnType<typeof signal<UiInputFlagValueType>>;
  let mode: ReturnType<typeof signal<UiInputFlagModeType>>;
  let flagLabel: ReturnType<typeof signal<UiInputFlagLabelType | null>>;
  let clearable: ReturnType<typeof signal<boolean>>;
  let labelOnly: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        UiInputFlagState,
        UiInputFlagService,
        { provide: DateTimeService, useValue: dateTime },
      ],
    });

    state = TestBed.inject(UiInputFlagState);
    service = TestBed.inject(UiInputFlagService);
    value = signal<UiInputFlagValueType>(null);
    mode = signal<UiInputFlagModeType>(UiInputDatetimeModeEnum.DATETIME);
    flagLabel = signal<UiInputFlagLabelType | null>(null);
    clearable = signal(false);
    labelOnly = signal(false);

    state.bind({
      value,
      mode,
      flagLabel,
      clearable,
      labelOnly,
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('maps each mode to the matching picker and icon', () => {
    mode.set(UiInputDatetimeModeEnum.DATE);
    expect(state.modeConfig()).toEqual({ pickerType: 'calendar', triggerIcon: 'today' });

    mode.set(UiInputDatetimeModeEnum.TIME);
    expect(state.modeConfig()).toEqual({ pickerType: 'timer', triggerIcon: 'schedule' });

    mode.set(UiInputDatetimeModeEnum.DATETIME);
    expect(state.modeConfig()).toEqual({ pickerType: 'both', triggerIcon: 'calendar_clock' });
  });

  it('uses the configured display formatter for each mode', () => {
    mode.set(UiInputDatetimeModeEnum.DATE);
    expect(state.displayValue()).toBe('date-display');

    mode.set(UiInputDatetimeModeEnum.TIME);
    expect(state.displayValue()).toBe('time-display');

    mode.set(UiInputDatetimeModeEnum.DATETIME);
    expect(state.displayValue()).toBe('datetime-display');

    expect(dateTime.owlDateDisplayValue).toHaveBeenCalledOnce();
    expect(dateTime.owlTimeDisplayValue).toHaveBeenCalledOnce();
    expect(dateTime.owlDateTimeDisplayValue).toHaveBeenCalledOnce();
  });

  it('uses the configured value formatter for each mode', () => {
    const selected = new Date(2026, 8, 3, 12, 30, 45);

    mode.set(UiInputDatetimeModeEnum.DATE);
    service.onDateTimeChange(selected);
    expect(value()).toBe('date-value');

    mode.set(UiInputDatetimeModeEnum.TIME);
    service.onDateTimeChange(selected);
    expect(value()).toBe('time-value');

    mode.set(UiInputDatetimeModeEnum.DATETIME);
    service.onDateTimeChange(selected);
    expect(value()).toBe('datetime-value');

    expect(dateTime.owlDateChange).toHaveBeenCalledOnce();
    expect(dateTime.owlTimeChange).toHaveBeenCalledOnce();
    expect(dateTime.owlDateTimeChange).toHaveBeenCalledOnce();
  });

  it('uses the selected mode when the flag is switched on', () => {
    mode.set(UiInputDatetimeModeEnum.TIME);

    service.onToggle(true);

    expect(dateTime.owlTimeChange).toHaveBeenCalledOnce();
    expect(value()).toBe('time-value');
  });

  it('uses labels only for display and keeps raw flag values label-independent', () => {
    clearable.set(true);
    flagLabel.set({
      is_null: 'TEST.FLAG.IS_NULL',
      is_datetime: 'TEST.FLAG.IS_DATETIME',
    });

    value.set(null);
    expect(state.offValue()).toBeNull();
    expect(state.displayLabelKey()).toBe('TEST.FLAG.IS_NULL');

    value.set('');
    expect(state.clearedValue()).toBe('');
    expect(state.displayLabelKey()).toBe('TEST.FLAG.IS_DATETIME');

    flagLabel.set({
      is_null: 'TEST.FLAG.CHANGED_NULL',
      is_datetime: 'TEST.FLAG.CHANGED_DATETIME',
    });
    expect(value()).toBe('');
    expect(state.displayLabelKey()).toBe('TEST.FLAG.CHANGED_DATETIME');
  });

  it('emits null when switched off and an empty value when cleared', () => {
    clearable.set(true);
    flagLabel.set({
      is_null: 'TEST.FLAG.IS_NULL',
      is_datetime: 'TEST.FLAG.IS_DATETIME',
    });

    value.set('date-value');
    service.onToggle(false);
    expect(value()).toBeNull();

    value.set('date-value');
    service.onClear(new Event('click'));
    expect(value()).toBe('');
  });

  it('shows labels instead of the date-time in label-only mode', () => {
    labelOnly.set(true);

    value.set(null);
    expect(state.displayLabelKey()).toBe('GL.FIELD.FLAG.NOT_SET');

    service.onToggle(true);
    expect(value()).toBe('datetime-value');
    expect(state.displayLabelKey()).toBe('GL.FIELD.FLAG.SET');

    flagLabel.set({ is_null: '', is_datetime: 'TEST.FLAG.IS_DATETIME' });
    expect(state.displayLabelKey()).toBe('TEST.FLAG.IS_DATETIME');

    service.onToggle(false);
    expect(value()).toBeNull();
    expect(state.displayLabelKey()).toBe('GL.FIELD.FLAG.NOT_SET');
  });
});
