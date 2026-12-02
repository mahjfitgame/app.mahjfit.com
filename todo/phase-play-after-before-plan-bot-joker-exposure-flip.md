# Before/After Plan: Bot Joker Exchange Exposure Flip Animation & Queue

## 1. Overview & Goals

When a bot (or remote opponent) exchanges a tile from its hand for an exposed Joker on any seat's exposure:
- Play the Joker exchange sound effect (`playJokerExchange`).
- Do **not** show any toast/badge notifier (`notify.info` removed).
- Show a clear, smooth **targeted flip animation** directly on the target seat's exposure slot (`to_gseat_id`, `to_rack_id`, `exposure_index`) so the user sees the natural tile enter, the exposed Joker flip into the actual natural tile with a brief highlight pulse, and the freed Joker return to the swapper's seat.
- Suppress Phaser's "new exposure slide-in" (`is-new-exposure`) for the swapped natural tile when `play.seats` updates.
- Keep the **real user's bottom-seat Joker swap (`from_seat === "bottom"`) 100% untouched**.
- Never block WebSocket/Angular state updates (`NEED_DISCARD`, `CLAIM`, `FINISHED`), while deferring opponent discard flight and the Claim panel in Phaser until any active opponent Joker flip finishes.

---

## 2. Backend Contract Summary (Already Live)

1. **Step 1 (Pick / Claim):** `WS_GAME_PUBLISH_PLAY` -> `turn_stage: 'NEED_DISCARD'`, `joker_exchanges: []`.
2. **Step 2 (Each Joker Exchange, 1 per event):**
   - `WS_GAME_PUBLISH_PLAY` -> `turn_stage: 'NEED_DISCARD'`.
   - `play.seats[to_gseat_id].racks[to_rack_id].exposures_meld[exposure_index]` is already updated with `from_tile_id` replacing `joker_tile_id`.
   - `play.joker_exchanges` includes the new entry with monotonically increasing `seq`.
3. **Step 3 (Discard or Mah Jongg):**
   - Next `WS_GAME_PUBLISH_PLAY` -> `phase: 'CLAIM'` (discard) or `phase: 'FINISHED'` (Mah Jongg).

---

## 3. Root Causes Addressed

1. **Phantom Replay on `Step 1 (joker_exchanges: [])`:** `component.ts` fell into the `else` fallback (`play_last_joker_exchange()`) whenever `joker_exchanges` was empty `[]`, replaying the previous turn's exchange on the next pick.
2. **Missing Game Reset on `lastSeenJokerSeq`:** Changing/restarting a game (`game_keyid()`) did not reset `lastSeenJokerSeq`, skipping exchanges in subsequent games.
3. **Notifier Still Active:** `this.notify.info(...)` fired on every swap.
4. **Effect Ordering & "New Exposure" Slide Collision:** `joker_exchanges` and `all_seat_exposures` ran in separate `effect()` blocks; `renderExposuresSet()` destroyed `calledOpponentExposureTiles` and flagged `from_tile_id` with `is-new-exposure = true`, sliding it out from `to_seat`'s avatar.
5. **No Targeted Exposure Flip:** `animation.ts` had no flip animation at the target exposure slot, and `scene.ts` had no `to_seat === "bottom"` rect fallback or `naturalTile` fallback when a bot swapped a Joker from the bottom player's exposure.
6. **No Non-Blocking Guard on Discard/Claim:** `handleOpponentDiscard` and `showClaimWindow` did not wait for an active opponent Joker flip, and `updateLatestDiscardVisual` ran before pick/joker delays.

---

## 4. Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/component.ts`

#### Change A: Fix Sequence Tracking, Remove Notifier, and Run Before `exposures:update`

Extract a simple idempotent helper `emitNewJokerExchanges()` and call it from both the `play` effect and synchronously right before `exposures:update`. Reset `lastSeenJokerSeq` and `lastProcessedExchange` when `game_keyid()` changes.

