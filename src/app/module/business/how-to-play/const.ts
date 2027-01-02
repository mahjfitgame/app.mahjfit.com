// file: src/app/module/business/how-to-play/const.ts
/* OLDCODE
import { ... } from './type';
export const HTP_TILE_PATH = '/assets/game/tiles/Tiles_svgs/' as const;
... (replaced below with i18n-backed BM_HOW_TO_PLAY_* constants combining both guides)
OLDCODE */
/* NEWCODE */
import type {
    BMHowToPlayChapterType,
    BMHowToPlayDirectionType,
    BMHowToPlayExampleGroupType,
    BMHowToPlayFactType,
    BMHowToPlayFaqType,
    BMHowToPlayGroupType,
    BMHowToPlayIconKeyType,
    BMHowToPlayNotationType,
    BMHowToPlayPassType,
    BMHowToPlayQuizType,
    BMHowToPlaySeatType,
    BMHowToPlayStartFeatureType,
    BMHowToPlayTileCategoryType,
} from './type';

export const BM_HOW_TO_PLAY_STATE_STORE_KEY = 'htplay' as const;
export const BM_HOW_TO_PLAY_I18N_KEY = 'app.module.business.how-to-play' as const;

export const BM_HOW_TO_PLAY_TILE_PATH = '/assets/game/tiles/Tiles_svgs/' as const;
export const BM_HOW_TO_PLAY_ASSET_PATH = '/assets/how-to-play/' as const;

export const BM_HOW_TO_PLAY_CHAPTER: readonly BMHowToPlayChapterType[] = [
    { id: 'goal', label: 'BM_HOW_TO_PLAY.CHAPTER.GOAL', icon: 'flag', tile: 'dot_1' },
    { id: 'tiles', label: 'BM_HOW_TO_PLAY.CHAPTER.TILES', icon: 'view_module', tile: 'dot_2' },
    { id: 'groups', label: 'BM_HOW_TO_PLAY.CHAPTER.GROUPS', icon: 'layers', tile: 'dot_3' },
    { id: 'charleston', label: 'BM_HOW_TO_PLAY.CHAPTER.CHARLESTON', icon: 'swap_horiz', tile: 'dot_4' },
    { id: 'turn', label: 'BM_HOW_TO_PLAY.CHAPTER.TURN', icon: 'touch_app', tile: 'dot_5' },
    { id: 'jokers', label: 'BM_HOW_TO_PLAY.CHAPTER.JOKERS', icon: 'auto_awesome', tile: 'dot_6' },
    { id: 'winning', label: 'BM_HOW_TO_PLAY.CHAPTER.WINNING', icon: 'emoji_events', tile: 'dot_7' },
    { id: 'features', label: 'BM_HOW_TO_PLAY.CHAPTER.FEATURES', icon: 'sports_esports', tile: 'dot_8' },
    { id: 'start', label: 'BM_HOW_TO_PLAY.CHAPTER.START', icon: 'rocket_launch', tile: 'dot_9' },
];

export const BM_HOW_TO_PLAY_FACT: readonly BMHowToPlayFactType[] = [
    { value: '152', label: 'BM_HOW_TO_PLAY.FACT.TILES.LABEL', detail: 'BM_HOW_TO_PLAY.FACT.TILES.DETAIL', icon: 'grid_view' },
    { value: '4', label: 'BM_HOW_TO_PLAY.FACT.PLAYERS.LABEL', detail: 'BM_HOW_TO_PLAY.FACT.PLAYERS.DETAIL', icon: 'groups' },
    { value: '14', label: 'BM_HOW_TO_PLAY.FACT.HAND.LABEL', detail: 'BM_HOW_TO_PLAY.FACT.HAND.DETAIL', icon: 'emoji_events' },
    { value: 'NMJL', label: 'BM_HOW_TO_PLAY.FACT.CARD.LABEL', detail: 'BM_HOW_TO_PLAY.FACT.CARD.DETAIL', icon: 'menu_book' },
];

