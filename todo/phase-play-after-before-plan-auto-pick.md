# Phase Play – Before & After Plan: Auto Pick Setting & Gameplay Flow

## 1. Overview

Implement **Auto Pick** so that:
1. When a game starts (`startGame` / `publicStart`) or receives WebSocket personal updates (`subscribePersonal`), the client loads `personal.user_preferences.auto_pick` from the backend database.
2. The **Settings** submenu (both Desktop/Tablet dropdown and Mobile action drawer) displays **`Turn Off Auto Pick`** or **`Turn On Auto Pick`** based on the saved preference.
3. Clicking the item toggles `auto_pick` in `BMGameState`, updates the database via `this.api.sdk.graphql.userGamePreferences` (`update`, with `create` fallback if no row exists yet), and updates the menu label.
4. During active gameplay, when `auto_pick` is **On** and it becomes the local player's turn to pick from the wall (`canPickTile()` is `true`), the client automatically triggers the existing pick flow (`instruction-panel:primary-action` → `PhaserScene.handlePrimaryAction()` → `BMGameState.publishPickTile()`).

---

## 2. Questions Before Coding (Static Values & API Confirmation)

Per project rules, no static values will be hardcoded without your confirmation:
1. **Default `tilest_id` if no `user_preferences` row exists yet**:
   - `UserGamePreferencesCreateInputDto` requires `u_id: number` and `tilest_id: number` (there is no enum for `tilest_id` in `@bfw/api-sdk`; it references `TileStyleEntity`).
   - If the backend does not auto-create a `user_preferences` row for new users and we need to call `userGamePreferences.create(...)`, should we:
     - Option A: Fetch the first active `TileStyle` via `this.api.sdk.graphql.tileStyle.find(...)`, OR
     - Option B: Backend always returns/creates `user_preferences` on `publicStart`, so `create` is not needed (or use a constant)?
2. **Auto-pick delay**:
   - A small delay (e.g. `AUTO_PICK_DELAY_MS = 350` in `phaser/const.ts`) lets the player see their turn start and lets previous discard/claim animations settle before picking. Is `350ms` good, or would you prefer another value (or `0ms`)?
3. **BFW API endpoint**:
   - Confirm `this.api.sdk.graphql.userGamePreferences.update(...)` is the intended mutation to persist `auto_pick` (`DateTime` timestamp when On, `null` when Off).

---

## 3. Files to Modify

1. `src/app/module/business/game/state/state.ts`
2. `src/app/module/business/game/phaser/scenes/type.ts`
3. `src/app/module/business/game/phaser/layout/ui.ts`
4. `src/app/module/business/game/phaser/scenes/scene.ts`
5. `src/app/module/business/game/phaser/component.ts`
6. `src/app/module/business/game/phaser/const.ts` (optional `AUTO_PICK_DELAY_MS` constant)

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/state/state.ts`

#### 1A. Import `UserGamePreferencesEntityGSDto` and `UserGamePreferencesUpdateInputSetsDto`
**Before** (lines 19–22):
```ts
/* NEWCODE */
// GameCreateOutputDto removed, createdGame cookie is no longer used
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

**After**:
```ts
/* OLDCODE
// GameCreateOutputDto removed, createdGame cookie is no longer used
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto } from "@bfw/api-sdk/graphql/endpoints/business";
OLDCODE */
/* NEWCODE */
import { BotLevelModeEnum, Game, GameBoatProfileEntityGSDto, GameCharlestoneStageEnum, GameCharlestoneStageEnumAddon, GameDeadHandReasonEnum, GameEngine, GameEngineWs, GameEngineWsToken, GameHandSuggestionItemOutputDto, GameHandSuggestionSegmentOutputDto, GameHandSuggestionsOutputDto, GameModeEnum, GamePersonalClaimOutputGSDto, GamePersonalPassOutputGSDto, GamePersonalSeatEntityGSDto, GamePhaseEnum, GamePhaseFirstRoundDirectionEnum, GamePhaseFirstRoundDirectionEnumAddon, GamePhaseSecondRoundDirectionEnum, GamePlayAction, GamePlayActionEnum, GamePlayActionEnumAddon, GamePlayClaimGSOutputDto, GameRackDeadInfoGSOutputDto, GameRackExposuresMeldEntityGSDto, GameRackIDEnum, GameRackIDEnumAddon, GameService, GameStateGameOutputDto, GameStateOutputDto, GameStatePersonalOutputDto, GameStatePlayOutputDto, GameStatePublicStartInputDto, GameTileEntityGSDto, GameTileOrderEnumAddon, GameTileOrderModeEnum, GameTurnStageEnum, TileEntity, TileEntityGSDto, TileStyleFindInputWhereDto, TileStyleFindOutputDto, UserGamePreferencesEntityGSDto, UserGamePreferencesUpdateInputSetsDto } from "@bfw/api-sdk/graphql/endpoints/business";
/* NEWCODE */
```

