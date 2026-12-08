# Phase Play: Keep Opponent Winner Exposure Clear After Mah Jongg (Before / After Plan)

## 1. Root Cause Analysis

When an **opponent seat (`"top"`, `"left"`, or `"right"`)** wins Mah Jongg (such as Player 2 in the `"top"` seat):

1. On the initial finished `subscribePlay` update (`phase: 5`), [`revealOpponentHands()`](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts#L9688-L9734) destroys `this.calledOpponentExposureTiles[winnerSeat]` once and calls `this.showWinnerExposureLabel(result.winner)`, which sets `this.winnerSeatForExposureLabel = winnerSeat` and displays `"WINNER"`.
2. Right afterward, subsequent WebSocket updates (e.g., follow-up `subscribePlay` / `subscribePersonal` frames) trigger Angular's [`all_seat_exposures()` effect](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/component.ts#L1760-L1794), emitting `"exposures:update"` to Phaser.
3. In [`renderExposuresSet()`](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts#L6693-L6853):
   - **Bottom winner** has a persistent guard (`if (this.isBottomWinnerHidden)`), so Bottom's exposure tiles stay hidden across future `exposures:update` calls.
   - **Opponent winners** have no guard in the `for (const seat of ["top", "left", "right"] as const)` loop, so `renderExposuresSet()` unconditionally re-creates the winner's exposed melds (`exposures[seat]`) behind `"WINNER"`.

---

## 2. File to Modify
- [src/app/module/business/game/phaser/scenes/scene.ts](file:///Users/softdev/Documents/DeveloperHD/nestjs/mahjfit.com/app.mahjfit.com/src/app/module/business/game/phaser/scenes/scene.ts)

*(Plan only — no source files modified yet.)*

---

## 3. Before / After Code Change

### `src/app/module/business/game/phaser/scenes/scene.ts` — Skip Re-Rendering Exposures for the Opponent Winner Seat in `renderExposuresSet()`
**Location**: around lines `6711-6720`

#### BEFORE
```ts
    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      const melds = exposures[seat];

      // Clean up old ones since they don't have interactions
      this.calledOpponentExposureTiles[seat].forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[seat] = [];

      /* OLDCODE
      for (const meld of melds) {
      OLDCODE */
      /* NEWCODE */
      let opponentMeldIndex = 0;
```

#### AFTER
```ts
    // Render opponent exposures from the API
    for (const seat of ["top", "left", "right"] as const) {
      const melds = exposures[seat];

      // Clean up old ones since they don't have interactions
      this.calledOpponentExposureTiles[seat].forEach((img) => img.destroy());
      this.calledOpponentExposureTiles[seat] = [];

      /* NEWCODE */
      // Keep the winner's exposure tray clear across follow-up exposures:update events ("WINNER" label sits here)
      if (this.winnerSeatForExposureLabel === seat) {
        for (const meld of melds ?? []) {
          const meldTiles = Array.isArray(meld?.tiles)
            ? meld.tiles
            : meld?.tiles && typeof meld.tiles === "object"
              ? Object.values(meld.tiles)
              : meld?.tile
                ? [meld.tile]
                : [];
          for (const tile of meldTiles as any[]) {
            if (tile?.tile_id != null && this.removeTileFromDiscardArea(tile.tile_id)) {
              discardAreaChanged = true;
            }
          }
        }
        this.layoutCalledOpponentExposureTiles(seat);
        continue;
      }
      /* NEWCODE */

      /* OLDCODE
      for (const meld of melds) {
      OLDCODE */
      /* NEWCODE */
      let opponentMeldIndex = 0;
```

---

## 4. Why This Is Safe

- `this.winnerSeatForExposureLabel` is set inside `revealOpponentHands()` whenever a Mah Jongg winner exists (`top`, `left`, `right`, or `bottom`).
- It is already cleared automatically when leaving `GamePhaseEnum.FINISHED` (`setTablePhase()`, line `1637`) and on scene `SHUTDOWN` (line `1195`), so Play Again / new games are unaffected.
- Any claimed discard tile in the winning meld is still cleared from the discard grid via `this.removeTileFromDiscardArea(...)` before `continue`.

---

## 5. Verification Plan (Once Applied)

1. Run `tsc --noEmit` and `ngc -p tsconfig.app.json --noEmit`.
2. Trigger a game where an opponent seat (`top`, `left`, or `right`) declares Mah Jongg after having exposed melds.
3. Verify the winning seat's exposure tray stays empty with only the `"WINNER"` label visible, while losing seats show their exposed melds + revealed hand tiles and the popup displays the winner's full hand.
