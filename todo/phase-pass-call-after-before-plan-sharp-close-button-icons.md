# Before & After Plan: Sharp Close Button Icons for Pass & Call/Exposure Tiles

## 1. Why the Close Buttons Are Blurry
1. **Unscaled `5–10px` radius on a DPR-scaled canvas:** `passCloseButtonRadius()` clamps radius to `5..10` hardware pixels even when `dpr` is `2` or `3` (`component.ts:2112`), making the button only `3–5` CSS pixels wide.
2. **Low-resolution `Phaser.GameObjects.Text`:** Rendering `"×"` via `this.add.text(...)` at `7–14px` with default `resolution = 1` produces a blurry bitmap, and `resizePassCloseButton()` re-rasterizes it at low resolution.
3. **Inconsistent styling & wrong tile size lookup:** `ensurePassCloseButton` has no white border and uses `FONT_FAMILY`, while `ensureExposureCloseButton` uses `"Arial, sans-serif"`, a thin `1.5px` stroke, a manual `cross.y -= radius * 0.08` offset, and `passCloseButtonRadius()` (which measures pass tiles instead of exposure tiles).

## 2. Solution Summary
- Draw the red circle, crisp white border, and mathematically centered `"×"` **once** onto a `128×128` Canvas2D texture (`"ui-close-badge-icon"`) and display it as a `Phaser.GameObjects.Image` inside the existing `Container`.
- Scale the radius bounds by `dpr` (`8 * dpr` to `12 * dpr`) and use `calledBottomExposureTileSize()` for exposure close buttons.
- Keep all code simple and wrap replaced blocks in `/* OLDCODE ... OLDCODE */` and `/* NEWCODE ... NEWCODE */`.

---

## 3. File to Modify
- `src/app/module/business/game/phaser/scenes/scene.ts`

---

## 4. Before & After Code Snippets

### Part A: Shared Sharp Close-Badge Texture & Helpers (add above `ensurePassCloseButton` at `lines ~12895`)

##### BEFORE:
*(No shared close-badge texture helper exists; `ensurePassCloseButton` and `ensureExposureCloseButton` each build separate `this.add.circle` + `this.add.text(..., "×", ...)` objects.)*

##### AFTER:
```typescript
  /* NEWCODE */
  private static readonly CLOSE_BADGE_TEXTURE_KEY = "ui-close-badge-icon";

  private ensureCloseBadgeTexture(): void {
    if (this.textures.exists(PhaserScene.CLOSE_BADGE_TEXTURE_KEY)) return;

    // Draw once at 128x128 so the circle, border, and "×" stay sharp at every DPR
    const size = 128;
    const center = size / 2;
    const canvasTex = this.textures.createCanvas(PhaserScene.CLOSE_BADGE_TEXTURE_KEY, size, size);
    if (!canvasTex) return;

    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, size, size);

    // Red circle background
    ctx.beginPath();
    ctx.arc(center, center, 58, 0, Math.PI * 2);
    ctx.fillStyle = "#ff1f1f";
    ctx.fill();

    // Crisp white border
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Crisp centered "×" lines
    const arm = 21;
    ctx.beginPath();
    ctx.moveTo(center - arm, center - arm);
    ctx.lineTo(center + arm, center + arm);
    ctx.moveTo(center + arm, center - arm);
    ctx.lineTo(center - arm, center + arm);
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    canvasTex.refresh();
  }

  private closeButtonRadiusForTileSize(size: { width: number; height: number }): number {
    const dpr = this.renderDpr || this.readableRenderDpr() || 1;
    const minSide = Math.min(size.width, size.height);
    return Phaser.Math.Clamp(
      Math.round(minSide * 0.14),
      Math.round(8 * dpr),
      Math.round(12 * dpr),
    );
  }

  private createCloseButtonContainer(
    radius: number,
    depth: number,
    onPress: (event: Phaser.Input.Pointer) => void,
  ): Phaser.GameObjects.Container {
    this.ensureCloseBadgeTexture();

    const icon = this.add.image(0, 0, PhaserScene.CLOSE_BADGE_TEXTURE_KEY);
    icon.setDisplaySize(radius * 2, radius * 2);

    const button = this.add.container(0, 0, [icon]).setDepth(depth);
    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius * 1.5),
      Phaser.Geom.Circle.Contains,
    );
    button.on("pointerdown", onPress);
    return button;
  }
  /* NEWCODE */
```