#### 1B. Request `user_preferences` in `commonSelectionFields.personal`
**Before** (lines 1618–1644):
```ts
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true,
                // Hand suggestions and tile highlights from server
                hand_suggestions: {
                    ...
                }
            },
```

**After**:
```ts
            personal: {
                pass: {
                    submissions: true,
                    second_votes: true
                },
                claim: true,
                seats: true,
                /* NEWCODE */
                user_preferences: {
                    id: true,
                    u_id: true,
                    tilest_id: true,
                    auto_pick: true,
                    sound_off: true,
                },
                /* NEWCODE */
                // Hand suggestions and tile highlights from server
                hand_suggestions: {
                    ...
                }
            },
```

#### 1C. Add `personal_user_preferences`, `auto_pick_enabled`, and `setAutoPick()`
**Before** (around line 1221 and end of class line 3558):
```ts
    private readonly _cachedHandSuggestions = signal<GameHandSuggestionsOutputDto | null>(null);
```
and at end of `BMGameState` (line 3557):
```ts
    /* NEWCODE */
}
```

**After**:
```ts
    /* NEWCODE */
    // Local override for instant UI feedback while DB update finishes
    private readonly _autoPickOverride = signal<boolean | null>(null);

    public readonly personal_user_preferences = computed<UserGamePreferencesEntityGSDto | undefined>(() => {
        return this.personal()?.user_preferences;
    });

    public readonly auto_pick_enabled = computed<boolean>(() => {
        const override = this._autoPickOverride();
        if (override !== null) return override;
        return Boolean(this.personal_user_preferences()?.auto_pick);
    });
    /* NEWCODE */
```
And in `setPersonal(value)` (clear override when server sends `user_preferences`):
```ts
        /* NEWCODE */
        if (value?.user_preferences !== undefined) {
            this._autoPickOverride.set(null);
        }
        /* NEWCODE */
```
And add `setAutoPick(enabled: boolean)` to `BMGameState`:
```ts
    /* NEWCODE */
    public async setAutoPick(enabled: boolean): Promise<boolean> {
        const previous = this.auto_pick_enabled();
        const prefs = this.personal_user_preferences();
        const uid = prefs?.u_id ?? this.personal_seat_u_id();
        const autoPickValue = enabled ? new Date().toISOString() : null;

        // Update UI immediately
        this._autoPickOverride.set(enabled);

        try {
            const where = prefs?.id
                ? [{ id: { equal: prefs.id } }]
                : uid
                    ? [{ u_id: { equal: uid } }]
                    : null;

            if (!where) {
                this._autoPickOverride.set(previous);
                return false;
            }

            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { auto_pick: autoPickValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                // Keep rollback if no row was updated (or create fallback once tilest_id rule is confirmed)
                this._autoPickOverride.set(previous);
                return false;
            }

            // Sync into _personal so subsequent reads stay consistent
            const currentPersonal = this._personal();
            if (currentPersonal) {
                this._personal.set({
                    ...currentPersonal,
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        auto_pick: autoPickValue,
                    },
                });
            }
            this._autoPickOverride.set(null);
            return true;
        } catch (error) {
            this.log.error('[BMGameState] Failed to update auto_pick preference', error);
            this._autoPickOverride.set(previous);
            return false;
        }
    }
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/scenes/type.ts`

**Before** (lines 163–168):
```ts
  readonly onLocalPlayerPick: () => void;
  /* NEWCODE */
  readonly isWsConnected?: () => boolean;
  readonly onWsBlockedAction?: (actionLabel: string) => void;
  /* NEWCODE */
```

**After**:
```ts
  readonly onLocalPlayerPick: () => void;
  /* NEWCODE */
  readonly onToggleAutoPick?: (enabled: boolean) => void;
  readonly isWsConnected?: () => boolean;
  readonly onWsBlockedAction?: (actionLabel: string) => void;
  /* NEWCODE */
```

---

### File 3: `src/app/module/business/game/phaser/layout/ui.ts`

#### 3A. Track `autoPickEnabled` and provide dynamic Settings items
**Before** (lines 174–178 & 275–290):
```ts
  /* NEWCODE */
  private wallCountRightX = 0;
  private wallCountRowY = 0;
  /* NEWCODE */
```
and:
```ts
  private readonly hudActions = [
    {
      key: "settings" as const,
      icon: "⋯",
      label: "Settings",
      tooltip: "Settings",
      items: [
        "Turn On Microphone",
        "Turn On Game Audio",
        "Change Background",
        "Change Tiles",
        "Restart Game",
        "Call Dead Hand",
        "Help",
      ],
    },
```

