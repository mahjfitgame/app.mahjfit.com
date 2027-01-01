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
      <!-- OLDCODE: tw:-translate-x-1/2 (Tailwind v4 translate property) doubled the -50% offset from [style.transform] translate3d(-50%, ...)
      <div
        class="tw:pointer-events-none tw:fixed tw:left-1/2 tw:top-[calc(env(safe-area-inset-top,0px)+3.75rem)] tw:z-[1000] tw:-translate-x-1/2 tw:transition-transform tw:duration-150 tw:ease-out"
        [style.transform]="
          'translate3d(-50%, ' + (refreshing() ? 16 : Math.min(pullDistance() * 0.55, 56)) + 'px, 0)'
        "
        aria-live="polite"
      >
      OLDCODE -->
      <!-- NEWCODE: horizontal centering handled solely by translate3d(-50%, ..., 0) -->
      <div
        class="tw:pointer-events-none tw:fixed tw:left-1/2 tw:top-[calc(env(safe-area-inset-top,0px)+3.75rem)] tw:z-[1000] tw:transition-transform tw:duration-150 tw:ease-out"
        [style.transform]="
          'translate3d(-50%, ' + (refreshing() ? 16 : Math.min(pullDistance() * 0.55, 56)) + 'px, 0)'
        "
        aria-live="polite"
      >
      <!-- NEWCODE -->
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
  protected readonly Math = Math;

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