---

### Part B: `ensureExposureCloseButton`, `updateExposureCloseButtonsState`, `positionExposureCloseButton` (`lines ~7708–7929`)

##### BEFORE:
```typescript
    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);
    circle.setStrokeStyle(1.5, 0xffffff);

    const cross = this.add.text(0, 0, "×", {
      fontFamily: "Arial, sans-serif",
      fontSize: `${Math.round(radius * 1.4)}px`,
      color: "#ffffff",
      fontStyle: "bold",
    }).setOrigin(0.5);

    cross.y -= radius * 0.08;

    const button = this.add.container(0, 0, [circle, cross]);
    button.setDepth(150);
    button.setInteractive(new Phaser.Geom.Circle(0, 0, radius * 1.5), Phaser.Geom.Circle.Contains);
    button.on("pointerdown", () => {
      if (this.isReversiblePendingCall(tileId)) {
        this.reversePendingCall(tileId);
        return;
      }
      this.returnExposureTileToRack(tileId);
    });
```
```typescript
      if (canRemoveThisTile) {
        button.setInteractive(new Phaser.Geom.Circle(0, 0, this.passCloseButtonRadius() * 1.5), Phaser.Geom.Circle.Contains);
        button.setAlpha(1);
        button.setVisible(true);
        this.positionExposureCloseButton(id);
      }
```
```typescript
  private positionExposureCloseButton(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    const close = this.exposureCloseButtons.get(tileId);
    if (!runtime || !close) return;

    const size = this.calledBottomExposureTileSize();
    const closeRadius = this.passCloseButtonRadius();
    ...
    this.resizePassCloseButton(close);
  }
```

##### AFTER:
```typescript
    /* OLDCODE
    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);
    circle.setStrokeStyle(1.5, 0xffffff);

    const cross = this.add.text(0, 0, "×", {
      fontFamily: "Arial, sans-serif",
      fontSize: `${Math.round(radius * 1.4)}px`,
      color: "#ffffff",
      fontStyle: "bold",
    }).setOrigin(0.5);

    cross.y -= radius * 0.08;

    const button = this.add.container(0, 0, [circle, cross]);
    button.setDepth(150);
    button.setInteractive(new Phaser.Geom.Circle(0, 0, radius * 1.5), Phaser.Geom.Circle.Contains);
    button.on("pointerdown", () => {
      if (this.isReversiblePendingCall(tileId)) {
        this.reversePendingCall(tileId);
        return;
      }
      this.returnExposureTileToRack(tileId);
    });
    OLDCODE */
    /* NEWCODE */
    const radius = this.exposureCloseButtonRadius();
    const button = this.createCloseButtonContainer(radius, 150, () => {
      if (this.isReversiblePendingCall(tileId)) {
        this.reversePendingCall(tileId);
        return;
      }
      this.returnExposureTileToRack(tileId);
    });
    /* NEWCODE */
```
```typescript
      if (canRemoveThisTile) {
        /* OLDCODE
        button.setInteractive(new Phaser.Geom.Circle(0, 0, this.passCloseButtonRadius() * 1.5), Phaser.Geom.Circle.Contains);
        OLDCODE */
        /* NEWCODE */
        button.setInteractive(new Phaser.Geom.Circle(0, 0, this.exposureCloseButtonRadius() * 1.5), Phaser.Geom.Circle.Contains);
        /* NEWCODE */
        button.setAlpha(1);
        button.setVisible(true);
        this.positionExposureCloseButton(id);
      }
```
```typescript
  private positionExposureCloseButton(tileId: number): void {
    const runtime = this.tileMap.get(tileId);
    const close = this.exposureCloseButtons.get(tileId);
    if (!runtime || !close) return;

    const size = this.calledBottomExposureTileSize();
    /* OLDCODE
    const closeRadius = this.passCloseButtonRadius();
    OLDCODE */
    /* NEWCODE */
    const closeRadius = this.exposureCloseButtonRadius();
    /* NEWCODE */
    ...
    /* OLDCODE
    this.resizePassCloseButton(close);
    OLDCODE */
    /* NEWCODE */
    this.resizePassCloseButton(close, closeRadius);
    /* NEWCODE */
  }
```

---

