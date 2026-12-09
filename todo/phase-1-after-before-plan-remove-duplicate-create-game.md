# Phase 1 – Before & After Plan: Remove Duplicate `createGame()` from Game State

## 1. Overview

A game is now created only from the **New Game** page:

- `src/app/module/business/new-game/state.ts` → `BMNewGameState.createGame(input)`
- It is called from `src/app/module/business/new-game/service.ts` → `onSubmit()`
- After the game is created, the user is sent to `/game/<keyid>`

The old copy `BMGameState.createGame()` in `src/app/module/business/game/state/state.ts` is no longer needed.

### Why the old copy is safe to remove
1. Its only caller is in `game/component.ts`, and that code can never run:
   `ngOnInit()` already sends the user to `/new-game` when there is no game key (lines 97–100),
   so the `else` branch that calls `createGame()` is never reached.
2. The old method had a bug: it worked out the user id but then sent the fixed id `65`
   as owner, dealer and current turn. The new method uses the real signed-in user id.
3. No spec file uses `createGame()`.

---

## 2. Expected Behavior (no change for the user)
- Open `/game` with no key → user goes to `/new-game`.
- Submit the New Game form → game is created → user goes to `/game/<keyid>` → board loads.
- Open `/game/<keyid>` with a bad or ended key → error message → user goes to `/home`.

---

## 3. Files to Modify
1. `src/app/module/business/game/component.ts`
2. `src/app/module/business/game/state/state.ts`
3. `docs/ai/FEATURE_MAP.md`
4. `docs/ai/WORK_LOG.md`

**Do not touch:** `new-game/state.ts`, `new-game/service.ts`, `game/service.ts`, `game/route.ts`, `ws-action-coordinator.ts`.

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/component.ts`
**Location**: `ngOnInit()` (around lines 143–174)

The `else` branch can never run, so we remove it and keep only the "join game" code.

#### BEFORE:
```typescript
    /* NEWCODE */
    const gkeyid = this.gkeyid();
    if (gkeyid) {
      this.loadingMessage.set('Joining game session...');
      this.service.state.setUrlGkeyid(gkeyid);
      const gameStartedResp = await this.service.state.startGame(gkeyid);
      // If game could not be started (e.g. already ended or invalid key), notify and redirect to home
      if (!gameStartedResp) {
        this.notify.error('Unable to start game. The session may have expired.', 'Game Error');
        this.router.navigate(['/home']);
        return;
      }
      this.isLoading.set(false);
      this.boardVisible.set(true);
    } else {
      this.loadingMessage.set('Creating new game...');
      const gameCreatedResp = await this.service.state.createGame();

      if (!gameCreatedResp) {
        this.notify.error('Failed to create a new game session. Please try again.', 'Game Error');
        this.router.navigate(['/home']);
        return;
      }

      if (gameCreatedResp.keyid) {
        //const redirect = GameInstanceRoute.absolutePath(gameCreatedResp.keyid);
        const redirect = BMNewGameRoute.absolutePath();
        this.router.navigateByUrl(redirect);
        return;
      }
    }
    /* NEWCODE */
  }
```

#### AFTER:
```typescript
    /* OLDCODE
    const gkeyid = this.gkeyid();
    if (gkeyid) {
      this.loadingMessage.set('Joining game session...');
      this.service.state.setUrlGkeyid(gkeyid);
      const gameStartedResp = await this.service.state.startGame(gkeyid);
      // If game could not be started (e.g. already ended or invalid key), notify and redirect to home
      if (!gameStartedResp) {
        this.notify.error('Unable to start game. The session may have expired.', 'Game Error');
        this.router.navigate(['/home']);
        return;
      }
      this.isLoading.set(false);
      this.boardVisible.set(true);
    } else {
      this.loadingMessage.set('Creating new game...');
      const gameCreatedResp = await this.service.state.createGame();

      if (!gameCreatedResp) {
        this.notify.error('Failed to create a new game session. Please try again.', 'Game Error');
        this.router.navigate(['/home']);
        return;
      }

      if (gameCreatedResp.keyid) {
        //const redirect = GameInstanceRoute.absolutePath(gameCreatedResp.keyid);
        const redirect = BMNewGameRoute.absolutePath();
        this.router.navigateByUrl(redirect);
        return;
      }
    }
    OLDCODE */
    /* NEWCODE */
    // game key is always set here, empty key already went to /new-game above
    const gkeyid = this.gkeyid();
    this.loadingMessage.set('Joining game session...');
    this.service.state.setUrlGkeyid(gkeyid);
    const gameStartedResp = await this.service.state.startGame(gkeyid);

    // game could not start (ended or wrong key), show error and go home
    if (!gameStartedResp) {
      this.notify.error('Unable to start game. The session may have expired.', 'Game Error');
      this.router.navigate(['/home']);
      return;
    }
    this.isLoading.set(false);
    this.boardVisible.set(true);
    /* NEWCODE */
  }
