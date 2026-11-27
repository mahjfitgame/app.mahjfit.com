# Before / After Plan: Resize Popups (Mahjong, Dead Hand, Wall Game) to Exposure Width

## 1. Requirement Summary
- **Target Popups**: Mahjong Win Popup, Dead Hand Game Over Popup, Wall Game Popup.
- **Desktop Sizing**:
  - Popup width must match the top/bottom exposure panel width (`layout.topExposure.width` / `layout.bottomExposure.width`).
  - If the exposure panel is wider than the discard area (outside discard area bounds), cap the popup width to the discard area width (`Math.min(exposureWidth, discardArea.width)`).
  - Center the popup horizontally within the discard area.
- **Mobile / Tablet**:
  - Keep popup width matching the discard area width (no change).

---

## 2. Technical Root Cause & Architecture
Currently, the Phaser scene (`scene.ts`) publishes `layout.discardArea` directly to Angular via `this.callbacks.onDiscardAreaOverlay`:
```typescript
this.callbacks.onDiscardAreaOverlay?.({
  x: Math.round(discardArea.x),
  y: Math.round(discardArea.y),
  width: Math.round(discardArea.width),
  height: Math.round(discardArea.height),
});
```
In `template.html`, all three game-end result popups use `discardAreaRect`:
1. **Mahjong Win Popup**: `<div class="discard-area-result-card" [style.left.px]="discardArea.x" [style.width.px]="discardArea.width">`
2. **Dead Hand Game Over Popup**: `<div class="discard-area-result-card wall-game-theme" [style.left.px]="discardArea.x" [style.width.px]="discardArea.width">`
3. **Wall Game Popup**: `<div class="discard-area-result-card wall-game-theme" [style.left.px]="discardArea.x" [style.width.px]="discardArea.width">`
4. **Eye Toggle Button**: `[style.left.px]="discardArea.x + discardArea.width - 44"`

Because `scene.ts` already knows `this.layout.topExposure.width`, `this.layout.discardArea`, and `this.layout.metrics` (`isMobile`, `isTablet`), making this small adjustment in `scene.ts` automatically resizes and centers all 3 popups and positions the eye toggle button cleanly.

---

## 3. Before / After Implementation

### File: `src/app/module/business/game/phaser/scenes/scene.ts`
**Location**: `drawDiscardArea()` around lines 4196-4203

#### BEFORE:
```typescript
    // Publish discard area bounds to Angular so result popups match exact discard geometry
    this.callbacks.onDiscardAreaOverlay?.({
      x: Math.round(discardArea.x),
      y: Math.round(discardArea.y),
      width: Math.round(discardArea.width),
      height: Math.round(discardArea.height),
    });
```

#### AFTER:
```typescript
    /* OLDCODE
    // Publish discard area bounds to Angular so result popups match exact discard geometry
    this.callbacks.onDiscardAreaOverlay?.({
      x: Math.round(discardArea.x),
      y: Math.round(discardArea.y),
      width: Math.round(discardArea.width),
      height: Math.round(discardArea.height),
    });
    OLDCODE */
    /* NEWCODE */
    // For desktop: popup width matches top/bottom exposure width (capped at discardArea width)
    const isDesktop = !this.layout.metrics.isMobile && !this.layout.metrics.isTablet;
    const exposureWidth = this.layout.topExposure?.width ?? this.layout.bottomExposure?.width ?? discardArea.width;
    const popupWidth = isDesktop ? Math.min(exposureWidth, discardArea.width) : discardArea.width;
    const popupX = isDesktop ? Math.round(discardArea.x + (discardArea.width - popupWidth) / 2) : Math.round(discardArea.x);

    // Publish popup bounds to Angular so Mahjong, Dead Hand, and Wall Game popups size properly
    this.callbacks.onDiscardAreaOverlay?.({
      x: popupX,
      y: Math.round(discardArea.y),
      width: Math.round(popupWidth),
      height: Math.round(discardArea.height),
    });
    /* NEWCODE */
```

---

## 4. Optional: "Declare Dead Hand" Claim Dialog Check
If you also want the pre-claim dialog ("DECLARE PLAYER X DEAD" with the 3 claim reason buttons) to match the exposure width on desktop, we can update `style.scss`:

### File: `src/app/module/business/game/phaser/style.scss`
#### BEFORE:
```scss
.dead-hand-popup section {
  width: min(420px, calc(100% - 24px));
  max-height: 92dvh;
  ...
```

#### AFTER (Optional):
```scss
.dead-hand-popup section {
  width: min(420px, calc(100% - 24px));
  max-height: 92dvh;
  ...
  @media (min-width: 1024px) {
    width: min(720px, calc(100% - 32px));
  }
}
```

---

## 5. Verification Plan
1. Check compilation: `npx tsc --noEmit` to confirm 0 TypeScript errors.
2. Verify Desktop View:
   - When **Mahjong** occurs, the win summary card width matches the top/bottom exposure tray width and is centered.
   - When **Wall Game** occurs, the card width matches the exposure tray width.
   - When **Dead Hand** game over occurs, the card width matches the exposure tray width.
   - If exposure width is greater than discard area, the card width does not exceed discard area.
3. Verify Mobile/Tablet View:
   - The popups continue to use the full discard area width as before.
