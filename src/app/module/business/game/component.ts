// file: src/app/module/business/game/game-shell/component.ts
import { AfterViewInit, Component, effect, inject, input, OnInit, signal, computed } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { Router } from "@angular/router";
import { BMGameService } from "./service";
import { BM_GAME_PROVIDER } from "./provider";
import { PassDirection } from "./phaser/type";
import { GamePhaseFirstRoundDirectionEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { PhaserComponent } from "./phaser/component";
import { MatIconModule } from '@angular/material/icon';
/* OLDCODE
import { environment } from "../../../../../env/env";
OLDCODE */
/* NEWCODE */
import { environment } from "../../../../../env/env";
import { NotifyService } from "@base/notify/service";
/* NEWCODE */
import { BMNewGameRoute } from '@module/business/new-game/route';
/* NEWCODE */
/* NEWCODE */
import { BMHomeRoute } from '@module/business/home/route';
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
export class BMGameComponent implements OnInit, AfterViewInit {
  public readonly gkeyid = input<string>();
  protected readonly service = inject(BMGameService);
  private readonly router = inject(Router);
  readonly selectedTileIds = signal<readonly number[]>([]);
  /* OLDCODE
  readonly boardVisible = signal(true);
  OLDCODE */
  /* NEWCODE */
  readonly boardVisible = signal(false);
  readonly isLoading = signal(true);
  readonly loadingMessage = signal('Setting up game table...');
  private readonly notify = inject(NotifyService);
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
    effect(() => {
      this.service.state.setUrlGkeyid(this.gkeyid());
    });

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
    this.service.state.setUrlGkeyid(this.gkeyid());

    // console.log('GAME KEY', this.gkeyid());

    /* OLDCODE
    if (this.gkeyid()) {
      const gameStartedResp = await this.service.state.startGame();

    } else {
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    if (this.gkeyid()) {
      const gameStartedResp = await this.service.state.startGame();
      // If game could not be started (e.g. already ended or invalid key), redirect to home
      if (!gameStartedResp) {
        this.router.navigate(['/home']);
        return;
      }
    } else {
      const gameCreatedResp = await this.service.state.createGame();
      // console.log('gameCreatedResp', gameCreatedResp);

      if (!gameCreatedResp) return;

      if (gameCreatedResp.keyid) {
        const redirect = GameInstanceRoute.absolutePath(gameCreatedResp.keyid);
        // console.log('redirect', redirect);

        // if accessing authenticated route without being authenticated then redirect to signin page
        this.router.navigateByUrl(redirect);
        return;
      }
    // invalid or ended game
    const gameStartedResp = await this.service.state.startGame();
    if (!gameStartedResp) {
      this.router.navigate(BMNewGameRoute.absolutePathArr(), { replaceUrl: true });
    }
    OLDCODE */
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
      /* OLDCODE
      this.router.navigate(['/home']);
      OLDCODE */
      /* NEWCODE */
      // home is at '/', there is no /home url
      this.router.navigate(BMHomeRoute.absolutePathArr());
      /* NEWCODE */
      return;
    }
    this.isLoading.set(false);
    this.boardVisible.set(true);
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
    /* NEWCODE */
    this.isLoading.set(true);
    this.loadingMessage.set('Restarting game...');
    /* NEWCODE */

    // Give Angular and the browser a moment to fully destroy the previous Phaser canvas
    // and release the WebGL context before initializing a new one.
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      /* OLDCODE
      await this.service.state.startGame();
      OLDCODE */
      /* NEWCODE */
      const keyid = this.gkeyid() || this.service.state.url_gkeyid() || undefined;
      await this.service.state.startGame(keyid);
      /* NEWCODE */
    } finally {
      /* NEWCODE */
      this.isLoading.set(false);
      /* NEWCODE */
      this.boardVisible.set(true);
    }
  }

  async quitGame(): Promise<void> {
    // The Start Game link lives on the home page, so leaving the board returns
    // there and destroys the Phaser game cleanly.
    await this.router.navigateByUrl("/");
  }
}
