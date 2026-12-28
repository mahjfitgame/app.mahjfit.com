# Phase 21 — Mobile Pull-to-Refresh (Capacitor & Mobile Web)

## Goal
Add smooth, native-feeling **Pull-to-Refresh** for mobile (Capacitor iOS/Android & touch devices) across Open Area pages (Dashboard, Home, Profile, etc.) while:
- Keeping `/game/:id` (`noHeaderFooter`) **completely disabled** so Phaser tile dragging is never affected.
- Letting pages like **Dashboard** refresh their data cleanly (`state.initGamesWs()`) without a jarring full page reload, while falling back to `window.location.reload()` on pages without a custom handler.
- Preventing Android Chrome from double-triggering native browser pull-to-refresh (`overscroll-behavior-y: contain`).

---

## 1. New File: `src/app/base/pull-to-refresh/service.ts`

### Why
- Provides a lightweight root service so any active page component/service can register a custom async refresh handler (auto-unregistered on `DestroyRef`) instead of forcing a full `window.location.reload()`.

### New Code
```ts
import { DestroyRef, Injectable } from '@angular/core';

export type PullToRefreshHandler = () => Promise<unknown> | unknown;

@Injectable({ providedIn: 'root' })
export class PullToRefreshService {
  private handler: PullToRefreshHandler | null = null;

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

---

## 2. New File: `src/app/base/pull-to-refresh/component.ts`

### Why
- Handles touch gestures (`touchstart` / `touchmove` / `touchend`) only when:
  - `!disabled()` (e.g. `noHeaderFooter()` is `false` — never active on `/game/:id`)
  - Device has touch support (`Capacitor.isNativePlatform()` or `'ontouchstart' in window`)
  - Scroll position is at the very top (`scrollTop <= 0`)
  - No CDK overlay/dialog (`.cdk-overlay-pane`) is currently open
- Displays a compact circular pill indicator with arrow rotation -> spinner below the safe-area / sticky header, and triggers a light `@capacitor/haptics` impact when crossing the `72px` release threshold.

### New Code
```ts
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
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
    @if (!disabled() && (pullDistance() > 0 || refreshing())) {
      <div
        class="tw:pointer-events-none tw:fixed tw:left-1/2 tw:top-[calc(env(safe-area-inset-top,0px)+3.75rem)] tw:z-[900] tw:-translate-x-1/2 tw:transition-transform tw:duration-150 tw:ease-out"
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
  public readonly disabled = input<boolean>(false);

  private readonly ptrService = inject(PullToRefreshService);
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
      if (this.disabled() || this.refreshing() || e.touches.length !== 1) return;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return;
      if (document.querySelector('.cdk-overlay-pane')) return;

      this.tracking = true;
      this.startY = e.touches[0].clientY;
      this.crossedThreshold = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!this.tracking || this.disabled() || this.refreshing() || e.touches.length !== 1) return;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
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
      const shouldRefresh = this.pullDistance() >= this.thresholdPx && !this.disabled();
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
      if (this.disabled()) {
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

  private resetPull(): void {
    this.tracking = false;
    this.crossedThreshold = false;
    this.pullDistance.set(0);
  }
}
```

---

## 3. `src/app/area/open/component.ts` & `src/app/area/open/template.html`

### Why
- Mount `<pull-to-refresh-component [disabled]="noHeaderFooter()" />` once in Open Area so every Open Area page gets Pull-to-Refresh while `/game/:id` (`noHeaderFooter() === true`) stays disabled.

### Before (`open/template.html` `L7-L10`)
```html
@let noHeaderFooter = service.state.noHeaderFooter();
<div [class]="noHeaderFooter ? '' : 'tw:flex tw:flex-col tw:min-h-dvh'">
```

### After
```html
@let noHeaderFooter = service.state.noHeaderFooter();
<pull-to-refresh-component [disabled]="noHeaderFooter" />
<div [class]="noHeaderFooter ? '' : 'tw:flex tw:flex-col tw:min-h-dvh'">
```
*(And import `PullToRefreshComponent` in `open/component.ts`.)*

---

## 4. `src/app/module/business/dashboard/service.ts`

### Why
- Register `() => this.state.initGamesWs()` with `PullToRefreshService` so pulling down on the Dashboard refreshes the live game list and rules cleanly without reloading the entire SPA.

### Before (`dashboard/service.ts` `L54-L62`)
```ts
    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
        void this.state.initGamesWs();
```

### After
```ts
    private readonly ptr = inject(PullToRefreshService);
    private readonly destroyRef = inject(DestroyRef);
    ...
    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();
        void this.state.initGamesWs();
        this.ptr.register(() => this.state.initGamesWs(), this.destroyRef);
```

---

## 5. `src/theme/_utility.scss`

### Why
- Prevent Android Chrome from firing its own native page reload alongside our custom Pull-to-Refresh indicator.

### Before (`src/theme/_utility.scss` `L16-L18`)
```scss
html {
  color-scheme: light dark;
}
```

### After
```scss
html {
  color-scheme: light dark;
  /* NEWCODE: prevent browser native pull-to-refresh from colliding with custom PullToRefreshComponent */
  overscroll-behavior-y: contain;
}
```

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. On mobile / Capacitor / Chrome DevTools mobile emulation:
   - On **Dashboard**: scroll to top, pull down > `72px`, release -> spinner appears and `initGamesWs()` refreshes the games list without a full page reload.
   - When scrolled down (`scrollY > 0`): pulling down scrolls normally without triggering refresh.
   - On **`/game/:id`**: pulling down on the board / tiles does **not** trigger Pull-to-Refresh.
