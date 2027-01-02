// file: src/app/base/ui-input/file/advance/third-party-style.ts
// NEWCODE: uppy css, one entry per plugin used in service.ts. theme overrides stay global
import coreCss from '@uppy/core/css/style.min.css' with { loader: 'text' };
import dashboardCss from '@uppy/dashboard/css/style.min.css' with { loader: 'text' };
import imageEditorCss from '@uppy/image-editor/css/style.min.css' with { loader: 'text' };
import webcamCss from '@uppy/webcam/css/style.min.css' with { loader: 'text' };
import audioCss from '@uppy/audio/css/style.min.css' with { loader: 'text' };
import screenCaptureCss from '@uppy/screen-capture/css/style.min.css' with { loader: 'text' };
import dropTargetCss from '@uppy/drop-target/css/style.min.css' with { loader: 'text' };
import { LazyStyleType } from '@libs/web-page/lazy-style/type';

export const UPPY_STYLE: LazyStyleType = {
    id: 'bfw-uppy-style',
    css: [
        coreCss,
        dashboardCss,
        imageEditorCss,
        webcamCss,
        audioCss,
        screenCaptureCss,
        dropTargetCss,
    ].join(''),
};
