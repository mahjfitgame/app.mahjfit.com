// file: src/app/base/cookie-consent/component.ts
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { CookieConsentService } from '@base/cookie-consent/service';

/** the "we use cookies" banner. mounted once in app.template.html */
@Component({
  selector: 'cookie-consent-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoModule],
})
export class CookieConsentComponent {
  protected readonly service = inject(CookieConsentService);
}
