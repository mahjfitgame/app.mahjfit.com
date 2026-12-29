// file: src/app/module/business/how-to-play/service.ts
/* OLDCODE
import { inject, Service } from '@angular/core';
... (replaced below with FoundationModuleServiceType + i18n + IntersectionObserver + quiz/joker/charleston actions)
OLDCODE */
/* NEWCODE */
import { afterNextRender, DestroyRef, DOCUMENT, inject, Service } from '@angular/core';
import { FoundationModuleServiceType } from '@libs/foundation/module/type';
import { I18nService } from '@base/internationalization/service';
import { BMHomeRoute } from '@module/business/home/route';
import { BMNewGameRoute } from '@module/business/new-game/route';
import { BMProfileRoute } from '@module/business/profile/route';
import { BMFaqRoute } from '@module/business/faq/route';
import { BMContactUsRoute } from '@module/business/contact-us/route';
import {
    BM_HOW_TO_PLAY_ASSET_PATH,
    BM_HOW_TO_PLAY_CHAPTER,
    BM_HOW_TO_PLAY_I18N_KEY,
    BM_HOW_TO_PLAY_PASS,
    BM_HOW_TO_PLAY_QUIZ,
    BM_HOW_TO_PLAY_TILE_PATH,
} from './const';
import { BMHowToPlayState } from './state';
import type { BMHowToPlayGroupKeyType, BMHowToPlayTileCategoryId } from './type';

@Service({ autoProvided: false })
export class BMHowToPlayService implements FoundationModuleServiceType {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    public readonly state = inject(BMHowToPlayState);
    private readonly i18n = inject(I18nService);
    private readonly document = inject(DOCUMENT);
    private readonly destroyRef = inject(DestroyRef);

    // ████ ROUTES ██████████████████████████████████████████████████████
    public readonly backUrl = BMHomeRoute.absolutePath();
    public readonly newGameUrl = BMNewGameRoute.absolutePath();
    public readonly profileUrl = BMProfileRoute.absolutePath();
    public readonly faqUrl = BMFaqRoute.absolutePath();
    public readonly contactUrl = BMContactUsRoute.absolutePath();
    public readonly assetPath = BM_HOW_TO_PLAY_ASSET_PATH;

    constructor() {
        this.initI18n();
        this.setModuleInfo();
        this.alterBreadcrumb();

        afterNextRender(() => this.watchChapters());
    }

    // ████ MODULE METHODS ██████████████████████████████████████████████
    public initI18n(): void {
        this.i18n.useModule(BM_HOW_TO_PLAY_I18N_KEY);
    }
    public setModuleInfo(): void {}
    public alterBreadcrumb(): void {}

    // ████ ASSETS ██████████████████████████████████████████████████████
    public tileUrl(tile: string): string {
        const file = tile.endsWith('.svg') ? tile : `${tile}.svg`;
        return `${BM_HOW_TO_PLAY_TILE_PATH}${file}`;
    }

    // ████ CHAPTER MENU ████████████████████████████████████████████████
    public goTo(id: string): void {
        this.state.activeChapterId.set(id);
        this.document.getElementById(id)?.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' });
    }

    private watchChapters(): void {
        if (typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries.find((item) => item.isIntersecting);
                if (!entry) return;
                this.state.activeChapterId.set(entry.target.id);
                this.revealMenuItem(entry.target.id);
            },
            { rootMargin: '-28% 0px -70% 0px' },
        );

        for (const chapter of BM_HOW_TO_PLAY_CHAPTER) {
            const el = this.document.getElementById(chapter.id);
            if (el) observer.observe(el);
        }
        this.destroyRef.onDestroy(() => observer.disconnect());
    }

    private revealMenuItem(id: string): void {
        const item = this.document.getElementById(`htp-nav-${id}`);
        const menu = item?.closest('ul');
        if (!item || !menu) return;
        const itemBox = item.getBoundingClientRect();
        const menuBox = menu.getBoundingClientRect();
        menu.scrollBy({
            left: itemBox.left + itemBox.width / 2 - (menuBox.left + menuBox.width / 2),
            behavior: this.scrollBehavior(),
        });
    }

    private scrollBehavior(): ScrollBehavior {
        const reduce = this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
        return reduce ? 'auto' : 'smooth';
    }

    // ████ TILE EXPLORER ███████████████████████████████████████████████
    public selectTileCategory(id: BMHowToPlayTileCategoryId): void {
        this.state.activeTileCategoryId.set(id);
    }

    // ████ GROUPS ██████████████████████████████████████████████████████
    public selectGroup(key: BMHowToPlayGroupKeyType): void {
        this.state.groupKey.set(key);
    }

    // ████ CHARLESTON ██████████████████████████████████████████████████
    public selectPass(index: number): void {
        this.state.passIndex.set(Math.min(Math.max(index, 0), BM_HOW_TO_PLAY_PASS.length - 1));
    }

    // ████ CALL QUIZ ███████████████████████████████████████████████████
    public answerQuiz(call: boolean): void {
        if (this.state.quizAnswer() !== null) return;
        this.state.quizAnswer.set(call);
        if (this.state.quizIsCorrect()) {
            this.state.quizScore.update((s) => s + 1);
        }
    }
    public nextQuiz(): void {
        this.state.quizIndex.update((i) => Math.min(i + 1, BM_HOW_TO_PLAY_QUIZ.length));
        this.state.quizAnswer.set(null);
    }
    public restartQuiz(): void {
        this.state.quizIndex.set(0);
        this.state.quizAnswer.set(null);
        this.state.quizScore.set(0);
    }

    // ████ JOKER SWAP ██████████████████████████████████████████████████
    public toggleJokerSwap(): void {
        this.state.jokerIsSwapped.update((swapped) => !swapped);
    }

    // ████ FAQ █████████████████████████████████████████████████████████
    public toggleFaq(id: string): void {
        this.state.openFaqId.update((current) => (current === id ? null : id));
    }
}
/* NEWCODE */
