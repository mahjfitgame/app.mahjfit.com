# Phase Play – Before & After Plan: Game Audio (`sound_off`) & Capacitor iOS/Android Support

## 1. Overview

Connect the **Turn On Game Audio / Turn Off Game Audio** Settings submenu item to `personal.user_preferences.sound_off` in the database and control all game audio globally across Web, Capacitor iOS, and Capacitor Android:
1. On game start (`startGame`), `personal.user_preferences.sound_off` is loaded (`DateTime` = audio OFF, `null`/`undefined` = audio ON).
2. `BMGameState.game_audio_enabled` exposes the active audio state (`true` = ON, `false` = OFF).
3. Toggling the Settings item calls `BMGameState.setGameAudio(enabled)` which updates `userGamePreferences.update(...)` (`sound_off: enabled ? null : new Date().toISOString()`), and updates local state only after the API succeeds.
4. `PhaserSound` enforces global mute (`this.scene.sound.mute`), stops active voices/SFX when muted, prevents queued `UNLOCKED` callbacks while muted, unlocks/resumes `AudioContext` on iOS/Android when unmuted via user tap, and handles `document.visibilitychange` so backgrounding the Capacitor app silences audio and foregrounding restores the user's saved preference.

---

## 2. Files to Modify

1. `src/app/module/business/game/state/state.ts`
2. `src/app/module/business/game/phaser/sound.ts`
3. `src/app/module/business/game/phaser/scenes/type.ts`
4. `src/app/module/business/game/phaser/layout/ui.ts`
5. `src/app/module/business/game/phaser/scenes/scene.ts`
6. `src/app/module/business/game/phaser/component.ts`

---

## 3. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/state/state.ts`

#### 1A. Reset `_soundOffOverride` only when switching games in `setPersonal()`
**Before**:
```ts
        if (prevGameKey && nextGameKey && prevGameKey !== nextGameKey) {
            this._cachedHandSuggestions.set(null);
            /* NEWCODE */
            this._autoPickOverride.set(null);
            /* NEWCODE */
        }
```

**After**:
```ts
        if (prevGameKey && nextGameKey && prevGameKey !== nextGameKey) {
            this._cachedHandSuggestions.set(null);
            /* NEWCODE */
            this._autoPickOverride.set(null);
            this._soundOffOverride.set(null);
            /* NEWCODE */
        }
```

#### 1B. Add `_soundOffOverride`, `game_audio_enabled`, and `setGameAudio(enabled)`
**Before**:
```ts
    public readonly auto_pick_enabled = computed<boolean>(() => {
        const override = this._autoPickOverride();
        if (override !== null) return override;
        return Boolean(this.personal_user_preferences()?.auto_pick);
    });
```
and at the end of `BMGameState`:
```ts
    }
    /* NEWCODE */
}
```

**After**:
```ts
    public readonly auto_pick_enabled = computed<boolean>(() => {
        const override = this._autoPickOverride();
        if (override !== null) return override;
        return Boolean(this.personal_user_preferences()?.auto_pick);
    });

    /* NEWCODE */
    // Confirmed session override after userGamePreferences.update succeeds
    private readonly _soundOffOverride = signal<boolean | null>(null);

    public readonly game_audio_enabled = computed<boolean>(() => {
        const override = this._soundOffOverride();
        if (override !== null) return !override;
        return !Boolean(this.personal_user_preferences()?.sound_off);
    });
    /* NEWCODE */
```
And add `setGameAudio(enabled: boolean)`:
```ts
    /* NEWCODE */
    public async setGameAudio(enabled: boolean): Promise<boolean> {
        const prefs = this.personal_user_preferences();
        const uid = prefs?.u_id ?? this.personal_seat_u_id();
        const soundOffValue = enabled ? null : new Date().toISOString();

        try {
            const where = prefs?.id
                ? [{ id: { equal: String(prefs.id) } }]
                : uid
                    ? [{ u_id: { equal: String(uid) } }]
                    : null;

            if (!where) {
                this.log.warn('[BMGameState] setGameAudio aborted: missing user_preferences id and u_id');
                return false;
            }

            const resp = await this.api.sdk.graphql.userGamePreferences.update({
                selection: { affected: true },
                input: {
                    where,
                    sets: { sound_off: soundOffValue } as unknown as UserGamePreferencesUpdateInputSetsDto,
                },
            });

            if (!resp.data?.affected) {
                this.log.warn('[BMGameState] setGameAudio update affected 0 rows', resp);
                return false;
            }

            // Update local state only after the database update succeeds
            this._soundOffOverride.set(!enabled);
            const currentPersonal = this._personal();
            if (currentPersonal) {
                this._personal.set({
                    ...currentPersonal,
                    user_preferences: {
                        ...(currentPersonal.user_preferences ?? {}),
                        sound_off: soundOffValue,
                    },
                });
            }
            return true;
        } catch (error) {
            this.log.error('[BMGameState] Failed to update sound_off preference', error);
            return false;
        }
    }
    /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/sound.ts`

