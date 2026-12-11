// file: src/app/module/business/new-game/component.ts
import { KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslocoModule } from '@jsverse/transloco';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BM_NEW_GAME_PROVIDER } from './provider';
import { BMNewGameService } from './service';

@Component({
    selector: 'bm-new-game-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        NgTemplateOutlet,
        KeyValuePipe,
        FormField,
        MatButtonModule,
        MatButtonToggleModule,
        MatFormFieldModule,
        MatIconModule,
        MatRadioModule,
        MatSelectModule,
        MatSlideToggleModule,
        TranslocoModule,
        OpenHeaderSlotComponent,
    ],
    providers: [
        BM_NEW_GAME_PROVIDER,
    ],
})
export class BMNewGameComponent {
    protected readonly service = inject(BMNewGameService);
}
