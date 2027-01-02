// file: src/app/base/ui-input/file/advance/component.ts
import { Component, inject, input, model, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { DashboardComponent } from '@uppy/angular';
import { FileAccessUrlType, FileAdvanceType, FileSlideshowType } from '@base/ui-input/file/type';
import { UiInputFileAdvanceService } from '@base/ui-input/file/advance/service';
import { UiInputFileAdvanceState } from '@base/ui-input/file/advance/state';
/* NEWCODE */
import { LazyStyleService } from '@libs/web-page/lazy-style/service';
import { UPPY_STYLE } from '@base/ui-input/file/advance/third-party-style';
/* NEWCODE */

@Component({
    selector: 'ui-input-file-advance-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        MatFormFieldModule,
        MatButtonModule,
        MatIconModule,
        DashboardComponent,
    ],
    providers: [
        // service injects state, so both are provided here and both die with the field
        UiInputFileAdvanceState,
        UiInputFileAdvanceService,
    ],
})
export class UiInputFileAdvanceComponent {
    /**
     * Same surface as UiInputFileRegularComponent, plus [config]. Only input()/model()/output()
     * live here; every computed is in state.ts, reached through bind().
     */
    public readonly service = inject(UiInputFileAdvanceService);

    // ████ VALUE █████████████████████████████████████████████████████████
    public readonly value = model<File | File[] | string | null>(null);
    public readonly dependentFieldValue = input<any>(null);

    // ████ FILE ██████████████████████████████████████████████████████████
    /** value becomes File[] and picks add up; single = File, a new pick replaces */
    public readonly multiple = input<boolean>(false);
    /** the field's `file.advance` - true or an options object */
    public readonly config = input<boolean | FileAdvanceType>(true);
    /** true draws an <img> preview for an existing/persisted value; false draws a download link */
    public readonly isImage = input<boolean>(false);
    /** the viewer's options - PRESENCE is the opt-in, same as the regular control */
    public readonly slideshow = input<FileSlideshowType | null>(null);
    /** the persisted file's access-url variants, when [value] is a filename string */
    public readonly fileValue = input<FileAccessUrlType | null>(null);
    /** shows a delete button next to the existing-file preview/link when true */
    public readonly canDeleteExisting = input<boolean>(false);
    public readonly uploadDelete = output<void>();

    // ████ CHROME ████████████████████████████████████████████████████████
    public readonly name = input<string>('');
    /** id for the field wrapper; falls back to name when omitted */
    public readonly inputId = input<string>('');
    public readonly label = input<string>('');
    public readonly hint = input<string>('');
    public readonly error = input<string>('');
    public readonly required = input<boolean>(false);
    public readonly disabled = input<boolean>(false);

    constructor() {
        // NEWCODE: third-party css arrives with the field
        inject(LazyStyleService).load(UPPY_STYLE);

        // signals, not values - inputs are not readable in the constructor
        this.service.state.bind({
            value: this.value,
            multiple: this.multiple,
            disabled: this.disabled,
            config: this.config,
        });
    }

    /** a server mutation - the host authorizes it (hasUploadDelete()) */
    public onUploadDeleteClick(event: Event): void {
        event.stopPropagation();
        this.uploadDelete.emit();
    }
    /** a local view - the field owns it, no output */
    public onSlideshowOpenClick(event: Event): void {
        event.stopPropagation();

        const url = this.fileValue();
        if (!url) return;

        this.service.openSlideshow(this.slideshow(), {
            src: url.direct || url.thumb,
            thumb: url.thumb || url.direct,
            alt: this.label(),
        });
    }
}
