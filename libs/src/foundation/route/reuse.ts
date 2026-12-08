// file: libs/src/foundation/route/reuse.ts
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy } from '@angular/router';
import { FoundationRouteDefaultParamEnum } from './enum';

/**
 * @FoundationRouteReuseStrategy
 * Angular's default, plus: another sub-module scope (…/sub/:frk/:frv) builds a fresh
 * module instance, so its scope, title and crumb never carry over from the previous one.
 */
export class FoundationRouteReuseStrategy extends BaseRouteReuseStrategy {
    public override shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
        return future.routeConfig === curr.routeConfig
            && future.params[FoundationRouteDefaultParamEnum.FRK] === curr.params[FoundationRouteDefaultParamEnum.FRK]
            && future.params[FoundationRouteDefaultParamEnum.FRV] === curr.params[FoundationRouteDefaultParamEnum.FRV];
    }
}
