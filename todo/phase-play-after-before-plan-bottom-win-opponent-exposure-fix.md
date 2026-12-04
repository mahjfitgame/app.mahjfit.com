# Phase Play: Fix Opponent Exposure Reveal & Bottom Rack/Exposure Cleanup on Bottom Seat Mahjong Win (Before / After Plan)

## 1. Root Cause Analysis

When the **bottom seat wins Mahjong** (especially after claiming the winning discard, as seen in the screenshot where `last_claim` and `finished_reason: "MAHJONG"` are both present), the Angular **MAH JONGG!** popup opens, yet in Phaser:
- Opponent trays (`top`, `left`, `right`) remain empty,
- Bottom's own rack and exposure tiles remain visible,
- Debug opponent hand tiles remain visible on the margins.

This happens because of **three interacting regressions** across `component.ts` and `scene.ts`:

1. **Pending Claim Presentation Traps `"mahjong:win"` (`component.ts` + `scene.ts`)**:
   - In `component.ts:emitResolvedClaimPresentation()`, when `play_phase() === FINISHED && play_finished_reason() === "MAHJONG"`, it still emits `"claim:resolved"` before `"exposures:update"` and `"mahjong:win"`.
   - In `scene.ts:handleResolvedClaimPresentation()`, `this.activeClaimPresentation` is set and waits solely on a Phaser tween's `onComplete` callback with no fallback safety timer. If another discard layout/tween interrupts or cancels that tween, `activeClaimPresentation` never clears, leaving `{ type: "mahjong" }` stuck in `deferredClaimVisualUpdates` forever.
   - Even when the tween completes normally, running `"claim:resolved"` after the game has already finished delays `"mahjong:win"` while the HTML popup is already open.

2. **`renderExposuresSet()` Wipes Out Revealed Opponent Tiles & Unhides Bottom Winner Exposures (`scene.ts`)**:
   - In `state.ts:all_seat_exposures()`, opponent rack hands are appended only for `WALL_EMPTY`, not for `MAHJONG`.
   - In `scene.ts:renderExposuresSet()`, Bottom has `this.revealedBottomHandSprites` preserved, but the opponent loop (`top`, `left`, `right`) unconditionally runs:
     ```ts
     this.calledOpponentExposureTiles[seat].forEach((img) => img.destroy());
     this.calledOpponentExposureTiles[seat] = [];
     ```
   - Any `"exposures:update"` arriving after `revealOpponentHands()` (including queued updates or subsequent WebSocket frames) destroys every revealed opponent hand tile.
   - Similarly, if `winner === "bottom"` already hid Bottom's exposure tiles, a subsequent `renderExposuresSet()` rebuilds/shows them.

3. **Late `rack:set` & Phase Transition Ordering (`scene.ts`)**:
   - `reconcileRackTiles()` sets `existingRuntime.image.setVisible(true)` and creates visible sprites without checking whether the bottom hand has been hidden/revealed at game end.
   - `setTablePhase(GamePhaseEnum.FINISHED)` does not clear `debugOpponentHandTiles`, and in `component.ts` the `debug:opponent-hands` `effect()` executes before the `table:phase` `effect()`.

---

## 2. Files to Modify
- [src/app/module/business/game/phaser/component.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts)
- [src/app/module/business/game/phaser/scenes/scene.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts)

*(No code changes applied yet — plan for confirmation first.)*

---

## 3. Before / After Code Changes

### Change 1: `component.ts` — Skip `claim:resolved` Blocking Once Game Is Finished (`emitResolvedClaimPresentation`)
**Location**: `src/app/module/business/game/phaser/component.ts` around lines 3516-3528

#### BEFORE
```ts
    const tileId = Number(tile!.tile_id);
    const exposureContainsClaimedTile = Object.values(exposures).some((melds: any[]) =>
      (melds ?? []).some((meld: any) => {
        const meldTiles = meld?.tiles
          ? (Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles))
          : (meld?.tile ? [meld.tile] : []);
        return meldTiles.some((meldTile: any) => Number(meldTile?.tile_id) === tileId);
      }),
    );
    const isMahjong = this.gameState.play_phase() === GamePhaseEnum.FINISHED
      && this.gameState.play_finished_reason() === "MAHJONG";
    if (!exposureContainsClaimedTile && !isMahjong) return false;
```

