// file: src/app/module/business/game/game-shell/component.ts
import { AfterViewInit, Component, DestroyRef, effect, inject, input, OnDestroy, OnInit, signal, computed } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { Router } from "@angular/router";
import { BMGameService } from "./service";
import { BM_GAME_PROVIDER } from "./provider";
import { PassDirection } from "./phaser/type";
import { GamePhaseFirstRoundDirectionEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { PhaserComponent } from "./phaser/component";
import { MatIconModule } from '@angular/material/icon';
/* NEWCODE */
import { MatDialog } from '@angular/material/dialog';
/* NEWCODE */
import { environment } from "../../../../../env/env";
import { NotifyService } from "@base/notify/service";
/* NEWCODE */
import { PullToRefreshService } from "@base/pull-to-refresh/service";
/* NEWCODE */
import { ThemeService } from "@base/theme/service";
/* NEWCODE */
/* NEWCODE */
import { BMNewGameRoute } from '@module/business/new-game/route';
import { BMDashboardRoute } from '@module/business/dashboard/route';
import { BMHomeRoute } from "../home/route";
/* NEWCODE */
import { ERROR_MSG, INFO_MSG, WARNING_MSG } from "./const";
/* NEWCODE */


@Component({
  selector: "bm-game-component",
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [
    PhaserComponent,
    JsonPipe,
    MatIconModule
  ],
  providers: [
    BM_GAME_PROVIDER
  ]
})
export class BMGameComponent implements OnInit, AfterViewInit, OnDestroy {
  /* OLDCODE
  private loadingAudio?: HTMLAudioElement;
  private loadingAudioTimer?: ReturnType<typeof setTimeout>;
  OLDCODE */
  /* NEWCODE */
  private loadingAudioCtx?: AudioContext;
  private loadingAudioSource?: AudioBufferSourceNode;
  readonly isLoadingSoundPlaying = signal(false);
  /* NEWCODE */
  public readonly gkeyid = input<string>();
  protected readonly service = inject(BMGameService);
  private readonly router = inject(Router);
  readonly selectedTileIds = signal<readonly number[]>([]);
  readonly boardVisible = signal(false);
  readonly isLoading = signal(true);
  readonly loadingMessage = signal('Setting up game table...');
  private readonly notify = inject(NotifyService);
  /* NEWCODE */
  private readonly destroyRef = inject(DestroyRef);
  private readonly ptr = inject(PullToRefreshService);
  /* NEWCODE */
  private readonly theme = inject(ThemeService);
  /* NEWCODE */
  private readonly dialog = inject(MatDialog);
  private visibilityListenerRegistered = false;
  private readonly onVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      void this.service.state.publishPlayerAway();
    } else {
      void this.service.state.publishPlayerBack();
    }
  };
  /* NEWCODE */
  readonly passDirection = signal<PassDirection>(GamePhaseFirstRoundDirectionEnum.RIGHT);
  readonly isDebugVisible = signal(false);
  /** Debug UI is excluded from the rendered page unless the debug build enables it. */
  readonly isDebugEnvironment = environment.DEBUG === true;

  toggleDebug() {
    if (!this.isDebugEnvironment) return;
    this.isDebugVisible.set(!this.isDebugVisible());
  }

  async sendDebugEmail(): Promise<void> {
    if (!this.isDebugEnvironment) return;

    const debugJson = JSON.stringify(this.service.state.debugState(), null, 2);
    let copied = false;
    try {
      await navigator.clipboard.writeText(debugJson);
      copied = true;
    } catch {
      // Email still opens below. Clipboard access can be unavailable on an
      // insecure origin or when the browser blocks that permission.
    }

    const subject = "MahjFit debug game state";
    const fullBody = `MahjFit debug game state\n\n${debugJson}`;
    const encodedFullBody = encodeURIComponent(fullBody);
    // Mail clients impose URL-size limits. The complete snapshot is always
    // copied first; prefill it only when the mailto URL remains reliable.
    const body = encodedFullBody.length <= 60_000
      ? fullBody
      : copied
        ? "The complete MahjFit debug JSON has been copied to the clipboard. Please paste it into this email."
        : "The debug JSON is too large to add automatically, and clipboard access was unavailable.";

    window.location.href = `mailto:thatsenddev@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  constructor() {
    /* NEWCODE: restrict pull-to-refresh to top 120px on the game board so tile dragging is unaffected */
    this.ptr.setTopZone(120, this.destroyRef);
    // this.theme.state.setThemeColorOverride('#dfc8db', this.destroyRef);
    /* NEWCODE */
    effect(() => {
      this.service.state.setUrlGkeyid(this.gkeyid());
    });

    /* NEWCODE: handle removal due to 2 minutes of inactivity */
    effect(() => {
      const removed = this.service.state.removedFromGame();
      if (!removed) return;

      this.cleanupVisibilityListener();
      this.stopLoadingSound();
      this.dialog.closeAll();
      /* OLDCODE
      this.notify.warning(
        'You were removed from the game due to 2 minutes of inactivity.',
        'Removed from Game',
      );
      OLDCODE */
      /* NEWCODE */
      /* OLDCODE
      if (removed.reason === 'USER_EXITED') {
        this.notify.info('You exited the game on another device.', 'Exited Game');
      } else {
        this.notify.warning(
          'You were removed from the game due to 2 minutes of inactivity.',
          'Removed from Game',
        );
      }
      OLDCODE */
      /* NEWCODE */
      if (removed.reason === 'USER_EXITED') {
        this.notify.info(INFO_MSG.EXITED_OTHER_DEVICE, INFO_MSG.EXITED_TITLE);
      } else {
        this.notify.warning(WARNING_MSG.INACTIVITY_REMOVED, WARNING_MSG.REMOVED_TITLE);
      }
      /* NEWCODE */
      /* NEWCODE */
      void this.service.state.leaveGameRooms().finally(() => {
        void this.router.navigate(BMDashboardRoute.absolutePathArr());
      });
    });
    /* NEWCODE */
  }

  /* NEWCODE */
  async ngOnInit(): Promise<void> {
    // no game id: games are created from the /new-game page
    if (!this.gkeyid()) {
      this.router.navigate(BMNewGameRoute.absolutePathArr(), { replaceUrl: true });
      return;
    }

    await this.service.state.whenReady();
    // the game runs from the url keyid only
    /* OLDCODE
    this.service.state.setUrlGkeyid(this.gkeyid());

    // NEWCODE: play Game_Loading sprite before table mounts if audio is enabled
    if (this.service.state.game_audio_enabled()) {
      this.startLoadingSound();
    }

    // game key is always set here, empty key already went to /new-game above
    const gkeyid = this.gkeyid();
    OLDCODE */
    /* NEWCODE: play Shuffle only on initial entry (skip on rejoin or browser refresh) */
    const gkeyid = this.gkeyid();
    this.service.state.setUrlGkeyid(gkeyid);

    /* OLDCODE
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
    OLDCODE */
    /* NEWCODE: play Shuffle only when entering from /new-game (never on join, rejoin, or refresh) */
    const navState = typeof history !== 'undefined' ? history.state as { isNewGameStart?: boolean; isRejoin?: boolean } | null : null;
    const isNewGameStart = Boolean(navState?.isNewGameStart) && !navState?.isRejoin;
    /* OLDCODE
    // NEWCODE: play Shuffle only when entering from /new-game (never on join, rejoin, or refresh)
    const loadingSoundKey = gkeyid ? `bm_game_loading_played_${gkeyid}` : null;
    OLDCODE */
    /* NEWCODE: play Shuffle only when entering from /new-game (never on join, rejoin, or refresh) */
    const loadingSoundKey = gkeyid ? `bm_shuffle_played_${gkeyid}` : null;
    /* NEWCODE */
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
    /* NEWCODE */
    this.loadingMessage.set('Joining game session...');
    this.service.state.setUrlGkeyid(gkeyid);
    const gameStartedResp = await this.service.state.startGame(gkeyid);

    // game could not start (ended or wrong key), show error and go home
    if (!gameStartedResp) {
      this.stopLoadingSound();
      /* OLDCODE
      this.notify.error('Unable to start game. The session may have expired.', 'Game Error');
      OLDCODE */
      /* NEWCODE */
      this.notify.error(ERROR_MSG.SESSION_EXPIRED, ERROR_MSG.GAME_ERROR_TITLE);
      /* NEWCODE */
      this.router.navigate(BMHomeRoute.absolutePathArr());
      /* NEWCODE */
      return;
    }
    /* OLDCODE
    this.stopLoadingSound();
    OLDCODE */
    /* NEWCODE: let Game_Loading finish its full sprite duration via loadingAudioTimer */
    this.isLoading.set(false);
    this.boardVisible.set(true);
    /* NEWCODE */
    this.registerVisibilityListener();
    /* NEWCODE */
  }

  public async ngAfterViewInit(): Promise<void> {
    await this.init();
  }

  async init() {
    //await this.service.startGame();
  }



  async restartGame(): Promise<void> {
    // Destroying and recreating the board is safer than trying to reset each
    // Phaser object individually. It guarantees a clean rack and table UI.
    this.boardVisible.set(false);
    this.isLoading.set(true);
    this.loadingMessage.set('Restarting game...');
    // Give Angular and the browser a moment to fully destroy the previous Phaser canvas
    // and release the WebGL context before initializing a new one.
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const keyid = this.gkeyid() || this.service.state.url_gkeyid() || undefined;
      await this.service.state.startGame(keyid);
    } finally {
      this.isLoading.set(false);
      this.boardVisible.set(true);
    }
  }

  async quitGame(): Promise<void> {
    // The Start Game link lives on the home page, so leaving the board returns
    // there and destroys the Phaser game cleanly.
    /* NEWCODE */
    this.cleanupVisibilityListener();
    /* NEWCODE */
    this.stopLoadingSound();
    await this.service.state.leaveGameRooms();
    await this.router.navigate(BMDashboardRoute.absolutePathArr());
  }

  public ngOnDestroy(): void {
    /* NEWCODE */
    this.cleanupVisibilityListener();
    /* NEWCODE */
    this.stopLoadingSound();
  }

  /* NEWCODE */
  private registerVisibilityListener(): void {
    if (this.visibilityListenerRegistered || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.visibilityListenerRegistered = true;
  }

  private cleanupVisibilityListener(): void {
    if (!this.visibilityListenerRegistered || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.visibilityListenerRegistered = false;
  }
  /* NEWCODE */

  /* OLDCODE
  // NEWCODE: plays the Game_Loading segment (38s..46.978s) from effects sprite before Phaser mounts
  private startLoadingSound(): void {
    this.stopLoadingSound();
    if (typeof Audio === "undefined") return;
    try {
      const probe = new Audio();
      const src = probe.canPlayType('audio/webm; codecs="opus"')
        ? "assets/sounds/effects.webm"
        : "assets/sounds/effects.mp3";
      const audio = new Audio(src);
      audio.volume = 0.75;
      this.loadingAudio = audio;
      const playSegment = (): void => {
        if (this.loadingAudio !== audio) return;
        audio.currentTime = 38;
        void audio.play().catch(() => undefined);
        this.loadingAudioTimer = setTimeout(() => {
          this.stopLoadingSound();
        }, Math.round((46.97845804988662 - 38) * 1000));
      };
      if (audio.readyState >= 1) {
        playSegment();
      } else {
        audio.addEventListener("loadedmetadata", playSegment, { once: true });
      }
    } catch {
      // Ignore autoplay errors
    }
  }

  private stopLoadingSound(): void {
    if (this.loadingAudioTimer) {
      clearTimeout(this.loadingAudioTimer);
      this.loadingAudioTimer = undefined;
    }
    if (this.loadingAudio) {
      this.loadingAudio.pause();
      this.loadingAudio.src = "";
      this.loadingAudio = undefined;
    }
  }
  OLDCODE */
  /* OLDCODE
  // NEWCODE: decode effects sprite via Web Audio API and play exact Game_Loading slice (38s..46.978s)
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
  OLDCODE */
  /* NEWCODE: decode effects sprite via Web Audio API and play exact Shuffle slice from effects.json */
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
      const [metaRes, audioRes] = await Promise.all([
        fetch("assets/sounds/effects.json").catch(() => null),
        fetch(src),
      ]);
      const buf = await audioRes.arrayBuffer();
      if (this.loadingAudioCtx !== ctx) return;

      const spriteMeta = metaRes?.ok ? await metaRes.json().catch(() => null) : null;
      if (this.loadingAudioCtx !== ctx) return;

      const shuffleSprite = spriteMeta?.spritemap?.Shuffle ?? spriteMeta?.spritemap?.shuffle;
      const start = typeof shuffleSprite?.start === "number" ? shuffleSprite.start : 38;
      /* OLDCODE
      const end = typeof shuffleSprite?.end === "number" ? shuffleSprite.end : 46.980000000000004;
      OLDCODE */
      /* NEWCODE */
      const end = typeof shuffleSprite?.end === "number" ? shuffleSprite.end : 42.092721088435376;
      /* NEWCODE */
      const duration = Math.max(0, end - start);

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

      source.start(0, start, duration);
    } catch {
      this.stopLoadingSound();
    }
  }
  /* NEWCODE */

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
}
