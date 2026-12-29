// file: src/app/area/open/directive.ts
import { AfterViewInit, Directive, OnDestroy, inject, input } from '@angular/core';
import { CdkPortal } from '@angular/cdk/portal';
import { OpenAreaLayoutStateRuntimeEnum } from '@area/open/enum';
import { OpenAreaLayoutState } from '@area/open/state';

@Directive({
  selector: 'ng-template[openAreaLayout][cdkPortal]',
  standalone: true,
})
export class OpenAreaLayoutDirective implements AfterViewInit, OnDestroy {
  public readonly openAreaLayout = input.required<OpenAreaLayoutStateRuntimeEnum>({
    alias: 'openAreaLayout',
  });

  protected readonly portal = inject(CdkPortal);
  protected readonly openAreaLayoutState = inject(OpenAreaLayoutState);

  public ngAfterViewInit(): void {
    this.openAreaLayoutState.set(this.openAreaLayout(), this.portal);
  }

  public ngOnDestroy(): void {
    this.openAreaLayoutState.clear(this.openAreaLayout(), this.portal);
  }
}
