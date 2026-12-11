// file: src/app/area/open/service.ts
import { inject, Service } from "@angular/core";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { UtilityService } from "@libs/utility/service";
import { FoundationNavPositionEnum } from "@libs/foundation/nav/enum";
import { OpenAreaLayoutState } from "@area/open/state";
import { OPEN_AREA_UI } from "@area/open/const";
import { BMHomeRoute } from "@module/business/home/route";
import { SigninRoute } from "@module/shared/preboarding/signin/route";
import { SignupRoute } from "@module/shared/preboarding/signup/route";

@Service({ autoProvided: false })
export class OpenAreaLayoutService {

    public FoundationNavPositionEnum = FoundationNavPositionEnum;
    public readonly ui = OPEN_AREA_UI;

    public readonly state = inject(OpenAreaLayoutState);

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly ctxp = inject(ContextProfileService);
    public readonly utility = inject(UtilityService);

    /**
     * logo + auth links. menu urls live in nav/state.ts
     * ⚠ class fields are safe (Rule 7): DI builds this after AreaRoute.routes() filled FoundationModulePath
     */
    public readonly homeUrl = BMHomeRoute.absolutePathArr();
    public readonly signinUrl = SigninRoute.absolutePathArr();
    public readonly signupUrl = SignupRoute.absolutePathArr();

    constructor() {}
}
