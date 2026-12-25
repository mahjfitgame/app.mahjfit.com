export type TourTargetId =
  | "bottom-rack"
  | "discard-area"
  | "bottom-exposure"
  | "top-exposure"
  | "top-rack"
  | "wall-count"
  | "instruction-panel"
  | "hamburger-menu"
  | "hamburger-drawer"
  | "hamburger-reload"
  | "hamburger-restart"
  | "hamburger-quit"
  | "action-drawer"
  | "action-autopick"
  | "action-audio"
  | "action-music"
  | "action-dead-hand"
  | "action-help"
  | "mobile-action-btn"
  | "hud-sort"
  | "hud-hint"
  | "hud-card"
  | "hud-settings"
  | "hud-exit-game";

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
  readonly openDrawer?: "hamburger" | "action";
}

export interface TourSafeAreaInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}
