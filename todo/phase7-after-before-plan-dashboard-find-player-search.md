# Phase 7 Before/After Plan: Dashboard "Find a player" Search (`game.find`)

## Goal
Connect the dashboard's **"Find a player"** `<input type="search">` to `publishGameFind()` (`game.find`) so typing a player's name queries games with matching connected players (`username`, `fname`, `lname`) using `@bfw/api-sdk`'s `GameFindInputWhereDto.fr_game_seats` relation filter.

---

## 1. `src/app/module/business/dashboard/state.ts`

### 1a. Imports (`L10–14`)

#### Before
```ts
    GameFindInputDto,
    GameFindOutputDto,
    GameFindOutputRowsDto,
    GameFindOutputSelectionSchema,
```

#### After
```ts
    GameFindInputDto,
    /* NEWCODE */
    GameFindInputWhereDto,
    /* NEWCODE */
    GameFindOutputDto,
    GameFindOutputRowsDto,
    GameFindOutputSelectionSchema,
```

### 1b. Signal & Setter (`L63–66`, `L134–138`)

#### Before
```ts
    // NEWCODE
    private readonly _games = signal<BMDashboardGameType[]>([]);
    public readonly games = this._games.asReadonly();
```

#### After
```ts
    // NEWCODE
    private readonly _games = signal<BMDashboardGameType[]>([]);
    public readonly games = this._games.asReadonly();

    /* NEWCODE: dashboard "Find a player" search query */
    private readonly _searchQuery = signal<string>('');
    public readonly searchQuery = this._searchQuery.asReadonly();
    /* NEWCODE */
```

#### Before (`L134–138`)
```ts
    // NEWCODE
    public setSelectedGruleId(gruleId: number | null): void {
        this._selectedGruleId.set(gruleId);
    }
```

#### After
```ts
    // NEWCODE
    public setSelectedGruleId(gruleId: number | null): void {
        this._selectedGruleId.set(gruleId);
    }

    /* NEWCODE */
    public setSearchQuery(query: string): void {
        this._searchQuery.set(query);
    }
    /* NEWCODE */
```

### 1c. `publishGameFind()` (`L275–305`)

#### Before
```ts
    public async publishGameFind(gruleId: number): Promise<void> {
        if (!this.wsConnected()) return;

        /* NEWCODE: only fetch active games added within the last 3 hours */
        const threeHoursAgoIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
        /* NEWCODE */

        const filter: GameFindInputDto = {
            take: 100,
            withDeleted: false,
            order: {
                started: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                created: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
            },
            where: [
                {
                    grule_id: { equal: String(gruleId) },
                    ended: { nulls: true },
                    active: { nulls: true },
                    suspended: { nulls: true },
                    deleted: { nulls: true },
                    /* NEWCODE */
                    created: { mte: threeHoursAgoIso },
                    /* NEWCODE */
                    // allow_join: { into: [GameAllowJoinEnum.ONLY_FRIEND, GameAllowJoinEnum.PUBLIC] },
                    allow_join: { into: [String(GameAllowJoinEnumAddon.ONLY_FRIEND), String(GameAllowJoinEnumAddon.PUBLIC)] },
                },
            ],
        };
```

#### After
```ts
    /* OLDCODE
    public async publishGameFind(gruleId: number): Promise<void> {
    OLDCODE */
    /* NEWCODE */
    public async publishGameFind(gruleId: number, searchQuery: string = this._searchQuery()): Promise<void> {
    /* NEWCODE */
        if (!this.wsConnected()) return;

        /* NEWCODE: only fetch active games added within the last 3 hours */
        const threeHoursAgoIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
        /* NEWCODE */

        /* NEWCODE: build where clause and apply player name filter when searchQuery is non-empty */
        const trimmedSearch = searchQuery.trim();
        const whereClause: GameFindInputWhereDto = {
            grule_id: { equal: String(gruleId) },
            ended: { nulls: true },
            active: { nulls: true },
            suspended: { nulls: true },
            deleted: { nulls: true },
            created: { mte: threeHoursAgoIso },
            allow_join: { into: [String(GameAllowJoinEnumAddon.ONLY_FRIEND), String(GameAllowJoinEnumAddon.PUBLIC)] },
        };
        if (trimmedSearch) {
            const pattern = `%${trimmedSearch}%`;
            whereClause.fr_game_seats = [
                {
                    deleted: { nulls: true },
                    user_disconnected: { nulls: true },
                    fr_user: [
                        { username: { like: pattern } },
                        { fname: { like: pattern } },
                        { lname: { like: pattern } },
                    ],
                },
            ];
        }
        /* NEWCODE */

        const filter: GameFindInputDto = {
            take: 100,
            withDeleted: false,
            order: {
                started: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
                created: { direction: RecordSortDirectionEnum.DESC, nulls: RecordSortNullPositionEnum.LAST },
            },
            /* OLDCODE
            where: [
                {
                    grule_id: { equal: String(gruleId) },
                    ended: { nulls: true },
                    active: { nulls: true },
                    suspended: { nulls: true },
                    deleted: { nulls: true },
                    created: { mte: threeHoursAgoIso },
                    allow_join: { into: [String(GameAllowJoinEnumAddon.ONLY_FRIEND), String(GameAllowJoinEnumAddon.PUBLIC)] },
                },
            ],
            OLDCODE */
            /* NEWCODE */
            where: [whereClause],
            /* NEWCODE */
        };
```