/** Made-up practice hand (never copy a copyrighted official NMJL line). 2 + 3 + 4 + 2 + 3 = 14 tiles. */
export const BM_HOW_TO_PLAY_EXAMPLE: readonly BMHowToPlayExampleGroupType[] = [
    { symbol: 'FF', tone: 'tw:text-secondary', label: 'BM_HOW_TO_PLAY.GOAL.EXAMPLE.FLOWER', tiles: ['flower_1', 'flower_4'] },
    { symbol: '333', tone: 'tw:text-green-700 tw:dark:text-green-300', label: 'BM_HOW_TO_PLAY.GOAL.EXAMPLE.BAM', tiles: ['bam_3', 'bam_3', 'bam_3'] },
    { symbol: '6666', tone: 'tw:text-error', label: 'BM_HOW_TO_PLAY.GOAL.EXAMPLE.CRACK', tiles: ['char_6', 'char_6', 'char_6', 'char_6'] },
    { symbol: '99', tone: 'tw:text-secondary', label: 'BM_HOW_TO_PLAY.GOAL.EXAMPLE.DOT', tiles: ['dot_9', 'dot_9'] },
    { symbol: 'DDD', tone: 'tw:text-green-700 tw:dark:text-green-300', label: 'BM_HOW_TO_PLAY.GOAL.EXAMPLE.DRAGON', tiles: ['dragon_green', 'dragon_green', 'dragon_green'] },
];

export const BM_HOW_TO_PLAY_NOTATION: readonly BMHowToPlayNotationType[] = [
    { key: 'COLOR', code: '333 666', badgeClass: 'tw:bg-primary-container tw:text-on-primary-container' },
    { key: 'X', code: 'X', badgeClass: 'tw:bg-secondary tw:text-on-secondary' },
    { key: 'C', code: 'C', badgeClass: 'tw:bg-primary tw:text-on-primary' },
    { key: 'F', code: 'F', badgeClass: 'tw:bg-tertiary/40 tw:text-secondary' },
    { key: 'D', code: 'D / 0', badgeClass: 'tw:bg-green-700/15 tw:text-green-700 tw:dark:bg-green-300/15 tw:dark:text-green-300' },
    { key: 'WINDS', code: 'N E W S', badgeClass: 'tw:bg-secondary-container tw:text-secondary' },
];