#### 2A. Add global mute state, iOS/Android unlock/resume, and `visibilitychange` lifecycle
**Before**:
```ts
  private sfxReady = false;
  private tilesSprite?: Phaser.Sound.BaseSound | any;
  private effectsSprite?: Phaser.Sound.BaseSound | any;

  constructor(private readonly scene: Phaser.Scene, private readonly onHaptic?: (type: GameHapticType) => void) { }
```
and in `create()` / `destroy()`:
```ts
  create(): void { 
    this.createSoundPools(); 
    this.tilesSprite = this.scene.sound.addAudioSprite('tiles');
    this.effectsSprite = this.scene.sound.addAudioSprite('effects');
  }
  destroy(): void { 
    if (this.tilesSprite?.isPlaying) this.tilesSprite.stop(); 
    if (this.effectsSprite?.isPlaying) this.effectsSprite.stop();
    this.tilesSprite?.destroy();
    this.effectsSprite?.destroy();
    this.currentTileVoice = undefined; 
    this.currentTileVoiceKey = undefined;
  }
```

**After**:
```ts
  private sfxReady = false;
  private tilesSprite?: Phaser.Sound.BaseSound | any;
  private effectsSprite?: Phaser.Sound.BaseSound | any;
  /* NEWCODE */
  private muted = false;
  private backgrounded = false;
  private readonly handleVisibilityChange = (): void => {
    if (typeof document === "undefined") return;
    this.backgrounded = document.hidden;
    if (this.backgrounded) {
      this.stopAllActiveAudio();
      this.applyMuteState();
      return;
    }
    this.applyMuteState();
    if (!this.muted) {
      this.unlockAudioContext();
    }
  };
  /* NEWCODE */

  constructor(private readonly scene: Phaser.Scene, private readonly onHaptic?: (type: GameHapticType) => void) { }
```
And in `create()` / `destroy()` + helper methods:
```ts
  create(): void { 
    this.createSoundPools(); 
    this.tilesSprite = this.scene.sound.addAudioSprite('tiles');
    this.effectsSprite = this.scene.sound.addAudioSprite('effects');
    /* NEWCODE */
    this.applyMuteState();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
    /* NEWCODE */
  }
  destroy(): void { 
    /* NEWCODE */
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    }
    this.stopAllActiveAudio();
    /* NEWCODE */
    if (this.tilesSprite?.isPlaying) this.tilesSprite.stop(); 
    if (this.effectsSprite?.isPlaying) this.effectsSprite.stop();
    this.tilesSprite?.destroy();
    this.effectsSprite?.destroy();
    this.currentTileVoice = undefined; 
    this.currentTileVoiceKey = undefined;
  }

  /* NEWCODE */
  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAllActiveAudio();
    }
    this.applyMuteState();
    if (!muted && !this.backgrounded) {
      this.unlockAudioContext();
    }
  }

  private isAudioBlocked(): boolean {
    return this.muted || this.backgrounded;
  }

  private applyMuteState(): void {
    if (!this.scene?.sound) return;
    this.scene.sound.mute = this.muted || this.backgrounded;
  }

  private stopAllActiveAudio(): void {
    if (this.tilesSprite?.isPlaying) this.tilesSprite.stop();
    if (this.effectsSprite?.isPlaying) this.effectsSprite.stop();
    if (this.currentTileVoice?.isPlaying) this.currentTileVoice.stop();
    this.currentTileVoice = undefined;
    this.currentTileVoiceKey = undefined;
    for (const pool of this.sfxPools.values()) {
      for (const sound of pool) {
        if (sound.isPlaying) sound.stop();
      }
    }
  }

  private unlockAudioContext(): void {
    const soundMgr = this.scene?.sound as (Phaser.Sound.BaseSoundManager & {
      context?: AudioContext;
      unlock?: () => void;
    }) | undefined;
    if (!soundMgr) return;
    if (soundMgr.locked && typeof soundMgr.unlock === "function") {
      soundMgr.unlock();
    }
    if (soundMgr.context && soundMgr.context.state === "suspended") {
      void soundMgr.context.resume().catch(() => undefined);
    }
  }
  /* NEWCODE */
```

