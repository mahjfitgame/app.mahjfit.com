# AI Agent Development Work Log: Mahjfit Client

This log records verified development tasks, bug fixes, refactorings, and architectural audits conducted by AI agents on this repository.

---

## [2026-12-23] Add Looping Background Music (bm-paper_vinyl.mp3) with Audio Ducking & Preferences Sync

- **Agent**: Antigravity
- **Task**:
  - Added looping background music (`public/assets/sounds/bm-paper_vinyl.mp3`) throughout active gameplay, synchronized with user preferences (`game_audio_enabled` / `sound_off`), waiting for the `Shuffle` intro sound on new-game start, pausing/stopping when the game ends (`GamePhaseEnum.FINISHED`), and automatically ducking volume whenever tile voices, Charleston voices, or action SFX play.
- **Implementation**:
  - `src/app/module/business/game/phaser/sound.ts`:
    - Preloaded `bm-paper_vinyl.mp3` separately from the `effects` audio sprite under key `"bgm-paper-vinyl"` and initialized a looping `Phaser.Sound.BaseSound`.
    - Configured balanced gain staging (`bgmBaseVolume = 0.18`, `bgmDuckVolume = 0.06`) with smooth volume tweens (`Sine.easeInOut`) and reference-counted `duckBgmForSound()` leases across `playTileDiscardVoice()`, `playCharlestonVoice()`, `playCharlestonStopVoice()`, `playJokerExchange()`, and prominent `playSfx()` cues (`call`, `charleston-pass`, `pass`, `dead-hand`, `skip`, `sort-rank`, `sort-suit`, `wall-game`, `mahjong`, `joker-exchange`, `hint`, `error_01`, `join-game-request`).
    - Integrated BGM start/pause/resume/stop cleanly with `setMuted()`, `document` `visibilitychange`, `Phaser.Sound.Events.UNLOCKED`, and `destroy()`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added `syncBackgroundMusicState()` triggered on `ui:loading-sound-playing` and `setTablePhase()` so BGM fades in after `Shuffle` completes and stops immediately when `tablePhase === GamePhaseEnum.FINISHED`.
  - `src/app/module/business/game/phaser/component.ts`:
    - Emitted `settings:game-audio` and `ui:loading-sound-playing` before `table:phase` inside `table:ready` so initial mute and intro-loading state are applied before BGM starts.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 active code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified TypeScript compilation (`npx tsc --noEmit`) exited with code 0.

---

## [2026-12-23] Replace Game_Loading Audio with Shuffle.wav & Regenerate Effects Sprite

- **Agent**: Antigravity
- **Task**:
  - Removed `Game_Loading.wav` and replaced it with `Shuffle.wav` in the `effects` audio sprite and codebase.
- **Implementation**:
  - `public/assets/sounds/`:
    - Deleted `Game_Loading.wav` (and `dist/bfw-angular-pwa/browser/assets/sounds/Game_Loading.wav`).
    - Updated `generate-effects.js` to replace `Game_Loading.wav` with `Shuffle.wav` and regenerated `effects.json`, `effects.mp3`, and `effects.webm` (32 sound files; `"Shuffle"` / `"shuffle"` at `38s..46.98s`), synced to `android/app/src/main/assets/public/assets/sounds/` and `dist/bfw-angular-pwa/browser/assets/sounds/`.
  - `src/app/module/business/game/component.ts`:
    - Updated `startLoadingSound()` to fetch `assets/sounds/effects.json` dynamically alongside the audio sprite and play the `"Shuffle"` / `"shuffle"` spritemap slice (with fallback to `38..46.980000000000004`), and updated session tracking key to `bm_shuffle_played_${gkeyid}`.
  - Updated comments referencing `Game_Loading` to `Shuffle` in `src/app/module/business/game/component.ts`, `src/app/module/business/game/phaser/component.ts`, `src/app/module/business/game/phaser/scenes/scene.ts`, and `src/app/module/business/new-game/service.ts`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 active code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified TypeScript compilation (`npx tsc --noEmit`) exited with code 0.

---

## [2026-12-04] Fix Bottom Seat Mahjong Win Opponent Exposure Reveal & Bottom Rack/Exposure Cleanup

- **Agent**: Antigravity
- **Task**:
  - Resolve recurring regression where opponent rack hands failed to reveal in their exposure panels (and bottom rack/exposure tiles remained visible) when the bottom seat won Mahjong (especially on a claim win with `last_claim`).
- **Root Causes**:
  - `component.ts:emitResolvedClaimPresentation()` emitted `"claim:resolved"` even when `play_phase() === GamePhaseEnum.FINISHED && play_finished_reason() === "MAHJONG"`, causing `scene.ts:handleResolvedClaimPresentation()` to set `activeClaimPresentation` and defer `"exposures:update"` / `"mahjong:win"` (with no fallback timer if the flight tween was interrupted).
  - `scene.ts:renderExposuresSet()` destroyed `calledOpponentExposureTiles[seat]` unconditionally on every `exposures:update`, wiping out opponent hands revealed by `revealOpponentHands()` because `state.ts:all_seat_exposures()` only includes opponent hands for `WALL_EMPTY`.
  - `scene.ts:reconcileRackTiles()` set `setVisible(true)` without checking `isBottomWinnerHidden` / `isBottomHandRevealed`, and `setTablePhase(GamePhaseEnum.FINISHED)` did not clear `debugOpponentHandTiles`.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Guarded `emitResolvedClaimPresentation()` and `emitExposureClaimPresentationFallback()` to skip emitting `"claim:resolved"` once `play_phase() === GamePhaseEnum.FINISHED`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added `isBottomWinnerHidden` and `revealedOpponentTileIds` state tracking, reset outside `GamePhaseEnum.FINISHED` and on `SHUTDOWN`.
    - Cleared `debugOpponentHandTiles` when entering `GamePhaseEnum.FINISHED` in `setTablePhase()` and in `revealOpponentHands()`.
    - Updated `showMahjongWinCelebration()` to clear any active claim presentation immediately instead of deferring `"mahjong:win"`.
    - Updated `revealOpponentHands()` and `revealAllSeatsHandsForWallGame()` to persist `revealedOpponentTileIds[seat]` and `isBottomWinnerHidden`.
    - Updated `renderExposuresSet()` to keep bottom winner exposures hidden and re-append preserved `revealedOpponentTileIds[seat]` tiles so `exposures:update` never erases end-of-game reveals.
    - Updated `reconcileRackTiles()` to respect `isBottomWinnerHidden || isBottomHandRevealed` so late rack syncs never unhide bottom rack tiles.
    - Added a fallback safety timer in `handleResolvedClaimPresentation()` (cleared in `triggerClaimRecognitionBeat()`) so interrupted flight tweens cannot deadlock mid-game claim presentation.
- **Invariants Upheld**:
  - Preserved all replaced code with `/* OLDCODE ... OLDCODE */` and labeled additions with `/* NEWCODE ... NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation with `./node_modules/.bin/tsc --noEmit` (**0 errors**).

---

## [2026-12-04] Full WebSocket Error Handling, Disconnect/Reconnect Recovery & Action Revert

- **Agent**: Antigravity
- **Task**:
  - Implement robust, unified WebSocket error handling (`[WS] Connection error: Bad request`, server `subscribeError` failures, local emit throws, action watchdog timeouts, and socket disconnects/reconnects) with full visual revert and authoritative state re-sync across all gameplay actions (Charleston pass, Charleston second-round vote, pick, discard, claim/skip, reverse call, create exposure, Joker exchange, tile sort, Mah Jongg declare, Dead Hand call).
- **Root Cause**:
  - `PhaserComponent` only handled `game.subscribe.action.charlestone` / `pass_round` and discard fallback; errors on other actions or generic connection errors left optimistic UI mutations stranded.
  - `PhaserFlow.applyPassWaitingResult()` mutated `this.state.rackTiles` before server confirmation, `submitPassWaitingTiles()` destroyed `passCloseButtons` and had no generation cancellation on failure, and `handlePassFailed()` left tiles stranded if close buttons or rack state were out of sync.
  - `GameState` did not track in-flight WS action transactions (`pending_ws_action`), did not clean up `subscribeError`, and did not monitor `ws.onStateChange` to revert in-flight actions on disconnect or re-join rooms and re-sync authoritative state via `publicStart` after reconnect.
- **Implementation**:
  - `src/app/module/business/game/state/ws-action-coordinator.ts` & `ws-action-coordinator.spec.ts`:
    - Added pure helpers `resolveActionTypeFromWsEvent`, `formatGameActionErrorMessage`, and `isPendingActionConfirmed` plus 10 Vitest unit tests.
  - `src/app/module/business/game/state/state.ts`:
    - Added `ws_connection_state`, `is_ws_connected`, `is_ws_resyncing`, `pending_ws_action`, `_personalRevision`, `clearActionError()`, `reconnectWsIfNeeded()`, `resyncGameStateFromServer()`, and `executeWsAction()` with pre-flight connection checks, 7000ms watchdog timeout, try/catch error capture, `onStateChange` room re-join + state resync on reconnect, and deterministic listener cleanup.
    - Routed all 11 `publish*` WS action methods through `executeWsAction()`.
  - `src/app/module/business/game/phaser/component.ts`:
    - Expanded `play_action_error` effect to handle and revert every `WsGameActionType`, added `ws_connection_state` / `is_ws_resyncing` effect for connection toasts and post-reconnect `resyncSceneFromAuthoritativeState()`, added `showActionErrorToast()` deduplication, and wired `isWsConnected` / `onWsBlockedAction` callbacks.
  - `src/app/module/business/game/phaser/flow.ts` & `scenes/type.ts` & `scenes/scene.ts`:
    - Preserved `state.rackTiles` in `PhaserFlow.applyPassWaitingResult()`.
    - Updated `handlePassFailed()` (with `passSubmissionGeneration` abort guard) to cleanly return passed tiles back to the bottom rack hand (`zone = "rack"`, `rackOrder`, interactive & draggable), added `handlePickFailed`, `handleClaimFailed`, `handleReverseCallFailed`, `handleExposureFailed`, `handleJokerExchangeFailed`, and `handleOrderTilesFailed`, and guarded pre-animation actions when WS is disconnected.
  - `src/app/module/business/game/phaser/template.html`:
    - Added a non-blocking top-center WS connection / reconnecting / syncing status banner using `tw:` Tailwind classes and Mahjfit color tokens (`#F04846`, `#264089`).
- **Verification**:
  - `./node_modules/.bin/tsc --noEmit` exited with code 0.
  - `./node_modules/.bin/ngc -p tsconfig.app.json --noEmit` exited with code 0.
  - `./node_modules/.bin/vitest run src/app/module/business/game/state/ws-action-coordinator.spec.ts` passed (10/10 tests).
- **Invariants Upheld**:
  - Strictly preserved all replaced code with `/* OLDCODE ... OLDCODE */` and labeled additions with `/* NEWCODE ... NEWCODE */`.
  - Did not read or modify `todo/Frontend Development.txt`.

---

## [2026-12-02] Fix Spurious CALL Sound Before Wall Game Sound

- **Agent**: Antigravity
- **Task**:
  - Prevent `"call"` SFX from playing right before `"wall-game"` SFX when a game ends in a Wall Game (`WALL_EMPTY`).
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Marked synthetic opponent hand reveal entries appended to `all_seat_exposures` on `WALL_EMPTY` with `isWallGameReveal: true`.
  - `src/app/module/business/game/phaser/component.ts`:
    - Passed `suppressCallSound: true` on `exposures:update` when `play_finished_reason() === "WALL_EMPTY"`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `renderExposuresSet()` to exclude `isWallGameReveal` entries from the meld count (`totalExposures`) and suppress `"call"` SFX when `exposures.suppressCallSound` is true.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified TypeScript compilation (`npx tsc --noEmit`) exited with code 0.

---

## [2026-12-02] Charleston Audio Sprite Regeneration, First Right Audio Fix, & Second Left Copy

- **Agent**: Antigravity
- **Task**:
  - Regenerated the `effects` audio sprite (`effects.json`, `effects.mp3`, `effects.webm`) to include the updated `across.wav`, `first-right.wav`, and new `second-across.wav` (copied from `second -across.wav`).
  - Fixed **First Right** missing audio at table startup.
  - Updated **Second Left** UI direction title copy from `"Left"` to `"Second Left"`.
  - Updated **Second Across** audio key from `"across"` to `"second-across"`.
- **Implementation**:
  - `public/assets/sounds/`:
    - Added `second-across.wav` (from `second -across.wav`), regenerated `effects.json`, `effects.mp3`, and `effects.webm` (32 sound files), and synced assets to `android/app/src/main/assets/public/assets/sounds/` and `dist/bfw-angular-pwa/browser/assets/sounds/`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Moved `this.soundManager.create()` before `this.game.events.emit("table:ready")` so `effectsSprite` is initialized before initial Charleston events (`charleston:state`, `pass:direction`) trigger `"first-right"` playback.
    - Called `this.playCharlestonSoundIfNeeded()` when `setTablePhase()` enters `GamePhaseEnum.PASSING`.
    - Updated `playCharlestonSoundIfNeeded()` so `GameCharlestoneStageEnum.SECOND` + `ACROSS` plays `"second-across"`.
  - `src/app/module/business/game/phaser/sound.ts`:
    - Added `"second-across"` to `charlestonVoiceKeys`.
    - Updated `playCharlestonVoice()` to queue playback on `Phaser.Sound.Events.UNLOCKED` if `this.scene.sound.locked` is true.
  - `src/app/module/business/game/phaser/layout/ui.ts`:
    - Updated `isSecondRound && isLeft` `directionTitle` from `"Left"` to `"Second Left"`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified TypeScript compilation (`npx tsc --noEmit`) exited with code 0.

---

## [2026-12-01] Bot Joker Exchange Targeted Exposure Flip Animation & Sequential Queue

- **Agent**: Antigravity
- **Task**:
  - Implement smooth, clear opponent/bot Joker exchange flip animation directly on the targeted exposure slot (`to_gseat_id`, `to_rack_id`, `exposure_index`) with Joker exchange sound, zero toast notifiers, and zero changes to the real user's bottom-seat swap flow.
  - Prevent "new exposure slide-in" collisions when `play.seats` updates alongside `play.joker_exchanges`, fix `lastSeenJokerSeq` reset & `joker_exchanges: []` replay bugs, and defer opponent discard / Claim panel visuals cleanly until any active opponent Joker flip completes.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Extracted idempotent `emitNewJokerExchanges()` invoked both in the `play()` effect and synchronously right before `"exposures:update"` in `all_seat_exposures()`.
    - Removed `this.notify.info(...)` calls, reset `lastSeenJokerSeq = -1` and `lastProcessedExchange = null` on `game_keyid()` change (emitting `"joker:exchange:reset"`), and guarded legacy `play_last_joker_exchange()` fallback so `joker_exchanges: []` never replays prior swaps.
  - `src/app/module/business/game/phaser/animation.ts`:
    - Left `animateJokerExchange(...)` untouched for local user swaps; added `animateOpponentJokerExchangeFlip(...)` to fly the natural tile from the swapper seat, flip the exposed Joker edge-on -> swap texture to the natural tile -> flip open with a brief highlight pulse while returning the freed Joker to the swapper seat, and return a cleanup callback.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Isolated `from_seat === "bottom"` cleanly into `handleLocalBottomJokerExchange(...)` untouched; routed `from_seat !== "bottom"` into `enqueueOpponentJokerExchange(...)`.
    - Tagged exposure sprites with `tile-id`, pre-registered exchanged `from_tile_id`s in `recentExchangeNaturalTileIds` / `calledOpponentExposureTileIds` to suppress fake `is-new-exposure` slides, and deferred `renderExposuresSet()` (`pendingPostJokerExposures`) while an opponent Joker flip is animating.
    - Deferred `handleOpponentDiscard()` (moving discard preview display into `processOpponentDiscard()`) and `showClaimWindow()` while opponent Joker flips are active/queued, and wired full timer/tween cleanup on `"joker:exchange:reset"` and `SHUTDOWN`.
- **Plan Reference**:
  - `todo/phase-play-after-before-plan-bot-joker-exposure-flip.md`
- **Invariants Upheld**:
  - Preserved all existing code with `/* OLDCODE ... OLDCODE */` and labeled additions with `/* NEWCODE ... NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified TypeScript & Angular template compilation (`./node_modules/.bin/tsc --noEmit -p tsconfig.app.json` and `./node_modules/.bin/ngc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-12-01] Integrate Backend `label_segments`, Mahjfit Fuchsia `#B92A90` Hint Card & Action-Based Dismiss

- **Agent**: Antigravity
- **Task**:
  - Subscribe to backend-resolved `label_segments` on `GameHandSuggestionItemOutputDto`, render suit-colored hint cards on consistent Mahjfit Fuchsia (`#B92A90`), hide tooltip completely when hints are unavailable, and dismiss active hints on close button (`×`), toggle-off, or gameplay/rack actions (including moving/reordering a rack tile).
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Imported `GameHandSuggestionSegmentOutputDto` and added `label_segments { text, suit_index, matched_suit, kind }` to `commonSelectionFields.personal.hand_suggestions.suggestions`.
    - Removed `_hintUnavailable`, `hint_unavailable`, and its `3500ms` warning timer; when `suggestions` is empty, `cycleHintMode()` keeps hint mode at `0` so nothing displays in the tooltip.
    - Added `isHintOpen` computed signal; retained `clearHintMode()` across user actions (sort, pick, discard, claim, exposure move, Charleston).
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added `this.clearHintHighlights()` inside `moveRackTileToIndex()` so manually moving/reordering a rack tile dismisses the active hint and clears rack highlights.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added simple `mapBackendHintSegments()` to map backend `label_segments` (`suit_index` 1 = White, 2 = `#86EFAC` mint green, 3 = `#7DD3FC` sky blue, 0/`null` = white; `SEPARATOR` / `NOTE` muted) with `parseHintLabelSegmentsFallback()` (`OR`-aware) only when `label_segments` is null or empty.
    - Removed `"Hints Not Enabled"` warning branch in `hintTooltipOverlay()`, simplified `onHintTooltipClick()`, and synced `effect()` to `gameState.isHintOpen()`.
  - `src/app/module/business/game/phaser/template.html` & `src/app/module/business/game/phaser/style.scss`:
    - Updated hint tooltip background (`tw:bg-[#B92A90]`) and `.hint-callout-arrow` borders (`#B92A90`) so Mahjfit Fuchsia renders consistently in both light and dark modes.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE ... OLDCODE */` (`<!-- OLDCODE ... OLDCODE -->`) and labeled changes with `/* NEWCODE ... NEWCODE */` (`<!-- NEWCODE ... NEWCODE -->`).
  - Zero access to `todo/Frontend Development.txt`.
  - Verified TypeScript & Angular template compilation (`npx ngc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-12-01] Match Mahjong Popup Tile Size to Rack Tile Dimensions & Crisp 2x Rendering

- **Agent**: Antigravity
- **Task**:
  - Fix slightly blurry and undersized winning hand tiles inside the Mahjong win popup by using the exact table rack tile size (`bottomTileLayout.width` x `bottomTileLayout.height`) and sourcing textures from the 2x high-resolution atlas (`168x230px`).
- **Root Cause**:
  - `getTileDataUrl()` previously called `resolveTileTexture(tile)`, which passed `bottomTileLayout.width` to `gameService.resolve()`. On standard 1x displays (`physicalWidth <= 60px`), `selectTileAtlas()` fell back to the 1x atlas (`84x115px`).
  - `.atlas-tile-img` in `style.scss` hardcoded `width: clamp(20px, 3vw, 36px)` with `aspect-ratio: 0.72`, forcing browsers to shrink and interpolate the tiles below rack size.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/type.ts`:
    - Added optional `tileWidth` and `tileHeight` properties to `onDiscardAreaOverlay` callback rect.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Emits `tileWidth` and `tileHeight` from `this.layout.bottomTileLayout` inside `onDiscardAreaOverlay?.(...)`.
    - Updated `getTileDataUrl()` to call `this.gameService.resolve(..., 120)` so it always extracts crisp 2x atlas tile frames (`168x230px`).
  - `src/app/module/business/game/phaser/component.ts`:
    - Extended `discardAreaRect` signal type with optional `tileWidth` and `tileHeight`.
  - `src/app/module/business/game/phaser/template.html`:
    - Bound `[style.width.px]="discardArea.tileWidth"` and `[style.height.px]="discardArea.tileHeight"` on `.atlas-tile-img`.
  - `src/app/module/business/game/phaser/style.scss`:
    - Removed hardcoded `clamp()` / `aspect-ratio` rules on `.atlas-tile-img` and kept clean border-radius, shadow, and `image-rendering: -webkit-optimize-contrast`.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE ... OLDCODE */` and added new code with `/* NEWCODE ... NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-30] Fix Winning Hand Tile Visual Resolution via Strongly-Typed BFW Tile Object

- **Agent**: Antigravity
- **Task**:
  - Fix defect where all 14 winning hand tiles rendered as identical 1-Bam (Green Bird #1) in the Mahjong Win popup card.
  - Strongly type the tile object argument in `scene.resolveTileTexture()` and `scene.getTileDataUrl()` to `TileEntityGSDto | GameTileEntity | GameTileEntityGSDto`.
  - Directly pass the tile object (`rawTile`) from `component.ts:mapRawTileToWinningTile()` to `scene.getTileDataUrl()` without passing numeric IDs.
- **Root Cause**:
  - `component.ts:mapRawTileToWinningTile` previously prioritized numeric ID (`tileId ?? rawTile?.tile_id ?? rawTile`), passing a number (e.g. `12`) to `scene.getTileDataUrl()`.
  - In `scene.ts:resolveTileTexture()`, `(tile && tile.tile_id != null ? ... : undefined) ?? tile` failed to resolve the tile entity from `this.allTiles` when given a primitive number, passing `12` directly to `gameService.resolve()`.
  - `gameService.assetBaseName()` returned `""` because `(12).category` was undefined, producing frameKey `".png"`.
  - Phaser's texture atlas defaulted missing frames to frame 0 (`"bam_1@2x.png"`), causing all 14 tiles to render as 1-Bam.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `mapRawTileToWinningTile()`: Directly passes `rawTile ?? (tileId != null ? this.gameState.game_all_tiles()?.[tileId] : undefined)` to `scene.getTileDataUrl()`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `getTileDataUrl()` and `resolveTileTexture()`: Typed parameter as `TileEntityGSDto | GameTileEntity | GameTileEntityGSDto`.
    - Preserved existing call sites (`showClaimWindow`, `updateLatestDiscardVisual`, `showDragProxy`, `showRackDragGhost`) which were already passing tile objects.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-30] Double Space Between Side and Top/Bottom Exposures Only on Desktop

- **Agent**: Antigravity
- **Task**:
  - Double the gap/space between the vertical side exposure panels and the horizontal top/bottom exposure trays exclusively on Desktop.
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - In `computeDesktopLandscape()`: Updated `exposureGap = this.exposurePanelGap(tableOuter) * 2`.
    - Maintained original `exposurePanelGap(tableOuter)` for tablet and mobile device modes to preserve their layout proportions.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-30] Anchor Bottom Rack Directly to Bottom End Across All Devices

- **Agent**: Antigravity
- **Task**:
  - Eliminate excessive pink felt space underneath the bottom rack tiles in mobile landscape, and anchor the bottom rack directly to the bottom end across all devices (Mobile Landscape, Desktop Landscape, Tablet Landscape, Tablet Portrait, and Mobile Portrait).
- **Root Cause**:
  - In `computeMobileLandscape()`, `bottomRack.y` previously included `mobileRackBottomInset` (~8-12px) and placed the rack bounding box without computing a `tileBottomOffset`. Because the tiles are positioned starting at the top of `bottomRack` (`rack.y + rackTopPadding + tileHeight / 2`), the difference between `rackHeight` (54-70px) and `tileHeight` (~40-44px) left an extra ~15-20px of unused space inside the rack below the tiles. Combined with `mobileRackBottomInset`, this created a ~25-30px empty gap below the tiles.
  - In Tablet Landscape and Tablet Portrait, `bottomRackBottomInset = tablePadX` (~16-24px) similarly suspended the rack well above the bottom screen boundary.
  - In Mobile Portrait, `tablePaddingTop` (~8px) and vertical rack centering pushed the tiles up.
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - In `computeMobileLandscape()`: Anchored `unshiftedBottomRack.y = height - safeBottom - rackHeight`, calculated `dummyTileLayout`, and applied `tileBottomOffset = rackHeight - (rackTopPadding + dummyTileLayout.height)` so that the visual bottom of the tiles aligns directly with the bottom end (`height - safeBottom`). `bottomExposure` and `sideExposure` automatically stay connected to `bottomRack.y`, expanding center discard area height.
    - In `computeTabletLandscape()`: Anchored `unshiftedBottomRack.y = height - safeBottom - rackHeight` and applied `tileBottomOffsetPortrait = rackHeight - (rackTopPaddingPortrait + dummyTileLayoutPortrait.height)`.
    - In `computeTabletPortrait()`: Anchored `provisionalBottomRack.y = height - safeBottom - rackHeight` and applied `tileBottomOffsetLandscape = rackHeight - (rackTopPaddingLandscape + dummyTileLayoutLandscape.height)`.
    - In `computeMobilePortrait()`: Anchored `unshiftedBottomRack.y = height - safeBottom - rackHeight` and adjusted `tileBottomOffset` so portrait tiles start right at `height - safeBottom`.
    - In `computeDesktopLandscape()`: Removed the 4% shadow scalar so tiles reach the exact 5px bottom boundary cleanly.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-30] Fix Top and Bottom Blue Bars in Mobile Landscape

- **Agent**: Antigravity
- **Task**:
  - Eliminate the blue horizontal areas appearing at the top and bottom in mobile landscape (e.g. iPhone SE / mobile device emulations).
- **Root Cause**:
  1. In `component.ts`, `readSafeAreaInsets()` contained a legacy iOS landscape fallback that artificially injected `top: 8` and `bottom: 8` whenever `isIosLandscape` was true and CSS insets were 0.
  2. In `computeMobileLandscape()`, `tableOuter` was constrained to `y: safeTop` and `height: safeHeight` (subtracting `safeTop` and `safeBottom`), which caused `tableBgImage` (table felt) to stop 8px short of the top and bottom of the viewport, exposing the `#2f4d99` canvas background.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `readSafeAreaInsets()` to return `insets` directly without fabricating artificial 8px top/bottom reserves.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobileLandscape()` so `tableOuter` spans full canvas height (`y: 0, height: height`).
    - Positioned `topExposure.y` and `sideExposureY` relative to `safeTop + tableEdgeSpace` and `bottomRack.y` relative to `height - safeBottom - rackHeight - mobileRackBottomInset` so UI controls safely respect device insets while table felt extends fully edge-to-edge.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-30] Increase Table Edge Space from 2px to 5px

