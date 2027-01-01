export type TourTargetId =
  | "bottom-rack"
  | "discard-area"
  | "bottom-exposure"
  | "top-exposure"
  | "top-rack"
  | "wall-count"
  | "instruction-panel"
  /* NEWCODE */
  | "instruction-hint"
  /* NEWCODE */
  | "hamburger-menu"
  | "hamburger-drawer"
  | "hamburger-reload"
  | "hamburger-restart"
  | "hamburger-quit"
  | "action-drawer"
  | "action-autopick"
  | "action-audio"
  | "action-music"
  /* NEWCODE */
  | "action-restart"
  /* NEWCODE */
  | "action-dead-hand"
  | "action-help"
  /* NEWCODE */
  | "action-faq-help"
  /* NEWCODE */
  | "mobile-action-btn"
  /* NEWCODE */
  | "mobile-action-sort"
  | "mobile-action-hint"
  | "mobile-action-card"
  | "mobile-action-settings"
  /* NEWCODE: Quit Game stays in mobile action menu tour while desktop/tablet X icon is hidden */
  | "mobile-action-quit"
  /* NEWCODE */
  /* NEWCODE */
  | "hud-sort"
  | "hud-hint"
  | "hud-card"
  /* OLDCODE: desktop/tablet exit-game icon (icon_exitgame.svg) commented out for now
  | "hud-settings"
  | "hud-exit-game";
  OLDCODE */
  /* NEWCODE */
  | "hud-settings";
  /* NEWCODE */

export interface TourTargetRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius?: number;
  readonly visible: boolean;
}

export type TourTargetMap = Partial<Record<TourTargetId, TourTargetRect>>;

export type TourPlacement = "top" | "bottom" | "left" | "right" | "center";

export interface TourStep {
  readonly id: string;
  readonly targetId: TourTargetId;
  readonly fallbackTargetId?: TourTargetId;
  readonly title: string;
  readonly body: string;
  readonly preferredPlacement?: TourPlacement;
  readonly padding?: number;
  readonly skipIfMissing?: boolean;
  readonly teacherOnly?: boolean;
  /* OLDCODE
  readonly openDrawer?: "hamburger" | "action";
  OLDCODE */
  /* NEWCODE */
  readonly openDrawer?: "hamburger" | "action" | "action-settings";
  /* NEWCODE */
}

export interface TourSafeAreaInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}
