import { computed, inject, Service, signal } from "@angular/core";
import { Preferences } from "@capacitor/preferences";
import {
  TourSafeAreaInsets,
  TourStep,
  TourTargetId,
  TourTargetMap,
  TourTargetRect,
} from "./type";

const TOUR_SEEN_PREF_KEY = "mahjfit_board_tour_seen_v1";

const DEFAULT_TOUR_STEPS: readonly TourStep[] = [
  {
    id: "bottom-rack",
    targetId: "bottom-rack",
    title: "Your Hand (Rack)",
    body: "Tap tiles to select, drag or double-tap to discard, or drag horizontally to reorder. Use the × button on staged tiles to return them.",
    preferredPlacement: "top",
    padding: 8,
  },
  {
    id: "instruction-panel",
    targetId: "instruction-panel",
    title: "Turn & Phase Bar",
    body: "Follow the current game phase here (Charleston Pass, Pick, Discard, or Claim) and tap action buttons when ready.",
    preferredPlacement: "top",
    padding: 6,
    skipIfMissing: true,
  },
  /* NEWCODE */
  {
    id: "instruction-hint",
    targetId: "instruction-hint",
    /* OLDCODE
    fallbackTargetId: "instruction-panel",
    OLDCODE */
    title: "Instruction Help (?)",
    body: "Tap the ? icon next to an instruction for quick rules and tips about the current step, such as Charleston passing, why a tile cannot be called, or completing an exposure.",
    preferredPlacement: "top",
    padding: 8,
    skipIfMissing: true,
  },

  {
    id: "bottom-exposure",
    targetId: "bottom-exposure",
    title: "Exposures & Joker Exchange",
    body: "Exposed melds (Pung, Kong, Quint, Sextet) appear above your rack. You can also swap a matching tile for any exposed Joker.",
    preferredPlacement: "top",
    padding: 6,
    skipIfMissing: true,
  },
  /* NEWCODE */
  {
    id: "discard-area",
    targetId: "discard-area",
    title: "Discard Pool & Calling",
    body: "Discarded tiles land here. When a tile is claimable, Pick, Call, Skip, or MAH JONGG controls appear so you can act.",
    preferredPlacement: "bottom",
    padding: 6,
  },
  {
    id: "wall-count",
    targetId: "wall-count",
    title: "Wall Tile Count",
    body: "Shows how many tiles remain in the wall. If the wall runs out before anyone declares Mahjongg, the round ends in a Wall Game.",
    preferredPlacement: "bottom",
    padding: 8,
    skipIfMissing: true,
  },
  {
    id: "hud-sort",
    targetId: "hud-sort",
    /* OLDCODE
    fallbackTargetId: "mobile-action-btn",
    OLDCODE */
    /* NEWCODE */
    fallbackTargetId: "mobile-action-sort",
    /* NEWCODE */
    title: "Sort Tiles",
    body: "Organize your rack by Suit or by Rank at any time without affecting your turn.",
    preferredPlacement: "top",
    padding: 8,
    skipIfMissing: true,
  },
  {
    id: "hud-hint",
    targetId: "hud-hint",
    /* OLDCODE
    fallbackTargetId: "mobile-action-btn",
    OLDCODE */
    /* NEWCODE */
    fallbackTargetId: "mobile-action-hint",
    /* NEWCODE */
    title: "Smart Hints",
    body: "Cycle through suggested hands to highlight matching rack tiles and see how many tiles away you are.",
    preferredPlacement: "top",
    padding: 8,
    skipIfMissing: true,
  },
  {
    id: "hud-card",
    targetId: "hud-card",
    /* OLDCODE
    fallbackTargetId: "mobile-action-btn",
    OLDCODE */
    /* NEWCODE */
    fallbackTargetId: "mobile-action-card",
    /* NEWCODE */
    title: "NMJL Rule Card Viewer",
    body: "Open your uploaded rule card photos side-by-side with your live rack and exposed melds.",
    preferredPlacement: "top",
    padding: 8,
    skipIfMissing: true,
  },
  {
    id: "hud-settings",
    targetId: "hud-settings",
    /* OLDCODE
    fallbackTargetId: "mobile-action-btn",
    OLDCODE */
    /* NEWCODE */
    fallbackTargetId: "mobile-action-settings",
    /* NEWCODE */
    title: "Settings, Audio & Dead Hand",
    body: "Open Actions & Settings to toggle Auto Pick, Audio, Background Music, Call Dead Hand, or replay Help.",
    preferredPlacement: "top",
    padding: 8,
    skipIfMissing: true,
  },
  /* NEWCODE: Mobile-only tour step for Quit Game inside the action menu (skipped on desktop/tablet where mobile-action-btn is absent) */
  {
    id: "mobile-action-quit",
    targetId: "mobile-action-quit",
    fallbackTargetId: "mobile-action-btn",
    title: "Quit Game",
    body: "Leave the current game session and return to the lobby.",
    preferredPlacement: "left",
    padding: 8,
    skipIfMissing: true,
  },
  /* NEWCODE */
  {
    id: "action-drawer",
    targetId: "action-drawer",
    fallbackTargetId: "hud-settings",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Actions & Settings Menu",
    body: "Use this menu for quick gameplay toggles, audio controls, Dead Hand challenges, and Help.",
    preferredPlacement: "right",
    padding: 6,
  },
  {
    id: "action-autopick",
    targetId: "action-autopick",
    fallbackTargetId: "action-drawer",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Auto Pick",
    body: "Automatically draws a tile from the wall at the start of your turn when enabled.",
    preferredPlacement: "right",
    padding: 4,
  },
  {
    id: "action-audio",
    targetId: "action-audio",
    fallbackTargetId: "action-drawer",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Game Audio",
    body: "Mute or unmute tile discard voices and table sound effects anytime.",
    preferredPlacement: "right",
    padding: 4,
  },
  {
    id: "action-music",
    targetId: "action-music",
    fallbackTargetId: "action-drawer",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Background Music",
    body: "Toggle ambient background music on or off for your current game session.",
    preferredPlacement: "right",
    padding: 4,
  },
  /* NEWCODE */
  {
    id: "action-restart",
    targetId: "action-restart",
    fallbackTargetId: "action-drawer",
    openDrawer: "action-settings",
    title: "Restart Game",
    body: "Prompts for confirmation and lets you start a fresh game from the setup screen.",
    preferredPlacement: "right",
    padding: 4,
  },
  /* NEWCODE */
  {
    id: "action-dead-hand",
    targetId: "action-dead-hand",
    fallbackTargetId: "action-drawer",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Call Dead Hand",
    body: "Challenge another player's hand if you spot an invalid tile count, false Mahjongg, or impossible meld.",
    preferredPlacement: "right",
    padding: 4,
  },
  {
    id: "action-help",
    targetId: "action-help",
    fallbackTargetId: "action-drawer",
    /* OLDCODE
    openDrawer: "action",
    OLDCODE */
    /* NEWCODE */
    openDrawer: "action-settings",
    /* NEWCODE */
    title: "Tour (Replay Tutorial)",
    body: "Tap Tour anytime to reopen this interactive board tour.",
    preferredPlacement: "right",
    padding: 4,
  },
  /* NEWCODE */
  {
    id: "action-faq-help",
    targetId: "action-faq-help",
    fallbackTargetId: "action-drawer",
    openDrawer: "action-settings",
    title: "Help & FAQs",
    body: "Open gameplay FAQs and quick rules without leaving your current table.",
    preferredPlacement: "right",
    padding: 4,
  },
  /* NEWCODE */
  {
    id: "hamburger-menu",
    targetId: "hamburger-menu",
    title: "Table Menu",
    body: "Open the menu to access session controls without leaving the board.",
    preferredPlacement: "bottom",
    padding: 8,
    skipIfMissing: true,
  },
  {
    id: "hamburger-drawer",
    targetId: "hamburger-drawer",
    fallbackTargetId: "hamburger-menu",
    openDrawer: "hamburger",
    title: "Table Menu Options",
    body: "Here are your quick session controls: Reload Game, Restart Game, and Quit/Exit.",
    preferredPlacement: "right",
    padding: 6,
  },
  {
    id: "hamburger-reload",
    targetId: "hamburger-reload",
    fallbackTargetId: "hamburger-drawer",
    openDrawer: "hamburger",
    title: "Reload Game",
    body: "Refreshes the page and resyncs your live table state from the server if your connection ever stalls.",
    preferredPlacement: "bottom",
    padding: 4,
  },
  {
    id: "hamburger-restart",
    targetId: "hamburger-restart",
    fallbackTargetId: "hamburger-drawer",
    openDrawer: "hamburger",
    title: "Restart Game",
    body: "Prompts for confirmation and lets you start a fresh game from the setup screen.",
    preferredPlacement: "bottom",
    padding: 4,
  },
  {
    id: "hamburger-quit",
    targetId: "hamburger-quit",
    fallbackTargetId: "hamburger-drawer",
    openDrawer: "hamburger",
    title: "Quit / Exit",
    body: "Prompts for confirmation and exits the current table back to your dashboard.",
    preferredPlacement: "bottom",
    padding: 4,
  },
  {
    id: "teacher-mode",
    targetId: "top-rack",
    title: "Teacher Mode Active",
    body: "All players' racks are visible face-up in Teacher Mode so you can study hands and teach strategy.",
    preferredPlacement: "bottom",
    padding: 8,
    teacherOnly: true,
    skipIfMissing: true,
  },
];

