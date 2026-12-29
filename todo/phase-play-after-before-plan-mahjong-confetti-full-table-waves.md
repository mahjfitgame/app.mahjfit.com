# Before & After Plan: Mah Jongg Confetti on the Whole Game Table, in Waves, From Top or Bottom

## 1. Problem & Root Cause

### The Problem
When a game is won (Mah Jongg):
1. Confetti only shows **inside** the result popup (the card over the discard area), not on the whole game table.
2. It plays **once** (one burst, under 3 seconds). We want several bursts over a few seconds.

### Why It Happens
1. **Confetti is inside the result card.** In `template.html` the confetti loop sits inside `.discard-area-result-card`.
   That card has `overflow: hidden`, so every piece outside the card is cut off.
2. **Pieces are placed for the whole window, but drawn inside the card.**
   `setMahjongWinPopup()` uses `window.innerWidth / innerHeight` for `left` and fall distance,
   but the pieces are positioned inside the much smaller card. Most of them start outside the card and are never seen.
3. **Only one burst.** One list of 36–88 pieces, 1.3–2.4 s fall + up to 0.45 s delay → all done in ~2.85 s.
   The CSS animation ends with `forwards` (stays hidden) and nothing plays it again.
4. **Tied to the card.** Hiding the summary (eye button) removes the confetti with the card. Showing it again re-creates the card and the confetti **plays again by accident**.
5. **Never cleared.** `mahjongConfetti` is only set, never emptied. Finished (invisible) pieces stay in the page.

### Who Sees It
`setMahjongWinPopup()` runs on every player's screen for any winner (you or a bot / other player).
So confetti already shows for **everyone** when a game is won. This plan keeps that.

---

## 2. Expected Behavior
- When a game is won, confetti covers the **whole game table** (not only the popup), on every player's screen.
- It plays in **waves** for about 5 seconds, then the pieces are removed from the page.
- One constant decides the style:
  - `'top'` (default) → confetti rain falls from the top, in waves.
  - `'bottom'` → the same rain **plus** two side bursts that shoot up from the bottom-left and bottom-right corners.
- Confetti never blocks clicks (Play Again, Exit, eye button still work).
- Hiding / showing the summary does not restart the confetti.
- If the device has "reduce motion" turned on, only one small wave plays.

---

## 3. Files to Modify
1. `src/app/module/business/game/phaser/const.ts` – new confetti constants
2. `src/app/module/business/game/phaser/scenes/type.ts` – new `MahjongConfettiPiece` type
3. `src/app/module/business/game/phaser/component.ts` – build waves, timer, cleanup
4. `src/app/module/business/game/phaser/template.html` – move confetti to a full-table layer
5. `src/app/module/business/game/phaser/style.scss` – full-table layer + side burst animation
6. `docs/ai/WORK_LOG.md`

**Do not touch:** the Phaser scene, the result card content, the wall game popup.

---

## 4. Detailed Before & After Code Snippets

### File 1: `src/app/module/business/game/phaser/const.ts`
**Location**: end of file (after `ZERO_SAFE_AREA`)

#### BEFORE:
```typescript
export const ZERO_SAFE_AREA: SafeAreaInsets = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
};
```

#### AFTER:
```typescript
export const ZERO_SAFE_AREA: SafeAreaInsets = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
};

/* NEWCODE */
// where the mahjong confetti comes from
// 'top'    = rain from the top
// 'bottom' = rain from the top + side bursts from the bottom-left and bottom-right corners
export const MAHJONG_CONFETTI_ORIGIN: 'top' | 'bottom' = 'top';

// how many confetti waves play, and the time between two waves
export const MAHJONG_CONFETTI_WAVES = 4;
export const MAHJONG_CONFETTI_WAVE_GAP_MS = 700;
/* NEWCODE */
```

> To switch to side bursts, change only `'top'` to `'bottom'`.

---

### File 2: `src/app/module/business/game/phaser/scenes/type.ts`
**Location**: right after `MahjongWinCelebration` (around line 35)

#### BEFORE:
```typescript
export interface MahjongWinCelebration {
  readonly winner: TableSeat;
  readonly requestId: number;
  readonly opponentHands?: Record<string, number[]>;
}
```

