// file: src/app/module/business/game/phaser/scenes/managers/sound.ts
import Phaser from "phaser";
import { GameHapticType } from "../type";
import { TableSfxConfig, TableSfxId } from "./scenes/type";



/** Owns sound playback and haptic feedback for the table scene. */
export class PhaserSound {
  private readonly tileVoiceVolume = 0.85;
  private readonly tileVoiceKeys = ["1-bam", "2-bam", "3-bam", "4-bam", "5-bam", "6-bam", "7-bam", "8-bam", "9-bam", "1-crack", "2-crack", "3-crack", "4-crack", "5-crack", "6-crack", "7-crack", "8-crack", "9-crack", "1-dot", "2-dot", "3-dot", "4-dot", "5-dot", "6-dot", "7-dot", "8-dot", "9-dot", "east", "south", "west", "north", "red", "green", "soap", "joker", "flower"] as const;
  /* OLDCODE
  private readonly charlestonVoiceKeys = ["first-right", "across", "first-left", "second-left", "final-right", "optional-across", "stop-the-chaleston"] as const;
  OLDCODE */
  /* NEWCODE */
  private readonly charlestonVoiceKeys = ["first-right", "across", "first-left", "second-left", "second-across", "final-right", "optional-across", "stop-the-chaleston"] as const;
  /* NEWCODE */
  private readonly tileVoiceSounds = new Map<string, Phaser.Sound.BaseSound>();
  private readonly charlestonVoiceSounds = new Map<string, Phaser.Sound.BaseSound>();
  private currentTileVoice?: Phaser.Sound.BaseSound;
  private currentTileVoiceKey?: string;
  private lastTileVoiceAt = 0;
  /* NEWCODE */
  private pendingCharlestonUnlockHandler?: () => void;
  /* NEWCODE */
  /* OLDCODE
  private readonly sfxConfig: Record<TableSfxId, TableSfxConfig> = {
    "tile-select": { key: "tile-select", urls: [], volume: 0.45, poolSize: 3, throttleMs: 35 },
    "tile-pass-waiting": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 3, throttleMs: 35 },
    "tile-return": { key: "tile-drop", urls: [], volume: 0.45, poolSize: 2, throttleMs: 45 },
    "tile-drop": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    pass: { key: "pass", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "pick-tile": { key: "pick-tile", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    "call": { key: "call", urls: [], volume: 0.65, poolSize: 1, throttleMs: 2000 },
  };
  OLDCODE */
  /* OLDCODE
  private readonly sfxConfig: Record<TableSfxId, TableSfxConfig> = {
    "tile-select": { key: "tile-select", urls: [], volume: 0.45, poolSize: 3, throttleMs: 35 },
    "tile-pass-waiting": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 3, throttleMs: 35 },
    "tile-return": { key: "tile-drop", urls: [], volume: 0.45, poolSize: 2, throttleMs: 45 },
    "tile-drop": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    pass: { key: "charleston_pass", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "pick-tile": { key: "select_pick_tile", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    call: { key: "call", urls: [], volume: 0.65, poolSize: 1, throttleMs: 2000 },
    "charleston-pass": { key: "charleston_pass", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "dead-hand": { key: "dead_hand", urls: [], volume: 0.7, poolSize: 1, throttleMs: 200 },
    skip: { key: "skip", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "sort-rank": { key: "sort_rank", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "sort-suit": { key: "sort_suit", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "wall-game": { key: "wall-game", urls: [], volume: 0.8, poolSize: 1, throttleMs: 500 },
    mahjong: { key: "mahjong", urls: [], volume: 0.85, poolSize: 1, throttleMs: 500 },
    "joker-exchange": { key: "joker_exchange", urls: [], volume: 0.8, poolSize: 1, throttleMs: 150 },
    hint: { key: "hint", urls: [], volume: 0.65, poolSize: 1, throttleMs: 200 },
    error_01: { key: "error_01", urls: [], volume: 0.7, poolSize: 1, throttleMs: 100 },
    "join-game-request": { key: "Join_Game_Request", urls: [], volume: 0.85, poolSize: 1, throttleMs: 300 },
  };
  OLDCODE */
  /* NEWCODE */
  private readonly sfxConfig: Record<TableSfxId, TableSfxConfig> = {
    "tile-select": { key: "tile-select", urls: [], volume: 0.45, poolSize: 3, throttleMs: 35 },
    "tile-pass-waiting": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 3, throttleMs: 35 },
    "tile-return": { key: "tile-drop", urls: [], volume: 0.45, poolSize: 2, throttleMs: 45 },
    "tile-drop": { key: "tile-drop", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    pass: { key: "charleston_pass", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "pick-tile": { key: "select_pick_tile", urls: [], volume: 0.5, poolSize: 2, throttleMs: 45 },
    call: { key: "call", urls: [], volume: 0.65, poolSize: 1, throttleMs: 2000 },
    "charleston-pass": { key: "charleston_pass", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "dead-hand": { key: "dead_hand", urls: [], volume: 0.7, poolSize: 1, throttleMs: 200 },
    skip: { key: "skip", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "sort-rank": { key: "sort_rank", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "sort-suit": { key: "sort_suit", urls: [], volume: 0.65, poolSize: 1, throttleMs: 150 },
    "wall-game": { key: "wall_game_sound", urls: [], volume: 0.8, poolSize: 1, throttleMs: 500 },
    mahjong: { key: "mahjongg", urls: [], volume: 0.85, poolSize: 1, throttleMs: 500 },
    "joker-exchange": { key: "joker_exchange", urls: [], volume: 0.8, poolSize: 1, throttleMs: 150 },
    hint: { key: "hint", urls: [], volume: 0.65, poolSize: 1, throttleMs: 200 },
    error_01: { key: "error_01", urls: [], volume: 0.7, poolSize: 1, throttleMs: 100 },
    "join-game-request": { key: "Join_Game_Request", urls: [], volume: 0.85, poolSize: 1, throttleMs: 300 },
  };
  /* NEWCODE */
  private readonly sfxPools = new Map<TableSfxId, Phaser.Sound.BaseSound[]>();
  private readonly sfxPoolCursor = new Map<TableSfxId, number>();
  private readonly lastSfxAt = new Map<TableSfxId, number>();
  private sfxReady = false;
  private tilesSprite?: Phaser.Sound.BaseSound | any;
  private effectsSprite?: Phaser.Sound.BaseSound | any;
  /* NEWCODE */
  private readonly bgmKey = "bgm-paper-vinyl";
  //private readonly bgmUrl = "assets/sounds/bm-paper_vinyl.mp3";
  //private readonly bgmUrl = "assets/sounds/bm-paper_vinyl-700KB.mp3";
  private readonly bgmUrl = "assets/sounds/bm-paper_vinyl-compressed.mp3";

  /* OLDCODE
  private readonly bgmBaseVolume = 0.18;
  private readonly bgmDuckVolume = 0.06;
  OLDCODE */
  /* NEWCODE */
  private readonly bgmBaseVolume = 0.08;
  private readonly bgmDuckVolume = 0.06;
  /* NEWCODE */
  private readonly duckingSfxIds = new Set<TableSfxId>([
    "call",
    "charleston-pass",
    "pass",
    "dead-hand",
    "skip",
    "sort-rank",
    "sort-suit",
    "wall-game",
    "mahjong",
    "joker-exchange",
    "hint",
    "error_01",
    "join-game-request",
  ]);
  private bgmSound?: (Phaser.Sound.BaseSound & { setVolume?: (v: number) => unknown; volume?: number; isPaused?: boolean });
  private bgmShouldPlay = false;
  private bgmCurrentVolume = 0;
  private bgmDuckCount = 0;
  private bgmVolumeTween?: Phaser.Tweens.Tween;
  private pendingBgmUnlockHandler?: () => void;
  private readonly bgmDuckTimers = new Set<ReturnType<typeof setTimeout>>();
  /* NEWCODE */
  private muted = false;
  private backgrounded = false;
  /* OLDCODE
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
  OLDCODE */
  /* NEWCODE */
  private readonly handleVisibilityChange = (): void => {
    if (typeof document === "undefined") return;
    this.backgrounded = document.hidden;
    if (this.backgrounded) {
      this.stopAllActiveAudio();
      this.applyMuteState();
      this.syncBackgroundMusic();
      return;
    }
    this.applyMuteState();
    if (!this.muted) {
      this.unlockAudioContext();
    }
    this.syncBackgroundMusic();
  };
  /* NEWCODE */

  constructor(private readonly scene: Phaser.Scene, private readonly onHaptic?: (type: GameHapticType) => void) { }

  preload(): void {
    if (!this.scene.cache.json.exists('tiles')) {
      this.scene.load.audioSprite('tiles', 'assets/sounds/tiles.json', ['assets/sounds/tiles.webm', 'assets/sounds/tiles.mp3']);
    }
    if (!this.scene.cache.json.exists('effects')) {
      this.scene.load.audioSprite('effects', 'assets/sounds/effects.json', ['assets/sounds/effects.webm', 'assets/sounds/effects.mp3']);
    }
    /* NEWCODE */
    if (!this.scene.cache.audio.exists(this.bgmKey)) {
      this.scene.load.audio(this.bgmKey, this.bgmUrl);
    }
    /* NEWCODE */
    /* OLDCODE
    this.scene.load.audio('joker_exchange', 'assets/sounds/joker_exchange.mp3');
    OLDCODE */
  }
  create(): void {
    this.createSoundPools();
    this.tilesSprite = this.scene.sound.addAudioSprite('tiles');
    this.effectsSprite = this.scene.sound.addAudioSprite('effects');
    /* NEWCODE */
    if (this.scene.cache.audio.exists(this.bgmKey)) {
      this.bgmSound = this.scene.sound.add(this.bgmKey, { loop: true, volume: 0 }) as any;
    }
    /* NEWCODE */
    /* NEWCODE */
    this.applyMuteState();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
    /* NEWCODE */
    /* NEWCODE */
    this.syncBackgroundMusic();
    /* NEWCODE */
  }
  destroy(): void {
    /* NEWCODE */
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    }
    if (this.pendingBgmUnlockHandler) {
      this.scene?.sound?.off(Phaser.Sound.Events.UNLOCKED, this.pendingBgmUnlockHandler);
      this.pendingBgmUnlockHandler = undefined;
    }
    if (this.pendingCharlestonUnlockHandler) {
      this.scene?.sound?.off(Phaser.Sound.Events.UNLOCKED, this.pendingCharlestonUnlockHandler);
      this.pendingCharlestonUnlockHandler = undefined;
    }
    this.bgmShouldPlay = false;
    this.clearBgmDuckState();
    this.stopBgmVolumeTween();
    if (this.bgmSound) {
      if (this.bgmSound.isPlaying || this.bgmSound.isPaused) {
        this.bgmSound.stop();
      }
      this.bgmSound.destroy();
      this.bgmSound = undefined;
    }
    /* NEWCODE */
    this.stopAllActiveAudio();
    /* NEWCODE */
    if (this.tilesSprite?.isPlaying) this.tilesSprite.stop();
    if (this.effectsSprite?.isPlaying) this.effectsSprite.stop();
    this.tilesSprite?.destroy();
    this.effectsSprite?.destroy();
    this.currentTileVoice = undefined;
    this.currentTileVoiceKey = undefined;
  }

  /* OLDCODE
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
  OLDCODE */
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
    this.syncBackgroundMusic();
  }

  setBackgroundMusicActive(active: boolean): void {
    this.bgmShouldPlay = active;
    this.syncBackgroundMusic();
  }

  private targetBgmVolume(): number {
    return this.bgmDuckCount > 0 ? this.bgmDuckVolume : this.bgmBaseVolume;
  }

  private applyBgmVolume(volume: number): void {
    const clamped = Phaser.Math.Clamp(volume, 0, 1);
    this.bgmCurrentVolume = clamped;
    if (!this.bgmSound) return;
    if (typeof this.bgmSound.setVolume === "function") {
      this.bgmSound.setVolume(clamped);
    } else {
      this.bgmSound.volume = clamped;
    }
  }

  private stopBgmVolumeTween(): void {
    if (this.bgmVolumeTween) {
      this.bgmVolumeTween.stop();
      this.bgmVolumeTween = undefined;
    }
  }

  private tweenBgmVolume(target: number, durationMs: number): void {
    if (!this.bgmSound || !this.scene?.tweens) {
      this.applyBgmVolume(target);
      return;
    }
    this.stopBgmVolumeTween();
    if (durationMs <= 0 || Math.abs(this.bgmCurrentVolume - target) < 0.005) {
      this.applyBgmVolume(target);
      return;
    }
    const proxy = { volume: this.bgmCurrentVolume };
    this.bgmVolumeTween = this.scene.tweens.add({
      targets: proxy,
      volume: target,
      duration: durationMs,
      ease: "Sine.easeInOut",
      onUpdate: () => {
        this.applyBgmVolume(proxy.volume);
      },
      onComplete: () => {
        this.bgmVolumeTween = undefined;
        this.applyBgmVolume(target);
      },
    });
  }

  private syncBackgroundMusic(): void {
    if (!this.bgmSound) return;

    const shouldRun = this.bgmShouldPlay && !this.isAudioBlocked();
    if (!shouldRun) {
      if (this.pendingBgmUnlockHandler) {
        this.scene?.sound?.off(Phaser.Sound.Events.UNLOCKED, this.pendingBgmUnlockHandler);
        this.pendingBgmUnlockHandler = undefined;
      }
      this.stopBgmVolumeTween();
      this.clearBgmDuckState();
      if (!this.bgmShouldPlay) {
        if (this.bgmSound.isPlaying || this.bgmSound.isPaused) {
          this.bgmSound.stop();
        }
        this.applyBgmVolume(0);
      } else if (this.bgmSound.isPlaying) {
        this.bgmSound.pause();
      }
      return;
    }

    if (this.scene?.sound?.locked) {
      if (this.pendingBgmUnlockHandler) {
        this.scene.sound.off(Phaser.Sound.Events.UNLOCKED, this.pendingBgmUnlockHandler);
      }
      this.pendingBgmUnlockHandler = () => {
        this.pendingBgmUnlockHandler = undefined;
        this.syncBackgroundMusic();
      };
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, this.pendingBgmUnlockHandler);
      return;
    }

    const target = this.targetBgmVolume();
    if (this.bgmSound.isPaused) {
      this.applyBgmVolume(0);
      this.bgmSound.resume();
      this.tweenBgmVolume(target, 500);
    } else if (!this.bgmSound.isPlaying) {
      this.applyBgmVolume(0);
      this.bgmSound.play({ loop: true, volume: 0 });
      this.tweenBgmVolume(target, 650);
    }
  }

  private clearBgmDuckState(): void {
    for (const timer of this.bgmDuckTimers) {
      clearTimeout(timer);
    }
    this.bgmDuckTimers.clear();
    this.bgmDuckCount = 0;
  }

  private duckBgmForSound(sound?: Phaser.Sound.BaseSound, fallbackMs = 2000): void {
    if (!this.bgmSound || !this.bgmSound.isPlaying || this.isAudioBlocked()) return;

    this.bgmDuckCount += 1;
    this.tweenBgmVolume(this.bgmDuckVolume, 90);

    let released = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const release = (): void => {
      if (released) return;
      released = true;
      if (timer !== undefined) {
        clearTimeout(timer);
        this.bgmDuckTimers.delete(timer);
      }
      sound?.off(Phaser.Sound.Events.COMPLETE, release);
      sound?.off(Phaser.Sound.Events.STOP, release);
      sound?.off(Phaser.Sound.Events.DESTROY, release);
      if (this.bgmDuckCount > 0) {
        this.bgmDuckCount -= 1;
      }
      if (this.bgmDuckCount === 0 && this.bgmSound?.isPlaying && !this.isAudioBlocked()) {
        this.tweenBgmVolume(this.bgmBaseVolume, 400);
      }
    };

    timer = setTimeout(release, fallbackMs);
    this.bgmDuckTimers.add(timer);
    sound?.once(Phaser.Sound.Events.COMPLETE, release);
    sound?.once(Phaser.Sound.Events.STOP, release);
    sound?.once(Phaser.Sound.Events.DESTROY, release);
  }
  /* NEWCODE */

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
    /* NEWCODE */
    this.clearBgmDuckState();
    this.stopBgmVolumeTween();
    if (this.bgmSound?.isPlaying) {
      this.bgmSound.pause();
    }
    /* NEWCODE */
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

  playTileDiscardVoice(soundKey?: string): void {
    /* NEWCODE */
    if (this.isAudioBlocked()) return;
    /* NEWCODE */
    if (!soundKey || !this.tilesSprite || this.scene.time.now - this.lastTileVoiceAt < 80) return;
    this.lastTileVoiceAt = this.scene.time.now;
    if (this.currentTileVoice?.isPlaying) this.currentTileVoice.stop();
    this.currentTileVoice = this.tilesSprite;
    this.currentTileVoiceKey = soundKey;
    /* NEWCODE */
    this.duckBgmForSound(this.tilesSprite, 2000);
    /* NEWCODE */
    this.tilesSprite.play(soundKey, { volume: this.tileVoiceVolume });
  }

  /* NEWCODE 
  playCharlestonVoice(key: string): void {
    if (!this.effectsSprite) return;

    if (this.currentTileVoice?.isPlaying && this.currentTileVoiceKey === "stop-the-chaleston") {
      this.currentTileVoice.once(Phaser.Sound.Events.COMPLETE, () => {
        this.playCharlestonVoice(key);
      });
      return;
    }

    if (this.currentTileVoice?.isPlaying) this.currentTileVoice.stop();
    this.currentTileVoice = this.effectsSprite;
    this.currentTileVoiceKey = key;
    this.effectsSprite.play(key, { volume: 1.0 });
  }
  OLDCODE */
  /* NEWCODE */
  playCharlestonVoice(key: string): void {
    /* NEWCODE */
    if (this.isAudioBlocked()) return;
    /* NEWCODE */
    if (!this.effectsSprite) return;

    if (this.currentTileVoice?.isPlaying && this.currentTileVoiceKey === "stop-the-chaleston") {
      this.currentTileVoice.once(Phaser.Sound.Events.COMPLETE, () => {
        this.playCharlestonVoice(key);
      });
      return;
    }

    if (this.currentTileVoice?.isPlaying) this.currentTileVoice.stop();
    this.currentTileVoice = this.effectsSprite;
    this.currentTileVoiceKey = key;

    /* OLDCODE
    if (this.scene.sound.locked) {
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
        if (this.currentTileVoiceKey === key && this.effectsSprite) {
          this.effectsSprite.play(key, { volume: 1.0 });
        }
      });
      return;
    }
    OLDCODE */
    /* NEWCODE: deduplicate pending UNLOCKED callback so only the latest voice plays once */
    if (this.scene.sound.locked) {
      if (this.pendingCharlestonUnlockHandler) {
        this.scene.sound.off(Phaser.Sound.Events.UNLOCKED, this.pendingCharlestonUnlockHandler);
      }
      this.pendingCharlestonUnlockHandler = () => {
        this.pendingCharlestonUnlockHandler = undefined;
        if (this.currentTileVoiceKey === key && this.effectsSprite && !this.isAudioBlocked()) {
          /* NEWCODE */
          this.duckBgmForSound(this.effectsSprite, 2200);
          /* NEWCODE */
          this.effectsSprite.play(key, { volume: 1.0 });
        }
      };
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, this.pendingCharlestonUnlockHandler);
      return;
    }
    /* NEWCODE */

    /* NEWCODE */
    this.duckBgmForSound(this.effectsSprite, 2200);
    /* NEWCODE */
    this.effectsSprite.play(key, { volume: 1.0 });
  }
  /* NEWCODE */
  playCharlestonStopVoice(): void {
    /* NEWCODE */
    if (this.isAudioBlocked()) return;
    /* NEWCODE */
    if (!this.effectsSprite) return;
    if (this.currentTileVoice?.isPlaying) this.currentTileVoice.stop();
    this.currentTileVoice = this.effectsSprite;
    this.currentTileVoiceKey = "stop-the-chaleston";
    /* NEWCODE */
    this.duckBgmForSound(this.effectsSprite, 2200);
    /* NEWCODE */
    this.effectsSprite.play("stop-the-chaleston", { volume: 1.0 });
  }
  /* OLDCODE
  playJokerExchange(): void {
    this.scene.sound.play('joker_exchange', { volume: 0.8 });
  }
  OLDCODE */
  /* NEWCODE */
  playJokerExchange(): void {
    /* NEWCODE */
    if (this.isAudioBlocked()) return;
    /* NEWCODE */
    if (this.effectsSprite) {
      /* NEWCODE */
      this.duckBgmForSound(this.effectsSprite, 3200);
      /* NEWCODE */
      this.effectsSprite.play('joker_exchange', { volume: 0.8 });
    }
  }
  /* NEWCODE */
  playSfx(id: TableSfxId): void {
    /* NEWCODE */
    if (this.isAudioBlocked()) return;
    /* NEWCODE */
    const config = this.sfxConfig[id];
    const pool = this.sfxPools.get(id);
    if (!pool?.length) return;
    const now = this.scene.time.now;
    const last = this.lastSfxAt.get(id) ?? 0;
    if (config.throttleMs && now - last < config.throttleMs) return;
    this.lastSfxAt.set(id, now);
    const cursor = this.sfxPoolCursor.get(id) ?? 0;
    const sound = pool[cursor] as any;
    this.sfxPoolCursor.set(id, (cursor + 1) % pool.length);
    if (sound.isPlaying) sound.stop();
    /* NEWCODE */
    if (this.duckingSfxIds.has(id)) {
      const fallbackMs = id === "joker-exchange" || id === "join-game-request" || id === "mahjong" || id === "wall-game" ? 3000 : 1800;
      this.duckBgmForSound(sound, fallbackMs);
    }
    /* NEWCODE */
    sound.play(config.key, { volume: config.volume });
  }
  playHaptic(type: GameHapticType): void { this.onHaptic?.(type); }
  playWebFallback(type: GameHapticType): void { const nav = navigator as Navigator & { vibrate?: (pattern: number | readonly number[]) => boolean }; if (typeof nav.vibrate !== "function") return; if (type === "pass-submit") { nav.vibrate([8, 25, 12]); return; } nav.vibrate(type === "tile-discard" ? 14 : 8); }
  private createSoundPools(): void {
    if (this.sfxReady) return;
    for (const [id, config] of Object.entries(this.sfxConfig) as [TableSfxId, TableSfxConfig][]) {
      const pool: Phaser.Sound.BaseSound[] = [];
      for (let i = 0; i < config.poolSize; i += 1) pool.push(this.scene.sound.addAudioSprite('effects') as any);
      this.sfxPools.set(id, pool);
      this.sfxPoolCursor.set(id, 0);
    }
    this.sfxReady = true;
  }
}