### Part C: `ensurePassCloseButton`, `passCloseButtonRadius`, `exposureCloseButtonRadius`, and `resizePassCloseButton` (`lines ~12912–12964`)

##### BEFORE:
```typescript
    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);

    const label = this.add
      .text(0, 0, "×", {
        fontFamily: FONT_FAMILY,
        fontSize: `${Math.round(radius * 1.45)}px`,
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    const button = this.add.container(0, 0, [circle, label]).setDepth(130);

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );

    button.on("pointerdown", (event: Phaser.Input.Pointer) => {
      event.event?.stopPropagation?.();
      this.returnPassTileToRack(tileId);
    });

    this.passCloseButtons.set(tileId, button);
  }

  private passCloseButtonRadius(): number {
    const size = this.passTileDisplaySize(this.currentPassDestination);
    const minSide = Math.min(size.width, size.height);

    return Phaser.Math.Clamp(
      Math.round(minSide * 0.12),
      5,
      10,
    );
  }

  private resizePassCloseButton(button: Phaser.GameObjects.Container): void {
    const radius = this.passCloseButtonRadius();

    const circle = button.list[0] as Phaser.GameObjects.Arc;
    const label = button.list[1] as Phaser.GameObjects.Text;

    circle.setRadius(radius);
    label.setFontSize(Math.round(radius * 1.45));

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );
  }
```

##### AFTER:
```typescript
    /* OLDCODE
    const radius = this.passCloseButtonRadius();

    const circle = this.add.circle(0, 0, radius, 0xff1f1f, 1);

    const label = this.add
      .text(0, 0, "×", {
        fontFamily: FONT_FAMILY,
        fontSize: `${Math.round(radius * 1.45)}px`,
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    const button = this.add.container(0, 0, [circle, label]).setDepth(130);

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );

    button.on("pointerdown", (event: Phaser.Input.Pointer) => {
      event.event?.stopPropagation?.();
      this.returnPassTileToRack(tileId);
    });
    OLDCODE */
    /* NEWCODE */
    const radius = this.passCloseButtonRadius();
    const button = this.createCloseButtonContainer(radius, 130, (event) => {
      event.event?.stopPropagation?.();
      this.returnPassTileToRack(tileId);
    });
    /* NEWCODE */

    this.passCloseButtons.set(tileId, button);
  }

  /* OLDCODE
  private passCloseButtonRadius(): number {
    const size = this.passTileDisplaySize(this.currentPassDestination);
    const minSide = Math.min(size.width, size.height);

    return Phaser.Math.Clamp(
      Math.round(minSide * 0.12),
      5,
      10,
    );
  }

  private resizePassCloseButton(button: Phaser.GameObjects.Container): void {
    const radius = this.passCloseButtonRadius();

    const circle = button.list[0] as Phaser.GameObjects.Arc;
    const label = button.list[1] as Phaser.GameObjects.Text;

    circle.setRadius(radius);
    label.setFontSize(Math.round(radius * 1.45));

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius),
      Phaser.Geom.Circle.Contains,
    );
  }
  OLDCODE */
  /* NEWCODE */
  private passCloseButtonRadius(): number {
    const size = this.passTileDisplaySize(this.currentPassDestination);
    return this.closeButtonRadiusForTileSize(size);
  }

  private exposureCloseButtonRadius(): number {
    const size = this.calledBottomExposureTileSize();
    return this.closeButtonRadiusForTileSize(size);
  }

  private resizePassCloseButton(button: Phaser.GameObjects.Container, customRadius?: number): void {
    const radius = customRadius ?? this.passCloseButtonRadius();
    const icon = button.list[0] as Phaser.GameObjects.Image | undefined;

    if (icon) {
      icon.setDisplaySize(radius * 2, radius * 2);
    }

    button.setInteractive(
      new Phaser.Geom.Circle(0, 0, radius * 1.5),
      Phaser.Geom.Circle.Contains,
    );
  }
  /* NEWCODE */
```

---

## 5. Verification Plan (Once Approved)
1. Apply the changes to `src/app/module/business/game/phaser/scenes/scene.ts`.
2. Run `ngc -p tsconfig.app.json --noEmit` (0 errors).
3. Visually verify pass waiting tiles (Passing phase) and pending call exposure tiles (Play phase) on desktop and high-DPR mobile screens.
