# Phase 29 — Before / After Plan: Skip Remove-Player Popup When Local or Target Rack Is Dead

## Goal
1. Do not show the inactive/away remove-player popup to a player whose own rack is dead.
2. Do not show the inactive/away remove-player popup to other players when the away player's rack is dead.

---

## File 1: `src/app/module/business/game/phaser/component.ts`

### 1A. Guard `inactivePlayerAlert` effect

#### Before
```ts
    /* prompt connected players when another player has been inactive for 2 minutes */
    effect(() => {
      const alert = this.gameState.inactivePlayerAlert();
      const isFinished = this.gameState.play_phase() === GamePhaseEnum.FINISHED;
      if (!alert || isFinished) {
        this.activeInactiveAlertSeatId = null;
        return;
      }
      if (this.activeInactiveAlertSeatId === alert.inactive_seat_id) return;
```

#### After
```ts
    /* prompt connected players when another player has been inactive for 2 minutes */
    effect(() => {
      const alert = this.gameState.inactivePlayerAlert();
      const isFinished = this.gameState.play_phase() === GamePhaseEnum.FINISHED;
      const deadStates = this.gameState.all_seat_dead_states();
      const isLocalDead = this.gameState.personal_seat_rack_first_is_dead() || deadStates.bottom;
      const inactivePos = alert?.inactive_seat_id != null
        ? this.gameState.seat_position_by_gseat_id()(alert.inactive_seat_id)
        : null;
      const isTargetDead = Boolean(inactivePos && deadStates[inactivePos]);

      if (!alert || isFinished || isLocalDead || isTargetDead) {
        this.activeInactiveAlertSeatId = null;
        return;
      }
      if (this.activeInactiveAlertSeatId === alert.inactive_seat_id) return;
```

### 1B. Guard `setRemovePlayerPopup(notice)`

#### Before
```ts
  private setRemovePlayerPopup(notice: PlayerAwayNotice | null): void {
    this.removePlayerNotice.set(notice);
    this.clearRemovePlayerPopupTimer();

    if (!notice) return;
```

#### After
```ts
  private setRemovePlayerPopup(notice: PlayerAwayNotice | null): void {
    const deadStates = this.gameState.all_seat_dead_states();
    const isLocalDead = this.gameState.personal_seat_rack_first_is_dead() || deadStates.bottom;
    const isTargetDead = Boolean(notice && deadStates[notice.seat]);
    const effectiveNotice = notice && !isLocalDead && !isTargetDead ? notice : null;

    this.removePlayerNotice.set(effectiveNotice);
    this.clearRemovePlayerPopupTimer();

    if (!effectiveNotice) return;
```

*(Note: in the rest of `setRemovePlayerPopup`, use `effectiveNotice` instead of `notice` so TypeScript narrows it cleanly.)*

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm zero TypeScript / Angular template errors.
2. Verify in multiplayer:
   - When the local player is dead and another player goes away for 2 minutes, no remove-player popup opens on the dead player's screen.
   - When a dead player goes away for 2 minutes, no remove-player popup opens on the other living players' screens.
   - When both the viewer and the away player are alive, the remove-player popup still appears as before.
