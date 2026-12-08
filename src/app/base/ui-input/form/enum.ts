// file: src/app/base/ui-input/form/enum.ts
import { UiInputDatetimeModeEnum } from '@base/ui-input/datetime/enum';

export enum UiInputTypeEnum {
    NONE = 'none',
    HIDDEN = 'hidden',
    TEXT = 'text',
    TEXTAREA = 'textarea', // text with multiple line
    SELECT = 'select', // used when field holds id of another data
    MULTISELECT = 'multiselect', // used when field holds id of another data
    BUTTON_SELECT = 'button_select',
    BUTTON_MULTISELECT = 'button_multiselect',
    AUTOSUGGEST = 'autosuggest', // select whose options come from a resource() the module owns
    MULTISELECTAUTOSUGGEST = 'multiselectautosuggest', // autosuggest holding MANY keys - value is an array
    RADIO = 'radio', // used when field holds id of another data
    CHECKBOX = 'checkbox', // used when field holds multiple value of another data
    NUMBER = 'number',
    FLAG = 'flag', // used when field holds 2 types of values: null or date time
    SWITCH = 'switch',
    DATE = UiInputDatetimeModeEnum.DATE,
    TIME = UiInputDatetimeModeEnum.TIME,
    DATETIME = UiInputDatetimeModeEnum.DATETIME,
    DATETIME_RANGE = UiInputDatetimeModeEnum.DATETIME_RANGE, // two datetimes (from / to) in one picker, stored in two fields
    PASSWORD = 'password', // text with password
    EMAIL = 'email', // text with email format
    URL = 'url', // text with http:// or https://
    TEL = 'tel', // numeric phone number
    SLIDER = 'slider', // number from given min to max range
    RANGE = 'range', // two numbers (from / to) on one slider, stored in two fields
    FILE = 'file',
    COLOR = 'color', // value is a 7-character string representing a lowercase 6-digit hexadecimal color value
    HTML = 'html',
    ARRAY = 'array',
    JSON = 'json',
}

export enum UiInputValidationEnum {
    REQUIRED = 'required',
    MIN_LENGTH = 'min_length',
    MAX_LENGTH = 'max_length',
    MIN = 'min',
    MAX = 'max',
    PATTERN = 'pattern',
    EMAIL = 'email',
    DATE = 'date',
    TIME = 'time',
    DATETIME = 'datetime',
    URL = 'url',
    MATCH_FIELD = 'match_field',
    COLOR = 'color',
    DIGIT = 'digit', // whole numbers only
    DECIMAL = 'decimal', // allows floating point
    TEXT = 'text',
    FILE_EXTENSION = 'file_extension', // for file type, validate file extension
    FILE_SIZE = 'file_size', // for file type, validate max file size in bytes
    MEDIA_DIMENSION = 'media_dimension', // for file type, validate an image/video's pixel width/height
    MAX_FILES = 'max_files', // for file type with file.multiple, validate max number of picked files
    OPTION_RANGE = 'option_range', // validate if value is in range of options
    FN = 'fn', // custom function validation
}