**BEFORE (`component.ts:1093-1153`):**
```typescript
    /* NEWCODE */
    // Process authoritative joker exchanges via play.joker_exchanges and seq pointer
    effect(() => {
      if (!this.phaser || !this.sceneReady()) return;

      const playData = this.gameState.play();
      if (!playData) return;

      const currentSeq = playData.joker_exchange_seq ?? 0;

      // Initial load or reconnect: initialize pointer without triggering animations
      if (this.lastSeenJokerSeq === -1) {
        this.lastSeenJokerSeq = currentSeq;
        return;
      }

      const exchanges: any[] = playData.joker_exchanges || [];

      // If authoritative exchanges array is present
      if (Array.isArray(exchanges) && exchanges.length > 0) {
        const newEntries = exchanges
          .filter((e) => e && typeof e.seq === 'number' && e.seq > this.lastSeenJokerSeq)
          .sort((a, b) => a.seq - b.seq);

        for (const entry of newEntries) {
          const fromSeat = this.gameState.seat_position_by_gseat_id()(entry.from_gseat_id);
          const toSeat = this.gameState.seat_position_by_gseat_id()(entry.to_gseat_id);

          const payload = {
            ...entry,
            from_seat: fromSeat,
            to_seat: toSeat
          };

          this.phaser.events.emit("joker:exchange", payload);

          const seatName = fromSeat === 'bottom' ? 'You' : (fromSeat ? this.getPlayerName(fromSeat) : 'Player');
          this.notify.info(`${seatName} swapped a Joker`);

          this.lastSeenJokerSeq = entry.seq;
        }
      } else {
        // Fallback for legacy state without joker_exchanges
        const exchange = this.gameState.play_last_joker_exchange();
        if (exchange && JSON.stringify(this.lastProcessedExchange) !== JSON.stringify(exchange)) {
          this.lastProcessedExchange = exchange;
          const fromSeat = this.gameState.seat_position_by_gseat_id()(exchange.from_gseat_id);
          const toSeat = this.gameState.seat_position_by_gseat_id()(exchange.to_gseat_id);
          const payload = {
            ...exchange,
            from_seat: fromSeat,
            to_seat: toSeat
          };
          this.phaser.events.emit("joker:exchange", payload);

          const seatName = fromSeat === 'bottom' ? 'You' : (fromSeat ? this.getPlayerName(fromSeat) : 'Player');
          this.notify.info(`${seatName} swapped a Joker`);
        }
      }
    });
    /* NEWCODE */
```

**AFTER (`component.ts`):**
```typescript
    /* OLDCODE
    // Process authoritative joker exchanges via play.joker_exchanges and seq pointer
    effect(() => {
      ...
    });
    OLDCODE */
    /* NEWCODE */
    // Process authoritative joker exchanges via play.joker_exchanges and seq pointer
    effect(() => {
      if (!this.phaser || !this.sceneReady()) return;
      this.gameState.play();
      this.emitNewJokerExchanges();
    });
    /* NEWCODE */
```

#### Change B: Reset `lastSeenJokerSeq` on New Game and Guarantee Order Before `exposures:update`

**BEFORE (`component.ts:1416-1437`):**
```typescript
    effect(() => {
      const gameKey = this.gameState.game_keyid();
      if (gameKey === this.claimPresentationGameKey) return;
      this.claimPresentationGameKey = gameKey;
      this.claimPresentationInitialized = false;
      this.lastResolvedClaimPresentationKey = null;
      this.exposurePresentationInitialized = false;
      this.knownExposurePresentationKeys.clear();
      this.phaser?.events.emit("claim:presentation:reset");
    });

    effect(() => {
      const exposures = this.gameState.all_seat_exposures();
      if (this.phaser && this.sceneReady()) {
        // Keep the claim presentation and its exposure update in the same
        // synchronous path. Independent effects do not guarantee their event
        // order, which allowed a bot exposure to render before its discard.
        const claimPresentationStarted = this.emitResolvedClaimPresentation(exposures);
        this.emitExposureClaimPresentationFallback(exposures, claimPresentationStarted);
        this.phaser.events.emit("exposures:update", exposures);
      }
    });
```

**AFTER (`component.ts`):**
```typescript
    /* OLDCODE
    effect(() => {
      const gameKey = this.gameState.game_keyid();
      if (gameKey === this.claimPresentationGameKey) return;
      this.claimPresentationGameKey = gameKey;
      this.claimPresentationInitialized = false;
      this.lastResolvedClaimPresentationKey = null;
      this.exposurePresentationInitialized = false;
      this.knownExposurePresentationKeys.clear();
      this.phaser?.events.emit("claim:presentation:reset");
    });

    effect(() => {
      const exposures = this.gameState.all_seat_exposures();
      if (this.phaser && this.sceneReady()) {
        // Keep the claim presentation and its exposure update in the same
        // synchronous path. Independent effects do not guarantee their event
        // order, which allowed a bot exposure to render before its discard.
        const claimPresentationStarted = this.emitResolvedClaimPresentation(exposures);
        this.emitExposureClaimPresentationFallback(exposures, claimPresentationStarted);
        this.phaser.events.emit("exposures:update", exposures);
      }
    });
    OLDCODE */
    /* NEWCODE */
    effect(() => {
      const gameKey = this.gameState.game_keyid();
      if (gameKey === this.claimPresentationGameKey) return;
      this.claimPresentationGameKey = gameKey;
      this.claimPresentationInitialized = false;
      this.lastResolvedClaimPresentationKey = null;
      this.exposurePresentationInitialized = false;
      this.knownExposurePresentationKeys.clear();
      this.lastSeenJokerSeq = -1;
      this.lastProcessedExchange = null;
      this.phaser?.events.emit("claim:presentation:reset");
      this.phaser?.events.emit("joker:exchange:reset");
    });

    effect(() => {
      const exposures = this.gameState.all_seat_exposures();
      if (this.phaser && this.sceneReady()) {
        // Emit new joker exchanges before exposures:update so Phaser always
        // suppresses the "new exposure" slide-in and locates the target slot cleanly.
        this.emitNewJokerExchanges();
        const claimPresentationStarted = this.emitResolvedClaimPresentation(exposures);
        this.emitExposureClaimPresentationFallback(exposures, claimPresentationStarted);
        this.phaser.events.emit("exposures:update", exposures);
      }
    });
    /* NEWCODE */
```

