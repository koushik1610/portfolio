import { useLayoutEffect, type RefObject } from "react";
import { createMarble, drawMarble, type MarbleProgram } from "./shader";
import { buildSheet, stateAt, type Box, type SheetPlan } from "./sheet";

/* Moves Marble by its scroll position and by nothing else. Layout is measured
   once on load and resize; the sheet clip-path is set in page coordinates on
   .mb-ground while the sticky 100svh canvas redraws at most once per scroll
   frame and schedules no frames while still. Under reduced motion or without
   WebGL2 the ground and rows rest still. */

const MAX_DPR = 1.25;

export function useMarbleScroll(ref: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    const ground = root.querySelector<HTMLElement>("[data-mb-ground]");
    const canvas = root.querySelector<HTMLCanvasElement>("[data-mb-canvas]");
    const first = root.querySelector<HTMLElement>(".mb-first");
    const proof = root.querySelector<HTMLElement>(".mb-proof");
    const workH = root.querySelector<HTMLElement>("#mb-work-h");
    const workP = root.querySelector<HTMLElement>("#mb-work .mb-head p");
    const tiles = Array.from(root.querySelectorAll<HTMLElement>(".mb-tile"));
    const decH = root.querySelector<HTMLElement>("#mb-decision-h");
    const decRows = Array.from(root.querySelectorAll<HTMLElement>(".mb-record > div"));
    const carH = root.querySelector<HTMLElement>("#mb-career-h");
    const roleRows = Array.from(root.querySelectorAll<HTMLElement>(".mb-role"));
    const contact = root.querySelector<HTMLElement>(".mb-contact");
    const settleEls = Array.from(root.querySelectorAll<HTMLElement>("[data-mb-settle]"));

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let marble: MarbleProgram | null = canvas ? createMarble(canvas) : null;
    const webgl = Boolean(marble);
    root.dataset.mbWebgl = String(webgl);
    let still = calm.matches || !webgl;
    let onScreen = true;
    let plan: SheetPlan | null = null;
    let originY = 0;
    let canvasW = 0;
    let canvasH = 0;
    let frame = 0;
    let lastScroll = Number.NaN;
    let drawnCanvasScroll = Number.NaN;
    const lastTransforms = new Array<string>(settleEls.length).fill("");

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

    /** Actual visible line boxes for text inside `el`, ignoring `.visually-hidden`. */
    const textBoxes = (el: HTMLElement): Box[] => {
      const boxes: Box[] = [];
      const range = document.createRange();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const sy = window.scrollY - originY;
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!node.textContent || !node.textContent.trim()) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest(".visually-hidden")) continue;
        range.selectNodeContents(node);
        for (const r of Array.from(range.getClientRects())) {
          if (r.width <= 0 || r.height <= 0) continue;
          boxes.push({ top: r.top + sy, bottom: r.bottom + sy, left: r.left, right: r.right });
        }
      }
      return boxes;
    };

    /** Combined bounding box of visible text inside `el` (falls back to element box). */
    const textEnvelope = (el: HTMLElement): Box => {
      const lines = textBoxes(el);
      if (!lines.length) return measureBox(el);
      return {
        top: Math.min(...lines.map((b) => b.top)),
        bottom: Math.max(...lines.map((b) => b.bottom)),
        left: Math.min(...lines.map((b) => b.left)),
        right: Math.max(...lines.map((b) => b.right)),
      };
    };

    const drawCanvas = (scroll: number): void => {
      if (!marble || !canvas || !onScreen || document.hidden || !canvasW || !canvasH) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const viewport = plan?.viewport ?? window.innerHeight;
      drawMarble(marble, canvasW, canvasH, dpr, calm.matches ? 0 : scroll, viewport);
      canvas.dataset.live = "true";
      drawnCanvasScroll = scroll;
    };

    const clearRows = (): void => {
      for (let i = 0; i < settleEls.length; i++) {
        if (lastTransforms[i] !== "") {
          settleEls[i].style.transform = "";
          lastTransforms[i] = "";
        }
      }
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
      for (let i = 0; i < settleEls.length; i++) {
        const off = state.rows[i] ?? 0;
        const nextTransform = off > 0.02 ? `translate3d(0, ${off.toFixed(2)}px, 0)` : "";
        if (lastTransforms[i] !== nextTransform) {
          settleEls[i].style.transform = nextTransform;
          lastTransforms[i] = nextTransform;
        }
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

      canvasW = canvas ? canvas.clientWidth || width : width;
      canvasH = canvas ? canvas.clientHeight || viewport : viewport;

      const tileBoxes = tiles.map(measureBox).sort((a, b) => a.top - b.top || a.left - b.left);
      const tileRows: Box[] = [];
      for (const b of tileBoxes) {
        const last = tileRows[tileRows.length - 1];
        if (last && Math.abs(last.top - b.top) < 4) {
          last.top = Math.min(last.top, b.top);
          last.bottom = Math.max(last.bottom, b.bottom);
          last.left = Math.min(last.left, b.left);
          last.right = Math.max(last.right, b.right);
        } else {
          tileRows.push({ ...b });
        }
      }

      const obstacles: Box[] = [...tileBoxes];
      if (workH) obstacles.push(...textBoxes(workH));
      if (workP) obstacles.push(...textBoxes(workP));
      if (decH) obstacles.push(...textBoxes(decH));
      for (const row of decRows) obstacles.push(...textBoxes(row));
      if (carH) obstacles.push(...textBoxes(carH));
      for (const row of roleRows) obstacles.push(...textBoxes(row));

      const contactKids: Box[] = [];
      if (contact) {
        for (const child of Array.from(contact.children)) {
          const el = child as HTMLElement;
          if (el.classList.contains("visually-hidden")) continue;
          if (el.classList.contains("th-cta-row")) {
            for (const btn of Array.from(el.children)) contactKids.push(measureBox(btn as HTMLElement));
          } else if (el.classList.contains("mb-contacts")) {
            for (const li of Array.from(el.children)) contactKids.push(textEnvelope(li as HTMLElement));
          } else if (el.classList.contains("sc-ask")) {
            const head = el.querySelector<HTMLElement>(".sc-ask-head");
            const note = el.querySelector<HTMLElement>(".sc-ask-note");
            if (head) contactKids.push(...textBoxes(head));
            if (note) contactKids.push(...textBoxes(note));
            for (const li of Array.from(el.querySelectorAll<HTMLElement>(".sc-ask-links li"))) {
              contactKids.push(textEnvelope(li));
            }
          } else if (el.tagName === "BUTTON") {
            contactKids.push(measureBox(el));
          } else {
            contactKids.push(...textBoxes(el));
          }
        }
        obstacles.push(...contactKids);
      }

      const decRowBoxes = decRows.map(textEnvelope);
      const roleBoxes = roleRows.map(textEnvelope);
      const settle = settleEls.map((el) => (el.classList.contains("mb-section") ? contentBox(el) : measureBox(el)));

      plan = buildSheet({
        width,
        height,
        viewport,
        heroBottom: first ? measureBox(first).bottom : viewport,
        proofBottom: proof ? measureBox(proof).bottom : (first ? measureBox(first).bottom : viewport),
        obstacles,
        tileRows,
        swells: {
          workHead: workH ? textEnvelope(workH) : undefined,
          workP: workP ? textEnvelope(workP) : undefined,
          decisionHead: decH ? textEnvelope(decH) : undefined,
          decisionRows: decRowBoxes,
          careerHead: carH ? textEnvelope(carH) : undefined,
          careerRows: roleBoxes,
          contact: contact ? contentBox(contact) : undefined,
          contactKids,
        },
        settle,
      });

      if (ground) ground.style.clipPath = plan.clipPath;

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
