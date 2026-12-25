// file: src/app/module/business/how-to-play/type.ts

/* OLDCODE
export type HtpTileCategoryId = 'bams' | 'craks' | 'dots' | 'winds' | 'dragons' | 'flowers' | 'jokers';

export type HtpSeatPosition = 'bottom' | 'right' | 'top' | 'left';

export interface HtpSectionLink {
    id: string;
    label: string;
    icon: string;
}

export interface HtpQuickStat {
    value: string;
    label: string;
    detail: string;
    icon: string;
}

export interface HtpTileItem {
    file: string;
    name: string;
    shortLabel: string;
    note?: string;
}

export interface HtpTileCategory {
    id: HtpTileCategoryId;
    label: string;
    badge: string;
    count: number;
    description: string;
    ruleTip: string;
    accentClass: string;
    tiles: readonly HtpTileItem[];
}

export interface HtpStartGameFeature {
    title: string;
    subtitle: string;
    icon: string;
    options: readonly { label: string; detail: string; comingSoon?: boolean }[];
}

export interface HtpCharlestonStep {
    index: number;
    roundLabel: string;
    title: string;
    direction: 'right' | 'across' | 'left' | 'vote' | 'courtesy';
    directionBadge: string;
    tileCountLabel: string;
    summary: string;
    tip: string;
    optional?: boolean;
}

export interface HtpTurnStep {
    step: string;
    title: string;
    icon: string;
    summary: string;
    controlsHint: string;
}

export interface HtpMeldExample {
    name: string;
    size: string;
    jokerAllowed: 'yes' | 'no' | 'required';
    jokerLabel: string;
    description: string;
    tiles: readonly { file: string; alt: string; isJoker?: boolean }[];
}

export interface HtpCardNotationItem {
    code: string;
    title: string;
    description: string;
    badgeClass: string;
}

export interface HtpFeatureCard {
    title: string;
    description: string;
    icon: string;
    tag?: string;
}

export interface HtpFaqItem {
    id: string;
    question: string;
    answer: string;
}
OLDCODE */
/* NEWCODE */
export type BMHowToPlayTileCategoryId = 'bams' | 'craks' | 'dots' | 'winds' | 'dragons' | 'flowers' | 'jokers';

export type BMHowToPlayGroupKeyType = 'SINGLE' | 'PAIR' | 'PUNG' | 'KONG' | 'QUINT' | 'SEXTET';

export type BMHowToPlayDirectionType = 'RIGHT' | 'ACROSS' | 'LEFT';
export type BMHowToPlaySeatType = 'BOTTOM' | 'RIGHT' | 'TOP' | 'LEFT';
export type BMHowToPlayRoundType = 'FIRST' | 'VOTE' | 'SECOND' | 'COURTESY';

export interface BMHowToPlayChapterType {
    id: string;
    label: string;
    icon: string;
    tile: string;
}

export interface BMHowToPlayFactType {
    value: string;
    label: string;
    detail: string;
    icon: string;
}

export interface BMHowToPlayExampleGroupType {
    symbol: string;
    tone: string;
    label: string;
    tiles: readonly string[];
}

export interface BMHowToPlayTileItemType {
    file: string;
    nameKey: string;
    noteKey?: string;
}

export interface BMHowToPlayTileCategoryType {
    id: BMHowToPlayTileCategoryId;
    labelKey: string;
    count: number;
    descKey: string;
    tipKey: string;
    accentClass: string;
    dragon?: { file: string; labelKey: string };
    tiles: readonly BMHowToPlayTileItemType[];
}

export interface BMHowToPlayGroupType {
    key: BMHowToPlayGroupKeyType;
    size: number;
    tile: string;
    /** null = never allowed; otherwise min/max Jokers when toggle is off/on */
    joker: { min: number; max: number } | null;
    jokerBadgeKey: 'NO' | 'OK' | 'REQUIRED';
    tiles: readonly { file: string; alt: string; isJoker?: boolean }[];
}

export interface BMHowToPlayPassType {
    key: string;
    round: BMHowToPlayRoundType;
    direction: BMHowToPlayDirectionType | null;
    icon: string;
    count: string | null;
    optional?: boolean;
}

export interface BMHowToPlayFlightType {
    seat: BMHowToPlaySeatType;
    x: number;
    y: number;
    dx: string;
    dy: string;
    tiles: readonly string[];
}

export interface BMHowToPlayQuizType {
    key: string;
    rack: readonly string[];
    discard: string;
    call: boolean;
}

export interface BMHowToPlayIconKeyType {
    key: string;
    icon: string;
    tagKey?: string;
}

export interface BMHowToPlayNotationType {
    key: string;
    code: string;
    badgeClass: string;
}

export interface BMHowToPlayStartFeatureType {
    key: string;
    icon: string;
    options: readonly { key: string; comingSoon?: boolean }[];
}

export interface BMHowToPlayFaqType {
    id: string;
    key: string;
}
/* NEWCODE */