#### 2B. Guard every playback method in `PhaserSound`
**Before** (`playTileDiscardVoice`, `playCharlestonVoice`, `playCharlestonStopVoice`, `playJokerExchange`, `playSfx`):
```ts
  playTileDiscardVoice(soundKey?: string): void {
    if (!soundKey || !this.tilesSprite || this.scene.time.now - this.lastTileVoiceAt < 80) return;
    ...
  }
  playCharlestonVoice(key: string): void {
    if (!this.effectsSprite) return;
    ...
  }
  playCharlestonStopVoice(): void {
    if (!this.effectsSprite) return;
    ...
  }
  playJokerExchange(): void {
    if (this.effectsSprite) { ... }
  }
  playSfx(id: TableSfxId): void {
    const config = this.sfxConfig[id];
    ...
  }
```

**After**:
Add `if (this.isAudioBlocked()) return;` at the top of each of the 5 playback methods (`playTileDiscardVoice`, `playCharlestonVoice`, `playCharlestonStopVoice`, `playJokerExchange`, `playSfx`) so no audio plays or queues while muted or backgrounded.

---

### File 3: `src/app/module/business/game/phaser/scenes/type.ts`

#### 3A. Add `onToggleGameAudio` to `TableSceneCallbacks` and `UiLayoutCallbacks`
**Before**:
```ts
  readonly onToggleAutoPick?: (enabled: boolean) => void;
```
(in both `TableSceneCallbacks` and `UiLayoutCallbacks`)

**After**:
```ts
  readonly onToggleAutoPick?: (enabled: boolean) => void;
  /* NEWCODE */
  readonly onToggleGameAudio?: (enabled: boolean) => void;
  /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/layout/ui.ts`

#### 4A. Track `gameAudioEnabled`, dynamic label, and click handlers
**Before**:
```ts
  private autoPickEnabled = false;
```
and in `getSettingsItems()`:
```ts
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
```

**After**:
```ts
  private autoPickEnabled = false;
  /* NEWCODE */
  private gameAudioEnabled = true;
  /* NEWCODE */
```
And add `getGameAudioLabel()`, `setGameAudioEnabled(enabled)`, and update `getSettingsItems()`:
```ts
  /* NEWCODE */
  private getGameAudioLabel(): string {
    return this.gameAudioEnabled ? "Turn Off Game Audio" : "Turn On Game Audio";
  }

  setGameAudioEnabled(enabled: boolean): void {
    if (this.gameAudioEnabled === enabled) return;
    this.gameAudioEnabled = enabled;
    if (this.activeHudDropdown === "settings" && this.lastLayout) {
      this.layoutHudDropdown(this.lastLayout);
    }
    if (this.mobileActionMenuOpen && this.mobileActionSubmenu === "settings") {
      this.renderOpenMenusNow();
    }
  }
  /* NEWCODE */
```
Update `getSettingsItems()` to use `this.getGameAudioLabel()`, and handle `"Turn On Game Audio"` / `"Turn Off Game Audio"` in `handleHtmlDrawerItem`, `createMobileActionMenu`, and `layoutHudDropdown`:
```ts
    /* NEWCODE */
    if (label === "Turn On Game Audio" || label === "Turn Off Game Audio") {
      const nextEnabled = label === "Turn On Game Audio";
      this.callbacks.onToggleGameAudio?.(nextEnabled);
      this.closeMobileDrawers();
      return;
    }
    /* NEWCODE */
```

