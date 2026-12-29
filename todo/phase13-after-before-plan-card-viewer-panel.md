# Phase 13 Before/After Plan: Sliding Card Viewer Panel

## Summary
Link the HUD **CARD** icon (`action.key === "card"`) to a full-screen right-side sliding overlay panel matching the reference layout:
- **Animation:** Slides in **right-to-left** (`translateX(100%)` → `translateX(0)`) on open, and **left-to-right** (`translateX(0)` → `translateX(100%)`) on close.
- **Top Header Bar:** `< Back` button on the left, live player rack tiles centered across the top, and `>` (plus `<` when scrolled) slide button on the right.
- **Card Slider:** Fetches `file_rule_card_a_url`, `file_rule_card_b_url`, and `file_rule_card_c_url` from `UserGamePreferences` via GraphQL (`UserGamePreferencesFind`), displays `1/N`, `2/N`, ... labels above each card, shows **2 cards side-by-side** on desktop/landscape (1 full-width card on mobile) with horizontal slide/swipe for additional uploaded card photos, and shows an empty state if no cards are uploaded.

---

## 1. `src/app/module/business/game/phaser/scenes/type.ts`

### Before (`L145-L152`)
```ts
  onSortRequested?: (mode: "rank" | "suit") => void;
  onHudAction?: (action: HudActionKey) => void;
```

### After
```ts
  onSortRequested?: (mode: "rank" | "suit") => void;
  // NEWCODE
  onCardRequested?: () => void;
  // NEWCODE
  onHudAction?: (action: HudActionKey) => void;
```

---

## 2. `src/app/module/business/game/phaser/layout/ui.ts`

### Before (`L4375-L4381`)
```ts
        } else if (action.key === "exit-game") {
          this.callbacks.onHamburgerMenuAction?.("quit-exit");
        } else if (action.key === "card") {
          // No action for Card icon yet
        } else {
          this.callbacks.onHudAction?.(action.key);
        }
```

### After
```ts
        } else if (action.key === "exit-game") {
          this.callbacks.onHamburgerMenuAction?.("quit-exit");
        } else if (action.key === "card") {
          /* OLDCODE
          // No action for Card icon yet
          OLDCODE */
          // NEWCODE
          this.callbacks.onHudAction?.("card");
          // NEWCODE
        } else {
          this.callbacks.onHudAction?.(action.key);
        }
```

---

## 3. `src/app/module/business/game/phaser/scenes/scene.ts`

### Before (`handleHudAction`, `L1090-L1106`)
```ts
    if (action === "dead-hand") {
      this.showDeadHandSeatSelection();
      return;
    }

    if (action === "settings") {
```

### After
```ts
    if (action === "dead-hand") {
      this.showDeadHandSeatSelection();
      return;
    }

    // NEWCODE
    if (action === "card") {
      this.callbacks.onCardRequested?.();
      return;
    }
    // NEWCODE

    if (action === "settings") {
```

---

## 4. `src/app/module/business/game/state/state.ts`

### Before (`L1299-L1304`)
```ts
    public readonly personal_user_preferences = computed<UserGamePreferencesEntityGSDto | undefined>(() => {
        return this.personal()?.user_preferences;
    });
```

### After
Add a signal + loader method to fetch the user's uploaded rule card URLs from `UserGamePreferences` (since `UserGamePreferencesEntityGSDto` from WS does not include `file_rule_card_*_url`):
```ts
    public readonly personal_user_preferences = computed<UserGamePreferencesEntityGSDto | undefined>(() => {
        return this.personal()?.user_preferences;
    });

    // NEWCODE: uploaded rule card URLs loaded from UserGamePreferences GraphQL
    private readonly _ruleCardUrls = signal<string[]>([]);
    public readonly rule_card_urls = this._ruleCardUrls.asReadonly();
    private ruleCardUrlsLoadedForKey: string | null = null;

    public async loadRuleCardUrls(force = false): Promise<string[]> {
        const prefs = this.personal_user_preferences();
        const uid = this.personal_seat_u_id() || Number(this.ctxp.userId?.() ?? 0);
        const cacheKey = prefs?.id ? `id:${prefs.id}` : uid ? `uid:${uid}` : null;
        if (!cacheKey) return [];
        if (!force && this.ruleCardUrlsLoadedForKey === cacheKey && this._ruleCardUrls().length > 0) {
            return this._ruleCardUrls();
        }

        const where = prefs?.id
            ? [{ id: { equal: String(prefs.id) } }]
            : [{ u_id: { equal: String(uid) } }];

        try {
            const resp = await this.api.sdk.graphql.userGamePreferences.find({
                selection: {
                    rows: {
                        id: true,
                        file_rule_card_a_url: { direct: true, secure: true, thumb: true },
                        file_rule_card_b_url: { direct: true, secure: true, thumb: true },
                        file_rule_card_c_url: { direct: true, secure: true, thumb: true },
                    },
                },
                input: {
                    where,
                    pagination: { page: 1, limit: 1 },
                },
            });
            const row = resp.data?.rows?.[0];
            const urls = [
                row?.file_rule_card_a_url?.direct || row?.file_rule_card_a_url?.secure || null,
                row?.file_rule_card_b_url?.direct || row?.file_rule_card_b_url?.secure || null,
                row?.file_rule_card_c_url?.direct || row?.file_rule_card_c_url?.secure || null,
            ].filter((url): url is string => Boolean(url));

            this.ruleCardUrlsLoadedForKey = cacheKey;
            this._ruleCardUrls.set(urls);
            return urls;
        } catch (error) {
            this.log.warn('[BMGameState] loadRuleCardUrls failed', error);
            return this._ruleCardUrls();
        }
    }
    // NEWCODE
```

