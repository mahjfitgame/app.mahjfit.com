# Phase 21 — Global Framework Module: Mobile Pull-to-Refresh (`@base/pull-to-refresh`)

## Goal
Implement **Pull-to-Refresh** as a **framework-level `@base` module** (`src/app/base/pull-to-refresh/`) mounted globally in `app.template.html` (alongside `<global-progress-bar-component>`), so it:
- Works **globally across all areas** (`open`, `private`, `auth`) and is **100% reusable in other BFW Angular projects** with zero Mahjfit-specific imports.
- Works on **Game Board (`/game/:id`)** as well — using a safe **top-zone threshold** (`setTopZone(120, destroyRef)`) so pulling down from the top of the screen reloads the game cleanly (`window.location.reload()`) while tile dragging, rack sorting, and discard-area scrolling are never affected.
- Handles **both** `window`-scrolled pages (Open Area) and `.mat-drawer-content` / container-scrolled pages (Private Area) via scrollable-ancestor checks.
- Allows any module (e.g., `BMDashboardService`) to register a fast data refresh (`state.initGamesWs()`) with `DestroyRef` auto-cleanup, falling back to `window.location.reload()` when no custom handler is registered.

---

## 1. New Framework Module: `src/app/base/pull-to-refresh/`

### A. `src/app/base/pull-to-refresh/service.ts`
- Root-scoped `PullToRefreshService` with:
  - `register(handler, destroyRef?)`: registers a page-level refresh handler and auto-cleans on `DestroyRef`.
  - `setTopZone(maxStartYPx, destroyRef?)`: restricts pull-to-refresh start touches to the top `N` px of the viewport (e.g., `120px` on full-screen canvas/game routes) and auto-resets on destroy.
  - `disable(destroyRef?)`: optional opt-out for routes/modals that want zero pull-to-refresh.
  - `triggerRefresh()`: runs the active handler or falls back to `window.location.reload()`.

```ts
import { computed, DestroyRef, Injectable, signal } from '@angular/core';

export type PullToRefreshHandler = () => Promise<unknown> | unknown;

@Injectable({ providedIn: 'root' })
export class PullToRefreshService {
  private handler: PullToRefreshHandler | null = null;
  private readonly disableCount = signal<number>(0);
  private readonly topZonePxSignal = signal<number | null>(null);

  public readonly isDisabled = computed<boolean>(() => this.disableCount() > 0);
  public readonly topZonePx = this.topZonePxSignal.asReadonly();

  public register(handler: PullToRefreshHandler, destroyRef?: DestroyRef): () => void {
    this.handler = handler;
    const unregister = () => {
      if (this.handler === handler) {
        this.handler = null;
      }
    };
    destroyRef?.onDestroy(unregister);
    return unregister;
  }

  public setTopZone(maxStartYPx: number | null, destroyRef?: DestroyRef): () => void {
    this.topZonePxSignal.set(maxStartYPx);
    const reset = () => {
      if (this.topZonePxSignal() === maxStartYPx) {
        this.topZonePxSignal.set(null);
      }
    };
    destroyRef?.onDestroy(reset);
    return reset;
  }

  public disable(destroyRef?: DestroyRef): () => void {
    this.disableCount.update((n) => n + 1);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      this.disableCount.update((n) => Math.max(0, n - 1));
    };
    destroyRef?.onDestroy(release);
    return release;
  }

  public async triggerRefresh(): Promise<void> {
    if (this.handler) {
      await this.handler();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}
```

### B. `src/app/base/pull-to-refresh/component.ts`
- Mounted once globally in `app.template.html`.
- On `touchstart`:
  - Ignores if `isDisabled()`, `refreshing()`, multi-touch, `.cdk-overlay-pane`, or `[data-ptr-ignore]`.
  - If `ptrService.topZonePx()` is set (e.g. `120` on Game Board), only starts tracking if `e.touches[0].clientY <= topZonePx`.
  - Walks ancestors of `e.target` (`isScrolledDown(target)`): if any scrollable ancestor (`.mat-drawer-content`, `documentElement`, `window.scrollY`) has `scrollTop > 0`, does not activate.
- Triggers light `@capacitor/haptics` impact on native platforms when crossing `72px`.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { PullToRefreshService } from './service';