---

### File 5: `src/app/module/business/game/phaser/scenes/scene.ts`

**Before**:
```ts
      onToggleAutoPick: (enabled) => this.callbacks.onToggleAutoPick?.(enabled),
```
and:
```ts
    this.game.events.on("settings:auto-pick", (enabled: boolean) => {
      this.uiLayoutManager.setAutoPickEnabled(enabled);
    }, this);
```

**After**:
```ts
      onToggleAutoPick: (enabled) => this.callbacks.onToggleAutoPick?.(enabled),
      /* NEWCODE */
      onToggleGameAudio: (enabled) => this.callbacks.onToggleGameAudio?.(enabled),
      /* NEWCODE */
```
and:
```ts
    this.game.events.on("settings:auto-pick", (enabled: boolean) => {
      this.uiLayoutManager.setAutoPickEnabled(enabled);
    }, this);
    /* NEWCODE */
    this.game.events.on("settings:game-audio", (enabled: boolean) => {
      this.uiLayoutManager.setGameAudioEnabled(enabled);
      this.soundManager.setMuted(!enabled);
    }, this);
    /* NEWCODE */
```

---

### File 6: `src/app/module/business/game/phaser/component.ts`

**Before**:
```ts
    // Keep Phaser Settings menu label synced with user_preferences.auto_pick
    effect(() => {
      const isReady = this.sceneReady();
      const autoPickEnabled = this.gameState.auto_pick_enabled();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("settings:auto-pick", autoPickEnabled);
    });
```
and in `TableSceneCallbacks`:
```ts
          onToggleAutoPick: (enabled: boolean) => {
            this.zone.run(() => {
              void this.gameState.setAutoPick(enabled);
            });
          },
```

**After**:
```ts
    // Keep Phaser Settings menu label synced with user_preferences.auto_pick
    effect(() => {
      const isReady = this.sceneReady();
      const autoPickEnabled = this.gameState.auto_pick_enabled();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("settings:auto-pick", autoPickEnabled);
    });

    /* NEWCODE */
    // Keep Phaser Settings menu label and PhaserSound mute synced with user_preferences.sound_off
    effect(() => {
      const isReady = this.sceneReady();
      const gameAudioEnabled = this.gameState.game_audio_enabled();
      if (!this.phaser || !isReady) return;
      this.phaser.events.emit("settings:game-audio", gameAudioEnabled);
    });
    /* NEWCODE */
```
and in `TableSceneCallbacks`:
```ts
          onToggleAutoPick: (enabled: boolean) => {
            this.zone.run(() => {
              void this.gameState.setAutoPick(enabled);
            });
          },
          /* NEWCODE */
          onToggleGameAudio: (enabled: boolean) => {
            this.zone.run(() => {
              void this.gameState.setGameAudio(enabled);
            });
          },
          /* NEWCODE */
```

---

## 4. Verification Plan

1. `tsc --noEmit` (Node v24.16.0): 0 TypeScript errors.
2. **Web & Desktop**:
   - Start a game with `sound_off = null` → Settings shows `"Turn Off Game Audio"` and all SFX/tile voices play.
   - Click `"Turn Off Game Audio"` → `userGamePreferences.update` sets `sound_off` to ISO timestamp, label updates to `"Turn On Game Audio"`, and all audio stops immediately.
   - Refresh/start a new game → starts muted and shows `"Turn On Game Audio"`.
3. **Capacitor iOS & Android**:
   - Tap `"Turn On Game Audio"` → `AudioContext` unlocks/resumes immediately on that gesture and subsequent tile/SFX audio plays.
   - Background the app (Home / app switch) → audio mutes/stops immediately; return to foreground → stays muted if `sound_off` is set, or resumes `AudioContext` cleanly if audio is On.
