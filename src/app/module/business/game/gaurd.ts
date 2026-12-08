import { CanMatchFn, GuardResult, PartialMatchRouteSnapshot, Route, Router, UrlSegment } from "@angular/router";
import { inject } from "@angular/core";
import { BMGameState } from "./state/state";

// file: src/app/module/business/game/gaurd.ts
export class BMGameGuard {
    public static CanMatchVerifyStartGame: CanMatchFn = async (
        route: Route,
        segments: UrlSegment[],
        currentSnapshot: PartialMatchRouteSnapshot
    ): Promise<GuardResult> => {
        const state = inject(BMGameState);
        const router = inject(Router);

        const redirect = '/game';

        await state.whenReady();
        state.startGame();

        // verify game is started
        return true;
    };
}