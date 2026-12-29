# Phase 2 – Before & After Plan: Retire the `createdGame` Cookie

> Do this **after Phase 1** (`phase-1-after-before-plan-remove-duplicate-create-game.md`) is done and tested.

## 1. Overview

`BMGameState` has a cookie-saved signal called `createdGame` (cookie name `cre_game`).
It was filled only by the old `createGame()` method, which Phase 1 removed.

Now:
- Nothing writes to `createdGame` any more.
- The game key always comes from the URL (`/game/<keyid>`).
- But 3 places still read `createdGame()?.keyid` as a last backup for the game key.

### Why clean it up
1. It is dead code and confuses new developers ("where does this value come from?").
2. Some users may still have an old `cre_game` cookie in their browser from an older app version.
   It points to an old game. Today it is never used, but if someone changes the code later
   it could open the wrong game.

### Two parts
- **Part A (now)**: stop reading the cookie, and delete the old cookie once when the game page opens.
- **Part B (next release)**: after users have had the new version for a while, remove the signal fully.

We do it in two parts so the old cookie is deleted from users' browsers first.
If we remove the signal at once, nothing would ever delete that old cookie.

---

## 2. Expected Behavior (no change for the user)
- `/game/<keyid>` loads the game from the URL key only.
- Reconnect / resync uses the current game key or the URL key only.
- "No game found" still shows the error and sends the user to `/home`.

---

## 3. Files to Modify

**Part A**
1. `src/app/module/business/game/state/state.ts`

**Part B**
1. `src/app/module/business/game/state/state.ts`
2. `src/app/module/business/game/enum.ts`
3. `docs/ai/FEATURE_MAP.md`
4. `docs/ai/WORK_LOG.md`

---

## 4. Part A – Before & After Code Snippets

### File 1: `src/app/module/business/game/state/state.ts`

#### Change A1 – `startGame()` (around lines 2416–2417)

##### BEFORE:
```typescript
    public async startGame(keyidParam?: string) {
        try {
            const createdGame = this.createdGame();
            const keyid = keyidParam || this.url_gkeyid() || createdGame?.keyid;

            if (!keyid) {
```

##### AFTER:
```typescript
    public async startGame(keyidParam?: string) {
        try {
            /* OLDCODE
            const createdGame = this.createdGame();
            const keyid = keyidParam || this.url_gkeyid() || createdGame?.keyid;
            OLDCODE */
            /* NEWCODE */
            // game key comes from the url only
            const keyid = keyidParam || this.url_gkeyid();
            /* NEWCODE */

            if (!keyid) {
```

---

#### Change A2 – `resyncGameStateFromServer()` first key read (around line 2001)

> There is an older copy of this method inside an `OLDCODE` block (around line 1967). Leave that one alone.
> Change only the active `NEWCODE` method.

##### BEFORE:
```typescript
    public async resyncGameStateFromServer(): Promise<boolean> {
        if (this.isResyncingAfterReconnect) return false;
        const keyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
        if (!keyid) return false;
```

##### AFTER:
```typescript
    public async resyncGameStateFromServer(): Promise<boolean> {
        if (this.isResyncingAfterReconnect) return false;
        /* OLDCODE
        const keyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
        OLDCODE */
        /* NEWCODE */
        const keyid = this.game_keyid() || this.url_gkeyid();
        /* NEWCODE */
        if (!keyid) return false;
```

---

#### Change A3 – `resyncGameStateFromServer()` second key read (around line 2020)

##### BEFORE:
```typescript
                // Abort if the player exited or switched to another game while HTTP was in-flight
                const activeKeyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
                if (activeKeyid && activeKeyid !== keyid) {
                    return false;
                }
```

##### AFTER:
```typescript
                // Abort if the player exited or switched to another game while HTTP was in-flight
                /* OLDCODE
                const activeKeyid = this.game_keyid() || this.url_gkeyid() || this.createdGame()?.keyid;
                OLDCODE */
                /* NEWCODE */
                const activeKeyid = this.game_keyid() || this.url_gkeyid();
                /* NEWCODE */
                if (activeKeyid && activeKeyid !== keyid) {
                    return false;
                }
```

---

#### Change A4 – `onActivate()` delete the old cookie once (around line 1688)

##### BEFORE:
```typescript
    public override onActivate(): void {
        // later on update bfw api headers as signal state change
        const registerEffect = effect(() => {
            if (!this.ready()) {
                return;
            }
        });

        this.registerDeactivationCleanup(() => registerEffect.destroy());

        // the context authenticated resource resyncs itself, its params track ready() and authenticated()
    }
```

