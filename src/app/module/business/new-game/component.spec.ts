// file: src/app/module/business/new-game/component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { MatSelect } from '@angular/material/select';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BotLevelModeEnum, GameAllowJoinEnum, GameModeEnum } from '@bfw/api-sdk/graphql/endpoints/business';
import { ConfService } from '@libs/conf/service';
import { LogService } from '@libs/log/service';
import { ContextProfileService } from '@libs/context-profile/service';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { GlobalProgressBarService } from '@base/global-progress-bar/service';
import { I18nService } from '@base/internationalization/service';
import { SignalStateScope } from '@libs/signal-state/scope';
import { SignalStateLocalStorage } from '@libs/signal-state/local.storage';
import { SignalStateSessionStorage } from '@libs/signal-state/session.storage';
import { SignalStateLocalDb } from '@libs/signal-state/local.db';
import { SignalStateServerSync } from '@libs/signal-state/server.sync';
import { SignalStateCookie } from '@libs/signal-state/cookie';
import { SignalStateCrossTabSync } from '@libs/signal-state/cross.tab.sync';
import { SignalStateUtility } from '@libs/signal-state/utility';
import { BMGameInstanceRoute } from '@module/business/game/route';
import { BMNewGameComponent } from './component';

// unsigned jwt, payload { "sub": "42" }
const TOKEN_USER_42 = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiI0MiJ9.sig';