### 1d. `handleGameStartEvent()` (`L421–429`)

Prevent newly started games from appearing in a filtered search list unless a player matches the active search query.

#### Before
```ts
        if (!this.isJoinableAllowJoin(row.allow_join)) return;

        const nextGame = this.mapGameRow(row as GameFindOutputRowsDto);
```

#### After
```ts
        if (!this.isJoinableAllowJoin(row.allow_join)) return;

        const nextGame = this.mapGameRow(row as GameFindOutputRowsDto);

        /* NEWCODE: when a player search is active, only prepend newly started games matching the search */
        const activeSearch = this._searchQuery().trim().toLowerCase();
        if (activeSearch) {
            const matches = nextGame.players.some((p) => p.name.toLowerCase().includes(activeSearch));
            if (!matches) return;
        }
        /* NEWCODE */
```

---

## 2. `src/app/module/business/dashboard/service.ts`

Debounce `publishGameFind()` by 300ms when `searchQuery` changes, and add `onSearchChange()`.

### 2a. `effect()` in `constructor()` (`L59–65`)

#### Before
```ts
        effect(() => {
            const gruleId = this.state.selectedGruleId();
            const connected = this.state.wsConnected();
            if (gruleId !== null && connected) {
                untracked(() => void this.state.publishGameFind(gruleId));
            }
        });
```

#### After
```ts
        effect((onCleanup) => {
            const gruleId = this.state.selectedGruleId();
            const connected = this.state.wsConnected();
            /* NEWCODE: re-run game.find when searchQuery changes (debounced 300ms while typing) */
            const searchQuery = this.state.searchQuery();
            if (gruleId !== null && connected) {
                if (searchQuery.trim().length === 0) {
                    untracked(() => void this.state.publishGameFind(gruleId, searchQuery));
                    return;
                }
                const timer = setTimeout(() => {
                    untracked(() => void this.state.publishGameFind(gruleId, searchQuery));
                }, 300);
                onCleanup(() => clearTimeout(timer));
            }
            /* NEWCODE */
        });
```

### 2b. `onSearchChange()` (`L142–145`)

#### Before
```ts
    public onGruleChange(gruleId: number | null): void {
        this.state.setSelectedGruleId(gruleId);
    }
```

#### After
```ts
    public onGruleChange(gruleId: number | null): void {
        this.state.setSelectedGruleId(gruleId);
    }

    /* NEWCODE */
    public onSearchChange(query: string): void {
        this.state.setSearchQuery(query);
    }
    /* NEWCODE */
```

---

## 3. `src/app/module/business/dashboard/template.html`

### Before (`L66–69`)
```html
        <input matInput type="search" [attr.aria-label]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco"
          [placeholder]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco" />
```

### After
```html
        <!-- OLDCODE
        <input matInput type="search" [attr.aria-label]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco"
          [placeholder]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco" />
        OLDCODE -->
        <!-- NEWCODE -->
        <input matInput type="search" [value]="service.state.searchQuery()"
          (input)="service.onSearchChange($any($event.target).value)"
          [attr.aria-label]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco"
          [placeholder]="'BM_DASHBOARD.ACTIVE.SEARCH' | transloco" />
        <!-- NEWCODE -->
```

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc --noEmit` -> exit code `0`.
2. Type a player's `username`, `fname`, or `lname` in **Find a player** -> verify `game.find` is emitted after ~300ms with `where[0].fr_game_seats[0].fr_user` `like: "%<term>%"` and the Active Games list updates.
3. Clear the search box -> verify `game.find` runs immediately without `fr_game_seats` filter and restores the full active games list.