export const BM_HOW_TO_PLAY_TILE_CATEGORIES: readonly BMHowToPlayTileCategoryType[] = [
    {
        id: 'bams',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.BAMS.LABEL',
        count: 36,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.BAMS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.BAMS.TIP',
        accentClass: 'tw:border-green-700/30 tw:bg-green-700/10 tw:text-green-700 tw:dark:border-green-300/30 tw:dark:bg-green-300/15 tw:dark:text-green-300',
        dragon: { file: 'dragon_green.svg', labelKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_GREEN' },
        tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
            file: `bam_${n}.svg`,
            nameKey: n === 1 ? 'BM_HOW_TO_PLAY.TILES.NAME.BAM_1' : `BM_HOW_TO_PLAY.TILES.NAME.BAM_${n}`,
        })),
    },
    {
        id: 'craks',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.CRAKS.LABEL',
        count: 36,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.CRAKS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.CRAKS.TIP',
        accentClass: 'tw:border-error/30 tw:bg-error/10 tw:text-error',
        dragon: { file: 'dragon_red.svg', labelKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_RED' },
        tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
            file: `char_${n}.svg`,
            nameKey: `BM_HOW_TO_PLAY.TILES.NAME.CRAK_${n}`,
        })),
    },
    {
        id: 'dots',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.DOTS.LABEL',
        count: 36,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.DOTS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.DOTS.TIP',
        accentClass: 'tw:border-secondary/30 tw:bg-secondary/10 tw:text-secondary',
        dragon: { file: 'dragon_white.svg', labelKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_WHITE' },
        tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
            file: `dot_${n}.svg`,
            nameKey: `BM_HOW_TO_PLAY.TILES.NAME.DOT_${n}`,
        })),
    },
    {
        id: 'winds',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.WINDS.LABEL',
        count: 16,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.WINDS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.WINDS.TIP',
        accentClass: 'tw:border-primary/30 tw:bg-primary/10 tw:text-primary',
        tiles: [
            { file: 'wind_n.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.WIND_N', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.FOUR_EACH' },
            { file: 'wind_e.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.WIND_E', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.FOUR_EACH' },
            { file: 'wind_w.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.WIND_W', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.FOUR_EACH' },
            { file: 'wind_s.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.WIND_S', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.FOUR_EACH' },
        ],
    },
    {
        id: 'dragons',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.DRAGONS.LABEL',
        count: 12,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.DRAGONS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.DRAGONS.TIP',
        accentClass: 'tw:border-primary/30 tw:bg-primary/10 tw:text-primary',
        tiles: [
            { file: 'dragon_green.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_GREEN', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.MATCH_BAMS' },
            { file: 'dragon_red.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_RED', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.MATCH_CRAKS' },
            { file: 'dragon_white.svg', nameKey: 'BM_HOW_TO_PLAY.TILES.DRAGON_WHITE', noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.MATCH_DOTS' },
        ],
    },
    {
        id: 'flowers',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.FLOWERS.LABEL',
        count: 8,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.FLOWERS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.FLOWERS.TIP',
        accentClass: 'tw:border-tertiary/50 tw:bg-tertiary/20 tw:text-secondary',
        /* OLDCODE
        tiles: [1, 2, 3, 4].map((n) => ({
            file: `flower_${n}.svg`,
        OLDCODE */
        /* NEWCODE */
        tiles: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
            file: `flower_${n}.svg`,
        /* NEWCODE */
            nameKey: `BM_HOW_TO_PLAY.TILES.NAME.FLOWER_${n}`,
            noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.ALL_EQUAL',
        })),
    },
    {
        id: 'jokers',
        labelKey: 'BM_HOW_TO_PLAY.TILES.CAT.JOKERS.LABEL',
        count: 8,
        descKey: 'BM_HOW_TO_PLAY.TILES.CAT.JOKERS.DESC',
        tipKey: 'BM_HOW_TO_PLAY.TILES.CAT.JOKERS.TIP',
        accentClass: 'tw:border-error/30 tw:bg-error/10 tw:text-error',
        /* OLDCODE
        tiles: [1, 2].map((n) => ({
            file: `joker_${n}.svg`,
            nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.JOKER',
            noteKey: n === 1 ? 'BM_HOW_TO_PLAY.TILES.NOTE.JOKER_WILD' : 'BM_HOW_TO_PLAY.TILES.NOTE.JOKER_SWAP',
        })),
        OLDCODE */
        /* OLDCODE (2027-01-02): alternating notes implied odd/even jokers have different rules
        tiles: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
            file: `joker_${n}.svg`,
            nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.JOKER',
            noteKey: n % 2 === 1 ? 'BM_HOW_TO_PLAY.TILES.NOTE.JOKER_WILD' : 'BM_HOW_TO_PLAY.TILES.NOTE.JOKER_SWAP',
        })),
        OLDCODE (2027-01-02) */
        /* OLDCODE (2027-01-02): removed noteKey under each Joker tile
        tiles: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
            file: `joker_${n}.svg`,
            nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.JOKER',
            noteKey: 'BM_HOW_TO_PLAY.TILES.NOTE.JOKER_WILD',
        })),
        OLDCODE (2027-01-02) */
        /* NEWCODE (2027-01-02) */
        tiles: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
            file: `joker_${n}.svg`,
            nameKey: 'BM_HOW_TO_PLAY.TILES.NAME.JOKER',
        })),
        /* NEWCODE (2027-01-02) */
    },
];

export const BM_HOW_TO_PLAY_SINGLE_TILES: readonly string[] = ['wind_n', 'wind_e', 'wind_w', 'wind_s'];