#### AFTER:
```typescript
export interface MahjongWinCelebration {
  readonly winner: TableSeat;
  readonly requestId: number;
  readonly opponentHands?: Record<string, number[]>;
}

/* NEWCODE */
// one confetti piece on the game table, all values are css strings
export interface MahjongConfettiPiece {
  readonly kind: 'rain' | 'burst';
  readonly left: string;
  readonly top: string;
  readonly width: string;
  readonly height: string;
  readonly background: string;
  readonly fallDuration: string;
  readonly fallDelay: string;
  readonly startRotate: string;
  readonly endRotate: string;
  // rain only: how far the piece falls
  readonly fallDistance: string;
  // burst only: how far the piece flies sideways, up, and then drops
  readonly burstX: string;
  readonly burstY: string;
  readonly burstDrop: string;
}
/* NEWCODE */
```

---

### File 3: `src/app/module/business/game/phaser/component.ts`

#### Change 3A – Imports (around lines 56–78)

##### BEFORE:
```typescript
  MahjongButtonOverlayState,
  MahjongWinCelebration,
  MobileDrawerOverlayState,
```
```typescript
import { COLOR_BLUE, COLOR_FUSHIA, COLOR_GRAY } from "./const";
```

##### AFTER:
```typescript
  MahjongButtonOverlayState,
  MahjongWinCelebration,
  /* NEWCODE */
  MahjongConfettiPiece,
  /* NEWCODE */
  MobileDrawerOverlayState,
```
```typescript
import { COLOR_BLUE, COLOR_FUSHIA, COLOR_GRAY } from "./const";
/* NEWCODE */
import { MAHJONG_CONFETTI_ORIGIN, MAHJONG_CONFETTI_WAVES, MAHJONG_CONFETTI_WAVE_GAP_MS } from "./const";
/* NEWCODE */
```

---

#### Change 3B – Timer field (around line 211)

##### BEFORE:
```typescript
  private joinTablePopupTimer?: number;
  private mahjongWinPopupTimer?: number;
```

##### AFTER:
```typescript
  private joinTablePopupTimer?: number;
  private mahjongWinPopupTimer?: number;
  /* NEWCODE */
  // removes the confetti pieces after the last wave
  private mahjongConfettiTimer?: number;
  /* NEWCODE */
```

---

#### Change 3C – `mahjongConfetti` signal and `setMahjongWinPopup()` (around lines 3903–3966)

##### BEFORE:
```typescript
  readonly mahjongConfetti = signal<any[]>([]);

  private setMahjongWinPopup(result: MahjongWinCelebration | null): void {
    this.mahjongWinResult.set(result);
    this.clearMahjongWinPopupTimer();
    /* NEWCODE */
    if (result) {
      ...
    }
    /* NEWCODE */
    this.setTableOverlayBlocked(result ? "screen" : "none");

    if (!result) {
      /* NEWCODE */
      this.winningOverlayData.set(null);
      /* NEWCODE */
      return;
    }

    ...

    this.phaser?.events.emit("mahjong:win", result);
    void this.haptics.play("pass-submit" as any);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const particleCount = Math.max(36, Math.min(88, Math.round(vw / 13)));
    const colors = ["#f6c542", "#B92A90", "#60a5fa", "#34d399", "#ffffff"];
    const confettiList = [];

    for (let i = 0; i < particleCount; i++) {
      const size = 5 + Math.random() * 5;
      const startX = Math.random() * vw;
      const startY = -(Math.random() * vh * 0.25);
      const startRotate = (Math.random() - 0.5) * 80;
      const endRotate = startRotate + 240 + Math.random() * 300;
      const duration = 1300 + Math.random() * 1100;
      const delay = Math.random() * 450;

      confettiList.push({
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${size}px`,
        height: `${Math.round(size * 0.55)}px`,
        background: colors[i % colors.length],
        fallDuration: `${Math.round(duration)}ms`,
        fallDelay: `${Math.round(delay)}ms`,
        startRotate: `${startRotate}deg`,
        endRotate: `${endRotate}deg`,
        fallDistance: `${vh + 24 - startY}px`
      });
    }

    this.mahjongConfetti.set(confettiList);
  }
