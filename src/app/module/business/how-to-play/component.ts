// file: src/app/module/business/how-to-play/component.ts
/* OLDCODE
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BM_HOW_TO_PLAY_PROVIDER } from './provider';
import { BMHowToPlayService } from './service';

@Component({
    selector: 'bm-how-to-play-component',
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
    providers: [BM_HOW_TO_PLAY_PROVIDER],
})
export class BMHowToPlayComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly service = inject(BMHowToPlayService);
}
OLDCODE */
/* NEWCODE */
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OPEN_AREA_UI } from '@area/open/const';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import * as HOW_TO_PLAY from './const';
import { BM_HOW_TO_PLAY_PROVIDER } from './provider';
import { BMHowToPlayService } from './service';

@Component({
    selector: 'bm-how-to-play-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        TranslocoModule,
        OpenHeaderSlotComponent,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatSlideToggleModule,
        RouterLink,
    ],
    providers: [BM_HOW_TO_PLAY_PROVIDER],
})
export class BMHowToPlayComponent {
    protected readonly openUi = OPEN_AREA_UI;
    protected readonly service = inject(BMHowToPlayService);
    protected readonly guide = HOW_TO_PLAY;
}
/* NEWCODE */