export const BM_HOW_TO_PLAY_GROUP: readonly BMHowToPlayGroupType[] = [
    {
        key: 'SINGLE',
        size: 1,
        tile: 'wind_n',
        joker: null,
        jokerBadgeKey: 'NO',
        tiles: [{ file: 'wind_n.svg', alt: 'North Wind' }],
    },
    {
        key: 'PAIR',
        size: 2,
        tile: 'dot_5',
        joker: null,
        jokerBadgeKey: 'NO',
        tiles: [
            { file: 'dot_5.svg', alt: '5 Dot' },
            { file: 'dot_5.svg', alt: '5 Dot' },
        ],
    },
    {
        key: 'PUNG',
        size: 3,
        tile: 'bam_3',
        joker: { min: 0, max: 1 },
        jokerBadgeKey: 'OK',
        tiles: [
            { file: 'bam_3.svg', alt: '3 Bam' },
            { file: 'bam_3.svg', alt: '3 Bam' },
            { file: 'joker_1.svg', alt: 'Joker', isJoker: true },
        ],
    },
    {
        key: 'KONG',
        size: 4,
        tile: 'char_8',
        joker: { min: 0, max: 2 },
        jokerBadgeKey: 'OK',
        tiles: [
            { file: 'char_8.svg', alt: '8 Crak' },
            { file: 'char_8.svg', alt: '8 Crak' },
            { file: 'char_8.svg', alt: '8 Crak' },
            { file: 'joker_1.svg', alt: 'Joker', isJoker: true },
        ],
    },
    /* OLDCODE
    {
        key: 'QUINT',
        size: 5,
        tile: 'flower_1',
        joker: { min: 1, max: 2 },
        jokerBadgeKey: 'REQUIRED',
        tiles: [
            { file: 'flower_1.svg', alt: 'Flower' },
            { file: 'flower_2.svg', alt: 'Flower' },
            { file: 'flower_3.svg', alt: 'Flower' },
            { file: 'flower_4.svg', alt: 'Flower' },
            { file: 'joker_1.svg', alt: 'Joker', isJoker: true },
        ],
    },
    OLDCODE */
    /* NEWCODE */
    {
        key: 'QUINT',
        size: 5,
        tile: 'dot_2',
        joker: { min: 1, max: 2 },
        jokerBadgeKey: 'REQUIRED',
        tiles: [
            { file: 'dot_2.svg', alt: '2 Dot' },
            { file: 'dot_2.svg', alt: '2 Dot' },
            { file: 'dot_2.svg', alt: '2 Dot' },
            { file: 'dot_2.svg', alt: '2 Dot' },
            { file: 'joker_1.svg', alt: 'Joker', isJoker: true },
        ],
    },
    /* NEWCODE */
    {
        key: 'SEXTET',
        size: 6,
        tile: 'dragon_green',
        joker: { min: 2, max: 3 },
        jokerBadgeKey: 'REQUIRED',
        tiles: [
            { file: 'dragon_green.svg', alt: 'Green Dragon' },
            { file: 'dragon_green.svg', alt: 'Green Dragon' },
            { file: 'dragon_green.svg', alt: 'Green Dragon' },
            { file: 'dragon_green.svg', alt: 'Green Dragon' },
            { file: 'joker_1.svg', alt: 'Joker', isJoker: true },
            { file: 'joker_2.svg', alt: 'Joker', isJoker: true },
        ],
    },
];

export const BM_HOW_TO_PLAY_CALL_RULES: readonly BMHowToPlayIconKeyType[] = [
    { key: 'PRIORITY', icon: 'priority_high' },
    { key: 'RECENT', icon: 'history' },
    { key: 'EXPOSED', icon: 'visibility' },
    { key: 'REVERSE', icon: 'undo' },
];

export const BM_HOW_TO_PLAY_PASS: readonly BMHowToPlayPassType[] = [
    { key: 'FIRST_RIGHT', round: 'FIRST', direction: 'RIGHT', icon: 'arrow_forward', count: '3' },
    { key: 'FIRST_ACROSS', round: 'FIRST', direction: 'ACROSS', icon: 'arrow_upward', count: '3' },
    { key: 'FIRST_LEFT', round: 'FIRST', direction: 'LEFT', icon: 'arrow_back', count: '0-3' },
    { key: 'VOTE', round: 'VOTE', direction: null, icon: 'how_to_vote', count: null },
    { key: 'SECOND_LEFT', round: 'SECOND', direction: 'LEFT', icon: 'arrow_back', count: '3', optional: true },
    { key: 'SECOND_ACROSS', round: 'SECOND', direction: 'ACROSS', icon: 'arrow_upward', count: '3', optional: true },
    { key: 'FINAL_RIGHT', round: 'SECOND', direction: 'RIGHT', icon: 'arrow_forward', count: '0-3', optional: true },
    { key: 'COURTESY', round: 'COURTESY', direction: 'ACROSS', icon: 'swap_vert', count: '0-3', optional: true },
];