describe('BMNewGameComponent form submission', () => {
    let fixture: ComponentFixture<BMNewGameComponent>;
    let el: HTMLElement;
    let token: string | null;
    let gamePath: ReturnType<typeof vi.spyOn>;

    const gameRuleFind = vi.fn();
    const gameCreate = vi.fn();
    const router = { navigateByUrl: vi.fn() };

    beforeEach(async () => {
        vi.clearAllMocks();
        token = TOKEN_USER_42;
        // the real path comes from the app route registry, not loaded in this test
        gamePath = vi.spyOn(BMGameInstanceRoute, 'absolutePath').mockImplementation((keyid = '') => `/game/${keyid}`);
        gameRuleFind.mockResolvedValue({
            data: { rows: [{ id: 5, title: 'NMJL 2026 Card' }, { id: 4, title: 'NMJL 2025 Card' }] },
        });
        gameCreate.mockResolvedValue({ data: [{ id: 1, keyid: 'game-key' }] });

        TestBed.configureTestingModule({
            imports: [
                BMNewGameComponent,
                TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { availableLangs: ['en'], defaultLang: 'en' } }),
            ],
            providers: [
                { provide: ConfService, useValue: {} },
                { provide: LogService, useValue: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } },
                { provide: ContextProfileService, useValue: { state: { statefulToken: () => token } } },
                { provide: GlobalProgressBarService, useValue: { start: vi.fn(), stop: vi.fn() } },
                { provide: I18nService, useValue: { useModule: vi.fn(), translate: (key: string) => key } },
                { provide: Router, useValue: router },
                {
                    provide: BfwApiService,
                    useValue: { sdk: { graphql: { initialize: vi.fn(), gameRule: { find: gameRuleFind }, game: { create: gameCreate } } } },
                },
                { provide: SignalStateScope, useValue: { scopes: () => [] } },
                { provide: SignalStateLocalStorage, useValue: {} },
                { provide: SignalStateSessionStorage, useValue: {} },
                { provide: SignalStateLocalDb, useValue: {} },
                { provide: SignalStateServerSync, useValue: {} },
                { provide: SignalStateCookie, useValue: {} },
                { provide: SignalStateCrossTabSync, useValue: { listenBroadcast: vi.fn(), listenLocalStorage: vi.fn() } },
                { provide: SignalStateUtility, useValue: {} },
            ],
        });

        fixture = TestBed.createComponent(BMNewGameComponent);
        el = fixture.nativeElement;
        fixture.detectChanges();
        await settle();
    });

    async function settle(): Promise<void> {
        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function submit(): Promise<void> {
        el.querySelector('form')!.dispatchEvent(new Event('submit'));
        await settle();
    }

    function clickToggle(label: string): void {
        const button = [...el.querySelectorAll<HTMLButtonElement>('.mat-button-toggle-button')]
            .find((b) => b.textContent?.includes(label));
        expect(button, `toggle ${label}`).toBeTruthy();
        button!.click();
    }

    function sentInput(): Record<string, unknown> {
        expect(gameCreate).toHaveBeenCalledTimes(1);
        return gameCreate.mock.calls[0][0].input[0];
    }

    it('loads official game rules with the numeric type filter', () => {
        const filter = gameRuleFind.mock.calls[0][0].filter;
        expect(filter.where[0]).toEqual({ deleted: { nulls: true }, active: { nulls: true }, type: { equal: '1' } });
    });

    it('sends the defaults plus the signed-in user, then opens the game', async () => {
        await submit();

        const input = sentInput();
        expect(input).toEqual({
            grule_id: 5,
            // OLDCODE
            // botlvl_id: BotLevelModeEnum.NORMAL,
            // NEWCODE
            botlvl_id: BotLevelModeEnum.INTERMEDIATE,
            mode: GameModeEnum.FOUR_PLAYERS,
            allow_join: GameAllowJoinEnum.ONLY_BOT,
            hint: expect.any(String),
            tilest_id: 1,
            owner_u_id: 42,
            dealer_u_id: 42,
            current_turn_u_id: 42,
        });
        expect(Number.isNaN(Date.parse(input['hint'] as string))).toBe(false);
        expect(gamePath).toHaveBeenCalledWith('game-key');
        expect(router.navigateByUrl).toHaveBeenCalledWith('/game/game-key');
    });

    it('sends every value the player picks', async () => {
        const select = fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;
        select.open();
        await settle();
        const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find((o) => o.textContent?.includes('NMJL 2025 Card'));
        option!.click();

        clickToggle('BM_NEW_GAME.OPTION.BOTLVL_ID.EASY');

        const radios = [...el.querySelectorAll<HTMLInputElement>('mat-radio-button input[type=radio]')];
        // OLDCODE: radios.find((r) => r.value === GameAllowJoinEnum.ONLY_FRIEND)!.click();
        // NEWCODE: Friends only is disabled for now, pick Public instead
        radios.find((r) => r.value === GameAllowJoinEnum.PUBLIC)!.click();

        el.querySelector<HTMLButtonElement>('mat-slide-toggle button[role=switch]')!.click();
        await settle();

        await submit();

        expect(sentInput()).toEqual({
            grule_id: 4,
            // OLDCODE
            // botlvl_id: BotLevelModeEnum.EASY,
            // NEWCODE
            botlvl_id: BotLevelModeEnum.BEGINNER,
            mode: GameModeEnum.FOUR_PLAYERS,
            // OLDCODE: allow_join: GameAllowJoinEnum.ONLY_FRIEND,
            // NEWCODE
            allow_join: GameAllowJoinEnum.PUBLIC,
            hint: null,
            tilest_id: 1,
            owner_u_id: 42,
            dealer_u_id: 42,
            current_turn_u_id: 42,
        });
    });

    it('keeps Siamese disabled with a coming soon tag', async () => {
        const siamese = [...el.querySelectorAll<HTMLButtonElement>('.mat-button-toggle-button')]
            .find((b) => b.textContent?.includes('BM_NEW_GAME.OPTION.MODE.SIAMESE'))!;

        expect(siamese.disabled).toBe(true);
        expect(siamese.textContent).toContain('BM_NEW_GAME.BADGE.COMING_SOON');

        siamese.click();
        await submit();
        expect(sentInput()['mode']).toBe(GameModeEnum.FOUR_PLAYERS);
    });

    // NEWCODE
    it('keeps Friends only disabled with a coming soon tag', async () => {
        const friend = el.querySelector<HTMLInputElement>(`mat-radio-button input[type=radio][value="${GameAllowJoinEnum.ONLY_FRIEND}"]`)!;

        expect(friend.disabled).toBe(true);
        expect(friend.closest('mat-radio-button')!.textContent).toContain('BM_NEW_GAME.BADGE.COMING_SOON');

        friend.click();
        await submit();
        expect(sentInput()['allow_join']).toBe(GameAllowJoinEnum.ONLY_BOT);
    });

    it('does not create a game without a signed-in user id', async () => {
        token = null;
        await submit();

        expect(gameCreate).not.toHaveBeenCalled();
        expect(router.navigateByUrl).not.toHaveBeenCalled();
        expect(el.textContent).toContain('BM_NEW_GAME.MESSAGE.ERROR');
    });

    // NEWCODE
    it('requests year in game rule selection and displays "year title" in Select Card options', async () => {
        const selection = gameRuleFind.mock.calls[0][0].selection;
        expect(selection.rows).toEqual({ id: true, title: true, year: true });

        gameRuleFind.mockResolvedValueOnce({
            data: { rows: [{ id: 7, year: 2026, title: 'NMJL Card' }] },
        });
        fixture.componentInstance['service'].state.gruleIdOptionResource.reload();
        await settle();

        const select = fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;
        select.open();
        await settle();

        const optionText = [...document.querySelectorAll<HTMLElement>('mat-option')].map((o) => o.textContent?.trim());
        expect(optionText).toContain('2026 NMJL Card');
    });
});