```

##### AFTER:
```typescript
  /* OLDCODE
  readonly mahjongConfetti = signal<any[]>([]);
  OLDCODE */
  /* NEWCODE */
  readonly mahjongConfetti = signal<MahjongConfettiPiece[]>([]);
  /* NEWCODE */

  private setMahjongWinPopup(result: MahjongWinCelebration | null): void {
    this.mahjongWinResult.set(result);
    this.clearMahjongWinPopupTimer();
    /* NEWCODE */
    // stop old confetti, a new win starts it again below
    this.clearMahjongConfetti();
    /* NEWCODE */
    /* NEWCODE */
    if (result) {
      ...
    }
    /* NEWCODE */
    this.setTableOverlayBlocked(result ? "screen" : "none");

    if (!result) {
      /* NEWCODE */
      this.winningOverlayData.set(null);
      /* NEWCODE */
      return;
    }

    ...

    this.phaser?.events.emit("mahjong:win", result);
    void this.haptics.play("pass-submit" as any);

    /* OLDCODE
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const particleCount = Math.max(36, Math.min(88, Math.round(vw / 13)));
    const colors = ["#f6c542", "#B92A90", "#60a5fa", "#34d399", "#ffffff"];
    const confettiList = [];

    for (let i = 0; i < particleCount; i++) {
      const size = 5 + Math.random() * 5;
      const startX = Math.random() * vw;
      const startY = -(Math.random() * vh * 0.25);
      const startRotate = (Math.random() - 0.5) * 80;
      const endRotate = startRotate + 240 + Math.random() * 300;
      const duration = 1300 + Math.random() * 1100;
      const delay = Math.random() * 450;

      confettiList.push({
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${size}px`,
        height: `${Math.round(size * 0.55)}px`,
        background: colors[i % colors.length],
        fallDuration: `${Math.round(duration)}ms`,
        fallDelay: `${Math.round(delay)}ms`,
        startRotate: `${startRotate}deg`,
        endRotate: `${endRotate}deg`,
        fallDistance: `${vh + 24 - startY}px`
      });
    }

    this.mahjongConfetti.set(confettiList);
    OLDCODE */
    /* NEWCODE */
    this.playMahjongConfetti();
    /* NEWCODE */
  }

  /* NEWCODE */
  private readonly confettiColors = ["#f6c542", "#B92A90", "#60a5fa", "#34d399", "#ffffff"];

  // confetti on the whole game table, in waves
  private playMahjongConfetti(): void {
    const host = this.hostRef.nativeElement;
    const tableWidth = Math.max(1, host.clientWidth);
    const tableHeight = Math.max(1, host.clientHeight);

    // "reduce motion" on the device: play only one wave
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const waves = reduceMotion ? 1 : MAHJONG_CONFETTI_WAVES;

    const pieces: MahjongConfettiPiece[] = [];
    for (let wave = 0; wave < waves; wave++) {
      const waveDelay = wave * MAHJONG_CONFETTI_WAVE_GAP_MS;

      pieces.push(...this.buildRainConfetti(tableWidth, tableHeight, waveDelay));

      if (MAHJONG_CONFETTI_ORIGIN === "bottom") {
        pieces.push(...this.buildBurstConfetti("left", tableWidth, tableHeight, waveDelay));
        pieces.push(...this.buildBurstConfetti("right", tableWidth, tableHeight, waveDelay));
      }
    }
    this.mahjongConfetti.set(pieces);

    // remove the pieces from the page after the last wave is done
    // (longest piece: 2400ms fall + 450ms delay, plus a small margin)
    const lastWaveStart = (waves - 1) * MAHJONG_CONFETTI_WAVE_GAP_MS;
    this.mahjongConfettiTimer = window.setTimeout(() => {
      this.mahjongConfettiTimer = undefined;
      this.mahjongConfetti.set([]);
    }, lastWaveStart + 3100);
  }

  // rain: pieces start above the table and fall to the bottom
  private buildRainConfetti(tableWidth: number, tableHeight: number, waveDelay: number): MahjongConfettiPiece[] {
    const count = Math.max(30, Math.min(60, Math.round(tableWidth / 15)));
    const pieces: MahjongConfettiPiece[] = [];

    for (let i = 0; i < count; i++) {
      const size = 5 + Math.random() * 5;
      const startY = -(Math.random() * tableHeight * 0.25);
      const startRotate = (Math.random() - 0.5) * 80;

      pieces.push({
        kind: "rain",
        left: `${Math.random() * tableWidth}px`,
        top: `${startY}px`,
        width: `${size}px`,
        height: `${Math.round(size * 0.55)}px`,
        background: this.confettiColors[i % this.confettiColors.length],
        fallDuration: `${Math.round(1300 + Math.random() * 1100)}ms`,
        fallDelay: `${Math.round(waveDelay + Math.random() * 450)}ms`,
        startRotate: `${startRotate}deg`,
        endRotate: `${startRotate + 240 + Math.random() * 300}deg`,
        fallDistance: `${tableHeight + 24 - startY}px`,
        burstX: "0px",
        burstY: "0px",
        burstDrop: "0px",
      });
    }
    return pieces;
  }

  // side burst: pieces start below a bottom corner, shoot up and inward, then drop and fade
  private buildBurstConfetti(side: "left" | "right", tableWidth: number, tableHeight: number, waveDelay: number): MahjongConfettiPiece[] {
    const count = Math.max(12, Math.min(24, Math.round(tableWidth / 40)));
    const direction = side === "left" ? 1 : -1;
    const pieces: MahjongConfettiPiece[] = [];

    for (let i = 0; i < count; i++) {
      const size = 5 + Math.random() * 5;
      const cornerOffset = Math.random() * tableWidth * 0.05;
      const startX = side === "left" ? cornerOffset : tableWidth - cornerOffset;
      const startRotate = (Math.random() - 0.5) * 80;

      pieces.push({
        kind: "burst",
        left: `${startX}px`,
        top: `${tableHeight + 10}px`,
        width: `${size}px`,
        height: `${Math.round(size * 0.55)}px`,
        background: this.confettiColors[i % this.confettiColors.length],
        fallDuration: `${Math.round(1400 + Math.random() * 800)}ms`,
        fallDelay: `${Math.round(waveDelay + Math.random() * 200)}ms`,
        startRotate: `${startRotate}deg`,
        endRotate: `${startRotate + 360 + Math.random() * 360}deg`,
        fallDistance: "0px",
        // sideways toward the middle, up 45%–85% of the table, then drop a little
        burstX: `${direction * (0.15 + Math.random() * 0.4) * tableWidth}px`,
        burstY: `${-(0.45 + Math.random() * 0.4) * tableHeight}px`,
        burstDrop: `${(0.15 + Math.random() * 0.15) * tableHeight}px`,
      });
    }
    return pieces;
  }

  private clearMahjongConfetti(): void {
    if (this.mahjongConfettiTimer !== undefined) {
      window.clearTimeout(this.mahjongConfettiTimer);
      this.mahjongConfettiTimer = undefined;
    }
    this.mahjongConfetti.set([]);
  }
  /* NEWCODE */