/** Center of every seat, % of the square table. Order = right-pass direction. */
export const BM_HOW_TO_PLAY_SEAT: readonly { seat: BMHowToPlaySeatType; x: number; y: number }[] = [
    { seat: 'BOTTOM', x: 50, y: 78 },
    { seat: 'RIGHT', x: 78, y: 50 },
    { seat: 'TOP', x: 50, y: 22 },
    { seat: 'LEFT', x: 22, y: 50 },
];

export const BM_HOW_TO_PLAY_PASS_OFFSET: Record<BMHowToPlayDirectionType, number> = {
    RIGHT: 1,
    ACROSS: 2,
    LEFT: 3,
};

export const BM_HOW_TO_PLAY_SPARE_TILES: readonly string[] = ['wind_w', 'char_1', 'dot_7'];

export const BM_HOW_TO_PLAY_TURN: readonly BMHowToPlayIconKeyType[] = [
    { key: 'PICK', icon: 'crop_2_3' },
    /* OLDCODE
    { key: 'CHECK', icon: 'fact_check' },
    { key: 'DISCARD', icon: 'north' },
    { key: 'CLAIM', icon: 'pan_tool' },
    OLDCODE */
    /* NEWCODE */
    { key: 'CHECK', icon: 'fact_check' },
    { key: 'EXCHANGE', icon: 'swap_horiz' },
    { key: 'DISCARD', icon: 'north' },
    /* NEWCODE */
];

export const BM_HOW_TO_PLAY_ACTION: readonly { key: string; label: string; styleClass: string }[] = [
    { key: 'PICK', label: 'PICK', styleClass: 'tw:bg-primary tw:text-on-primary' },
    { key: 'CALL', label: 'CALL', styleClass: 'tw:bg-secondary tw:text-on-secondary' },
    { key: 'SKIP', label: 'SKIP', styleClass: 'tw:bg-[#9EB5C1] tw:text-[#264089]' },
    { key: 'MAHJONG', label: 'MAH JONGG', styleClass: 'tw:bg-[#11B364] tw:text-white' },
];

export const BM_HOW_TO_PLAY_QUIZ: readonly BMHowToPlayQuizType[] = [
    { key: 'PUNG', rack: ['bam_5', 'bam_5'], discard: 'bam_5', call: true },
    { key: 'PAIR', rack: ['dot_8'], discard: 'dot_8', call: false },
    { key: 'KONG', rack: ['dragon_red', 'joker_1', 'joker_5'], discard: 'dragon_red', call: true },
    { key: 'JOKER', rack: ['char_2', 'char_2'], discard: 'joker_7', call: false },
    { key: 'WIN', rack: ['wind_e'], discard: 'wind_e', call: true },
];

export const BM_HOW_TO_PLAY_JOKER_CAN: readonly string[] = ['GROUP', 'SEVERAL', 'SWAP'];
export const BM_HOW_TO_PLAY_JOKER_CANNOT: readonly string[] = ['PAIR', 'PASS', 'CALL'];

/* NEWCODE */
export const BM_HOW_TO_PLAY_JOKER_EXAMPLE: readonly { key: string; allowed: boolean; tiles: readonly string[] }[] = [
    { key: 'PUNG', allowed: true, tiles: ['bam_6', 'bam_6', 'joker_1'] },
    { key: 'KONG', allowed: true, tiles: ['bam_6', 'bam_6', 'joker_1', 'joker_4'] },
    { key: 'PAIR', allowed: false, tiles: ['bam_6', 'joker_1'] },
    { key: 'SINGLE', allowed: false, tiles: ['joker_1'] },
];

export const BM_HOW_TO_PLAY_DEAD_COMMON: readonly string[] = ['EXPOSE', 'UNAVAILABLE', 'DECLARE'];

export const BM_HOW_TO_PLAY_WIN_CHECK: readonly string[] = ['VALID', 'GROUPS', 'JOKERS', 'CONCEALED'];
/* NEWCODE */

