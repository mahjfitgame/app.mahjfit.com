import {
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
  inject,
} from "@angular/core";
import { GameTourService } from "./service";

@Component({
  selector: "app-game-tour",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tour.isOpen() && tour.currentStep(); as step) {
      <div
        class="tw:fixed tw:inset-0 tw:z-[960] tw:pointer-events-auto tw:select-none"
        role="dialog"
        aria-modal="true"
        aria-label="Game Board Tour"
        (pointerdown)="$event.stopPropagation()"
        (click)="$event.stopPropagation()">

        <!-- Dimmed Backdrop with SVG Rounded Spotlight Cutout -->
        <svg
          class="tw:fixed tw:inset-0 tw:w-full tw:h-full tw:pointer-events-auto"
          aria-hidden="true">
          <defs>
            <mask id="mahjfit-tour-spotlight-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              @if (tour.currentRect(); as rect) {
                <rect
                  [attr.x]="rect.x"
                  [attr.y]="rect.y"
                  [attr.width]="rect.width"
                  [attr.height]="rect.height"
                  [attr.rx]="rect.radius ?? 10"
                  [attr.ry]="rect.radius ?? 10"
                  fill="black" />
              }
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(14, 24, 54, 0.68)"
            mask="url(#mahjfit-tour-spotlight-mask)" />
        </svg>

        <!-- Highlight Ring around Target -->
        @if (tour.currentRect(); as rect) {
          <div
            class="tw:fixed tw:pointer-events-none tw:border-2 tw:border-[#C7C22E] tw:shadow-[0_0_0_2px_rgba(185,42,144,0.65),0_8px_24px_rgba(0,0,0,0.35)] tw:transition-all tw:duration-200"
            [style.left.px]="rect.x"
            [style.top.px]="rect.y"
            [style.width.px]="rect.width"
            [style.height.px]="rect.height"
            [style.borderRadius.px]="rect.radius ?? 10">
          </div>
        }

        <!-- Tooltip Card -->
        <div
          class="tw:fixed tw:pointer-events-auto tw:rounded-2xl tw:bg-[#F4F2EC] tw:border-2 tw:border-[#C7C22E] tw:shadow-2xl tw:p-4 tw:flex tw:flex-col tw:gap-2.5 tw:transition-all tw:duration-200"
          [style.left.px]="cardLayout().left"
          [style.top.px]="cardLayout().top"
          [style.transform]="cardLayout().transform"
          [style.width.px]="cardLayout().width">

          <div class="tw:flex tw:items-center tw:justify-between tw:gap-2">
            <span class="tw:text-[11px] tw:font-bold tw:uppercase tw:tracking-wider tw:text-[#B92A90]">
              Step {{ tour.currentIndex() + 1 }} of {{ tour.totalSteps() }}
            </span>
            <button
              type="button"
              class="tw:inline-flex tw:items-center tw:justify-center tw:px-2 tw:py-0.5 tw:rounded-md tw:text-xs tw:font-semibold tw:text-[#264089]/75 hover:tw:text-[#264089] hover:tw:bg-[#264089]/10 tw:cursor-pointer tw:border-0 tw:bg-transparent"
              (click)="tour.close(true)">
              Skip
            </button>
          </div>

          <h3 class="tw:m-0 tw:text-base tw:font-bold tw:leading-snug tw:text-[#264089]">
            {{ step.title }}
          </h3>

          <p class="tw:m-0 tw:text-[13px] tw:leading-relaxed tw:text-[#264089]/90">
            {{ step.body }}
          </p>

          <div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:pt-1">
            @if (tour.currentIndex() > 0) {
              <button
                type="button"
                class="tw:px-3.5 tw:py-1.5 tw:rounded-lg tw:border tw:border-[#264089]/30 tw:bg-white tw:text-[#264089] tw:text-xs tw:font-semibold hover:tw:bg-[#264089]/5 tw:cursor-pointer"
                (click)="tour.prev()">
                Back
              </button>
            } @else {
              <span></span>
            }

            <button
              type="button"
              class="tw:px-4 tw:py-1.5 tw:rounded-lg tw:border-0 tw:bg-[#B92A90] tw:text-white tw:text-xs tw:font-bold tw:tracking-wide hover:tw:bg-[#B92A90]/90 tw:shadow-sm tw:cursor-pointer"
              (click)="tour.next()">
              {{ tour.currentIndex() >= tour.totalSteps() - 1 ? "Got It" : "Next" }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class GameTourComponent {
  protected readonly tour = inject(GameTourService);

  protected readonly cardLayout = computed(() => {
    const vp = this.tour.viewport();
    const safe = this.tour.safeArea();
    const rect = this.tour.currentRect();
    const step = this.tour.currentStep();

    const margin = 12;
    const minX = safe.left + margin;
    const maxRight = vp.width - safe.right - margin;
    const minY = safe.top + margin;
    const maxBottom = vp.height - safe.bottom - margin;

    const cardWidth = Math.min(340, Math.max(240, maxRight - minX));
    const estimatedCardHeight = 220;
    const gap = 16;

    if (!rect || step?.preferredPlacement === "center") {
      return {
        width: cardWidth,
        left: Math.round(minX + Math.max(0, (maxRight - minX - cardWidth) / 2)),
        top: Math.round(minY + Math.max(0, (maxBottom - minY - estimatedCardHeight) / 2)),
        transform: "none",
      };
    }

    const centeredLeft = rect.x + rect.width / 2 - cardWidth / 2;
    const spaceRight = maxRight - (rect.x + rect.width);
    const spaceLeft = rect.x - minX;
    const spaceAbove = rect.y - minY;
    const spaceBelow = maxBottom - (rect.y + rect.height);

    if (step?.preferredPlacement === "right" && spaceRight >= cardWidth + gap) {
      const left = Math.round(rect.x + rect.width + gap);
      const top = Math.round(
        Math.min(Math.max(minY, rect.y), Math.max(minY, maxBottom - estimatedCardHeight)),
      );
      return { width: cardWidth, left, top, transform: "none" };
    }
    if (step?.preferredPlacement === "left" && spaceLeft >= cardWidth + gap) {
      const left = Math.round(rect.x - cardWidth - gap);
      const top = Math.round(
        Math.min(Math.max(minY, rect.y), Math.max(minY, maxBottom - estimatedCardHeight)),
      );
      return { width: cardWidth, left, top, transform: "none" };
    }

    const left = Math.round(
      Math.min(Math.max(minX, centeredLeft), Math.max(minX, maxRight - cardWidth)),
    );
    const preferTop = step?.preferredPlacement === "top";

    if (preferTop && spaceAbove >= estimatedCardHeight + gap) {
      /* NEWCODE: place bottom edge exactly gap px above rect.y in viewport coordinates */
      return {
        width: cardWidth,
        left,
        top: Math.round(rect.y - gap),
        transform: "translateY(-100%)",
      };
    }

    let top: number;
    if (!preferTop && spaceBelow >= estimatedCardHeight + gap) {
      top = rect.y + rect.height + gap;
    } else if (spaceBelow >= spaceAbove) {
      top = Math.min(maxBottom - estimatedCardHeight, rect.y + rect.height + gap);
    } else {
      return {
        width: cardWidth,
        left,
        top: Math.round(Math.max(minY + estimatedCardHeight, rect.y - gap)),
        transform: "translateY(-100%)",
      };
    }

    top = Math.round(Math.min(Math.max(minY, top), Math.max(minY, maxBottom - estimatedCardHeight)));

    return { width: cardWidth, left, top, transform: "none" };
  });

  @HostListener("window:keydown", ["$event"])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.tour.isOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.tour.close(true);
    } else if (event.key === "ArrowRight" || event.key === "Enter") {
      event.preventDefault();
      this.tour.next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.tour.prev();
    }
  }
}
