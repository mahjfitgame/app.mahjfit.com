import { inject, Service } from "@angular/core";

import { ExposurePanelMode, GameTableConfig, Rect, ResponsiveMetrics, SafeAreaInsets, TableLayout, TileLayout } from "../type";
import { DeviceLayoutState } from "../type";
import { PhaserLayoutDevice } from "./device";
import { ZERO_SAFE_AREA } from "../const";
import { environment } from "../../../../../../../env/env";


@Service({ autoProvided: false })
export class PhaserLayoutGame {
  public readonly deviceLayout = inject(PhaserLayoutDevice);

  compute(
    viewportOrWidth: DeviceLayoutState | number,
    heightOrTileCount: number,
    tileCountOrConfig: number | GameTableConfig,
    configOrSafeArea: GameTableConfig | SafeAreaInsets = ZERO_SAFE_AREA,
    legacySafeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  ): TableLayout {
    const viewport: DeviceLayoutState =
      typeof viewportOrWidth === "number"
        ? {
          width: viewportOrWidth,
          height: heightOrTileCount,
          orientation:
            heightOrTileCount >= viewportOrWidth ? "portrait" : "landscape",
          layout: this.deviceLayout.resolveDeviceLayout(viewportOrWidth, heightOrTileCount),
        }
        : viewportOrWidth;
    const tileCount =
      typeof viewportOrWidth === "number"
        ? (tileCountOrConfig as number)
        : heightOrTileCount;
    const config =
      typeof viewportOrWidth === "number"
        ? (configOrSafeArea as GameTableConfig)
        : (tileCountOrConfig as GameTableConfig);
    const safeArea =
      typeof viewportOrWidth === "number"
        ? legacySafeArea
        : (configOrSafeArea as SafeAreaInsets);

    switch (viewport.layout) {
      case "phone-portrait":
        return this.computeMobilePortrait(
          viewport.width,
          viewport.height,
          tileCount,
          config,
          viewport,
          safeArea,
        );

      case "phone-landscape":
        return this.computeMobileLandscape(
          viewport.width,
          viewport.height,
          tileCount,
          config,
          viewport,
          safeArea,
        );

      case "tablet-portrait":
        return this.computeTabletPortrait(
          viewport.width,
          viewport.height,
          tileCount,
          config,
          viewport,
          safeArea,
        );

      case "tablet-landscape":
        return this.computeTabletLandscape(
          viewport.width,
          viewport.height,
          tileCount,
          config,
          viewport,
          safeArea,
        );

      default:
        return this.computeDesktopLandscape(
          viewport.width,
          viewport.height,
          tileCount,
          config,
          viewport,
          safeArea,
        );
    }
  }
  computeDesktopLandscape(
    width: number,
    height: number,
    tileCount: number,
    config: GameTableConfig,
    viewport: DeviceLayoutState,
    safeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  ): TableLayout {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new Error(`Invalid canvas size ${width}x${height}`);
    }

    const safeTop = Math.max(0, safeArea.top);
    const safeRight = Math.max(0, safeArea.right);
    const safeBottom = Math.max(0, safeArea.bottom);
    const safeLeft = Math.max(0, safeArea.left);

    const safeWidth = Math.max(1, width - safeLeft - safeRight);
    const safeHeight = Math.max(1, height - safeTop - safeBottom);
    const safeCenterX = safeLeft + safeWidth / 2;

    const count = Math.max(tileCount, 14);
    const metrics = this.computeResponsiveMetrics(safeWidth, safeHeight, viewport);

    /**
     * PSD reference is landscape 1920x1080.
     * Use proportional layout for desktop/tablet landscape.
     */
    const s = Math.min(safeWidth / 1920, safeHeight / 1080);

    const hudHeight = this.clamp(safeHeight * 0.075, 58, 86);

    /* OLDCODE
    const tableOuterInset = 0; //safeHeight * 0.04; // Increased inset for more blue area
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + hudHeight, // Treat the header as the top space; no extra blue inset here
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - hudHeight - tableOuterInset, // Only subtract inset for the bottom
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 2px space from all sides on desktop landscape
    const tableOuterInset = 2;
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + tableOuterInset,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset * 2,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Table outer spans edge-to-edge so table background covers the entire canvas with no blue border
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Table outer spans full canvas height and width so table felt covers the entire screen with no top/bottom gaps
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: 0,
      width: safeWidth,
      height: height,
    };
    /* NEWCODE */
    /* OLDCODE
    // 2px space between screen edge and exposure panels showing table felt background
    const tableEdgeSpace = 2;
    OLDCODE */
    /* NEWCODE */
    // 5px space between screen edge and exposure panels showing table felt background
    /* OLDCODE
    const tableEdgeSpace = 5;
    OLDCODE */
    /* NEWCODE */
    // 4px table border + 5px pink felt space between border and exposure panels/bottom rack
    /* OLDCODE
    const tableEdgeSpace = 9;
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 16px table border + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace = 21;
    OLDCODE */
    /* NEWCODE */
    // Responsive table border (8-16px) + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace =
      Math.round(this.clamp(Math.min(tableOuter.width, tableOuter.height) * 0.014, 8, 16)) + 5;
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */

    /*
    
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + hudHeight,
      width: safeWidth - tableOuterInset * 2, //safeWidth * 0.976,
      height: safeHeight - hudHeight - tableOuterInset, // safeHeight * 0.012
    };
    */

    /**
     * PSD player exposure/rack panels.
     *
     * The side panels in the PSD are tall rails that run almost the full
     * playable board height. The top/bottom panels are wide rack trays
     * with a dark tile area and a name strip.
     * Now, want to set the side exposure depth insteaf of blue border
     */

    /* OLDCODE
    const tableEdgeInset = this.tableEdgeInset(tableOuter);

    // Unify padding on all 4 sides based on user feedback.
    // Base inset + a slight increase (10px) to make the bottom gap a bit larger as requested,
    // and applied equally to all sides for perfect symmetry.
    const uniformPadding = tableEdgeInset + 10;

    const spaceBetweenExposuresAndTable = safeHeight * 0.04;

    let innerLeft, innerTop, innerRight, innerBottom;
    if (environment.DEBUG) {
      innerLeft = tableOuter.x + uniformPadding + spaceBetweenExposuresAndTable;
      innerTop = tableOuter.y + uniformPadding + spaceBetweenExposuresAndTable;
      innerRight = tableOuter.x + tableOuter.width - uniformPadding - spaceBetweenExposuresAndTable;
      innerBottom = tableOuter.y + tableOuter.height - uniformPadding;
    } else {
      innerLeft = tableOuter.x + uniformPadding;
      innerTop = tableOuter.y + uniformPadding;
      innerRight = tableOuter.x + tableOuter.width - uniformPadding;
      innerBottom = tableOuter.y + tableOuter.height - uniformPadding;

    }

    const sideExposureWidth = this.clamp(
      tableOuter.width * 0.074,
      116,
      154,
    );

    const sideExposureY = innerTop;
    const sideExposureHeight = innerBottom - sideExposureY;

    const leftExposure: Rect = {
      x: innerLeft,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: innerRight - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const topExposureWidth = this.clamp(
      tableOuter.width * 0.465,
      720,
      900,
    );

    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: innerTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    const bottomExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const rackHeight = this.clamp(
      safeHeight * 0.135,
      metrics.isTablet ? 104 : 118,
      metrics.isTablet ? 140 : 158,
    );

    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.13,
      y: innerBottom - rackHeight,
      width: tableOuter.width * 0.74,
      height: rackHeight,
    };

    // The tile sprite has some padding/shadow at the bottom, so its visual bottom is ~96% of its height.
    // We compute a dynamic offset based on the ACTUAL calculated tile height, so it perfectly anchors 
    // the visual bottom of the tiles to the side exposures, regardless of how the screen resizes!
    const dummyTileLayout = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPadding = this.clamp(rackHeight * 0.025, 1, 6);
    const tileBottomOffset = rackHeight - (rackTopPadding + dummyTileLayout.height * 0.96);

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffset,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tableEdgeInset,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const tableEdgeInset = this.tableEdgeInset(tableOuter);

    const rackHeight = this.clamp(
      safeHeight * 0.135,
      metrics.isTablet ? 104 : 118,
      metrics.isTablet ? 140 : 158,
    );

    /* OLDCODE
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.13,
      y: tableOuter.y + tableOuter.height - rackHeight,
      width: tableOuter.width * 0.74,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.13,
      y: tableOuter.y + tableOuter.height - rackHeight - tableEdgeSpace,
      width: tableOuter.width * 0.74,
      height: rackHeight,
    };
    /* NEWCODE */