@Service({ autoProvided: false })
export class GameTourService {
  private readonly _isOpen = signal(false);
  private readonly _currentIndex = signal(0);
  private readonly _targets = signal<TourTargetMap>({});
  private readonly _drawerTargets = signal<TourTargetMap>({});
  private readonly _isTeacherMode = signal(false);
  private readonly _safeArea = signal<TourSafeAreaInsets>({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });
  private readonly _viewport = signal<{ width: number; height: number }>({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 720,
  });

  private autoStartAttempted = false;

  public readonly isOpen = this._isOpen.asReadonly();
  public readonly currentIndex = this._currentIndex.asReadonly();
  public readonly safeArea = this._safeArea.asReadonly();
  public readonly viewport = this._viewport.asReadonly();

  public readonly activeSteps = computed<readonly TourStep[]>(() => {
    const targets = this._targets();
    const isTeacher = this._isTeacherMode();

    return DEFAULT_TOUR_STEPS.filter((step) => {
      if (step.teacherOnly && !isTeacher) return false;
      if (step.openDrawer === "hamburger") {
        const anchor = targets["hamburger-menu"];
        return Boolean(anchor && anchor.visible && anchor.width > 0);
      }
      /* OLDCODE
      if (step.openDrawer === "action") {
      OLDCODE */
      /* NEWCODE */
      if (step.openDrawer === "action" || step.openDrawer === "action-settings") {
        /* NEWCODE */
        const desktopAnchor = targets["hud-settings"];
        const mobileAnchor = targets["mobile-action-btn"];
        return Boolean(
          (desktopAnchor && desktopAnchor.visible && desktopAnchor.width > 0) ||
          (mobileAnchor && mobileAnchor.visible && mobileAnchor.width > 0),
        );
      }
      /* NEWCODE: keep mobile-action-sort/hint/card/settings steps active when mobile-action-btn is present */
      if (step.fallbackTargetId?.startsWith("mobile-action-")) {
        const primary = targets[step.targetId];
        if (primary && primary.visible && primary.width > 0 && primary.height > 0) {
          return true;
        }
        const mobileAnchor = targets["mobile-action-btn"];
        return Boolean(mobileAnchor && mobileAnchor.visible && mobileAnchor.width > 0);
      }
      /* NEWCODE */
      const primary = targets[step.targetId];
      if (primary && primary.visible && primary.width > 0 && primary.height > 0) {
        return true;
      }
      if (step.fallbackTargetId) {
        const fb = targets[step.fallbackTargetId];
        if (fb && fb.visible && fb.width > 0 && fb.height > 0) {
          return true;
        }
      }
      return !step.skipIfMissing;
    });
  });

