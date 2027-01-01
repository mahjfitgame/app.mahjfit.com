// file: src/app/module/business/contact-us/component.ts
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { NotifyBannerComponent } from '@base/notify-banner/component'; // NEWCODE
import { UiInputFormComponent } from '@base/ui-input/form/component';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';
import { BMFaqRoute } from '@module/business/faq/route';
import { BMHowToPlayRoute } from '@module/business/how-to-play/route';
// NEWCODE: banner link targets
import { BMNewGameRoute } from '@module/business/new-game/route';
import { SignupRoute } from '@module/shared/preboarding/signup/route';
import { BM_CONTACT_US_PROVIDER } from '@module/business/contact-us/provider';
import { BMContactUsService } from '@module/business/contact-us/service';
// NEWCODE
import { CaptchaComponent } from '@libs/captcha/component';

@Component({
    selector: 'bm-contact-us-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        RouterLink,
        UiInputFormComponent,
        NotifyBannerComponent, // NEWCODE
        CaptchaComponent, // NEWCODE
    ],
    providers: [BM_CONTACT_US_PROVIDER],
    
})
export class BMContactUsComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
    // creating the service loads this page's translations
    protected readonly service = inject(BMContactUsService);
    protected readonly howToPlayUrl = BMHowToPlayRoute.absolutePath();
    protected readonly faqUrl = BMFaqRoute.absolutePath();
    // NEWCODE: banner link targets
    protected readonly newGameUrl = BMNewGameRoute.absolutePath();
    protected readonly signupUrl = SignupRoute.absolutePath();
}