```

> Burst pieces last at most 2200 + 200 = 2400 ms, so the `+ 3100` timer covers both rain and bursts.

---

#### Change 3D – Cleanup on destroy (around line 2766)

##### BEFORE:
```typescript
      this.clearJoinTablePopupTimer();
      this.clearMahjongWinPopupTimer();
```

##### AFTER:
```typescript
      this.clearJoinTablePopupTimer();
      this.clearMahjongWinPopupTimer();
      /* NEWCODE */
      this.clearMahjongConfetti();
      /* NEWCODE */
```

---

### File 4: `src/app/module/business/game/phaser/template.html`

#### Change 4A – New full-table confetti layer (around line 457, before the win popup)

##### BEFORE:
```html
<!-- NEWCODE -->
<!-- MAH JONGG WIN POPUP (Scoped to Discard Area) -->
@if (mahjongWinResult(); as result) {
```

##### AFTER:
```html
<!-- NEWCODE -->
<!-- MAH JONGG CONFETTI (whole game table, never blocks clicks) -->
@if (mahjongConfetti().length > 0) {
<div class="table-confetti-layer" aria-hidden="true">
  @for (confetti of mahjongConfetti(); track $index) {
  <div class="mahjong-win-popup__confetti" [class.mahjong-win-popup__confetti--burst]="confetti.kind === 'burst'"
    [style.left]="confetti.left" [style.top]="confetti.top"
    [style.width]="confetti.width" [style.height]="confetti.height" [style.background]="confetti.background"
    [style.--fall-duration]="confetti.fallDuration" [style.--fall-delay]="confetti.fallDelay"
    [style.--start-rotate]="confetti.startRotate" [style.--end-rotate]="confetti.endRotate"
    [style.--fall-distance]="confetti.fallDistance"
    [style.--burst-x]="confetti.burstX" [style.--burst-y]="confetti.burstY"
    [style.--burst-drop]="confetti.burstDrop"></div>
  }
</div>
}
<!-- NEWCODE -->

<!-- NEWCODE -->
<!-- MAH JONGG WIN POPUP (Scoped to Discard Area) -->
@if (mahjongWinResult(); as result) {
```

---

#### Change 4B – Remove the confetti loop from the result card (around lines 477–484)

##### BEFORE:
```html
  <!-- Confetti within discard area -->
  @for (confetti of mahjongConfetti(); track $index) {
  <div class="mahjong-win-popup__confetti" [style.left]="confetti.left" [style.top]="confetti.top"
    [style.width]="confetti.width" [style.height]="confetti.height" [style.background]="confetti.background"
    [style.--fall-duration]="confetti.fallDuration" [style.--fall-delay]="confetti.fallDelay"
    [style.--start-rotate]="confetti.startRotate" [style.--end-rotate]="confetti.endRotate"
    [style.--fall-distance]="confetti.fallDistance"></div>
  }
```

##### AFTER:
```html
  <!-- OLDCODE
  <!-- Confetti within discard area -->
  @for (confetti of mahjongConfetti(); track $index) {
  <div class="mahjong-win-popup__confetti" [style.left]="confetti.left" [style.top]="confetti.top"
    [style.width]="confetti.width" [style.height]="confetti.height" [style.background]="confetti.background"
    [style.--fall-duration]="confetti.fallDuration" [style.--fall-delay]="confetti.fallDelay"
    [style.--start-rotate]="confetti.startRotate" [style.--end-rotate]="confetti.endRotate"
    [style.--fall-distance]="confetti.fallDistance"></div>
  }
  OLDCODE -->
  <!-- NEWCODE: confetti moved to the full-table layer "table-confetti-layer" -->
```

> ⚠ HTML comments cannot contain another `-->`. The inner line `<!-- Confetti within discard area -->` would end the OLDCODE comment early.
> When commenting out, change that inner line to `Confetti within discard area` (remove its `<!--` and `-->`), like this:
>
> ```html
>   <!-- OLDCODE
>   Confetti within discard area
>   @for (confetti of mahjongConfetti(); track $index) {
>   ...
>   }
>   OLDCODE -->
> ```
>
> Angular does not run `@for` inside an HTML comment, so the old loop is fully off.

---

### File 5: `src/app/module/business/game/phaser/style.scss`
**Location**: right after `@keyframes mahjongConfettiFall { ... }` (around line 908)

#### BEFORE:
```scss
@keyframes mahjongConfettiFall {
  0% {
    transform: translateY(0) rotate(var(--start-rotate, 0deg));
    opacity: 1;
  }

  90% {
    opacity: 1;
  }

  100% {
    transform: translateY(var(--fall-distance, 110vh)) rotate(var(--end-rotate, 720deg));
    opacity: 0;
  }
}
```

#### AFTER:
```scss
@keyframes mahjongConfettiFall {
  0% {
    transform: translateY(0) rotate(var(--start-rotate, 0deg));
    opacity: 1;
  }

  90% {
    opacity: 1;
  }

  100% {
    transform: translateY(var(--fall-distance, 110vh)) rotate(var(--end-rotate, 720deg));
    opacity: 0;
  }
}

/* NEWCODE */
// confetti layer over the whole game table, above the result card (z-index 1000)
// pointer-events none: buttons under the confetti still work
.table-confetti-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 1100;
}

// side burst piece: shoots up from a bottom corner, then drops and fades
.mahjong-win-popup__confetti--burst {
  animation: mahjongConfettiBurst var(--fall-duration, 1800ms) var(--fall-delay, 0ms) linear forwards;
}

@keyframes mahjongConfettiBurst {
  0% {
    transform: translate(0, 0) rotate(var(--start-rotate, 0deg));
    opacity: 1;
    // fast start, slow down at the top
    animation-timing-function: cubic-bezier(0.2, 0.8, 0.4, 1);
  }

  50% {
    transform: translate(var(--burst-x, 0px), var(--burst-y, -60vh)) rotate(var(--end-rotate, 360deg));
    opacity: 1;
    // slow start, speed up while dropping
    animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.6);
  }

  100% {
    transform: translate(var(--burst-x, 0px), calc(var(--burst-y, -60vh) + var(--burst-drop, 20vh))) rotate(var(--end-rotate, 360deg));
    opacity: 0;
  }
}
/* NEWCODE */
```

> `.mahjong-win-popup__confetti--burst` is written after `.mahjong-win-popup__confetti`, so its `animation` wins for burst pieces. Rain pieces keep `mahjongConfettiFall`.

---

### File 6: `docs/ai/WORK_LOG.md`
**Location**: end of file (add a new entry)

#### AFTER (new entry):
```markdown
---

