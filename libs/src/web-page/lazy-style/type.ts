// file: libs/src/web-page/lazy-style/type.ts
// NEWCODE

export type LazyStyleType = {
    /** unique per stylesheet - a second load() with the same id does nothing */
    id: string;
    css: string;
};
