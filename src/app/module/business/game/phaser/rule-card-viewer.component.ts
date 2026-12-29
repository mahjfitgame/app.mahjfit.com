import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  InjectionToken,
  Signal,
  ViewChild,
  inject,
  signal,
} from "@angular/core";

export interface CardPanelRackItem {
  readonly id?: number;
  readonly label: string;
  readonly imageUrl?: string;
  readonly exposed: boolean;
  readonly gapBefore: boolean;
  readonly dividerBefore: boolean;
}

export interface CardPanelPhotoItem {
  readonly url: string;
  readonly label: string;
}

export interface RuleCardViewerData {
  readonly photos: Signal<CardPanelPhotoItem[]>;
  readonly rackItems: Signal<CardPanelRackItem[]>;
  readonly loading: Signal<boolean>;
  readonly onClose: () => void;
}

export const RULE_CARD_VIEWER_DATA = new InjectionToken<RuleCardViewerData>(
  "RULE_CARD_VIEWER_DATA",
);

@Component({
  selector: "app-rule-card-viewer",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="tw:fixed tw:inset-0 tw:flex tw:flex-col tw:bg-surface tw:text-secondary tw:touch-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Rule Card Viewer"
      (pointerdown)="$event.stopPropagation()">
      <div
        class="tw:flex tw:flex-wrap tw:landscape:flex-nowrap tw:items-center tw:justify-between tw:gap-2 tw:md:gap-3 tw:px-3 tw:md:px-4 tw:pb-2 tw:pt-[max(0.75rem,env(safe-area-inset-top))] tw:shrink-0">
        <button
          type="button"
          class="tw:order-1 tw:inline-flex tw:items-center tw:justify-center tw:gap-1 tw:h-10 tw:pl-2 tw:pr-3.5 tw:shrink-0 tw:rounded-[10px] tw:bg-primary tw:text-on-primary tw:text-sm tw:font-bold tw:tracking-wide tw:hover:bg-primary/90 tw:cursor-pointer tw:touch-manipulation"
          (pointerdown)="onBackPointerDown($event)"
          (click)="onBackClick($event)">
          <span class="material-symbols-rounded" aria-hidden="true">chevron_left</span>
          <span>Back</span>
        </button>

        <div
          class="tw:order-3 tw:landscape:order-2 tw:basis-full tw:landscape:basis-auto tw:landscape:flex-1 tw:flex tw:items-center tw:justify-center tw:gap-0.5 tw:md:gap-1 tw:min-w-0 tw:px-1.5 tw:sm:px-2 tw:py-1.5 tw:rounded-xl tw:bg-secondary/10 tw:border tw:border-secondary/20"
          aria-label="Your Rack">
          @for (item of data.rackItems(); track item.id ?? $index) {
            @if (item.dividerBefore) {
              <span
                class="tw:w-px tw:h-5 tw:sm:h-6 tw:bg-secondary/30 tw:mx-1 tw:sm:mx-1.5 tw:shrink-0"
                aria-hidden="true"></span>
            }
            @if (item.imageUrl) {
              <img
                [src]="item.imageUrl"
                [alt]="item.label"
                decoding="async"
                [class]="'tw:min-w-0 tw:flex-1 tw:max-w-9 tw:md:max-w-10 tw:lg:max-w-13 tw:h-auto tw:object-contain tw:rounded ' + (item.gapBefore ? 'tw:ml-1.5 tw:sm:ml-2 tw:md:ml-2.5 ' : '') + (item.exposed ? 'tw:ring-1 tw:ring-primary/35' : '')"
                draggable="false" />
            }
          }
        </div>

        <div class="tw:order-2 tw:landscape:order-3 tw:flex tw:items-center tw:gap-2 tw:shrink-0">
          <!-- NEWCODE: show zoom reset button when zoomed in -->
          @if (zoom() > 1) {
            <button
              type="button"
              class="tw:inline-flex tw:items-center tw:justify-center tw:h-10 tw:px-3 tw:rounded-[10px] tw:bg-secondary/15 tw:text-secondary tw:text-xs tw:font-bold tw:hover:bg-secondary/25 tw:cursor-pointer tw:touch-manipulation"
              aria-label="Reset zoom"
              (click)="resetZoom()">
              {{ Math.round(zoom() * 100) }}% ✕
            </button>
          }
          <!-- NEWCODE -->
          @if (data.photos().length > 1) {
            <button
              type="button"
              class="tw:inline-flex tw:items-center tw:justify-center tw:size-10 tw:rounded-[10px] tw:bg-primary tw:text-on-primary tw:hover:bg-primary/90 tw:cursor-pointer tw:touch-manipulation"
              aria-label="Previous card"
              (click)="scrollCardSlider(-1)">
              <span class="material-symbols-rounded" aria-hidden="true">chevron_left</span>
            </button>
            <button
              type="button"
              class="tw:inline-flex tw:items-center tw:justify-center tw:size-10 tw:rounded-[10px] tw:bg-primary tw:text-on-primary tw:hover:bg-primary/90 tw:cursor-pointer tw:touch-manipulation"
              aria-label="Next card"
              (click)="scrollCardSlider(1)">
              <span class="material-symbols-rounded" aria-hidden="true">chevron_right</span>
            </button>
          }
        </div>
      </div>

      <div
        class="tw:flex-1 tw:min-h-0 tw:px-3 tw:md:px-4 tw:pt-1 tw:pb-[max(1rem,env(safe-area-inset-bottom))] tw:flex tw:items-center tw:justify-center">
        @if (data.loading() && data.photos().length === 0) {
          <div
            class="tw:max-w-md tw:px-6 tw:py-5 tw:rounded-2xl tw:bg-field-highlight tw:border tw:border-secondary/25 tw:text-secondary tw:text-center tw:text-sm tw:font-semibold">
            Loading card photos...
          </div>
        } @else if (data.photos().length === 0) {
          <div
            class="tw:max-w-md tw:px-6 tw:py-5 tw:rounded-2xl tw:bg-field-highlight tw:border tw:border-secondary/25 tw:text-secondary tw:text-center tw:text-sm tw:font-semibold tw:leading-relaxed">
            No card photos uploaded yet. Upload your card photos in Profile → Game Preferences.
          </div>
        } @else {
          <!-- OLDCODE
          <div
            #cardSlider
            class="tw:flex tw:gap-4 tw:w-full tw:h-full tw:overflow-x-auto tw:overflow-y-hidden tw:snap-x tw:snap-mandatory tw:scroll-smooth tw:touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            @for (photo of data.photos(); track photo.url) {
              <div
                class="tw:shrink-0 tw:grow-0 tw:basis-full tw:md:basis-[calc(50%-0.5rem)] tw:snap-start tw:flex tw:flex-col tw:items-center tw:justify-center tw:min-h-0 tw:h-full">
                <div
                  class="tw:mb-2 tw:px-2.5 tw:py-0.5 tw:rounded-full tw:bg-field-highlight tw:border tw:border-secondary/25 tw:text-xs tw:font-bold tw:text-secondary tw:shrink-0">
                  {{ photo.label }}
                </div>
                <div
                  class="tw:flex-initial tw:min-h-0 tw:max-h-[calc(100%-2.25rem)] tw:w-full tw:flex tw:items-center tw:justify-center tw:overflow-hidden">
                  <img
                    [src]="photo.url"
                    [alt]="'Rule card ' + photo.label"
                    decoding="async"
                    class="tw:max-w-full tw:max-h-full tw:w-auto tw:h-auto tw:object-contain tw:rounded-2xl tw:border-2 tw:border-secondary/20 tw:bg-white"
                    draggable="false" />
                </div>
              </div>
            }
          </div>
          OLDCODE -->
          <!-- NEWCODE: pinch-to-zoom, wheel zoom, and drag-to-pan support -->
          <div
            #cardSlider
            [class]="'tw:flex tw:gap-4 tw:w-full tw:h-full tw:overflow-y-hidden tw:snap-x tw:snap-mandatory tw:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ' + (zoom() > 1 ? 'tw:overflow-x-hidden tw:touch-none' : 'tw:overflow-x-auto tw:touch-pan-x')">
            @for (photo of data.photos(); track photo.url; let i = $index) {
              <div
                class="tw:shrink-0 tw:grow-0 tw:basis-full tw:md:basis-[calc(50%-0.5rem)] tw:snap-start tw:flex tw:flex-col tw:items-center tw:justify-center tw:min-h-0 tw:h-full">
                <div
                  class="tw:mb-2 tw:px-2.5 tw:py-0.5 tw:rounded-full tw:bg-field-highlight tw:border tw:border-secondary/25 tw:text-xs tw:font-bold tw:text-secondary tw:shrink-0">
                  {{ photo.label }}
                </div>
                <div
                  class="tw:flex-initial tw:min-h-0 tw:max-h-[calc(100%-2.25rem)] tw:w-full tw:flex tw:items-center tw:justify-center tw:overflow-hidden"
                  [class.tw:cursor-grab]="isCardZoomed(i) && !isDragging()"
                  [class.tw:cursor-grabbing]="isCardZoomed(i) && isDragging()"
                  (wheel)="onWheel($event, i)"
                  (mousedown)="onMouseDown($event, i)"
                  (touchstart)="onTouchStart($event, i)"
                  (touchmove)="onTouchMove($event, i)"
                  (touchend)="onTouchEnd($event, i)"
                  (dblclick)="toggleDoubleTapZoom(i)">
                  <img
                    [src]="photo.url"
                    [alt]="'Rule card ' + photo.label"
                    decoding="async"
                    [style.transform]="cardTransform(i)"
                    class="tw:max-w-full tw:max-h-full tw:w-auto tw:h-auto tw:object-contain tw:rounded-2xl tw:border-2 tw:border-secondary/20 tw:bg-white tw:origin-center tw:transition-transform tw:duration-75"
                    draggable="false" />
                </div>
              </div>
            }
          </div>
          <!-- NEWCODE -->
        }
      </div>
    </div>
  `,
})
export class RuleCardViewerComponent {
  public readonly data = inject(RULE_CARD_VIEWER_DATA);
  @ViewChild("cardSlider") private cardSliderRef?: ElementRef<HTMLDivElement>;
  protected readonly Math = Math;

  /* NEWCODE: simple zoom & pan state */
  private readonly minZoom = 1;
  private readonly maxZoom = 3;
  private readonly maxPanPx = 320;

  protected readonly zoom = signal<number>(1);
  protected readonly panX = signal<number>(0);
  protected readonly panY = signal<number>(0);
  protected readonly activeZoomIndex = signal<number | null>(null);
  protected readonly isDragging = signal<boolean>(false);

  private dragStartX = 0;
  private dragStartY = 0;
  private panStartX = 0;
  private panStartY = 0;

  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private touchPanActive = false;
  private lastTapAt = 0;
  /* NEWCODE */

  private closed = false;

  /* NEWCODE: keyboard shortcuts (+ / = zoom in, - zoom out, 0 reset, arrows navigate or pan) */
  @HostListener("window:keydown", ["$event"])
  public onKeyDown(event: KeyboardEvent): void {
    const key = event.key;
    if (key === "+" || key === "=") {
      event.preventDefault();
      this.stepZoom(0.25);
      return;
    }
    if (key === "-" || key === "_") {
      event.preventDefault();
      this.stepZoom(-0.25);
      return;
    }
    if (key === "0") {
      event.preventDefault();
      this.resetZoom();
      return;
    }
    if (key === "ArrowLeft") {
      event.preventDefault();
      if (this.zoom() > 1) {
        this.panX.set(this.clampPan(this.panX() + 40));
      } else {
        this.scrollCardSlider(-1);
      }
      return;
    }
    if (key === "ArrowRight") {
      event.preventDefault();
      if (this.zoom() > 1) {
        this.panX.set(this.clampPan(this.panX() - 40));
      } else {
        this.scrollCardSlider(1);
      }
    }
  }

  @HostListener("window:mousemove", ["$event"])
  public onMouseMove(event: MouseEvent): void {
    if (!this.isDragging() || this.zoom() <= 1) return;
    this.panX.set(this.clampPan(this.panStartX + (event.clientX - this.dragStartX)));
    this.panY.set(this.clampPan(this.panStartY + (event.clientY - this.dragStartY)));
  }

  @HostListener("window:mouseup")
  public onMouseUp(): void {
    this.isDragging.set(false);
  }

  public isCardZoomed(index: number): boolean {
    return this.zoom() > 1 && this.activeZoomIndex() === index;
  }

  public cardTransform(index: number): string {
    if (!this.isCardZoomed(index)) return "none";
    return `translate3d(${this.panX()}px, ${this.panY()}px, 0) scale(${this.zoom()})`;
  }

  public onWheel(event: WheelEvent, index: number): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.2 : -0.2;
    this.setZoom(this.zoom() + delta, index);
  }

  public onMouseDown(event: MouseEvent, index: number): void {
    if (!this.isCardZoomed(index) || event.button !== 0) return;
    event.preventDefault();
    this.isDragging.set(true);
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.panStartX = this.panX();
    this.panStartY = this.panY();
  }

  public onTouchStart(event: TouchEvent, index: number): void {
    if (event.touches.length === 2) {
      event.preventDefault();
      this.touchPanActive = false;
      this.pinchStartDist = this.touchDistance(event.touches[0], event.touches[1]);
      this.pinchStartZoom = this.isCardZoomed(index) ? this.zoom() : 1;
      this.activeZoomIndex.set(index);
      return;
    }

    if (event.touches.length === 1) {
      // Double-tap detection for mobile touchscreens
      const now = Date.now();
      if (now - this.lastTapAt < 280) {
        this.lastTapAt = 0;
        event.preventDefault();
        this.toggleDoubleTapZoom(index);
        return;
      }
      this.lastTapAt = now;

      if (this.isCardZoomed(index)) {
        this.touchPanActive = true;
        this.dragStartX = event.touches[0].clientX;
        this.dragStartY = event.touches[0].clientY;
        this.panStartX = this.panX();
        this.panStartY = this.panY();
      }
    }
  }

  public onTouchMove(event: TouchEvent, index: number): void {
    if (event.touches.length === 2 && this.pinchStartDist > 0) {
      event.preventDefault();
      const dist = this.touchDistance(event.touches[0], event.touches[1]);
      const nextZoom = this.pinchStartZoom * (dist / this.pinchStartDist);
      this.setZoom(nextZoom, index);
      return;
    }

    if (event.touches.length === 1 && this.touchPanActive && this.isCardZoomed(index)) {
      event.preventDefault();
      this.panX.set(this.clampPan(this.panStartX + (event.touches[0].clientX - this.dragStartX)));
      this.panY.set(this.clampPan(this.panStartY + (event.touches[0].clientY - this.dragStartY)));
    }
  }

  public onTouchEnd(event: TouchEvent, _index: number): void {
    if (event.touches.length < 2) {
      this.pinchStartDist = 0;
    }
    if (event.touches.length === 0) {
      this.touchPanActive = false;
    }
  }

  public toggleDoubleTapZoom(index: number): void {
    if (this.isCardZoomed(index)) {
      this.resetZoom();
    } else {
      this.setZoom(2, index);
    }
  }

  public resetZoom(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
    this.activeZoomIndex.set(null);
    this.isDragging.set(false);
    this.touchPanActive = false;
  }

  private stepZoom(delta: number): void {
    const index = this.activeZoomIndex() ?? 0;
    this.setZoom(this.zoom() + delta, index);
  }

  private setZoom(nextZoom: number, index: number): void {
    const clamped = Math.round(Math.min(this.maxZoom, Math.max(this.minZoom, nextZoom)) * 100) / 100;
    if (clamped <= 1) {
      this.resetZoom();
      return;
    }
    if (this.activeZoomIndex() !== index) {
      this.panX.set(0);
      this.panY.set(0);
    }
    this.activeZoomIndex.set(index);
    this.zoom.set(clamped);
  }

  private clampPan(value: number): number {
    const limit = this.maxPanPx * (this.zoom() - 1);
    return Math.min(limit, Math.max(-limit, value));
  }

  private touchDistance(a: Touch, b: Touch): number {
    return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
  }
  /* NEWCODE */

  public onBackPointerDown(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.triggerClose(event);
  }

  public onBackClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.triggerClose(event);
  }

  public scrollCardSlider(direction: -1 | 1): void {
    this.resetZoom();
    const slider = this.cardSliderRef?.nativeElement;
    if (!slider) return;
    const isDesktop = slider.clientWidth >= 720;
    const step = isDesktop ? Math.max(240, slider.clientWidth * 0.5) : Math.max(240, slider.clientWidth);
    slider.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  private triggerClose(event?: Event): void {
    if (this.closed) return;
    this.closed = true;
    this.data.onClose();
  }
}
