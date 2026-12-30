// file: src/app/module/business/faq/component.ts
/* OLDCODE
import { Component, inject } from '@angular/core';
OLDCODE */
/* NEWCODE */
import { Component, inject, input } from '@angular/core';
/* NEWCODE */
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';
import { BM_FAQ_PROVIDER } from '@module/business/faq/provider';
import { BMFaqService } from '@module/business/faq/service';

@Component({
    selector: 'bm-faq-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
        MatButtonModule,
        MatIconModule,
        RouterLink,
    ],
    providers: [BM_FAQ_PROVIDER],
})
export class BMFaqComponent {
    /* NEWCODE: Hide header slot and Contact Us CTA when rendered inside a dialog popup */
    public readonly inDialog = input<boolean>(false);
    /* NEWCODE */
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
    protected readonly service = inject(BMFaqService);
}