  public readonly totalSteps = computed(() => this.activeSteps().length);

  public readonly currentStep = computed<TourStep | null>(() => {
    const steps = this.activeSteps();
    if (steps.length === 0) return null;
    const idx = Math.min(Math.max(0, this._currentIndex()), steps.length - 1);
    return steps[idx] ?? null;
  });

  public readonly currentRect = computed<TourTargetRect | null>(() => {
    const step = this.currentStep();
    if (!step) return null;
    const targets: TourTargetMap = { ...this._targets(), ...this._drawerTargets() };
    const primary = targets[step.targetId];
    const fallback = step.fallbackTargetId ? targets[step.fallbackTargetId] : undefined;
    /* NEWCODE: if mobile-action-* item hasn't been measured yet, fall back to mobile-action-btn */
    const mobileBtnFallback = step.fallbackTargetId?.startsWith("mobile-action-")
      ? targets["mobile-action-btn"]
      : undefined;
    const raw =
      primary && primary.visible && primary.width > 0 && primary.height > 0
        ? primary
        : fallback && fallback.visible && fallback.width > 0 && fallback.height > 0
          ? fallback
          : mobileBtnFallback && mobileBtnFallback.visible && mobileBtnFallback.width > 0 && mobileBtnFallback.height > 0
            ? mobileBtnFallback
            : null;
    /* NEWCODE */

    if (!raw) return null;

    const pad = step.padding ?? 6;
    const vp = this._viewport();
    const x = Math.max(0, Math.round(raw.x - pad));
    const y = Math.max(0, Math.round(raw.y - pad));
    const maxW = Math.max(1, vp.width - x);
    const maxH = Math.max(1, vp.height - y);
    const width = Math.min(maxW, Math.round(raw.width + pad * 2));
    const height = Math.min(maxH, Math.round(raw.height + pad * 2));

    return {
      x,
      y,
      width,
      height,
      radius: raw.radius ?? 10,
      visible: true,
    };
  });

