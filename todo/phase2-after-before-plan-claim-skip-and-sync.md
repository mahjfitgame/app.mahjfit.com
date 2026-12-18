# Phase 2: Multi-Human Claim Window Skip & Immediate Hide

## Goal
When a player clicks **Skip** (or **Call** / **Mahjong**) in a multi-human claim window while another human has not responded yet:
1. Immediately hide the Call/Skip buttons (`hideClaimWindow()`) for the player who acted while keeping the discarded tile visible on the table.
2. Prevent intermediate `game.publish.play` updates from re-opening the claim window for that player while waiting for the other human (`gseat_id` support in `play_claim_submissions` + `locallySubmittedClaimKey` guard).

---

## File 1: `src/app/module/business/game/state/state.ts`

### Change 1 — Support `intent.gseat_id` in `play_claim_submissions` (Lines 444–458)

#### Before
```ts
        if (claim.intents && Array.isArray(claim.intents)) {
            for (const intent of claim.intents as any[]) {
                if (intent.seat_id) res[intent.seat_id] = true;
                if (intent.u_id) res[intent.u_id] = true;
            }
        }
```

#### After
```ts
        if (claim.intents && Array.isArray(claim.intents)) {
            for (const intent of claim.intents as any[]) {
                /* NEWCODE: support gseat_id as well as seat_id / u_id */
                const intentSeatId = intent?.gseat_id ?? intent?.seat_id;
                if (intentSeatId) res[intentSeatId] = true;
                if (intent?.u_id) res[intent.u_id] = true;
            }
        }
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### Change 1 — Hide claim window immediately on `ui:skip-clicked` (Lines 695–699)

#### Before
```ts
    this.game.events.on("ui:skip-clicked", () => {
      this.playSfx("skip");
      // Hide discarded tile visual immediately when skip is clicked
      this.uiLayoutManager.setLatestDiscardTile(undefined);
    }, this);
```

#### After
```ts
    this.game.events.on("ui:skip-clicked", () => {
      this.playSfx("skip");
      // NEWCODE: hide Call/Skip buttons immediately while keeping the discarded tile visible
      this.hideClaimWindow();
    }, this);
```

---

## File 3: `src/app/module/business/game/phaser/component.ts`

### Change 1 — Track `locallySubmittedClaimKey` and check `myUid` + `mySeatId` in claim window effects (Lines 1231–1252, 2816–2829, 3925–3934)

#### Before
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const phase = this.gameState.play_phase();
      const isClaimPhase = phase === GamePhaseEnum.CLAIM || phase === GamePhaseEnum.PLAYING;
      if (!this.phaser || !isReady) return;

      const targets: number[] = this.gameState.play_claim_target_seat() || [];
      const submitted: Record<number, boolean> = this.gameState.play_claim_submissions() || {};
      const mySeatId = this.gameState.personal_seat_id();
      const claimTile = this.gameState.play_claim_tile();
      const claimObj = this.gameState.play_claim();

      const fromSeat = this.gameState.play_claim_from_seat();
      const isTargeted = mySeatId !== undefined && (targets.length === 0 ? mySeatId !== fromSeat : targets.includes(mySeatId));
      const hasSubmitted = mySeatId !== undefined && !!submitted[mySeatId];

      if (claimObj && claimTile && isTargeted && !hasSubmitted) {
        this.phaser.events.emit("ui:show-claim-window", { tile: claimTile });
      } else {
        this.phaser.events.emit("ui:hide-claim-window");
      }
    });
```

#### After
```ts
  // Field on PhaserComponent:
  private readonly locallySubmittedClaimKey = signal<string | null>(null);
```
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const phase = this.gameState.play_phase();
      const isClaimPhase = phase === GamePhaseEnum.CLAIM || phase === GamePhaseEnum.PLAYING;
      if (!this.phaser || !isReady) return;

      const targets: number[] = this.gameState.play_claim_target_seat() || [];
      const submitted: Record<number, boolean> = this.gameState.play_claim_submissions() || {};
      const mySeatId = this.gameState.personal_seat_id();
      const myUid = this.gameState.personal_seat_u_id();
      const claimTile = this.gameState.play_claim_tile();
      const claimObj = this.gameState.play_claim();

      const fromSeat = this.gameState.play_claim_from_seat();
      const currentClaimKey = claimObj && claimTile ? `${fromSeat ?? ""}:${claimTile.tile_id ?? ""}` : null;
      const localKey = this.locallySubmittedClaimKey();
      if (!currentClaimKey && localKey !== null) {
        untracked(() => this.locallySubmittedClaimKey.set(null));
      }

      const isTargeted = mySeatId !== undefined && (targets.length === 0 ? mySeatId !== fromSeat : targets.includes(mySeatId));
      const hasSubmitted =
        (mySeatId !== undefined && !!submitted[mySeatId]) ||
        (myUid > 0 && !!submitted[myUid]) ||
        (currentClaimKey !== null && localKey === currentClaimKey);

      if (claimObj && claimTile && isTargeted && !hasSubmitted) {
        this.phaser.events.emit("ui:show-claim-window", { tile: claimTile });
      } else {
        this.phaser.events.emit("ui:hide-claim-window");
      }
    });
```
*(And in `onClaimPanelClick`:)*
```ts
    const fromSeat = this.gameState.play_claim_from_seat();
    const claimKey = `${fromSeat ?? ""}:${claimTile.tile_id ?? ""}`;
    this.locallySubmittedClaimKey.set(claimKey);
```
*(And in `syncClaimWindow()` around line 3928, apply the same `myUid` + `locallySubmittedClaimKey` check.)*

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. In a 2-human game, `U1` discards a tile that opens the claim window for `U2` (and bots/another human).
3. When `U2` clicks **Skip**, the claimed tile image and Call/Skip buttons disappear immediately on `U2`'s board and do **not** re-appear while waiting for remaining players.
