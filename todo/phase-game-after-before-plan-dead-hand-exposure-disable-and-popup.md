# Phase Game: Dead-Hand Popup & Disabled Exposure Panel (Multi-Human)

## Goal
1. Show a popup (`"Dead Hand"` + API `dead_info` message) when the local player's hand becomes dead mid-game (`deadStates.bottom === true` while `play.phase !== FINISHED`), keeping remaining hidden rack tiles hidden.
2. Visually disable and lock the exposure panel (including any Joker tiles) for any seat whose hand is dead (`all_seat_dead_states()[seat] === true`) for all users.

---

## File 1: `src/app/module/business/game/phaser/component.ts`

### Change 1 — Track `hasShownLocalDeadPopup` and show dead-hand popup mid-game (Lines 130 & 1712–1732)

#### Before
```ts
  private lastFinishedRevealKey: string | null = null;
  private lastOpponentHandsRevealKey: string | null = null;
```
*(And inside `all_seat_dead_states` `effect()`:)*
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const deadStates = this.gameState.all_seat_dead_states();
      if (this.phaser && isReady) {
        this.phaser.events.emit("ui:update-dead-states", deadStates);

        if (deadStates.bottom) {
          this.phaser.events.emit("rack:set-discard-mode", false);
          this.phaser.events.emit("wall:set-pick-mode", false);
        }
      }
    });
```

#### After
```ts
  private lastFinishedRevealKey: string | null = null;
  private lastOpponentHandsRevealKey: string | null = null;
  // NEWCODE: prevents repeating the mid-game dead-hand popup on every WS update
  private hasShownLocalDeadPopup = false;
```
*(And inside `all_seat_dead_states` `effect()`:)*
```ts
    effect(() => {
      const isReady = this.sceneReady();
      const deadStates = this.gameState.all_seat_dead_states();
      const isFinished = this.gameState.play_phase() === GamePhaseEnum.FINISHED;
      const deadNote = this.gameState.personal_seat_dead_note();
      if (this.phaser && isReady) {
        this.phaser.events.emit("ui:update-dead-states", deadStates);

        if (deadStates.bottom) {
          this.phaser.events.emit("rack:set-discard-mode", false);
          this.phaser.events.emit("wall:set-pick-mode", false);

          /* NEWCODE: show mid-game dead-hand popup once with API dead_info message */
          if (!isFinished && !this.hasShownLocalDeadPopup) {
            this.hasShownLocalDeadPopup = true;
            const message = deadNote || "Your hand has been declared dead.";
            void this.confirmationDialog.confirm(
              {
                titleKey: "Dead Hand",
                messageKey: message,
                confirmLabelKey: "OK",
                cancelLabelKey: "Close",
                danger: true,
              },
              {
                panelClass: ["game-confirm-dialog"],
              },
            );
          }
        } else {
          this.hasShownLocalDeadPopup = false;
        }
      }
    });
```

---

## File 2: `src/app/module/business/game/phaser/scenes/scene.ts`

### Change 1 — Track `deadSeats` and disable exposure tiles on dead seats (`ui:update-dead-states`, Lines 150 & 1237–1244)

#### Before
```ts
  private lastAnySeatDead: boolean = false;
```
```ts
    this.game.events.on("ui:update-dead-states", (deadStates: Record<string, boolean>) => {
      if (!deadStates) return;
      const isAnyDead = Object.values(deadStates).some((v) => !!v);
      if (isAnyDead && !this.lastAnySeatDead) {
        this.playSfx("dead-hand");
      }
      this.lastAnySeatDead = isAnyDead;
    }, this);
```

#### After
```ts
  private lastAnySeatDead: boolean = false;
  // NEWCODE: tracks dead status per seat to disable exposure tiles & Joker swaps
  private deadSeats: Record<TableSeat, boolean> = {
    bottom: false,
    right: false,
    top: false,
    left: false,
  };
```
```ts
    this.game.events.on("ui:update-dead-states", (deadStates: Record<string, boolean>) => {
      if (!deadStates) return;
      this.deadSeats = {
        bottom: Boolean(deadStates["bottom"]),
        right: Boolean(deadStates["right"]),
        top: Boolean(deadStates["top"]),
        left: Boolean(deadStates["left"]),
      };
      this.applyDeadStateToAllExposures();

      const isAnyDead = Object.values(deadStates).some((v) => !!v);
      if (isAnyDead && !this.lastAnySeatDead) {
        this.playSfx("dead-hand");
      }
      this.lastAnySeatDead = isAnyDead;
    }, this);
```

---

### Change 2 — Disable exposure tiles & Joker interactions for dead seats (Lines 6883, 8974–8982, 9338–9341)

#### Before
```ts
    this.layoutCalledBottomExposureTiles();
```
*(In `setupJokerInteraction`:)*
```ts
  private setupJokerInteraction(image: Phaser.GameObjects.Image, jokerTileId: number, targetSeat: TableSeat): void {
    image.setInteractive({ useHandCursor: true, draggable: false });
    this.input.setDraggable(image, false);

    // Store metadata on the image for drag-and-drop overlap detection
    image.setData("joker-swap-enabled", true);
```
*(In `executeJokerSwap`:)*
```ts
    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;
```

#### After
```ts
    this.layoutCalledBottomExposureTiles();
    /* NEWCODE: keep dead seats' exposure tiles visually disabled after exposure re-layout */
    this.applyDeadStateToAllExposures();
```
*(New helper in `scene.ts`:)*
```ts
  // NEWCODE: dims and disables exposure tiles (including Jokers) for any dead seat
  private applyDeadStateToExposureImages(images: readonly Phaser.GameObjects.Image[], isDead: boolean): void {
    for (const img of images) {
      if (!img || !img.scene) continue;
      if (isDead) {
        img.setAlpha(0.55);
        img.setTint(0x94a3b8);
        img.disableInteractive();
        img.setData("joker-swap-enabled", false);
      } else {
        img.setAlpha(1);
        img.clearTint();
      }
    }
  }

  private applyDeadStateToAllExposures(): void {
    this.applyDeadStateToExposureImages(this.calledBottomExposureTiles, this.deadSeats.bottom);
    for (const seat of ["top", "left", "right"] as const) {
      this.applyDeadStateToExposureImages(this.calledOpponentExposureTiles[seat], this.deadSeats[seat]);
    }
  }
```
*(In `setupJokerInteraction`:)*
```ts
  private setupJokerInteraction(image: Phaser.GameObjects.Image, jokerTileId: number, targetSeat: TableSeat): void {
    /* NEWCODE: do not allow Joker exchange on a dead seat's exposure */
    if (this.deadSeats[targetSeat]) {
      image.setData("joker-swap-enabled", false);
      image.disableInteractive();
      return;
    }
    image.setInteractive({ useHandCursor: true, draggable: false });
```
*(In `executeJokerSwap`:)*
```ts
    const targetJokerTileId = jokerImage.getData("joker-tile-id") as number;
    const targetSeat = jokerImage.getData("joker-seat") as TableSeat;

    if (!targetJokerTileId || !targetSeat) return;
    /* NEWCODE: block Joker exchange if target seat or local seat is dead */
    if (this.deadSeats[targetSeat] || this.deadSeats.bottom) return;
```

---

## Verification
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. Start a 2-human game and trigger a dead hand on one human player while the other is still alive:
   - The dead player sees the `"Dead Hand"` popup with the BFW API `dead_info` message and dismisses it; hidden rack tiles remain hidden.
   - All players see that dead seat's exposure panel dimmed/disabled.
   - Attempting to drag or double-tap a Joker on the dead seat's exposure is blocked.
