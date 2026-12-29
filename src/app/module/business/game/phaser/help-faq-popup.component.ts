/* NEWCODE: Reuse the real BMFaqComponent inside Angular Material MatDialog */
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { MatDialogRef } from "@angular/material/dialog";
import { BMFaqComponent } from "@module/business/faq/component";

@Component({
  selector: "app-help-faq-popup",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BMFaqComponent],
  template: `
    <div
      class="tw:flex tw:h-full tw:w-full tw:flex-col tw:overflow-hidden tw:bg-surface tw:text-on-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Help and FAQ">

      <!-- Sticky dialog header bar with close button -->
      <div class="bfw-brand-gradient-bar tw:flex tw:shrink-0 tw:items-center tw:justify-between tw:px-5 tw:pb-3 tw:pt-[max(0.75rem,env(safe-area-inset-top))] tw:text-on-primary">
        <div class="tw:flex tw:items-center tw:gap-2">
          <span class="material-symbols-rounded tw:text-[22px]! tw:leading-none!" aria-hidden="true">help_outline</span>
          <h2 class="tw:m-0 tw:text-base tw:font-bold tw:tracking-tight">Help &amp; FAQ</h2>
        </div>
        <button
          type="button"
          aria-label="Close FAQ dialog"
          class="tw:flex tw:size-9 tw:cursor-pointer tw:items-center tw:justify-center tw:rounded-full tw:border-0 tw:bg-white/15 tw:text-on-primary tw:transition-colors tw:hover:bg-white/25 tw:active:bg-white/30 tw:touch-manipulation"
          (click)="close()">
          <span class="material-symbols-rounded tw:text-[20px]! tw:leading-none!" aria-hidden="true">close</span>
        </button>
      </div>

      <!-- Real FAQ module content (Contact Us CTA & page header slot hidden) -->
      <div class="tw:flex-1 tw:min-h-0 tw:overflow-y-auto tw:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <bm-faq-component [inDialog]="true" />
      </div>
    </div>
  `,
})
export class HelpFaqPopupComponent {
  private readonly dialogRef = inject(MatDialogRef<HelpFaqPopupComponent>);

  protected close(): void {
    this.dialogRef.close();
  }
}
