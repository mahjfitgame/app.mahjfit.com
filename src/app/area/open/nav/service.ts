// file: src/app/area/open/nav/service.ts
import { inject, Service } from '@angular/core';
import { FoundationNavPositionEnum } from '@libs/foundation/nav/enum';
import { OpenNavState } from '@area/open/nav/state';

@Service({ autoProvided: false })
export class OpenNavService {
    public FoundationNavPositionEnum = FoundationNavPositionEnum;

    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public readonly state = inject(OpenNavState);
}
