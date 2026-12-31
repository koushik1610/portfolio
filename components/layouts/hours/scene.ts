/* ─────────────────────────────────────────────────────────────────────────────
   HOURS: THE SCENE AS A FUNCTION OF SCROLL PROGRESS.

   The three drawings are one sheet driven only by the stage progress p: 0 at
   the top of the stage, 1 at its end. This file is the pure part, with no DOM
   and no path aliases, so the unit test imports it directly.

   p 0 to 0.18   desk
   p 0.18 to 0.42 standing wipes in from the bottom edge
   p 0.42 to 0.58 standing
   p 0.58 to 0.82 falling wipes in from the top edge
   p 0.82 to 1    falling

   The falling drawing also travels down 6% of the sheet and turns 3 degrees
   during its own part (p 0.58 to 1). The other drawings stay still.
   The ground scene is day below p 0.30, evening from 0.30, night from 0.70.
   ───────────────────────────────────────────────────────────────────────────── */

export type Scene = "day" | "evening" | "night";

export const SCENE_LABEL: Record<Scene, string> = {
  day: "Working hours",
  evening: "Evening",
  night: "Late night",
};

export interface SceneState {
  scene: Scene;
  /** 0 hidden to 1 whole. Standing wakes from the bottom edge. */
  standingWipe: number;
  /** 0 hidden to 1 whole. Falling wakes from the top edge. */
  fallingWipe: number;
  /** 0 at the start of falling's part (p 0.58) to 1 at p 1. */
  fallMove: number;
}

export const WIPE = {
  standingStart: 0.18,
  standingEnd: 0.42,
  fallingStart: 0.58,
  fallingEnd: 0.82,
  fallEnd: 1,
  eveningFrom: 0.3,
  nightFrom: 0.7,
} as const;

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

const between = (p: number, start: number, end: number): number =>
  clamp01((p - start) / (end - start));

/** Turn a scroll progress (clamped to 0 to 1) into the scene and wipe values. */
export function sceneAt(progress: number): SceneState {
  const p = Number.isFinite(progress) ? clamp01(progress) : 0;
  const scene: Scene = p < WIPE.eveningFrom ? "day" : p < WIPE.nightFrom ? "evening" : "night";
  return {
    scene,
    standingWipe: between(p, WIPE.standingStart, WIPE.standingEnd),
    fallingWipe: between(p, WIPE.fallingStart, WIPE.fallingEnd),
    fallMove: between(p, WIPE.fallingStart, WIPE.fallEnd),
  };
}
