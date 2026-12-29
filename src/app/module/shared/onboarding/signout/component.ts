// file: src/app/module/shared/onboarding/signout/component.ts
import { AfterViewChecked, AfterViewInit, Component, inject, OnDestroy, OnInit } from "@angular/core";
import { JsonPipe, KeyValuePipe } from "@angular/common";
import { MatCardModule } from "@angular/material/card";
import { MatInputModule } from "@angular/material/input";
import { RouterModule } from "@angular/router";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatRadioModule } from '@angular/material/radio';
import { MatRippleModule } from '@angular/material/core';
import { CdkPortal } from "@angular/cdk/portal";
import { AuthAreaLayoutDirective } from "@area/auth/directive";
import { TranslocoModule } from "@jsverse/transloco";
import { NotifyBannerComponent } from "@base/notify-banner/component";
import { SignoutService } from "./service";
import { MatDivider } from "@angular/material/divider";

@Component({
  selector: 'signout-component',
  standalone: true,
  templateUrl: 'template.html',
  styleUrl: 'style.scss',
  imports: [
    //JsonPipe,
    //KeyValuePipe,
    RouterModule,
    //CdkPortal, // OLDCODE
    //AuthAreaLayoutDirective, // OLDCODE
    CdkPortal, // NEWCODE
    AuthAreaLayoutDirective, // NEWCODE
    MatCardModule,
    MatInputModule,
    MatCheckboxModule,
    MatGridListModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatRippleModule,
    MatRadioModule,
    TranslocoModule,
    NotifyBannerComponent,
    MatDivider
],
  // SignoutRoute / SignoutState / SignoutService are root @Service(), see provider.ts
  providers: [],
})
export class SignoutComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
    protected readonly service = inject(SignoutService);
    
    constructor() {}

    public async ngOnInit(): Promise<void> {
      // signout from active session
      await this.service.signout();
    }
    public async ngAfterViewInit(): Promise<void> {}
    public async ngAfterViewChecked(): Promise<void> {}
    public async ngOnDestroy(): Promise<void> {}
}
