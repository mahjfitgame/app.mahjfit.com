// file: src/app/module/shared/http-status/service-unavailable/component.ts

import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
/* NEWCODE */
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { I18nService } from '@base/internationalization/service';
/* NEWCODE */
import { HttpStatusServiceUnavailableService } from './service';
import { HTTP_STATUS_SERVICE_UNAVAILABLE_PROVIDER } from './provider';

@Component({
    selector: 'service-unavailable-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        RouterModule,
        TranslocoModule,
        MatButtonModule,
        MatIconModule,
    ],
    providers: [
        HTTP_STATUS_SERVICE_UNAVAILABLE_PROVIDER,
    ],
})
export class HttpStatusServiceUnavailableComponent implements OnInit {
    protected readonly service = inject(HttpStatusServiceUnavailableService);

    /* NEWCODE */
    private readonly i18n = inject(I18nService);

    /** true once the module bundle is in: until then translate returns the key itself */
    protected readonly translationReady = toSignal(
        this.i18n.selectTranslate('HTTP_STATUS_UNDER_MAINTENANCE.MODULE.TITLE').pipe(
            map((value) => value !== 'HTTP_STATUS_UNDER_MAINTENANCE.MODULE.TITLE'),
        ),
        { initialValue: false },
    );
    /* NEWCODE */

    public ngOnInit(): void {}
}