#### Change C: Add `emitNewJokerExchanges()` Method in `component.ts`

Add right above `emitResolvedClaimPresentation` in `component.ts`:

```typescript
  /* NEWCODE */
  /**
   * Emits unseen Joker exchange events to Phaser in ascending `seq` order.
   * No toast notifier is shown; Phaser handles sound and exposure flip visuals.
   */
  private emitNewJokerExchanges(): void {
    if (!this.phaser || !this.sceneReady()) return;

    const playData = this.gameState.play() as any;
    if (!playData) return;

    const exchanges: any[] = Array.isArray(playData.joker_exchanges) ? playData.joker_exchanges : [];
    let maxArraySeq = 0;
    for (const item of exchanges) {
      if (item && typeof item.seq === "number" && item.seq > maxArraySeq) {
        maxArraySeq = item.seq;
      }
    }

    const currentSeq = Math.max(playData.joker_exchange_seq ?? 0, maxArraySeq);

    // First hydration or reconnect: record high-watermark without replaying old swaps
    if (this.lastSeenJokerSeq === -1) {
      this.lastSeenJokerSeq = currentSeq;
      this.lastProcessedExchange = playData.last_joker_exchange ?? null;
      return;
    }

    const hasAuthoritativeSchema =
      playData.joker_exchanges !== undefined || playData.joker_exchange_seq !== undefined;

    if (hasAuthoritativeSchema) {
      if (exchanges.length === 0) return;

      const newEntries = exchanges
        .filter((e) => e && typeof e.seq === "number" && e.seq > this.lastSeenJokerSeq)
        .sort((a, b) => a.seq - b.seq);

      for (const entry of newEntries) {
        this.lastSeenJokerSeq = entry.seq;
        this.lastProcessedExchange = playData.last_joker_exchange ?? null;

        const fromSeat = this.gameState.seat_position_by_gseat_id()(entry.from_gseat_id);
        const toSeat = this.gameState.seat_position_by_gseat_id()(entry.to_gseat_id);

        this.phaser.events.emit("joker:exchange", {
          ...entry,
          from_seat: fromSeat,
          to_seat: toSeat,
        });
      }
      return;
    }

    // Legacy fallback only when joker_exchanges/joker_exchange_seq are absent from payload
    const exchange = this.gameState.play_last_joker_exchange();
    if (exchange && JSON.stringify(this.lastProcessedExchange) !== JSON.stringify(exchange)) {
      this.lastProcessedExchange = exchange;
      const fromSeat = this.gameState.seat_position_by_gseat_id()(exchange.from_gseat_id);
      const toSeat = this.gameState.seat_position_by_gseat_id()(exchange.to_gseat_id);

      this.phaser.events.emit("joker:exchange", {
        ...exchange,
        from_seat: fromSeat,
        to_seat: toSeat,
      });
    }
  }
  /* NEWCODE */
```

---

### File 2: `src/app/module/business/game/phaser/animation.ts`

#### Change A: Add Dedicated `animateOpponentJokerExchangeFlip(...)` Method (Keep Existing `animateJokerExchange` Untouched for Real User)

Keep `animateJokerExchange(...)` (`lines 528-598`) **completely unchanged** so the real user's double-tap & drag-and-drop swap behavior is untouched. Add `animateOpponentJokerExchangeFlip(...)` right below it:

**BEFORE (`animation.ts:595-605`):**
```typescript
      ease: "Cubic.easeOut",
      onComplete: checkDone
    });
  }
  /* NEWCODE */

  private centerX(rect: Rect): number {
```