#### AFTER
```ts
    /* OLDCODE
    const tileId = Number(tile!.tile_id);
    const exposureContainsClaimedTile = Object.values(exposures).some((melds: any[]) =>
      (melds ?? []).some((meld: any) => {
        const meldTiles = meld?.tiles
          ? (Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles))
          : (meld?.tile ? [meld.tile] : []);
        return meldTiles.some((meldTile: any) => Number(meldTile?.tile_id) === tileId);
      }),
    );
    const isMahjong = this.gameState.play_phase() === GamePhaseEnum.FINISHED
      && this.gameState.play_finished_reason() === "MAHJONG";
    if (!exposureContainsClaimedTile && !isMahjong) return false;
    OLDCODE */
    /* NEWCODE */
    // Once the game has finished, do not trigger a blocking discard claim animation
    if (this.gameState.play_phase() === GamePhaseEnum.FINISHED) {
      return false;
    }

    const tileId = Number(tile!.tile_id);
    const exposureContainsClaimedTile = Object.values(exposures).some((melds: any[]) =>
      (melds ?? []).some((meld: any) => {
        const meldTiles = meld?.tiles
          ? (Array.isArray(meld.tiles) ? meld.tiles : Object.values(meld.tiles))
          : (meld?.tile ? [meld.tile] : []);
        return meldTiles.some((meldTile: any) => Number(meldTile?.tile_id) === tileId);
      }),
    );
    if (!exposureContainsClaimedTile) return false;
    /* NEWCODE */
```

---

### Change 2: `scene.ts` — Track Revealed Opponent Hands & Bottom Winner Hidden State + Clear on Phase Reset / Shutdown
**Location**: `src/app/module/business/game/phaser/scenes/scene.ts` around lines 228-241 and lines 1162-1170

#### BEFORE (Fields)
```ts
  private isBottomHandRevealed: boolean = false;
  private readonly revealedBottomHandSprites: Phaser.GameObjects.Image[] = [];
```

#### AFTER (Fields)
```ts
  private isBottomHandRevealed: boolean = false;
  private readonly revealedBottomHandSprites: Phaser.GameObjects.Image[] = [];
  /* NEWCODE */
  private isBottomWinnerHidden: boolean = false;
  private revealedOpponentTileIds: Record<"top" | "left" | "right", number[]> = {
    top: [],
    left: [],
    right: [],
  };
  /* NEWCODE */
```

And in `setTablePhase(phase: GamePhaseEnum)` (around lines 1582-1588):

#### BEFORE
```ts
    this.updatePhaseUi();
    /* NEWCODE */
    if (phase === GamePhaseEnum.PASSING) {
      this.playCharlestonSoundIfNeeded();
    }
    /* NEWCODE */
  }
```

#### AFTER
```ts
    /* NEWCODE */
    if (phase === GamePhaseEnum.FINISHED) {
      // Clear debug opponent hands once the game ends so only exposure reveals show
      for (const seat of ["top", "left", "right"] as const) {
        this.debugOpponentHandTiles[seat].forEach((img) => img.destroy());
        this.debugOpponentHandTiles[seat] = [];
      }
    } else {
      // Reset end-of-game reveal flags whenever leaving/starting outside FINISHED
      this.isBottomHandRevealed = false;
      this.isBottomWinnerHidden = false;
      this.revealedOpponentTileIds = { top: [], left: [], right: [] };
    }
    /* NEWCODE */
    this.updatePhaseUi();
    /* NEWCODE */
    if (phase === GamePhaseEnum.PASSING) {
      this.playCharlestonSoundIfNeeded();
    }
    /* NEWCODE */
```

And in `SHUTDOWN` listener (around line 1162):
Reset `this.isBottomHandRevealed = false`, `this.isBottomWinnerHidden = false`, `this.revealedBottomHandSprites.length = 0`, and `this.revealedOpponentTileIds = { top: [], left: [], right: [] }`.

---

### Change 3: `scene.ts` — Prevent `rack:set` from Un-Hiding Bottom Rack After Win/Reveal (`reconcileRackTiles`)
**Location**: `src/app/module/business/game/phaser/scenes/scene.ts` around lines 2850-2854 and line 3001-3005

