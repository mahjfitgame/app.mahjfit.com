// file: src/app/module/business/home/component.ts
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule } from '@jsverse/transloco';
import { BMHomeService } from './service';
import { BM_HOME_PROVIDER } from './provider';

@Component({
    selector: 'bm-home-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        NgTemplateOutlet,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        TranslocoModule,
    ],
    providers: [
        BM_HOME_PROVIDER,
    ],
})
export class BMHomeComponent {
    protected readonly service = inject(BMHomeService);
}
