// file: src/css-text.d.ts
// NEWCODE: types `import css from 'x.css' with { loader: 'text' }`
// used with LazyStyleService (libs/src/web-page/lazy-style)
declare module '*.css' {
    const content: string;
    export default content;
}