#### BEFORE (Existing Rack Runtime)
```ts
        // Stop any pass animation tweens and restore visibility and scale for rack tiles
        this.tweens.killTweensOf(existingRuntime.image);
        existingRuntime.image.setVisible(true);
```

#### AFTER (Existing Rack Runtime)
```ts
        // Stop any pass animation tweens and restore visibility and scale for rack tiles
        this.tweens.killTweensOf(existingRuntime.image);
        /* OLDCODE
        existingRuntime.image.setVisible(true);
        OLDCODE */
        /* NEWCODE */
        // Keep rack hidden when game has finished and bottom hand was hidden/revealed
        const hideBottomRack = this.isBottomWinnerHidden || this.isBottomHandRevealed;
        existingRuntime.image.setVisible(!hideBottomRack);
        /* NEWCODE */
```

#### BEFORE (Newly Created Rack Sprite)
```ts
      const image = this.add.image(startX, startY, texture.atlasKey, texture.frameKey);
      image.setOrigin(0.5);
      image.setDisplaySize(tileWidth, tileHeight);
      this.applyTileTextureFilter(image, true);
```

#### AFTER (Newly Created Rack Sprite)
```ts
      const image = this.add.image(startX, startY, texture.atlasKey, texture.frameKey);
      image.setOrigin(0.5);
      image.setDisplaySize(tileWidth, tileHeight);
      /* NEWCODE */
      if (this.isBottomWinnerHidden || this.isBottomHandRevealed) {
        image.setVisible(false);
      }
      /* NEWCODE */
      this.applyTileTextureFilter(image, true);
```

---

### Change 4: `scene.ts` — Preserve Bottom-Winner Hidden State & Revealed Opponent Tiles Inside `renderExposuresSet()`
**Location**: `src/app/module/business/game/phaser/scenes/scene.ts` around lines 6477-6595

#### BEFORE
```ts
    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);

    this.layoutCalledBottomExposureTiles();
    this.updateExposureCloseButtonsState();
    this.updateInstructionText();

    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      ...
      this.layoutCalledOpponentExposureTiles(seat);
    }
```

#### AFTER
```ts
    this.calledBottomExposureTiles.length = 0;
    this.calledBottomExposureTiles.push(...orderedBottomTiles);

    /* NEWCODE */
    // Keep bottom exposure tiles hidden if bottom seat won Mahjong (displayed in win popup)
    if (this.isBottomWinnerHidden) {
      for (const img of this.calledBottomExposureTiles) {
        if (img && img.active) img.setVisible(false);
      }
    }
    /* NEWCODE */

    this.layoutCalledBottomExposureTiles();
    this.updateExposureCloseButtonsState();
    this.updateInstructionText();

    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      ... // (existing loop that builds server melds and pushes to calledOpponentExposureTiles[seat])

      /* NEWCODE */
      // Preserve any end-of-game revealed hand tiles so exposures:update never wipes them
      const extraRevealedIds = this.revealedOpponentTileIds[seat];
      if (extraRevealedIds.length > 0) {
        const renderedIds = new Set<number>();
        for (const existingImg of this.calledOpponentExposureTiles[seat]) {
          const existingId = Number(existingImg?.getData?.("tile-id"));
          if (!isNaN(existingId)) renderedIds.add(existingId);
        }

        const revealMeldIndex = this.calledOpponentExposureTiles[seat].length > 0
          ? (this.calledOpponentExposureTiles[seat][this.calledOpponentExposureTiles[seat].length - 1].getData("meld-index") ?? 0) + 1
          : 0;
        const tileSize = this.calledOpponentExposureTileSize(seat);

        for (const rawId of extraRevealedIds) {
          const numId = Number(rawId);
          if (isNaN(numId) || renderedIds.has(numId)) continue;
          renderedIds.add(numId);

          const fullTile = this.allTiles[numId];
          if (!fullTile) continue;

          const texture = this.gameService.resolve(fullTile as any, Math.round(tileSize.width));
          if (!texture || !this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
            continue;
          }

          const img = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey).setDepth(42);
          img.setData("meld-index", revealMeldIndex);
          img.setData("tile-id", numId);
          if (seat === "top") img.setAngle(0);
          else if (seat === "left") img.setAngle(-90);
          else if (seat === "right") img.setAngle(90);
          img.setDisplaySize(tileSize.width, tileSize.height);
          this.calledOpponentExposureTiles[seat].push(img);
        }
      }
      /* NEWCODE */
      this.layoutCalledOpponentExposureTiles(seat);
    }
```

