// file: src/app/module/business/cookie-policy/component.ts
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';
import { BM_COOKIE_POLICY_PROVIDER } from '@module/business/cookie-policy/provider';
import { BMCookiePolicyService } from '@module/business/cookie-policy/service';

@Component({
    selector: 'bm-cookie-policy-component',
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
    providers: [BM_COOKIE_POLICY_PROVIDER],
})
export class BMCookiePolicyComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
    protected readonly service = inject(BMCookiePolicyService);
}