- **Agent**: Antigravity
- **Task**:
  - Increase the space between the screen edge and the exposure panels/rack from 2px to 5px on Desktop, Tablet, and Mobile Landscape (excluding Mobile Portrait).
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `tableEdgeSpace = 5` in `computeDesktopLandscape`, `computeTabletPortrait`, `computeTabletLandscape`, and `computeMobileLandscape`.
    - Preserved full edge-to-edge felt coverage (`tableOuterInset = 0`), so the 5px space continues to reveal the table felt background cleanly without showing any blue border.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-30] Show Table Felt Background in 2px Space (Eliminate 2px Blue Border)

- **Agent**: Antigravity
- **Task**:
  - Eliminate the blue border around the table and ensure the table background (`tableBgImage` pink felt) seamlessly fills edge-to-edge with 0 blue border.
  - The 2px space from all sides is inset internally on the exposure panels and rack, so the 2px space transparently reveals the table's felt background instead of exposing any canvas/body blue.
- **Root Cause**:
  - `tableOuter` was previously inset by 2px (`tableOuterInset = 2`). Because the table felt image (`tableBgImage`) was sized and masked strictly to `tableOuter`, it stopped 2px short of the canvas edges, revealing the blue canvas/host background (`#2f4d99` / `#264089`) as an artificial 2px blue border around the table.
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeDesktopLandscape`, `computeTabletPortrait`, `computeTabletLandscape`, and `computeMobileLandscape` so `tableOuter` spans full edge-to-edge (`safeLeft, safeTop, safeWidth, safeHeight` with `tableOuterInset = 0`). This guarantees `tableBgImage` covers the entire viewport with zero blue gaps.
    - Added `tableEdgeSpace = 2` applied to the outer boundaries of `leftExposure`, `rightExposure`, `topExposure`, and `bottomRack`. This creates the requested 2px space around the playable table panels while the table's pink felt background renders continuously behind it.
  - `src/app/module/business/game/phaser/component.ts`:
    - Enabled `transparent: true` on Phaser game config.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Commented out `gBg.fillStyle(pageColor, 1)` and `gBg.fillRect(...)`.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-27] Synchronize Game State on Table Ready & Fix Effect Dependency Short-Circuiting

- **Agent**: Antigravity
- **Task**:
  - Fix Charleston popup displaying "Across Select 3 tiles to pass" without olive border or rounded corners upon entering game.
- **Root Cause**:
  - In `component.ts`, multiple `effect()` handlers checked `if (!this.phaser || !this.sceneReady()) return;`.
  - When the component constructor ran, `this.phaser` was `undefined`.
  - Due to JavaScript logical OR short-circuit evaluation (`!this.phaser` was true), `this.sceneReady()` was never evaluated.
  - Angular's reactivity system therefore never registered `this.sceneReady` as a dependency for those effects.
  - When Phaser loaded and fired `table:ready`, `this.sceneReady.set(true)` was executed, but none of the effects re-triggered because they had not tracked `sceneReady`.
  - Additionally, `table:ready` in `component.ts` never explicitly emitted `table:phase`, `charleston:state`, `pass:direction`, or `table:turn_stage` to Phaser.
  - As a result, Phaser's `tablePhase` remained `LOBBY`, `passDirection` remained `undefined`, and `charlestonState` remained `undefined`, which caused the central instruction panel to render as `"Across"` on a single horizontal row (`flex-direction: row`) with 0 border width and 0 radius.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - In `table:ready` listener, explicitly and synchronously emitted `table:phase`, `charleston:state`, `pass:direction`, `table:turn_stage`, `seat:mapping`, `wall:set-count`, and `rack:order` to Phaser immediately upon scene readiness.
    - Updated `effect()` handlers for `charlestonState`, `play_pass_direction`, `play_phase`, and `play_turn_stage` to unconditionally evaluate `const isReady = this.sceneReady();` at the beginning of the effect, ensuring Angular records `this.sceneReady` as an active dependency.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `setCharlestonState()`, added `this.updatePassButtonState()` to ensure button state (`0/3`) updates immediately when Charleston state is applied.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-27] Fix Charleston Center Instruction & Action Popup Design

- **Agent**: Antigravity
- **Task**:
  - Fix Charleston center popup rendering with the wrong direction ("Across" instead of "Right"), flattened single-line text layout, and missing olive border and rounded corners.
- **Root Cause**:
  - In `scene.ts:10221`, `setCharlestonState()` cleared `this.passDirection = undefined as any` whenever a stage or round changed, instead of adopting `state.direction`.
  - When `passDirection` was undefined, `ui.ts:2323` fell back to `"Across"`.
  - In `scene.ts`, `tablePhase` was still `LOBBY` when the initial Charleston state was applied.
  - In `ui.ts:2397`, `isPassing` evaluated to `false` because `instructionPhase` was `LOBBY`.
  - A non-passing phase forced `borderWidth = 0` and `radius = 0`, which triggered `[style.flexDirection]="state.borderWidth === 0 ? 'row' : 'column'"` in `template.html`, placing the title and body inline horizontally and stripping the `#c7c22e` olive border.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `setCharlestonState()`, adopted `this.passDirection = state?.direction` and updated `this.tablePhase = GamePhaseEnum.PASSING` if still `LOBBY`.
  - `src/app/module/business/game/phaser/layout/ui.ts`:
    - In `publishInstructionPanel()`, defined `isPassing = this.instructionPhase === GamePhaseEnum.PASSING || Boolean(this.charlestonStage)`.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-27] Fix Start Game Aborted (keyid is null) & UX Error Handling

- **Agent**: Antigravity
- **Task**:
  - Resolve issue where `startGame` aborted with `[GAME STATE] startGame aborted: keyid is null` and bounced user back to `/home`.
  - Eliminate duplicate Phaser canvas initialization at `/game` prior to redirecting to `/game/:gkeyid`.
  - Add user-facing error notifications via `NotifyService` and loading feedback while game is being prepared.
- **Root Cause**:
  - `GameComponent` used an `effect()` in its constructor to sync `gkeyid()` into `GameState.url_gkeyid`.
  - Angular's `effect()` is scheduled asynchronously and runs after `ngOnInit()`.
  - In `ngOnInit()`, `this.gkeyid()` was truthy and immediately invoked `startGame()`, which read `this.url_gkeyid() || createdGame?.keyid`. Because the effect had not executed yet and `GameState` was a newly instantiated scoped provider, `keyid` was `null`.
  - `startGame()` returned `undefined`, causing `GameComponent` to treat it as failure and redirect back to `/home`.
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Updated `startGame(keyidParam?: string)` to accept an explicit `keyidParam`.
    - Synchronized `url_gkeyid` if `keyidParam` is supplied.
  - `src/app/module/business/game/component.ts`:
    - Initialized `boardVisible = signal(false)`, `isLoading = signal(true)`, and `loadingMessage`.
    - Injected `NotifyService`.
    - In `ngOnInit()`, synchronously called `this.service.state.setUrlGkeyid(gkeyid)` and passed `gkeyid` to `startGame(gkeyid)`.
    - Set `boardVisible = true` and `isLoading = false` only after `startGame()` succeeds.
    - Added user-facing Toast error notifications via `this.notify.error(...)` if game creation or starting fails.
    - Updated `restartGame()` to pass `keyid` explicitly and toggle `isLoading`.
  - `src/app/module/business/game/template.html`:
    - Added loading state indicator with `{{ loadingMessage() }}` displayed while `boardVisible()` is false.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

## [2026-11-26] Resize Popups (Mahjong, Dead Hand, Wall Game) to Exposure Width

- **Agent**: Antigravity
- **Task**:
  - Resize the popups for Mahjong, Dead Hand, and Wall Game on desktop so their width matches the top/bottom exposure tray width (`layout.topExposure.width`).
  - If the exposure panel is wider than the discard area, cap the popup width to the discard area width (`Math.min(exposureWidth, discardArea.width)`).
  - Center the popup horizontally within the discard area.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `drawDiscardArea()`, updated `onDiscardAreaOverlay` emission to calculate desktop popup width matching `exposureWidth` (`this.layout.topExposure?.width`), bounded by `discardArea.width`, and horizontally centered at `popupX = discardArea.x + (discardArea.width - popupWidth) / 2`.
  - `todo/phase-play-after-before-plan-resize-popups-to-exposure-width.md`:
    - Documented Before / After plan and analysis.
- **Invariants Upheld**:
  - Preserved existing code with `/* OLDCODE */` and added changes with `/* NEWCODE */`.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-26] Fix Wall Game Bottom Seat Rack Tiles Moving to Exposure

- **Agent**: Antigravity
- **Task**:
  - Resolve issue where bottom seat rack tiles were not moved to the bottom exposure tray when a game finished as a Wall Game (`WALL_EMPTY`).
  - Diagnose why opponent hands (top, left, right) were shown in exposures, but bottom seat tiles remained visible on the player rack.
- **Root Cause**:
  - In `src/app/module/business/game/phaser/component.ts`, `this.phaser?.events.emit("table:wall-game")` was commented out in an earlier turn, emitting only `ui:wall-game-sound`.
  - Opponents' hands are computed in `state.ts` via `all_seat_exposures` and rendered reactively by `renderExposuresSet()`.
  - However, the bottom seat's tiles are owned by Phaser's local rack (`runtime.zone = "rack"`).
  - The function responsible for hiding the bottom rack tiles and displaying them in the exposure tray is `revealBottomHandToExposure()`, which is triggered by the `table:wall-game` event. Because the event was never emitted, `revealBottomHandToExposure()` never executed.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Re-enabled emitting `this.phaser?.events.emit("table:wall-game")` when `isWallGame` is true.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added `isBottomHandRevealed: boolean` and `revealedBottomHandSprites: Phaser.GameObjects.Image[]` state properties.
    - Updated `revealBottomHandToExposure()` to track `isBottomHandRevealed` and retain created sprites in `revealedBottomHandSprites`.
    - Updated `renderExposuresSet()` to guard against reactive overwrites: when `isBottomHandRevealed` is true, it preserves `revealedBottomHandSprites` in `orderedBottomTiles` and ensures rack sprites remain hidden.
  - `todo/phase-play-after-before-plan-wall-game-bottom-seat-exposure.md`:
    - Recorded full root-cause analysis and Before/After code snippets.
- **Invariants Upheld**:
  - Strict preservation of existing code with `OLDCODE` comments and new code in `NEWCODE` blocks with 0 deletions.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-26] Unify Canvas & WebGL Rack Tile Highlight Effect

- **Agent**: Antigravity
- **Task**:
  - Remove the yellow outline border (`lineStyle(3, 0xfacc15, 0.95)` / `strokeRoundedRect`) added in the initial Canvas compatibility update so both Canvas and WebGL renderer modes share the exact same visual highlight effect.
  - Deliver identical soft yellow tile face highlight (`0xfff08a`) across both Canvas 2D and WebGL renderers without any artificial outline border.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `updateRackTileHighlights()`:
      - Detected renderer type via `this.game.renderer.type !== Phaser.WEBGL`.
      - On WebGL renderer: continues to use native `runtime.image.setTint(0xfff08a)` without drawing graphics overlay.
      - On Canvas renderer: applies `this.hintHighlightGraphics.setBlendMode(Phaser.BlendModes.MULTIPLY)` with `fillStyle(0xfff08a, 1)` and `fillRoundedRect(bounds.x + 1, bounds.y + 1, bounds.width - 2, bounds.height - 2, cornerRadius)`.
      - Because `MULTIPLY` compositing mathematically multiplies destination RGB pixels by `(0xff, 0xf0, 0x8a) / 255`, the white tile face turns into the exact same `#fff08a` soft yellow as WebGL tinting, tile artwork remains crisp and unwashed, and original tile boundaries remain clean with 0 yellow borders.
      - Removed `lineStyle(3, 0xfacc15, 0.95)` and `strokeRoundedRect(...)`.
- **Invariants Upheld**:
  - Strict preservation of existing code via `OLDCODE` comments and new code in `NEWCODE` blocks with 0 deletions.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`./node_modules/.bin/tsc --noEmit`) with **0 errors**.

---

## [2026-11-26] Canvas & WebGL Rack Tile Highlight Support

- **Agent**: Antigravity
- **Task**:
  - Resolve issue where rack tiles failed to highlight on devices where Chrome runs with hardware acceleration disabled (`Phaser ( Canvas | Web Audio )`).
  - In Phaser 3/4, `runtime.image.setTint()` is implemented exclusively in the WebGL shader pipeline; Canvas 2D mode silently ignores tint calls.
- **Implementation**:
  - `todo/phase-play-after-before-plan-canvas-and-webgl-tile-highlight-support.md`: Created detailed Before & After plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added dedicated `hintHighlightGraphics: Phaser.GameObjects.Graphics | null` layer at depth 35.
    - Updated `updateRackTileHighlights()`:
      1. Preserves WebGL `setTint(0xfff08a)` for WebGL devices.
      2. Renders a soft yellow translucent fill (`0xfff08a`, alpha `0.28`) and crisp golden yellow border (`lineStyle(3, 0xfacc15, 0.95)`, `strokeRoundedRect`) via `hintHighlightGraphics` for Canvas mode (and WebGL mode).
      3. Added type-safe ID comparison using `highlightIds.some(hId => Number(hId) === numId)`.
    - Updated `clearHintHighlights()`: clears `hintHighlightGraphics` overlay and resets image tints.
    - Added destruction cleanup for `hintHighlightGraphics` in scene `SHUTDOWN`.
- **Invariants Upheld**:
  - Strict preservation of all existing code via `OLDCODE` comments and new code in `NEWCODE` blocks with 0 deletions.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified TypeScript compilation (`./node_modules/.bin/tsc --noEmit`) with **0 errors**.

---

## [2026-11-25] Remove Table Borders for Mobile Landscape

- **Agent**: Antigravity
- **Task**:
  - Removed table borders and 3D perimeter depth shadows for mobile landscape mode, matching the edge-to-edge felt behavior established for mobile portrait.
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - In `computeMobileLandscape()`, set `tableOuterInset = 0` so `tableOuter` spans edge-to-edge (`x: safeLeft, y: safeTop, width: safeWidth, height: safeHeight`).
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `drawTable()`, updated the border removal condition from `isMobilePortrait` to `isMobile` (`this.layout.metrics.isMobile`), setting `borderSize = 0` and skipping the outer `#051630` / `#303845` bevel polygons on all mobile orientations.
    - Updated the 3D perimeter inner shadow gradient loop to be skipped when `isMobile` is true, ensuring a clean, seamless edge-to-edge surface on phones in landscape while preserving desktop and tablet 3D borders.
- **Invariants Upheld**:
  - Strict preservation of all existing code via `OLDCODE` comments and new code in `NEWCODE` blocks with 0 deletions.
  - Zero access to `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-25] Mobile Portrait Bottom Rack Spacing Alignment

- **Agent**: Antigravity
- **Task**:
  - Unified the gap between the table and bottom rack in mobile portrait layout to match the standard spacing at the top (between the table border and the top exposure).
- **Implementation**:
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - In `computeMobilePortrait`, replaced the static offset with dynamic `tileBottomOffset` based on `dummyTileLayout.height` (matching Desktop and Tablet layout standards).
    - Positioned `unshiftedBottomRack` with `tablePaddingTop` (~8px) from `tableOuter.bottom` and shifted the rack by `tileBottomOffset = Math.max(0, Math.round(rackHeight / 2 - dummyTileLayout.height / 2))`.
    - This anchors the visual bottom of the player's rack tiles at exactly `tablePaddingTop` (~8px) above the bottom edge of the table, perfectly mirroring the 8px top exposure gap.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-25] Audio Updates: Wall Game, Mahjong, and Dead Hand Sound Hookup

- **Agent**: Antigravity
- **Task**:
  - Updated the sound keys in `PhaserSound` (`sound.ts`) for Wall Game and Mahjong to use the newly generated audio sprite tracks (`wall_game_sound` from `Wall_Game_Sound.wav` and `mahjongg` from `Mahjongg.wav`).
  - Verified and ensured Dead Hand sound is hooked up across all triggers:
    1. Dead Hand claim submission dialog (`onSubmitDeadHandClaim` in `component.ts`) -> emits `ui:dead-hand-claimed` -> plays `dead-hand`.
    2. Seat dead states update (`gameState.all_seat_dead_states()` in `component.ts` -> `ui:update-dead-states` in `scene.ts`) -> plays `dead-hand`.
    3. Game Over due to Dead Hand / No Active Racks (`isFinished` effect in `component.ts`) -> emits `ui:dead-hand-claimed` -> plays `dead-hand`.
- **Implementation**:
  - `src/app/module/business/game/phaser/sound.ts`:
    - Updated `sfxConfig["wall-game"].key` from `"wall-game"` to `"wall_game_sound"`.
    - Updated `sfxConfig["mahjong"].key` from `"mahjong"` to `"mahjongg"`.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added `this.phaser?.events.emit("ui:dead-hand-claimed");` in the Dead Hand / `NO_ACTIVE_RACKS` game over branch of `isFinished`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-25] Audio Sprite: Include Wall_Game_Sound.wav and Mahjongg.wav

- **Agent**: Antigravity
- **Task**: Re-generate the effects audio sprite (`effects.json`, `effects.mp3`, `effects.webm`) to include the two newly added sound files: `Wall_Game_Sound.wav` and `Mahjongg.wav`.
- **Implementation**:
  - Updated audio sprite generator script to include `Wall_Game_Sound.wav` and `Mahjongg.wav`.
  - Re-packed 31 audio files into `public/assets/sounds/effects.json`, `effects.mp3`, and `effects.webm`.
  - Added key aliases in `effects.json` for `Wall_Game_Sound` (`wall_game_sound`, `wall-game-sound`) and `Mahjongg` (`mahjongg`).
  - Synchronized the updated sprite assets to `android/app/src/main/assets/public/assets/sounds/` and `dist/bfw-angular-pwa/browser/assets/sounds/`.
- **Invariants Upheld**:
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc --noEmit`) with **0 errors**.

---

## [2026-11-25] Fix Mobile Landscape Orientation Layout Switching

- **Agent**: Antigravity
- **Task**:
  - Fixed mobile landscape rotation: when rotating the device from portrait to landscape on phones (e.g. iPhone 16 Pro), the table was remaining stuck in portrait layout instead of expanding to the full-width landscape table.
  - Diagnosed that in `scene.ts:resize()`, the conditional check `if (this.cachedCssWidth > 0 && width > this.cachedCssWidth * 1.5)` misidentified the landscape width (852px) as a scaled buffer of the portrait width (393px), overriding `cssWidth` and `cssHeight` back to portrait dimensions (393x852).
  - Replaced the heuristic with strict buffer-detection: only divide by `renderDpr` when `width === this.scale.width && height === this.scale.height`.
  - Allowed `this.deviceLayout.forViewport(852, 393)` to detect `orientation: "landscape"` and layout `"phone-landscape"`, properly switching to `computeMobileLandscape()` with full-width table felt, exposures, and rack.
- **Implementation**:
  - `todo/phase-play-after-before-plan-fix-landscape-orientation-layout.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`: Corrected `resize()` CSS dimension recovery logic.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-25] Fix Retina Canvas Resolution & Event Parameter Order on Mobile Devices

- **Agent**: Antigravity
- **Task**:
  - Diagnosed that on iPhone 16 Pro, the entire Phaser canvas was rendering at 1x resolution (393x852) and being upscaled by 300% by iOS Safari's compositor, resulting in blurry tiles, blurry modal text, and blurry table felt.
  - Fixed parameter order mismatch: `component.ts` emitted `table:resize(width, height, dpr)`, but `scene.ts:826` wired it directly to `this.resize(width, height, animateRack, dpr)`, assigning `dpr = 3` to `animateRack` while `dpr` defaulted to `1`.
  - Wrapped `table:resize` listener in `scene.ts` to properly pass `(width, height, false, dpr)`.
  - Cached CSS layout dimensions in `scene.ts` (`cachedCssWidth`, `cachedCssHeight`) so internal calls never treat physical buffer pixels (1179px) as CSS layout width.
  - Enabled camera zoom `this.cameras.main.setZoom(renderDpr)` and viewport `this.cameras.main.setViewport(0, 0, bufferWidth, bufferHeight)` with the true hardware DPR (3 on iPhone 16 Pro).
  - Switched `scale.mode` from `Phaser.Scale.RESIZE` to `Phaser.Scale.NONE` in `component.ts` to prevent Phaser's internal interval from resetting the canvas buffer back to 1x CSS dimensions.
  - Updated `src/app/module/business/game/service.ts` (`selectTileAtlas`) to select the high-resolution 2x vector atlas (168x230) for iPhone 16 Pro (physical width 84px > 60px) for maximum line clarity.
- **Implementation**:
  - `todo/phase-play-after-before-plan-fix-retina-canvas-resolution-and-parameter-order.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`: Fixed `table:resize` handler and `resize()` DPR/viewport logic.
  - `src/app/module/business/game/phaser/component.ts`: Set `scale.mode: Phaser.Scale.NONE`.
  - `src/app/module/business/game/service.ts`: Updated `selectTileAtlas` threshold.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-25] Regenerate 1x Tile Atlas to 84x115px for 1:1 Hardware OLED Subpixel Clarity

- **Agent**: Antigravity
- **Task**:
  - Recompiled the 1x vector-based tile atlas at **84x115px** per tile ($115 / 84 = 1.369$).
  - Solves the subpixel magnification blur: on iPhone (DPR = 3), a 28px CSS tile physically occupies 84 hardware OLED subpixels ($28 \times 3 = 84$). Supplying an 84px vector-rendered texture achieves exact 1:1 hardware pixel mapping with zero interpolation blur.
  - Updated `scripts/generate-tile-atlases.js` and regenerated `public/assets/game/tiles/svg-generated/tiles_1x.png` (121 KB, 840x575px sheet) and `tiles_1x.json`.
  - Updated `src/app/module/business/game/service.ts` documentation with `OLDCODE` / `NEWCODE`.
