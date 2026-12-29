// file: src/app/base/notify-banner/service.ts
import { inject, Injectable, Service } from "@angular/core";
// NEWCODE: clear alerts on route change
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
// NEWCODE
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { NotifyBannerTypeEnum } from "@base/notify-banner/enum";
import { NotifyBannerAlertType } from "@base/notify-banner/type";
import { NotifyBannerState } from "@base/notify-banner/state";

@Service()
export class NotifyBannerService {
    private currentId = 0;

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);

    public readonly state = inject(NotifyBannerState);

    public readonly NotifyBannerTypeEnum = NotifyBannerTypeEnum;

    /* OLDCODE
    constructor() {}
    OLDCODE */
    /* NEWCODE */
    private readonly router = inject(Router);

    constructor() {
        /*
        the alert list is global, so without this a message raised on one page (contact-us
        "thank you") is still shown on the next page that has a banner (signin).
        alerts flagged persist survive exactly ONE route change (then lose the flag).
        */
        this.router.events
            .pipe(filter((event) => event instanceof NavigationEnd))
            .subscribe(() => {
                const kept = (this.state.alert() ?? [])
                    .filter((alert) => alert.persist)
                    .map((alert) => ({ ...alert, persist: false }));
                this.state.setAlert(kept);
            });
    }
    /* NEWCODE */

    private addAlert(type: NotifyBannerTypeEnum, message: string, durationSec: number, persist = false, scope?: string) {
        const id = this.currentId++;
        // OLDCODE: const newAlert: NotifyBannerAlertType = { id, type, message };
        const newAlert: NotifyBannerAlertType = { id, type, message, persist, scope }; // NEWCODE

        // push new alert to stack
        this.state.pushAlert(newAlert);
        
        // setup auto-dismiss if duration is greater than 0
        if (durationSec > 0) {
            setTimeout(() => {
                this.state.removeAlert(id);
            }, durationSec * 1000);
        }
    }
    // NEWCODE: optional scope on every type, shown only by <notify-banner-component scope="...">
    public success(message: string, durationSec = 30, persist = false, scope?: string) {
        this.addAlert(NotifyBannerTypeEnum.SUCCESS, message, durationSec, persist, scope);
    }
    // NEWCODE: persist = keep it through the next route change
    public error(message: string, durationSec = 0, persist = false, scope?: string) { // 0 means it won't auto-dismiss (good for errors)
        this.addAlert(NotifyBannerTypeEnum.ERROR, message, durationSec, persist, scope);
    }
    public warning(message: string, durationSec = 30, persist = false, scope?: string) {
        this.addAlert(NotifyBannerTypeEnum.WARNING, message, durationSec, persist, scope);
    }
    public info(message: string, durationSec = 30, persist = false, scope?: string) {
        this.addAlert(NotifyBannerTypeEnum.INFO, message, durationSec, persist, scope);
    }
}