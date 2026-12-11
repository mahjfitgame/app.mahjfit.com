// file: src/app/area/open/state.ts
import { Portal } from "@angular/cdk/portal";
import { computed, inject, Service, signal, WritableSignal } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { SignalStateService } from "@libs/signal-state/service";
import { GlobalProgressBarService } from "@base/global-progress-bar/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { UrlState } from "@libs/url/state";
import { FoundationModuleStateType } from "@libs/foundation/module/type";
import { FoundationModulePath } from "@libs/foundation/module/path";
import { OPEN_AREA_STATE_STORE_KEY } from "@area/open/const";
import { OpenAreaRegistry } from "@area/open/registry";
import { OpenAreaLayoutStateRuntimeEnum } from "@area/open/enum";
import { OpenSlotPortalType } from "@area/open/type";

@Service({ autoProvided: false })
export class OpenAreaLayoutState extends SignalStateService implements FoundationModuleStateType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    /** ⚠ all five are REQUIRED by FoundationModuleStateType, drop one and it won't compile */
    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly gpbs = inject(GlobalProgressBarService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly api = inject(BfwApiService);
    /** app-wide route signals (root singleton, provideUrlModule). ⚠ must stay above `noHeaderFooter` */
    public readonly url = inject(UrlState);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████

    public override readonly storeKey = OPEN_AREA_STATE_STORE_KEY;

    private readonly noHeaderFooterKeys = OpenAreaRegistry.navs()
        .filter((row) => row.no_header_footer)
        .map((row) => row.registry_key);

    // ████ SIGNAL FORM PROPERTIES ██████████████████████████████████████
    // n/a

    // ████ SIGNAL PROPERTIES ███████████████████████████████████████████

    /**
     * true = header and footer are hidden. ⚠ the <router-outlet> never moves
     * url.routeUrl() re-derives once per navigation, so this does too
     */
    public readonly noHeaderFooter = computed<boolean>(() => {
        const path = this.url.routeUrl().split(/[?#;]/)[0];

        return this.noHeaderFooterKeys.some((key) => {
            const base = FoundationModulePath.of(key);
            return path === base || path.startsWith(`${base}/`);
        });
    });

    private readonly _slotHeaderStart = signal<OpenSlotPortalType | null>(null);
    public readonly slotHeaderStart = this._slotHeaderStart.asReadonly();

    private readonly _slotHeaderCenter = signal<OpenSlotPortalType | null>(null);
    public readonly slotHeaderCenter = this._slotHeaderCenter.asReadonly();

    private readonly _slotHeaderEnd = signal<OpenSlotPortalType | null>(null);
    public readonly slotHeaderEnd = this._slotHeaderEnd.asReadonly();

    // ████ STATE DEBUGGER ██████████████████████████████████████████████
    // n/a

    constructor() {
        super();
        this.initializeSignalState();
    }

    // ████ LISTENERS ███████████████████████████████████████████████████

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ SIGNAL METHODS ██████████████████████████████████████████████

    private state(layout: OpenAreaLayoutStateRuntimeEnum): WritableSignal<OpenSlotPortalType | null> {
        switch (layout) {
            case OpenAreaLayoutStateRuntimeEnum.SLOT_HEADER_START:
                return this._slotHeaderStart;
            case OpenAreaLayoutStateRuntimeEnum.SLOT_HEADER_CENTER:
                return this._slotHeaderCenter;
            case OpenAreaLayoutStateRuntimeEnum.SLOT_HEADER_END:
                return this._slotHeaderEnd;
            default:
                throw new Error(`Unknown open area layout: ${layout}`);
        }
    }
    public get(layout: OpenAreaLayoutStateRuntimeEnum): Portal<any> | null {
        return this.state(layout)();
    }
    public set(layout: OpenAreaLayoutStateRuntimeEnum, portal: Portal<unknown>): void {
        this.state(layout).set(portal);
    }
    public clear(layout: OpenAreaLayoutStateRuntimeEnum, portal: Portal<unknown>): void {
        if (this.state(layout)() === portal) {
            this.state(layout).set(null);
        }
    }
    public clearAll(): void {
        this._slotHeaderStart.set(null);
        this._slotHeaderCenter.set(null);
        this._slotHeaderEnd.set(null);
    }

    // ████ SIGNAL DATA VALIDATORS ██████████████████████████████████████
    // n/a

    // ████ REGISTRATION AND CALLBACKS ██████████████████████████████████
    // n/a

    // ████ API CALLS ███████████████████████████████████████████████████
    // n/a

    // ████ WEB SOCKET CALLS ████████████████████████████████████████████
    // n/a
}
