# Phase 17 — Card Viewer: Isolated CDK Overlay (`OnPush`) + Instant `pointerdown` Close

## Goal
Eliminate Back button close latency by moving the Rule Card Viewer out of `PhaserComponent`'s 900+ line `Default`-CD template and `:host { touch-action: none; }` into an isolated `ChangeDetectionStrategy.OnPush` component rendered via Angular CDK `Overlay` at `<body>` level, with `0ms` `pointerdown` closing and `decoding="async"` on card images.

---

## 1. New File: `src/app/module/business/game/phaser/rule-card-viewer.component.ts`

### Why
- Runs with `ChangeDetectionStrategy.OnPush` so opening/closing/scrolling never triggers change detection on `PhaserComponent`.
- Mounted in `.cdk-overlay-container` directly under `<body>`, completely isolated from `PhaserComponent`'s `:host { touch-action: none; }`.
- Back button closes on **`(pointerdown)`** (`$event.preventDefault(); $event.stopPropagation(); close()`), matching Phaser's `CARD` icon `0ms` response time while preventing ghost clicks from hitting the Phaser canvas underneath.
- Uses `decoding="async"` on card `<img>` elements so large image decoding never blocks the main thread.

### New Code
```ts
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  Signal,
  ViewChild,
  inject,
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
        }
      </div>
    </div>
  `,
})
export class RuleCardViewerComponent {
  public readonly data = inject(RULE_CARD_VIEWER_DATA);
  @ViewChild("cardSlider") private cardSliderRef?: ElementRef<HTMLDivElement>;
  private closed = false;

  public onBackPointerDown(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.triggerClose();
  }

  public onBackClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.triggerClose();
  }

  public scrollCardSlider(direction: -1 | 1): void {
    const slider = this.cardSliderRef?.nativeElement;
    if (!slider) return;
    const isDesktop = slider.clientWidth >= 720;
    const step = isDesktop ? Math.max(240, slider.clientWidth * 0.5) : Math.max(240, slider.clientWidth);
    slider.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  private triggerClose(): void {
    if (this.closed) return;
    this.closed = true;
    this.data.onClose();
  }
}
```

---

## 2. `src/app/module/business/game/phaser/component.ts`

### Why
- Replace inline `cardPanelOpen` / `this.cdr.detectChanges()` with Angular CDK `Overlay` (`this.overlay.create(...)`) + `ComponentPortal(RuleCardViewerComponent)`.
- `closeCardPanel()` calls `this.cardOverlayRef.dispose()`, which synchronously detaches and removes the overlay from `<body>` with zero `PhaserComponent` change-detection overhead.
- Clean up `cardOverlayRef` inside `destroyRef.onDestroy(...)`.

### Before (`openCardPanel` / `closeCardPanel` / `scrollCardSlider`)
```ts
  @ViewChild("cardSlider") private cardSliderRef?: ElementRef<HTMLDivElement>;
  public readonly cardPanelOpen = signal<boolean>(false);
  ...
  public async openCardPanel(): Promise<void> {
    this.cardPanelOpen.set(true);
    const slider = this.cardSliderRef?.nativeElement;
    if (slider) {
      slider.scrollLeft = 0;
    }
    this.cardPanelLoading.set(true);
    try {
      await this.gameState.loadRuleCardUrls();
    } finally {
      this.cardPanelLoading.set(false);
    }
  }

  @HostListener("document:keydown.escape")
  public onEscapeKeyDown(): void {
    if (this.cardPanelOpen()) {
      this.closeCardPanel();
    }
  }

  public closeCardPanel(): void {
    if (!this.cardPanelOpen()) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      active.blur();
    }
    this.cardPanelOpen.set(false);
    this.cdr.detectChanges();
  }

  public scrollCardSlider(direction: -1 | 1): void { ... }
```

### After
```ts
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private cardOverlayRef?: OverlayRef;
  private cardOverlayEscSub?: Subscription;
  public readonly cardPanelOpen = signal<boolean>(false);
  ...
  public async openCardPanel(): Promise<void> {
    if (!this.cardOverlayRef) {
      const overlayRef = this.overlay.create({
        hasBackdrop: false,
        positionStrategy: this.overlay.position().global().width("100%").height("100%"),
        scrollStrategy: this.overlay.scrollStrategies.noop(),
      });
      const portalInjector = Injector.create({
        parent: this.injector,
        providers: [
          {
            provide: RULE_CARD_VIEWER_DATA,
            useValue: {
              photos: this.cardPanelPhotos,
              rackItems: this.cardPanelRackItems,
              loading: this.cardPanelLoading,
              onClose: () => this.closeCardPanel(),
            },
          },
        ],
      });
      overlayRef.attach(new ComponentPortal(RuleCardViewerComponent, null, portalInjector));
      this.cardOverlayEscSub = overlayRef.keydownEvents().subscribe((event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          this.closeCardPanel();
        }
      });
      this.cardOverlayRef = overlayRef;
    }

    this.cardPanelOpen.set(true);
    this.cardPanelLoading.set(true);
    try {
      await this.gameState.loadRuleCardUrls();
    } finally {
      this.cardPanelLoading.set(false);
    }
  }

  public closeCardPanel(): void {
    if (!this.cardOverlayRef && !this.cardPanelOpen()) return;
    this.cardOverlayEscSub?.unsubscribe();
    this.cardOverlayEscSub = undefined;
    this.cardOverlayRef?.dispose();
    this.cardOverlayRef = undefined;
    this.cardPanelOpen.set(false);
  }
```
*(Also dispose `cardOverlayRef` on `destroyRef.onDestroy` so navigating away while open never leaves an orphan overlay.)*

---

## 3. `src/app/module/business/game/phaser/template.html`

### Why
- Comment out the inline `@if (cardPanelOpen()) { <aside>...</aside> }` block (`OLDCODE`) since `RuleCardViewerComponent` now renders in CDK `Overlay`.

### Before (`L851-L946`)
```html
@if (cardPanelOpen()) {
<aside ...>
  ...
</aside>
}
```

### After
```html
<!-- OLDCODE: moved to RuleCardViewerComponent via CDK Overlay
@if (cardPanelOpen()) {
<aside ...>
  ...
</aside>
}
OLDCODE -->
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. Open the Card Viewer via the HUD `CARD` button (desktop & mobile) and tap/click **Back**:
   - Confirm the overlay closes instantaneously on `pointerdown` without waiting or leaking a click to Phaser underneath.
   - Confirm `Esc` closes the overlay.
   - Confirm exposed melds + concealed rack tiles render cleanly and update live if game state changes.