**AFTER (`animation.ts`):**
```typescript
      ease: "Cubic.easeOut",
      onComplete: checkDone
    });
  }
  /* NEWCODE */

  /* NEWCODE */
  /**
   * Animates a bot/opponent Joker exchange directly on the targeted exposure slot:
   * 1. Natural tile flies from the swapper seat to the target exposure slot.
   * 2. Exposed Joker flips edge-on -> swaps texture to natural tile -> flips open with highlight pulse.
   * 3. Freed Joker flies out from that exposure slot back to the swapper seat.
   * Returns a cleanup callback so scene reset/shutdown can cancel tweens safely.
   */
  animateOpponentJokerExchangeFlip(params: {
    slotX: number;
    slotY: number;
    slotWidth: number;
    slotHeight: number;
    slotAngle: number;
    seatX: number;
    seatY: number;
    seatTileWidth: number;
    seatTileHeight: number;
    jokerAtlasKey: string;
    jokerFrameKey: string;
    naturalAtlasKey: string;
    naturalFrameKey: string;
    fastMode?: boolean;
    onSettled: () => void;
  }): () => void {
    const approachMs = params.fastMode ? 150 : 220;
    const flipHalfMs = params.fastMode ? 110 : 170;
    const returnMs = params.fastMode ? 180 : 280;
    const highlightHoldMs = params.fastMode ? 120 : 220;

    let finished = false;
    let holdTimer: Phaser.Time.TimerEvent | undefined;

    const incomingNatural = this.scene.add
      .image(Math.round(params.seatX), Math.round(params.seatY), params.naturalAtlasKey, params.naturalFrameKey)
      .setDisplaySize(params.seatTileWidth, params.seatTileHeight)
      .setAngle(0)
      .setDepth(152);

    const slotTile = this.scene.add
      .image(Math.round(params.slotX), Math.round(params.slotY), params.jokerAtlasKey, params.jokerFrameKey)
      .setDisplaySize(params.slotWidth, params.slotHeight)
      .setAngle(params.slotAngle)
      .setDepth(150);

    const highlight = this.scene.add.graphics().setDepth(151);
    const drawHighlight = (color: number, alpha: number) => {
      if (!highlight.scene) return;
      highlight.clear();
      highlight.lineStyle(3, color, alpha);
      const isRotated = Math.abs(Math.round(params.slotAngle)) === 90;
      const boxW = isRotated ? params.slotHeight : params.slotWidth;
      const boxH = isRotated ? params.slotWidth : params.slotHeight;
      highlight.strokeRoundedRect(
        Math.round(params.slotX - boxW / 2 - 4),
        Math.round(params.slotY - boxH / 2 - 4),
        Math.round(boxW + 8),
        Math.round(boxH + 8),
        5,
      );
    };
    drawHighlight(0xffd700, 0.95);

    let outgoingJoker: Phaser.GameObjects.Image | undefined;

    const cleanup = () => {
      if (holdTimer) {
        holdTimer.remove(false);
        holdTimer = undefined;
      }
      if (incomingNatural.scene) {
        this.scene.tweens.killTweensOf(incomingNatural);
        incomingNatural.destroy();
      }
      if (slotTile.scene) {
        this.scene.tweens.killTweensOf(slotTile);
        slotTile.destroy();
      }
      if (outgoingJoker && outgoingJoker.scene) {
        this.scene.tweens.killTweensOf(outgoingJoker);
        outgoingJoker.destroy();
      }
      if (highlight.scene) {
        this.scene.tweens.killTweensOf(highlight);
        highlight.destroy();
      }
    };

    const completeOnce = () => {
      if (finished) return;
      finished = true;
      cleanup();
      params.onSettled();
    };

    // Step 1: Natural tile flies from swapper seat into target exposure slot
    this.scene.tweens.add({
      targets: incomingNatural,
      x: Math.round(params.slotX),
      y: Math.round(params.slotY),
      displayWidth: params.slotWidth,
      displayHeight: params.slotHeight,
      angle: params.slotAngle,
      duration: approachMs,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (finished) return;
        if (incomingNatural.scene) incomingNatural.destroy();
        if (!slotTile.scene) {
          completeOnce();
          return;
        }

        // Step 2A: Flip exposed Joker edge-on
        this.scene.tweens.add({
          targets: slotTile,
          scaleX: 0,
          duration: flipHalfMs,
          ease: "Sine.easeIn",
          onComplete: () => {
            if (finished || !slotTile.scene) return;

            // Launch freed Joker from target slot back to swapper seat
            outgoingJoker = this.scene.add
              .image(Math.round(params.slotX), Math.round(params.slotY), params.jokerAtlasKey, params.jokerFrameKey)
              .setDisplaySize(params.slotWidth, params.slotHeight)
              .setAngle(params.slotAngle)
              .setDepth(153);

            this.scene.tweens.add({
              targets: outgoingJoker,
              x: Math.round(params.seatX),
              y: Math.round(params.seatY),
              displayWidth: params.seatTileWidth,
              displayHeight: params.seatTileHeight,
              angle: 0,
              duration: returnMs,
              ease: "Cubic.easeOut",
            });

            // Swap slot tile texture to the natural tile & recompute exact scale for its atlas frame
            slotTile.setTexture(params.naturalAtlasKey, params.naturalFrameKey);
            slotTile.setDisplaySize(params.slotWidth, params.slotHeight);
            const targetScaleX = slotTile.scaleX;
            const targetScaleY = slotTile.scaleY;
            slotTile.scaleX = 0;

            drawHighlight(0x11B364, 1);

            // Step 2B: Flip natural tile open with a brief pop
            this.scene.tweens.add({
              targets: slotTile,
              scaleX: targetScaleX * 1.12,
              scaleY: targetScaleY * 1.12,
              duration: flipHalfMs,
              ease: "Sine.easeOut",
              onComplete: () => {
                if (finished || !slotTile.scene) return;
                this.scene.tweens.add({
                  targets: slotTile,
                  scaleX: targetScaleX,
                  scaleY: targetScaleY,
                  duration: 90,
                  ease: "Sine.easeInOut",
                });

                holdTimer = this.scene.time.delayedCall(highlightHoldMs, completeOnce);
              },
            });
          },
        });
      },
    });

    return () => {
      finished = true;
      cleanup();
    };
  }
  /* NEWCODE */

  private centerX(rect: Rect): number {
```

---

### File 3: `src/app/module/business/game/phaser/scenes/scene.ts`

#### Change A: Add Opponent Joker Queue & Cleanup State Properties

