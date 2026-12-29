// file: src/app/module/business/profile/account/component.ts
import { Component, inject } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule } from '@jsverse/transloco';
import { UiInputFormComponent } from '@base/ui-input/form/component';
import { BM_PROFILE_ACCOUNT_PROVIDER } from './provider';
import { BMProfileAccountService } from './service';

@Component({
    selector: 'bm-profile-account-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        DatePipe,
        NgTemplateOutlet,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslocoModule,
        UiInputFormComponent,
    ],
    providers: [
        BM_PROFILE_ACCOUNT_PROVIDER,
    ],
})
export class BMProfileAccountComponent {
    public readonly service = inject(BMProfileAccountService);
}
