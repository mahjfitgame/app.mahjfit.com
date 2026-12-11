// file: src/app/module/business/how-to-play/component.ts
import { Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BMHomeRoute } from '@module/business/home/route';

@Component({
    selector: 'bm-how-to-play-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
    ],
})
export class BMHowToPlayComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly backUrl = BMHomeRoute.absolutePath();
}