##### AFTER:
```typescript
    public override onActivate(): void {
        // later on update bfw api headers as signal state change
        const registerEffect = effect(() => {
            if (!this.ready()) {
                return;
            }
        });

        this.registerDeactivationCleanup(() => registerEffect.destroy());

        /* NEWCODE */
        // delete the old saved game cookie, it is not used any more
        // wait for saved values to load first, or the old value comes back
        void this.whenReady()
            .then(() => this.clearCreatedGame())
            .catch(() => {
                // page closed before load, nothing to clear
            });
        /* NEWCODE */

        // the context authenticated resource resyncs itself, its params track ready() and authenticated()
    }
```

> `clearCreatedGame()` sets the value to `null`. The signal has `deleteOnNull: true`, so the cookie is deleted.
>
> **Why `whenReady()`:** `onActivate()` runs before saved cookie values are loaded.
> At that moment `createdGame` is still `null`, so calling `clearCreatedGame()` directly does nothing,
> and the old cookie value is loaded right after. Waiting for `whenReady()` clears it after loading.

### Part A Testing Checklist
1. `npx tsc --noEmit -p tsconfig.app.json` → no errors.
2. `npm run build.dev` → build passes.
3. Manual:
   - Before testing, check DevTools → Application → Cookies: an old `cre_game` cookie may exist.
   - Open `/game/<keyid>` → board loads → `cre_game` cookie is gone.
   - Turn the network off and on during a game → game resyncs correctly.
   - Open `/game/wrong-key` → error message → goes to `/home`.

---

## 5. Part B – Before & After Code Snippets (next release)

> Start Part B only after Part A has been live for some time, so most users' old cookies are deleted.

### File 1: `src/app/module/business/game/state/state.ts`

#### Change B1 – `createdGame` signal (around lines 120–151)

The block has no `/* */` comments inside, so one `/* OLDCODE ... OLDCODE */` is safe.

##### BEFORE:
```typescript
    // ████ _createdGame SIGNAL ███████████████████████████████████████████

    // ████ _createdGame SIGNAL ███████████████████████████████████████████
    public readonly createdGame = this.cookiePersistSignal<GameCreateOutputDto | null>(
        BMGameStateFieldEnum.CREATED_GAME,
        null,
        {
            debounceMs: 0,
            crossTab: true,
            validate: this.validateCreatedGame,
            deleteOnNull: true,
            source: {
                path: '/',
            }
        },
    );

    private validateCreatedGame(value: unknown): value is GameCreateOutputDto | null {
        return (typeof value === 'object' && (value as any)?.keyid) || value === null;
    }

    public setCreatedGame(value: GameCreateOutputDto | null | undefined): void {
        if (value) {
            this.createdGame.set(value);
            return;
        }
        this.clearCreatedGame();
    }

    public clearCreatedGame(): void {
        this.createdGame.set(null);
    }
```

##### AFTER:
```typescript
    /* OLDCODE
    // ████ _createdGame SIGNAL ███████████████████████████████████████████

    // ████ _createdGame SIGNAL ███████████████████████████████████████████
    public readonly createdGame = this.cookiePersistSignal<GameCreateOutputDto | null>(
        BMGameStateFieldEnum.CREATED_GAME,
        null,
        {
            debounceMs: 0,
            crossTab: true,
            validate: this.validateCreatedGame,
            deleteOnNull: true,
            source: {
                path: '/',
            }
        },
    );

    private validateCreatedGame(value: unknown): value is GameCreateOutputDto | null {
        return (typeof value === 'object' && (value as any)?.keyid) || value === null;
    }

    public setCreatedGame(value: GameCreateOutputDto | null | undefined): void {
        if (value) {
            this.createdGame.set(value);
            return;
        }
        this.clearCreatedGame();
    }

    public clearCreatedGame(): void {
        this.createdGame.set(null);
    }
    OLDCODE */
```

---

#### Change B2 – `onActivate()` remove the one-time cookie delete (added in Part A)

##### BEFORE:
```typescript
        /* NEWCODE */
        // delete the old saved game cookie, it is not used any more
        // wait for saved values to load first, or the old value comes back
        void this.whenReady()
            .then(() => this.clearCreatedGame())
            .catch(() => {
                // page closed before load, nothing to clear
            });
        /* NEWCODE */
```

##### AFTER:
```typescript
        /* OLDCODE
        // delete the old saved game cookie, it is not used any more
        // wait for saved values to load first, or the old value comes back
        void this.whenReady()
            .then(() => this.clearCreatedGame())
            .catch(() => {
                // page closed before load, nothing to clear
            });
        OLDCODE */
```

---

#### Change B3 – `startGame()` "No game found" response check (around line 2466)