- **Implementation**:
  - `todo/phase-play-after-before-plan-regenerate-1x-atlas-84x115-retina.md`: Documented Before/After code plan.
  - `scripts/generate-tile-atlases.js`: Updated 1x tile dimensions to 84x115.
  - `public/assets/game/tiles/svg-generated/tiles_1x.png` & `tiles_1x.json`: Regenerated 84x115 atlas.
  - `src/app/module/business/game/service.ts`: Updated `selectTileAtlas` with `OLDCODE` / `NEWCODE`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-25] Regenerate 1x Tile Atlas with Exact 28x38px Tile Dimensions

- **Agent**: Antigravity
- **Task**:
  - Regenerated the 1x vector-based tile atlas with exact dimensions of **28x38px** per tile ($38 / 28 = 1.357$ aspect ratio).
  - Updated `scripts/generate-tile-atlases.js` to compile the 1x atlas at 28x38px (atlas sheet: 280x190px).
  - Total PNG atlas size reduced to just **29.8 KB** (under 30 KB for all 50 vector-rendered tiles).
  - Matches 1:1 hardware/display alignment for mobile portrait racks (~26-28px display width), eliminating downsampling softness.
  - Updated `src/app/module/business/game/service.ts` documentation with `OLDCODE` / `NEWCODE`.
- **Implementation**:
  - `todo/phase-play-after-before-plan-regenerate-1x-atlas-exact-28x38.md`: Documented Before/After code plan.
  - `scripts/generate-tile-atlases.js`: Updated 1x tile dimensions to 28x38.
  - `public/assets/game/tiles/svg-generated/tiles_1x.png` & `tiles_1x.json`: Regenerated 28x38 atlas.
  - `src/app/module/business/game/service.ts`: Updated `selectTileAtlas` with `OLDCODE` / `NEWCODE`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-25] Regenerate 1x Tile Atlas to 50% Size (42x58px) for Exact Mobile Portrait Clarity

- **Agent**: Antigravity
- **Task**:
  - Analyzed exact mobile portrait tile dimensions: rack holds 14 tiles across phone screen widths (375px–430px), giving a CSS display size of ~26x36px to ~28x38px.
  - Reduced the 1x vector-generated atlas by 50% from 84x115px to 42x58px per tile (total atlas size: 420x290px).
  - Reduced PNG atlas file size by 57% (from 121 KB down to 51.5 KB), lowering texture memory by 75%.
  - Updated `scripts/generate-tile-atlases.js` to compile the 50% 1x atlas and regenerated `public/assets/game/tiles/svg-generated/tiles_1x.png` and `tiles_1x.json`.
  - Updated `src/app/module/business/game/service.ts` (`selectTileAtlas`) to document the 42x58px near 1:1 mobile mapping.
- **Implementation**:
  - `todo/phase-play-after-before-plan-regenerate-1x-atlas-50-percent.md`: Documented Before/After code plan.
  - `scripts/generate-tile-atlases.js`: Updated 1x atlas dimensions to 42x58.
  - `public/assets/game/tiles/svg-generated/tiles_1x.png` & `tiles_1x.json`: Regenerated 42x58 atlas.
  - `src/app/module/business/game/service.ts`: Updated `selectTileAtlas` with `OLDCODE` / `NEWCODE`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-24] Generate Vector-Based Tile Atlases from SVGs & Integrate Crisp Subpixel Rendering

- **Agent**: Antigravity
- **Task**:
  - Processed 50 vector SVG files in `public/assets/game/tiles/Tiles_svgs/` into lossless, high-DPI texture atlases.
  - Adjusted SVG viewBox from square 256x256 artboards down to exact tile shell boundaries (`viewBox="44.45 13.4 166.8 229.2"`), removing 35% empty transparent padding around each tile.
  - Built automated atlas generator script `scripts/generate-tile-atlases.js` (using `sharp`) to generate:
    - `public/assets/game/tiles/svg-generated/tiles_1x.png` + `tiles_1x.json` (84x115, 121 KB)
    - `public/assets/game/tiles/svg-generated/tiles_2x.png` + `tiles_2x.json` (168x230, 457 KB)
  - Added `"generate:tiles": "node scripts/generate-tile-atlases.js"` to `package.json`.
  - Updated `src/app/module/business/game/phaser/scenes/scene.ts` across all preload and ensure locations to load the newly generated vector atlases.
  - Updated `src/app/module/business/game/service.ts` (`selectTileAtlas`) to dynamically select the optimal atlas based on physical device subpixel density (`tileDisplayWidth * window.devicePixelRatio`), ensuring near 1:1 pixel rendering across mobile portrait, Retina, and desktop OLED screens.
- **Implementation**:
  - `todo/phase-play-after-before-plan-load-svg-tiles-in-phaser.md`: Documented Before/After code plan.
  - `scripts/generate-tile-atlases.js`: SVG compilation and atlas generation script.
  - `package.json`: Added `generate:tiles` command.
  - `src/app/module/business/game/phaser/scenes/scene.ts`: Preloaded `svg-generated/tiles_1x` and `tiles_2x`.
  - `src/app/module/business/game/service.ts`: Dynamic physical subpixel atlas selection.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-24] Mobile Portrait: Match Bottom Space Below Rack to Top Exposure Space (~8px)

- **Agent**: Antigravity
- **Task**:
  - In mobile portrait, set the bottom margin below the player rack to match the exact same small space as the top exposure (`bottomRackBottomInset = tablePaddingTop`, ~8px).
  - Set `rackHeight = 48` to snugly wrap the ~39px portrait tiles without leaving empty vertical space inside the rack.
  - Centered tiles vertically inside the rack (`rack.y + rack.height / 2`), placing tiles just ~11px above the bottom edge of the screen.
  - Kept `bottomExposure` directly above the rack with a 3px gap, creating clean top-to-bottom symmetry across mobile portrait.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-bottom-spacing-match-top.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobilePortrait()`: Set `rackHeight = 48` and `bottomRackBottomInset = tablePaddingTop`.
    - Updated `computeTileLayout()`: Centered tiles vertically with `y = (isMobile && isPortrait) ? rack.y + rack.height / 2 : ...`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-24] Anchor Player Rack and Exposure to Screen Bottom in Mobile Portrait

- **Agent**: Antigravity
- **Task**:
  - In mobile portrait, anchor the bottom player's rack and exposure tray to the bottom of the screen to eliminate floating empty space below the player interface.
  - Extended `tableOuter.height` to the bottom edge (`Math.max(1, height - safeTop)`), removing the dead blue gutter at the bottom of the screen.
  - Re-tightened `rackHeight` from the temporary test value (120px) to `this.clamp(safeHeight * 0.076, 52, 60)`, cleanly fitting portrait tiles.
  - Reduced `bottomRackBottomInset` to `Math.max(4, Math.round(safeBottom * 0.35))` (clearing the mobile home indicator) and reduced the gap between `bottomExposure` and `bottomRack` to a compact 3px.
  - Expanded vertical space available for the discard area in the center of the table.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-rack-exposure-at-bottom.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobilePortrait()`: Set `tableOuter.height = Math.max(1, height - safeTop)`, clamped `rackHeight` to `52..60`, positioned `bottomRack` near screen bottom, and set `bottomExposure.y = bottomRack.y - bottomExposureHeight - 3`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-24] Remove Table Black Shadow Border in Mobile Portrait

- **Agent**: Antigravity
- **Task**:
  - Remove the black perimeter shadow border from the game table in mobile portrait mode so the felt extends edge-to-edge cleanly with no dark borders.
  - Wrap the inner shadow loop (`innerShadowTopLeft = 0x01050a`, `innerShadowBottomRight = 0x1e2430`) and edge lift stroke in `if (!isMobilePortrait)` in `drawTable()`.
  - Preserve 3D depth shadows for desktop, tablet, and mobile landscape viewports.
- **Implementation**:
  - `todo/phase-play-after-before-plan-remove-mobile-portrait-table-black-shadow-border.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `drawTable()`: Wrapped the 3D perimeter inner shadow loop and white border lift stroke in `if (!isMobilePortrait)`.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-24] End-Game Hand Reveal: Display Bottom Seat Hand Tiles in Bottom Exposure Tray

- **Agent**: Antigravity
- **Task**:
  - Automatically reveal the bottom player's hand tiles in the bottom exposure tray when a game ends in a Wall Game (`table:wall-game`) or when an opponent wins Mahjong (`mahjong:win` where `winner !== "bottom"`).
  - Hide the bottom rack tile sprites visually once the game finishes.
  - Preserve 100% of existing gameplay loop behavior without modifying `setRack()`, `reconcileRackTiles()`, `layoutRackTiles()`, or `rack:order` so picking and discard flight animations remain completely untouched.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Implemented self-contained `revealBottomHandToExposure()` helper:
      - Hides rack sprites (`runtime.zone === "rack"`) via `setVisible(false)`.
      - Maps `this.rackTiles` to tile IDs, resolves textures, creates exposure images at angle 0 and depth 42, and appends them to `calledBottomExposureTiles`.
      - Calls `layoutCalledBottomExposureTiles()` to align them along the bottom exposure tray.
    - Updated `revealOpponentHands()`: Calls `this.revealBottomHandToExposure()` when `result.winner !== "bottom"`.
    - Updated `revealAllSeatsHandsForWallGame()`: Calls `this.revealBottomHandToExposure()` at the end of the method.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants with no code deletions.
  - Excluded `todo/Frontend Development.txt` from all prompts and code decisions.
  - Validated with TypeScript compiler (`npx tsc -p tsconfig.app.json --noEmit`) with **0 errors**.

---

## [2026-11-23] Fix Bottom Rack Tile Visibility on Game Board Load

- **Agent**: Antigravity
- **Task**:
  - Resolve issue where the bottom rack tiles were occasionally not visible after the game board finished loading, only appearing when the user clicked the "Sort" button.
- **Root Cause**:
  - Asynchronous race condition: on initial game load, `rack:set` often arrived before GraphQL `allTiles:set` had populated `all_tiles`.
  - When `reconcileRackTiles()` ran without `allTiles`, texture lookups returned empty frame keys (`".png"`), causing Phaser to skip creating the rack tiles.
  - When `allTiles:set` arrived shortly after, `setAllTiles()` did not re-reconcile rack tiles, leaving the rack empty until manually triggered via Sort.
  - Additionally, tile atlases (`1x` and `2x`) were not preloaded in `preload()`, causing an unnecessary asynchronous loader delay on the first build.
- **Implementation**:
  - `todo/phase-play-after-before-plan-fix-bottom-rack-initial-load-visibility.md`: Created detailed Before/After plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `preload`: preloaded `TILE_ATLAS_1X_KEY` and `TILE_ATLAS_2X_KEY` so textures are ready immediately when scene creates.
    - Updated `setAllTiles`: if `this.rackTiles.length > 0`, immediately calls `this.reconcileRackTiles(false)` when `allTiles` catalog arrives from server.
    - Updated `layoutRackTiles`: guarded `bounds.width <= 0` so unmeasured layout dimensions never hide rack tiles.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-11-21] Fix Lingering Pass Close Button in Charleston and Courtesy Pass

- **Agent**: Antigravity
- **Task**:
  - Resolve issue where the red circle "×" close button (`passCloseButtons`) was not removed when the player successfully passed tiles in Charleston (observed especially during Courtesy Across and the final Charleston Right pass).
- **Root Cause**:
  - In `submitPassWaitingTiles()`, when the user passed tiles, the close button was only hidden using `close?.setVisible(false)` rather than destroyed.
  - The close button container remained in memory and mapped in `this.passCloseButtons`.
  - When progressing across rounds/stages (e.g. Round 2 Right -> Vote -> Courtesy Across), `setCharlestonState` did not clear stale close buttons from previous rounds, leaving orphan buttons floating on the board.
- **Implementation**:
  - `todo/phase-charleston-after-before-plan-remove-lingering-pass-close-buttons.md`: Created detailed Before/After plan.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `submitPassWaitingTiles`: explicitly called `close.disableInteractive(); close.destroy(); this.passCloseButtons.delete(id);` when passing tiles, guaranteeing immediate destruction of close buttons.
    - Updated `setCharlestonState`: added cleanup loop destroying and clearing any lingering close buttons whenever entering a new Charleston round or stage.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-11-18] Fix Mobile Landscape Tile Blur on iPhone 16 Pro (2x Atlas + 3x Native Canvas Buffer)

- **Agent**: Antigravity
- **Task**:
  - Eliminate tile blur on physical iPhone 16 Pro hardware in landscape mode by providing sufficient texture resolution and eliminating GPU compositor fractional scaling blur.
  - Route mobile landscape to `TILE_ATLAS_2X_KEY` (`168x230`), matching the 123 physical pixels required by the iPhone 16 Pro 3x Super Retina display, while reserving `TILE_ATLAS_1X_KEY` (`84x115`) strictly for mobile portrait.
  - Expand DPR capping from 2 to 3 in `component.ts` (`syncGameViewport`) and `scene.ts` (`readableRenderDpr`), rendering the canvas buffer natively at 3x without 1.5x compositor bilinear interpolation blur.
  - Disable drop shadow post-processing on all mobile racks (`isMobile || isSmallTile`) in `applyTileTextureFilter()`.
- **Implementation**:
  - `todo/phase-play-after-before-plan-fix-iphone-landscape-blur.md`: Documented Before/After code plan.
  - `src/app/module/business/game/service.ts`:
    - Updated `selectTileAtlas()`: returns `TILE_ATLAS_1X_KEY` only for `isMobilePortrait()` or `tileDisplayWidth <= 35`, and `TILE_ATLAS_2X_KEY` for mobile landscape, tablets, and desktop.
  - `src/app/module/business/game/phaser/component.ts`:
    - Set `dpr = Math.min(window.devicePixelRatio || 1, 3)` in `syncGameViewport()`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Set `dpr` clamp to `1..3` in `readableRenderDpr()`.
    - In `applyTileTextureFilter()`, skip shadow filter if `isMobile || isSmallTile`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-18] Mobile Shared Tile Atlas (84x115) & Mobile Portrait Rack Side Padding

- **Agent**: Antigravity
- **Task**:
  - Unify mobile tile atlas selection: route both mobile portrait and mobile landscape viewports to the native `84x115` tile atlas (`TILE_ATLAS_1X_KEY`), avoiding excessive downscaling blur from the `168x230` atlas on phone screens.
  - Preserve `168x230` (`TILE_ATLAS_2X_KEY`) atlas selection exclusively for tablets and desktop screens.
  - Apply 6px breathing inset (`rackSidePadding = 6`) to the start and end of the player rack in mobile portrait so tiles do not sit flush against the glass screen edges.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-landscape-and-portrait-shared-tile-atlas.md`: Documented Before/After code plan.
  - `src/app/module/business/game/service.ts`:
    - Added helper `isMobileDevice()` detecting phone portrait (`width < 640 && height >= width`) and phone landscape (`height <= 520 && width <= 980 && width > height`).
    - Updated `selectTileAtlas()`: returns `TILE_ATLAS_1X_KEY` for mobile devices and `TILE_ATLAS_2X_KEY` for tablets/desktops.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobilePortrait()`: set `rackSidePadding = 6` on `bottomRack`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-18] Mobile Portrait: Option B Tile Overlap (~33px × 45px Tiles)

- **Agent**: Antigravity
- **Task**:
  - Implement Option B slight 5px tile overlap on mobile portrait to increase tile dimensions to $\sim 33\text{px} \times 45\text{px}$ ($\sim 25\%$ to $30\%$ larger size, over $60\%$ more surface area).
  - Preserve 100% visibility of all suit numbers, letters, and symbols on the left side of every tile.
  - Implement progressive z-ordering / depth in `layoutRackTiles` (`10 + index`, with selected tiles rising to `50 + index`).
  - Preserve non-overlapping layout for desktop, tablet, and mobile landscape.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-option-b-tile-overlap.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeTileLayout()`: added `overlap = (isMobile && isPortrait) ? 5 : 0` and adjusted `fitByWidth` and `finalGap = -overlap`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `layoutRackTiles()`: set depth `runtime.image.setDepth(runtime.selected ? 50 + index : 10 + index)`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-18] Mobile Portrait: Option A Full-Width Rack (~28.5px × 39px Tiles)

- **Agent**: Antigravity
- **Task**:
  - Implement Option A full-width rack on mobile portrait by setting rack width to 100% of the screen width edge-to-edge.
  - Increase individual tile dimensions to $\sim 28.5\text{px} \times 39\text{px}$ ($\sim 10\%$ size increase) for improved visual clarity and readability.
  - Remove mobile scale factor reduction (`0.99`) in mobile portrait to maximize tile sizing.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-full-width-rack.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobilePortrait()`: set `bottomRack.x = tableOuter.x` and `bottomRack.width = tableOuter.width`.
    - Updated `computeTileLayout()`: set `mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-18] Mobile Portrait: Remove Table Border

- **Agent**: Antigravity
- **Task**:
  - Remove table border and outer insets on mobile portrait only, allowing the playing felt to span edge-to-edge.
  - Expand bottom rack width to utilize the full screen width, providing more breathing room and larger display dimensions for all 14 tiles.
  - Preserve desktop, tablet, and mobile landscape table borders completely.
- **Implementation**:
  - `todo/phase-play-after-before-plan-remove-mobile-portrait-table-border.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - Updated `computeMobilePortrait()`: set `tableOuterInset = 0` so `tableOuter` spans full edge-to-edge screen dimensions.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `drawTable()`: when `isMobilePortrait` is true, sets `borderSize = 0` and skips drawing outer dark border rect and 3D miter border polygons.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-18] Mobile Portrait: Enable Retina (HiDPI) Canvas Resolution

- **Agent**: Antigravity
- **Task**:
  - Scale Phaser HTML5 `<canvas>` buffer by device pixel ratio (`dpr`, capped at 2 for mobile performance) to render native Retina resolution ($4\times$ pixel detail).
  - Scale camera viewport and zoom by `dpr` while keeping all world coordinates, layout math, touch inputs, and HTML overlays in 1:1 CSS pixels.
- **Implementation**:
  - `todo/phase-play-after-before-plan-enable-retina-hidpi-canvas-resolution.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `syncGameViewport()`: sets buffer dimensions `width * dpr` and `height * dpr` with `canvas.style.width = '100%'`, and emits `(width, height, dpr)`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `resize()`: sets camera viewport to `(0, 0, bufferWidth, bufferHeight)`, camera origin to `(0, 0)`, and camera zoom to `renderDpr`, while preserving world CSS coordinates for `gameLayout.compute()`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-17] Mobile Portrait: Sharpness & HiDPI / Normal Screen Compatibility

- **Agent**: Antigravity
- **Task**:
  - Eliminate blurriness on mobile portrait rack tiles by disabling the heavy offscreen drop-shadow filter on small tiles (< 45px).
  - Enable hardware trilinear mipmapping (`LINEAR_MIPMAP_LINEAR`) in Phaser WebGL render config to produce crisp, anti-aliased downsampled textures.
  - Verify 100% compatibility on standard 1x (non-Retina) screens with zero regressions.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-sharpness-and-hidpi.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added `mipmapFilter: "LINEAR_MIPMAP_LINEAR"` to the Phaser `render` configuration.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `applyTileTextureFilter()`: skips the offscreen drop-shadow shader on mobile portrait or small tiles (`displayWidth < 45px`) and invokes `removeTileTextureFilter()`, ensuring rack tiles render directly into the primary sprite batch without blur.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-17] Mobile Portrait: 2x High-Res Atlas & 14 Tiles Visibility

