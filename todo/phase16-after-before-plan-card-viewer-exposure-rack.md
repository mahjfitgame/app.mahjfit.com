# Phase 16 — Card Viewer Top Rack: Display Exposed Melds + Responsive Mobile Portrait Layout

## Goal
Display the local player's exposed melds (`exposures_meld`) inside the Card Viewer top rack row, with:
- Tight spacing within each exposure group.
- Clear spacing between separate exposure groups.
- A clear gap/divider separating exposed melds from the remaining concealed rack tiles on the same row.
- Uniform tile sizing and single-row responsiveness across **mobile portrait**, **mobile landscape**, **tablet**, and **desktop** without horizontal scrolling.

---

## 1. `src/app/module/business/game/phaser/component.ts`

### Why
- `cardPanelRackTiles` currently reads only `personal_seat_rack_first_hand()` and `personal_seat_rack_first_hand_order()`, ignoring `personal_seat_rack_first_exposures_meld()`.
- `extractTileIdsFromExp()` is currently a local function inside `buildWinningOverlayData()` (`L3448-L3487`). Extracting it as a private class helper avoids duplicating meld tile-ID extraction logic.
- Building a single flat `cardPanelRackDisplayItems` list (exposed tiles first, grouped by meld, followed by concealed rack tiles deduplicated against exposed IDs) lets the template render every tile as a direct `flex-1 min-w-0` item in one row, guaranteeing identical tile widths across exposures and concealed tiles.

### Before (`L141-L163`)
```ts
  public readonly cardPanelRackTiles = computed<WinningTileData[]>(() => {
    if (!this.sceneReady()) return [];
    const handMap = this.gameState.personal_seat_rack_first_hand() ?? {};
    const order = this.gameState.personal_seat_rack_first_hand_order() ?? [];
    const allTiles = this.gameState.game_all_tiles() ?? {};
    const orderedIds = order.length > 0 ? order : Object.keys(handMap).map(Number);
    const seen = new Set<number>();
    const tiles: WinningTileData[] = [];

    for (const rawId of orderedIds) {
      const id = Number(rawId);
      if (!Number.isFinite(id) || seen.has(id)) continue;
      const handTile = (handMap as Record<string, any>)[id] ?? (handMap as Record<string, any>)[String(id)];
      if (!handTile) continue;
      seen.add(id);
      const rawTile = (allTiles as Record<string, any>)[handTile.tile_id ?? id] ?? handTile;
      tiles.push(this.mapRawTileToWinningTile(rawTile, handTile.tile_id ?? id));
    }
    return tiles;
  });
```

### After
```ts
  public readonly cardPanelRackItems = computed<
    Array<{
      readonly id?: number;
      readonly label: string;
      readonly imageUrl?: string;
      readonly exposed: boolean;
      readonly gapBefore: boolean;
      readonly dividerBefore: boolean;
    }>
  >(() => {
    if (!this.sceneReady()) return [];

    const exposures = this.gameState.personal_seat_rack_first_exposures_meld() ?? [];
    const handMap = this.gameState.personal_seat_rack_first_hand() ?? {};
    const order = this.gameState.personal_seat_rack_first_hand_order() ?? [];
    const allTiles = (this.gameState.game_all_tiles() ?? {}) as Record<string, any>;

    const items: Array<{
      readonly id?: number;
      readonly label: string;
      readonly imageUrl?: string;
      readonly exposed: boolean;
      readonly gapBefore: boolean;
      readonly dividerBefore: boolean;
    }> = [];
    const seen = new Set<number>();
    let hasExposures = false;
    let exposureGroupIndex = 0;

    // 1. Exposed meld groups first (with gapBefore between separate meld groups)
    for (const exp of exposures) {
      const tileIds = this.extractTileIdsFromExp(exp);
      let isFirstInGroup = true;
      let groupAdded = false;

      for (const rawId of tileIds) {
        const id = Number(rawId);
        if (!Number.isFinite(id) || seen.has(id)) continue;
        const handTile = (handMap as Record<string, any>)[id] ?? (handMap as Record<string, any>)[String(id)];
        const rawTile = allTiles[handTile?.tile_id ?? id] ?? allTiles[id] ?? handTile;
        if (!rawTile) continue;

        seen.add(id);
        const mapped = this.mapRawTileToWinningTile(rawTile, handTile?.tile_id ?? id);
        items.push({
          id: mapped.id,
          label: mapped.label,
          imageUrl: mapped.imageUrl,
          exposed: true,
          gapBefore: isFirstInGroup && exposureGroupIndex > 0,
          dividerBefore: false,
        });
        isFirstInGroup = false;
        groupAdded = true;
        hasExposures = true;
      }

      if (groupAdded) {
        exposureGroupIndex += 1;
      }
    }

    // 2. Concealed rack tiles (deduplicated against exposed tile IDs)
    const orderedIds = order.length > 0 ? order : Object.keys(handMap).map(Number);
    let isFirstConcealed = true;
    for (const rawId of orderedIds) {
      const id = Number(rawId);
      if (!Number.isFinite(id) || seen.has(id)) continue;
      const handTile = (handMap as Record<string, any>)[id] ?? (handMap as Record<string, any>)[String(id)];
      if (!handTile) continue;

      seen.add(id);
      const rawTile = allTiles[handTile.tile_id ?? id] ?? handTile;
      const mapped = this.mapRawTileToWinningTile(rawTile, handTile.tile_id ?? id);
      items.push({
        id: mapped.id,
        label: mapped.label,
        imageUrl: mapped.imageUrl,
        exposed: false,
        gapBefore: false,
        dividerBefore: isFirstConcealed && hasExposures,
      });
      isFirstConcealed = false;
    }

    return items;
  });
```
*(Also extract `extractTileIdsFromExp(exp: any): number[]` from `buildWinningOverlayData()` into a private method on `PhaserComponent`, commenting out the inline copy with `OLDCODE` / `NEWCODE` per `AGENTS.md`.)*

