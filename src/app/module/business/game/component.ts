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
import { environment } from "../../../../../env/env";
import { NotifyService } from "@base/notify/service";
import { BMNewGameRoute } from '@module/business/new-game/route';
import { BMDashboardRoute } from '@module/business/dashboard/route';
import { BMHomeRoute } from "../home/route";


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
  readonly boardVisible = signal(false);
  readonly isLoading = signal(true);
  readonly loadingMessage = signal('Setting up game table...');
  private readonly notify = inject(NotifyService);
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

    // game key is always set here, empty key already went to /new-game above
    const gkeyid = this.gkeyid();
    this.loadingMessage.set('Joining game session...');
    this.service.state.setUrlGkeyid(gkeyid);
    const gameStartedResp = await this.service.state.startGame(gkeyid);

    // game could not start (ended or wrong key), show error and go home
    if (!gameStartedResp) {
      this.notify.error('Unable to start game. The session may have expired.', 'Game Error');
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
    await this.service.state.leaveGameRooms();
    await this.router.navigate(BMDashboardRoute.absolutePathArr());
  }
}
