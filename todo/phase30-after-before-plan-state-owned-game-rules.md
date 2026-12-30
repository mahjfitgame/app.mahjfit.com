# Phase 30 — Before / After Plan: State-Owned Game Rules (Single Source of Truth)

## Goal
Align recent features with the project's architecture (`BMGameState` owns derived state via `computed()` signals; `PhaserComponent` is a thin UI bridge) without breaking any existing working features or flows:
1. **Single source of truth for inactive/away alerts (`visibleInactivePlayerAlert` in `state.ts`):** Filter out dead local/target seats in one `computed()` signal instead of duplicating dead checks in `component.ts`.
2. **Single source of truth for seat avatars (`seat_avatars` in `state.ts`):** Compute each seat's `photoUrl` (including `/assets/game/bot-computer.svg` for bots and `ctxp.state` fallback for `bottom`) and `initial` (via `UiInputFileUtility.getInitialsMonogram`) once in `BMGameState`.
3. **Server-first discarder lookup (`resolveDiscardSourceSeat` in `component.ts`):** Keep authoritative `tile.gseat_id` + `play_claim_from_seat()` first, with the dead-seat-aware fallback retained so existing flows never break.

---

## File 1: `src/app/module/business/game/state/state.ts`

### 1A. Import & inject `UiInputFileUtility` + `BOT_COMPUTER_AVATAR_URL`

#### Before
```ts
import { GameWsActionType, ... } from './ws-action-coordinator';
```

#### After
```ts
import { GameWsActionType, ... } from './ws-action-coordinator';
import { UiInputFileUtility } from '@base/ui-input/file/utility';
```

Inside `BMGameState`:
```ts
private readonly fileUtility = inject(UiInputFileUtility);
```

### 1B. Add `visibleInactivePlayerAlert` `computed()` signal (single source of truth)

#### Before
```ts
    // 5-minute inactive player alert & self-removal state
    private readonly _inactivePlayerAlert = signal<GameStatePlayerInactiveAlertOutputDto | null>(null);
    public readonly inactivePlayerAlert = this._inactivePlayerAlert.asReadonly();
```

#### After
```ts
    // 5-minute inactive player alert & self-removal state
    private readonly _inactivePlayerAlert = signal<GameStatePlayerInactiveAlertOutputDto | null>(null);
    public readonly inactivePlayerAlert = this._inactivePlayerAlert.asReadonly();

    public readonly visibleInactivePlayerAlert = computed<GameStatePlayerInactiveAlertOutputDto | null>(() => {
        const alert = this._inactivePlayerAlert();
        if (!alert) return null;
        if (this.play_phase() === GamePhaseEnum.FINISHED) return null;

        const deadStates = this.all_seat_dead_states();
        if (this.personal_seat_rack_first_is_dead() || deadStates.bottom) return null;

        const targetPos = alert.inactive_seat_id != null
            ? this.seat_position_by_gseat_id()(alert.inactive_seat_id)
            : null;
        if (targetPos && deadStates[targetPos]) return null;

        return alert;
    });
```

### 1C. Add `seat_avatars` `computed()` signal in `BMGameState`

#### Before
*(Seat avatar resolution currently lives inside `PhaserComponent.getPlayerAvatar(seat)`.)*

