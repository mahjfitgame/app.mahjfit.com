// file: src/app/area/open/header-slot/component.ts
import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CdkPortal } from '@angular/cdk/portal';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { OpenAreaLayoutDirective } from '@area/open/directive';
import { OpenAreaLayoutStateRuntimeEnum } from '@area/open/enum';

/** back button + title for the open header START / CENTER slots (mdAndDown) */
@Component({
    selector: 'open-header-slot-component',
    standalone: true,
    templateUrl: './template.html',
    imports: [
        CdkPortal,
        MatButtonModule,
        MatIconModule,
        TranslocoModule,
        OpenAreaLayoutDirective,
    ],
})
export class OpenHeaderSlotComponent {
    /** i18n key. empty = logo stays */
    public readonly title = input<string | null>(null);
    /** exact back url, set by each page (never history) */
    public readonly backUrl = input.required<string>();

    protected readonly OpenAreaLayoutStateRuntimeEnum = OpenAreaLayoutStateRuntimeEnum;

    private readonly router = inject(Router);

    public back(): void {
        this.router.navigateByUrl(this.backUrl());
    }
}
