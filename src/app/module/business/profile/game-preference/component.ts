// file: src/app/module/business/profile/game-preference/component.ts
import { Component, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputFormComponent } from '@base/ui-input/form/component';
import { BM_PROFILE_GAME_PREFERENCE_PROVIDER } from './provider';
import { BMProfileGamePreferenceService } from './service';

@Component({
    selector: 'bm-profile-game-preference-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        NgTemplateOutlet,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        TranslocoModule,
        UiInputFormComponent,
    ],
    providers: [
        BM_PROFILE_GAME_PREFERENCE_PROVIDER,
    ],
})
export class BMProfileGamePreferenceComponent {
    public readonly service = inject(BMProfileGamePreferenceService);
}