**BEFORE (`scene.ts:236-245`):**
```typescript
  /* NEWCODE */
  private readonly calledOpponentExposureTileIds = new Set<number>();
  private activeExposureBuildTileIds: number[] = [];
```

**AFTER (`scene.ts`):**
```typescript
  /* NEWCODE */
  private readonly calledOpponentExposureTileIds = new Set<number>();
  /* NEWCODE */
  private readonly recentExchangeNaturalTileIds = new Set<number>();
  private opponentJokerExchangeQueue: any[] = [];
  private isOpponentJokerExchangeAnimating = false;
  private activeOpponentJokerCleanup?: () => void;
  private opponentJokerPickWaitTimer?: Phaser.Time.TimerEvent;
  private opponentDiscardWaitTimer?: Phaser.Time.TimerEvent;
  private claimWindowWaitTimer?: Phaser.Time.TimerEvent;
  private pendingPostJokerExposures?: { bottom: any[], right: any[], top: any[], left: any[] };
  /* NEWCODE */
  private activeExposureBuildTileIds: number[] = [];
```

#### Change B: Register `joker:exchange:reset` & Clean Up on `SHUTDOWN`

**BEFORE (`scene.ts:1032-1040`):**
```typescript
    this.game.events.on("claim:resolved", this.handleResolvedClaimPresentation, this);
    this.game.events.on("claim:presentation:reset", this.resetClaimPresentation, this);
    this.game.events.on("charleston:state", this.setCharlestonState, this);
    /* NEWCODE */
    this.game.events.on("hint:clear", this.clearHintHighlights, this);
    /* NEWCODE */
    this.game.events.on("joker:exchange", this.handleJokerExchange, this);
```

**AFTER (`scene.ts`):**
```typescript
    this.game.events.on("claim:resolved", this.handleResolvedClaimPresentation, this);
    this.game.events.on("claim:presentation:reset", this.resetClaimPresentation, this);
    this.game.events.on("charleston:state", this.setCharlestonState, this);
    /* NEWCODE */
    this.game.events.on("hint:clear", this.clearHintHighlights, this);
    /* NEWCODE */
    this.game.events.on("joker:exchange", this.handleJokerExchange, this);
    /* NEWCODE */
    this.game.events.on("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
    /* NEWCODE */
```

And in `SHUTDOWN` (`scene.ts:1085-1096`):

**BEFORE (`scene.ts:1085-1096`):**
```typescript
      /* NEWCODE */
      this.game.events.off("joker:exchange", this.handleJokerExchange, this);
      this.game.events.off("opponent:pick", this.handleOpponentPick, this);
      this.game.events.off("mahjong:win", this.showMahjongWinCelebration, this);
      this.game.events.off("claim:resolved", this.handleResolvedClaimPresentation, this);
      this.game.events.off("claim:presentation:reset", this.resetClaimPresentation, this);

      this.resetClaimPresentation();
      this.closeTileCallWindow();
```

**AFTER (`scene.ts`):**
```typescript
      /* NEWCODE */
      this.game.events.off("joker:exchange", this.handleJokerExchange, this);
      /* NEWCODE */
      this.game.events.off("joker:exchange:reset", this.resetOpponentJokerExchangeState, this);
      /* NEWCODE */
      this.game.events.off("opponent:pick", this.handleOpponentPick, this);
      this.game.events.off("mahjong:win", this.showMahjongWinCelebration, this);
      this.game.events.off("claim:resolved", this.handleResolvedClaimPresentation, this);
      this.game.events.off("claim:presentation:reset", this.resetClaimPresentation, this);

      this.resetClaimPresentation();
      /* NEWCODE */
      this.resetOpponentJokerExchangeState();
      /* NEWCODE */
      this.closeTileCallWindow();
```

#### Change C: Defer `exposures:update` While Flipping + Suppress "New Exposure" Slide-In

1) Defer `renderExposuresSet` if an opponent Joker flip is actively animating (`handleExposuresSet` at `scene.ts:5622-5626`):

**BEFORE (`scene.ts:5622-5626`):**
```typescript
  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    this.renderExposuresSet(exposures);
  }
```

**AFTER (`scene.ts`):**
```typescript
  /* OLDCODE
  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    this.renderExposuresSet(exposures);
  }
  OLDCODE */
  /* NEWCODE */
  private handleExposuresSet(exposures: { bottom: any[], right: any[], top: any[], left: any[] }): void {
    this.latestExposures = exposures;
    if (this.deferClaimVisualUpdate({ type: "exposures", payload: exposures })) return;
    if (this.isOpponentJokerExchangeAnimating) {
      this.pendingPostJokerExposures = exposures;
      return;
    }
    this.renderExposuresSet(exposures);
  }
  /* NEWCODE */
```

2) Tag `tile-id` on bottom exposure sprites (`renderExposuresSet` at `scene.ts:5867-5870`):

**BEFORE (`scene.ts:5867-5870`):**
```typescript
        this.removeTileTextureFilter(runtime.image);
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        runtime.image.disableInteractive();
```