---

## 2. `src/app/module/business/game/phaser/template.html`

### Why
- Keeping every tile as a direct `tw:min-w-0 tw:flex-1` flex item in the single rack row guarantees all tiles (exposed + concealed) scale identically on mobile portrait (~375px wide -> ~21px per tile across 14 tiles + gaps) with no wrapping or horizontal scroll.
- Adding `tw:ml-1.5 tw:sm:ml-2 tw:md:ml-2.5` when `item.gapBefore` is true separates multiple exposure groups cleanly.
- Rendering a subtle vertical divider (`tw:w-px tw:h-5 tw:sm:h-6 tw:bg-secondary/25 tw:mx-1 tw:sm:mx-1.5 tw:shrink-0`) when `item.dividerBefore` is true clearly separates exposed melds from concealed rack tiles on the same row.
- Adding a subtle visual cue on exposed tiles (`tw:ring-1 tw:ring-primary/35`) helps distinguish exposed tiles at a glance without adding expensive `box-shadow` compositing.

### Before (`L868-L878`)
```html
    <div
      class="tw:order-3 tw:landscape:order-2 tw:basis-full tw:landscape:basis-auto tw:landscape:flex-1 tw:flex tw:items-center tw:justify-center tw:gap-0.5 tw:md:gap-1 tw:min-w-0 tw:px-2 tw:py-1.5 tw:rounded-xl tw:bg-secondary/10 tw:border tw:border-secondary/20"
      aria-label="Your Rack">
      @for (tile of cardPanelRackTiles(); track tile.id ?? $index) {
      @if (tile.imageUrl) {
      <img [src]="tile.imageUrl" [alt]="tile.label"
        class="tw:min-w-0 tw:flex-1 tw:max-w-9 tw:md:max-w-10 tw:lg:max-w-13 tw:h-auto tw:object-contain tw:rounded"
        draggable="false" />
      }
      }
    </div>
```

### After
```html
    <div
      class="tw:order-3 tw:landscape:order-2 tw:basis-full tw:landscape:basis-auto tw:landscape:flex-1 tw:flex tw:items-center tw:justify-center tw:gap-0.5 tw:md:gap-1 tw:min-w-0 tw:px-1.5 tw:sm:px-2 tw:py-1.5 tw:rounded-xl tw:bg-secondary/10 tw:border tw:border-secondary/20"
      aria-label="Your Rack">
      @for (item of cardPanelRackItems(); track item.id ?? $index) {
      @if (item.dividerBefore) {
      <span class="tw:w-px tw:h-5 tw:sm:h-6 tw:bg-secondary/30 tw:mx-1 tw:sm:mx-1.5 tw:shrink-0"
        aria-hidden="true"></span>
      }
      @if (item.imageUrl) {
      <img [src]="item.imageUrl" [alt]="item.label"
        [class]="'tw:min-w-0 tw:flex-1 tw:max-w-9 tw:md:max-w-10 tw:lg:max-w-13 tw:h-auto tw:object-contain tw:rounded ' + (item.gapBefore ? 'tw:ml-1.5 tw:sm:ml-2 tw:md:ml-2.5 ' : '') + (item.exposed ? 'tw:ring-1 tw:ring-primary/35' : '')"
        draggable="false" />
      }
      }
    </div>
```

---

## Responsive Behavior Summary
| Viewport | Header Row Layout | Exposure + Rack Behavior |
| :--- | :--- | :--- |
| **Mobile Portrait** (`< 640px`, e.g. `375px`) | `Back` + `< >` on row 1; Rack wraps to full-width row 2 (`tw:order-3 tw:basis-full`). | All exposed melds + divider + concealed tiles sit in **one row** (`flex-1 min-w-0`), fitting ~14 tiles cleanly without horizontal scroll. |
| **Mobile Landscape** (`>= 568px` landscape) | Single row (`tw:landscape:flex-nowrap`): `Back` — Rack (`tw:landscape:flex-1`) — `< >`. | Shrinks uniformly between buttons with `gap-0.5`, divider, and group spacing preserved. |
| **Tablet / Desktop** (`>= 768px` / `>= 1024px`) | Single centered row. | Tiles cap cleanly at `tw:md:max-w-10` / `tw:lg:max-w-13` with `tw:md:gap-1` and `tw:md:ml-2.5` group spacing. |

---

## Verification Plan
1. Run `tsc -p tsconfig.app.json --noEmit` to confirm zero TypeScript errors.
2. Open Card Viewer during a game with:
   - **0 exposures** (13/14 concealed tiles) — no divider, identical to current layout.
   - **1 exposure** (e.g. 3-tile pung + 10 concealed tiles) — exposed tiles on left, vertical divider, concealed tiles on right.
   - **2+ exposures** (e.g. 2 melds + concealed tiles) — visible gap between meld 1 and meld 2, vertical divider, then concealed tiles.
3. Verify in Chrome DevTools across **Mobile Portrait (375×667)**, **Mobile Landscape (667×375)**, and **Desktop (1280×800)** that all tiles fit in one row without clipping or scrolling.