- **Agent**: Antigravity
- **Task**:
  - Enable high-resolution `2x` atlas (`tiles_2x`) in Mobile Portrait mode to achieve the exact same crispness, line sharpness, and contrast as Mobile Landscape on Retina screens.
  - Fix missing 14th tile on mobile portrait rack by eliminating the artificial `0.8 * tileWidth` inset in `getRackBounds()` that caused Phaser to hide the 14th tile.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-portrait-2x-atlas-and-14-tiles-visibility.md`: Documented Before/After code plan.
  - `src/app/module/business/game/service.ts`:
    - Updated `selectTileAtlas()`: returns `TILE_ATLAS_2X_KEY` with suffix `"@2x"` across all screen orientations and devices, giving mobile portrait full 2x asset sharpness.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `getRackBounds()`: removed mobile portrait `inset` narrowing, using the full rack width so all 14 tiles fit and remain visible (`setVisible(true)`).
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-17] Mobile 1x Tile Atlas (84x115) & Crisp Rendering Alignment

- **Agent**: Antigravity
- **Task**:
  - Implement native `84x115` tile atlas rendering on mobile devices with crisp proportions and high visual clarity.
  - Fix vertical tile stretching caused by hardcoded legacy `1.43` aspect ratio assumptions.
  - Fix reload path desync where screen resizing or orientation changes reloaded the legacy `1xnew` atlas.
  - Maintain clean CSS canvas fitting on mobile resizes without distorting dimensions.
- **Implementation**:
  - `todo/phase-play-after-before-plan-mobile-tile-atlas-crisp-rendering.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/const.ts`:
    - Updated `GAME_TABLE_CONFIG.rack.tileAspect` from `1.43` to `115 / 84` (~1.369) to match native tile dimensions and eliminate 4.5% vertical stretching distortion.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `ensureTileAtlasLoaded()` to point to `assets/game/tiles/84x115/tiles_84x115.*`.
  - `src/app/module/business/game/service.ts`:
    - Cleaned up `selectTileAtlas()`: returns `TILE_ATLAS_1X_KEY` (84x115) for mobile portrait/landscape or small tiles (`<= 85px`), and `TILE_ATLAS_2X_KEY` (@2x) for desktop/tablet.
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `syncGameViewport()`: ensured canvas display dimensions fit the container cleanly using CSS 100% width and height.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-16] Wall Game Exposure: Reveal Opponent Hands in Standard Exposure Trays

- **Agent**: Antigravity
- **Task**:
  - Automatically reveal remaining opponent hand tiles in their standard exposure trays (`top`, `left`, `right`) when a game finishes with reason `WALL_EMPTY` (Wall Game).
  - Eliminate ad-hoc manual extraction events (`table:wall-game`) that conflicted with Phaser's reactive exposure rendering pipeline (`exposures:update`).
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Updated `all_seat_exposures` computed signal to append opponent rack hand tiles (`rack.hand_order` / `rack.hand`) as melds when `play_finished_reason() === 'WALL_EMPTY'`.
  - `src/app/module/business/game/phaser/component.ts`:
    - Cleaned up redundant manual loop and ad-hoc `table:wall-game` emit, keeping the `ui:wall-game-sound` event.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `renderDebugOpponentHands()`, automatically destroyed and suppressed floating debug tiles when `this.tablePhase === GamePhaseEnum.FINISHED` to avoid visual overlap.
- **Invariants Upheld**:
  - Adhered strictly to `OLDCODE` / `NEWCODE` invariants without removing previous lines.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-16] Dead Hand Flow: Direct Claim on Seat Selection & Backend WebSocket Call

- **Agent**: Antigravity
- **Task**:
  1. Remove Step 3 (the Reason Selection Dialog: Invalid Mah Jongg, Hand Not Viable, Incorrect Tile Count) from the Dead Hand flow.
  2. Directly submit the Dead Hand claim (Step 4) immediately when the user clicks an opponent's seat arrow (`top`, `left`, or `right`) in the seat selection overlay.
  3. Execute the backend GraphQL WebSocket call (Step 5) via `publishDeclareDead(targetSeatId)` in `state.ts:2097`.
- **Implementation**:
  - `todo/phase-play-after-before-plan-direct-dead-hand-claim.md`: Documented Before/After code plan.
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `onDeadHandClaimPrompt: (targetSeat)` callback to directly call `this.onSubmitDeadHandClaim(targetSeat, GameDeadHandReasonEnum.FALSE_MAHJONG)`.
    - Enhanced `onSubmitDeadHandClaim(targetSeat, reason)`:
      - Emitted `"ui:dead-hand-claimed"` to Phaser to play the `dead-hand` SFX.
      - Emitted `deadHandClaimed` Angular output.
      - Resolved `targetSeatObj.id` from `gameState.seat_mapping()` and `gameState.ordered_seats()`.
      - Triggered `this.gameState.publishDeclareDead(targetSeatObj.id, reason)`.
  - `src/app/module/business/game/state/state.ts`:
    - Imported `GameDeadHandReasonEnum` from `@bfw/api-sdk/graphql/endpoints/business`.
    - Implemented `publishDeclareDead(targetSeatId: number, reason: GameDeadHandReasonEnum)`:
      - Resolved `targetRackId` from target seat's racks (defaulting to `GameRackIDEnumAddon.RACK_FIRST`).
      - Published `publishActionCallDeadHand` with action `GamePlayActionEnumAddon.DEAD_HAND_CALL`, caller `from_gseat_id`, opponent `to_gseat_id`, and `this.commonSelectionFields`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-06] Charleston Pass & Sort: Eliminate Gaps Between Rack Tiles When Sorting During Charleston

- **Agent**: Antigravity
- **Task**: Prevent spaces and visual gaps from appearing between rack tiles when applying "Sort by Rank" or "Sort by Suit" while tiles are staged in the Charleston pass waiting area.
- **Root Cause**:
  - The server orders the player's full hand (all 13 tiles), unaware that 3 tiles are locally staged in the pass waiting area.
  - When `rack:order` and `rack:set` arrived from the backend:
    1. The 3 staged tiles were re-inserted into `rackOrder` at their sorted hand indices (e.g. indices 2, 6, 11).
    2. `reconcileRackTiles()` forcefully reset `existingRuntime.zone = "rack"` and hid their close buttons.
    3. `layoutRackTiles()` placed 13 tiles on the rack, then `layoutPassWaitingTiles()` pulled the 3 pass tiles up to the waiting area, leaving slots 2, 6, and 11 as empty holes/gaps on the rack.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - `this.game.events.on("rack:order")`: Filtered incoming server order using `!this.passWaitingTileIds.includes(numId) && !this.stateManager.optimisticPassTileIds.includes(numId)`. The remaining rack tiles are sorted cleanly without gaps.
    - `reconcileRackTiles()`: Guarded `existingRuntime` with `isStagedForPass` check to prevent resetting zone to `"rack"` and prevent hiding close buttons for staged tiles.
    - `reconcileRackTiles()` new tile push: Guarded with `!isStagedForPass`.
    - `reconcileRackTiles()` `activeTileIdSet` sync: Excluded `passWaitingTileIds` and `optimisticPassTileIds` so pass waiting tiles are not re-pushed into `preservedOrder`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-06] Popups UI: Increase Title Size on Desktop Devices for Mahjong, Wall Game, and Dead Hand

- **Agent**: Antigravity
- **Task**: Increase the font size of the popup titles (Mahjong Win, Wall Game, Dead Hand Game Over, and Declare Dead Hand Dialog) on desktop screens (`@media (min-width: 1024px)`) while maintaining responsive scaling on mobile and tablet screens to ensure no scrollbars appear.
- **Implementation**:
  - `todo/phase-play-after-before-plan-desktop-bigger-popup-titles.md`: Created detailed Before/After plan.
  - `src/app/module/business/game/phaser/style.scss`:
    - `.result-card-title`: Added desktop media query `@media (min-width: 1024px)` with `font-size: clamp(40px, 4.5vw, 62px)`.
    - `.wall-game-theme .result-card-title`: Added desktop media query with `font-size: clamp(46px, 5.2vw, 68px)` and `margin-bottom: 6px`.
    - `.dead-hand-popup h2`: Added desktop media query with `font-size: clamp(22px, 2.2vw, 28px)` and `margin-bottom: 10px`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-06] Popups UI: Remove Scrollbars and Enable Responsive Scaling for Mahjong, Wall Game, and Dead Hand

- **Agent**: Antigravity
- **Task**: Remove vertical and horizontal scrollbars from all game-over and dialog popups (Mahjong Win, Wall Game, Dead Hand Game Over, and Declare Dead Hand Dialog), and scale typography, badges, tiles, and action buttons responsively so contents fit cleanly across all screen sizes.
- **Implementation**:
  - `todo/phase-play-after-before-plan-responsive-gameover-popups.md`: Created detailed Before/After plan.
  - `src/app/module/business/game/phaser/style.scss`:
    - `.discard-area-result-card`: Replaced `overflow-y: auto;` with `overflow: hidden;`, adjusted padding to `clamp(6px, 1.4vh, 12px) clamp(8px, 1.5vw, 14px)`.
    - `.result-card-title`: Scaled font size from `clamp(48px, 7.6vw, 84px)` down to `clamp(20px, 3.2vw, 36px)` (with mobile fallback `clamp(18px, 5.5vw, 24px)`) and line-height `1.1`.
    - `.result-card-rule-label`, `.result-card-score`, `.result-card-announcement`: Adjusted font sizes and margins to fit tight vertical areas without overflow.
    - `.result-card-hand-section`: Added `min-height: 0` to allow the flex section to scale down without overflow.
    - `.atlas-tile-img`: Scaled tile width responsively to `clamp(20px, 3vw, 36px)` (mobile `clamp(16px, 4.2vw, 24px)`).
    - `.result-card-actions`: Reduced vertical margins and adjusted button padding to `clamp(4px, 0.8vh, 7px) clamp(10px, 1.8vw, 16px)`.
    - `.wall-game-theme`: Adjusted dead note padding and margins.
    - `.dead-hand-popup`: Added `max-height: 92dvh; overflow: hidden;` and responsive button/typography sizing.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-05] Discard Area: Disable Drag and Drop for Discarded Tiles

- **Agent**: Antigravity
- **Task**: Disable drag and drop event handling for discarded tiles so that discarded tiles cannot be moved or dragged by the player, preventing accidental tile movement while scrolling.
- **Implementation**:
  - `todo/phase-play-after-before-plan-disable-discard-tile-drag.md`: Created detailed Before/After plan document.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - `registerTileInput`: Guarded `onPointerDown`, `onPointerOver`, `onDragStart`, `onDrag`, `onDragEnd`, and `onPointerUp` with `if (runtime.zone === "discard") return;`.
    - `snapTileToDiscard`: Added `runtime.image.disableInteractive()` and `this.input.setDraggable(runtime.image, false)`.
    - `layoutDiscardTiles`: Explicitly called `runtime.image.disableInteractive()` and `this.input.setDraggable(runtime.image, false)`.
    - `renderDiscardsSet` and `handleOpponentDiscard`: Explicitly called `image.disableInteractive()` on opponent discard tiles.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-05] Tile Drag & Drop: Fix Layering Above HTML Overlays & Eliminate High-DPI Duplicate Tile

- **Agent**: Antigravity
- **Task**:
  1. Eliminate duplicate mini-tile appearing near the top-left corner on iPhone 16 Pro and Mac Retina displays when dragging any tile.
  2. Ensure the dragged tile maintains correct layering (`z-index: 1000`) and stays strictly **on top** of HTML overlays (Instruction Panel, PASS buttons, player labels).
- **Root Cause**:
  1. `showDragProxy()` and `updateDragProxy()` previously divided coordinates (`dragX`, `dragY`) and tile dimensions by `dpr`. Because Phaser's coordinate system is already in 1:1 CSS screen pixels (`host.clientWidth`, `host.clientHeight`), dividing by DPR shrank the HTML proxy to 1/2 or 1/3 size and shifted it toward `(0, 0)`.
  2. The Phaser canvas tile sprite (`runtime.image`) was kept at 100% opacity simultaneously with the HTML proxy, causing two tiles to be visible during drag.
- **Implementation**:
  - `todo/phase-play-after-before-plan-eliminate-duplicate-drag-tile.md`: Created detailed Before/After plan document.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - `onDrag`: Set `runtime.image.setAlpha(0)` when drag starts so only the topmost HTML proxy (`z-index: 1000`) is visible.
    - `onDragEnd` & `onPointerUp`: Restore `runtime.image.setAlpha(1)` and hide the HTML proxy (`hideDragProxy()`).
    - `showDragProxy` & `updateDragProxy`: Removed `/ dpr` division. Positions and sizes now use exact 1:1 CSS logical pixels (`dragX - width / 2`, `dragY - height / 2`).
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Did not access `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-05] Discard Area: Smooth Scrolling with Momentum & Elastic Bounce-Back

- **Agent**: Antigravity
- **Task**:
  1. Fix syntax error: `Property 'isDesktop' does not exist on type 'ResponsiveMetrics'`.
  2. Implement smooth physics-based scrolling for discard tiles (RexRainbow scroller style):
     - Smooth mouse wheel gliding via interpolation.
     - Drag fling momentum with decelerating friction.
     - Elastic overscroll resistance and rubber-band bounce-back.
- **Root Cause & Fix for Syntax Error**:
  - `this.layout.metrics` is of type `ResponsiveMetrics`, which has `isMobile` and `isTablet` but not `isDesktop`.
  - Replaced `this.layout.metrics.isDesktop` with `!this.layout.metrics.isMobile && !this.layout.metrics.isTablet`.
- **Implementation**:
  - `todo/phase-play-after-before-plan-smooth-discard-area-scroll.md`: Plan document created with Before/After snippets and plain English explanations.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added physics state variables: `discardTargetScrollY`, `discardVelocityY`, `discardLastPointerY`, `discardLastPointerTime`.
    - Mouse wheel listener: Glide smoothly by updating `discardTargetScrollY` with bounds clamping.
    - Pointer drag/flick listener: Track velocity on move, apply elastic damping when pulled past boundaries, and convert pointer release into inertia momentum (`discardVelocityY`).
    - Added `updateDiscardSmoothScroll()` in Phaser `update(time, delta)`:
      - Applies gliding deceleration (`* 0.92`).
      - Applies rubber-band bounce-back via `Phaser.Math.Linear(..., 0.15)` when out of bounds.
      - Smoothly interpolates `discardScrollY` towards `discardTargetScrollY` (`0.18`).
      - Updates discard tile positions smoothly whenever scrolling.
    - Synchronized `scrollToBottomDiscard` to align target scroll position cleanly.
- **Invariants Upheld**:
  - Existing code commented out with `/* OLDCODE */` and replaced with `/* NEWCODE */`.
  - Did not access `todo/Frontend Development.txt`.
  - Verified 0 errors with `npx tsc --noEmit`.

---

## [2026-11-05] Discard Area: 30% Tile Size Reduction on Desktop

- **Agent**: Antigravity
- **Task**: Decrease discard area tile size by 30% specifically for Desktop devices while preserving existing sizes on tablet and mobile.
- **Implementation**:
  - `todo/phase-play-after-before-plan-desktop-discard-tile-size-reduction.md`: Created detailed Before & After plan document.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `discardGrid()`: Checked `isDesktop`, scaling tiles by `0.81 * 0.70 = 0.567` on desktop (~40 × 57 px).
    - Preserved `scale = 0.81` on tablet and mobile devices.
- **Invariants Upheld**:
  - Existing code preserved with `/* OLDCODE */` and `/* NEWCODE */`.
  - Did not access `todo/Frontend Development.txt`.
  - Verified 0 errors with `npx tsc --noEmit`.

---

## [2026-11-05] Dead Hand Popup: Center Text Vertically & Horizontally

- **Agent**: Antigravity
- **Task**: Center the text in the Dead Hand popup dialogs.
- **Root Cause**:
  1. In `dead-hand-popup` (the Declare Dead Hand modal), the template had `[style.display]="'block'"`, overriding the stylesheet's `place-items: center` and pushing the section to the top of the screen.
  2. Inside `wall-game-theme` (when a game ends due to Dead Hand), `.wall-game-popup__dead-note` had `text-align: left` and default flex alignment, keeping the note on the left side of the popup.
- **Implementation**:
  - `src/app/module/business/game/phaser/template.html`:
    - Updated `.dead-hand-popup` container from `[style.display]="'block'"` to `[style.display]="'grid'"`.
  - `src/app/module/business/game/phaser/style.scss`:
    - Added `display: grid; place-items: center;` to `.dead-hand-popup`.
    - Added `margin: auto; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;` to `.dead-hand-popup section`.
    - Centered `.wall-game-popup__dead-note` within `.wall-game-theme .result-card-header` (`text-align: center; justify-content: center; margin: 8px auto 0;`).
- **Invariants Upheld**:
  - Existing code commented out with `/* OLDCODE */` and replaced with `/* NEWCODE */`.
  - Did not access `todo/Frontend Development.txt`.
  - Verified 0 errors with `npx tsc --noEmit`.

---

## [2026-11-04] Wall Game Popup: Center Text Vertically & Horizontally

- **Agent**: Antigravity
- **Task**: Center the text (title, announcement message, and dead note) in the Wall Game popup dialog.
- **Root Cause**: `.discard-area-result-card` had `justify-content: space-between` with only two elements (`<header>` and `<footer>`), pushing the header text all the way to the top border with a large empty gap in the middle.
- **Implementation**:
  - `src/app/module/business/game/phaser/style.scss`:
    - Updated `.wall-game-theme .result-card-header` with `flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; width: 100%;`.
    - Pinned `.result-card-actions` neatly at the bottom with `margin-top: 0; margin-bottom: 6px;`.
- **Invariants Upheld**:
  - Existing code commented out with `/* OLDCODE */` and replaced with `/* NEWCODE */`.
  - Did not access `todo/Frontend Development.txt`.
  - Verified 0 errors with `npx tsc --noEmit`.

---

## [2026-11-04] Joker Exchange: Permanent Rack Overlap Elimination via Pure Slot Calculation & Numeric Slot Reconciliation

- **Agent**: Antigravity
- **Task**:
  1. Fix persistent rack tile overlap when performing a Joker exchange with opponent exposures (e.g. Left/Right opponent exposure).
  2. Implement the verified three-part solution detailed in `todo/phase-play-after-before-plan-joker-exchange-rack-overlap-permanent-fix.md`.
  3. Ensure all tile ID lookups, slot index restorations, and array manipulations use numeric coercion (`Number(id)`).
- **Root Cause**:
  1. **Mid-Loop `rackOrder` Mutation**: `slotFor()` was mutating `this.rackOrder` by pushing tiles mid-loop during `layoutRackTiles()`, causing later tiles (e.g. newly arriving Joker) to be positioned for a 14-tile rack while earlier tiles were positioned for a 13-tile rack. This half-tile offset produced the ~50% visual overlap on the last tile.
  2. **Type Coercion & Slot Restoration**: In `reconcileRackTiles()`, `executeJokerSwap()`, and `handleJokerExchange()`, strict equality (`===`) and `indexOf()` comparisons against GraphQL string/number IDs failed. The exchanged Joker failed to match `pendingLocalJokerSwap.jokerTileId`, falling back to `preservedOrder.push(id)` at the end of the rack rather than slotting into the vacated natural tile position.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - **Snippet 1 (`slotFor`)**: Made `slotFor(runtime)` a pure read-only getter so it never mutates `this.rackOrder` mid-loop.
    - **Snippet 2 (`layoutRackTiles`)**: Pre-sanitizes `this.rackOrder` before layout and positions tiles strictly by slot index (`forEach((tileId, index) => ...)`), ensuring `this.rackOrder.length` is immutable throughout the entire layout pass.
    - **Snippet 3 (`reconcileRackTiles`)**: Replaced split manual/API branches with numeric ID synchronization (`Number(id)`), ensuring `this.pendingLocalJokerSwap.rackIndex` is always honored so the Joker replaces the exact slot of the swapped natural tile.
    - **`executeJokerSwap` & `handleJokerExchange`**: Normalized all tile ID lookups and rack replacements using `Number()` and `.findIndex(...)`.
- **Invariants Upheld**:
  - All existing code preserved with `/* OLDCODE */` and `/* NEWCODE */`.
  - Did not read or modify `todo/Frontend Development.txt`.
  - Verified 0 errors with `npx tsc --noEmit`.

---

## [2026-11-04] Joker Exchange: Own Seat Exposure Limbo & Numeric Tile ID Synchronization

- **Agent**: Antigravity
- **Task**:
  1. Fix Joker exchange with own seat exposure (`to_seat === "bottom"`) where the returning Joker vanished, leaving the player with only 13 tiles total instead of 14.
  2. Normalize all tile ID comparisons across `scene.ts` (`Number(id)`) to prevent string vs number strict equality failures that resulted in duplicate/overlapping tiles in the rack.
  3. Create an After/Before plan document in `todo/phase-play-after-before-plan-joker-exchange-fixes.md` with simple English comments accessible to a junior developer.
- **Root Cause**:
  1. In `reconcileRackTiles()`, when the server confirmed the Joker in `this.rackTiles`, its runtime in `this.tileMap` still had `zone === "exposure"`. The loop had `if (isExposed || existingRuntime.zone === "exposure") continue;`, which skipped the Joker completely.
  2. Line 1787 had `if (runtime.zone === "exposure") this.removeFromRackOrder(runtime.vm.tile_id!)`, which stripped the Joker from `rackOrder` every time `reconcileRackTiles()` ran.
  3. Line 2035 had `existingRuntime?.zone !== "exposure"`, which blocked the Joker from ever being re-added to `this.rackOrder`.
  4. Tile IDs from GraphQL payloads were compared strictly (`===`) without coercion, causing `indexOf()` to return `-1` and `removeFromRackOrder()` to fail to remove old entries, leaving duplicate tile slots overlapping.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `reconcileRackTiles()`: line 1787 now checks `if (runtime.zone === "exposure" && this.isTileInAnyExposure(runtime.vm.tile_id!))` so tiles that left exposures are not removed from the rack order.
    - Updated `reconcileRackTiles()`: transitions runtimes with `zone === "exposure"` to `"rack"` when the server confirms them in `this.rackTiles` and they are no longer in an active exposure.
    - Updated `reconcileRackTiles()`: replaces `existingRuntime?.zone !== "exposure"` with `!isExposedNow` so returning Jokers are re-integrated into `this.rackOrder`.
    - Updated `removeFromRackOrder()`: coerces tile IDs via `Number()` to ensure clean removal regardless of string/number types.
    - Updated `handleJokerExchange()`: coerces `from_tile_id` and `joker_tile_id` to numbers and adds fallback to `img.getData("joker-swap-enabled")` for bottom exposure Joker lookup.
  - `todo/phase-play-after-before-plan-joker-exchange-fixes.md`:
    - Created detailed Before and After code snippets with clear, simple English explanations for junior developer maintainability.
- **Invariants Upheld**:
  - Strict `/* OLDCODE */` and `/* NEWCODE */` comments maintained without deleting existing code.
  - Did not read or touch `todo/Frontend Development.txt`.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-04] Joker Exchange: Elimination of Wall Flight Hijack and Rack Overlap

- **Agent**: Antigravity
- **Task**:
  1. Fix Joker exchange erroneously animating tiles from the WALL instead of from the opponent exposure tray.
  2. Fix exchanged Joker landing and overlapping the adjacent/last tile in the player's bottom rack.
- **Root Cause**:
  1. `reconcileRackTiles()` in `scene.ts` had a loose check `const isPickAction = this.isWaitingForPickResponse || (this.tablePhase === GamePhaseEnum.PLAYING && this.rackTiles.length === 14);`. Because the player has 14 tiles during their turn when exchanging a Joker, this condition evaluated to true, falsely treating the incoming Joker as a wall pick and launching `animateWallTileToSeat("bottom", ...)`.
  2. `handleJokerExchange()` checked `this.tileMap.get(joker_tile_id)` first when determining `oldJokerPos`. If `reconcileRackTiles()` had already placed the Joker runtime in the rack, `oldJokerPos` took the coordinates from the bottom rack / wall rather than the opponent's exposure tray (`calledOpponentExposureTiles[to_seat]`).
  3. `animateWallTileToSeat()` created an orphaned tile sprite clone flying from the wall to the rack, while `handleJokerExchange()` concurrently tweened a second clone to the rack, resulting in two conflicting Joker sprites rendered over the same hand positions.
  4. `destJokerPos` was computed before `rackOrder` was updated with the incoming Joker, causing coordinate mismatch with the 14-tile centered layout.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `reconcileRackTiles()`: guarded `isPickAction` so that any tile arriving via Joker exchange (`isJokerSwapTile`) is strictly excluded from wall pick detection.
    - Updated `handleJokerExchange()`: resolves `oldJokerPos` directly from `calledOpponentExposureTiles[to_seat]` (or `calledBottomExposureTiles` for own exposure), ensuring the flight starts from the exposure tray.
    - Updated `handleJokerExchange()`: updates `rackOrder` first, then computes `destJokerPos` from the final updated `slotForIndex(finalRackIndex)` so the destination matches the final hand layout.
    - Set static Joker tile alpha to 0 during flight so it only becomes visible upon tween completion (`layoutRackTiles(true)`).
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-04] Mahjong JOKER Exchange Animation & UI/UX (Dual-Input Support & Rack Overlap Fix)

- **Agent**: Antigravity
- **Task**:
  1. Fix returning Joker overlapping the last tile on the player's rack by cleaning up swapped natural tiles from `tileMap` when entering opponent exposures, preserving the exact rack slot index (`pendingLocalJokerSwap.rackIndex`), and synchronizing slot coordinates via unified `slotForIndex()`.
  2. Clean up zombie runtimes in `reconcileRackTiles()`: destroy sprites and remove from `tileMap` and `rackOrder` any tile marked `zone === "rack"` that the server excludes from `this.rackTiles`.
  3. Fix the default `else` branch of `reconcileRackTiles()` which was inadvertently reviving swapped-out tiles by pushing them back into `syncedOrder` and ignoring `pendingLocalJokerSwap`.
  4. Implement group-wide drop acceptance: dropping a matching natural tile anywhere on an exposure group containing a Joker triggers the swap.
  3. Implement Mode A (Double-Tap): double-tapping either the exposed Joker OR the matching natural tile in the rack triggers automated simultaneous flight of both tiles (260ms `ease-out`) without flips.
  4. Implement Mode B (Drag-and-Drop): set original rack slot opacity to 30% via ghost image while dragging, apply 40px magnetic proximity snap on exposed Joker (scale-down to 0.92 + gold target border), and smooth 200ms `ease-in-out` return animation upon cancellation.
  5. In Mode B flight: hide natural tile instantly at drop point and animate only `jokerClone` flying downward (200ms `ease-out`) into the player's rack.
  6. On landing: reveal static tiles in final positions and trigger horizontal slide layout refresh (`layoutRackTiles(true)`) to snap Joker into place.
- **Implementation**:
  - `src/app/module/business/game/phaser/animation.ts`:
    - Updated `animateJokerExchange()` to support both Mode A (simultaneous flight of both clones) and Mode B (downward flight of `jokerClone` only), with rapid `ease-out` curves and zero during-flight scale/flip distortion.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Added `slotForIndex()` helper to unify rack coordinates between flight destination and static layout.
    - Updated `reconcileRackTiles()` to place returning Joker in its original rack slot index.
    - Added `showRackDragGhost()` and `hideRackDragGhost()` to display 30% opacity ghost at the original rack slot.
    - Added `updateJokerMagneticProximity()` and `clearJokerMagneticProximity()` for 40px magnetic target docking hints.
    - Updated `handleJokerSwapDrop()` to accept drops across the entire meld group containing a Joker.
    - Added natural tile double-tap trigger (`findMatchingExposedJokerForTile()`) for Mode A.
    - Cleaned up swapped natural tiles from `tileMap` when entering opponent exposures (`to_seat !== "bottom"`).
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`npx tsc --noEmit`) verified with 0 errors.

---

## [2026-11-03] Mahjong Win: Hide Winner's Hand from Exposure Tray (Shown Exclusively in Win Popup)

- **Agent**: Antigravity
- **Task**:
  1. Do not display tiles in the exposure tray for whichever seat won the game upon Mahjong win celebration.
  2. The complete authoritative winning hand is already presented clearly inside the central Mahjong win popup dialog.
  3. Ensure non-winning opponents still have their remaining hands revealed for board review.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `opponentHands` construction during game finish to skip `tableSeat` (the winner seat).
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `revealOpponentHands()`, cleared and destroyed existing exposure sprites for `result.winner` if `result.winner !== "bottom"`, or hid bottom exposure sprites if bottom won.
    - Added guard `if (seatPos === result.winner) continue;` so winner tiles are never rendered into the table exposure area.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Joker Exchange: Authoritative Sequence Sync, Table Exposure Tile-Flip Animation & Toast

