# Phase 33 — Before / After Plan: Unified Charleston & Discard Animations

## Goal
Make Charleston pass, bot auto-pass, and discard tile animations smooth, predictable, and non-breakable across all devices (desktop, tablet, mobile portrait/landscape), slow/failed API responses, and multi-browser sync:
1. **Single speed source:** All animations use `this.animationDuration` (configured by bot level).
2. **Discard flight (`Linear`):** Both local and opponent/bot discards use `ease: "Linear"` (100% constant speed, no pause near center), fly unmasked at scene root (`depth: 190`), and are protected by `animatingDiscardTileIds` until `tween.onComplete` docks them into `discardContainer` (no `setTimeout`).
3. **Charleston Pass & Bot Auto-Stage:**
   - **Pass 1:** Bot tiles fly to the waiting area first, then to the target racks.
   - **Pass 2+:** After clicking Pass, staged waiting-area tiles fly to the racks **first**, and **only after** the server advances the round (`setCharlestonState`) do bots' next-round tiles move into the waiting area (preventing back-tiles from reappearing/flashing in the waiting area mid-transition).
   - **Keep `(2027-01-01)` guards:** Keep `setRack()` + `layoutPassWaitingTiles()` + `reconcileRackTiles()` guards so slow API responses and mobile `resize()` never snap passed tiles back to the rack or waiting area.

---

## File 1: `src/app/module/business/game/phaser/animation.ts`

### 1A. `animateDiscardDrop()` (`L82-104`) — default to `"Linear"` constant-speed flight

#### Before
```ts
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut",
    onComplete?: () => void,
    onStop?: () => void
  ): void {
```

#### After
```ts
  /* OLDCODE
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut",
    onComplete?: () => void,
    onStop?: () => void
  ): void {
  OLDCODE */
  /* NEWCODE: constant-speed Linear flight by default so discard tiles never stall near center */
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Linear",
    onComplete?: () => void,
    onStop?: () => void
  ): void {
  /* NEWCODE */
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### 2A. `snapTileToDiscard()` (`L7505`) — use `"Linear"` easing for local discards

#### Before
```ts
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
```

#### After
```ts
  /* OLDCODE
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Cubic.Out"): void {
  OLDCODE */
  /* NEWCODE: constant-speed Linear flight for local discards */
  private snapTileToDiscard(runtime: TileRuntime, duration?: number, ease: string = "Linear"): void {
  /* NEWCODE */
```

---

### 2B. `processOpponentDiscard()` (`L6813-6857`) — protect with `animatingDiscardTileIds`, fly unmasked at `depth: 190` with `"Linear"`, dock on `onComplete`

#### Before
```ts
    this.addDiscardSlot(discardId);
    const discardSlot = this.discardSlotFor(
      this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
      grid,
    );
    const targetX = discardSlot.x;
    const targetY = discardSlot.y;
    const image = this.add
      .image(sourceX, sourceY, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight);


    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", discardId);
    this.discardContainer.add(image);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);

    if (reverseVisual) this.pendingReverseCallVisual = undefined;


    // Flight duration matches the active bot animation speed
    const flightDuration = this.animationDuration;
    this.tweens.add({
      targets: image,
      x: Math.round(targetX),
      y: Math.round(targetY),
      duration: flightDuration,
      ease: "Cubic.Out",
    });
    setTimeout(() => {
      this.scrollToBottomDiscard(true);
      // Once tile is placed into discard area, disappear if no claim window is active 
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }

    }, flightDuration);
```

#### After
```ts
    const numericDiscardId = Number(discardId);
    this.animatingDiscardTileIds.add(numericDiscardId);
    this.addDiscardSlot(discardId);
    const discardSlot = this.discardSlotFor(
      this.discardSlotIndex(discardId, this.opponentDiscardTiles.length),
      grid,
    );
    const targetX = discardSlot.x;
    const targetY = discardSlot.y;
    const image = this.add
      .image(sourceX, sourceY, texture.atlasKey, texture.frameKey)
      .setDisplaySize(grid.tileWidth, grid.tileHeight)
      .setDepth(190);

    this.applyTileTextureFilter(image);
    image.disableInteractive();
    image.setData("discard-id", discardId);
    this.pendingTileCallImage = image;
    this.opponentDiscardTiles.push(image);

    if (reverseVisual) this.pendingReverseCallVisual = undefined;

    const dockOpponentDiscard = () => {
      if (!this.animatingDiscardTileIds.has(numericDiscardId)) return;
      this.animatingDiscardTileIds.delete(numericDiscardId);

      if (!image.active) return;

      if (image.parentContainer !== this.discardContainer) {
        this.discardContainer.add(image);
      }

      const latestGrid = this.discardGrid();
      const latestSlotIdx = this.discardSlotIndex(numericDiscardId, this.opponentDiscardTiles.indexOf(image));
      const latestSlot = this.discardSlotFor(Math.max(0, latestSlotIdx), latestGrid);

      image.setDisplaySize(latestGrid.tileWidth, latestGrid.tileHeight);
      image.setPosition(Math.round(latestSlot.x), Math.round(latestSlot.y));

      const area = this.layout.discardArea;
      const tileTop = latestSlot.y - latestGrid.tileHeight / 2;
      const tileBottom = latestSlot.y + latestGrid.tileHeight / 2;
      image.setVisible(tileTop >= area.y && tileBottom <= area.y + area.height);

      this.scrollToBottomDiscard(true);
      if (!this.uiLayoutManager.isCallOptionAvailable()) {
        this.uiLayoutManager.setLatestDiscardTile(undefined);
      }
    };

    const flightDuration = this.animationDuration;
    const safetyTimer = this.time.delayedCall(flightDuration + 150, () => {
      dockOpponentDiscard();
    });

    this.animationManager.animateDiscardDrop(
      image,
      Math.round(targetX),
      Math.round(targetY),
      flightDuration,
      "Linear",
      () => {
        safetyTimer.remove(false);
        dockOpponentDiscard();
      },
      () => {
        safetyTimer.remove(false);
        this.animatingDiscardTileIds.delete(numericDiscardId);
      },
    );
