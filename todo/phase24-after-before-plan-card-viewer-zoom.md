# Phase 24 — Card Viewer Zoom: Mobile Pinch-to-Zoom, Desktop Wheel & Keyboard Shortcuts

## Goal
Add smooth, intuitive zoom and pan to `RuleCardViewerComponent` (`src/app/module/business/game/phaser/rule-card-viewer.component.ts`):
- **Mobile:** 2-finger pinch-to-zoom (`1x–3x`), 1-finger drag to pan when zoomed, and double-tap to toggle `1x / 2x`.
- **Desktop:** Mouse scroll wheel zoom, mouse drag to pan when zoomed, and keyboard shortcuts (`+`/`=`, `-`, `0` reset, `ArrowLeft`/`ArrowRight`).
- **Simple, maintainable code:** Uses 4 clear Angular signals and plain helper methods with zero external dependencies.

---

## 1. `src/app/module/business/game/phaser/rule-card-viewer.component.ts`

### Why
- Keeping zoom state (`zoom`, `panX`, `panY`, `activeZoomIndex`) inside `RuleCardViewerComponent` keeps it completely isolated from `PhaserComponent`.
- When `zoom() > 1`, `#cardSlider` switches from `tw:overflow-x-auto tw:touch-pan-x` to `tw:overflow-hidden` so panning a zoomed card does not accidentally swipe to the next card.
- Calling `resetZoom()` when switching cards (`scrollCardSlider`) or pressing `0` / `Back` keeps state predictable.

### Before (`L105-L168`)
```html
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
```

### After
```html
        <!-- Top-right controls: zoom reset pill when zoomed + existing Prev/Next buttons -->
        <div class="tw:order-2 tw:landscape:order-3 tw:flex tw:items-center tw:gap-2 tw:shrink-0">
          @if (zoom() > 1) {
            <button
              type="button"
              class="tw:inline-flex tw:items-center tw:justify-center tw:h-10 tw:px-3 tw:rounded-[10px] tw:bg-secondary/15 tw:text-secondary tw:text-xs tw:font-bold tw:hover:bg-secondary/25 tw:cursor-pointer tw:touch-manipulation"
              aria-label="Reset zoom"
              (click)="resetZoom()">
              {{ Math.round(zoom() * 100) }}% ✕
            </button>
          }
          @if (data.photos().length > 1) {
            ...
          }
        </div>
```
```html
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
```
*(In the TypeScript class: add `zoom`, `panX`, `panY`, `activeZoomIndex`, `isDragging` signals, `@HostListener('window:keydown')` for `+`/`=`/`-`/`0`/`ArrowLeft`/`ArrowRight`, `@HostListener('window:mousemove')` & `@HostListener('window:mouseup')` for desktop drag-pan, and clean helper methods `setZoom()`, `resetZoom()`, `clampPan()`, `onWheel()`, `onTouchStart()`, `onTouchMove()`, `onTouchEnd()`.)*

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to verify zero TypeScript/template errors.
2. **Mobile / Touch:**
   - 2-finger pinch zooms the card between `100%` and `300%` without zooming the whole app.
   - 1-finger drag pans around the zoomed card; double-tap toggles `1x / 2x`.
3. **Desktop:**
   - Scroll wheel over a card zooms in/out; mouse drag pans when zoomed.
   - `+` / `=` zooms in, `-` zooms out, `0` resets to `100%`, `ArrowLeft`/`ArrowRight` switches cards at `1x` or pans when zoomed.