- **Agent**: Antigravity
- **Task**:
  1. Process authoritative Joker exchanges using `play.joker_exchanges` and `play.joker_exchange_seq` ordered sequence with pointer `lastSeenJokerSeq`.
  2. Fix destination positioning `destNaturalPos` so natural tiles fly directly to the Joker's slot in the table exposure area (`oldJokerPos`) instead of opponent avatar racks.
  3. Update opponent exposure sprites on exchange completion to display the incoming natural tile rather than re-showing the swapped Joker.
  4. Implement 2.5D horizontal scale flip animation (`scaleX: 0 -> targetScale`) when natural tiles land in exposures.
  5. Play `joker_exchange` sound effect and display toast notification `"<Seat Name> swapped a Joker"`.
  6. Ensure complete safety and zero breaking changes for real human user (`bottom` seat) Joker swaps.
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Added `play_joker_exchanges` and `play_joker_exchange_seq` computed signals.
    - Updated `commonSelectionFields.play` to include `joker_exchange_seq` and `joker_exchanges` fields.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added `lastSeenJokerSeq` tracking. Initialized on initial load/reconnect without animating.
    - Processed new exchanges in ascending `seq` order, emitted `joker:exchange`, and showed toast notifications.
    - Retained legacy `play_last_joker_exchange` as backward compatibility fallback.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `destNaturalPos` to point to `oldJokerPos` in table exposures.
    - Updated `calledOpponentExposureTiles[to_seat]` sprite texture to the natural tile upon arrival.
  - `src/app/module/business/game/phaser/animation.ts`:
    - Added tile-flip tween on arrival in `animateJokerExchange()`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Mahjong Popup: Authoritative Winning Hand Layout via Backend `state.play.winning_hands`

- **Agent**: Antigravity
- **Task**:
  1. Render server-authoritative winning hand layout provided by backend directly on `state.play.winning_hands`.
  2. Map `winningHand.groups` (`index`, `kind`, `set_type`, `title`, `exposed`, `tile_ids`) directly to winning melds and tiles in exact sequence without heuristic guessing or regex parsing.
  3. Display card hand description (`winningHand.label`), card hand base score (`winningHand.value_mult`), and visual `"EXPOSED"` badge on exposed meld groups.
  4. Preserve legacy heuristic grouping as fallback safety when `winning_hands` is absent.
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Added `play_winning_hands` computed signal.
    - Updated `commonSelectionFields.play.winning_hands` GraphQL selection fields with all fields (`seat_id`, `rack_id`, `rule_id`, `label`, `value_kind`, `value_mult`, `groups`).
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `buildWinningOverlayData()` to locate `winningHand` matching `winnerSeatId` and `rack_id`.
    - Mapped `winningHand.groups` in exact card order with `title`, `exposed`, and tiles in server-provided sequence.
  - `src/app/module/business/game/phaser/template.html`:
    - Added `result-card-rule-label` to display `winData.ruleLabel`.
    - Added `is-exposed` CSS class and `result-card-exposed-badge` (`EXPOSED`) for exposed groups.
  - `src/app/module/business/game/phaser/style.scss`:
    - Added styles for `.result-card-rule-label` and `.result-card-exposed-badge`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Mahjong Popup: Winner Display Uses Table Player Label / Real Username

- **Agent**: Antigravity
- **Task**:
  1. Replace hardcoded "Computer (Top)", "Computer (Left)", etc. text in the Mahjong win celebration with the actual table player label (e.g. "PLAYER 2") or the real player's username when a real human player wins.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `buildWinningOverlayData()` to resolve `winnerName` by checking active `playerLabelStates` on the table or falling back to `this.getPlayerName(winnerPos)` (which handles real user full names/usernames and bot profile names).
  - `src/app/module/business/game/phaser/template.html`:
    - Updated the announcement line to render `{{ winData.winnerName }} earned {{ winData.totalPoints }} points`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Mahjong Popup UI: Border Removal, 2x Title Font Size & Glassmorphic Transparency

- **Agent**: Antigravity
- **Task**:
  1. Remove border around `.discard-area-result-card` (and wall game theme variant).
  2. Increase the "MAH JONGG!" font size by 2x from previous scale (`clamp(48px, 7.6vw, 84px)`, with mobile breakpoint scaling).
  3. Make popup card background slightly transparent (`rgba(..., 0.82)` to `0.88`) with backdrop blur (`backdrop-filter: blur(8px)`).
  4. Ensure fully responsive layout across all device widths.
- **Implementation**:
  - `src/app/module/business/game/phaser/style.scss`:
    - Updated `.discard-area-result-card` to set `border: none;`, gradient background with `0.82`-`0.88` alpha, and `backdrop-filter: blur(8px)`.
    - Updated `.result-card-title` to use `clamp(48px, 7.6vw, 84px)` with `@media (max-width: 480px)` responsive fallback.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Mahjong Popup: Robust Winning Hand Grouping & Arrangement as per American Mahjongg Rules

- **Agent**: Antigravity
- **Task**:
  1. Fix winning hand grouping in `PhaserComponent` so that all American Mahjongg card rules (Consecutive Runs, Odds, Evens, Year hands, Winds & Dragons, 369, Quints) are properly identified and displayed.
  2. Implement detection of suited runs (`113579`, `13579`, `246`, `135`) without wrongly adding Jokers.
  3. Implement detection of `NEWS` winds and White Dragon pairs (`00` Soap in year hands).
  4. Ensure Jokers are only assigned to valid melds of 3+ (Pung of 3, Kong of 4, Quint of 5), preventing Jokers from corrupting pairs or runs.
  5. Sort winning hand groups in canonical Mahjong card order: Flowers -> Suited combinations & their matching pungs/kongs -> Dragons -> Winds.
  6. Create plan file in `todo/phase-play-after-before-plan-mahjong-winning-hand-grouping.md`.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Replaced naive `groupConcealedTiles` with constraint-based pattern grouping solver.
    - Updated `describeMeldGroup` and `getWinningGroupSortOrder` to maintain suit and run cohesion.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-03] Tile Drag & Rack Scale Fix: Prevent Tile Enlargement During Manual Reordering

- **Agent**: Antigravity
- **Task**:
  1. Fix issue where dragging a tile or reordering tiles in the rack causes the tile to become 2x or 3x larger.
  2. Fix `showDragProxy()` and `updateDragProxy()` so the HTML overlay drag proxy accounts for high-DPI displays (`renderDpr`) and remains strictly at the identical visual size of the rack tiles.
  3. Replace improper `setScale(1)` resets with `setDisplaySize(rackTileWidth, rackTileHeight)` in `setRack()` and Charleston cleanup to prevent resetting Phaser images to raw 288px atlas texture scale.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `showDragProxy()` and `updateDragProxy()` to compute `dpr` (`this.renderDpr || window.devicePixelRatio || 1`) and divide `displayWidth`, `displayHeight`, `dragX`, and `dragY` by `dpr`.
    - In `setRack()` and Charleston cleanup: replaced `runtime.image.setScale(1)` with `runtime.image.setDisplaySize(rackTileWidth, rackTileHeight)`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Charleston Second Round: Disappearance & Suppression of Re-Triggered Stop Popup

- **Agent**: Antigravity
- **Task**:
  1. Fix the 2nd Charleston round popup re-appearing after confirming "YES" on the "Are you sure?" confirmation popup.
  2. Ensure the 1st stop popup ("Would you like to stop the Charleston?") disappears immediately when clicking "NO" (`pass`).
  3. Ensure the confirmation popup ("Are you sure?") disappears completely when clicking "YES" (`stop-confirm`) and does not re-open the 1st popup while waiting for the server response.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Added `hasVotedSecondDecision` flag and an effect observing `this.gameState.play_pass_stage()` to reset the flag and confirmation state when leaving `SECOND_DECISION`.
    - In `setInstructionPanelOverlay()`: Suppressed re-triggering overlay when `hasVotedSecondDecision` is true, emitting `{ visible: false }` to clear Phaser background graphics.
    - In `onInstructionPanelClick()`:
      - On `pass`: Marks `hasVotedSecondDecision = true`, hides popup, clears Phaser sync, and submits vote.
      - On `stop`: Opens "Are you sure?" confirmation popup.
      - On `stop-confirm`: Marks `hasVotedSecondDecision = true`, clears confirmation popup, emits `instruction-panel:sync` (`{ visible: false }`), and submits vote without allowing the 1st popup to re-appear.
      - On `stop-cancel`: Reverts back to the 1st popup.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Wall Game: Test Helper `testWallGame()` & `closeWallGame()` Added

- **Agent**: Antigravity
- **Task**:
  1. Add dummy Wall Game test harness matching the existing `testMahjongWin()` helper.
  2. Expose `window.testWallGame()` and `window.closeWallGame()` on the global browser window.
  3. Support triggering Wall Game popup with either live seat rack hands or mock tile hands (14 tiles each for top, left, right), emitting `table:wall-game` to Phaser to render full exposure tray reveal.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Exposed `(window as any).testWallGame = () => this.testWallGame()` and `(window as any).closeWallGame = () => this.closeWallGame()` in constructor.
    - Implemented `testWallGame()`: Sets `gameOverState` & `wallGameOver`, provides fallback `discardAreaRect` if not yet computed, maps active seats or mock tiles, and emits `table:wall-game` to Phaser.
    - Implemented `closeWallGame()`: Resets `wallGameOver` and restores visibility.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Wall Game: Opponent Seat Hand Revelation via Authoritative `play.seats` Key-by-Value

- **Agent**: Antigravity
- **Task**:
  1. Fix Wall Game exposure trays not showing opponent seat tiles.
  2. Map `play.seats` key-by-value directly to visual table positions (`top`, `left`, `right`) using `seat_position_by_gseat_id()`.
  3. Emit a clean visual position-to-tile-array dictionary `{ top: tileIds, left: tileIds, right: tileIds }` to Phaser so `revealAllSeatsHandsForWallGame` accurately places each player's rack hand tiles in their exposure tray with zero intra-tile gap.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated Wall Game handling: Iterated over `Object.values(play.seats)`, resolved table position for each opponent seat, extracted `seat.racks[1].hand_order` (or `seat.racks[1].hand` keys), and emitted `opponentHands` via `table:wall-game`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `revealAllSeatsHandsForWallGame()`: Consumed visual table position map `Record<string, number[]>`, bypassing numeric seat key mismatches.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Mahjong Result Popup: Winning Hand Grouping & Canonical Rule Order

- **Agent**: Antigravity
- **Task**:
  1. Group Mahjong winning hand tiles into natural combinations (Flowers, Pairs, Pungs, Kongs, Quints) instead of lumping all suited tiles into a single combined string.
  2. Order winning hand groups strictly as per canonical Mahjong card rules: Flowers (`FFF`) $\rightarrow$ Suited numbers in ascending rank order (`55`, `77`, `999`) $\rightarrow$ Winds (`NEWS`) $\rightarrow$ Dragons (`DDDD`) $\rightarrow$ Jokers.
  3. Simplify grouping and sorting logic to maintainable procedural TypeScript without complex nested functional chaining.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `groupConcealedTiles()`: Separates flowers into a single group (`FFF`), aggregates identical natural tiles into combinations (Pair, Pung, Kong), and assigns Jokers to incomplete melds.
    - Updated `describeMeldGroup()`: Labels groups as `Pair of ...`, `Pung of ...`, `Kong of ...`, etc. based on representative natural tiles.
    - Added `getWinningGroupSortOrder()`: Implements canonical NMJL sort weights (Flowers: 100, Suited: $200 + \text{rank} \times 10$, Winds: 400, Dragons: 500, Jokers: 600).
    - Updated `buildWinningOverlayData()`: Sorts all combined winning hand groups by `getWinningGroupSortOrder()`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Exposure Trays: Meld Ordering, Joker Exchange Slot Alignment & Reveal Zero Gap

- **Agent**: Antigravity
- **Task**:
  1. Fix bottom player's Joker exchange alignment bug where swapping a Joker from one meld (e.g. 2 Crack Pung) caused the natural replacement tile to jump to or overlap an adjacent meld (e.g. 4 Crack Kong).
  2. Reconstruct `calledBottomExposureTiles` strictly in authoritative meld order inside `renderExposuresSet()`.
  3. Ensure natural replacement tile inherits `meld-index` from the swapped Joker in `processJokerExchange()`.
  4. Apply 0 intra-group gap and group gap formatting to opponent reveals during Mahjong and Wall Game (`revealOpponentHands` and `revealAllSeatsHandsForWallGame`).
  5. Update opponent exposure scrolling limits (`maxLeftExposureScroll`, `maxRightExposureScroll`, `maxTopExposureScroll`) to match zero-gap intra-meld dimensions.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `renderExposuresSet()`: Reconstructed `this.calledBottomExposureTiles` in exact meld order, preventing swapped tiles from appending out-of-order to the end of the tray.
    - In `handleJokerExchange()` / `processJokerExchange()`: Stored `jokerTile.image.getData("meld-index")` and assigned it to `naturalTile.image`, preserving slot position.
    - In `animateCalledDiscardToBottomExposure()`: Assigned newly called claim tiles the next available `meld-index`.
    - In `revealOpponentHands()` and `revealAllSeatsHandsForWallGame()`: Assigned revealed hand tiles their own `revealMeldIndex` and updated layout through `layoutCalledOpponentExposureTiles()`.
    - In `maxLeftExposureScroll()`, `maxRightExposureScroll()`, `maxTopExposureScroll()`: Calculated total content height/width using 0 intra-group gap + groupGap between melds.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Exposure Trays: Flush Intra-Meld Tiles (0 Gap) & Group Gap Between Melds

- **Agent**: Antigravity
- **Task**:
  1. Remove gap between exposure tiles belonging to the same meld (e.g. Sextet `FFFFFF`, Kong `1111`) so they touch flush edge-to-edge.
  2. Add distinct visual group gap between different melds (e.g. between Sextet of flowers and Kong of 1-Bam) across all exposure trays (Bottom, Top, Left, Right).
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `renderExposuresSet()`: Tagged each tile image with its `meld-index` ($0, 1, 2, \dots$) for both local and opponent exposures.
    - Updated `calledBottomExposureTilePosition()`: Used $\text{startX} + i \times W + M \times G$, eliminating gaps between tiles within the same meld while inserting `groupGap` between separate melds.
    - Updated `calledOpponentExposureTilePosition()`: Applied the same meld-aware positioning formula for top, left, and right exposure trays.
    - Updated `maxBottomExposureScroll()`: Included group gaps in total content width calculation for scrolling.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Discard Area UI: Further 10% Tile Size Reduction

- **Agent**: Antigravity
- **Task**: Reduce discarded tile size by an additional 10% from the previous size (`scale = 0.81` instead of `0.90`).
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `discardGrid()`: Set `scale = 0.81` (`0.90 * 0.90`), reducing tile dimensions by a further 10% while keeping zero gap flush positioning.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Discard Area UI Upgrade: Sizing Expansion, 10% Tile Reduction & Zero Gap

- **Agent**: Antigravity
- **Task**:
  1. Increase the discard area dimensions across all responsive screen profiles (Desktop, Tablet, Mobile) by reducing outer insets to utilize maximum available table space without touching exposure trays.
  2. Reduce discard tile size by 10% from the current rack size (`scale = 0.90`).
  3. Remove gaps between discard tiles (`gapX = 0`, `gapY = 0`) so tiles sit seamlessly flush edge-to-edge.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `discardGrid()`: Set `gapX = 0`, `gapY = 0`, and `scale = 0.90`.
  - `src/app/module/business/game/phaser/layout/game.ts`:
    - In `computeDesktopLayout()`: Reduced horizontal margin from `0.055` to `0.015`.
    - In `computeTabletPortraitLayout()`: Reduced horizontal margin from `0.055` to `0.015`.
    - In `computeTabletLandscapeLayout()`: Reduced horizontal margin from `0.055` to `0.015` and removed arbitrary `+ 35` height reduction.
    - In `computeMobileLandscapeLayout()`: Reduced horizontal margin from `0.040` to `0.012`.
    - In `computeMobilePortraitLayout()`: Reduced horizontal margin from `0.035` to `0.012`.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Full responsiveness maintained across all screen profiles.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Result Popup: Restore 3D Gold Gradient Style for Mahjong Text

- **Agent**: Antigravity
- **Task**: Restore the classic 3D Gold Gradient style with drop shadow for the "MAH JONGG!" title in the discard area result card popup.
- **Implementation**:
  - `src/app/module/business/game/phaser/style.scss`:
    - Updated `.result-card-title` with `linear-gradient(180deg, #fff7d6 0%, #f6c542 50%, #d97706 100%)`, `-webkit-background-clip: text`, `-webkit-text-fill-color: transparent`, `filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.6))`, weight 900, and letter-spacing 1px.
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-11-02] Mahjong Win: Upright Top Exposure, Opponent Reveal on Player Win & Full 14-Tile Winning Hand

- **Agent**: Antigravity
- **Task**:
  1. Fix top exposure rack tiles showing reversed (upside down) when revealed to exposure area on game finish (Mahjong and Wall Game).
  2. Fix opponent rack hands not showing in table exposure panels when the bottom player (local seat) declares Mahjong.
  3. Fix Mahjong popup winning hand display: ensure all 14 tiles show with genuine texture atlas images and proper meld/hand grouping (including exposed Kongs and suited/honor melds), with simple, readable syntax maintainable by any junior developer.
- **Root Cause**:
  1. `scene.ts`: `image.setAngle(180)` was hardcoded for top seat in `revealOpponentHands()` and `revealAllSeatsHandsForWallGame()`, which inverted top exposure tiles.
  2. `component.ts`: `winnerId` resolution only inspected `play_seats()`, failing to check local player's rack (`personal_seat_rack_first_is_mahjong()`). Opponents were not extracted and `mahjong:win` was never emitted when bottom player won.
  3. `component.ts`: `exp.tiles` contained objects `{ tile_id: number }` rather than primitive IDs, dropping exposed Kongs. Tile labels checked only string literals and missed numeric enum types. Concealed grouping split suited tiles into single-tile groups.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `revealOpponentHands()` and `revealAllSeatsHandsForWallGame()` so `seat === "top"` uses `image.setAngle(0)` to render upright.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added check for `personal_seat_rack_first_is_mahjong()` and `isMyTurn` when resolving `winnerId`.
    - Extracted opponent hands using `all_seat_rack_hands()` with clean fallback to `play_seats()`.
    - Added simple `extractTileIdsFromExp(exp)` helper to extract tile IDs from exposures.
    - Updated `mapRawTileToWinningTile()` to support numeric enum values (`TileTypeEnumAddon.JOKER = 15`, `BAM = 1`, `CHAR = 2`, `DOT = 3`, `DRAGON_RED = 8`, `DRAGON_GREEN = 9`, `DRAGON_WHITE = 10`, etc.).
    - Implemented clean `groupConcealedTiles()` using simple loops to group suited tiles into e.g. `2488 Crack` and honors into individual melds.
- **Plan File**:
  - `todo/phase-play-after-before-plan-mahjong-full-hand-opponent-reveal.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/component.ts`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - Simple, clean loop syntax accessible to junior developers (~6 months experience).
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Allow Discard on Complete Exposure

- **Agent**: Antigravity
- **Task**: Allow player to discard a tile via drag-and-drop or double click once an exposure meld has been built ($\ge 3$ tiles) during `NEED_EXPOSURE`, while continuing to enforce incomplete exposure blocks and single-discard locks.
- **Root Cause**:
  - `canDiscard` computed signal in `state.ts` strictly required `stage === GameTurnStageEnum.NEED_DISCARD`. Because the server is still in `NEED_EXPOSURE` while the client builds the meld, `canDiscard` was `false`, causing Phaser's drop and double-click interaction guards to block all discards.
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Updated `canDiscard` computed signal to evaluate `true` for both `NEED_DISCARD` and `NEED_EXPOSURE`.
    - Phaser's `snapTileToDiscard()` continues to enforce that exposures must have $\ge 3$ tiles before discarding is accepted, and locks `this.canDiscard = false;` immediately on flight to prevent multiple discards.
- **Plan File**:
  - `todo/phase-play-after-before-plan-allow-discard-on-complete-exposure.md`
- **Files Modified**:
  - `src/app/module/business/game/state/state.ts`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Fix Exposure Instruction Message ("Complete the exposure, then discard a tile")

- **Agent**: Antigravity
- **Task**: Restore the claim exposure instruction message ("Complete the exposure, then discard a tile") in the yellow instruction panel above the player's rack during `NEED_EXPOSURE`, instead of incorrectly showing "Pick a tile".
- **Root Cause**:
  1. `getLocalExposureStatus()` in `scene.ts` checked `!this.canDiscard` and returned `null`. Because `canDiscard` was correctly updated to `false` during `NEED_EXPOSURE` to prevent premature discards, this check caused `getLocalExposureStatus()` to prematurely return `null`.
  2. `updateInstruction()` in `ui.ts` checked `if (!canDiscard)` before `else if (effectiveExposureStatus === "building")`. Because `canDiscard` is `false` during `NEED_EXPOSURE`, it entered `if (!canDiscard)` and set the message to `"Pick a tile"`.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `getLocalExposureStatus()`: Removed `!this.canDiscard` and allowed `count < 3` to return `"building"` whenever `isNeedExposure` is true.
  - `src/app/module/business/game/phaser/layout/ui.ts`:
    - In `updateInstruction()`: Prioritized `if (effectiveExposureStatus === "building")` before checking `!canDiscard`.
- **Plan File**:
  - `todo/phase-play-after-before-plan-exposure-instruction-message.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/layout/ui.ts`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Claim Exposure & Discard Validation Guards

- **Agent**: Antigravity
- **Task**: Discard must not be allowed without a completed exposure group (at least 3 tiles); multiple discards in a single turn must be prevented; clicking MAHJONG during `NEED_EXPOSURE` must not prematurely advance local stage to `NEED_DISCARD` when exposure has `< 3` tiles.
- **Root Cause**:
  1. `handleHtmlMahjongAction()` in `scene.ts` forcibly set `this.turnStage = NEED_DISCARD` and cleared `activeExposureBuildTileIds` when the user clicked MAHJONG during `NEED_EXPOSURE`, even when exposure had $< 3$ tiles. This corrupted the local stage and bypassed discard validation.
  2. `canDiscard` computed signal in `state.ts` evaluated `stage === GameTurnStageEnum.NEED_EXPOSURE` as allowing a discard.
  3. `snapTileToDiscard()` did not immediately lock `this.canDiscard = false;`, permitting consecutive drag-to-discard actions.
  4. In `component.ts`, `pendingDiscardTileId` was not cleared if a backend action error occurred (`play_action_error`).
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Updated `canDiscard` computed signal to strictly require `stage === GameTurnStageEnum.NEED_DISCARD`. Discard is strictly forbidden during `NEED_EXPOSURE`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - In `handleHtmlMahjongAction()`: Added guard `if (this.activeExposureBuildTileIds.length < 3) { this.callbacks.onMahjongDeclare?.(); return; }`. Does not submit invalid exposure or advance `turnStage` to `NEED_DISCARD`.
    - In `snapTileToDiscard()`: Guarded `this.activeExposureBuildTileIds.length < 3` to return tile to slot and abort discard. Immediately sets `this.canDiscard = false;` to block any subsequent discards in the same turn.
  - `src/app/module/business/game/phaser/component.ts`:
    - In `play_action_error` effect: Resets `this.pendingDiscardTileId = null;` when an error is received from the server.
- **Plan File**:
  - `todo/phase-play-after-before-plan-claim-exposure-discard-guard.md`
- **Files Modified**:
  - `src/app/module/business/game/state/state.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/component.ts`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Mahjong UI Upgrade: Atlas Tile Images & Opponent Hand Reveal

- **Agent**: Antigravity
- **Task**: Render winning hand tile images using authentic texture atlas frames instead of text numbers, scale tile images to match bottom rack proportions, and extract opponent hands using `rack.hand` to reveal all seats' tiles in their exposure panels on Mahjong.
- **Root Cause & Fixes**:
  - `mapRawTileToWinningTile` queried `"PhaserScene"`, but the registered scene key was `"table-scene"`. Fixed to query `"table-scene"` and extract tile image URLs via `getTileDataUrl()`.
  - Opponent hands extraction previously checked `(rack as any).tiles` which was undefined. Updated to read `rack.hand` dictionary as received from the GraphQL WebSocket play payload.
  - Sized `.atlas-tile-img` to `clamp(38px, 4.8vw, 54px)` with `aspect-ratio: 0.72` and rounded corners to match bottom rack tile dimensions.
