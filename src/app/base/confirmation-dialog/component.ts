import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
/* OLDCODE
import { TranslocoModule } from '@jsverse/transloco';
OLDCODE */
/* NEWCODE */
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
/* NEWCODE */
import { ConfirmationDialogDataType } from '@base/confirmation-dialog/type';

@Component({
    selector: 'confirmation-dialog-component',
    standalone: true,
    templateUrl: './template.html',
    imports: [
        TranslocoModule,
        MatButtonModule,
        MatDialogModule,
        MatIconModule,
        MatToolbarModule,
    ],
})
export class ConfirmationDialogComponent {
    public readonly data = inject<ConfirmationDialogDataType>(MAT_DIALOG_DATA);
    private readonly dialogRef = inject(
        MatDialogRef<ConfirmationDialogComponent, boolean>,
    );
    /* NEWCODE: only translate uppercase dot-separated i18n keys; keep plain text as-is */
    private readonly transloco = inject(TranslocoService);

    public translateText(keyOrText?: string): string {
        if (!keyOrText) return '';
        if (/^[A-Z0-9_]+(\.[A-Z0-9_]+)+$/.test(keyOrText)) {
            return this.transloco.translate(keyOrText, this.data.params);
        }
        return keyOrText;
    }
    /* NEWCODE */

    public close(confirmed: boolean): void {
        this.dialogRef.close(confirmed);
    }
}