---

### Change 5: `scene.ts` — Unblock Queue Immediately on `mahjong:win` & Persist Reveal State (`showMahjongWinCelebration` & `revealOpponentHands` & `revealAllSeatsHandsForWallGame`)
**Location**: `src/app/module/business/game/phaser/scenes/scene.ts` lines 8790-8793, 9120-9202, 9295-9358

#### BEFORE (`showMahjongWinCelebration`)
```ts
  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (this.deferClaimVisualUpdate({ type: "mahjong", payload: result })) return;
    this.renderMahjongWinCelebration(result);
  }
```

#### AFTER (`showMahjongWinCelebration`)
```ts
  /* OLDCODE
  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    if (this.deferClaimVisualUpdate({ type: "mahjong", payload: result })) return;
    this.renderMahjongWinCelebration(result);
  }
  OLDCODE */
  /* NEWCODE */
  private showMahjongWinCelebration(result: MahjongWinCelebration): void {
    // Mahjong ends the game immediately; clear any pending claim pause so reveals never stall
    if (this.activeClaimPresentation) {
      this.resetClaimPresentation();
    }
    this.renderMahjongWinCelebration(result);
  }
  /* NEWCODE */
```

#### AFTER (`revealOpponentHands` + `revealAllSeatsHandsForWallGame`)
Inside `revealOpponentHands(result)` (lines 9120-9202):
- Clear `this.debugOpponentHandTiles[seat]` for `"top"`, `"left"`, `"right"`.
- When `result.winner === "bottom"`: set `this.isBottomWinnerHidden = true;` before hiding `calledBottomExposureTiles` and `rack` sprites.
- When `result.winner !== "bottom"`: set `this.isBottomWinnerHidden = false;`.
- For each non-winner opponent (`seatPos` in `result.opponentHands`), store `this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id))`.
- Inside `revealAllSeatsHandsForWallGame(seatsData)`: also store `this.revealedOpponentTileIds[seat] = tileIds.map(Number).filter((id) => !isNaN(id))` and clear `debugOpponentHandTiles`.

---

### Change 6: `scene.ts` — Add Safety Timeout in `handleResolvedClaimPresentation` So Killed Tweens Cannot Deadlock Mid-Game
**Location**: `src/app/module/business/game/phaser/scenes/scene.ts` around lines 9694-9778

#### AFTER
In `handleResolvedClaimPresentation()`:
- Whenever `this.activeClaimPresentation = payload;` is set alongside a flight tween, also arm a safety `this.claimPresentationTimer = this.time.delayedCall(CLAIM_DISCARD_FLIGHT_MS + CLAIM_RECOGNITION_BEAT_MS + 350, () => this.finishClaimPresentation(payload.key));`.
- Inside `triggerClaimRecognitionBeat()`, cancel any previous `this.claimPresentationTimer?.remove(false)` before scheduling the normal beat timer.
- If a tween is ever interrupted by layout/discard cleanup mid-game, the safety timer automatically finishes the claim presentation and flushes the queue instead of hanging.

---

## 4. Verification Plan
After user approval and implementation:
1. Run `npx tsc -p tsconfig.app.json --noEmit` to confirm **0 TypeScript errors**.
2. Inspect `git diff` to verify all changes use `/* OLDCODE ... OLDCODE */` and `/* NEWCODE ... NEWCODE */` with zero removed code.
3. Verify test scenarios:
   - **Bottom seat wins Mahjong via Wall Pick**: Bottom rack & bottom exposure tiles hide; Top, Left, Right opponent hands appear in their exposure trays; Debug tiles disappear.
   - **Bottom seat wins Mahjong via Claim (`last_claim` present)**: Popup opens AND opponent hands reveal cleanly right away without stalling behind `claim:resolved`; Bottom rack & exposure hide.
   - **Opponent (`top`/`left`/`right`) wins Mahjong**: Winner's exposure stays clear, Bottom's hand moves to Bottom exposure, remaining two opponents reveal in their exposure trays.
   - **Wall Game / Dead Hand**: All remaining seats reveal cleanly and survive subsequent `exposures:update` ticks.
4. Update `docs/ai/WORK_LOG.md`.
