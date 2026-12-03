// file: src/app/module/business/game/phaser/scenes/managers/animation.ts
import Phaser from "phaser";

import { AnimationPoint, AnimationSize, PassAnimationItem, PassWaitingTileAnimation, PlayerSeat, Rect, TableLayout, WallPickClone } from "./type";

/** Owns visual-only pass-waiting animations. */
export class PhaserAnimation {
  //private readonly charlestonAnimation: PassAnimationManager;
  private readonly previews: Phaser.GameObjects.Container[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    //this.charlestonAnimation = new PassAnimationManager(scene);
  }

  playCharlestonRound(
    items: readonly PassAnimationItem[],
    layout: TableLayout,
    onFinished: () => void,
  ): void {
    this.play(items, layout, onFinished);
  }

  animateRackTileSelection(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration: 110,
      ease: "Sine.easeOut",
    });
  }

  animateRackTileReturn(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number,
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease: "Back.easeOut",
    });
  }

  layoutRackTile(
    image: Phaser.GameObjects.Image,
    width: number,
    height: number,
    x: number,
    y: number,
    animate: boolean,
  ): void {
    image.setDisplaySize(width, height);
    this.scene.tweens.killTweensOf(image);

    if (animate && (image.x !== 0 || image.y !== 0)) {
      this.scene.tweens.add({
        targets: image,
        x,
        y,
        angle: 0,
        duration: 140,
        ease: "Sine.easeOut",
      });
      return;
    }

    image.setPosition(x, y);
    image.setAngle(0);
  }

  /* OLDCODE
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut"
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease,
    });
  }
  OLDCODE */
  /* NEWCODE */
  animateDiscardDrop(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    duration: number = 160,
    ease: string = "Sine.easeOut",
    onComplete?: () => void,
    onStop?: () => void
  ): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({
      targets: image,
      x,
      y,
      angle: 0,
      duration,
      ease,
      onComplete: () => {
        onComplete?.();
      },
      onStop: () => {
        onStop?.();
      },
    });
  }
  /* NEWCODE */

  layoutDiscardTile(
    image: Phaser.GameObjects.Image,
    width: number,
    height: number,
    x: number,
    y: number,
    animate: boolean,
  ): void {
    image.setDisplaySize(width, height);

    if (animate) {
      this.scene.tweens.add({
        targets: image,
        x,
        y,
        angle: 0,
        duration: 1000,
        ease: "Cubic.Out",
      });
      return;
    }

    image.setPosition(x, y);
    image.setAngle(0);
  }

  animateWallPick(
    clone: WallPickClone,
    target: AnimationPoint,
    angle: number,
    duration: number,
    startScale: number,
    isBottomSeat: boolean,
    onFinished: () => void,
    finalScale: number = 1,
    growStart: number = 0.62,
  ): void {
    clone.setScale(startScale);
    clone.setAlpha(1);
    clone.setDepth(190);

    this.scene.tweens.add({
      targets: clone,
      x: Math.round(target.x),
      y: Math.round(target.y),
      angle: angle,
      scaleX: finalScale,
      scaleY: finalScale,
      duration: duration,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        clone.destroy();
        onFinished();
      },
    });
  }
  animateWallPickOLD(
    clone: WallPickClone,
    target: AnimationPoint,
    angle: number,
    duration: number,
    startScale: number,
    isBottomSeat: boolean,
    onFinished: () => void,
  ): void {
    clone.setScale(startScale);
    clone.setAlpha(1);
    clone.setDepth(190);

    const progress = { value: 0 };
    this.scene.tweens.add({
      targets: progress,
      value: 1,
      duration,
      ease: "Cubic.easeInOut",
      onUpdate: () => {
        if (isBottomSeat) {
          const growProgress = Phaser.Math.Clamp((progress.value - 0.62) / 0.38, 0, 1);
          clone.setScale(Phaser.Math.Linear(startScale, 1, Phaser.Math.Easing.Sine.Out(growProgress)));
          return;
        }

        clone.setScale(Phaser.Math.Linear(startScale, 1, Phaser.Math.Easing.Sine.Out(progress.value)));
      },
    });

    this.scene.tweens.add({
      targets: clone,
      x: Math.round(target.x),
      y: Math.round(target.y),
      angle,
      duration,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        clone.destroy();
        onFinished();
      },
    });
  }

  layoutPassWaitingTiles(items: readonly PassWaitingTileAnimation[], targets: readonly AnimationPoint[], size: AnimationSize, angle: number, animate: boolean, onPositionCloseButton: (tileId: number) => void): void {
    items.forEach((item, index) => {
      const target = targets[index];
      if (!target || !item.image) return;
      item.image.setDisplaySize(size.width, size.height);
      item.image.setDepth(95);
      if (animate) {
        this.scene.tweens.killTweensOf(item.image);
        this.scene.tweens.add({ targets: item.image, x: target.x, y: target.y, angle, duration: 180, ease: "Sine.easeOut", onUpdate: () => onPositionCloseButton(item.id), onComplete: () => onPositionCloseButton(item.id) });
        return;
      }
      item.image.setPosition(target.x, target.y);
      item.image.setAngle(angle);
      onPositionCloseButton(item.id);
    });
  }

  animatePassWaitingTilesIntoSeatRack(items: readonly PassWaitingTileAnimation[], targets: readonly AnimationPoint[], size: AnimationSize, endAngle: number, onCloneCreated: (clone: Phaser.GameObjects.Container) => void, onFinished: () => void): void {
    if (!items.length) { onFinished(); return; }
    let completed = 0;
    const completeOne = (): void => { completed++; if (completed === items.length) onFinished(); };
    items.forEach((item, index) => {
      const target = targets[index];
      if (!target || !item.image) { completeOne(); return; }
      const tileBack = this.createTileBackClone(item.image.x, item.image.y, size.width, size.height, item.image.angle);
      onCloneCreated(tileBack);
      item.image.setDepth(181);
      /* OLDCODE
      this.scene.tweens.add({
        targets: item.image, scaleX: 0, duration: 110, ease: "Sine.easeIn", onComplete: () => {
          item.image?.setVisible(false);
          this.scene.tweens.add({
            targets: tileBack, scaleX: 1, duration: 110, ease: "Sine.easeOut", onComplete: () => {
              this.scene.tweens.add({ targets: tileBack, x: target.x, y: target.y, angle: endAngle, alpha: 0, scaleX: 0.82, scaleY: 0.82, duration: 520, ease: "Cubic.easeInOut", onComplete: () => { tileBack.destroy(); completeOne(); } });
            }
          });
        }
      });
      OLDCODE */
      /* NEWCODE */
      this.scene.tweens.add({
        targets: item.image,
        scaleX: 0,
        duration: 110,
        ease: "Sine.easeIn",
        onComplete: () => {
          item.image?.setVisible(false);
          this.scene.tweens.add({
            targets: tileBack,
            scaleX: 1,
            duration: 110,
            ease: "Sine.easeOut",
            onComplete: () => {
              // Tile travels into the seat rack with full visibility
              this.scene.tweens.add({
                targets: tileBack,
                x: target.x,
                y: target.y,
                angle: endAngle,
                alpha: 1,
                scaleX: 0.82,
                scaleY: 0.82,
                duration: 480,
                ease: "Cubic.easeInOut",
                onComplete: () => {
                  // Disappear tile with fade & sink animation at the rack
                  this.scene.tweens.add({
                    targets: tileBack,
                    scaleX: 0.45,
                    scaleY: 0.45,
                    alpha: 0,
                    duration: 250,
                    ease: "Sine.easeIn",
                    onComplete: () => {
                      tileBack.destroy();
                      completeOne();
                    },
                  });
                },
              });
            },
          });
        },
      });
      /* NEWCODE */
    });
  }

  private createTileBackClone(x: number, y: number, width: number, height: number, angle: number): Phaser.GameObjects.Container {
    const radius = Math.max(4, Math.min(width, height) * 0.12);
    const strokeWidth = Math.max(1, Math.round(Math.min(width, height) * 0.045));
    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
    graphics.lineStyle(strokeWidth, 0xd9d9d9, 1);
    graphics.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
    const innerInset = Math.max(3, Math.min(width, height) * 0.08);
    const innerRadius = Math.max(3, radius - innerInset * 0.35);
    graphics.lineStyle(1, 0xf1f5f9, 1);
    graphics.strokeRoundedRect(-width / 2 + innerInset, -height / 2 + innerInset, width - innerInset * 2, height - innerInset * 2, innerRadius);
    return this.scene.add.container(x, y, [graphics]).setAngle(angle).setDepth(180).setScale(0, 1).setAlpha(1);
  }







  play(
    items: readonly PassAnimationItem[],
    layout: TableLayout,
    onFinished: () => void,
  ): void {
    this.destroy();

    if (!items.length) {
      onFinished();
      return;
    }

    let completed = 0;

    for (const item of items) {
      const start = this.positionForSeat(item.from, layout);
      const end = this.positionForSeat(item.to, layout);
      const preview = this.createPreview(item.tileCount, item.from);

      preview.setPosition(start.x, start.y);
      preview.setDepth(150);

      this.previews.push(preview);

      this.scene.tweens.add({
        targets: preview,
        x: end.x,
        y: end.y,
        duration: 650,
        ease: "Sine.easeInOut",
        onComplete: () => {
          preview.destroy();

          completed++;

          if (completed === items.length) {
            this.previews.length = 0;
            onFinished();
          }
        },
      });
    }
  }

  /**
   * Creates temporary white placeholder tiles.
   */
  private createPreview(tileCount: number, seat: PlayerSeat): Phaser.GameObjects.Container {
    const container = this.scene.add.container(0, 0);
    const isHorizontal = seat === "top" || seat === "bottom";

    const tileWidth = 26;
    const tileHeight = 36;
    const overlap = 13;

    for (let index = 0; index < tileCount; index++) {
      const tile = this.scene.add.rectangle(
        isHorizontal ? index * overlap : 0,
        isHorizontal ? 0 : index * overlap,
        tileWidth,
        tileHeight,
        0xffffff,
        1,
      );

      tile.setStrokeStyle(2, 0xd9d9d9, 1);
      tile.setOrigin(0.5);

      container.add(tile);
    }

    return container;
  }

  /**
   * Calculates where the temporary pass stack should appear for each seat.
   */
  private positionForSeat(seat: PlayerSeat, layout: TableLayout): { x: number; y: number } {
    switch (seat) {
      case "top":
        return {
          x: this.centerX(layout.topExposure),
          y: this.bottom(layout.topExposure) + 18,
        };

      case "right":
        return {
          x: layout.rightExposure.x - 18,
          y: this.centerY(layout.rightExposure),
        };

      case "bottom":
        return {
          x: this.centerX(layout.bottomExposure),
          y: layout.bottomExposure.y - 18,
        };

      case "left":
        return {
          x: this.right(layout.leftExposure) + 18,
          y: this.centerY(layout.leftExposure),
        };
    }
  }

  /**
   * Removes all temporary pass previews.
   */
  destroy(): void {
    for (const preview of this.previews) {
      preview.destroy();
    }

    this.previews.length = 0;
  }

  // OLDCODE
  /*
  animateJokerExchange(
    jokerClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image,
    naturalClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image,
    jokerTarget: { x: number, y: number, scale: number },
    naturalTarget: { x: number, y: number, scale: number },
    duration: number,
    onFinished: () => void
  ): void {
    let completedCount = 0;
    const checkDone = () => {
      completedCount++;
      if (completedCount === 2) {
        jokerClone.destroy();
        naturalClone.destroy();
        onFinished();
      }
    };

    // Tween Joker Clone to naturalTarget
    this.scene.tweens.add({
      targets: jokerClone,
      x: Math.round(naturalTarget.x),
      y: Math.round(naturalTarget.y),
      scaleX: naturalTarget.scale,
      scaleY: naturalTarget.scale,
      duration: duration,
      ease: "Cubic.easeInOut",
      onComplete: checkDone
    });

    // Tween Natural Clone to jokerTarget
    this.scene.tweens.add({
      targets: naturalClone,
      x: Math.round(jokerTarget.x),
      y: Math.round(jokerTarget.y),
      scaleX: jokerTarget.scale,
      scaleY: jokerTarget.scale,
      duration: duration,
      ease: "Cubic.easeInOut",
      onComplete: checkDone
    });
  }
  */
  /* OLDCODE
  animateJokerExchange(
    jokerClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image,
    naturalClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image,
    destJokerPos: { x: number, y: number, scale: number },
    destNaturalPos: { x: number, y: number, scale: number },
    duration: number,
    onFinished: () => void
  ): void {
    let completedCount = 0;
    const checkDone = () => {
      completedCount++;
      if (completedCount === 2) {
        jokerClone.destroy();
        naturalClone.destroy();
        onFinished();
      }
    };

    // Tween Joker Clone to destJokerPos
    this.scene.tweens.add({
      targets: jokerClone,
      x: Math.round(destJokerPos.x),
      y: Math.round(destJokerPos.y),
      scaleX: destJokerPos.scale,
      scaleY: destJokerPos.scale,
      duration: duration,
      ease: "Cubic.easeInOut",
      onComplete: checkDone
    });

    // Tween Natural Clone to destNaturalPos with a tile-flip animation on arrival
    this.scene.tweens.add({
      targets: naturalClone,
      x: Math.round(destNaturalPos.x),
      y: Math.round(destNaturalPos.y),
      scaleY: destNaturalPos.scale,
      duration: duration,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        // Tile-flip effect in exposure area: flip along horizontal axis (scaleX 0 -> target scale)
        this.scene.tweens.add({
          targets: naturalClone,
          scaleX: 0,
          duration: 75,
          ease: "Sine.easeIn",
          yoyo: true,
          onYoyo: () => {
            naturalClone.setScale(destNaturalPos.scale);
          },
          onComplete: checkDone
        });
      }
    });
  }
  OLDCODE */
  /* NEWCODE */
  animateJokerExchange(
    jokerClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image,
    naturalClone: Phaser.GameObjects.Container | Phaser.GameObjects.Image | null,
    destJokerPos: { x: number, y: number, scale: number },
    destNaturalPos: { x: number, y: number, scale: number },
    duration: number,
    onFinished: () => void,
    mode: "double-tap" | "drag-and-drop" = "double-tap"
  ): void {
    // Mode B (Drag-and-Drop): Natural tile already dropped at target zone.
    // Instantly hide natural clone and animate only jokerClone flying downward into player's rack.
    if (mode === "drag-and-drop" || !naturalClone) {
      if (naturalClone && naturalClone.active) {
        naturalClone.destroy();
      }
      this.scene.tweens.add({
        targets: jokerClone,
        x: Math.round(destJokerPos.x),
        y: Math.round(destJokerPos.y),
        scaleX: destJokerPos.scale,
        scaleY: destJokerPos.scale,
        duration: 200,
        ease: "Cubic.easeOut",
        onComplete: () => {
          if (jokerClone && jokerClone.active) {
            jokerClone.destroy();
          }
          onFinished();
        }
      });
      return;
    }

    // Mode A (Double-Tap): Automated simultaneous flight of both clones (250-300ms ease-out).
    // No flips or scaleX modifiers during flight.
    let completedCount = 0;
    const checkDone = () => {
      completedCount++;
      if (completedCount === 2) {
        if (jokerClone && jokerClone.active) jokerClone.destroy();
        if (naturalClone && naturalClone.active) naturalClone.destroy();
        onFinished();
      }
    };

    const flightDuration = Math.min(Math.max(duration || 260, 250), 300);

    // Translate Joker clone down to player rack space
    this.scene.tweens.add({
      targets: jokerClone,
      x: Math.round(destJokerPos.x),
      y: Math.round(destJokerPos.y),
      scaleX: destJokerPos.scale,
      scaleY: destJokerPos.scale,
      duration: flightDuration,
      ease: "Cubic.easeOut",
      onComplete: checkDone
    });

    // Translate Natural clone up to exposure slot
    this.scene.tweens.add({
      targets: naturalClone,
      x: Math.round(destNaturalPos.x),
      y: Math.round(destNaturalPos.y),
      scaleX: destNaturalPos.scale,
      scaleY: destNaturalPos.scale,
      duration: flightDuration,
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
    return rect.x + rect.width / 2;
  }

  private centerY(rect: Rect): number {
    return rect.y + rect.height / 2;
  }

  private right(rect: Rect): number {
    return rect.x + rect.width;
  }

  private bottom(rect: Rect): number {
    return rect.y + rect.height;
  }
}