---

## 5. `src/app/module/business/game/phaser/component.ts`

### Changes
1. Add state signals & view ref:
   - `public readonly cardPanelOpen = signal<boolean>(false);`
   - `public readonly cardPanelLoading = signal<boolean>(false);`
   - `public readonly cardPanelPhotos = computed(() => this.gameState.rule_card_urls().map((url, idx, arr) => ({ url, label: \`\${idx + 1}/\${arr.length}\` })));`
   - `public readonly cardPanelRackTiles = computed<WinningTileData[]>(() => ...)` (resolves `this.gameState.personal_seat_rack_first_hand()` ordered by `this.gameState.personal_seat_rack_first_hand_order()` using `this.buildWinningTileData(tile)` when `sceneReady()` is true).
   - `@ViewChild("cardSlider") private cardSliderRef?: ElementRef<HTMLDivElement>;`
2. Wire `onCardRequested: () => this.ngZone.run(() => this.openCardPanel())` in `PhaserScene` callbacks (next to `onSortRequested`).
3. Add methods:
   - `openCardPanel()`: sets `cardPanelOpen.set(true)`, resets slider `scrollLeft = 0`, sets `cardPanelLoading.set(true)` while awaiting `this.gameState.loadRuleCardUrls()`, then sets `cardPanelLoading.set(false)`.
   - `closeCardPanel()`: sets `cardPanelOpen.set(false)`.
   - `scrollCardSlider(direction: -1 | 1)`: scrolls `cardSliderRef.nativeElement` smoothly by `clientWidth * 0.5` (desktop 2-up) or `clientWidth` (mobile 1-up) in `direction`.

---

## 6. `src/app/module/business/game/phaser/template.html`

### Addition
Add the always-mounted sliding panel (controlled by `[class.card-panel--open]="cardPanelOpen()"` so CSS `transform` animates right-to-left on open and left-to-right on close):
```html
<!-- NEWCODE: Sliding Card Viewer Panel -->
<aside
  class="card-panel"
  [class.card-panel--open]="cardPanelOpen()"
  [attr.aria-hidden]="!cardPanelOpen()"
  role="dialog"
  aria-label="Rule Card Viewer"
  (pointerdown)="$event.stopPropagation()"
>
  <div class="card-panel__header">
    <button type="button" class="card-panel__nav-btn card-panel__back-btn" (click)="closeCardPanel()">
      <span class="material-symbols-rounded" aria-hidden="true">chevron_left</span>
      <span>Back</span>
    </button>

    <div class="card-panel__rack" aria-label="Your Rack">
      @for (tile of cardPanelRackTiles(); track tile.id ?? $index) {
        @if (tile.imageUrl) {
          <img [src]="tile.imageUrl" [alt]="tile.label" class="card-panel__rack-tile" draggable="false" />
        }
      }
    </div>

    <div class="card-panel__arrows">
      @if (cardPanelPhotos().length > 1) {
        <button type="button" class="card-panel__nav-btn card-panel__arrow-btn" aria-label="Previous card" (click)="scrollCardSlider(-1)">
          <span class="material-symbols-rounded" aria-hidden="true">chevron_left</span>
        </button>
        <button type="button" class="card-panel__nav-btn card-panel__arrow-btn" aria-label="Next card" (click)="scrollCardSlider(1)">
          <span class="material-symbols-rounded" aria-hidden="true">chevron_right</span>
        </button>
      }
    </div>
  </div>

  <div class="card-panel__body">
    @if (cardPanelLoading() && cardPanelPhotos().length === 0) {
      <div class="card-panel__empty">Loading card photos...</div>
    } @else if (cardPanelPhotos().length === 0) {
      <div class="card-panel__empty">
        No card photos uploaded yet. Upload your card photos in Profile → Game Preferences.
      </div>
    } @else {
      <div #cardSlider class="card-panel__slider">
        @for (photo of cardPanelPhotos(); track photo.url) {
          <div class="card-panel__slide">
            <div class="card-panel__counter">{{ photo.label }}</div>
            <div class="card-panel__image-wrap">
              <img [src]="photo.url" [alt]="'Rule card ' + photo.label" class="card-panel__image" draggable="false" />
            </div>
          </div>
        }
      </div>
    }
  </div>
</aside>
<!-- NEWCODE -->
```

---

## 7. `src/app/module/business/game/phaser/style.scss`

### Addition
- `.card-panel`: `position: fixed; inset: 0; z-index: 950; display: flex; flex-direction: column; background: #edeae3; transform: translateX(100%); transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1); pointer-events: none; visibility: hidden;`
- `.card-panel--open`: `transform: translateX(0); pointer-events: auto; visibility: visible;`
  *(Note: delay `visibility: hidden` by `280ms` on close so the left-to-right slide-out animation is visible.)*
- `.card-panel__header`: `display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: ...`
- `.card-panel__rack`: `display: flex; align-items: center; justify-content: center; gap: 2px; overflow-x: auto;`
- `.card-panel__slider`: `display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; height: 100%;`
- `.card-panel__slide`: `flex: 0 0 100%; scroll-snap-align: start;` on mobile, and `@media (min-width: 768px) { flex: 0 0 calc(50% - 8px); }` so 2 cards display side-by-side (`1/3` and `2/3`) and slide horizontally to `3/3`.

---

## Verification Plan
1. Run `npx tsc -p tsconfig.app.json --noEmit`.
2. Verify clicking **CARD** slides the panel in right-to-left, shows the live rack on top, shows uploaded cards side-by-side (`1/3`, `2/3`) with horizontal slide to `3/3`, and clicking **Back** slides it out left-to-right.