#### After
```ts
    public readonly seat_avatars = computed<Record<TableSeat, { readonly photoUrl?: string; readonly initial: string }>>(() => {
        const seatsObj = this.play_seats();
        const seatUsers = this.seat_users_by_seat_id();
        const seatPosFn = this.seat_position_by_gseat_id();
        const botProfile = this.game_bot_profile() as Record<number, { name?: string }> | undefined;

        const defaultNames: Record<TableSeat, string> = {
            bottom: this.ctxp.state.user_fullname || this.ctxp.state.user_username || 'You',
            right: 'Computer 1',
            top: 'Computer 2',
            left: 'Computer 3',
        };

        const resolveSeat = (seat: TableSeat): { readonly photoUrl?: string; readonly initial: string } => {
            let photoUrl: string | undefined;
            let nameSource = '';
            let isBot = seat !== 'bottom';

            if (seatsObj) {
                for (const [id, s] of Object.entries(seatsObj)) {
                    if (seatPosFn(Number(id)) !== seat) continue;
                    const seatUserEntry = seatUsers[Number(id)];
                    const effectiveUid = s?.u_id ?? seatUserEntry?.u_id;
                    isBot = seat !== 'bottom' && !effectiveUid;

                    const userObj = s?.user || s?.fr_user || seatUserEntry?.user;
                    const rawUrl = userObj?.file_profile_photo_url;
                    if (typeof rawUrl === 'string' && rawUrl.trim().length > 0) {
                        photoUrl = rawUrl.trim();
                    } else if (rawUrl && typeof rawUrl === 'object') {
                        const candidate = rawUrl.thumb || rawUrl.direct || rawUrl.secure;
                        if (typeof candidate === 'string' && candidate.trim().length > 0) {
                            photoUrl = candidate.trim();
                        }
                    }

                    const firstLast = `${userObj?.fname ?? ''} ${userObj?.lname ?? ''}`.trim();
                    nameSource =
                        firstLast ||
                        s?.user_fullname ||
                        s?.fullname ||
                        userObj?.username ||
                        s?.user_username ||
                        s?.username ||
                        botProfile?.[Number(id)]?.name ||
                        '';
                    break;
                }
            }

            if (seat === 'bottom') {
                photoUrl = photoUrl || this.ctxp.state.user_file_profile_photo_url_thumb || undefined;
                nameSource = nameSource || defaultNames.bottom;
            } else if (!photoUrl && isBot) {
                photoUrl = '/assets/game/bot-computer.svg';
            }

            const cleanName = (nameSource || defaultNames[seat])
                .replace(/\s*\((Offline|Dead)\)/gi, '')
                .replace(/^\(?(Bot|Offline)\)?\s*/i, '')
                .trim();

            return {
                photoUrl,
                initial: this.fileUtility.getInitialsMonogram(cleanName) || 'PL',
            };
        };

        return {
            bottom: resolveSeat('bottom'),
            right: resolveSeat('right'),
            top: resolveSeat('top'),
            left: resolveSeat('left'),
        };
    });
```

---

## File 2: `src/app/module/business/game/phaser/component.ts`

### 2A. Simplify `inactivePlayerAlert` `effect()` to read `visibleInactivePlayerAlert()`

#### Before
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

#### After
```ts
    /* prompt connected players when another player has been inactive for 2 minutes */
    effect(() => {
      const alert = this.gameState.visibleInactivePlayerAlert();
      if (!alert) {
        this.activeInactiveAlertSeatId = null;
        return;
      }
      if (this.activeInactiveAlertSeatId === alert.inactive_seat_id) return;
```

### 2B. Simplify `getPlayerAvatar(seat)` to read `this.gameState.seat_avatars()[seat]`

#### Before
```ts
  public getPlayerAvatar(seat: TableSeat): { readonly photoUrl?: string; readonly initial: string } {
    // ... 50+ lines looping over play_seats(), seat_users_by_seat_id(), ctxp.state, fileUtility ...
  }
```

#### After
```ts
  public getPlayerAvatar(seat: TableSeat): { readonly photoUrl?: string; readonly initial: string } {
    return this.gameState.seat_avatars()[seat];
  }
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to verify zero TypeScript / Angular template errors.
2. Run `vitest run src/app/module/business/game/tour/service.spec.ts` to verify tour unit tests pass.
3. Verify in live play:
   - Away/remove popup is still suppressed for dead local/target seats and still opens normally for living seats.
   - All 4 seat avatars (human photo, human 2-letter monogram, and `/assets/game/bot-computer.svg` for bots) render identically.
   - Discard animations continue working across all player/bot combinations.
