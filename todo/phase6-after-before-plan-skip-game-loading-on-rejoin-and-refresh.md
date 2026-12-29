# Phase 6 Before/After Plan: Skip `Game_Loading` Audio on Rejoin & Browser Page Refresh

## Goal
Play the `Game_Loading` sound only on a fresh game entry (new game start or first-time host-accepted join), and skip it completely when:
1. A disconnected player **rejoins** an existing game from the dashboard (`handlePlayerJoinEvent`).
2. The user **refreshes** the `/game/:gkeyid` browser tab.

---

## 1. `src/app/module/business/dashboard/state.ts`

Track whether the accepted navigation came from a direct reconnect/rejoin (`handlePlayerJoinEvent`) vs a host-accepted new join (`handleJoinDecisionEvent`).

### 1a. Signal (`L77–79`)

#### Before
```ts
    private readonly _joinAcceptedKeyid = signal<string | null>(null);
    public readonly joinAcceptedKeyid = this._joinAcceptedKeyid.asReadonly();
```

#### After
```ts
    private readonly _joinAcceptedKeyid = signal<string | null>(null);
    public readonly joinAcceptedKeyid = this._joinAcceptedKeyid.asReadonly();

    /* NEWCODE: true when the player reconnected directly via player.join rather than a new join acceptance */
    private readonly _joinIsRejoin = signal<boolean>(false);
    public readonly joinIsRejoin = this._joinIsRejoin.asReadonly();
    /* NEWCODE */
```

### 1b. `resetJoinState()` (`L144–148`)

#### Before
```ts
    public resetJoinState(): void {
        this._joinStatus.set('idle');
        this._joinMessage.set(null);
        this._joinAcceptedKeyid.set(null);
    }
```

#### After
```ts
    public resetJoinState(): void {
        this._joinStatus.set('idle');
        this._joinMessage.set(null);
        this._joinAcceptedKeyid.set(null);
        /* NEWCODE */
        this._joinIsRejoin.set(false);
        /* NEWCODE */
    }
```

### 1c. `handlePlayerJoinEvent()` (`L470–482`)

#### Before
```ts
        if (
            uId != null &&
            uId === this.ctxp.state.user_id &&
            keyid &&
            selectedGame?.keyid === keyid &&
            (joinStatus === 'submitting' || joinStatus === 'pending')
        ) {
            this._joinAcceptedKeyid.set(keyid);
        }
```

#### After
```ts
        if (
            uId != null &&
            uId === this.ctxp.state.user_id &&
            keyid &&
            selectedGame?.keyid === keyid &&
            (joinStatus === 'submitting' || joinStatus === 'pending')
        ) {
            /* NEWCODE */
            this._joinIsRejoin.set(true);
            /* NEWCODE */
            this._joinAcceptedKeyid.set(keyid);
        }
```

---

## 2. `src/app/module/business/dashboard/service.ts`

Read `joinIsRejoin()` before `resetJoinState()` and pass `{ state: { isRejoin } }` to `router.navigateByUrl(...)`.

### Before (`L68–83`)
```ts
        effect(() => {
            const acceptedKeyid = this.state.joinAcceptedKeyid();
            if (acceptedKeyid) {
                untracked(() => {
                    /* OLDCODE
                    this.dialog.closeAll();
                    this.state.resetJoinState();
                    OLDCODE */
                    /* NEWCODE: reset joinState before closeAll so afterClosed does not cancel an accepted join */
                    this.state.resetJoinState();
                    this.dialog.closeAll();
                    /* NEWCODE */
                    void this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(acceptedKeyid));
                });
            }
        });
```

### After
```ts
        effect(() => {
            const acceptedKeyid = this.state.joinAcceptedKeyid();
            if (acceptedKeyid) {
                untracked(() => {
                    /* NEWCODE */
                    const isRejoin = this.state.joinIsRejoin();
                    /* NEWCODE */
                    /* OLDCODE
                    this.dialog.closeAll();
                    this.state.resetJoinState();
                    OLDCODE */
                    /* NEWCODE: reset joinState before closeAll so afterClosed does not cancel an accepted join */
                    this.state.resetJoinState();
                    this.dialog.closeAll();
                    /* NEWCODE */
                    /* OLDCODE
                    void this.router.navigateByUrl(BMGameInstanceRoute.absolutePath(acceptedKeyid));
                    OLDCODE */
                    /* NEWCODE */
                    void this.router.navigateByUrl(
                        BMGameInstanceRoute.absolutePath(acceptedKeyid),
                        { state: { isRejoin } },
                    );
                    /* NEWCODE */
                });
            }
        });
```

---

## 3. `src/app/module/business/game/component.ts`

Skip `startLoadingSound()` when navigating via rejoin (`history.state?.isRejoin === true`) or when `sessionStorage` already records that `Game_Loading` played for this `gkeyid` (browser page refresh).

### Before (`ngOnInit`, `L95–107`)
```ts
    await this.service.state.whenReady();
    // the game runs from the url keyid only
    this.service.state.setUrlGkeyid(this.gkeyid());

    // NEWCODE: play Game_Loading sprite before table mounts if audio is enabled
    if (this.service.state.game_audio_enabled()) {
      this.startLoadingSound();
    }

    // game key is always set here, empty key already went to /new-game above
    const gkeyid = this.gkeyid();
```

### After
```ts
    await this.service.state.whenReady();
    // the game runs from the url keyid only
    const gkeyid = this.gkeyid();
    this.service.state.setUrlGkeyid(gkeyid);

    /* NEWCODE: play Game_Loading only on initial entry (skip on rejoin or browser refresh) */
    const isRejoin = Boolean((typeof history !== 'undefined' ? history.state as { isRejoin?: boolean } | null : null)?.isRejoin);
    const loadingSoundKey = gkeyid ? `bm_game_loading_played_${gkeyid}` : null;
    const alreadyPlayed = Boolean(loadingSoundKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(loadingSoundKey) === '1');
    if (this.service.state.game_audio_enabled() && !isRejoin && !alreadyPlayed) {
      if (loadingSoundKey && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(loadingSoundKey, '1');
        } catch {
          // Ignore storage quota/privacy mode errors
        }
      }
      this.startLoadingSound();
    }
    /* NEWCODE */

    // game key is always set here, empty key already went to /new-game above
```

*(Note: remove the duplicate `const gkeyid = this.gkeyid();` below line 105 since `gkeyid` is hoisted 8 lines above.)*

---

## Verification Plan
1. `PATH=/Users/softdev/.nvm/versions/node/v26.0.0/bin:/usr/bin:/bin npx tsc --noEmit` -> exit code `0`.
2. **New game / first-time join:** `Game_Loading` plays in full.
3. **Browser refresh on `/game/:gkeyid`:** `sessionStorage` has `bm_game_loading_played_<gkeyid> === '1'` -> `Game_Loading` does not play.
4. **Rejoin from dashboard:** `history.state.isRejoin === true` -> `Game_Loading` does not play.