**After**:
```ts
  /* NEWCODE */
  private wallCountRightX = 0;
  private wallCountRowY = 0;
  private autoPickEnabled = false;
  /* NEWCODE */
```
Add a simple helper method on `PhaserLayoutUi`:
```ts
  /* NEWCODE */
  private getAutoPickLabel(): string {
    return this.autoPickEnabled ? "Turn Off Auto Pick" : "Turn On Auto Pick";
  }

  private getSettingsItems(): readonly string[] {
    return [
      this.getAutoPickLabel(),
      "Turn On Microphone",
      "Turn On Game Audio",
      "Change Background",
      "Change Tiles",
      "Restart Game",
      "Call Dead Hand",
      "Help",
    ];
  }

  setAutoPickEnabled(enabled: boolean): void {
    if (this.autoPickEnabled === enabled) return;
    this.autoPickEnabled = enabled;
    if (this.activeHudDropdown === "settings" && this.lastLayout) {
      this.layoutHudDropdown(this.lastLayout);
    }
    if (this.mobileActionMenuOpen && this.mobileActionSubmenu === "settings") {
      this.renderOpenMenusNow();
    }
  }
  /* NEWCODE */
```

#### 3B. Use `getSettingsItems()` in `mobileActionDrawerItems()` and `layoutHudDropdown()`
**Before** (`mobileActionDrawerItems`, lines 1345–1367):
```ts
    if (this.mobileActionSubmenu === "settings") {
      const settingsTextures = this.hudActionTextures.settings;
      const settingsAction = this.hudActions.find(
        (action) => action.key === "settings",
      );

      return [
        {
          label: "‹ Back",
          action: "settings",
          normalTexture: settingsTextures.normal,
          activeTexture: settingsTextures.active,
          isSubmenuItem: true,
        },
        ...(settingsAction?.items ?? []).map((label) => ({
          label,
          action: "settings" as const,
          normalTexture: settingsTextures.normal,
          activeTexture: settingsTextures.active,
          isSubmenuItem: true,
        })),
      ];
    }
```

**After**:
```ts
    if (this.mobileActionSubmenu === "settings") {
      const settingsTextures = this.hudActionTextures.settings;
      /* OLDCODE
      const settingsAction = this.hudActions.find(
        (action) => action.key === "settings",
      );
      OLDCODE */
      /* NEWCODE */
      const settingsItems = this.getSettingsItems();
      /* NEWCODE */

      return [
        {
          label: "‹ Back",
          action: "settings",
          normalTexture: settingsTextures.normal,
          activeTexture: settingsTextures.active,
          isSubmenuItem: true,
        },
        /* OLDCODE
        ...(settingsAction?.items ?? []).map((label) => ({
        OLDCODE */
        /* NEWCODE */
        ...settingsItems.map((label) => ({
        /* NEWCODE */
          label,
          action: "settings" as const,
          normalTexture: settingsTextures.normal,
          activeTexture: settingsTextures.active,
          isSubmenuItem: true,
        })),
      ];
    }
```

**Before** (`layoutHudDropdown`, lines 4608–4611):
```ts
    const width = this.dropdownWidthForAction(action.key, fontSize, paddingX);
    const dropdownItems = action.items;
    const height = paddingY * 2 + dropdownItems!.length * itemHeight;
```

**After**:
```ts
    const width = this.dropdownWidthForAction(action.key, fontSize, paddingX);
    /* OLDCODE
    const dropdownItems = action.items;
    OLDCODE */
    /* NEWCODE */
    const dropdownItems = action.key === "settings" ? this.getSettingsItems() : action.items;
    /* NEWCODE */
    const height = paddingY * 2 + dropdownItems!.length * itemHeight;
```

#### 3C. Handle `"Turn Off Auto Pick"` / `"Turn On Auto Pick"` clicks in `handleHtmlDrawerItem` (and Phaser fallback)
**Before** (`handleHtmlDrawerItem`, lines 1024–1029):
```ts
    /* NEWCODE */
    const settingsAction = this.settingsMenuActionForLabel(label);
    this.activeHudDropdown = undefined;
    if (this.lastLayout) this.layoutHudDropdown(this.lastLayout);
    if (settingsAction) this.callbacks.onHamburgerMenuAction?.(settingsAction);
  }
```

