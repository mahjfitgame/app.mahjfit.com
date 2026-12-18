# Phase 8 Before/After Plan: Robust `Game_Loading` & Charleston Voice Playback

## Goal
1. Play `Game_Loading` **only** when starting a new game (`/new-game`), using Web Audio `decodeAudioData` (`offset = 38`, `duration = 8.978s`) so it never falls back to `0s` (`First Right`, `Across`, `First Left`, `Second Left`).
2. Defer the initial Charleston voice (`FIRST RIGHT`) until `Game_Loading` finishes so there is zero overlap.
3. On user join, rejoin, or browser refresh, **skip `Game_Loading`** and play only the exact current Charleston round/direction voice (never stale `ACROSS`).

---

## 1. `src/app/module/business/new-game/service.ts`

Tag new-game navigation with `{ state: { isNewGameStart: true } }`.

### Before (`L87–90`)
```ts
            if (game && game.keyid) {
                await this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(game.keyid));
                return;
            }
```

### After
```ts
            if (game && game.keyid) {
                /* OLDCODE
                await this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(game.keyid));
                OLDCODE */
                /* NEWCODE: mark fresh game start so Game_Loading plays only on new game creation */
                await this.router.navigateByUrl(
                    BMGameInstanceRoute.absolutePath(game.keyid),
                    { state: { isNewGameStart: true } },
                );
                /* NEWCODE */
                return;
            }
```

---

## 2. `src/app/module/business/game/component.ts`

Replace `<audio>` `currentTime = 38` seeking with Web Audio `decodeAudioData` + `source.start(0, 38, duration)`, gate it on `isNewGameStart && !alreadyPlayed`, and expose `isLoadingSoundPlaying` signal so Phaser waits until `Game_Loading` ends before playing `FIRST RIGHT`.

### 2a. Fields (`L33–35`)

#### Before
```ts
  private loadingAudio?: HTMLAudioElement;
  private loadingAudioTimer?: ReturnType<typeof setTimeout>;
```

#### After
```ts
  /* OLDCODE
  private loadingAudio?: HTMLAudioElement;
  private loadingAudioTimer?: ReturnType<typeof setTimeout>;
  OLDCODE */
  /* NEWCODE */
  private loadingAudioCtx?: AudioContext;
  private loadingAudioSource?: AudioBufferSourceNode;
  readonly isLoadingSoundPlaying = signal(false);
  /* NEWCODE */
```

### 2b. `ngOnInit()` (`L144–156`)

#### Before
```ts
    const isRejoin = Boolean((typeof history !== 'undefined' ? history.state as { isRejoin?: boolean } | null : null)?.isRejoin);
    const loadingSoundKey = gkeyid ? `bm_game_loading_played_${gkeyid}` : null;
    const alreadyPlayed = Boolean(loadingSoundKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(loadingSoundKey) === '1');
    if (this.service.state.game_audio_enabled() && !isRejoin && !alreadyPlayed) {
      if (loadingSoundKey && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(loadingSoundKey, '1');
        } catch {
          // Ignore storage quota/privacy mode errors
        }
      }
      this.startLoadingSound();
    }
```

#### After
```ts
    /* OLDCODE
    const isRejoin = Boolean((typeof history !== 'undefined' ? history.state as { isRejoin?: boolean } | null : null)?.isRejoin);
    OLDCODE */
    /* NEWCODE: play Game_Loading only when entering from /new-game (never on join, rejoin, or refresh) */
    const navState = typeof history !== 'undefined' ? history.state as { isNewGameStart?: boolean; isRejoin?: boolean } | null : null;
    const isNewGameStart = Boolean(navState?.isNewGameStart) && !navState?.isRejoin;
    const loadingSoundKey = gkeyid ? `bm_game_loading_played_${gkeyid}` : null;
    const alreadyPlayed = Boolean(loadingSoundKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(loadingSoundKey) === '1');
    if (this.service.state.game_audio_enabled() && isNewGameStart && !alreadyPlayed) {
      if (loadingSoundKey && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(loadingSoundKey, '1');
        } catch {
          // Ignore storage quota/privacy mode errors
        }
      }
      void this.startLoadingSound();
    }
    /* NEWCODE */
```

