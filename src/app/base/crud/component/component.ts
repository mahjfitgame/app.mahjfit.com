// file: src/app/base/crud/component/component.ts
import {
  Component,
  inject,
  Injector,
  OnDestroy,
  OnInit,
  
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CdkPortal } from '@angular/cdk/portal';
import { PrivateAreaLayoutDirective } from '@area/private/directive';
import { CrudService } from 'src/app/base/crud/service/entry';
import { CrudComponentModule } from 'src/app/base/crud/component/module';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule } from '@jsverse/transloco';

@Component({
  selector: 'crud-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [
    // routs
    RouterModule,
    CommonModule,

    MatSnackBarModule,
    MatBottomSheetModule,
    MatSidenavModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    TranslocoModule,

    // for parent private area layout slot
    CdkPortal,
    PrivateAreaLayoutDirective,

    // custom components
    CrudComponentModule,
  ],
  providers: [],
})
export class CrudComponent implements OnInit, OnDestroy {
  public readonly service = inject(CrudService);
  private readonly injector = inject(Injector);

  constructor() {
    this.service.setComponentInjector(this.injector);
  }

    public ngOnInit(): void {}
    public ngOnDestroy(): void {
        this.service.paLayout.state.setDefault();
    }
}
