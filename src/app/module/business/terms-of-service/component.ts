// file: src/app/module/business/terms-of-service/component.ts
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';
import { BM_TERMS_OF_SERVICE_PROVIDER } from '@module/business/terms-of-service/provider';
import { BMTermsOfServiceService } from '@module/business/terms-of-service/service';

@Component({
    selector: 'bm-terms-of-service-component',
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
    providers: [BM_TERMS_OF_SERVICE_PROVIDER],
})
export class BMTermsOfServiceComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
    protected readonly service = inject(BMTermsOfServiceService);
}