**AFTER (`scene.ts`):**
```typescript
        this.removeTileTextureFilter(runtime.image);
        /* OLDCODE
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        OLDCODE */
        /* NEWCODE */
        runtime.image.setData("exposure-asset", meldAsset);
        runtime.image.setData("meld-index", bottomMeldIndex);
        runtime.image.setData("tile-id", Number(tile.tile_id));
        /* NEWCODE */
        runtime.image.disableInteractive();
```

3) Tag `tile-id` on opponent exposure sprites and suppress `is-new-exposure` slide-in for exchanged natural tiles (`renderExposuresSet` at `scene.ts:5991-6008`):

**BEFORE (`scene.ts:5991-6008`):**
```typescript
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey);
          image.setDepth(15).disableInteractive();
          /* OLDCODE
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          OLDCODE */
          /* NEWCODE */
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          /* NEWCODE */

          if (!this.calledOpponentExposureTileIds.has(tile.tile_id)) {
            image.setData("is-new-exposure", true);
            if (discardPos) {
              image.setData("anim-start-pos", discardPos);
            }
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }
```

**AFTER (`scene.ts`):**
```typescript
          const image = this.add.image(-1000, -1000, texture.atlasKey, texture.frameKey);
          image.setDepth(15).disableInteractive();
          /* OLDCODE
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          OLDCODE */
          /* NEWCODE */
          image.setData("exposure-asset", meldAsset || this.gameService.assetBaseName(fullTile as any));
          image.setData("meld-index", opponentMeldIndex);
          image.setData("tile-id", Number(tile.tile_id));

          if (this.recentExchangeNaturalTileIds.has(Number(tile.tile_id))) {
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }
          /* NEWCODE */

          if (!this.calledOpponentExposureTileIds.has(tile.tile_id)) {
            image.setData("is-new-exposure", true);
            if (discardPos) {
              image.setData("anim-start-pos", discardPos);
            }
            this.calledOpponentExposureTileIds.add(tile.tile_id);
          }
```

#### Change D: Wait for Opponent Joker Flip in `showClaimWindow` and `handleOpponentDiscard`

1) In `showClaimWindow` (`scene.ts:5148-5162`):

**BEFORE (`scene.ts:5148-5162`):**
```typescript
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
```

**AFTER (`scene.ts`):**
```typescript
  /* OLDCODE
  private showClaimWindow(tile: any): void {
    if (!tile) return;
    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      setTimeout(() => this.showClaimWindow(tile), 200);
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  OLDCODE */
  /* NEWCODE */
  private showClaimWindow(tile: any): void {
    if (!tile) return;

    if (this.isOpponentJokerExchangeBusy()) {
      this.claimWindowWaitTimer?.remove(false);
      this.claimWindowWaitTimer = this.time.delayedCall(120, () => {
        this.claimWindowWaitTimer = undefined;
        this.showClaimWindow(tile);
      });
      return;
    }

    const texture = this.resolveTileTexture(tile);
    const dataUrl = this.getFrameDataUrl(texture.atlasKey, texture.frameKey);

    if (!dataUrl) {
      this.claimWindowWaitTimer?.remove(false);
      this.claimWindowWaitTimer = this.time.delayedCall(200, () => {
        this.claimWindowWaitTimer = undefined;
        this.showClaimWindow(tile);
      });
      return;
    }

    this.uiLayoutManager.updateClaimWindow(true, dataUrl);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */
```

And inside `hideClaimWindow()` (`scene.ts:5173-5179`), cancel any pending `claimWindowWaitTimer`:

```typescript
  /* NEWCODE */
  private hideClaimWindow(): void {
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.uiLayoutManager.updateClaimWindow(false);
    this.uiLayoutManager.setLatestDiscardTile(undefined);
    if (this.layout && this.graphics) {
      this.drawTable();
    }
  }
  /* NEWCODE */
```

2) In `handleOpponentDiscard` (`scene.ts:9285-9298`): move `updateLatestDiscardVisual` into `processOpponentDiscard` (which already calls `this.updateLatestDiscardVisual(payload.tile)` at `scene.ts:10084`) and wait if `isOpponentJokerExchangeBusy()` is true:

**BEFORE (`scene.ts:9284-9299`):**
```typescript
  // Delay opponent discard flight animation until pick completes, but show visual immediately
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    // Display enlarged visual of opponent's discarded tile immediately at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
```

**AFTER (`scene.ts`):**
```typescript
  /* OLDCODE
  // Delay opponent discard flight animation until pick completes, but show visual immediately
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;
    // Display enlarged visual of opponent's discarded tile immediately at center of buttons
    this.updateLatestDiscardVisual(payload.tile);
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      setTimeout(() => {
        this.processOpponentDiscard(payload);
      }, pickDuration - timeSincePick);
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  OLDCODE */
  /* NEWCODE */
  // Delay opponent discard until both pick animation and any active opponent Joker flip complete
  private handleOpponentDiscard(payload: { seat: TableSeat, tile: GameTileEntityGSDto }): void {
    if (this.deferClaimVisualUpdate({ type: "opponent-discard", payload })) return;

    if (this.isOpponentJokerExchangeBusy()) {
      this.opponentDiscardWaitTimer?.remove(false);
      this.opponentDiscardWaitTimer = this.time.delayedCall(120, () => {
        this.opponentDiscardWaitTimer = undefined;
        this.handleOpponentDiscard(payload);
      });
      return;
    }

    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      this.opponentDiscardWaitTimer?.remove(false);
      this.opponentDiscardWaitTimer = this.time.delayedCall(pickDuration - timeSincePick, () => {
        this.opponentDiscardWaitTimer = undefined;
        this.handleOpponentDiscard(payload);
      });
    } else {
      this.processOpponentDiscard(payload);
    }
  }
  /* NEWCODE */
```