## [YYYY-MM-DD] Feature: Mah Jongg Confetti on Whole Table, in Waves, From Top or Bottom

- **Problem**: Confetti only showed inside the Mah Jongg result card (clipped by `overflow: hidden`) and played one short burst.
- **Solution**:
  1. Moved confetti from `.discard-area-result-card` to a new full-table layer `.table-confetti-layer` (`pointer-events: none`, z-index 1100).
  2. `setMahjongWinPopup()` now calls `playMahjongConfetti()`: `MAHJONG_CONFETTI_WAVES` waves, `MAHJONG_CONFETTI_WAVE_GAP_MS` apart, sized from the game table.
  3. New const `MAHJONG_CONFETTI_ORIGIN`: `'top'` (default) = rain; `'bottom'` = rain + side bursts from bottom corners (new `mahjongConfettiBurst` keyframes).
  4. Confetti list is cleared after the last wave, on popup close, and on destroy. One wave only when "reduce motion" is on.
- **Invariants Upheld**:
  - All modified code preserved with `OLDCODE` / `NEWCODE` markers.
  - `todo/Frontend Development.txt` strictly excluded.
```

---

## 5. How Many Pieces (performance)
| Table width | Rain / wave | Burst / side / wave | `'top'` total (4 waves) | `'bottom'` total (4 waves) |
|---|---|---|---|---|
| Phone ~400px | 30 | 12 | 120 | 216 |
| Phone landscape ~850px | 57 | 21 | 228 | 396 |
| Desktop ≥900px | 60 | 23–24 | 240 | ~430 |

Pieces only animate `transform` and `opacity` (GPU friendly) and are removed after ~5.2 s.
If `'bottom'` feels heavy on low-end phones, lower `MAHJONG_CONFETTI_WAVES` to 3.

---

## 6. Testing Checklist
1. `npx tsc --noEmit -p tsconfig.app.json` → no errors.
2. `npm run build.dev` → build passes.
3. Manual with `MAHJONG_CONFETTI_ORIGIN = 'top'`:
   - Win a game → confetti falls over the **whole table** (rack, exposures, header area), not only the card.
   - About 4 waves over ~5 s, then no confetti left (DevTools → Elements: `.table-confetti-layer` is gone).
   - Play Again / Exit / eye button can be clicked while confetti is falling.
   - Hide and show the summary with the eye button → confetti does **not** restart.
   - A bot wins → confetti still plays (shown to everyone).
4. Change to `MAHJONG_CONFETTI_ORIGIN = 'bottom'` and win again:
   - Rain from the top **plus** bursts shooting up from the bottom-left and bottom-right corners toward the middle, then dropping and fading.
5. Devices: desktop, iPhone portrait + landscape, Android, iPad – confetti covers the full table each time.
6. Turn on "Reduce motion" (iOS: Settings → Accessibility → Motion) → only one wave plays.
7. Click Play Again quickly during confetti → the new game starts with no leftover confetti.
