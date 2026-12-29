// file: src/app/module/business/how-to-play/state.ts
/* OLDCODE
import { computed, Service, signal } from '@angular/core';
import { HTP_CHARLESTON_STEPS, HTP_FAQS, HTP_TILE_CATEGORIES } from './const';
import { HtpCharlestonStep, HtpTileCategory, HtpTileCategoryId } from './type';

@Service({ autoProvided: false })
export class BMHowToPlayState { ... }
OLDCODE */
/* NEWCODE */
import { computed, inject, Service, signal } from '@angular/core';
import { ContextProfileService } from '@libs/context-profile/service';
import { SignalStateService } from '@libs/signal-state/service';
import { BMNewGameRoute } from '@module/business/new-game/route';
import { SignupRoute } from '@module/shared/preboarding/signup/route';
import {
    BM_HOW_TO_PLAY_CHAPTER,
    BM_HOW_TO_PLAY_FAQ,
    BM_HOW_TO_PLAY_GROUP,
    BM_HOW_TO_PLAY_PASS,
    BM_HOW_TO_PLAY_PASS_OFFSET,
    BM_HOW_TO_PLAY_QUIZ,
    BM_HOW_TO_PLAY_SEAT,
    BM_HOW_TO_PLAY_SINGLE_TILES,
    BM_HOW_TO_PLAY_SPARE_TILES,
    BM_HOW_TO_PLAY_STATE_STORE_KEY,
    BM_HOW_TO_PLAY_TILE_CATEGORIES,
} from './const';
import type {
    BMHowToPlayFlightType,
    BMHowToPlayGroupKeyType,
    BMHowToPlayGroupType,
    BMHowToPlayPassType,
    BMHowToPlayQuizType,
    BMHowToPlayTileCategoryId,
    BMHowToPlayTileCategoryType,
} from './type';

@Service({ autoProvided: false })
export class BMHowToPlayState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    private readonly ctxp = inject(ContextProfileService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_HOW_TO_PLAY_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
    }

    public override onActivate(): void {}
    public override onDeactivate(): void {}

    // ████ AUTH-AWARE PRIMARY CTA ██████████████████████████████████████
    public readonly cta = computed<{ label: string; icon: string; url: string[] }>(() =>
        this.ctxp.state.authenticated()
            ? { label: 'BM_HOW_TO_PLAY.CTA.START_NEW_GAME', icon: 'play_arrow', url: BMNewGameRoute.absolutePathArr() }
            : { label: 'BM_HOW_TO_PLAY.CTA.CREATE_ACCOUNT', icon: 'person_add', url: SignupRoute.absolutePathArr() },
    );

    // ████ CHAPTER NAVIGATION ██████████████████████████████████████████
    public readonly activeChapterId = signal<string>(BM_HOW_TO_PLAY_CHAPTER[0].id);

    // ████ TILE EXPLORER ███████████████████████████████████████████████
    public readonly activeTileCategoryId = signal<BMHowToPlayTileCategoryId>('bams');
    public readonly activeTileCategory = computed<BMHowToPlayTileCategoryType>(() => {
        const id = this.activeTileCategoryId();
        return BM_HOW_TO_PLAY_TILE_CATEGORIES.find((c) => c.id === id) ?? BM_HOW_TO_PLAY_TILE_CATEGORIES[0];
    });

    // ████ INTERACTIVE GROUP BUILDER ███████████████████████████████████
    public readonly groupKey = signal<BMHowToPlayGroupKeyType>('PUNG');
    public readonly groupUseJoker = signal<boolean>(false);

    public readonly group = computed<BMHowToPlayGroupType>(
        () => BM_HOW_TO_PLAY_GROUP.find((g) => g.key === this.groupKey()) ?? BM_HOW_TO_PLAY_GROUP[0],
    );

    public readonly groupTiles = computed<readonly { file: string; isJoker: boolean }[]>(() => {
        const group = this.group();
        if (group.key === 'SINGLE') {
            return BM_HOW_TO_PLAY_SINGLE_TILES.map((t) => ({ file: `${t}.svg`, isJoker: false }));
        }
        const jokers = group.joker ? (this.groupUseJoker() ? group.joker.max : group.joker.min) : 0;
        return Array.from({ length: group.size }, (_, i) => {
            const isJoker = i >= group.size - jokers;
            const file = isJoker
                ? `joker_${2 * (i - group.size + jokers) + 1}.svg`
                : group.tile === 'flower_1'
                    ? `flower_${i + 1}.svg`
                    : `${group.tile}.svg`;
            return { file, isJoker };
        });
    });

    // ████ ANIMATED CHARLESTON SIMULATOR ███████████████████████████████
    public readonly passIndex = signal<number>(0);
    public readonly pass = computed<BMHowToPlayPassType>(() => BM_HOW_TO_PLAY_PASS[this.passIndex()]);
    public readonly passIsFirst = computed<boolean>(() => this.passIndex() === 0);
    public readonly passIsLast = computed<boolean>(() => this.passIndex() === BM_HOW_TO_PLAY_PASS.length - 1);

    public readonly passFlights = computed<readonly BMHowToPlayFlightType[]>(() => {
        const pass = this.pass();
        if (!pass.direction) return [];

        const offset = BM_HOW_TO_PLAY_PASS_OFFSET[pass.direction];
        return BM_HOW_TO_PLAY_SEAT
            .map((from, i) => {
                const to = BM_HOW_TO_PLAY_SEAT[(i + offset) % BM_HOW_TO_PLAY_SEAT.length];
                return {
                    seat: from.seat,
                    x: from.x,
                    y: from.y,
                    dx: `${to.x - from.x}cqw`,
                    dy: `${to.y - from.y}cqw`,
                    tiles: from.seat === 'BOTTOM' ? BM_HOW_TO_PLAY_SPARE_TILES : [],
                };
            })
            .filter((flight) => pass.round !== 'COURTESY' || flight.seat === 'BOTTOM' || flight.seat === 'TOP');
    });

    // ████ CALL QUIZ ███████████████████████████████████████████████████
    public readonly quizIndex = signal<number>(0);
    public readonly quizAnswer = signal<boolean | null>(null);
    public readonly quizScore = signal<number>(0);
    public readonly quizTotal = BM_HOW_TO_PLAY_QUIZ.length;
    public readonly quizIsFinished = computed<boolean>(() => this.quizIndex() >= this.quizTotal);
    public readonly quiz = computed<BMHowToPlayQuizType | null>(() => BM_HOW_TO_PLAY_QUIZ[this.quizIndex()] ?? null);
    public readonly quizIsCorrect = computed<boolean>(() => this.quizAnswer() === this.quiz()?.call);

    // ████ JOKER SWAP SIMULATOR ████████████████████████████████████████
    public readonly jokerIsSwapped = signal<boolean>(false);

    // ████ FAQ ACCORDION ███████████████████████████████████████████████
    public readonly openFaqId = signal<string | null>(BM_HOW_TO_PLAY_FAQ[0]?.id ?? null);
}
/* NEWCODE */
