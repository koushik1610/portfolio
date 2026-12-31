import { useLayoutEffect, type RefObject } from "react";
import { createMarble, drawMarble, type MarbleProgram } from "./shader";
import { buildVein, stateAt, veinPath, type Block, type Box, type VeinPlan } from "./vein";

/* Moves Marble by its scroll position and by nothing else. Layout is measured
   once on load, resize and font/track changes; a scroll event reads no layout
   and shares one requestAnimationFrame with the marbled ground, so a burst or
   a whole scroll gesture costs one frame and an idle page schedules none.
   Under reduced motion or without WebGL2 the ground, the vein and the rows rest
   still. Every moving part uses transform. */

const MAX_DPR = 1.25;

export function useMarbleScroll(ref: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    const canvas = root.querySelector<HTMLCanvasElement>("[data-mb-canvas]");
    const base = root.querySelector<SVGSVGElement>("[data-mb-vein-base]");
    const pulse = root.querySelector<SVGSVGElement>("[data-mb-vein-pulse]");
    const shift = root.querySelector<SVGGElement>("[data-mb-vein-shift]");
    const grads = Array.from(root.querySelectorAll<SVGLinearGradientElement>("[data-mb-vein-grad]"));
    const paths = Array.from(root.querySelectorAll<SVGPathElement>("[data-mb-vein-path]"));
    const first = root.querySelector<HTMLElement>(".mb-first");
    const tiles = Array.from(root.querySelectorAll<HTMLElement>(".mb-tile"));
    const record = root.querySelector<HTMLElement>(".mb-record");
    const roles = root.querySelector<HTMLElement>(".mb-roles");
    const contact = root.querySelector<HTMLElement>(".mb-contact");
    const settleEls = Array.from(root.querySelectorAll<HTMLElement>("[data-mb-settle]"));

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let marble: MarbleProgram | null = canvas ? createMarble(canvas) : null;
    const webgl = Boolean(marble);
    root.dataset.mbWebgl = String(webgl);
    let still = calm.matches || !webgl;
    let onScreen = true;
    let plan: VeinPlan | null = null;
    let originY = 0;
    let frame = 0;
    let lastScroll = Number.NaN;
    let drawnCanvasScroll = Number.NaN;

    const measureBox = (el: HTMLElement): Box => {
      const r = el.getBoundingClientRect();
      return { top: r.top + window.scrollY - originY, bottom: r.bottom + window.scrollY - originY, left: r.left, right: r.right };
    };
    const contentBox = (el: HTMLElement): Box => {
      const b = measureBox(el);
      const cs = getComputedStyle(el);
      const num = (key: string) => parseFloat(cs.getPropertyValue(key)) || 0;
      return {
        top: b.top + num("padding-top"),
        bottom: b.bottom - num("padding-bottom"),
        left: b.left + num("padding-left"),
        right: b.right - num("padding-right"),
      };
    };

    const drawCanvas = (scroll: number): void => {
      if (!marble || !canvas || !onScreen || document.hidden) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      drawMarble(marble, dpr, calm.matches ? 0 : scroll);
      canvas.dataset.live = "true";
      drawnCanvasScroll = scroll;
    };

    const clearRows = (): void => {
      for (const el of settleEls) el.style.transform = "";
      if (pulse) pulse.style.transform = "";
      if (shift) shift.style.transform = "";
    };

    const applyStill = (): void => {
      still = calm.matches || !webgl;
      if (still) root.dataset.mbStill = "true";
      else delete root.dataset.mbStill;
      if (still) clearRows();
    };

    const paint = (scroll: number): void => {
      frame = 0;
      if (!plan) return;
      lastScroll = scroll;
      if (still) {
        clearRows();
        drawCanvas(scroll);
        return;
      }
      const state = stateAt(plan, scroll);
      if (pulse) pulse.style.transform = `translate3d(0, ${state.bandTop.toFixed(2)}px, 0)`;
      if (shift) shift.style.transform = `translate3d(0, ${(-state.bandTop).toFixed(2)}px, 0)`;
      for (let i = 0; i < settleEls.length; i++) {
        const off = state.rows[i] ?? 0;
        settleEls[i].style.transform = off > 0.02 ? `translate3d(0, ${off.toFixed(2)}px, 0)` : "";
      }
      drawCanvas(scroll);
    };

    const layout = (): void => {
      /* Measure unshifted document positions; ResizeObserver can fire while rows are translated. */
      clearRows();
      const rect = root.getBoundingClientRect();
      originY = rect.top + window.scrollY;
      const width = rect.width;
      const height = rect.height;
      const viewport = window.innerHeight;
      if (!width || !height) return;

      const tileBoxes = tiles.map(measureBox).sort((a, b) => a.top - b.top || a.left - b.left);
      const rowBoxes: Box[] = [];
      for (const b of tileBoxes) {
        const last = rowBoxes[rowBoxes.length - 1];
        if (last && Math.abs(last.top - b.top) < 4) {
          last.top = Math.min(last.top, b.top);
          last.bottom = Math.max(last.bottom, b.bottom);
          last.left = Math.min(last.left, b.left);
          last.right = Math.max(last.right, b.right);
        } else {
          rowBoxes.push({ ...b });
        }
      }
      const blocks: Block[] = rowBoxes.map((b, i) => ({ ...b, id: `row-${i}` }));
      if (record) blocks.push({ ...contentBox(record), id: "decision" });
      if (roles) blocks.push({ ...contentBox(roles), id: "career" });
      if (contact) blocks.push({ ...contentBox(contact), id: "contact" });
      const settle = settleEls.map((el) => (el.classList.contains("mb-section") ? contentBox(el) : measureBox(el)));

      plan = buildVein({
        width,
        height,
        viewport,
        heroBottom: first ? measureBox(first).bottom : viewport,
        blocks,
        settle,
      });

      if (base) {
        base.setAttribute("viewBox", `0 0 ${width.toFixed(2)} ${height.toFixed(2)}`);
        base.style.height = `${height.toFixed(2)}px`;
      }
      if (pulse) {
        pulse.setAttribute("viewBox", `0 0 ${width.toFixed(2)} ${plan.band.toFixed(2)}`);
        pulse.style.height = `${plan.band.toFixed(2)}px`;
      }
      for (const grad of grads) grad.setAttribute("y2", height.toFixed(2));
      const d = veinPath(plan.points);
      for (const path of paths) path.setAttribute("d", d);
      root.style.setProperty("--mb-vein-w", `${plan.stroke.toFixed(2)}px`);

      applyStill();
      const scroll = window.scrollY - originY;
      if (still) {
        lastScroll = scroll;
        clearRows();
        drawnCanvasScroll = Number.NaN;
        drawCanvas(0);
      } else {
        paint(scroll);
      }
    };

    const schedule = (): void => {
      if (still || frame || !plan) return;
      const scroll = window.scrollY - originY;
      if (scroll === lastScroll) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (!plan || still) return;
        const next = window.scrollY - originY;
        if (next === lastScroll) return;
        paint(next);
      });
    };

    const onScroll = (): void => {
      if (still) return;
      schedule();
    };

    const onCalm = (): void => {
      applyStill();
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      const scroll = window.scrollY - originY;
      if (still) {
        lastScroll = scroll;
        drawnCanvasScroll = Number.NaN;
        drawCanvas(0);
      } else {
        lastScroll = Number.NaN;
        paint(scroll);
      }
    };

    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) return;
      const scroll = window.scrollY - originY;
      if (still) {
        if (drawnCanvasScroll !== 0) drawCanvas(0);
        return;
      }
      if (scroll !== drawnCanvasScroll) drawCanvas(scroll);
    });
    if (canvas) seen.observe(canvas);

    const sized = new ResizeObserver(layout);
    sized.observe(root);

    const onLost = (e: Event): void => {
      e.preventDefault();
      marble = null;
      if (canvas) delete canvas.dataset.live;
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const onRestored = (): void => {
      if (!canvas) return;
      marble = createMarble(canvas);
      drawnCanvasScroll = Number.NaN;
      if (marble) drawCanvas(calm.matches ? 0 : window.scrollY - originY);
    };
    const onVisible = (): void => {
      if (document.hidden || still || !marble) return;
      const scroll = window.scrollY - originY;
      if (scroll !== drawnCanvasScroll) drawCanvas(scroll);
    };

    if (canvas) {
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);
    }
    document.addEventListener("visibilitychange", onVisible);
    calm.addEventListener("change", onCalm);
    window.addEventListener("scroll", onScroll, { passive: true });

    layout();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      calm.removeEventListener("change", onCalm);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("scroll", onScroll);
      if (canvas) {
        canvas.removeEventListener("webglcontextlost", onLost);
        canvas.removeEventListener("webglcontextrestored", onRestored);
      }
      delete root.dataset.mbStill;
    };
  }, [ref]);
}
