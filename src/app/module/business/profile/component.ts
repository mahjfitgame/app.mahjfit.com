// file: src/app/module/business/profile/component.ts
import { Component, inject } from '@angular/core';
import { DatePipe, NgComponentOutlet } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule } from '@jsverse/transloco';
import { OpenHeaderSlotComponent } from '@area/open/header-slot/component';
import { BM_PROFILE_PROVIDER } from './provider';
import { BMProfileService } from './service';

@Component({
    selector: 'bm-profile-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        DatePipe,
        NgComponentOutlet,
        RouterLink,
        RouterOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslocoModule,
        OpenHeaderSlotComponent,
    ],
    providers: [
        BM_PROFILE_PROVIDER,
    ],
})
export class BMProfileComponent {
    protected readonly service = inject(BMProfileService);
}