  public setTargets(targets: TourTargetMap): void {
    this._targets.set(targets);
    const total = this.activeSteps().length;
    if (total > 0 && this._currentIndex() >= total) {
      this._currentIndex.set(total - 1);
    }
  }

  public setDrawerTargets(targets: TourTargetMap): void {
    this._drawerTargets.set(targets);
  }

  public setTeacherMode(isTeacher: boolean): void {
    this._isTeacherMode.set(isTeacher);
  }

  public setSafeArea(insets: TourSafeAreaInsets): void {
    this._safeArea.set(insets);
  }

  public setViewport(width: number, height: number): void {
    if (width > 0 && height > 0) {
      this._viewport.set({ width, height });
    }
  }

  public async maybeAutoStartFirstVisit(): Promise<void> {
    if (this.autoStartAttempted || this._isOpen()) return;
    this.autoStartAttempted = true;

    const seen = await this.hasSeenTour();
    if (!seen) {
      this.start();
    }
  }

  public start(): void {
    if (this.activeSteps().length === 0) return;
    this._currentIndex.set(0);
    this._isOpen.set(true);
  }

  public next(): void {
    const total = this.activeSteps().length;
    if (total === 0) {
      this.close(true);
      return;
    }
    if (this._currentIndex() < total - 1) {
      this._currentIndex.update((i) => i + 1);
    } else {
      this.close(true);
    }
  }

  public prev(): void {
    if (this._currentIndex() > 0) {
      this._currentIndex.update((i) => i - 1);
    }
  }

  public close(markSeen = true): void {
    this._isOpen.set(false);
    this._currentIndex.set(0);
    if (markSeen) {
      void this.markTourSeen();
    }
  }

  private async hasSeenTour(): Promise<boolean> {
    try {
      const res = await Preferences.get({ key: TOUR_SEEN_PREF_KEY });
      if (res?.value === "1") return true;
    } catch {
      // Fallback to localStorage below
    }
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(TOUR_SEEN_PREF_KEY) === "1";
    } catch {
      return false;
    }
  }

  private async markTourSeen(): Promise<void> {
    try {
      await Preferences.set({ key: TOUR_SEEN_PREF_KEY, value: "1" });
    } catch {
      // Ignore storage failures
    }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(TOUR_SEEN_PREF_KEY, "1");
      }
    } catch {
      // Ignore storage failures
    }
  }
}