##### BEFORE:
```typescript
                if (isNoGameFound) {
                    this.clearCreatedGame();
                    /* OLDCODE
                    this.router.navigate(['/home']);
                    OLDCODE */
                    /* NEWCODE */
                    // home is at '/', there is no /home url
                    this.router.navigate(BMHomeRoute.absolutePathArr());
                    /* NEWCODE */
                    return false;
                }
```

##### AFTER:
```typescript
                if (isNoGameFound) {
                    /* OLDCODE
                    this.clearCreatedGame();
                    OLDCODE */
                    /* OLDCODE
                    this.router.navigate(['/home']);
                    OLDCODE */
                    /* NEWCODE */
                    // home is at '/', there is no /home url
                    this.router.navigate(BMHomeRoute.absolutePathArr());
                    /* NEWCODE */
                    return false;
                }
```

---

#### Change B4 – `startGame()` catch block (around line 2509)

##### BEFORE:
```typescript
            if (isNoGameFound || error?.status === 400) {
                this.clearCreatedGame();
                /* OLDCODE
                this.router.navigate(['/home']);
                OLDCODE */
                /* NEWCODE */
                // home is at '/', there is no /home url
                this.router.navigate(BMHomeRoute.absolutePathArr());
                /* NEWCODE */
            }
```

##### AFTER:
```typescript
            if (isNoGameFound || error?.status === 400) {
                /* OLDCODE
                this.clearCreatedGame();
                OLDCODE */
                /* OLDCODE
                this.router.navigate(['/home']);
                OLDCODE */
                /* NEWCODE */
                // home is at '/', there is no /home url
                this.router.navigate(BMHomeRoute.absolutePathArr());
                /* NEWCODE */
            }
```

---

#### Change B5 – Import (around line 14)

After B1, `GameCreateOutputDto` is not used any more in this file.
This changes the import line that Phase 1 already updated.

##### BEFORE (line from Phase 1):
```typescript
/* NEWCODE */
// GameAllowJoinEnum and GameCreateInputDto removed, game is now created in new-game/state.ts
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

##### AFTER:
```typescript
/* OLDCODE
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
// GameCreateOutputDto removed, createdGame cookie is no longer used
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

---

### File 2: `src/app/module/business/game/enum.ts`

##### BEFORE:
```typescript
// file: src/app/module/business/game/enum.ts
export enum BMGameStateFieldEnum {
    GAME_KEYID = 'gki',
    TILE_STYLE_ID = 'tilest_id',
    CREATED_GAME = 'cre_game'
};
```

##### AFTER:
```typescript
// file: src/app/module/business/game/enum.ts
export enum BMGameStateFieldEnum {
    GAME_KEYID = 'gki',
    TILE_STYLE_ID = 'tilest_id',
    /* OLDCODE
    CREATED_GAME = 'cre_game'
    OLDCODE */
};
```

> Before this change, search the project for `CREATED_GAME` and `createdGame`.
> The only results should be inside `OLDCODE` comments.

---

### File 3: `docs/ai/FEATURE_MAP.md`
**Location**: `FEAT-001` → State Dependencies (around line 46)

##### BEFORE:
```markdown
- **State Dependencies**: `_urlGkeyid`, `createdGame`, `_game`, `_play`, `_personal`.
```

##### AFTER:
```markdown
- **State Dependencies**: `_urlGkeyid`, `_game`, `_play`, `_personal`.
```

---

### File 4: `docs/ai/WORK_LOG.md`
**Location**: end of file (add one entry for Part A and one for Part B)

##### AFTER (new entry):
```markdown
---

## [YYYY-MM-DD] Refactor: Retire createdGame Cookie (Part A / Part B)

- **Problem**: `BMGameState.createdGame` (cookie `cre_game`) was no longer written after `createGame()` moved to `new-game/state.ts`, but 3 places still read it as a backup game key.
- **Solution**:
  - Part A: Removed `createdGame()?.keyid` backup from `startGame()` and `resyncGameStateFromServer()`. Deleted the old cookie once in `onActivate()`.
  - Part B: Commented out the `createdGame` signal and helpers, the `clearCreatedGame()` calls, the `CREATED_GAME` enum value and the `GameCreateOutputDto` import.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
```

### Part B Testing Checklist
1. `npx tsc --noEmit -p tsconfig.app.json` → no errors.
2. `npm run build.dev` → build passes.
3. `npm test` → all tests pass.
4. Manual:
   - Create a game from `/new-game` → board loads.
   - Reload `/game/<keyid>` → board loads.
   - Click Restart → board reloads.
   - Turn the network off and on during a game → game resyncs.
   - Open `/game/wrong-key` → error message → goes to `/home`.
   - No `cre_game` cookie is created at any point.