#### Change E: Isolate `from_seat === "bottom"` and Add Opponent Joker Queue & Exposure Flip (`scene.ts:9443`)

Rename the existing `handleJokerExchange(payload)` method to `handleLocalBottomJokerExchange(payload)` **without altering a single line of its local logic**, and add the thin dispatcher `handleJokerExchange(payload)` plus the clean opponent flip helpers:

**BEFORE (`scene.ts:9443-9446`):**
```typescript
  // NEWCODE
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();
```

**AFTER (`scene.ts`):**
```typescript
  /* OLDCODE
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();
    ... (existing local bottom-seat + legacy code moved unchanged into handleLocalBottomJokerExchange) ...
  }
  OLDCODE */
  /* NEWCODE */
  private handleJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    // Keep real user's bottom-seat Joker swap 100% isolated and untouched
    if (payload.from_seat === "bottom") {
      this.handleLocalBottomJokerExchange(payload);
      return;
    }

    this.enqueueOpponentJokerExchange(payload);
  }

  private isOpponentJokerExchangeBusy(): boolean {
    return this.isOpponentJokerExchangeAnimating || this.opponentJokerExchangeQueue.length > 0;
  }

  private resetOpponentJokerExchangeState(): void {
    this.opponentJokerPickWaitTimer?.remove(false);
    this.opponentJokerPickWaitTimer = undefined;
    this.opponentDiscardWaitTimer?.remove(false);
    this.opponentDiscardWaitTimer = undefined;
    this.claimWindowWaitTimer?.remove(false);
    this.claimWindowWaitTimer = undefined;
    this.activeOpponentJokerCleanup?.();
    this.activeOpponentJokerCleanup = undefined;
    this.opponentJokerExchangeQueue = [];
    this.isOpponentJokerExchangeAnimating = false;
    this.pendingPostJokerExposures = undefined;
    this.recentExchangeNaturalTileIds.clear();
  }

  private enqueueOpponentJokerExchange(payload: any): void {
    const numFromTileId = Number(payload.from_tile_id);
    if (Number.isFinite(numFromTileId)) {
      this.recentExchangeNaturalTileIds.add(numFromTileId);
      this.calledOpponentExposureTileIds.add(numFromTileId);
    }

    this.opponentJokerExchangeQueue.push(payload);
    if (!this.isOpponentJokerExchangeAnimating) {
      this.processNextOpponentJokerExchange();
    }
  }

  private processNextOpponentJokerExchange(): void {
    if (this.isOpponentJokerExchangeAnimating) return;
    if (this.opponentJokerExchangeQueue.length === 0) {
      if (this.pendingPostJokerExposures) {
        const pending = this.pendingPostJokerExposures;
        this.pendingPostJokerExposures = undefined;
        this.renderExposuresSet(pending);
      }
      return;
    }

    // Wait briefly if the bot's wall pick animation is still finishing
    const timeSincePick = Date.now() - this.lastOpponentPickTime;
    const pickDuration = this.animationDuration;
    if (timeSincePick < pickDuration) {
      this.opponentJokerPickWaitTimer?.remove(false);
      this.opponentJokerPickWaitTimer = this.time.delayedCall(pickDuration - timeSincePick, () => {
        this.opponentJokerPickWaitTimer = undefined;
        this.processNextOpponentJokerExchange();
      });
      return;
    }

    const payload = this.opponentJokerExchangeQueue.shift();
    if (!payload) return;

    this.playOpponentJokerExchange(payload, this.opponentJokerExchangeQueue.length > 0);
  }

  private findTargetExposureImageForExchange(
    toSeat: TableSeat,
    jokerTileId: number,
    fromTileId: number,
    exposureIndex?: number,
  ): Phaser.GameObjects.Image | undefined {
    const list = toSeat === "bottom"
      ? this.calledBottomExposureTiles
      : this.calledOpponentExposureTiles[toSeat as Exclude<TableSeat, "bottom">];

    if (!list || list.length === 0) return undefined;

    const active = list.filter((img) => img && img.active);

    // 1. Prefer exact Joker tile match (if pre-update exposure sprite is still present)
    const byJoker = active.find((img) => Number(img.getData("joker-tile-id")) === jokerTileId);
    if (byJoker) return byJoker;

    // 2. Otherwise match the newly placed natural tile in the target exposure meld
    const byNaturalInMeld = active.find(
      (img) =>
        Number(img.getData("tile-id")) === fromTileId &&
        (exposureIndex == null || Number(img.getData("meld-index")) === Number(exposureIndex)),
    );
    if (byNaturalInMeld) return byNaturalInMeld;

    return active.find((img) => Number(img.getData("tile-id")) === fromTileId);
  }

  private resolveSafeTileTexture(tileId: number, targetWidth: number, isJokerFallback: boolean): { atlasKey: string; frameKey: string } {
    let tileDto: any = this.allTiles[tileId];
    if (!tileDto && isJokerFallback) {
      tileDto = Object.values(this.allTiles).find((t: any) => t?.id != null && this.isJoker(t.id));
    }

    if (tileDto) {
      let texture = this.gameService.resolve(tileDto, Math.round(targetWidth));
      if (!this.textures.exists(texture.atlasKey) || !this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        texture = this.gameService.resolve(tileDto, 10);
      }
      if (this.textures.exists(texture.atlasKey) && this.textures.get(texture.atlasKey).has(texture.frameKey)) {
        return texture;
      }
    }

    return { atlasKey: "tiles", frameKey: isJokerFallback ? "joker_1.png" : "bam_1.png" };
  }

  private playOpponentJokerExchange(payload: any, fastMode: boolean): void {
    if (!this.layout) return;

    const fromSeat = payload.from_seat as TableSeat | undefined;
    const toSeat = payload.to_seat as TableSeat | undefined;
    const fromTileId = Number(payload.from_tile_id);
    const jokerTileId = Number(payload.joker_tile_id);
    const exposureIndex = payload.exposure_index != null ? Number(payload.exposure_index) : undefined;

    if (!fromSeat || !toSeat) {
      this.processNextOpponentJokerExchange();
      return;
    }

    this.isOpponentJokerExchangeAnimating = true;
    this.soundManager.playJokerExchange();

    const targetImg = this.findTargetExposureImageForExchange(toSeat, jokerTileId, fromTileId, exposureIndex);
    const defaultSize = toSeat === "bottom"
      ? this.calledBottomExposureTileSize()
      : this.calledOpponentExposureTileSize(toSeat as Exclude<TableSeat, "bottom">);
    const defaultAngle = toSeat === "left" ? -90 : toSeat === "right" ? 90 : 0;
    const rect = this.exposureRectForSeat(toSeat);

    const slotX = targetImg ? targetImg.x : rect.x + rect.width / 2;
    const slotY = targetImg ? targetImg.y : rect.y + rect.height / 2;
    const slotWidth = targetImg ? targetImg.displayWidth : defaultSize.width;
    const slotHeight = targetImg ? targetImg.displayHeight : defaultSize.height;
    const slotAngle = targetImg ? targetImg.angle : defaultAngle;

    if (targetImg) {
      targetImg.setAlpha(0);
    }

    const seatPoint = this.pickTargetPointForSeat(fromSeat);
    const seatTileSize = this.passTileDisplaySize(fromSeat);
    const jokerTexture = this.resolveSafeTileTexture(jokerTileId, slotWidth, true);
    const naturalTexture = this.resolveSafeTileTexture(fromTileId, slotWidth, false);

    this.activeOpponentJokerCleanup = this.animationManager.animateOpponentJokerExchangeFlip({
      slotX,
      slotY,
      slotWidth,
      slotHeight,
      slotAngle,
      seatX: seatPoint.x,
      seatY: seatPoint.y,
      seatTileWidth: seatTileSize.width,
      seatTileHeight: seatTileSize.height,
      jokerAtlasKey: jokerTexture.atlasKey,
      jokerFrameKey: jokerTexture.frameKey,
      naturalAtlasKey: naturalTexture.atlasKey,
      naturalFrameKey: naturalTexture.frameKey,
      fastMode,
      onSettled: () => {
        this.activeOpponentJokerCleanup = undefined;
        const hadPendingExposures = Boolean(this.pendingPostJokerExposures);
        this.isOpponentJokerExchangeAnimating = false;
        this.processNextOpponentJokerExchange();
        if (!hadPendingExposures && targetImg && targetImg.active) {
          targetImg.setAlpha(1);
        }
      },
    });
  }

  private handleLocalBottomJokerExchange(payload: any): void {
    if (!payload || !this.layout) return;

    this.soundManager.playJokerExchange();
    /* EXISTING handleJokerExchange BODY CONTINUES UNCHANGED HERE */
  /* NEWCODE */
```

---

## 5. Verification Plan After Implementation

1. Run `npx tsc --noEmit` and `npm test` to confirm zero TypeScript or Vitest regressions.
2. Verify **real user (`bottom`) Joker swap** (both double-tap and drag-and-drop onto bottom & opponent exposures) stays completely unchanged.
3. Verify **bot Joker swap (`right`/`top`/`left`)** targeting:
   - Another bot's exposure (`Player 1 -> Player 3`)
   - Human player's bottom exposure (`Player 1 -> bottom`)
   - Bot's own exposure (`Player 1 -> Player 1`)
   - Confirm: sound plays, **no notifier toast appears**, Joker flips cleanly to the natural tile at the target exposure slot without sliding from `to_seat`'s avatar, and Player 1 discards immediately after.