### 2c. `startLoadingSound()` & `stopLoadingSound()` (`L243–292`)

#### Before
```ts
  private startLoadingSound(): void {
    ...
  }

  private stopLoadingSound(): void {
    ...
  }
```

#### After
```ts
  /* NEWCODE: decode effects sprite via Web Audio API and play exact Game_Loading slice (38s..46.978s) */
  private async startLoadingSound(): Promise<void> {
    this.stopLoadingSound();
    if (typeof AudioContext === "undefined" || typeof fetch === "undefined") return;
    this.isLoadingSoundPlaying.set(true);
    try {
      const probe = typeof Audio !== "undefined" ? new Audio() : null;
      const src = probe?.canPlayType('audio/webm; codecs="opus"')
        ? "assets/sounds/effects.webm"
        : "assets/sounds/effects.mp3";

      const ctx = new AudioContext();
      this.loadingAudioCtx = ctx;
      const res = await fetch(src);
      const buf = await res.arrayBuffer();
      if (this.loadingAudioCtx !== ctx) return;

      const decoded = await ctx.decodeAudioData(buf);
      if (this.loadingAudioCtx !== ctx) return;

      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => undefined);
      }

      const gain = ctx.createGain();
      gain.gain.value = 0.75;
      gain.connect(ctx.destination);

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(gain);
      source.onended = () => {
        if (this.loadingAudioSource === source) {
          this.stopLoadingSound();
        }
      };
      this.loadingAudioSource = source;

      const start = 38;
      const duration = 46.97845804988662 - 38;
      source.start(0, start, duration);
    } catch {
      this.stopLoadingSound();
    }
  }

  private stopLoadingSound(): void {
    if (this.loadingAudioSource) {
      this.loadingAudioSource.onended = null;
      try {
        this.loadingAudioSource.stop();
      } catch {
        // Ignore if already stopped
      }
      this.loadingAudioSource.disconnect();
      this.loadingAudioSource = undefined;
    }
    if (this.loadingAudioCtx) {
      void this.loadingAudioCtx.close().catch(() => undefined);
      this.loadingAudioCtx = undefined;
    }
    this.isLoadingSoundPlaying.set(false);
  }
  /* NEWCODE */
```

---

## 3. `src/app/module/business/game/template.html`

Pass `[isLoadingSoundPlaying]="isLoadingSoundPlaying()"` to `<app-phaser>`.

### Before (`L57`, `L160`)
```html
  <app-phaser class="game-board debug-game-board" [debugSidebarOpen]="isDebugVisible()" />
```
and
```html
<app-phaser />
```

### After
```html
  <app-phaser class="game-board debug-game-board" [debugSidebarOpen]="isDebugVisible()" [isLoadingSoundPlaying]="isLoadingSoundPlaying()" />
```
and
```html
<app-phaser [isLoadingSoundPlaying]="isLoadingSoundPlaying()" />
```

---

## 4. `src/app/module/business/game/phaser/component.ts`

1. Add `readonly isLoadingSoundPlaying = input(false);`.
2. Add an `effect()` watching `isLoadingSoundPlaying()` + `sceneReady()` to emit `"ui:loading-sound-playing"` with the boolean so `scene.ts` defers Charleston voice while `Game_Loading` plays and triggers it immediately when `Game_Loading` ends.
3. Emit `"pass:direction"` **before** `"charleston:state"` in both initial sync (`L1930–1938`) and `resyncSceneState()` (`L3948–3954`).

### 4a. Input & Effect (`L147`, `~L1105`)

#### Before
```ts
  readonly debugSidebarOpen = input(false);
```

