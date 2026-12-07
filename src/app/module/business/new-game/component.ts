// file: src/app/module/business/new-game/component.ts
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { GAME_PROVIDER } from '@module/business/game/provider';
import { GameState } from '@module/business/game/state/state';
import { GameInstanceRoute } from '@module/business/game/route';

@Component({
    selector: 'new-game-component',
    standalone: true,
    templateUrl: './template.html',
    styleUrl: './style.scss',
    imports: [
        MatButtonModule,
        MatIconModule,
    ],
    providers: [
        // reuses GameState.createGame()
        GAME_PROVIDER,
    ],
})
export class NewGameComponent {
    private readonly state = inject(GameState);
    private readonly router = inject(Router);

    protected readonly creating = signal(false);
    protected readonly error = signal<string | null>(null);

    protected async start(): Promise<void> {
        if (this.creating()) return;

        this.creating.set(true);
        this.error.set(null);

        try {
            await this.state.whenReady();
            const game = await this.state.createGame();

            if (game && game.keyid) {
                await this.router.navigateByUrl(GameInstanceRoute.absolutePath(game.keyid));
                return;
            }
            this.error.set('Could not start the game. Please try again.');
        } finally {
            this.creating.set(false);
        }
    }
}