- **Implementation**:
  - `src/app/module/business/game/phaser/component.ts`:
    - Updated `opponentHands` extraction to read `rack.hand`.
    - Fixed scene key to `"table-scene"` for tile image URL resolution.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Tracked revealed opponent tile images in `this.calledOpponentExposureTiles[seat]`.
  - `src/app/module/business/game/phaser/style.scss`:
    - Updated `.atlas-tile-img` dimensions and aspect ratio to match bottom rack tiles.
- **Plan File**:
  - `todo/phase-play-after-before-plan-mahjong-ui-upgrade.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/component.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/style.scss`
  - `todo/phase-play-after-before-plan-mahjong-ui-upgrade.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Discard-Area Scoped Mahjong Win & Wall Game Popup Redesign

- **Agent**: Antigravity
- **Task**: Redesign Mahjong Win and Wall Game popups to cover only the discard area, use authentic Phaser tile atlas artwork for winning hand meld groups, include an Eye icon to toggle visibility, reveal all players' hands to exposures on Wall Game, and add functional "Play Again" (`/game`) and "Exit" (`/home`) buttons adhering to Mahjfit Design System.
- **Root Cause & Requirements**:
  - The old popups covered the full screen, obscuring the board, player racks, and exposures.
  - The old winning hand tiles used CSS/text symbols rather than authentic texture atlas artwork.
  - Players wanted the ability to hide/show the summary to inspect the discard area underneath.
- **Implementation**:
  - `src/app/module/business/game/phaser/scenes/type.ts`:
    - Added `onDiscardAreaOverlay` callback to `PhaserSceneCallbacks`.
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Published `discardArea` bounds to Angular on layout/drawTable (`onDiscardAreaOverlay`).
    - Added `getTileDataUrl()` to extract high-resolution image Data URLs from texture atlas frames.
    - Added `revealAllSeatsHandsForWallGame()` and registered `"table:wall-game"` event.
  - `src/app/module/business/game/phaser/component.ts`:
    - Added `discardAreaRect` and `isResultPopupHidden` signals.
    - Wired `onDiscardAreaOverlay` callback to track discard area geometry.
    - Updated `mapRawTileToWinningTile()` to populate `imageUrl` from atlas frames.
    - Updated `onExitGame()` to route to `/home`, and `onStartNewGame()` to restart on `/game`.
    - Emitted `"table:wall-game"` with seats data when wall game is detected.
  - `src/app/module/business/game/phaser/template.html`:
    - Commented out old full-screen popups with `<!-- OLDCODE ... -->`.
    - Implemented new discard-area scoped popups with eye toggle icon, celebration confetti, atlas tile artwork, and styled action buttons.
  - `src/app/module/business/game/phaser/style.scss`:
    - Styled `.discard-area-result-card`, `.result-card-eye-btn`, `.result-popup-toggle-eye`, `.atlas-tile-img`, `.result-btn-primary`, and `.result-btn-secondary` using `Outfit` font, Fuchsia `#B92A90`, Avocado `#C7C22E`, and 8px border radius.
- **Plan File**:
  - `todo/phase-play-after-before-plan-mahjong-wall-game-popup.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/type.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/component.ts`
  - `src/app/module/business/game/phaser/template.html`
  - `src/app/module/business/game/phaser/style.scss`
  - `todo/phase-play-after-before-plan-mahjong-wall-game-popup.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Handle "Game start failed. No game found." Redirect to `/home`

- **Agent**: Antigravity
- **Task**: Redirect the user to `/home` when attempting to reload or start an already completed/non-existent game.
- **Root Cause**:
  - The GraphQL mutation `GameStatePublicStart` returned HTTP 200 with `errors: [{ message: "Game start failed. No game found." }]` and `data: null`.
  - Because HTTP status was 200, it was not caught in the `catch` block. `startGame()` simply returned `false` without checking `startResp.errors`.
  - In `GameComponent.ngOnInit()`, `startGame()` was awaited without checking for failure.
  - The old `catch` block previously redirected to `['/']` instead of canonical `['/home']`.
- **Implementation**:
  - `src/app/module/business/game/state/state.ts`:
    - Checked `(startResp as any)?.errors` for `"Game start failed. No game found."`.
    - If detected, cleared stale cookie (`this.clearCreatedGame()`), navigated to `['/home']`, and returned `false`.
    - Updated `catch` block to check for "No game found." or 400 status, clear stale game cookie, and navigate to `['/home']`.
  - `src/app/module/business/game/component.ts`:
    - In `ngOnInit()`, added a guard: if `!gameStartedResp`, redirect to `['/home']`.
- **Plan File**:
  - `todo/phase-play-after-before-plan-game-start-error-redirect.md`
- **Files Modified**:
  - `src/app/module/business/game/state/state.ts`
  - `src/app/module/business/game/component.ts`
  - `todo/phase-play-after-before-plan-game-start-error-redirect.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Manual Rack Tile Drag & Drop Order Persistence

- **Agent**: Antigravity
- **Task**: Preserve user's manual tile drag-and-drop arrangement across game actions while resetting to server `hand_order` on explicit sort ("Order by Suit" / "Order by Rank") or page reload.
- **Root Cause**:
  - `reconcileRackTiles()` and `rack:order` in `scene.ts` unconditionally overwrote `this.rackOrder` with the server's `apiOrderIds` / `hand_order` on every server play event (picks, discards, exposures), wiping out manual drag-and-drop layouts.
- **Implementation**:
  - `scene.ts`:
    - Added `hasUserManualRackOrder: boolean = false;` flag.
    - Set `hasUserManualRackOrder = true` when the player drags and drops a tile into a new slot (`moveRackTileToIndex`).
    - Reset `hasUserManualRackOrder = false` and set `isExplicitSortRequested = true` when sort is clicked (`onSortRequested`).
    - Guarded `rack:order` event listener to only override rack order when `!this.hasUserManualRackOrder || isExplicitSort || isInitial`.
    - Updated `reconcileRackTiles()`: when `hasUserManualRackOrder` is active, it preserves the user's customized rack ordering, removes discarded/exposed tiles, and appends newly drawn tiles (14th tile) to the end.
- **Plan File**:
  - `todo/phase-play-after-before-plan-manual-rack-order.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-manual-rack-order.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Remove Tile Shadow from Exposure Area

- **Agent**: Antigravity
- **Task**: Remove tile shadow when tiles move to the exposure area so that drop-shadow is only shown when tiles are in the player rack.
- **Root Cause**:
  - Exposure handlers previously applied `applyTileTextureFilter(image, true)` to retain shadows on exposure tiles.
- **Implementation**:
  - `scene.ts`:
    - Updated `applyTileTextureFilter` to `(image, isBottomRack = false)` so it only enables shadows when `isBottomRack` is true.
    - Updated exposure addition points (lines 3971, 4654, 5148, 6864) to call `this.removeTileTextureFilter()`.
    - Added safeguard in `layoutCalledBottomExposureTiles()` to call `this.removeTileTextureFilter(image)`.
- **Plan File**:
  - `todo/phase-play-after-before-plan-exposure-tile-shadow-remove.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-exposure-tile-shadow-remove.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Fix Opponent Discard Tile Animation

- **Agent**: Antigravity
- **Task**: Restore opponent discard flight animation that stopped playing.
- **Root Cause**:
  1. `subscribeDebug` in `state.ts` called `this.setPlay(data.play)` with partial debug socket payloads lacking discard rack data, corrupting the active play state and causing discard updates in `component.ts` to trigger bulk load without animation.
  2. `handleOpponentDiscard` in `scene.ts` used a hardcoded 500ms timer that fired prematurely while the bot pick flight (1000ms on Easy) was still in mid-air.
  3. `processOpponentDiscard` flight duration used hardcoded 320ms (`CLAIM_DISCARD_FLIGHT_MS`) instead of matching the active bot animation speed.
- **Implementation**:
  - `state.ts`:
    - Removed `this.setPlay(data.play)` in `subscribeDebug`, preserving debug hand tiles via `captureDevelopmentPayload(data)` without corrupting authoritative game state.
  - `scene.ts`:
    - Updated `handleOpponentDiscard` to delay discard execution by `this.animationDuration` so pick flight finishes before discard begins.
    - Updated `processOpponentDiscard` flight tween and scroll timer to use `this.animationDuration`.
- **Plan File**:
  - `todo/phase-play-after-before-plan-opponent-discard-fix.md`
- **Files Modified**:
  - `src/app/module/business/game/state/state.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-opponent-discard-fix.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-31] Fix Tile Shadow on Discard and Preserve on Exposure

- **Agent**: Antigravity
- **Task**: Fix issue where discarded tiles carried the drop-shadow into the discard area, and ensure bottom player exposure tiles preserve their drop-shadow.
- **Root Cause**:
  1. `removeTileTextureFilter()` in `scene.ts` attempted to call non-existent methods (`disableFilters()`, `removeShadow()`). In Phaser 4, shutting off filter rendering on a Game Object requires setting `(image as any).renderFilters = false;` and clearing `filters.external.clear()`. Because `renderFilters = false` was never set, Phaser continued to render the shadow shader even after the tile was moved to discard.
  2. `applyTileTextureFilter()` did not re-enable `renderFilters = true`, which is required if filters were previously toggled.
  3. When tiles moved from rack or claim to bottom exposures, `removeTileTextureFilter()` was called on them, erroneously stripping shadow from exposure tiles.
- **Implementation**:
  - `scene.ts`:
    - Updated `applyTileTextureFilter(image, isBottomRackOrExposure)` to set `(image as any).renderFilters = true;` and apply shadow when true.
    - Updated `removeTileTextureFilter(image)` to completely dismantle the GameObject's filter pipeline by clearing filters, calling `filterCamera.destroy()`, resetting `filterCamera = undefined`, setting `renderFilters = false`, and removing `renderWebGLFilters` from `_renderSteps`. This ensures discarded tiles render through standard sprite passes with zero lingering filter textures.
    - Added safeguard in `layoutDiscardTiles()` to ensure all bottom player tiles in `discardedTileIds` have `removeTileTextureFilter()` applied.
    - Updated exposure handlers (lines 3968, 4645, 5132, 6824) to call `this.applyTileTextureFilter(image, true)` so exposure tiles keep their shadow.
- **Plan File**:
  - `todo/phase-play-after-before-plan-tile-shadow-fix.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-tile-shadow-fix.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-30] Fix Pick Tile Animation Skipping on Player Rack

- **Agent**: Antigravity
- **Task**: Fix issue where drawing/picking a tile sometimes directly placed the tile in the player's rack without playing the wall-to-rack flight animation.
- **Root Cause**:
  1. Safety timer in `setRack()` was hardcoded to 800ms. On `Easy` bot speed (`animationDuration = 1000ms`), the safety timer fired before the animation finished, making the tile abruptly appear at full opacity and clearing animation flags prematurely.
  2. `isWaitingForPickResponse` was reset to `false` at the end of `reconcileRackTiles()` before the server's 14th tile actually arrived. When the tile arrived a few milliseconds later, the pick flag was gone, causing the tile to appear immediately without animation.
  3. No fallback detection existed when a 14th tile arrived in the play phase to trigger the pick animation if a transient flag was missed.
- **Implementation**:
  - `scene.ts`:
    - Updated `delayedCall` safety timer in both `setRack()` blocks to scale dynamically to `this.animationDuration + 300ms` so it never cuts off the animation early.
    - Updated `reconcileRackTiles()` tile addition to detect when a new tile is drawn (`this.isWaitingForPickResponse || (this.tablePhase === GamePhaseEnum.PLAYING && this.rackTiles.length === 14)`), keeping the tile invisible until animated into the rack.
    - Prevented premature cleanup in `reconcileRackTiles()` by only resetting `this.isWaitingForPickResponse = false` if `pendingLocalPickRuntime` was found and prepared.
    - Opponent pick/claim/discard logic was left intact as it was already functioning properly.
- **Plan File**:
  - `todo/phase-play-after-before-plan-pick-tile-animation-fix.md`
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-pick-tile-animation-fix.md`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - Strict `OLDCODE` / `NEWCODE` pattern preserved with 0 code deletions.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-30] Fix Charleston 2nd Round Left Pass Submission & Stage Transition

- **Agent**: Antigravity
- **Task**: Fix issue where selecting 3 tiles in Charleston Round 2 Stage 2 (Left Pass) and clicking PASS did not make the API request, and address popup UX on 2nd round Charleston voting.
- **Root Cause**:
  1. `setPassDirection(direction)` in `scene.ts` had an early return `if (this.passDirection === direction) return;`. When moving from Charleston Round 1 Pass 3 (Left) through Second Decision into Round 2 Pass 1 (Left), `this.passDirection` was already `"LEFT"`. Because the direction string was identical, `setPassDirection` aborted early, skipping the reset of `isBotPassVisualAnimating`, `isPassAnimating`, `stateManager.optimisticPassTileIds`, and `passFlowManager.setPassDirection()`.
  2. `this.lastSubmittedPassDestination` remained `"left"` from Round 1 Pass 3 because neither `setCharlestonState` nor `setPassDirection` cleared it on stage/round transition.
  3. `clearBotPassVisualTiles()` killed tweens and destroyed tiles but did not reset `this.isBotPassVisualAnimating = false;`, leaving the submission guard stuck.
  4. In `submitPassWaitingTiles()`, `isBotPassVisualAnimating` blocked human tile pass submission if bot pass visual flags were stale.
  5. In `component.ts`, when voting YES or NO on the Charleston second round decision, the panel remained mounted until server response, causing the first popup to flash again after confirmation.
- **Implementation**:
  - `scene.ts`:
    - Updated `setCharlestonState()`: When stage or round changes, resets `this.passDirection = undefined`, `this.lastSubmittedPassDestination = undefined`, `this.botAutoStagedDestination = undefined`, `this.clearBotPassVisualTiles()`, `this.isBotPassVisualAnimating = false`, `this.isPassAnimating = false`, and optimistic pass IDs.
    - Updated `setPassDirection()`: Checks `lastHandledPassStage` and `lastHandledPassRound` so it never aborts early when entering a new stage or round even if the direction string matches.
    - In `clearBotPassVisualTiles()`: Explicitly sets `this.isBotPassVisualAnimating = false`.
    - In `handlePrimaryAction()`: Added `return;` inside `if (this.isPassingPhase())` block after `submitPassWaitingTiles()` to prevent fall-through.
    - In `submitPassWaitingTiles()`: If `botPassVisualTiles.length === 0` or if `isBotPassVisualAnimating` is set when human player submits, calls `this.clearBotPassVisualTiles()` and sets `isBotPassVisualAnimating = false` to guarantee human submission proceeds.
  - `component.ts`:
    - Cleared `this.rawInstructionPanelState = undefined;` and `this.instructionPanelOverlay.set(undefined);` immediately on vote selection (`stop-confirm` and `pass`), removing popup lag/flashing.
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `src/app/module/business/game/phaser/component.ts`
  - `docs/ai/WORK_LOG.md`
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed.
  - No existing code deleted.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-30] Dynamic Tile Pick & Discard Animation Speeds by Bot Level

- **Agent**: Antigravity
- **Task**: Configure pick and discard tile animation speeds dynamically according to the game's Bot Level (`EASY`, `NORMAL`, `FAST`).
- **Details**:
  - `EASY`: 1000 ms (1.0 second, slow and relaxed).
  - `NORMAL`: 650 ms (medium, smooth speed).
  - `FAST`: 400 ms (snappy, default speed).
- **Implementation**:
  - `component.ts`: Emits `table:bot-level` event from Angular `gameState.game_botlvl_id()` to Phaser both at initial scene start and whenever the bot level updates.
  - `scene.ts`:
    - Listens to `table:bot-level` and calculates `animationDuration` (1000ms, 650ms, or 400ms).
    - Uses `this.animationDuration` dynamically in `pickAnimationDurationForSeat(seat)` and `snapTileToDiscard(runtime, ...)`.
- **Files Modified**:
  - `src/app/module/business/game/phaser/component.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed.
  - No existing code deleted.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-30] Fix Charleston Pass Button Click Routing During Tile Passing

- **Agent**: Antigravity
- **Task**: Fix issue where clicking the PASS button during Charleston tile passes (e.g. First Across) did not submit the pass action to Phaser.
- **Root Cause**:
  - `onInstructionPanelClick()` had an unconditional `if (action === "pass")` check that called `publishCharlestoneSecondRoundVote(true)`.
  - Because the instruction panel PASS button uses action `"pass"`, all regular tile passing clicks were being intercepted as 2nd round Charleston votes instead of routing to `instruction-panel:primary-action`.
- **Implementation**:
  - In `src/app/module/business/game/phaser/component.ts`, imported `GameCharlestoneStageEnum` and updated `onInstructionPanelClick()` to only route `action === "pass"` to `publishCharlestoneSecondRoundVote(true)` when `gameState.play_pass_stage() === GameCharlestoneStageEnum.SECOND_DECISION`.
  - In all normal pass rounds (`FIRST`, `SECOND`, `COURTESY`), clicking PASS now properly emits `instruction-panel:primary-action` to Phaser to execute `submitPassWaitingTiles()`.
- **Files Modified**:
  - `src/app/module/business/game/phaser/component.ts`
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed.
  - No existing code deleted.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-29] Bottom Seat Pick Tile Premature Rack Placement & Duplicate Flight Fix

- **Agent**: Antigravity
- **Task**: Fix bottom seat picked tile appearing prematurely in the rack and prevent duplicate animations when multiple `rack:set` events fire during flight.
- **Root Cause**:
  - `pendingLocalPickRuntime` was acting as both the animation trigger in `setRack()` and the alpha guard in `layoutRackTiles()`.
  - When retained to guard alpha, a subsequent `rack:set` event arriving mid-flight re-triggered `if (this.pendingLocalPickRuntime)` and launched a second flight animation for the same tile.
- **Implementation**:
  - Separated concerns: `this.pendingLocalPickRuntime` is cleared immediately when the flight tween begins to guarantee `animateWallTileToSeat()` is only invoked once.
  - Introduced `this.animatingPickTileId` which remains active throughout the flight until `onComplete` (and fallback safety timer).
  - Both `layoutRackTiles()` and `reconcileRackTiles()` use `this.animatingPickTileId` to keep `runtime.image.alpha = 0` during flight.
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed.
  - No existing code deleted.
  - TypeScript compilation check (`tsc -p tsconfig.app.json --noEmit`) verified with 0 errors.

---

## [2026-10-29] Debug Mode All Seat Hand Tiles Display & WebSocket Sync

- **Agent**: Antigravity
- **Task**: In debug mode (`environment.DEBUG === true`), show concealed rack hand tiles for all opponent seats (`top`, `left`, `right`) above each seat's exposure area in smaller size for bot inspection.
- **Details**:
  - Connected WebSocket `subscribeDebug` (listening on `game.publish.debug`) and `publishGetDebugState` (emitting `game.subscribe.debug.state`).
  - Added computed signal `all_seat_rack_hands` in `GameState` that extracts 13-14 concealed hand tiles for each seat in correct order, falling back to development payload.
  - Added Angular effect in `PhaserComponent` to emit `debug:opponent-hands` event to Phaser.
  - Implemented `renderDebugOpponentHands` and `layoutDebugOpponentHandTiles` in `PhaserScene`:
    - Renders smaller tiles (70% size of regular exposure tiles).
    - Positioned in the space between the table border and exposure for `top`, `left`, and `right` seats.
    - Leaves bottom seat completely unchanged.
    - Added proper lifecycle cleanup on shutdown and resize.
- **Files Modified**:
  - `src/app/module/business/game/state/state.ts`
  - `src/app/module/business/game/phaser/component.ts`
  - `src/app/module/business/game/phaser/scenes/scene.ts`
  - `todo/phase-play-after-before-plan-debug-hand-tiles.md`
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed across all changes.
  - No existing code deleted.
  - Simple syntax and clear English comments.
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-10-28] Post-Charleston Tile Overlap & Exposure Isolation Fix

- **Agent**: Antigravity
- **Task**: Fix tiles overlapping each other on the rack after discarding the first tile or declaring exposures (e.g. 1 Crak overlapping 3 Dot, exposed 1 Craks overlapping rack tiles).
- **Root Causes**:
  - `setTablePhase()` blindly set `zone = "rack"` and made visible all tiles with `zone === "pass"`, including tiles that were passed away to opponents during Charleston.
  - `reconcileRackTiles()` checked `zone !== "rack"` and restored exposed tiles back onto the rack because `isTileInAnyExposure()` only checked confirmed server melds, not pending local builds (`activeExposureBuildTileIds`).
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `setTablePhase()`: Destroys sprites of tiles that were passed away (`!validRackIds.has(id)`), only reviving kept tiles.
    - Updated `reconcileRackTiles()`: Explicitly skips tiles in active exposure or pending exposure builds (`isExposed || existingRuntime.zone === "exposure"`), preventing exposed tiles from being pulled back onto the rack.
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed.
  - No existing code deleted.
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-10-28] Charleston Courtesy Pass & Post-Charleston Rack Tile Gap Fix

- **Agent**: Antigravity
- **Task**: Fix empty gap(s) on the bottom seat rack occurring during the Charleston Courtesy Pass and after all Charleston rounds complete into the "Discard a tile" phase.
- **Root Causes**:
  - Tiles staged for passing had `zone = "pass"`, `visible = false`, and `scaleX = 0`.
  - When the server confirmed these tiles in the player's hand, `reconcileRackTiles()` only revived tiles with `zone === "exposure"`, skipping tiles with `zone === "pass"`.
  - `layoutRackTiles()` skipped any runtime with `zone === "pass"`, while placing subsequent tiles according to `this.rackOrder`, resulting in physical 1-tile gaps.
  - `setTablePhase()` did not restore lingering pass-zone tiles when leaving `PASSING` into `PLAYING`.
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `reconcileRackTiles()`: Unconditionally resets `zone = "rack"`, kills tweens, resets `scale = 1`, `visible = true`, and `interactive = true` for all server-confirmed rack tiles.
    - Updated `setTablePhase()`: When leaving `PASSING`, restores any lingering pass tiles back to rack zone and calls `layoutRackTiles(true)`.
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed across all changes.
  - No existing code deleted.
  - Simple syntax and concise English comments (max 2-3 lines).
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-10-28] Charleston Courtesy Pass Rack Tile Sync & Redirection Fix

- **Agent**: Antigravity
- **Task**: Fix 2 missing tiles on the Phaser rack after Charleston Courtesy Pass across with 2 tiles. Ensure the rack tile order strictly follows the order received from the server API response.
- **Root Causes**:
  - `rack:order` listener ignored incoming server order updates due to strict `shouldApply` gating (`!hasAppliedInitialRackOrder || isExplicitSortRequested`).
  - `newRackOrder` dropped newly received tiles because it strictly filtered `this.rackOrder.includes(id)`.
  - In `commitBotPassVisualTilesToRacks`, `3 - passWaitingTileIds.length` redirected 1 tile away from the bottom rack on a 2-tile pass because courtesy pass does not steal or redirect tiles.
  - `animateBotTransferToWaitingArea` hardcoded 3 tile transfers instead of matching the courtesy pass tile count.
- **Files Modified**:
  - `src/app/module/business/game/phaser/scenes/scene.ts`:
    - Updated `rack:order` event listener to apply when `isServerOrderChanged`, taking all valid rack tiles from server `order`.
    - Updated `reconcileRackTiles` to include newly arrived tiles into `rackOrder` and synchronize `this.rackOrder` with incoming API tiles.
    - Updated `animateBotTransferToWaitingArea` to use `count = isCourtesy ? this.passWaitingTileIds.length : 3`.
    - Updated `commitBotPassVisualTilesToRacks` to use `bottomTilesToRedirect = isCourtesy ? 0 : 3 - this.passWaitingTileIds.length`.
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` pattern strictly followed across all changes.
  - No existing code deleted.
  - Simple syntax and concise English comments (max 2-3 lines).
  - TypeScript compilation check (`tsc --noEmit`) verified with 0 errors.

---

## [2026-10-21] Mahjong Button Click Error Feedback & Error Sound

- **Agent**: Antigravity
- **Task**: Upgrade Mahjong button click event to handle failed Mahjong declaration (when not a winning hand / no response) by disabling during evaluation, shaking/wiggling the button upon failure to indicate completion and re-enabling, and playing `public/assets/sounds/error_01.wav` directly from its path.
- **Files Modified**:
  - `src/app/module/business/game/phaser/component.ts`: Added `mahjongButtonProcessing` and `mahjongButtonShaking` signals, evaluation timeout tracking (~1.2s), failure handler with HTML5 `Audio` playback of `'assets/sounds/error_01.wav'`, and timer cleanups.
  - `src/app/module/business/game/phaser/template.html`: Bound `[class.instruction-panel__button--shake]`, updated `backgroundColor`, `aria-disabled`, and click handler to respect processing state.
  - `src/app/module/business/game/phaser/style.scss`: Added `.instruction-panel__button--shake` and `@keyframes mahjongButtonShake` for tactile wiggle animation.
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` strict pattern adhered to across all modified files.
  - No existing code deleted.
  - Angular build completed with exit code 0.

