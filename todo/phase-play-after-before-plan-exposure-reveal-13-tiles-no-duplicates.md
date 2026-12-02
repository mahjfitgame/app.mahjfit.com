# Before & After Plan (Implemented Surgical Fix): End-of-Game Rack-to-Exposure Reveal & Zero Scroll Duplicates

## 1. Summary of Implemented Surgical Changes

Instead of refactoring `all_seat_exposures`, `setRack()`, or mid-game `renderExposuresSet()`, the fix targets only the end-of-game reveal and scroll bounds:

1. **`src/app/module/business/game/state/state.ts`**: **Unchanged** (mid-game exposure and rack state untouched).
2. **`src/app/module/business/game/phaser/component.ts`**:
   - Added a one-shot `lastFinishedRevealKey` guard (reset on `game_keyid` change) inside the `FINISHED` `effect()` so `setMahjongWinPopup()`, `"table:wall-game"`, and `"ui:dead-hand-claimed"` run once per finished game.
   - Updated the Mahjong fallback loop to prefer `rack.hand_order` when present and deduplicate `fallbackTileIds`.
   - Updated the Dead Hand (`else`) branch at `FINISHED` to extract non-bottom `rack.hand` (`hand_order` first) and pass `deadOpponentHands` with `"ui:dead-hand-claimed"`.
3. **`src/app/module/business/game/phaser/scenes/scene.ts`**:
   - Updated `"ui:dead-hand-claimed"` to play `"dead-hand"` SFX and invoke `revealAllSeatsHandsForWallGame(opponentHands, true)`.
   - Deduplicated by `tile-id` in `revealBottomHandToExposure()`, `revealOpponentHands()`, `revealAllSeatsHandsForWallGame()`, and `renderExposuresSet()` (`isBottomHandRevealed` preservation).
   - Hid bottom `"rack"` sprites when `result.winner === "bottom"` in `revealOpponentHands()` so the winner's table stays empty.
   - Fixed inverted opponent angles (`left = -90`, `right = 90`) in `revealAllSeatsHandsForWallGame()`.
   - Added `edgePadding = Math.max(5, Math.round(tile.width * 0.18)) * 2` to `maxLeftExposureScroll()`, `maxRightExposureScroll()`, `maxTopExposureScroll()`, and `maxBottomExposureScroll()`.

---

## 2. Mandatory Invariants Followed
- Did NOT read or follow `todo/Frontend Development.txt`.
- Preserved all replaced code inside `/* OLDCODE ... OLDCODE */` and marked new code with `/* NEWCODE ... NEWCODE */`.
