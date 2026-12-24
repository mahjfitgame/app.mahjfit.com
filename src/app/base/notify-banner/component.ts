// file: src/app/base/notify-banner/component.ts
import { Component, computed, inject, input } from '@angular/core'; // NEWCODE: computed, input
import { NotifyBannerService } from '@base/notify-banner/service';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { NgClass } from '@angular/common';

@Component({
  selector: 'notify-banner-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrls: ['./style.scss'],
  imports: [MatIconModule, MatButtonModule, NgClass],
})
export class NotifyBannerComponent {
  protected service = inject(NotifyBannerService);

  // NEWCODE: banners only show alerts of their own scope (default: the unscoped page alerts)
  public readonly scope = input<string | undefined>(undefined);
  protected readonly alerts = computed(() =>
    (this.service.state.alert() ?? []).filter((alert) => alert.scope === this.scope()),
  );
  // NEWCODE
}