## [2026-10-21] Charleston Pass Round Tile Disappearance Animation

- **Agent**: Antigravity
- **Task**: Implement Fade & Sink disappearance animation when tiles reach the seat rack during the Charleston pass round.
- **Files Modified**:
  - `src/app/module/business/game/phaser/animation.ts` (`animatePassWaitingTilesIntoSeatRack`): Tile travels to the rack target at full visibility (`alpha: 1`), then smoothly disappears with a fade and sink into the rack (`scale: 0.45`, `alpha: 0`).
  - `src/app/module/business/game/phaser/scenes/scene.ts` (`commitBotPassVisualTilesToRacks`): Opponent visual pass tiles travel to their destination racks at full visibility (`alpha: 1`), then smoothly disappear with a fade and sink animation (`scale: 0.42`, `alpha: 0`).
- **Invariants Upheld**:
  - `OLDCODE` / `NEWCODE` strict pattern adhered to in all modified files.
  - No existing code deleted.
  - Zero TypeScript compilation errors (`tsc --noEmit` verified).

---

## [2026-10-20] Full Project Audit & Knowledge Base Generation

- **Agent**: Antigravity
- **Task**: Perform a complete, read-only source-code audit of the Mahjfit repository and establish an authoritative, source-code-grounded AI Development Knowledge Base.
- **Scope Inspected**:
  - Application entry points & configuration: `package.json`, `angular.json`, `tsconfig.json`, `src/main.ts`, `src/app/app.config.ts`, `src/app/app.service.ts`, `src/app/app.state.ts`.
  - Routing architecture: `src/app/area/route.ts`, `src/app/area/open/registry.ts`, `src/app/area/guard.ts`.
  - Core game subsystem:
    - Route & component: `src/app/module/business/game/route.ts`, `component.ts`, `provider.ts`, `service.ts`, `const.ts`, `template.html`.
    - Reactive state: `src/app/module/business/game/state/state.ts`.
    - Phaser scene & managers: `src/app/module/business/game/phaser/component.ts`, `scenes/scene.ts`, `layout/ui.ts`, `layout/game.ts`, `layout/device.ts`, `animation.ts`, `sound.ts`, `const.ts`.
  - Assets & Audio: `public/assets/game/tiles/`, `public/assets/sounds/` (`tiles.json`, `effects.json`).
  - Styling & Theme: `src/tailwind.css`, `src/theme/`, `.agents/style-typography.md`.
  - Testing Infrastructure: `claim-queue.spec.ts`, `app.spec.ts`, `vitest` config.
  - Client Notes: `todo/points.txt`.
- **Documents Generated**:
  - `docs/ai/PROJECT_OVERVIEW.md`
  - `docs/ai/ARCHITECTURE.md`
  - `docs/ai/CODING_RULES.md`
  - `docs/ai/SYSTEM_INVARIANTS.md`
  - `docs/ai/FEATURE_MAP.md`
  - `docs/ai/DECISIONS.md`
  - `docs/ai/KNOWN_ISSUES.md`
  - `docs/ai/REGRESSION_TESTS.md`
  - `docs/ai/AI_TASK_WORKFLOW.md`
  - `docs/ai/WORK_LOG.md`
  - Updated `.agents/AGENTS.md` and root `AGENTS.md`
- **Confirmed Regressions / Gaps Discovered**:
  1. `claim-queue.spec.ts` failure: Timing targets in `const.ts` were updated to 320/340/320ms (`total = 980ms`), which violates the 900ms assertion threshold in `claim-queue.spec.ts`.
  2. `GameState.publishDeclareDead` is a stub with an unfulfilled TODO for backend SDK support.
  3. Low unit test coverage (only 5 spec files across the entire workspace).
- **Limitations**:
  - Backend NestJS server repositories (`api-sdk` implementation internals and live WebSocket server) are outside this workspace; contracts were verified through installed `@bfw/api-sdk` bundle types and client payloads.
  - Per mandatory user rule, `todo/Frontend Development.txt` was strictly excluded from inspection.
- **Verification**:
  - Read-only audit performed. No existing application source files or configuration files were modified. Existing uncommitted working tree changes were completely preserved.

---

## [2026-10-20] Independent Knowledge-Base Validation Corrections

- **Agent**: Antigravity
- **Task**: Apply targeted corrections identified during the independent validation audit across the `docs/ai/` knowledge base. Verify findings against current source code, tests, and configuration without modifying application source, tests, or build manifests.
- **Documents Corrected**:
  - `docs/ai/KNOWN_ISSUES.md`:
    - Updated `DEF-001` detailing two distinct failure modes in `claim-queue.spec.ts` (assertion threshold exceeded at 980ms vs 900ms; sequential timer advancement 100ms short).
    - Added `DEF-004` documenting ignored `targetRackId` parameter in `GameState.publishMoveTilesToExposurePanel` (hardcoded to `personal_seat_rack_first_rack_id()`).
    - Added `DEF-005` documenting latent inverted Joker sort in unreferenced client fallback methods `sortRackByRank` and `sortRackBySuit`.
  - `docs/ai/REGRESSION_TESTS.md`:
    - Detailed `claim-queue.spec.ts` failure mechanics and updated table.
    - Added `TEST-SUITE-5: phaser-lifecycle-teardown.spec.ts` clearly designated as **PROPOSED**.
    - Updated Vitest command prefix (`export PATH="/usr/local/bin:$PATH"`).
  - `docs/ai/ARCHITECTURE.md`:
    - Added Section 6 detailing Angular + Phaser Integration Boundaries:
      - 6.1 Angular Zone Management (`NgZone.runOutsideAngular` for Phaser 60fps loop; selective `this.zone.run()` for Angular events and router navigation).
      - 6.2 Angular Dependency Injection & `runInInjectionContext` in `PhaserScene` instantiation.
      - 6.3 Dual-Channel Communication Architecture (`TableSceneCallbacks` constructor injection for UI overlay layout vs `this.game.events` EventEmitter for gameplay state).
      - 6.4 Sequential Presentation Queue & Reconciliation Pipeline (`deferClaimVisualUpdate`, `coalesceDeferredQueue`).
  - `docs/ai/FEATURE_MAP.md`:
    - Documented deferred discard flow during `GameTurnStageEnum.NEED_EXPOSURE` (`pendingDiscardTileId`, `processPendingClaimTile`).
    - Documented sequential visual queue pipeline and the ignored `targetRackId` parameter discrepancy in `publishMoveTilesToExposurePanel`.
    - Documented `publishOderPersonalRackTiles` with explicit note preserving exact source symbol spelling `[sic - typo in state.ts]`.
  - `docs/ai/SYSTEM_INVARIANTS.md`:
    - `INV-006`: Separated verified active server-authoritative sorting flow (`publishOderPersonalRackTiles` -> `hand_order`) from latent, unreferenced client fallback sorting methods.
    - `INV-010`: Clarified that `selectTileAtlas` unconditionally loads the 2x atlas while dynamic 1x selection is commented out/inactive. Reclassified confidence status accordingly.
  - `docs/ai/PROJECT_OVERVIEW.md`:
    - Clarified Vitest package range (`^4.0.8`) vs locally resolved version (`v4.1.11`).
    - Documented standalone loading of `assets/sounds/joker_exchange.mp3`.
    - Added comparison table explaining exact differences between `npm run start.web`, `npm run dev.web`, and `npm run dev`.
- **Test Verification Result**:
  - Executed: `export PATH="/usr/local/bin:$PATH" && npx vitest run src/app/module/business/game/phaser/claim-queue.spec.ts`
  - Results: 5 tests, 3 passed, 2 failed. Neither test was altered, masked, or falsely reported as passing.
- **Invariants Upheld**:
  - Application source code and tests untouched.
  - Uncommitted working tree modifications strictly preserved.
  - `todo/Frontend Development.txt` strictly excluded from inspection.

---

## [2026-10-21] Fix: PICK Button Not Enabled During Player's Active Turn

- **Agent**: Antigravity
- **Problem**: When a player reached their active turn with `turn_stage: 1 (NEED_PICK)` during the playing phase, the UI displayed "Pick a tile", but the PICK button remained disabled in gray (`#9eb5c1`).
- **Root Cause**:
  1. `GamePhaserComponent` emitted the server-authoritative `wall:set-pick-mode` event based on `this.gameState.canPickTile()`, but `PhaserScene` did not have a listener for `wall:set-pick-mode`.
  2. `PhaserScene.canPickFromWall()` was using a legacy mock heuristic: `rackCount + apiExposedCount < 14`. Whenever the bottom player had melds exposed (e.g. 7 tiles from a Pung and a Kong), `rackCount + apiExposedCount` evaluated to 14 or higher (and `this.rackOrder` still retained tiles that had been exposed), causing `canPickFromWall()` to return `false` and disabling the PICK button.
- **Solution**:
  1. Added `canPick` property to `PhaserState` (defaulting to `false`).
  2. Added getter and setter for `canPick` in `PhaserScene`.
  3. Added `this.game.events.on("wall:set-pick-mode")` in `PhaserScene.create()` to update `this.canPick`, `this.updateInstructionText()`, and `this.updatePassButtonState()`.
  4. Added cleanup for `wall:set-pick-mode` on scene `SHUTDOWN`.
  5. Updated `PhaserScene.canPickFromWall()` to return the server-authoritative `this.canPick` for personal turns (INV-001).
  6. Emitted the initial `wall:set-pick-mode` and `rack:set-discard-mode` synchronously in `GamePhaserComponent` upon `table:ready`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - Server-authoritative gameplay state enforced (INV-001).
  - `todo/Frontend Development.txt` excluded.

---

## [2026-10-21] Fix: Preserving Local Rack Order During Joker Exchange & Scoping Server Rack Order

- **Agent**: Antigravity
- **Problem**: When a player swapped a Joker with an exposed tile, the rack order was automatically scrambled or reset, losing the player's manual tile placement.
- **Root Cause**:
  1. In `PhaserScene`, the `rack:order` event listener indiscriminately reorganized `this.rackOrder` on any server `hand_order` change (such as on Picks and Joker exchanges), resetting custom manual tile positions.
  2. During a local Joker exchange, the server response arrived with the Joker appended at the end or in default server order, which caused `rack:order` to overwrite Phaser's in-place swap.
  3. If `reconcileRackTiles` processed incoming tiles before or after the exchange, any new Joker was appended to the end of `this.rackOrder` instead of staying at the vacated natural tile's slot.
- **Solution**:
  1. Added `isExplicitSortRequested` and `hasAppliedInitialRackOrder` flags in `PhaserScene`.
  2. Modified `rack:order` event listener to only forcibly reorganize `this.rackOrder` on initial game deal or when the user explicitly triggers a sort via UI (`onSortRequested`), ignoring hand modifications like Picks and Joker Swaps.
  3. Added `pendingLocalJokerSwap` in `executeJokerSwap` to track the exact `rackIndex` and swap in-place immediately in `this.rackOrder`.
  4. Updated `reconcileRackTiles` and `handleJokerExchange` to preserve and place the incoming Joker at `pendingLocalJokerSwap.rackIndex`.
  5. Synchronized `this.lastServerOrder = this.rackOrder.join(',')` post-swap to maintain clean state.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit` (clean 0 exit code).

---

## [2026-10-26] Fix: Tile Exposure vs Discard State Guard & Cleanup

- **Agent**: Antigravity
- **Problem**: When double-clicking or dragging a tile (such as 9 Crack) during a player's normal turn (`NEED_DISCARD`), the tile went to the bottom exposure tray instead of discarding.
- **Root Cause**:
  1. `this.exposureBuildAsset` lingered in Phaser memory from a previous reversed/abandoned call because neither `table:turn_stage`, `reversePendingCall()`, nor `returnExposureTileToRack()` cleaned it up when leaving exposure stage.
  2. `canAddTileToBottomExposure()` did not check `turnStage === NEED_EXPOSURE` and only verified `exposureBuildAsset` and asset matching.
  3. Double-click handler prioritizes exposure addition before discard, causing the rack tile to be routed into the exposure tray.
- **Solution**:
  1. Added turn stage guard in `canAddTileToBottomExposure()` requiring `GameTurnStageEnum.NEED_EXPOSURE` before allowing any rack tile into exposure.
  2. Cleaned up `exposureBuildAsset` and `activeExposureBuildTileIds` in `table:turn_stage` handler whenever transitioning out of `NEED_EXPOSURE`.
  3. Cleaned up `exposureBuildAsset` and filtered `activeExposureBuildTileIds` in `reversePendingCall()`.
  4. Reset `exposureBuildAsset = undefined` in `returnExposureTileToRack()` when no exposure tiles or build tile IDs remain.
  5. Cleared `exposureBuildAsset = undefined` upon confirming exposure in `handleHtmlMahjongAction()`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit` (clean 0 exit code).




---

## [2026-12-09] Refactor: Remove Duplicate createGame from Game State

- **Agent**: Claude Code
- **Problem**: Game creation existed in two places: `BMGameState.createGame()` and `BMNewGameState.createGame()`.
- **Root Cause**: Game creation moved to the New Game page, but the old method was left behind. Its only caller in `BMGameComponent.ngOnInit()` was unreachable (empty `gkeyid` already redirects to `/new-game`). The old method also sent the fixed user id `65` as owner, dealer and current turn.
- **Solution**:
  1. Commented out the unreachable `else` branch in `game/component.ts`.
  2. Commented out `BMGameState.createGame()` (line by line with `//`, because it contains inner `/* */` comments) and its unused imports (`GameAllowJoinEnum`, `GameCreateInputDto`, `jwtDecode`).
  3. Updated FEAT-001 in `FEATURE_MAP.md`.
- **Plan**: `todo/phase-1-after-before-plan-remove-duplicate-create-game.md`. Follow-up: `todo/phase-2-after-before-plan-retire-created-game-cookie.md`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.

---

## [2026-12-09] Refactor: Retire createdGame Cookie (Part A)

- **Agent**: Claude Code
- **Problem**: `BMGameState.createdGame` (cookie `cre_game`) is no longer written after `createGame()` moved to `new-game/state.ts`, but 3 places still read it as a backup game key. Old cookies in users' browsers could point to an old game.
- **Solution**:
  1. Removed the `createdGame()?.keyid` backup from `startGame()` and from both key reads in `resyncGameStateFromServer()`. The game key now comes from `game_keyid()` / the URL only.
  2. `onActivate()` deletes the old cookie once with `clearCreatedGame()`, after `whenReady()`. Calling it directly in `onActivate()` does nothing, because `onActivate()` runs before persisted signals are loaded.
- **Plan**: `todo/phase-2-after-before-plan-retire-created-game-cookie.md`. Part B (remove the signal, enum value and `clearCreatedGame()` calls) is planned for a later release.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.

---

## [2026-12-09] Fix: Game Errors Redirect to /404 Instead of Home

- **Agent**: Claude Code
- **Problem**: When a game could not start (e.g. WebSocket connect failed), the player landed on `/404`.
- **Root Cause**: `navigate(['/home'])` was hard-coded, but home renders at `/` (`SLUG_BM_HOME = ''`). There is no `/home` url, so the `**` route sent the player to `/404`.
- **Solution**: Replaced `['/home']` with `BMHomeRoute.absolutePathArr()` in:
  1. `game/component.ts` → `ngOnInit()` start-failed branch.
  2. `game/state/state.ts` → `startGame()` "No game found" response check and the `catch` block.
  - `game/phaser/component.ts` → `onExitGame()` already used `BMHomeRoute.absolutePathArr()`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit -p tsconfig.app.json` (clean 0 exit code).

---

## [2026-12-09] Refactor: Retire createdGame Cookie (Part B)

- **Agent**: Claude Code
- **Problem**: After Part A, the `createdGame` signal (cookie `cre_game`) was no longer read anywhere. It only existed to be cleared.
- **Solution**:
  1. Commented out the `createdGame` signal, `validateCreatedGame()`, `setCreatedGame()` and `clearCreatedGame()` in `game/state/state.ts`.
  2. Commented out the one-time cookie cleanup in `onActivate()` (added in Part A).
  3. Commented out both `clearCreatedGame()` calls in `startGame()`.
  4. Removed `GameCreateOutputDto` from the import.
  5. Commented out `CREATED_GAME` in `game/enum.ts`.
  6. Removed `createdGame` from FEAT-001 state dependencies in `FEATURE_MAP.md`.
- **Note**: Part B was done in the same release as Part A (user decision). Old `cre_game` cookies already in users' browsers are no longer deleted by the app; they are unused and harmless.
- **Plan**: `todo/phase-2-after-before-plan-retire-created-game-cookie.md`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit -p tsconfig.app.json` (clean 0 exit code).

---

## [2026-12-09] Fix: Pass Close Buttons Linger After Charleston Pass

- **Agent**: Claude Code
- **Problem**: After clicking PASS in Charleston, the red × close buttons stayed in the pass waiting area for ~0.7–1.3 s while the tiles moved to the target rack.
- **Root Cause**:
  1. The visible × is the HTML overlay (`tile-close-btn` in `phaser/template.html`), fed by `publishTileCloseButtonsOverlay()`. The Phaser buttons are only alpha 0.001 position trackers.
  2. `submitPassWaitingTiles()` destroyed the Phaser buttons but did not call `publishTileCloseButtonsOverlay()`, so Angular kept the old overlay list.
  3. The overlay was only cleared later by `applyPassWaitingResult()` → `resize()` → `updateExposureCloseButtonsState()`, after the pass animation or the safety timer.
  4. The `onCloseButtonRemoved` callback (which publishes the overlay) is never called by `flow.ts` `applyPassWaitingResult()`.
- **Solution**: Call `publishTileCloseButtonsOverlay()` in `submitPassWaitingTiles()` right after the close buttons are destroyed (`phaser/scenes/scene.ts`).
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit -p tsconfig.app.json` (clean 0 exit code).

---

## [2026-12-09] Fix: Discard & Exposure Scroll Works Only Outside the Panel

- **Agent**: Claude Code
- **Problem**: On mobile / Retina screens, scrolling on the discard area or an exposure panel did nothing; scrolling outside the panel (top-left side) scrolled it.
- **Root Cause**: The camera is zoomed by the device pixel ratio and layout rects are in CSS pixels, but the scroll handlers used `pointer.x / pointer.y` (canvas pixels = CSS × dpr). On dpr 3 a touch was tested at 3× its position. Drag scroll also moved dpr× faster than the finger.
- **Solution**: Added `toWorldPoint()` (`cameras.main.getWorldPoint`) in `scene.ts` `create()` and used CSS-pixel `point.x / point.y` in the `wheel`, `pointerdown` and `pointermove` scroll handlers. Old handlers commented out line by line with `//` (they contain inner `/* */` comments).
- **Plan**: `todo/phase-play-after-before-plan-scroll-hit-area-device-pixel-ratio-fix.md`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit -p tsconfig.app.json` (clean 0 exit code).

---

## [2026-12-09] Feature: Mah Jongg Confetti on Whole Table, in Waves, From Top or Bottom

- **Agent**: Claude Code
- **Problem**: Confetti only showed inside the Mah Jongg result card (clipped by `overflow: hidden`, positions based on the window) and played one short burst. Hiding/showing the summary replayed it, and the list was never cleared.
- **Solution**:
  1. Moved confetti from `.discard-area-result-card` to a new full-table layer `.table-confetti-layer` (`pointer-events: none`, z-index 1100) in `phaser/template.html`.
  2. `setMahjongWinPopup()` now calls `playMahjongConfetti()`: `MAHJONG_CONFETTI_WAVES` waves, `MAHJONG_CONFETTI_WAVE_GAP_MS` apart, sized from the game table (host element).
  3. New const `MAHJONG_CONFETTI_ORIGIN` in `phaser/const.ts`: `'top'` (default) = rain; `'bottom'` = rain + side bursts from bottom corners (new `mahjongConfettiBurst` keyframes in `style.scss`).
  4. New `MahjongConfettiPiece` type in `scenes/type.ts`.
  5. Confetti list is cleared after the last wave (`mahjongConfettiTimer`), on a new win / popup close, and on destroy. One wave only with "reduce motion".
- **Plan**: `todo/phase-play-after-before-plan-mahjong-confetti-full-table-waves.md`.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `npx tsc --noEmit -p tsconfig.app.json` and `ng build --configuration development` (both clean).

---

## [2026-12-10] Feature: Open Area Header Slots (Start / Center / End) via CDK Portal

- **Agent**: Claude Code
- **Problem**: Inner pages (e.g. Profile) could not replace the header's hamburger / logo on mobile, so they drew their own back arrow + title row inside the page.
- **Solution**:
  1. New `open/enum.ts` (`OpenAreaLayoutStateRuntimeEnum`: `SLOT_HEADER_START|CENTER|END`), `open/type.ts`, `open/directive.ts` (`[openAreaLayout][cdkPortal]`), the same pattern as `area/auth`.
  2. `open/state.ts`: 3 slot signals + `get/set/clear/clearAll`. `clear()` only resets if the slot still holds that portal.
  3. `open/template.html`: the 3 header columns render through one `#HeaderSlot` template; the old markup moved verbatim into `DEF_SLOT_HEADER_*` fallbacks.
  4. `OPEN_AREA_UI` in `open/const.ts` (`mdAndDown`, `lgAndUp`, `mdAndDownWide`), named like `BreakpointObserverService`. A page portal shows on `mdAndDown` only; `lgAndUp` keeps the default. Pages never check the screen size.
  5. Profile: back button + section title registered in START / CENTER while a section is open; in-page title row hidden on `mdAndDown` then.
- **Note**: the layout also serves the protected area (`/account`), so Profile gets the slots.
- **Invariants Upheld**:
  - Edited in place without `OLDCODE` / `NEWCODE` markers (user preference for this work).
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `ng build --configuration development` (clean); Tailwind generated `tw:lg:hidden`, `tw:max-lg:hidden`, `tw:max-lg:flex-3`.

---

## [2026-12-10] Feature: Shared Header Slot for All Open / Protected Inner Pages

- **Agent**: Claude Code
- **Solution**:
  1. New `src/app/area/open/header-slot/` (`<open-header-slot-component [title] [backUrl]>`): registers an iOS-style back chevron (`arrow_back_ios_new`, flipped in RTL) in START and the i18n title in CENTER.
  2. Back = exact url set by each page via required `[backUrl]`, never browser history (history looped between Profile and its sections). Profile section → `/account/profile`; Profile, Rule Book, New Game → Dashboard; Dashboard and the open placeholder pages → Home.
  3. Used by FAQ, How to Play, Contact Us, Premium Plan, Rule Book, Privacy Policy, Terms of Service, Cookie Policy, New Game, Dashboard (title = route nav label `GL.MODULE.*`) and Profile (header title on every profile page: section label or `GL.MODULE.ONBOARDING.MY_PROFILE`; `backUrl` = `/profile` only while a section is open). Placeholder page `<h1>`s now use the same `GL.MODULE.*` i18n keys. In-page titles get `OPEN_AREA_UI.lgAndUp`. Dashboard: back button only (`title` optional), logo + welcome `<h1>` stay. Every page title is an `<h1>`.
- **Invariants Upheld**:
  - Edited in place without `OLDCODE` / `NEWCODE` markers (user preference for this work).
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `ng build --configuration development` (clean, no warnings).

---

## [2026-12-10] Feature: User Game Preferences (Default on Sign In + Profile Section)

