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