@Component({
  selector: 'pull-to-refresh-component',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!ptrService.isDisabled() && (pullDistance() > 0 || refreshing())) {
      <div
        class="tw:pointer-events-none tw:fixed tw:left-1/2 tw:top-[calc(env(safe-area-inset-top,0px)+3.75rem)] tw:z-[1000] tw:-translate-x-1/2 tw:transition-transform tw:duration-150 tw:ease-out"
        [style.transform]="
          'translate3d(-50%, ' + (refreshing() ? 16 : Math.min(pullDistance() * 0.55, 56)) + 'px, 0)'
        "
        aria-live="polite"
      >
        <div
          class="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-full tw:bg-surface tw:text-primary tw:shadow-lg tw:border tw:border-primary/20"
        >
          <span
            class="material-symbols-rounded tw:text-[22px]"
            [class.tw:animate-spin]="refreshing()"
            [style.transform]="
              refreshing()
                ? 'none'
                : 'rotate(' + Math.min(180, (pullDistance() / thresholdPx) * 180) + 'deg)'
            "
            aria-hidden="true"
          >
            {{ refreshing() ? 'progress_activity' : 'arrow_downward' }}
          </span>
        </div>
      </div>
    }
  `,
})
export class PullToRefreshComponent {
  protected readonly ptrService = inject(PullToRefreshService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly thresholdPx = 72;
  private readonly maxPullPx = 120;

  protected readonly pullDistance = signal<number>(0);
  protected readonly refreshing = signal<boolean>(false);

  private tracking = false;
  private startY = 0;
  private crossedThreshold = false;

  constructor() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const isTouchCapable =
      Capacitor.isNativePlatform() ||
      'ontouchstart' in window ||
      (navigator?.maxTouchPoints ?? 0) > 0;
    if (!isTouchCapable) return;

    const onTouchStart = (e: TouchEvent) => {
      if (this.ptrService.isDisabled() || this.refreshing() || e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ptr-ignore], .cdk-overlay-pane')) return;

      const topZone = this.ptrService.topZonePx();
      if (topZone !== null && e.touches[0].clientY > topZone) return;
      if (this.isScrolledDown(target)) return;

      this.tracking = true;
      this.startY = e.touches[0].clientY;
      this.crossedThreshold = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!this.tracking || this.ptrService.isDisabled() || this.refreshing() || e.touches.length !== 1) return;
      if (this.isScrolledDown(e.target as HTMLElement | null)) {
        this.resetPull();
        return;
      }

      const deltaY = e.touches[0].clientY - this.startY;
      if (deltaY <= 0) {
        this.pullDistance.set(0);
        return;
      }

      const damped = Math.min(this.maxPullPx, deltaY * 0.45);
      this.pullDistance.set(damped);

      if (!this.crossedThreshold && damped >= this.thresholdPx) {
        this.crossedThreshold = true;
        if (Capacitor.isNativePlatform()) {
          void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
        }
      }
    };

    const onTouchEnd = () => {
      if (!this.tracking) return;
      const shouldRefresh = this.pullDistance() >= this.thresholdPx && !this.ptrService.isDisabled();
      this.tracking = false;

      if (!shouldRefresh) {
        this.pullDistance.set(0);
        return;
      }

      this.refreshing.set(true);
      this.pullDistance.set(this.thresholdPx);
      void Promise.resolve(this.ptrService.triggerRefresh()).finally(() => {
        this.refreshing.set(false);
        this.pullDistance.set(0);
      });
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    effect(() => {
      if (this.ptrService.isDisabled()) {
        this.resetPull();
      }
    });

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    });
  }

  private isScrolledDown(target: HTMLElement | null): boolean {
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return true;
    let el: HTMLElement | null = target;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.scrollTop > 0) return true;
      el = el.parentElement;
    }
    return false;
  }

  private resetPull(): void {
    this.tracking = false;
    this.crossedThreshold = false;
    this.pullDistance.set(0);
  }
}
```

---

## 2. Mount Globally in `src/app/app.component.ts` & `src/app/app.template.html`

### Before (`app.template.html` `L2-L5`)
```html
@if(service.splash.visible() === false){
<global-progress-bar-component
    class="bfw-safe-area-pt bfw-safe-area-px tw:fixed tw:block tw:top-0 tw:z-1000! tw:w-full tw:bg-transparent"></global-progress-bar-component>
<router-outlet></router-outlet>
```

### After
```html
@if(service.splash.visible() === false){
<global-progress-bar-component
    class="bfw-safe-area-pt bfw-safe-area-px tw:fixed tw:block tw:top-0 tw:z-1000! tw:w-full tw:bg-transparent"></global-progress-bar-component>
<!-- NEWCODE -->
<pull-to-refresh-component />
<!-- NEWCODE -->
<router-outlet></router-outlet>
```
*(And import `PullToRefreshComponent` from `@base/pull-to-refresh/component` in `src/app/app.component.ts`.)*

---

## 3. Enable Safe Top-Zone Pull-to-Refresh on Game Board (`src/app/module/business/game/component.ts`)

### Why
- Calling `this.ptr.setTopZone(120, this.destroyRef)` in `BMGameComponent` enables Pull-to-Refresh from the top `120px` of the Game Board (reloading the game cleanly via `window.location.reload()`), without ever interfering with tile dragging in the bottom rack or scrolling in the discard area.

```ts
private readonly ptr = inject(PullToRefreshService);
// in constructor:
this.ptr.setTopZone(120, this.destroyRef);
```

---

## 4. Register Soft Refresh on Dashboard (`src/app/module/business/dashboard/service.ts`)

### Why
- Pulling down on Dashboard calls `this.state.initGamesWs()` instead of reloading the whole app.

```ts
private readonly ptr = inject(PullToRefreshService);
private readonly destroyRef = inject(DestroyRef);
// in constructor:
this.ptr.register(() => this.state.initGamesWs(), this.destroyRef);
```

---

## 5. Prevent Native Browser Double Pull-to-Refresh (`src/theme/_utility.scss`)

### Before (`L16-L18`)
```scss
html {
  color-scheme: light dark;
}
```

### After
```scss
html {
  color-scheme: light dark;
  /* NEWCODE: prevent browser native pull-to-refresh from colliding with PullToRefreshComponent */
  overscroll-behavior-y: contain;
}
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. Verify in mobile / Capacitor / Chrome DevTools mobile emulation:
   - **Dashboard**: pull down at top -> spinner appears and `initGamesWs()` refreshes live games/rules without full page reload.
   - **Private / other pages**: pull down at top -> refreshes cleanly (including `.mat-drawer-content` pages).
   - **Game Board (`/game/:id`)**: pull down from the top `120px` area -> spinner appears and reloads the game; dragging tiles in the rack or scrolling discards does **not** trigger pull-to-refresh.