```

> Note: `BMNewGameRoute` import (line 18) and `NotifyService` are still used, keep them.

---

### File 2: `src/app/module/business/game/state/state.ts`

#### Change 2A – Imports (around lines 13–19)

`GameAllowJoinEnum`, `GameCreateInputDto` and `jwtDecode` were used only by `createGame()`.

> Keep `BotLevelModeEnum`, `GameModeEnum` and `GameCreateOutputDto` – they are still used in this file.
> Keep the `jwt-decode` package in `package.json` – `libs/src/context-profile` still uses it.

##### BEFORE:
```typescript
/* NEWCODE */
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
import { ConfService } from "@libs/conf/service";
/* NEWCODE */
import { jwtDecode } from "jwt-decode";
/* NEWCODE */
import { LogService } from "@libs/log/service";
```

##### AFTER:
```typescript
/* OLDCODE
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateInputDto, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
// GameAllowJoinEnum and GameCreateInputDto removed, game is now created in new-game/state.ts
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameCreateOutputDto, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
import { ConfService } from "@libs/conf/service";
/* OLDCODE
import { jwtDecode } from "jwt-decode";
OLDCODE */
import { LogService } from "@libs/log/service";
```

---

#### Change 2B – `createGame()` method (around lines 2297–2396)

**Important:** this method already has `/* ... */` comments inside it.
If we wrap it with one big `/* OLDCODE ... OLDCODE */`, the first inner `*/` will end the comment too early
and the build will break.
So comment out **every line with `//`** (in VS Code: select the lines and press `Cmd + /`).

##### BEFORE:
```typescript
    public async createGame(): Promise<GameCreateOutputDto | false> {
        try {
            /* OLDCODE
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.PUBLIC,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
            }
            OLDCODE */
            /* OLDCODE
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.ONLY_BOT,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
                // Passing a timestamp enables backend hand hints for bot games
                hint: new Date().toISOString() as any,
            }
            OLDCODE */
            /* NEWCODE */
            // Extract current logged-in user ID
            let currentUserId = 65;
            try {
                if (this.personal_seat_u_id() > 0) {
                    currentUserId = this.personal_seat_u_id();
                } else {
                    const token = this.ctxp.state.statefulToken();
                    if (token) {
                        const decoded: any = jwtDecode(token);
                        const subNum = Number(decoded?.sub);
                        if (!isNaN(subNum) && subNum > 0) {
                            currentUserId = subNum;
                        }
                    }
                }
            } catch (err) {
                console.warn('[createGame] could not get user id', err);
            }

            // Backend Hint System requirements:
            // - allow_join: 1 (ONLY_BOT)
            // - grule_id: 2026 (NMJL 2026 card rules)
            // - mode: 1 (FOUR_PLAYERS)
            // - hint: non-null ISO string timestamp
            const gameCreateInput: GameCreateInputDto = {
                allow_join: GameAllowJoinEnum.ONLY_BOT,
                botlvl_id: BotLevelModeEnum.FAST,
                grule_id: 5,
                mode: GameModeEnum.FOUR_PLAYERS,
                owner_u_id: 65,
                dealer_u_id: 65,
                current_turn_u_id: 65,
                tilest_id: 1,
                // Passing a timestamp enables backend hand hints for bot games
                hint: new Date().toISOString() as any,
            };
            console.log('[createGame] Creating game with input:', gameCreateInput);
            /* NEWCODE */

            const http: BfwApiSdkResponse<GameCreateOutputDto[]> = await this.api.sdk.graphql.game.create({
                selection: {
                    allow_join: true,
                    created: true,
                    current_turn_u_id: true,
                    dealer_u_id: true,
                    deleted: true,
                    id: true,
                    keyid: true,
                    hint: true,
                    mode: true,
                    owner_u_id: true,
                    suspended: true,
                    grule_id: true,
                    tilest_id: true,
                    botlvl_id: true,
                },
                input: [
                    gameCreateInput
                ]
            });

            if (http.data.length > 0) {
                const arrResponse = http.data[0];
                this.setCreatedGame(arrResponse);
                return arrResponse;
            }
        } catch (e: any | BfwApiSdkError) {
            this.log.error('GAME CREATE ERROR', e);
        }
        return false;
    }
```