    const dummyTileLayout = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPadding = this.clamp(rackHeight * 0.025, 1, 6);
    /* OLDCODE
    const tileBottomOffset = rackHeight - (rackTopPadding + dummyTileLayout.height * 0.96);
    OLDCODE */
    /* NEWCODE */
    const tileBottomOffset = rackHeight - (rackTopPadding + dummyTileLayout.height);
    /* NEWCODE */

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffset,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };

    /* OLDCODE
    const sideExposureWidth = this.clamp(
      tableOuter.width * 0.074,
      116,
      154,
    );
    OLDCODE */
    /* NEWCODE */
    const bottomExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );
    const bottomInnerHeight =
      bottomExposureHeight *
      (1 - this.bottomExposureLipRatio("desktop") - this.exposureNameStripRatio("desktop"));
    const opponentThickness = Math.ceil(
      (bottomInnerHeight + 2) /
      (1 - this.exposureLipRatio("desktop") - this.exposureNameStripRatio("desktop")),
    );
    const sideExposureWidth = opponentThickness;
    /* NEWCODE */

    /* OLDCODE
    // Left and right exposures start at tableOuter.y with 0 gap to table sides,
    // and extend down to the top of the bottom rack
    const sideExposureY = tableOuter.y;
    const sideExposureHeight = bottomRack.y - sideExposureY;

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Left and right exposures have 2px space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + tableEdgeSpace;
    const sideExposureHeight = bottomRack.y - sideExposureY;

    const leftExposure: Rect = {
      x: tableOuter.x + tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth - tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */

    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));

    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = topExposureHeight;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const exposureGap = this.exposurePanelGap(tableOuter);
    OLDCODE */
    /* NEWCODE */
    // Double the space between side exposures and top/bottom exposures only on desktop
    const exposureGap = this.exposurePanelGap(tableOuter) * 2;
    /* NEWCODE */
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);

    /* OLDCODE
    const topExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );
    OLDCODE */
    /* OLDCODE
    const bottomExposureHeight = this.clamp(
      tableOuter.height * 0.135,
      108,
      145,
    );
    const topExposureHeight = Math.round(bottomExposureHeight * 0.88);
    OLDCODE */
    /* NEWCODE */
    const topExposureHeight = opponentThickness;
    /* NEWCODE */

    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + safeTop + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /* OLDCODE
    const bottomExposureHeight = topExposureHeight;
    OLDCODE */

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
     * Discard area should be mostly invisible felt space.
     */
    /* OLDCODE
    const discardPanelGap = this.discardPanelGap(tableOuter);
    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + tableOuter.width * 0.055,
      y: topExposure.y + topExposure.height + discardPanelGap,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        tableOuter.width * 0.11,
      height:
        bottomExposure.y -
        (topExposure.y + topExposure.height) -
        discardPanelGap * 2,
    };
    OLDCODE */
    /* NEWCODE */
    const discardPanelGap = this.discardPanelGap(tableOuter);
    // Expand discard area by reducing horizontal margin from 0.055 to 0.015
    const discardAreaInsetX = tableOuter.width * 0.015;
    /* OLDCODE
    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: topExposure.y + topExposure.height + discardPanelGap,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height:
        bottomExposure.y -
        (topExposure.y + topExposure.height) -
        discardPanelGap * 2,
    };
    OLDCODE */
    /* NEWCODE */
    const discardAreaTop = topExposure.y + topExposure.height + Math.max(discardPanelGap, 38);
    /* OLDCODE
    const discardAreaBottom = bottomExposure.y - discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaBottom = bottomExposure.y - Math.max(discardPanelGap, 50);
    /* NEWCODE */
    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height: Math.max(120, discardAreaBottom - discardAreaTop),
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
     * Center white action card from PSD.
     */
    const instructionWidth = this.clamp(tableOuter.width * 0.13, 220, 280);
    const instructionHeight = this.clamp(tableOuter.height * 0.11, 100, 130);

    const instructionBar: Rect = {
      x: bottomExposure.x,
      y: bottomExposure.y,
      width: bottomExposure.width,
      height: bottomExposure.height * this.bottomExposureLipRatio("desktop"),
    };

    const passButtonWidth = this.clamp(instructionWidth * 0.35, 70, 95);
    const passButtonHeight = this.clamp(instructionHeight * 0.25, 24, 32);

    const passButton: Rect = {
      x: Math.round(safeCenterX - passButtonWidth / 2),
      y: Math.round(bottomExposure.y - passButtonHeight - tableEdgeInset),
      width: passButtonWidth,
      height: passButtonHeight,
    };

    const hud: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: hudHeight,
    };

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);

    const labelY = this.horizontalLabelCenterRatio("desktop");
    const leftLabelX = this.leftLabelCenterRatio("desktop");
    const rightLabelX = this.rightLabelCenterRatio("desktop");

    return {
      canvas: { x: 0, y: 0, width, height },
      tableOuter,
      discardArea,
      topExposure,
      rightExposure,
      bottomExposure,
      leftExposure,
      hud,
      instructionBar,
      passButton,
      bottomRack,
      bottomTileLayout,

      /**
       * Labels are placed like the PSD.
       */
      topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * labelY,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * leftLabelX,
        y: leftExposure.y + leftExposure.height / 2,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * rightLabelX,
        y: rightExposure.y + rightExposure.height / 2,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * labelY,
      },

      isMobile: metrics.isMobile,
      metrics,
    };
  }
  private computeTabletPortrait(
    width: number,
    height: number,
    tileCount: number,
    config: GameTableConfig,
    viewport: DeviceLayoutState,
    safeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  ): TableLayout {
    const safeTop = Math.max(0, safeArea.top);
    const safeRight = Math.max(0, safeArea.right);
    const safeBottom = Math.max(0, safeArea.bottom);
    const safeLeft = Math.max(0, safeArea.left);

    const safeWidth = Math.max(1, width - safeLeft - safeRight);
    const safeHeight = Math.max(1, height - safeTop - safeBottom);
    const safeCenterX = safeLeft + safeWidth / 2;

    const count = Math.max(tileCount, 14);
    const metrics = this.computeResponsiveMetrics(safeWidth, safeHeight, viewport);

    /**
     * Tablet portrait:
     * Do not scale desktop directly.
     * Keep PSD style, but reduce side panels/top/bottom exposure and give rack/discard clean space.
     */
    const hudHeight = this.clamp(safeHeight * 0.062, 54, 68);

    const tableOuterInset = safeHeight * 0.018;
    /* OLDCODE
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + hudHeight,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - hudHeight - tableOuterInset,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 2px space from all sides on tablet portrait
    const tableOuterInsetTabletPortrait = 2;
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInsetTabletPortrait,
      y: safeTop + tableOuterInsetTabletPortrait,
      width: safeWidth - tableOuterInsetTabletPortrait * 2,
      height: safeHeight - tableOuterInsetTabletPortrait * 2,
    };
    OLDCODE */
    /* NEWCODE */
    // Table outer spans edge-to-edge so table background covers the entire canvas with no blue border
    const tableOuterInsetTabletPortrait = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    /* OLDCODE
    // 2px space between screen edge and exposure panels showing table felt background
    const tableEdgeSpace = 2;
    OLDCODE */
    /* NEWCODE */
    // 5px space between screen edge and exposure panels showing table felt background
    /* OLDCODE
    const tableEdgeSpace = 5;
    OLDCODE */
    /* NEWCODE */
    // 4px table border + 5px pink felt space between border and exposure panels/bottom rack
    /* OLDCODE
    const tableEdgeSpace = 9;
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 16px table border + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace = 21;
    OLDCODE */
    /* NEWCODE */
    // Responsive table border (8-16px) + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace =
      Math.round(this.clamp(Math.min(tableOuter.width, tableOuter.height) * 0.014, 8, 16)) + 5;
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /*
    const tableOuter: Rect = {
      x: safeLeft + safeWidth * 0.028, // safeWidth * 0.028
      y: safeTop + hudHeight + safeHeight * 0.008,
      width: safeWidth * 0.944,
      height: safeHeight - hudHeight - safeBottom - safeHeight * 0.018,
    };
    */

    const tablePadX = this.tableEdgeInset(tableOuter);
    const tablePadTop = tablePadX;
    const tablePadBottom = tablePadX;

    const rackHeight = this.clamp(safeHeight * 0.105, 86, 118);
    /* OLDCODE
    const bottomRackBottomInset = tablePadX;
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.055,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width * 0.890,
      height: rackHeight,
    };

    // Shift bottomRack down dynamically based on tile height to perfectly align with side exposures
    const dummyTileLayoutPortrait = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPaddingPortrait = this.clamp(rackHeight * 0.025, 1, 6);
    const tileBottomOffsetPortrait = rackHeight - (rackTopPaddingPortrait + dummyTileLayoutPortrait.height * 0.96);

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffsetPortrait,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.055,
      /* OLDCODE
      y: height - safeBottom - rackHeight,
      OLDCODE */
      /* NEWCODE */
      y: tableOuter.y + tableOuter.height - rackHeight - tableEdgeSpace,
      /* NEWCODE */
      width: tableOuter.width * 0.890,
      height: rackHeight,
    };

    // Shift bottomRack down dynamically based on tile height to start right from the bottom end
    const dummyTileLayoutPortrait = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPaddingPortrait = this.clamp(rackHeight * 0.025, 1, 6);
    const tileBottomOffsetPortrait = rackHeight - (rackTopPaddingPortrait + dummyTileLayoutPortrait.height);

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffsetPortrait,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };
    /* NEWCODE */

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);
    const bottomPanelRatios =
      this.bottomExposureLipRatio("tablet") + this.exposureNameStripRatio("tablet");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );
    const normalPanelRatios =
      this.exposureLipRatio("tablet") + this.exposureNameStripRatio("tablet");
    /* OLDCODE
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );
    OLDCODE */
    /* NEWCODE */
    const exposureThickness = Math.ceil(
      (Math.round(bottomTileLayout.height * 0.90) + 2) / (1 - normalPanelRatios),
    );
    /* NEWCODE */

    /**
     * Top exposure:
     * Smaller than desktop, centered, with enough inner area.
     */
    /* OLDCODE
    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width * 0.90,
      0.56,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePadTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePadX,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };

    const sideExposureWidth = exposureThickness;

    const sideExposureY =
      topExposure.y + topExposure.height + tableOuter.height * 0.050;

    const sideExposureBottom = bottomExposure.y - tablePadX;

    const sideExposureHeight = Math.max(
      260,
      sideExposureBottom - sideExposureY,
    );

    const leftExposure: Rect = {
      x: tableOuter.x + tablePadX,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - tablePadX - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const sideExposureWidth = exposureThickness;

    /* OLDCODE
    // Left and right exposures start at tableOuter.y with 0 gap to table sides,
    // and extend down to the top of bottomRack
    const sideExposureY = tableOuter.y;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Left and right exposures have 2px space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    OLDCODE */
    /* NEWCODE */
    // Left and right exposures have space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + safeTop + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    /* NEWCODE */

    const leftExposure: Rect = {
      x: tableOuter.x + tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth - tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */

    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + safeTop + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
     * Discard/play area:
     * Use remaining center space, never overlap the card/rack panels.
     */
    /* OLDCODE
    const discardPanelGap = this.discardPanelGap(tableOuter);
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;

    const discardAreaBottom = bottomExposure.y - discardPanelGap;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + tableOuter.width * 0.055,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        tableOuter.width * 0.110,
      height: Math.max(130, discardAreaBottom - discardAreaTop),
    };
    OLDCODE */
    /* NEWCODE */
    const discardPanelGap = this.discardPanelGap(tableOuter);
    /* OLDCODE
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaTop = topExposure.y + topExposure.height + Math.max(discardPanelGap, 38);
    /* NEWCODE */
    /* OLDCODE
    const discardAreaBottom = bottomExposure.y - discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaBottom = bottomExposure.y - Math.max(discardPanelGap, 50);
    /* NEWCODE */
    const discardAreaInsetX = tableOuter.width * 0.015;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height: Math.max(130, discardAreaBottom - discardAreaTop),
    };
    /* NEWCODE */

    /**
     * Instruction popup:
     * Tablet portrait can use a comfortable mid-size card.
     */
    const instructionWidth = this.clamp(
      tableOuter.width * 0.30,
      190,
      270,
    );

    const instructionHeight = this.clamp(
      tableOuter.height * 0.085,
      90,
      120,
    );

    const instructionBar: Rect = {
      x: bottomExposure.x,
      y: bottomExposure.y,
      width: bottomExposure.width,
      height: bottomExposure.height * this.bottomExposureLipRatio("tablet"),
    };

    const passButtonWidth = this.clamp(
      instructionWidth * 0.350,
      60,
      85,
    );

    const passButtonHeight = this.clamp(
      instructionHeight * 0.250,
      22,
      30,
    );

    const passButton: Rect = {
      x: Math.round(safeCenterX - passButtonWidth / 2),
      y: Math.round(bottomExposure.y - passButtonHeight - tablePadX),
      width: passButtonWidth,
      height: passButtonHeight,
    };

    const hud: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: hudHeight,
    };

    /**
     * Tablet strip ratio comes from exposure-panel.tokens.ts.
     * Centers label exactly inside each name strip.
     */
    const labelY = this.horizontalLabelCenterRatio("tablet");
    const leftLabelX = this.leftLabelCenterRatio("tablet");
    const rightLabelX = this.rightLabelCenterRatio("tablet");

    return {
      canvas: { x: 0, y: 0, width, height },
      tableOuter,
      discardArea,
      topExposure,
      rightExposure,
      bottomExposure,
      leftExposure,
      hud,
      instructionBar,
      passButton,
      bottomRack,
      bottomTileLayout,

      topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * labelY,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * leftLabelX,
        y: leftExposure.y + leftExposure.height / 2,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * rightLabelX,
        y: rightExposure.y + rightExposure.height / 2,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * labelY,
      },

      isMobile: false,
      metrics,
    };
  }
  private computeTabletLandscape(
    width: number,
    height: number,
    tileCount: number,
    config: GameTableConfig,
    viewport: DeviceLayoutState,
    safeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  ): TableLayout {
    const safeTop = Math.max(0, safeArea.top);
    const safeRight = Math.max(0, safeArea.right);
    const safeBottom = Math.max(0, safeArea.bottom);
    const safeLeft = Math.max(0, safeArea.left);

    const safeWidth = Math.max(1, width - safeLeft - safeRight);
    const safeHeight = Math.max(1, height - safeTop - safeBottom);
    const safeCenterX = safeLeft + safeWidth / 2;

    const count = Math.max(tileCount, 14);
    const metrics = this.computeResponsiveMetrics(safeWidth, safeHeight, viewport);

    /**
     * Tablet landscape:
     * Keep desktop PSD style, but reduce panel dominance and prevent overlap.
     */
    const hudHeight = this.clamp(safeHeight * 0.070, 52, 66);

    const tableOuterInset = safeHeight * 0.025;
    /* OLDCODE
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + hudHeight,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - hudHeight - tableOuterInset,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 2px space from all sides on tablet landscape
    const tableOuterInsetTabletLandscape = 2;
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInsetTabletLandscape,
      y: safeTop + tableOuterInsetTabletLandscape,
      width: safeWidth - tableOuterInsetTabletLandscape * 2,
      height: safeHeight - tableOuterInsetTabletLandscape * 2,
    };
    OLDCODE */
    /* NEWCODE */
    // Table outer spans edge-to-edge so table background covers the entire canvas with no blue border
    const tableOuterInsetTabletLandscape = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    /* OLDCODE
    // 2px space between screen edge and exposure panels showing table felt background
    const tableEdgeSpace = 2;
    OLDCODE */
    /* NEWCODE */
    // 5px space between screen edge and exposure panels showing table felt background
    /* OLDCODE
    const tableEdgeSpace = 5;
    OLDCODE */
    /* NEWCODE */
    // 4px table border + 5px pink felt space between border and exposure panels/bottom rack
    /* OLDCODE
    const tableEdgeSpace = 9;
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 16px table border + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace = 21;
    OLDCODE */
    /* NEWCODE */
    // Responsive table border (8-16px) + 5px pink felt space between border and exposure panels/bottom rack
    const tableEdgeSpace =
      Math.round(this.clamp(Math.min(tableOuter.width, tableOuter.height) * 0.014, 8, 16)) + 5;
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /*
    const tableOuter: Rect = {
          x: safeLeft + safeWidth * 0.025,
          y: safeTop + hudHeight + safeHeight * 0.010,
          width: safeWidth * 0.950,
          height: safeHeight - hudHeight - safeBottom - safeHeight * 0.025,
        };
    
    */

    const tablePadX = this.tableEdgeInset(tableOuter);
    const tablePadTop = tablePadX;
    const tablePadBottom = tablePadX;

    const rackHeight = this.clamp(safeHeight * 0.120, 86, 112);
    /* OLDCODE
    const provisionalBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.105,
      y: tableOuter.y + tableOuter.height - rackHeight - tablePadBottom,
      width: tableOuter.width * 0.790,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const provisionalBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.105,
      /* OLDCODE
      y: height - safeBottom - rackHeight,
      OLDCODE */
      /* NEWCODE */
      y: tableOuter.y + tableOuter.height - rackHeight - tableEdgeSpace,
      /* NEWCODE */
      width: tableOuter.width * 0.790,
      height: rackHeight,
    };
    /* NEWCODE */
    const provisionalTileLayout = this.computeTileLayout(
      provisionalBottomRack,
      count,
      width,
      config,
    );
    const panelRatios =
      this.exposureLipRatio("tablet") + this.exposureNameStripRatio("tablet");
    const provisionalExposureThickness = Math.ceil(
      (provisionalTileLayout.height + 2) / (1 - panelRatios),
    );
    const rackSideGutter = this.clamp(tableOuter.width * 0.014, 10, 18);
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tablePadX + provisionalExposureThickness + rackSideGutter,
      y: provisionalBottomRack.y,
      width: Math.max(
        1,
        tableOuter.width -
        2 * (tablePadX + provisionalExposureThickness + rackSideGutter),
      ),
      height: rackHeight,
    };

    // Shift bottomRack down dynamically based on tile height to perfectly align with side exposures
    const dummyTileLayoutLandscape = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPaddingLandscape = this.clamp(rackHeight * 0.025, 1, 6);
    /* OLDCODE
    const tileBottomOffsetLandscape = rackHeight - (rackTopPaddingLandscape + dummyTileLayoutLandscape.height * 0.96);
    OLDCODE */
    /* NEWCODE */
    const tileBottomOffsetLandscape = rackHeight - (rackTopPaddingLandscape + dummyTileLayoutLandscape.height);
    /* NEWCODE */

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffsetLandscape,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);
    const bottomPanelRatios =
      this.bottomExposureLipRatio("tablet") + this.exposureNameStripRatio("tablet");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );
    const normalPanelRatios =
      this.exposureLipRatio("tablet") + this.exposureNameStripRatio("tablet");
    /* OLDCODE
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );
    OLDCODE */
    /* NEWCODE */
    const exposureThickness = Math.ceil(
      (Math.round(bottomTileLayout.height * 0.90) + 2) / (1 - normalPanelRatios),
    );
    /* NEWCODE */

    /**
     * Top exposure:
     * Wider than phone landscape, smaller than desktop.
     */
    /* OLDCODE
    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width - 2 * (tablePadX + exposureThickness + 4),
      0.46,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePadTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePadX,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };

    const sideExposureWidth = exposureThickness;

    const sideExposureY = tableOuter.y + tablePadX;

    const sideExposureBottom =
      tableOuter.y + tableOuter.height - tablePadX;

    const sideExposureHeight = Math.max(
      220,
      sideExposureBottom - sideExposureY,
    );

    const leftExposure: Rect = {
      x: tableOuter.x + tablePadX,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - tablePadX - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const sideExposureWidth = exposureThickness;

    /* OLDCODE
    // Left and right exposures start at tableOuter.y with 0 gap to table sides,
    // and extend down to the top of bottomRack
    const sideExposureY = tableOuter.y;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Left and right exposures have 2px space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    OLDCODE */
    /* NEWCODE */
    // Left and right exposures have space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + safeTop + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    /* NEWCODE */

    const leftExposure: Rect = {
      x: tableOuter.x + tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth - tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */

    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + safeTop + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
     * Discard/play area:
     * Remaining center area, protected from panels.
     */
    /* OLDCODE
    const discardPanelGap = this.discardPanelGap(tableOuter);
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap + 35;

    const discardAreaBottom = bottomExposure.y - discardPanelGap;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + tableOuter.width * 0.055,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        tableOuter.width * 0.110,
      height: Math.max(120, discardAreaBottom - discardAreaTop),
    };
    OLDCODE */
    /* NEWCODE */
    const discardPanelGap = this.discardPanelGap(tableOuter);
    // Remove arbitrary +35 to allow full vertical discard height
    /* OLDCODE
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaTop = topExposure.y + topExposure.height + Math.max(discardPanelGap, 38);
    /* NEWCODE */
    /* OLDCODE
    const discardAreaBottom = bottomExposure.y - discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaBottom = bottomExposure.y - Math.max(discardPanelGap, 50);
    /* NEWCODE */
    const discardAreaInsetX = tableOuter.width * 0.015;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height: Math.max(135, discardAreaBottom - discardAreaTop),
    };
    /* NEWCODE */

    /**
     * Instruction card:
     * Comfortable tablet size; positioned in center without overlap.
     */
    const instructionWidth = this.clamp(
      tableOuter.width * 0.16,
      175,
      240,
    );

    const instructionHeight = this.clamp(
      tableOuter.height * 0.150,
      72,
      105,
    );

    const instructionBar: Rect = {
      x: bottomExposure.x,
      y: bottomExposure.y,
      width: bottomExposure.width,
      height: bottomExposure.height * this.bottomExposureLipRatio("tablet"),
    };

    const passButtonWidth = this.clamp(
      instructionWidth * 0.350,
      60,
      85,
    );

    const passButtonHeight = this.clamp(
      instructionHeight * 0.250,
      20,
      28,
    );

    const passButton: Rect = {
      x: Math.round(safeCenterX - passButtonWidth / 2),
      y: Math.round(bottomExposure.y - passButtonHeight - tablePadX),
      width: passButtonWidth,
      height: passButtonHeight,
    };

    const hud: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: hudHeight,
    };

    /**
     * Tablet uses the shared tablet exposure strip ratio.
     */
    const labelY = this.horizontalLabelCenterRatio("tablet");
    const leftLabelX = this.leftLabelCenterRatio("tablet");
    const rightLabelX = this.rightLabelCenterRatio("tablet");

    return {
      canvas: { x: 0, y: 0, width, height },
      tableOuter,
      discardArea,
      topExposure,
      rightExposure,
      bottomExposure,
      leftExposure,
      hud,
      instructionBar,
      passButton,
      bottomRack,
      bottomTileLayout,

      topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * labelY,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * leftLabelX,
        y: leftExposure.y + leftExposure.height / 2,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * rightLabelX,
        y: rightExposure.y + rightExposure.height / 2,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * labelY,
      },

      isMobile: false,
      metrics,
    };
  }
  private computeMobileLandscape(
    width: number,
    height: number,
    tileCount: number,
    config: GameTableConfig,
    viewport: DeviceLayoutState,
    safeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  ): TableLayout {
    const safeTop = Math.max(0, safeArea.top);
    const safeRight = Math.max(0, safeArea.right);
    const safeBottom = Math.max(0, safeArea.bottom);
    const safeLeft = Math.max(0, safeArea.left);

    const safeWidth = Math.max(1, width - safeLeft - safeRight);
    const safeHeight = Math.max(1, height - safeTop - safeBottom);
    const safeCenterX = safeLeft + safeWidth / 2;

    const count = Math.max(tileCount, 14);
    const metrics = this.computeResponsiveMetrics(safeWidth, safeHeight, viewport);

    // TEMP: remove after verifying
    //console.log("USING MOBILE LANDSCAPE LAYOUT", width, height);

    /**
    * Mobile landscape is very height-constrained.
    * Do not scale the desktop PSD directly.
    */
    const hudHeight = this.clamp(safeHeight * 0.105, 40, 48);



    /* OLDCODE
    // Match the mobile page-blue gutter to the table's black edge thickness.
    // Use the shorter viewport side so portrait and landscape stay consistent.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Remove outer table border insets on mobile landscape so the table spans edge-to-edge
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // 2px space from all sides on mobile landscape
    const tableOuterInset = 2;
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      y: safeTop + tableOuterInset,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset * 2,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Table outer spans edge-to-edge so table background covers the entire canvas with no blue border
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Table outer spans full canvas height and width so table felt covers the entire screen with no top/bottom gaps
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: 0,
      width: safeWidth,
      height: height,
    };
    /* NEWCODE */
    /* OLDCODE
    // 2px space between screen edge and exposure panels showing table felt background
    const tableEdgeSpace = 2;
    OLDCODE */
    /* NEWCODE */
    // 5px space between screen edge and exposure panels showing table felt background
    const tableEdgeSpace = 5;
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /*
    const tableOuter: Rect = {
      x: safeLeft + safeWidth * 0.020,
      y: safeTop + hudHeight + safeHeight * 0.010,
      width: safeWidth * 0.960,
      height: safeHeight - hudHeight - safeBottom - safeHeight * 0.030,
    };
    */

    const tablePadX = this.tableEdgeInset(tableOuter);
    const tablePadTop = tablePadX;
    const tablePadBottom = tablePadX;
    const mobileRackBottomInset = Math.max(4, tablePadBottom - 4);

    //const rackHeight = this.clamp(safeHeight * 0.135, 44, 58); //OLDCODE
    const rackHeight = this.clamp(safeHeight * 0.16, 54, 70);
    /* OLDCODE
    const bottomRack: Rect = {
      //x: tableOuter.x + tableOuter.width * 0.180, //OLDCODE
      x: tableOuter.x + tableOuter.width * 0.15,
      y: tableOuter.y + tableOuter.height - rackHeight - mobileRackBottomInset,
      //width: tableOuter.width * 0.640, //OLDCODE
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };
    OLDCODE */
    /* OLDCODE
    const bottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.15,
      y: height - safeBottom - rackHeight - mobileRackBottomInset,
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + tableOuter.width * 0.15,
      //y: height - safeBottom - rackHeight,
      y: height - rackHeight,
      width: tableOuter.width * 0.70,
      height: rackHeight,
    };

    const dummyTileLayout = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const rackTopPadding = this.clamp(rackHeight * 0.025, 1, 6);
    const tileBottomOffset = rackHeight - (rackTopPadding + dummyTileLayout.height);

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffset,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };
    /* NEWCODE */

    const bottomTileLayout = this.computeTileLayout(bottomRack, count, width, config);
    const bottomPanelRatios =
      this.bottomExposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );

    const normalPanelRatios =
      this.exposureLipRatio("mobile-landscape") +
      this.exposureNameStripRatio("mobile-landscape");
    // The rendered inner horizontal tray is exactly one rack-tile high.
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );

    /**
    * Top exposure:
    * Smaller and lower than before, with clear gap from table border.
    */
    /* OLDCODE
    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width - 2 * (tablePadX + exposureThickness + 4),
      0.36,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePadTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    // Keep the bottom tray the same thickness as the top/side exposures.
    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - tablePadX,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };

    const sideExposureWidth = exposureThickness;

    const sideExposureY = tableOuter.y + tablePadX;

    const sideExposureBottom =
      tableOuter.y + tableOuter.height - tablePadX;

    const finalSideExposureHeight = Math.max(
      80,
      sideExposureBottom - sideExposureY,
    );

    const leftExposure: Rect = {
      x: tableOuter.x + tablePadX,
      y: sideExposureY,
      width: sideExposureWidth,
      height: finalSideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - tablePadX - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: finalSideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const sideExposureWidth = exposureThickness;

    /* OLDCODE
    // Left and right exposures start at tableOuter.y with 0 gap to table sides,
    // and extend down to the top of bottomRack
    const sideExposureY = tableOuter.y;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    // Left and right exposures have 2px space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    OLDCODE */
    /* NEWCODE */
    // Left and right exposures have space from table sides and top, extending down to bottom rack
    const sideExposureY = tableOuter.y + safeTop + tableEdgeSpace;
    const sideExposureHeight = Math.max(1, bottomRack.y - sideExposureY);
    /* NEWCODE */

    const leftExposure: Rect = {
      x: tableOuter.x + tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth - tableEdgeSpace,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */

    /* OLDCODE
    // Top and bottom exposures span full width between left and right exposures
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width));
    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter);
    // Top and bottom exposures fit between side rails with responsive gap on each side
    const horizontalExposureWidth = Math.max(1, rightExposure.x - (leftExposure.x + leftExposure.width) - exposureGap * 2);
    const topExposureHeight = exposureThickness;

    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const topExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: tableOuter.y + safeTop + tableEdgeSpace,
      width: horizontalExposureWidth,
      height: topExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    const bottomExposureHeight = bottomExposureThickness;

    const bottomExposure: Rect = {
      x: leftExposure.x + leftExposure.width + exposureGap,
      y: bottomRack.y - bottomExposureHeight,
      width: horizontalExposureWidth,
      height: bottomExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
    * Discard area:
    * Centered available space, not allowed to overlap panels.
    */
    /* OLDCODE
    const discardPanelGap = this.discardPanelGap(tableOuter);
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;

    const discardAreaBottom = bottomExposure.y - discardPanelGap;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + tableOuter.width * 0.040,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        tableOuter.width * 0.080,
      height: Math.max(48, discardAreaBottom - discardAreaTop),
    };
    OLDCODE */
    /* NEWCODE */
    const discardPanelGap = this.discardPanelGap(tableOuter);
    /* OLDCODE
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaTop = topExposure.y + topExposure.height + Math.max(discardPanelGap, 38);
    /* NEWCODE */
    const discardAreaBottom = bottomExposure.y - discardPanelGap;
    const discardAreaInsetX = tableOuter.width * 0.012;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height: Math.max(52, discardAreaBottom - discardAreaTop),
    };
    /* NEWCODE */

    /**
    * Instruction card:
    * Smaller and placed in the free center area.
    */
    const instructionWidth = this.clamp(
      tableOuter.width * 0.17,
      115,
      165,
    );

    const instructionHeight = this.clamp(
      tableOuter.height * 0.14,
      40,
      56,
    );

    const instructionBar: Rect = {
      x: bottomExposure.x,
      y: bottomExposure.y,
      width: bottomExposure.width,
      height: bottomExposure.height * this.bottomExposureLipRatio("mobile-landscape"),
    };

    const passButtonWidth = this.clamp(
      instructionWidth * 0.350,
      60,
      85,
    );

    const passButtonHeight = this.clamp(
      instructionHeight * 0.250,
      14,
      20,
    );

    const passButton: Rect = {
      x: Math.round(safeCenterX - passButtonWidth / 2),
      y: Math.round(bottomExposure.y - passButtonHeight - tablePadX),
      width: passButtonWidth,
      height: passButtonHeight,
    };

    const hud: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: hudHeight,
    };

    const labelY = this.horizontalLabelCenterRatio("mobile-landscape");
    const leftLabelX = this.leftLabelCenterRatio("mobile-landscape");
    const rightLabelX = this.rightLabelCenterRatio("mobile-landscape");

    return {
      canvas: { x: 0, y: 0, width, height },
      tableOuter,
      discardArea,
      topExposure,
      rightExposure,
      bottomExposure,
      leftExposure,
      hud,
      instructionBar,
      passButton,
      bottomRack,
      bottomTileLayout,

      /* topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * 0.925,
      }, */

      /* leftLabel: {
        x: leftExposure.x + leftExposure.width * 0.875,
        y: leftExposure.y + leftExposure.height * 0.5,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * 0.125,
        y: rightExposure.y + rightExposure.height * 0.5,
      }, */
      /* leftLabel: {
        x: leftExposure.x + leftExposure.width * 0.975,
        y: leftExposure.y + leftExposure.height * 0.5,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * 0.025,
        y: rightExposure.y + rightExposure.height * 0.5,
      },
      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * 0.925,
      }, */

      topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * labelY,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * leftLabelX,
        y: leftExposure.y + leftExposure.height / 2,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * rightLabelX,
        y: rightExposure.y + rightExposure.height / 2,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * labelY,
      },

      isMobile: metrics.isMobile,
      metrics,
    };
  }
  private computeMobilePortrait(
    width: number,
    height: number,
    tileCount: number,
    config: GameTableConfig,
    viewport: DeviceLayoutState,
    safeArea: SafeAreaInsets,
  ): TableLayout {
    const safeTop = Math.max(0, safeArea.top);
    const safeRight = Math.max(0, safeArea.right);
    const safeBottom = Math.max(0, safeArea.bottom);
    const safeLeft = Math.max(0, safeArea.left);

    const safeWidth = Math.max(1, width - safeLeft - safeRight);
    const safeHeight = Math.max(1, height - safeTop - safeBottom);
    const safeCenterX = safeLeft + safeWidth / 2;

    const count = Math.max(tileCount, 14);
    const metrics = this.computeResponsiveMetrics(safeWidth, safeHeight, viewport);

    /**
     * Mobile portrait is not a scaled desktop PSD.
     * It is gameplay-first:
     * - compact HUD
     * - narrow side exposures
     * - smaller instruction card
     * - bottom rack gets priority
     */

    const hudHeight = this.clamp(safeHeight * 0.062, 42, 54);

    /* OLDCODE
    // Keep the outer blue gutter no larger than the visible black table edge.
    const tableOuterInset = this.clamp(Math.min(safeWidth, safeHeight) * 0.010, 4, 10);
    const tableOuter: Rect = {
      x: safeLeft + tableOuterInset,
      //y: safeTop + tableOuterInset, // For top boarder 
      //height: safeHeight - tableOuterInset * 2,  // For top boarder 
      // The mobile header overlays the table; it never reserves table height.
      y: safeTop,
      width: safeWidth - tableOuterInset * 2,
      height: safeHeight - tableOuterInset,
    };
    OLDCODE */
    /* OLDCODE
    // Remove outer table border insets on mobile portrait so the table spans edge-to-edge
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: safeHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Remove outer table border insets and extend table to bottom edge so felt spans full screen
    const tableOuterInset = 0;
    const tableOuter: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: Math.max(1, height - safeTop),
    };
    /* NEWCODE */

    /*
    
    const tableOuter: Rect = {
      x: safeLeft + safeWidth * 0.018,
      y: safeTop + hudHeight + safeHeight * 0.006,
      width: safeWidth * 0.964,
      height: safeHeight - hudHeight - safeBottom - safeHeight * 0.018,
    };
    */

    const tablePaddingX = tableOuter.width * 0.025;
    const tablePaddingTop = this.tableEdgeInset(tableOuter);
    const tablePaddingBottom = tablePaddingTop;

    /* OLDCODE
   const rackHeight = this.clamp(safeHeight * 0.086, 54, 70);
   OLDCODE */
    /* OLDCODE
    // Temporary testing: expand rack height to 120px to fit the exact 115px atlas tile height
    const rackHeight = 120;
    const bottomRackBottomInset = Math.max(
      4,
      this.tableEdgeInset(tableOuter) - 4,
    );
    OLDCODE */
    /* OLDCODE
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = this.clamp(safeHeight * 0.076, 52, 60);
    // Small bottom margin clearing the mobile home bar (10-12px on iOS, 4px on Android/web)
    const bottomRackBottomInset = Math.max(4, Math.round(safeBottom * 0.35));
    OLDCODE */
    /* OLDCODE
    // Tight rack height tailored for portrait tiles (~44px tile height)
    const rackHeight = 48;
    // Match the exact same small space at the bottom as top exposure (tablePaddingTop, ~8px)
    const bottomRackBottomInset = tablePaddingTop;
    const rackSidePadding = 2;
    const bottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - bottomRackBottomInset,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };
    OLDCODE */
    /* OLDCODE
    // Tight rack height tailored for portrait tiles (~38px tile height)
    const rackHeight = 48;
    const rackSidePadding = 2;

    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: tableOuter.y + tableOuter.height - rackHeight - tablePaddingTop,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };

    // Calculate tile height to offset the rack so the visual bottom of the tiles 
    // maintains the exact same gap (tablePaddingTop, ~8px) to the table bottom as top exposure
    const dummyTileLayout = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const tileBottomOffset = Math.max(0, Math.round(rackHeight / 2 - dummyTileLayout.height / 2));

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffset,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // Tight rack height tailored for portrait tiles (~38px tile height)
    const rackHeight = 48;
    const rackSidePadding = 2;

    const unshiftedBottomRack: Rect = {
      x: tableOuter.x + rackSidePadding,
      y: height - safeBottom - rackHeight,
      width: tableOuter.width - rackSidePadding * 2,
      height: rackHeight,
    };

    // Offset rack so the visual bottom of the tiles starts right from the bottom end (height - safeBottom)
    const dummyTileLayout = this.computeTileLayout(unshiftedBottomRack, count, width, config);
    const tileBottomOffset = Math.max(0, Math.round(rackHeight - (rackHeight / 2 + dummyTileLayout.height / 2)));

    const bottomRack: Rect = {
      x: unshiftedBottomRack.x,
      y: unshiftedBottomRack.y + tileBottomOffset,
      width: unshiftedBottomRack.width,
      height: rackHeight,
    };
    /* NEWCODE */
    const bottomTileLayout = this.computeTileLayout(
      bottomRack,
      count,
      width,
      config,
    );
    const bottomPanelRatios =
      this.bottomExposureLipRatio("mobile-portrait") +
      this.exposureNameStripRatio("mobile-portrait");
    const bottomExposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - bottomPanelRatios),
    );

    const normalPanelRatios =
      this.exposureLipRatio("mobile-portrait") +
      this.exposureNameStripRatio("mobile-portrait");
    // The rendered inner horizontal tray is exactly one rack-tile high.
    const exposureThickness = Math.ceil(
      (bottomTileLayout.height + 2) / (1 - normalPanelRatios),
    );

    /* OLDCODE
    const sideExposureWidth = exposureThickness;

    const sideExposureHeight = tableOuter.height * 0.47;

    const sideExposureY =
      tableOuter.y + tableOuter.height * 0.235;

    const sideInsetX = this.tableEdgeInset(tableOuter);


    const leftExposure: Rect = {
      x: tableOuter.x + sideInsetX,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideInsetX - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const topExposureWidth = this.exposureWidthForTwelveTiles(
      bottomTileLayout,
      tableOuter,
      tableOuter.width * 0.94,
      0.55,
    );

    const topExposureHeight = exposureThickness;

    const topExposure: Rect = {
      x: safeCenterX - topExposureWidth / 2,
      y: tableOuter.y + tablePaddingTop,
      width: topExposureWidth,
      height: topExposureHeight,
    };

    const bottomExposureWidth = topExposureWidth;

    const bottomExposureHeight = bottomExposureThickness;

    const rackToExposureGap = 3;
    const bottomExposure: Rect = {
      x: safeCenterX - bottomExposureWidth / 2,
      y: bottomRack.y - bottomExposureHeight - rackToExposureGap,
      width: bottomExposureWidth,
      height: bottomExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    // In mobile portrait, top and bottom exposures take full tableOuter width (0 gap to table sides),
    // and left & right exposures fit inside between them (minus top and bottom exposure heights).
    const topExposureHeight = exposureThickness;
    const topExposure: Rect = {
      x: tableOuter.x,
      y: tableOuter.y,
      width: tableOuter.width,
      height: topExposureHeight,
    };

    const bottomExposureHeight = bottomExposureThickness;
    const bottomExposure: Rect = {
      x: tableOuter.x,
      y: bottomRack.y - bottomExposureHeight,
      width: tableOuter.width,
      height: bottomExposureHeight,
    };

    /* OLDCODE
    const sideExposureWidth = exposureThickness;
    const sideExposureY = topExposure.y + topExposure.height;
    const sideExposureHeight = Math.max(1, bottomExposure.y - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    OLDCODE */
    /* NEWCODE */
    const exposureGap = this.exposurePanelGap(tableOuter, true);
    const sideExposureWidth = exposureThickness;
    const sideExposureY = topExposure.y + topExposure.height + exposureGap;
    const sideExposureHeight = Math.max(1, bottomExposure.y - exposureGap - sideExposureY);

    const leftExposure: Rect = {
      x: tableOuter.x,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };

    const rightExposure: Rect = {
      x: tableOuter.x + tableOuter.width - sideExposureWidth,
      y: sideExposureY,
      width: sideExposureWidth,
      height: sideExposureHeight,
    };
    /* NEWCODE */
    /* NEWCODE */

    /**
     * Discard area:
     * Give the center most of the remaining vertical space.
     */

    /* OLDCODE
    const discardPanelGap = this.discardPanelGap(tableOuter);
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;

    const discardAreaBottom = bottomExposure.y - discardPanelGap;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + tableOuter.width * 0.035,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        tableOuter.width * 0.070,
      height: Math.max(70, discardAreaBottom - discardAreaTop),
    };
    OLDCODE */
    /* NEWCODE */
    const discardPanelGap = this.discardPanelGap(tableOuter);
    /* OLDCODE
    const discardAreaTop = topExposure.y + topExposure.height + discardPanelGap;
    OLDCODE */
    /* NEWCODE */
    const discardAreaTop = topExposure.y + topExposure.height + Math.max(discardPanelGap, 38);
    /* NEWCODE */
    const discardAreaBottom = bottomExposure.y - discardPanelGap;
    const discardAreaInsetX = tableOuter.width * 0.012;

    const discardArea: Rect = {
      x: leftExposure.x + leftExposure.width + discardAreaInsetX,
      y: discardAreaTop,
      width:
        rightExposure.x -
        (leftExposure.x + leftExposure.width) -
        discardAreaInsetX * 2,
      height: Math.max(75, discardAreaBottom - discardAreaTop),
    };
    /* NEWCODE */

    /**
     * Instruction card:
     * Smaller and higher than desktop card.
     * Must not cover the rack or pass selector.
     */

    const instructionWidth = this.clamp(
      tableOuter.width * 0.35,
      120,
      155,
    );

    const instructionHeight = this.clamp(
      tableOuter.height * 0.06,
      85,
      120,
    );

    const instructionBar: Rect = {
      x: bottomExposure.x,
      y: bottomExposure.y,
      width: bottomExposure.width,
      height: bottomExposure.height * this.bottomExposureLipRatio("mobile-portrait"),
    };

    const passButtonWidth = this.clamp(
      instructionWidth * 0.350,
      60,
      85,
    );

    const passButtonHeight = this.clamp(
      instructionHeight * 0.23,
      14,
      20,
    );

    const passButton: Rect = {
      x: Math.round(safeCenterX - passButtonWidth / 2),
      y: Math.round(bottomExposure.y - passButtonHeight - this.tableEdgeInset(tableOuter)),
      width: passButtonWidth,
      height: passButtonHeight,
    };

    const hud: Rect = {
      x: safeLeft,
      y: safeTop,
      width: safeWidth,
      height: hudHeight,
    };


    const labelY = this.horizontalLabelCenterRatio("mobile-portrait");
    const leftLabelX = this.leftLabelCenterRatio("mobile-portrait");
    const rightLabelX = this.rightLabelCenterRatio("mobile-portrait");
    return {
      canvas: { x: 0, y: 0, width, height },
      tableOuter,
      discardArea,
      topExposure,
      rightExposure,
      bottomExposure,
      leftExposure,
      hud,
      instructionBar,
      passButton,
      bottomRack,
      bottomTileLayout,
      /* topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * 0.855,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * 0.915,
        y: leftExposure.y + leftExposure.height * 0.5,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * 0.085,
        y: rightExposure.y + rightExposure.height * 0.5,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * 0.855,
      },
 */
      topLabel: {
        x: topExposure.x + topExposure.width / 2,
        y: topExposure.y + topExposure.height * labelY,
      },

      leftLabel: {
        x: leftExposure.x + leftExposure.width * leftLabelX,
        y: leftExposure.y + leftExposure.height / 2,
      },

      rightLabel: {
        x: rightExposure.x + rightExposure.width * rightLabelX,
        y: rightExposure.y + rightExposure.height / 2,
      },

      username: {
        x: bottomExposure.x + bottomExposure.width / 2,
        y: bottomExposure.y + bottomExposure.height * labelY,
      },
      isMobile: metrics.isMobile,
      metrics,
    };
  }
  private computeResponsiveMetrics(
    width: number,
    height: number,
    viewport: DeviceLayoutState,
  ): ResponsiveMetrics {
    const shortest = Math.min(width, height);
    const isPortrait = viewport.orientation === "portrait";
    const isMobile =
      viewport.layout === "phone-portrait" ||
      viewport.layout === "phone-landscape";
    const isTablet =
      viewport.layout === "tablet-portrait" ||
      viewport.layout === "tablet-landscape";

    const uiScale = this.clamp(
      shortest / 768,
      isMobile ? 0.58 : isTablet ? 0.78 : 0.92,
      isMobile ? 0.82 : isTablet ? 0.96 : 1.12,
    );

    return {
      isMobile,
      isTablet,
      isPortrait,
      uiScale,

      playerLabelFont: Math.round(13 * uiScale),
      usernameFont: Math.round(13 * uiScale),
      hudFont: Math.round(20 * uiScale),
      hudCounterFont: Math.round(22 * uiScale),
      hudIconFont: Math.round(28 * uiScale),
      instructionFont: Math.round(20 * uiScale),
      passFont: Math.round(17 * uiScale),

      topExposureHeight: this.clamp(
        shortest * (isMobile ? 0.075 : 0.065),
        isMobile ? 28 : 48,
        isMobile ? 46 : 88,
      ),

      bottomExposureHeight: this.clamp(
        shortest * (isMobile ? 0.07 : 0.06),
        isMobile ? 26 : 44,
        isMobile ? 44 : 82,
      ),

      exposureThickness: this.clamp(
        shortest * (isMobile ? (isPortrait ? 0.078 : 0.095) : 0.062),
        isMobile ? 30 : 50,
        isMobile ? 48 : 92,
      ),

      hudHeight: this.clamp(
        shortest * (isMobile ? 0.052 : 0.055),
        isMobile ? 26 : 42,
        isMobile ? 36 : 64,
      ),

      instructionHeight: this.clamp(
        shortest * (isMobile ? 0.052 : 0.052),
        isMobile ? 26 : 40,
        isMobile ? 36 : 60,
      ),

      passButtonWidth: this.clamp(
        shortest * 0.12,
        isMobile ? 56 : 88,
        isMobile ? 82 : 122,
      ),

      passButtonHeight: this.clamp(
        shortest * 0.046,
        isMobile ? 26 : 36,
        isMobile ? 34 : 52,
      ),

      passGap: this.clamp(
        shortest * 0.018,
        isMobile ? 6 : 12,
        isMobile ? 14 : 28,
      ),

      rackHeight: this.clamp(
        height *
        (
          isMobile
            ? isPortrait
              ? 0.135 //0.95 OLDCODE
              : 0.40 //0.20 OLDCODE
            : isTablet
              ? 0.02
              : 0.20
        ),
        isMobile
          ? isPortrait
            ? 105 // 82 OLDCODE
            : 125 // 62 OLDCODE
          : 92,
        isMobile
          ? isPortrait
            ? 145 // 112 OLDCODE
            : 210 // 138 OLDCODE
          : 190,
      ),

      tableRackGap: this.clamp(
        height *
        (
          isMobile
            ? isPortrait
              ? 0.004
              : 0.01
            : 0.012
        ),
        isMobile
          ? isPortrait
            ? 2
            : 5
          : 8,
        isMobile
          ? isPortrait
            ? 6
            : 12
          : 20,
      ),
      innerGap: this.clamp(shortest * 0.008, 4, 12),
    };
  }

  // This is work with the curent code but we use below of this old one 
  // The different is just gap adjustment beetween the tile of the rack
  // This also work fine with desktop and tablet, in mobile need to change as tiles have no gap.

  private computeTileLayout(
    rack: Rect,
    count: number,
    canvasWidth: number,
    config: GameTableConfig,
  ): TileLayout {
    const isMobile = canvasWidth < 640;
    const isTablet = canvasWidth >= 640 && canvasWidth < 1024;
    const isPortrait = canvasWidth < 500;

    // Mobile rack tiles touch edge-to-edge. Their width is calculated from
    // the available rack width, so no tile sits behind its neighbour.
    const mobileGap = 1;
    const gap = isMobile
      ? mobileGap
      : isTablet
        ? this.clamp(canvasWidth * 0.003, 2, 4)
        : this.clamp(canvasWidth * 0.0045, 3, 7);

    const maxTileWidth = isMobile
      ? config.rack.maxTileWidthMobile * 3.5
      : isTablet
        ? config.rack.maxTileWidthTablet * 1.7
        : config.rack.maxTileWidthDesktop * 1.55;

    const rackTopPadding = this.clamp(rack.height * 0.025, 1, 6);
    const rackBottomPadding = this.clamp(rack.height * 0.025, 1, 8);
    /* NEWCODE */
    /* if (isMobile && isPortrait) {
      // Temporary testing: load actual tile atlas with exact width (84px) and height (115px)
      const tileWidth = 42;
      const tileHeight = 57;
      const stepX = count > 1 ? (rack.width - tileWidth) / (count - 1) : tileWidth;
      const startX = rack.x + tileWidth / 2;
      const y = rack.y + rackTopPadding + tileHeight / 2;
      return {
        width: tileWidth,
        height: tileHeight,
        gap: Math.round(stepX - tileWidth),
        slots: Array.from({ length: count }, (_, index) => ({
          x: Math.round(startX + index * stepX),
          y: Math.round(y),
        })),
      };
    } */
    const fitByWidth = (rack.width - gap * (count - 1)) / count;
    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;
    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );
    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);
    const finalGap = Math.round(gap);
    const totalWidth = count * tileWidth + finalGap * (count - 1);
    /* OLDCODE
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;
    OLDCODE */
    /* NEWCODE */
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    // In mobile portrait, center tiles vertically inside the rack so they sit close to the bottom
    const y = (isMobile && isPortrait)
      ? rack.y + rack.height / 2
      : rack.y + rackTopPadding + tileHeight / 2;
    /* NEWCODE */
    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
    /* NEWCODE */
    /* OLDCODE 
    const fitByWidth = (rack.width - gap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    };
     OLDCODE */
    /* NEWCODE */
    // Option B: In mobile portrait, overlap tiles slightly (5px) to achieve ~33px x 45px tile size
    /* const overlap = (isMobile && isPortrait) ? 0 : 0;
    const fitByWidth = (rack.width - gap * (count - 1) + overlap * (count - 1)) / count;

    const fitByHeight =
      (rack.height - rackTopPadding - rackBottomPadding) /
      config.rack.tileAspect;

    const mobileTileScale = (isMobile && !isPortrait) ? 0.99 : 1;
    const minTileWidth = isMobile ? 18 : config.rack.minTileWidth;
    const tileWidth = Math.round(
      this.clamp(
        Math.min(fitByWidth, fitByHeight, maxTileWidth) * mobileTileScale,
        minTileWidth,
        maxTileWidth,
      ),
    );

    const tileHeight = Math.round(tileWidth * config.rack.tileAspect);

    const finalGap = (isMobile && isPortrait) ? -overlap : Math.round(gap);

    const totalWidth = count * tileWidth + finalGap * (count - 1);
    const startX = rack.x + rack.width / 2 - totalWidth / 2 + tileWidth / 2;
    const y = rack.y + rackTopPadding + tileHeight / 2;

    return {
      width: tileWidth,
      height: tileHeight,
      gap: finalGap,
      slots: Array.from({ length: count }, (_, index) => ({
        x: Math.round(startX + index * (tileWidth + finalGap)),
        y: Math.round(y),
      })),
    }; */
    /* NEWCODE */
  }
  /** Width needed for twelve exposed tiles with a small visible separation. */
  private exposureWidthForTwelveTiles(
    tileLayout: { readonly width: number },
    table: Rect,
    maxWidth: number,
    preferredTableRatio: number,
  ): number {
    const tileGap = Math.max(2, Math.round(tileLayout.width * 0.05));
    const requiredWidth = tileLayout.width * 12 + tileGap * 11 + 12;
    const safeMaxWidth = Math.max(1, maxWidth);

    return Math.round(
      Math.min(safeMaxWidth, Math.max(table.width * preferredTableRatio, requiredWidth)),
    );
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /** Small, consistent blue-table gutter around exposure panels and racks. */
  private tableEdgeInset(table: Rect): number {
    const isMobile = table.width < 640;
    const isTablet = table.width >= 640 && table.width < 1024;
    const isLandscape = table.width > table.height;

    if (isMobile && isLandscape) {
      return this.clamp(Math.min(table.width, table.height) * 0.028, 12, 24);
    }
    if (isTablet) {
      return this.clamp(Math.min(table.width, table.height) * 0.025, 12, 24);
    }
    return this.clamp(Math.min(table.width, table.height) * 0.018, 8, 18);
  }

  /** Keeps a small clearance between the exposure panels and the discard area. */
  private discardPanelGap(table: Rect): number {
    return this.clamp(Math.min(table.width, table.height) * 0.012, 5, 12);
  }

  /* NEWCODE */
  /* OLDCODE
  /** Keeps a clean, responsive space (gap) between adjacent exposure panels. * /
  private exposurePanelGap(table: Rect, isMobilePortrait = false): number {
    if (isMobilePortrait) {
      // In mobile portrait: vertical gap between horizontal trays and side rails (6px - 12px)
      return this.clamp(Math.round(table.height * 0.010), 6, 12);
    }
    // In landscape / tablet modes: horizontal gap between side rails and top/bottom trays (6px - 14px)
    return this.clamp(Math.round(table.width * 0.008), 6, 14);
  }
  OLDCODE */
  /* NEWCODE */
  /** Keeps a clean, responsive space (gap) between adjacent exposure panels (doubled per user request). */
  private exposurePanelGap(table: Rect, isMobilePortrait = false): number {
    if (isMobilePortrait) {
      // In mobile portrait: vertical gap doubled to 12px - 24px
      return this.clamp(Math.round(table.height * 0.020), 12, 24);
    }
    // In landscape / tablet modes: horizontal gap doubled to 12px - 28px
    return this.clamp(Math.round(table.width * 0.016), 12, 28);
  }
  /* NEWCODE */
  /* NEWCODE */

  public bottomExposureLipRatio(mode: ExposurePanelMode): number {
    return this.exposureNameStripRatio(mode);
  }

  public exposureLipRatio(mode: ExposurePanelMode): number {
    if (mode === "mobile-portrait") return 0.10;
    if (mode === "mobile-landscape") return 0.10;
    if (mode === "tablet") return 0.13;

    return 0.14;
  }

  public exposureNameStripRatio(mode: ExposurePanelMode): number {
    /**
     * Desktop currently looks good with 0.225.
     * Mobile needs smaller strip so the exposure tile area is not consumed.
     */
    // Reserve a little more strip width/height around the rotated player name.
    // The layout engine compensates panel thickness, so the exposed-tile area
    // remains rack-tile sized.
    if (mode === "mobile-portrait") return 0.18;
    if (mode === "mobile-landscape") return 0.18;
    if (mode === "tablet") return 0.17;

    return 0.225;
  }

  public horizontalLabelCenterRatio(mode: ExposurePanelMode): number {
    const strip = this.exposureNameStripRatio(mode);
    return 1 - strip / 2;
  }

  public leftLabelCenterRatio(mode: ExposurePanelMode): number {
    const strip = this.exposureNameStripRatio(mode);
    return 1 - strip / 2;
  }

  public rightLabelCenterRatio(mode: ExposurePanelMode): number {
    const strip = this.exposureNameStripRatio(mode);
    return strip / 2;
  }

}
