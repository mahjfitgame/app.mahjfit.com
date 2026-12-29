// file: src/app/module/business/faq/component.ts
import { Component, inject } from '@angular/core';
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
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
    protected readonly service = inject(BMFaqService);
}