##### AFTER:
```typescript
    // OLDCODE: createGame moved to new-game/state.ts (BMNewGameState.createGame)
    // public async createGame(): Promise<GameCreateOutputDto | false> {
    //     try {
    //         /* OLDCODE
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.PUBLIC,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //         }
    //         OLDCODE */
    //         /* OLDCODE
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.ONLY_BOT,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //             // Passing a timestamp enables backend hand hints for bot games
    //             hint: new Date().toISOString() as any,
    //         }
    //         OLDCODE */
    //         /* NEWCODE */
    //         // Extract current logged-in user ID
    //         let currentUserId = 65;
    //         try {
    //             if (this.personal_seat_u_id() > 0) {
    //                 currentUserId = this.personal_seat_u_id();
    //             } else {
    //                 const token = this.ctxp.state.statefulToken();
    //                 if (token) {
    //                     const decoded: any = jwtDecode(token);
    //                     const subNum = Number(decoded?.sub);
    //                     if (!isNaN(subNum) && subNum > 0) {
    //                         currentUserId = subNum;
    //                     }
    //                 }
    //             }
    //         } catch (err) {
    //             console.warn('[createGame] could not get user id', err);
    //         }
    //
    //         // Backend Hint System requirements:
    //         // - allow_join: 1 (ONLY_BOT)
    //         // - grule_id: 2026 (NMJL 2026 card rules)
    //         // - mode: 1 (FOUR_PLAYERS)
    //         // - hint: non-null ISO string timestamp
    //         const gameCreateInput: GameCreateInputDto = {
    //             allow_join: GameAllowJoinEnum.ONLY_BOT,
    //             botlvl_id: BotLevelModeEnum.FAST,
    //             grule_id: 5,
    //             mode: GameModeEnum.FOUR_PLAYERS,
    //             owner_u_id: 65,
    //             dealer_u_id: 65,
    //             current_turn_u_id: 65,
    //             tilest_id: 1,
    //             // Passing a timestamp enables backend hand hints for bot games
    //             hint: new Date().toISOString() as any,
    //         };
    //         console.log('[createGame] Creating game with input:', gameCreateInput);
    //         /* NEWCODE */
    //
    //         const http: BfwApiSdkResponse<GameCreateOutputDto[]> = await this.api.sdk.graphql.game.create({
    //             selection: {
    //                 allow_join: true,
    //                 created: true,
    //                 current_turn_u_id: true,
    //                 dealer_u_id: true,
    //                 deleted: true,
    //                 id: true,
    //                 keyid: true,
    //                 hint: true,
    //                 mode: true,
    //                 owner_u_id: true,
    //                 suspended: true,
    //                 grule_id: true,
    //                 tilest_id: true,
    //                 botlvl_id: true,
    //             },
    //             input: [
    //                 gameCreateInput
    //             ]
    //         });
    //
    //         if (http.data.length > 0) {
    //             const arrResponse = http.data[0];
    //             this.setCreatedGame(arrResponse);
    //             return arrResponse;
    //         }
    //     } catch (e: any | BfwApiSdkError) {
    //         this.log.error('GAME CREATE ERROR', e);
    //     }
    //     return false;
    // }
    // OLDCODE end
```

> Keep `public readonly ctxp = inject(ContextProfileService);` – it is harmless and may be used later.

---

### File 3: `docs/ai/FEATURE_MAP.md`
**Location**: `FEAT-001: Game Lifecycle & Bootstrap` (around lines 43–48)

#### BEFORE:
```markdown
  - `BMGameState.createGame()`: GraphQL mutation creating game instance.
  ...
- **Existing Behavior to Preserve**:
  - Accessing `/game` without key creates a game and redirects to `/game/:gkeyid`.
```

#### AFTER:
```markdown
  - `BMNewGameState.createGame(input)` (`new-game/state.ts`): GraphQL mutation creating game instance from the New Game form.
  ...
- **Existing Behavior to Preserve**:
  - Accessing `/game` without key redirects to `/new-game`. The New Game form creates the game and redirects to `/game/:gkeyid`.
```

---

### File 4: `docs/ai/WORK_LOG.md`
**Location**: end of file (add a new entry)

#### AFTER (new entry):
```markdown
---

## [YYYY-MM-DD] Refactor: Remove Duplicate createGame from Game State

- **Problem**: Game creation existed in two places: `BMGameState.createGame()` and `BMNewGameState.createGame()`.
- **Root Cause**: Game creation moved to the New Game page, but the old method was left behind. Its only caller in `BMGameComponent.ngOnInit()` was unreachable.
- **Solution**:
  1. Commented out the unreachable `else` branch in `game/component.ts`.
  2. Commented out `BMGameState.createGame()` and its unused imports (`GameAllowJoinEnum`, `GameCreateInputDto`, `jwtDecode`).
  3. Updated FEAT-001 in `FEATURE_MAP.md`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
```

---

## 5. Testing Checklist
1. `npx tsc --noEmit -p tsconfig.app.json` → no errors.
2. `npm run build.dev` → build passes.
3. `npm test` → all tests pass.
4. Manual:
   - Open `/game` (no key) → goes to `/new-game`.
   - Submit New Game form → goes to `/game/<keyid>` → board loads.
   - Check in DB / network tab: new game `owner_u_id` is the signed-in user (not `65`).
   - Reload `/game/<keyid>` → board loads again.
   - Click Restart → board reloads.
   - Open `/game/wrong-key` → error message → goes to `/home`.

---

## 6. Next Step
See `phase-2-after-before-plan-retire-created-game-cookie.md` to remove the now unused `createdGame` cookie.