#### After
```ts
  readonly debugSidebarOpen = input(false);
  /* NEWCODE */
  readonly isLoadingSoundPlaying = input(false);
  /* NEWCODE */
```

#### After `charlestonState` effect (`~L1105`):
```ts
    /* NEWCODE: keep Phaser informed so Charleston voice waits for Game_Loading to finish */
    effect(() => {
      const playing = this.isLoadingSoundPlaying();
      if (!this.phaser || !this.sceneReady()) return;
      this.phaser.events.emit("ui:loading-sound-playing", playing);
    });
    /* NEWCODE */
```

### 4b. Emit `"pass:direction"` Before `"charleston:state"` (`L1930–1938`, `L3948–3954`)

#### Before
```ts
        const charleston = this.gameState.charlestonState();
        if (charleston) {
          this.phaser?.events.emit("charleston:state", charleston);
        }

        const direction = this.gameState.play_pass_direction();
        if (direction) {
          this.phaser?.events.emit("pass:direction", direction);
        }
```

#### After
```ts
        /* NEWCODE: emit pass:direction before charleston:state so playCharlestonSoundIfNeeded never reads stale ACROSS */
        const direction = this.gameState.play_pass_direction();
        if (direction) {
          this.phaser?.events.emit("pass:direction", direction);
        }

        const charleston = this.gameState.charlestonState();
        if (charleston) {
          this.phaser?.events.emit("charleston:state", charleston);
        }
        /* NEWCODE */
```
*(Same ordering change in `resyncSceneState()` at `L3948–3954`, plus passing `this.isLoadingSoundPlaying()` initially.)*

---

## 5. `src/app/module/business/game/phaser/scenes/scene.ts`

1. Track `private isLoadingSoundPlaying = false;`.
2. Listen to `"ui:loading-sound-playing"` (`create()` + `destroy()`): update `this.isLoadingSoundPlaying`, and when it becomes `false`, call `this.playCharlestonSoundIfNeeded()`.
3. In `playCharlestonSoundIfNeeded()` (`L1513–1540`):
   - Return early if `this.isLoadingSoundPlaying` is `true` (do not set `lastCharlestonSoundKey`).
   - Read `const direction = (this.charlestonState as any)?.direction ?? this.passDirection;` so stale default `ACROSS` is never used.

---

## 6. `src/app/module/business/game/phaser/sound.ts`

Deduplicate `Phaser.Sound.Events.UNLOCKED` listener in `playCharlestonVoice()` (`L237–244`) so only the latest voice key plays once if WebAudio unlocks later.

### Before (`L237–244`)
```ts
    if (this.scene.sound.locked) {
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
        if (this.currentTileVoiceKey === key && this.effectsSprite) {
          this.effectsSprite.play(key, { volume: 1.0 });
        }
      });
      return;
    }
```

### After
```ts
    /* NEWCODE: deduplicate pending UNLOCKED callback so only the latest voice plays once */
    if (this.scene.sound.locked) {
      if (this.pendingCharlestonUnlockHandler) {
        this.scene.sound.off(Phaser.Sound.Events.UNLOCKED, this.pendingCharlestonUnlockHandler);
      }
      this.pendingCharlestonUnlockHandler = () => {
        this.pendingCharlestonUnlockHandler = undefined;
        if (this.currentTileVoiceKey === key && this.effectsSprite && !this.isAudioBlocked()) {
          this.effectsSprite.play(key, { volume: 1.0 });
        }
      };
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, this.pendingCharlestonUnlockHandler);
      return;
    }
    /* NEWCODE */
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc --noEmit` -> exit code `0`.
2. **New Game Start:** `Game_Loading` plays once cleanly (no `0s` `First Right`/`Across`/`First Left`/`Second Left` bleed), then `First Right` plays immediately after `Game_Loading` finishes.
3. **Join / Rejoin / Refresh:** `Game_Loading` does not play; only the current Charleston round/direction voice plays once (e.g. `First Right`, `Across`, `Second Right`, etc.).