```

---

### 2C. `layoutOpponentDiscardTiles()` (`L4868-4890`) & `updateDiscardTilePositions()` (`L7330-7345`) — skip in-flight opponent discards

#### Before
```ts
    this.opponentDiscardTiles.forEach((image, index) => {
      if (!image.active) return;

      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      const slot = this.discardSlotFor(
        numericId != null ? this.discardSlotIndex(numericId, index) : index,
        grid,
      );
```

#### After
```ts
    this.opponentDiscardTiles.forEach((image, index) => {
      if (!image.active) return;

      const rawId = image.getData("discard-id");
      const numericId = rawId != null ? Number(rawId) : undefined;
      if (numericId != null && this.animatingDiscardTileIds.has(numericId)) return;

      const slot = this.discardSlotFor(
        numericId != null ? this.discardSlotIndex(numericId, index) : index,
        grid,
      );
```
*(Apply the same `if (numericId != null && this.animatingDiscardTileIds.has(numericId)) return;` guard in both `layoutOpponentDiscardTiles()` and `updateDiscardTilePositions()`.)*

---

### 2D. `submitPassOnce()` (`L8690-8700`) & `setCharlestonState()` (`L7120-7135`) — stage next-round bot pass tiles only after round advances

#### Before (`submitPassOnce()` at `L8695-8701`)
```ts
      this.applyPassWaitingResult(ids);
      this.hasCompletedFirstCharlestonVisualPass = true;
      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
```

#### After (`submitPassOnce()`)
```ts
      this.applyPassWaitingResult(ids);
      this.hasCompletedFirstCharlestonVisualPass = true;
      /* OLDCODE: staging on a blind 260ms timer before setCharlestonState() arrives caused bot tiles to flash/reappear in the waiting area
      this.time.delayedCall(260, () => {
        if (submissionGen !== this.passSubmissionGeneration) return;
        this.tryAutoStageBotPassTilesForCurrentDirection();
      });
      OLDCODE */
```

#### Before (`setCharlestonState()` at `L7120-7133`)
```ts
      // 1-human pass animation already runs in submitPassWaitingTiles()
      if (this.callbacks.isMultiHumanGame?.() && this.botPassVisualTiles.length > 0) {
        didAnimateBotResolve = true;
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
          this.tryAutoStageBotPassTilesForCurrentDirection();
        });
      } else {
        this.clearBotPassVisualTiles();
      }
```

#### After (`setCharlestonState()`)
```ts
      if (this.callbacks.isMultiHumanGame?.() && this.botPassVisualTiles.length > 0) {
        didAnimateBotResolve = true;
        this.animateBotPassVisualsForSubmit(() => {
          this.clearBotPassVisualTiles();
          this.tryAutoStageBotPassTilesForCurrentDirection();
        });
      } else {
        this.clearBotPassVisualTiles();
        /* NEWCODE: in 1-human mode, stage bots' next-round tiles only after the server advances the round */
        if (hadPreviousState && !this.callbacks.isMultiHumanGame?.()) {
          this.time.delayedCall(120, () => {
            this.tryAutoStageBotPassTilesForCurrentDirection();
          });
        }
        /* NEWCODE */
      }
```
*(Note: Ensure `this.passDirection = (state?.direction as PassDirection)` and `this.lastSubmittedPassDestination = undefined` are already updated before the `120ms` delayed call runs — which they are at `L7138-7140`.)*

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero compilation errors.
2. Test on **mobile** (portrait & landscape) and **desktop**:
   - **Discard:** Verify local and bot/opponent discards move at a smooth, constant `Linear` speed from start to finish without pausing near the center.
   - **Charleston Pass 1:** Verify bots' tiles fly to the waiting area first and then to the racks.
   - **Charleston Pass 2+:** Verify waiting-area tiles fly to the racks first, and only after the next round starts do bots' new tiles move into the waiting area (no flashing/reappearing back-tiles).
   - **Slow / Failed API & Multi-browser:** Verify passed/discarded tiles never snap back to the rack or duplicate on a second browser.