- **Agent**: Claude Code
- **Task**: Every user needs a `UserGamePreferences` row (`tilest_id` 1, `auto_pick` / `sound_off` null by default) and a profile page to edit it.
- **Solution**:
  1. New `src/app/module/business/user-game-preferences/service.ts` (root `BMUserGamePreferencesService`): `checkAndCreate(userId)` finds the user's row (`u_id`, `deleted` null) and creates the default one if missing.
  2. `signin/service.ts`: new `ensureAfterSignin(userId)`, awaited in `stepFinish()` before the redirect. It waits (max 10s) for `ctxp.state.privilegeToken()` because `setPrivilegeKeyid()` switches the role asynchronously, then calls `checkAndCreate()`. Errors are logged only; sign in never fails on it. Not done at sign up: the user has no session there.
  3. New profile section `profile/game-preference/` (`/account/profile/game-preference`, `UPDATE` action), same pattern as `profile/account`: view card + update form with `ui-input-form-component`. `tilest_id` = SELECT (`option_loader` → `TileStyleFind`, `active` / `deleted` null, `Map<id, title>`), `auto_pick` / `sound_off` = FLAG. The record loader also calls `checkAndCreate()`, covering users who stay signed in and never pass through sign in.
  4. Registered in `ProtectedAreaRegistry` + `BM_PROFILE_SECTION_KEY.GAME_PREFERENCE`; i18n in the 6 profile module files and `GL.MODULE.ONBOARDING.PROFILE_GAME_PREFERENCE(_HINT)` in `src/lang/i18n`; `npm run sync.i18n` run.
- **Risks**:
  - Find-then-create is not atomic; a unique key on `u_id` in the API would prevent duplicate rows.
  - A stale privilege token left from an old session lets the wait pass early; the call then fails and is only logged.
- **Invariants Upheld**:
  - Additions only, no existing code removed; new code without `OLDCODE` / `NEWCODE` markers (user preference).
  - `todo/Frontend Development.txt` strictly excluded.
  - Validated with `tsc -p tsconfig.app.json --noEmit` (no errors in changed files) and `ng build --configuration development` (clean). Not yet tested against the live API.

---

## [2026-12-10] New Game Uses the User's Tile Style

- **Agent**: Claude Code
- **Solution**: `BMUserGamePreferencesService.checkAndCreate()` now returns the row (`id`, `tilest_id`). `BMNewGameState.createGame()` calls it and sends `preference.tilest_id`; the hidden field's `1` stays as the fallback when the load fails (logged only).
- **Verification**: `tsc -p tsconfig.app.json --noEmit` (no errors in changed files), `ng build --configuration development` (clean). `new-game/component.spec.ts` already fails before this change (5/5, `No provider found for _OpenAreaLayoutState` from the header slot), so it could not verify this.

---

## [2026-12-10] Game Preferences: Create on Sign In Only

- **Agent**: Claude Code
- **Decision (user)**: `checkAndCreate()` is for sign in only (a temporary workaround for current backend limits). Every other place only reads.
- **Solution**: `BMUserGamePreferencesService` gets `find(userId)`; `checkAndCreate()` uses it and returns `boolean` again. New Game uses `find()` (field default `1` on no row / error). The profile section's record loader no longer creates a row; it only reads (no row → empty view, no Update link). Supersedes the "loader calls checkAndCreate" and "new game calls checkAndCreate" notes in the two entries above.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` (no errors in changed files), `ng build --configuration development` (clean).

---

## [2026-12-11] Dashboard: Lobby Design (Step 1, Mock Data)

- **Agent**: Claude Code
- **Task**: Design the `/account` dashboard as a game lobby (reference: an external Mah Jongg lobby, functional only): top row with a Start New Game box and a points box (no welcome, the header already shows the user), active games with player search + card select, live game tiles and an Ask to join popup.
- **Solution**: `dashboard/template.html` rebuilt with Tailwind only (style.scss stays empty). New `dashboard/type.ts` (`BMDashboardGameType`). `BMDashboardState` holds `selectedGame` and a temporary `mockGames` list (12 games). `BMDashboardService` holds `speedOption` (EASY/NORMAL/FAST, same icons as new-game) and `onGameOpen` (opens `join-dialog/` via MatDialog, same as the CRUD view dialog: scroll lock, Esc, backdrop, focus trap built in) and `onAskToJoin` (empty). New `BM_DASHBOARD.*` keys in 6 languages.
- **Step 2 (pending)**: replace `mockGames` with live data, wire search + card select (game rules, ui-input if it becomes a form), points value and Ask to join.
- **Verification**: `ng build --configuration debug` (clean), IDE diagnostics clean. Not yet checked in the browser.

---

## [2026-12-19] FAQ Page

- **Agent**: Claude Code
- **Task**: Build `/faq` (`module/business/faq`) with dynamic data from the API's faq category and faq.
- **Solution**: `BMFaqState` loads once with `faqCategory.find` and the nested `fr_faqs` (no second request). Categories and questions with `deleted`/`active` set are dropped (null = live, same as dashboard rule filter); categories with no live question are hidden. Page = hero, category chips (filter, not scroll), one-open-at-a-time accordion (CSS grid 0fr/1fr in `style.scss`), loading/empty/error states, Contact Us CTA. Answers are rendered as plain text. New `BM_FAQ.*` keys in 6 languages.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` and `ng build --configuration debug` clean. Not yet checked in the browser; anonymous API access to faq/faqCategory unverified.

---

## [2026-12-19] Privacy Policy Page

- **Agent**: Claude Code
- **Task**: Build the static `/privacy-policy` page (`module/business/privacy-policy`).
- **Solution**: Own MahjFit-specific text (11 sections), kept in `const.ts` as a typed list (`type.ts`) and rendered by one `@for` in `template.html`. Same look as the FAQ page: brand-strip hero, sticky table of contents (card on phone), section cards, Contact Us CTA. English only, no service/state. `BM_PRIVACY_POLICY_LAST_UPDATED` must be changed with the text.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` and `ng build --configuration debug` clean. Not yet checked in the browser. Legal wording needs owner/legal review.

---

## [2026-12-19] Terms of Service + Cookie Policy Pages

- **Agent**: Claude Code
- **Task**: Same static legal page as Privacy Policy for `module/business/terms-of-service` and `module/business/cookie-policy`.
- **Solution**: Each module has its own `type.ts`, `const.ts` (text list + `LAST_UPDATED`) and the same template/component pattern as `privacy-policy` (hero, contents, section cards, Contact CTA). Terms: 11 sections. Cookie: 7 sections, no analytics/ads claimed (none found in the app; Firebase is push only). Routes, slugs and nav untouched.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` and `ng build --configuration debug` clean. Not checked in the browser. Legal wording needs owner/legal review.

---

## [2026-12-19] Cookie Consent Banner

- **Agent**: Claude Code
- **Task**: Show a cookie notice with an Accept all button on the website.
- **Solution**: New `base/cookie-consent` (component, service, state, enum, const, style, i18n in 6 languages), mounted once in `app.template.html` / `app.component.ts`. Two buttons: Accept all and Deny, plus a link to `/cookie-policy`. The choice (`all` / `essential`) is saved in local storage (persisted signal, no scope) so it shows once per browser; it waits for `ready()` to avoid a flash. Web only (`PlatformService.isWeb`), not in the native apps. `CookieConsentState.optionalAllowed` is for future analytics; nothing reads it yet because the app uses no optional cookies. Cookie Policy text got one line about the banner.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` and `ng build --configuration debug` clean. Not checked in the browser.

---

## [2026-12-22] Legal Pages Static Text, Footer Newsletter Form, Cookie Banner Buttons

- **Agent**: Claude Code
- **Task**: (1) Move the text of cookie-policy, privacy-policy and terms-of-service into plain HTML and remove the unused code. (2) Make the footer newsletter use the standard form structure. (3) Replace the Deny button in the cookie banner.
- **Solution**:
  - **Legal pages**: the contents list, section cards and "Last updated" date are written directly in each `template.html` (no `@for`). `const.ts` keeps only `*_STATE_STORE_KEY`; `service.ts` keeps `contactUrl` and `goTo()`. The unused section types are gone, `type.ts` stays as `export {};` for the standard module structure. All `OLDCODE`/`NEWCODE` markers in these three modules were removed on request (clean code, git has the history). The "Last updated" date is now changed by hand in the template.
  - **Footer newsletter** (`area/open`): `OpenAreaLayoutState` holds `NEWSLETTER_FIELD_OBJ` (email: required, email, max 128), the signal form, `newsletterIsSaving` and `newsletterReset()`, and initializes `Lead`. `OpenAreaLayoutService.subscribe()` marks the form touched (errors show on click), checks it, creates the Lead (subject `Newsletter`) and notifies. The footer uses `ui-input-form-component` instead of a raw `<input>`; the button is disabled only while saving, so a click on an empty or wrong email shows the validation error. Old `subscribeEmail`/`subscribeSaving`/regex code removed. Texts moved to new i18n bundle `app.area.open` (`OPEN_AREA.NEWSLETTER.*`, 6 languages); `OPEN_AREA_I18N_KEY` added.
  - **Cookie banner**: the Deny button is now "Essential only" (`BASE_COOKIE_CONSENT.ESSENTIAL_ONLY`, replaces `DENY` in 6 languages); banner text and the Cookie Policy "Your choices" line updated to match. Logic unchanged (`essentialOnly()` already existed). This supersedes the "Accept all and Deny" wording in the Cookie Consent Banner entry above.
  - `npm run sync.i18n` re-run, so `public/i18n-runtime/` and `registry.json` are updated.
- **Verification**: `tsc -p tsconfig.app.json --noEmit` clean; `ngc --noEmit` shows only an unrelated `DecimalPipe` warning in the dashboard join dialog. Not checked in the browser (footer form height/alignment on phone and desktop still to check). The non-English translations were written by the agent and need a native review.

---

## [2026-12-24] Server Clock (`servertime` header) for Session Expiry

- **Agent**: Claude Code
- **Task**: Judge session expiry by the server clock, not the device clock, across backend, SDK and frontend. Plan: `docs/server-time-header-v1-mahjfit.md` (port of the parent plan `docs/server-time-header-v1.md`).
- **Root Cause**: `ContextProfileState.localContextAuthenticated` compared the token `exp` with `Date.now()`, and the four cookie-expiry setters wrote `exp` straight into the cookie. A wrong device clock made a valid session read as expired (or the reverse). Since `dceda75`, `AreaGuard.CanMatchUnauthenticated` also **revokes** such a session on the server when a signin/signup/password page opens.
- **Solution**:
  - **Backend** (`api.mahjfit.com`, `libs/library-app`): new `servertime` response header (epoch ms) set last in `ReqResClsService.applyResponseHeaders()` on every response, including errors; key in `conf.private.ts` / `ConfService.headerKeyServerTime`; added to `REQRESCLS_EXPOSED_HEADERS`.
  - **SDK** (`apiclient.mahjfit.com-`): `BfwApiSdkDefaultResponseHeaders.SERVER_TIME`, `BfwApiSdkResponse.getResHeaderServerTime(): number | undefined`; type key `csrftoken` fixed to `csrft`; JSDoc `BfwApiSdk.server` → `serverStore`; `manual.md` §8.10 updated; `trial.mjs` prints it. Not added to the server store.
  - **Frontend**: `ContextProfileState` gets runtime-only `_serverTime` + `_serverTimeOffset` (gap, updated only when it moves ≥ 1 s), `getServerTimeNow()` and private `getDeviceTimeAsPerServerTime()`; expiry check uses server time; the four cookie expiries are converted to device time; `AppService` after-response interceptor feeds `setServerTime()`; `debugState` lists both. New SDK installed with `npm run bfw`.
  - `OLDCODE`/`NEWCODE` markers waived for this task by the user (replaced lines removed; Before/After kept in the plan).
- **Files Modified**: backend `libs/library-app/src/conf/{conf.private.ts,conf.service.ts}`, `libs/library-app/src/req-res-cls/{const.ts,service.ts}`; SDK `src/core/utility/{headers.ts,response.ts,types.ts}`, `manual.md`, `trial.mjs`, `bfw-api-sdk-1.0.0.tgz`; frontend `libs/src/context-profile/state.ts`, `src/app/app.service.ts`, `bfw-api-sdk-1.0.0.tgz`.
- **Verification**:
  - Live backend (watch mode restarted on the edit): GraphQL (401) and REST responses carry `servertime: <ms>` and `Access-Control-Expose-Headers: reqresid,csrft,servertime,ctxs,hostauthorization`.
  - SDK `tsc` clean, `npm run build` + `npm pack` ok; built `getResHeaderServerTime()` tested on valid, mixed-case, missing, non-numeric and zero values.
  - Frontend `npm run build.debug` clean (0 errors; 4 pre-existing NG8113 unused-import warnings).
  - `trial.mjs` not run: its `baseUrl` points at `localhost:20147/20152` (parent template ports), the Mahjfit API is on 20178.
- **Remaining Risks**: browser checks still to do (plan verification 4, 4a, 5, 6: clock ahead stays signed in and no `signOut` on the signin page; clock behind gives correct cookie expiry; normal signin/signout; host-token 401 reload).

---

## [2026-12-28] How to Play: close gaps against the client PDF guide

- **Agent**: Claude Code
- **Task**: Add what `docs/MahjFit - How to Play Guide.pdf` has and the `how-to-play` page lacked.
- **Implementation** (`src/app/module/business/how-to-play/`):
  - Added: checklist before declaring Mah Jongg, joker exchange with a concealed hand, card-reading tip, Exchange turn step, calling-a-discard diagram, joker allowed/not-allowed examples, common dead-hand reasons, closing message.
  - All 8 flower and 8 joker tiles shown. Quint example changed from flowers to 2 Dot (8 flowers exist, so a flower quint needs no joker).
  - Hero eyebrow no longer says "Official NMJL Guide". All six `i18n/*.json` updated, then `npm run sync.i18n`.
- **Verification**: `ng build --configuration development` passes; desktop and 390px screenshots in English. Arabic RTL, dark mode and translation wording not checked.
- **Open**: other "NMJL" wording remains on the page; confirm with the client.

---

## [2026-12-28] Signup page: laptop photo and features cards on the left panel

- **Agent**: Claude Code
- **Task**: Match the client mockup for the signup left panel.
- **Implementation**: `signup/template.html` overlays a photo card (gameboard clipped onto the laptop screen) and a features card on the existing banner; old block kept as `OLDCODE`. Added `PREBOARDING_SIGNUP.FEATURES` to all six `i18n/*.json`, then `npm run sync.i18n`. New images in `public/assets/signup/`.
- **Verification**: `ng build --configuration development` passes; 1440x900 screenshot in English. Other sizes, dark mode, Arabic RTL and translation wording not checked.
- **Update**: the client's composed photo `public/assets/signup/laptop-gameboard.webp` replaced the preview image and CSS overlay (kept as `OLDCODE`).
- **Update**: the background banner was removed from the signup left panel; the photo now sits at the top with the features below it on white.

---

## [2026-12-28] Signin page: video on the left panel

- **Agent**: Claude Code
- **Implementation**: `signin/template.html` shows `public/assets/signin/animation-video.mp4` (copy of `docs/animation_video.mp4`) with a poster frame, muted and looping; old image kept as `OLDCODE`.

---

## [2026-12-28] Signup page: left panel restyle

- **Agent**: Claude Code
- **Implementation**: `signup/template.html` left panel now has no background of its own, so the page gradient spans both sides (rejected: dark navy, pink-lavender, medium blue, off-white), headline, framed photo, two feature cards and a beta banner. Same photo and i18n keys; the dark-blue sheet is kept as `OLDCODE`.
- **Verification**: dev server screenshots in English at 1280x720, 1440x900 and 1920x1080; panel is hidden at 1024 wide. Dark mode, Arabic RTL and other languages not checked.
- **Update**: added a fading fuchsia divider on the right edge of the signup left panel.
- **Update (current)**: the client wants the same laptop photo covering the whole left panel with the copy overlaid; the framed-photo layout and divider are kept as `OLDCODE`.

---

## [2026-12-28] Home page: "More Ways to Play" photo

- **Agent**: Claude Code
- **Implementation**: `home/template.html` shows `public/assets/home/couple-on-laptop-{800,1152}.webp` (from `docs/couple_on_laptop.png`); old image kept as `OLDCODE`.

---

## [2026-12-28] Signin page: lavender animation

- **Agent**: Claude Code
- **Implementation**: `signin/template.html` plays `public/assets/signin/animation-lavender.mp4` (copy of `docs/Signin__Animation_lavender.mp4`) with a new poster; old video tag kept as `OLDCODE`.
- **Open**: the clip has an "iStock by Getty Images" watermark. Do not release until a licensed copy replaces it.
- **Update (current)**: the signin video is now `public/assets/signin/mahjong-video.mp4` (from `docs/mahjong_video.mp4`, no watermark), so the watermark warning above no longer applies; the unused watermarked copy was removed from `public/`.

---

## [2026-12-29] Production-only strict CSP and SSR host list

- **Agent**: Claude Code
- **Implementation**: `production` and `ssr` builds use the hand-written `src/index.production.html`; `src/index.html` is for local and staging only, so HTML changes needed everywhere go in both files. `server.ts` accepts only `mahjfit.com` and `www.mahjfit.com` in production. Production API/WS are `api.mahjfit.com` / `ws.mahjfit.com`. Staging SSR builds with `npm run build.ssr.dev`.
- **Verified**: `ssr`, `production` and `ssr.development` builds succeed; host filtering checked on local servers. Not tested in a browser against the live domains.

---

## [2026-12-30] Production deploy switched to SSR

- **Agent**: Claude Code
- **Implementation**: `build.ssr` now also runs `workbox.build.js`. The deploy workflow publishes `dist/bfw-angular-pwa/` to `release/`, and PM2 runs `release/server/server.mjs` on port 20180 instead of serving static files from `www/`. `server.ts` also listens when started by PM2 (`pm_id`) and caches only hashed files for a year.
- **Verified**: `ssr` build and a local server run on Node 24.15.0: `/`, `/faq` and `/how-to-play` were server rendered. A request with host `localhost` returned 400, so any proxy in front must pass the public `Host` header. PM2 and the workflow itself were not run.

---

## [2026-12-31] Captcha (Cloudflare Turnstile) on public forms

- **Agent**: Claude Code
- **Implementation**: new `libs/src/captcha/`; signup, signin (username step), forgot password and contact us send the token; CSP allows `challenges.cloudflare.com`. API repo: new `libs/library-app/src/captcha/` and `@CaptchaProtected()` on five mutations.
- **Verified**: app `npm run build` and API `npm run typecheck` succeed; API captcha service checked with Cloudflare test keys (temporary spec); the widget returns a token in headless Chrome with and without `require-corp`. The forms and the running API were not tested end to end.
- **Verified later the same day**: local browser run against a local API with `CAPTCHA_ENABLED=true` and Cloudflare test keys. Signup, signin, forgot password and contact us pass with a token and are refused without one; `AppSignin` too. Not tested: real keys, a completed signup or contact submit, native apps.
- **Open**: create the Cloudflare widget, set the real keys, deploy the API before the frontend, then set `CAPTCHA_ENABLED=true`.

---

## [2027-01-01] New Year 2027 house ads

- **Agent**: Claude Code
- **Implementation**: seven new `*-newyear-2027.webp` banners in `public/assets/contact-us/` and `public/assets/new-game/`; the Contact Us and New Game templates point to them (alt text updated, old lines kept as `OLDCODE`). The earlier banners are still in place, so reverting after the season only needs the templates.
- **Verified**: images rendered and checked visually at their slot sizes. App not built or run.

---

## [2027-01-01] House ads made clickable

- **Agent**: Claude Code
- **Implementation**: Contact Us banners link to `/signup` (320x50) and `/new-game` (728x90, 300x250). New Game banners call `onAdPlay()`: selects Practice Mode with hand suggestions, scrolls to the form and focuses Start; no game is created. Banner text no longer claims Charleston practice or friend challenges.
- **Verified**: `npm run build` succeeds; a temporary spec confirmed the New Game banner click. Not tried in a real browser.
- **Open**: `new-game/component.spec.ts` fails as committed (no `_OpenAreaLayoutState` provider; with the header stubbed, 5 tests still fail on the user id mock and card label order).

---

## [2027-01-01] SEO titles and descriptions

- **Agent**: Claude Code
- **Implementation**: home title now leads with the tagline ("Train Your Brain. Elevate Your Game. | American Mahjong"); titles/descriptions updated for How to Play, FAQ, Premium Plans (no longer promises features before launch) and Contact Us; fallback tags in both index HTML files match home; `RouteSeoService` derives Twitter tags from Open Graph on every route.
- **Open**: `public/robots.txt` has `Disallow: /`, so crawlers are blocked from the whole site. Left unchanged.

---

## [2027-01-01] Viewport allows pinch zoom

- **Agent**: Claude Code
- **Implementation**: removed `maximum-scale=1.0` and `user-scalable=no` from the viewport tag in `src/index.html` and `src/index.production.html` (PageSpeed accessibility audit). Native apps still block zoom via `zoomEnabled: false` in `capacitor.config.ts`.
- **Verified**: source edit only. Not built or tried on a device.

---

## [2027-01-01] Footer copyright contrast

- **Agent**: Claude Code
- **Implementation**: copyright line in `src/app/area/open/template.html` changed from `on-surface/70` to `on-surface/90` (PageSpeed contrast audit).
- **Verified**: contrast calculated from theme colours, light mode: about 3.3:1 before, 5:1 after. Not built or viewed in a browser.

---

## [2027-01-01] Right-sized hero and footer images

- **Agent**: Claude Code
- **Implementation**: added `bg-hero-section-1024.webp` (44 KB; original 92 KB) with `srcset`/`sizes` on the home hero, and `app-icon-flower-174.webp` (6 KB; original PNG 46 KB) in the open-area footer, now lazy-loaded. Originals kept (PageSpeed image audit).
- **Verified**: both new files viewed. Not built or checked in a browser.

---

## [2027-01-01] Auth pages out of search and sitemap

- **Agent**: Claude Code
- **Implementation**: `robots: RI_PRIVATE_PAGE` on the signin, signup and forgot-password routes, matching the `Disallow: /auth/` in `public/robots.txt`.
- **Verified**: type check clean; a temporary spec showed `getPublicStaticPaths()` no longer lists auth pages and `/auth/signin` is still a public SSR path. Not deployed.

---

## [2027-01-02] Smaller home images for phones

- **Agent**: Claude Code
- **Implementation**: added `bg-hero-section-vertical-700.webp` (44 KB; 900px file 100 KB, from the PNG) and `couple-on-laptop-660.webp` (30 KB; 800px file 48 KB, re-encoded from the 1152 WebP) with `srcset`/`sizes` in `home/template.html` (PageSpeed image audit). Originals kept.
- **Verified**: file sizes only. Not built or checked in a browser.

---

## [2027-01-02] New signin side-panel video

- **Agent**: Claude Code
- **Implementation**: added `public/assets/signin/mahjong-table.mp4` (32 s loop, 1080x1270, with the game's background music in the file; shuffle, walls, deal, Charleston, call, joker exchange, Mahjong, English labels burned in) and `mahjong-table-poster.webp`, rendered with three.js from the game's felt and tile SVGs. The signin template uses them, shows the whole frame (`object-contain`), is muted, and loads the video from 64rem (was 80rem). Older videos kept. The render script is not in the repo.
- **Verified**: rendered frames viewed. Not built or checked in a browser.

---

## [2027-01-02] Third-party CSS loads with the feature that needs it

- **Agent**: Claude Code
- **Implementation**: new `libs/src/web-page/lazy-style` (`LazyStyleService`, spec). Uppy and datetime picker CSS are declared in `third-party-style.ts` beside their fields, loaded by the advance file, datetime and flag components, and removed from the global imports of all themes (PageSpeed unused-CSS audit).
- **Verified**: new spec, type check, and ssr, production and development builds; the upload and date pickers were not checked in a browser.

---

## [2027-01-02] Sharper sign-in video

- **Agent**: Claude Code
- **Implementation**: re-rendered the table animation at 1620x1906 with unlit tile faces from the game SVGs, a wider non-overlapping shuffle with bigger tiles, an inset border on tile backs, step captions removed (only "Mahjong!" kept) (`mahjong-table-v5.mp4`, `mahjong-table-poster-v5.webp`), music copied from `mahjong-table_original.mp4`. The signin template uses them. The render script is still not in the repo.
- **Verified**: all 960 frames decode; sample frames viewed. Not built or checked in a browser.

---

## [2027-01-02] Sign-in video: light background around the board

- **Agent**: Claude Code
- **Implementation**: `mahjong-table-v6.mp4` and `mahjong-table-poster-v6.webp` replace v5 in the signin template; only the area outside the board changed, from dark blue to `#dfd2df`, with the panel background matched.
- **Verified**: all 960 frames decode; a sample frame viewed. Not built or checked in a browser.