**After**:
```ts
    /* NEWCODE */
    if (label === "Turn Off Auto Pick" || label === "Turn On Auto Pick") {
      this.callbacks.onToggleAutoPick?.(!this.autoPickEnabled);
      this.closeMobileDrawers();
      return;
    }
    /* NEWCODE */
    const settingsAction = this.settingsMenuActionForLabel(label);
    this.activeHudDropdown = undefined;
    if (this.lastLayout) this.layoutHudDropdown(this.lastLayout);
    if (settingsAction) this.callbacks.onHamburgerMenuAction?.(settingsAction);
  }
```

---

### File 4: `src/app/module/business/game/phaser/scenes/scene.ts`

**Before** (lines 1259–1262):
```ts
    this.game.events.on("hamburger:html-action", (label: string) => {
      this.uiLayoutManager.handleHtmlDrawerItem(label);
    });
```

**After**:
```ts
    this.game.events.on("hamburger:html-action", (label: string) => {
      this.uiLayoutManager.handleHtmlDrawerItem(label);
    });
    /* NEWCODE */
    this.game.events.on("settings:auto-pick", (enabled: boolean) => {
      this.uiLayoutManager.setAutoPickEnabled(enabled);
    }, this);
    /* NEWCODE */
```

---

### File 5: `src/app/module/business/game/phaser/component.ts`

#### 5A. Wire `onToggleAutoPick` in `TableSceneCallbacks`
**Before** (lines 2501–2505):
```ts
          /* NEWCODE */
          onLocalPlayerPick: () => {
            void this.gameState.publishPickTile();
          },
```

**After**:
```ts
          /* NEWCODE */
          onLocalPlayerPick: () => {
            void this.gameState.publishPickTile();
          },
          onToggleAutoPick: (enabled: boolean) => {
            void this.gameState.setAutoPick(enabled);
          },
```

#### 5B. Sync `auto_pick_enabled()` to Phaser and trigger Auto Pick on `canPickTile()`
**Before** (lines 1659–1670):
```ts
    effect(() => {
      /* NEWCODE */
      const isReady = this.sceneReady();
      const canPick = this.gameState.canPickTile();
      if (!this.phaser || !isReady) return;
      /* NEWCODE */
      this.phaser.events.emit("wall:set-pick-mode", canPick);
    });
```

**After**:
```ts
    effect(() => {
      /* NEWCODE */
      const isReady = this.sceneReady();
      const canPick = this.gameState.canPickTile();
      if (!this.phaser || !isReady) return;
      /* NEWCODE */
      this.phaser.events.emit("wall:set-pick-mode", canPick);
    });

    /* NEWCODE */
    // Keep Phaser Settings menu label synced with user_preferences.auto_pick
    effect(() => {
      const isReady = this.sceneReady();
      const autoPickEnabled = this.gameState.auto_pick_enabled();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("settings:auto-pick", autoPickEnabled);
    });

    // Automatically pick from wall when Auto Pick is On and it is the player's NEED_PICK turn
    effect((onCleanup) => {
      const isReady = this.sceneReady();
      const autoPickEnabled = this.gameState.auto_pick_enabled();
      const canPick = this.gameState.canPickTile();
      const wallCount = this.gameState.play_wall_count();
      const wsConnected = this.gameState.is_ws_connected();
      const pendingAction = this.gameState.pending_ws_action();
      const playRevision = this.gameState.play_revision();

      if (!this.phaser || !isReady || !autoPickEnabled || !canPick) {
        return;
      }
      if (wallCount <= 0 || !wsConnected || pendingAction?.actionType === "pick") {
        return;
      }

      const turnKey = `${playRevision}-${this.gameState.personal_seat_id()}-${wallCount}`;
      if (this.lastAutoPickTurnKey === turnKey) {
        return;
      }

      const timer = setTimeout(() => {
        if (!this.phaser || !this.gameState.auto_pick_enabled() || !this.gameState.canPickTile()) {
          return;
        }
        this.lastAutoPickTurnKey = turnKey;
        this.phaser.events.emit("instruction-panel:primary-action");
      }, AUTO_PICK_DELAY_MS);

      onCleanup(() => clearTimeout(timer));
    });
    /* NEWCODE */
```

---

## 5. Verification Plan

1. **Unit Tests (`npx vitest run`)**:
   - Verify `auto_pick_enabled` reads `personal.user_preferences.auto_pick` (`DateTime` → `true`, `null`/`undefined` → `false`).
   - Verify `setAutoPick()` calls `userGamePreferences.update` with `DateTime` / `null` and rolls back on failure.
2. **Manual / Browser Verification**:
   - Start a game with `auto_pick` enabled in DB → confirm Settings shows `Turn Off Auto Pick` and player auto-picks on `NEED_PICK` turns.
   - Toggle `Turn Off Auto Pick` → `Turn On Auto Pick` in both desktop Settings dropdown and mobile action drawer → confirm DB updates, auto-pick stops, and reloading/starting a new game preserves the saved setting.
