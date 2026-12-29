// file: src/app/module/business/profile/overview/component.ts
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { BMProfileOverviewState } from '@module/business/profile/overview/state';

@Component({
    selector: 'bm-profile-overview-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    providers: [
        BMProfileOverviewState,
    ],
    imports: [
        RouterLink,
        MatIconModule,
        TranslocoModule,
    ],
})
export class BMProfileOverviewComponent {
    public readonly state = inject(BMProfileOverviewState);
}