export const BM_HOW_TO_PLAY_DEAD_REASONS: readonly BMHowToPlayIconKeyType[] = [
    { key: 'FALSE_MJ', icon: 'report' },
    { key: 'NOT_VIABLE', icon: 'block' },
    { key: 'TILE_COUNT', icon: 'format_list_numbered' },
];

export const BM_HOW_TO_PLAY_HINT_RACK: readonly { tile: string; lit: boolean }[] = [
    { tile: 'flower_1', lit: true },
    { tile: 'bam_3', lit: true },
    { tile: 'bam_3', lit: true },
    { tile: 'char_2', lit: false },
    { tile: 'char_6', lit: true },
    { tile: 'dot_9', lit: true },
    { tile: 'wind_n', lit: false },
    { tile: 'joker_7', lit: true },
];

export const BM_HOW_TO_PLAY_TEACHER_RACK: readonly (readonly string[])[] = [
    ['flower_2', 'bam_2', 'bam_2', 'char_4', 'dragon_red', 'joker_3'],
    ['char_7', 'char_7', 'dot_3', 'wind_s', 'wind_s', 'joker_8'],
    ['bam_8', 'dot_5', 'dot_5', 'dot_5', 'flower_6', 'dragon_white'],
];

export const BM_HOW_TO_PLAY_START_GAME: readonly BMHowToPlayStartFeatureType[] = [
    {
        key: 'CARD',
        icon: 'style',
        options: [{ key: 'OFFICIAL' }],
    },
    {
        key: 'SPEED',
        icon: 'speed',
        options: [{ key: 'EASY' }, { key: 'NORMAL' }, { key: 'FAST' }],
    },
    {
        key: 'MODE',
        icon: 'grid_view',
        options: [{ key: 'FOUR_PLAYERS' }, { key: 'SIAMESE', comingSoon: true }],
    },
    {
        key: 'JOIN',
        icon: 'diversity_3',
        options: [
            { key: 'BOTS' },
            { key: 'OPEN' },
            { key: 'TEACHER' },
            { key: 'FRIENDS', comingSoon: true },
        ],
    },
    {
        key: 'HINT',
        icon: 'lightbulb',
        options: [{ key: 'SMART' }],
    },
];

export const BM_HOW_TO_PLAY_TOOLS: readonly BMHowToPlayIconKeyType[] = [
    { key: 'SORT', icon: 'sort', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.HUD' },
    { key: 'HINT', icon: 'lightbulb', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.HUD' },
    { key: 'CARD', icon: 'menu_book', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.HUD' },
    { key: 'AUTO', icon: 'bolt', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.SETTINGS' },
    { key: 'AUDIO', icon: 'volume_up', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.SETTINGS' },
    { key: 'DEAD', icon: 'gavel', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.SETTINGS' },
    { key: 'TOUR', icon: 'help', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.HELP' },
    { key: 'MENU', icon: 'menu', tagKey: 'BM_HOW_TO_PLAY.TOOLS.TAG.MENU' },
];

export const BM_HOW_TO_PLAY_PROFILE: readonly BMHowToPlayIconKeyType[] = [
    { key: 'OVERVIEW', icon: 'dashboard' },
    { key: 'ACCOUNT', icon: 'verified_user' },
    { key: 'PREFERENCES', icon: 'tune' },
    { key: 'RULE_CARDS', icon: 'photo_library' },
];

export const BM_HOW_TO_PLAY_START_STEPS: readonly string[] = ['ACCOUNT', 'CARD', 'TABLE', 'PLAY'];

export const BM_HOW_TO_PLAY_FAQ: readonly BMHowToPlayFaqType[] = [
    { id: 'faq-joker-pass', key: 'JOKER_PASS' },
    { id: 'faq-joker-pair', key: 'JOKER_PAIR' },
    { id: 'faq-joker-discard', key: 'JOKER_DISCARD' },
    { id: 'faq-claim-priority', key: 'CLAIM_PRIORITY' },
    { id: 'faq-joker-exchange', key: 'JOKER_EXCHANGE' },
    { id: 'faq-wall-game', key: 'WALL_GAME' },
    { id: 'faq-dead-hand', key: 'DEAD_HAND' },
];
/* NEWCODE */
