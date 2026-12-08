// file: src/app/base/ui-input/file/advance/service.ts
import { DestroyRef, effect, ElementRef, inject, Service } from '@angular/core';
import { Uppy, type Body, type Meta } from '@uppy/core';
import Audio from '@uppy/audio';
import Compressor from '@uppy/compressor';
import DropTarget from '@uppy/drop-target';
import ImageEditor from '@uppy/image-editor';
import ScreenCapture from '@uppy/screen-capture';
import Webcam from '@uppy/webcam';
import { LogService } from '@libs/log/service';
import { ImageSlideshowDialog } from '@base/image-slideshow/dialog';
import { ImageSlideshowItemType } from '@base/image-slideshow/type';
import { FileAdvanceType, FileSlideshowType } from '@base/ui-input/file/type';
import { UiInputFileAdvanceState } from '@base/ui-input/file/advance/state';
import { UiInputFileAdvanceUppyType } from '@base/ui-input/file/advance/type';

/**
 * Uppy is the PICKER: it writes File | File[] into the field value, and CRUD's Save uploads it.
 * state.ts is injected here and reached as service.state.* from the markup.
 */
@Service({ autoProvided: false })
export class UiInputFileAdvanceService {

    // ████ DEPENDENCIES ██████████████████████████████████████████████████

    public readonly state = inject(UiInputFileAdvanceState);
    public readonly log = inject(LogService);
    private readonly imageSlideshowDialog = inject(ImageSlideshowDialog);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    // built bare - inputs are not readable yet; the effects below apply them
    public readonly uppy: UiInputFileAdvanceUppyType = new Uppy<Meta, Body>({ autoProceed: false });

    /** one File per Blob, so a re-sync hands CRUD the SAME objects (MEDIA_DIMENSION keys its decode on identity) */
    private readonly wrappedFile = new WeakMap<Blob, File>();

    /** the value this control last wrote - tells our own writes apart from CRUD's (reset / save / upload-delete) */
    private lastWritten: File | File[] | null = null;

    constructor() {
        effect(() => this.uppy.setOptions(this.state.uppyOptions()));
        effect(() => this.usePlugins(this.state.advance()));

        // CRUD reset / save / upload-delete empty the dashboard too (clear() emits nothing).
        // ⚠ only on an EXTERNAL write: our own null (files still compressing) must not wipe them
        effect(() => {
            const value = this.state.value();
            if (value !== this.lastWritten && !this.state.hasPickedValue()) this.uppy.clear();
        });

        this.uppy.on('files-added', (files) => this.onFilesAdded(files.map((file) => file.id)));
        this.uppy.on('file-removed', () => this.syncValue());
        this.uppy.on('file-editor:complete', () => this.syncValue());

        // clear() first: destroy() -> cancelAll() emits file-removed, which would null the CRUD value
        inject(DestroyRef).onDestroy(() => {
            this.uppy.clear();
            this.uppy.destroy();
        });
    }

    // ████ UPPY ██████████████████████████████████████████████████████████

    /** Add-only, since a field's config is static. Dashboard auto-mounts each one on 'plugin-added'. */
    private usePlugins(config: FileAdvanceType): void {
        if (config.image_editor && !this.uppy.getPlugin('ImageEditor')) this.uppy.use(ImageEditor);
        if (config.webcam && !this.uppy.getPlugin('Webcam')) this.uppy.use(Webcam);
        if (config.audio && !this.uppy.getPlugin('Audio')) this.uppy.use(Audio);
        if (config.screen_capture && !this.uppy.getPlugin('ScreenCapture')) this.uppy.use(ScreenCapture);
        if (config.compressor && !this.uppy.getPlugin('Compressor')) this.uppy.use(Compressor);
        if (config.drop_target && !this.uppy.getPlugin('DropTarget')) {
            const el = this.host.nativeElement;
            this.uppy.use(DropTarget, { target: el.closest<HTMLElement>('.mat-mdc-dialog-surface') ?? el });
        }
    }

    /**
     * Single field: a new pick REPLACES, same as the regular control's `files[0]` - the earlier
     * file and any extras in the same drop are removed. Multiple field: picks add up.
     */
    private onFilesAdded(ids: string[]): void {
        // Uppy emits files-added with [] when a whole pick is rejected (e.g. a duplicate) - keep what is there
        if (ids.length === 0) return;

        if (this.state.config()?.multiple()) {
            void this.compressThenSync(ids);
            return;
        }

        // compress FIRST: it flags the kept file as preprocessing synchronously,
        // so the removals below never sync the uncompressed original
        const keep = ids[0];
        void this.compressThenSync([keep]);

        this.uppy.getFiles()
            .filter((file) => file.id !== keep)
            .forEach((file) => this.uppy.removeFile(file.id));
    }

    /** sync AFTER compressing, so Save can never send the uncompressed originals */
    private async compressThenSync(ids: string[]): Promise<void> {
        // webcam photos are a nameless Blob, and compressorjs names its output from data.name -
        // without this the photo comes back as "undefined" with no extension and fails FILE_EXTENSION
        for (const id of ids) {
            const file = this.uppy.getFile(id);
            if (file?.data instanceof Blob && !(file.data instanceof File)) {
                this.uppy.setFileState(id, { data: this.toFile(file.data, file.name, file.type) });
            }
        }

        try {
            await this.uppy.getPlugin('Compressor')?.prepareUpload(ids);
        } catch (error: unknown) {
            this.log.error('[UPPY COMPRESS FAILED]', error);
        }

        // reset / close during compression already cleared them - syncing now would overwrite CRUD's value
        if (ids.some((id) => this.uppy.getFile(id))) this.syncValue();
    }

    /**
     * edit/compress leave a Blob - wrap it, or changedUploadFileFields() sees no File.
     * ⚠ skips files still compressing (progress.preprocess), or Save could send the original.
     */
    private syncValue(): void {
        const files = this.uppy.getFiles()
            .filter((file) => file.data instanceof Blob && !file.progress.preprocess)
            .map((file) => this.toFile(file.data as Blob, file.name, file.type));

        this.lastWritten = this.state.setValue(files);
    }
    private toFile(data: Blob, name: string, type: string): File {
        if (data instanceof File) return data;

        let file = this.wrappedFile.get(data);
        if (!file) {
            file = new File([data], name, { type });
            this.wrappedFile.set(data, file);
        }

        return file;
    }

    // ████ SLIDESHOW █████████████████████████████████████████████████████

    /**
     * Same one-item opener as UiInputFileRegularService.openSlideshow().
     * ⚠ .catch() and not void: open() awaits an import() of the slideshow chunk.
     */
    public openSlideshow(config: FileSlideshowType | null, item: ImageSlideshowItemType): void {
        if (!config || !item.src) return;

        this.imageSlideshowDialog
            .open({ items: [item], size: config.size, showPrint: config.print })
            .catch((error) => this.log.error('image slideshow open failed', error));
    }
}
