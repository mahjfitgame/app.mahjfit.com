import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameTourService } from "./service";

describe("GameTourService", () => {
  let service: GameTourService;

  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
    });
    service = new GameTourService();
    service.setViewport(1280, 720);
  });

  it("starts closed and opens at step 0 when targets exist", () => {
    expect(service.isOpen()).toBe(false);
    service.setTargets({
      "bottom-rack": { x: 100, y: 580, width: 800, height: 90, visible: true },
      "discard-area": { x: 200, y: 200, width: 600, height: 220, visible: true },
    });

    service.start();
    expect(service.isOpen()).toBe(true);
    expect(service.currentIndex()).toBe(0);
    expect(service.currentStep()?.id).toBe("bottom-rack");
  });

  it("resolves mobile fallbackTargetId when desktop HUD icons are hidden", () => {
    service.setTargets({
      "bottom-rack": { x: 20, y: 600, width: 350, height: 80, visible: true },
      "discard-area": { x: 20, y: 200, width: 350, height: 200, visible: true },
      "mobile-action-btn": { x: 330, y: 120, width: 36, height: 36, visible: true },
    });

    const ids = service.activeSteps().map((s) => s.id);
    expect(ids).toContain("hud-sort");
    expect(ids).toContain("hud-hint");

    service.start();
    const sortIndex = service.activeSteps().findIndex((s) => s.id === "hud-sort");
    for (let i = 0; i < sortIndex; i++) service.next();
    expect(service.currentRect()?.x).toBe(330 - 8);
  });

  it("shows teacher-mode step only when teacher mode is active", () => {
    service.setTargets({
      "bottom-rack": { x: 100, y: 580, width: 800, height: 90, visible: true },
      "discard-area": { x: 200, y: 200, width: 600, height: 220, visible: true },
      "top-rack": { x: 200, y: 30, width: 600, height: 60, visible: true },
    });

    expect(service.activeSteps().some((s) => s.id === "teacher-mode")).toBe(false);
    service.setTeacherMode(true);
    expect(service.activeSteps().some((s) => s.id === "teacher-mode")).toBe(true);
  });

  it("navigates next/prev and closes on completion", () => {
    service.setTargets({
      "bottom-rack": { x: 100, y: 580, width: 800, height: 90, visible: true },
      "discard-area": { x: 200, y: 200, width: 600, height: 220, visible: true },
    });

    service.start();
    expect(service.totalSteps()).toBe(2);
    service.next();
    expect(service.currentIndex()).toBe(1);
    service.prev();
    expect(service.currentIndex()).toBe(0);
    service.next();
    service.next();
    expect(service.isOpen()).toBe(false);
  });

  it("auto-starts once for first-time players and skips when already seen", async () => {
    service.setTargets({
      "bottom-rack": { x: 100, y: 580, width: 800, height: 90, visible: true },
      "discard-area": { x: 200, y: 200, width: 600, height: 220, visible: true },
    });

    await service.maybeAutoStartFirstVisit();
    expect(service.isOpen()).toBe(true);
    service.close(true);
    expect(service.isOpen()).toBe(false);

    // Calling again in same session or after seen does not reopen
    await service.maybeAutoStartFirstVisit();
    expect(service.isOpen()).toBe(false);
  });
});
