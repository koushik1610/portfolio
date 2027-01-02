import {
  PHOTO_H, PHOTO_W, baseCam, between, closeInset, closingInsets, ease, faceCam, mixCam,
  projectInsetPct, stepOpacity, type Cam, type Rect,
} from "./frame";

/* Reveal's motion: the scroll stage, driven only by the scroll position.

   The hero sticks for one screen of scroll (CSS sticky, not a GSAP pin, so
   the h1 keeps the focus that "Next theme" gives it). The name fades whole,
   then both photo planes are clipped together from the full screen into a
   frame on the right (or across the top on narrow screens). The frame sticks
   while the statement, bio and figures scroll beside it or below it, and the
   picture inside moves from the face to the shoulder and back. The frame then
   scrolls away with its section into the pale sheet. Project pictures open
   from a 10 percent inset, and the portrait returns at Write to me, opening
   upward. All state is a function of scrollY and the measured layout.

   There is no preloader and no timer. The page as written in the markup is
   the first frame and the resting state. Nothing here runs under reduced
   motion, and if this file fails the page stays in place. */

const SOURCE_W = PHOTO_W;
const SOURCE_H = PHOTO_H;

const one = <T extends HTMLElement = HTMLElement>(root: HTMLElement, key: string): T => {
  const el = root.querySelector<T>(`[data-rv="${key}"]`);
  if (!el) throw new Error(`reveal: no [data-rv="${key}"] in the page`);
  return el;
};
const all = <T extends HTMLElement = HTMLElement>(root: HTMLElement, key: string): T[] =>
  Array.from(root.querySelectorAll<T>(`[data-rv="${key}"]`));

interface Shot { el: HTMLElement; shotTop: number; headingTop: number }

interface Plan {
  vw: number; vh: number; frameH: number;
  wrapTop: number; ownH: number;
  frame: Rect;
  base: Cam; cam1: Cam; cam2: Cam; cam3: Cam;
  stepCenters: number[]; stepTarget: number;
  y1: number; y2: number; y3: number;
  clipStart: number; clipEnd: number;
  nameStart: number; nameEnd: number; hudEnd: number;
  shots: Shot[];
  closeTop: number; closeStart: number; closeEnd: number; closeCam: Cam;
}

/** Starts the motion for the page under `root`. Returns the cleanup. */
export function startReveal(root: HTMLElement): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: no-preference)");
  let stop: (() => void) | null = null;
  const sync = () => {
    if (query.matches) {
      if (!stop) stop = run(root);
    } else if (stop) {
      stop();
      stop = null;
    }
  };
  sync();
  query.addEventListener("change", sync);
  return () => {
    query.removeEventListener("change", sync);
    if (stop) stop();
    stop = null;
  };
}

function run(root: HTMLElement): () => void {
  const wrap = one(root, "wrap");
  const pin = one(root, "pin");
  const frame = one(root, "frame");
  const target = one(root, "target").firstElementChild as HTMLElement;
  const own = one(root, "own");
  const steps = all(root, "step");
  const plate = one(root, "plate");
  const subject = one(root, "subject");
  const veil = one(root, "veil");
  const name = one(root, "name");
  const hud = one(root, "hud");
  const close = one(root, "close");
  const closePlate = one(root, "closeplate");
  const shots = all(root, "shot").map((el) => ({ el, heading: (el.nextElementSibling as HTMLElement | null) ?? el }));
  const plates = [plate, subject];
  for (const p of [...plates, closePlate]) p.style.transformOrigin = "0 0";

  root.dataset.motion = "on";

  let plan: Plan | null = null;
  let frameId = 0;
  let lastY = Number.NaN;
  let lastSize = "";
  let alive = true;

  const boxTop = (el: Element): number => el.getBoundingClientRect().top + window.scrollY;

  const mode = () => {
    const w = window.innerWidth, h = window.innerHeight;
    if (w >= 1024) return "wide" as const;
    if (h < 500) return "sideways" as const;
    return "narrow" as const;
  };

  const measure = (): Plan => {
    const scroll = window.scrollY;
    const frameRectEl = frame.getBoundingClientRect();
    const pinRect = pin.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const W = frameRectEl.width, frameH = frameRectEl.height, H = window.innerHeight;
    const frameBox: Rect = {
      x: targetRect.left - pinRect.left,
      y: targetRect.top - pinRect.top,
      w: targetRect.width,
      h: targetRect.height,
    };
    const m = mode();
    const fx = m === "wide" ? 0.5 : 0.55;
    const fy = m === "wide" ? 0.4 : 0.5;
    const base = baseCam(W, frameH, fx, fy);
    const cap = base.k * 1.22;
    /* Statement close (face height 0.84 on phones), bio wide at the shirt,
       figures in between. Every camera keeps the face whole and the photo
       covering the frame. */
    const cam1 = m === "wide"
      ? faceCam(frameBox, 0.88, Infinity, 0.5, 0.5, cap)
      : faceCam(frameBox, Infinity, 0.84, 0.5, 0.5, cap);
    const cam2 = faceCam(frameBox, 0.45, Infinity, 0.5, 0.32, cap);
    const cam3 = faceCam(frameBox, 0.64, Infinity, 0.5, 0.41, cap);
    const stepTarget = m === "narrow" ? (H + frameBox.y + frameBox.h) / (2 * H) : 0.5;
    const stepCenters = steps.map((s) => {
      const r = s.getBoundingClientRect();
      return r.top + scroll + r.height / 2;
    });
    const y1 = stepCenters[0] - stepTarget * H;
    const y2 = stepCenters[1] - stepTarget * H;
    const y3 = stepCenters[2] - stepTarget * H;
    const wrapTop = boxTop(wrap);
    const clipStart = wrapTop + 0.22 * H;
    const clipEnd = Math.min(wrapTop + 0.55 * H, y1 - 0.04 * H);
    const cw = close.clientWidth, ch = close.clientHeight;
    const closeBaseK = Math.max(cw / SOURCE_W, ch / SOURCE_H);
    const closeCam = faceCam({ x: 0, y: 0, w: cw, h: ch }, 0.76, 0.62, 0.5, 0.45, closeBaseK * 1.22);
    const closeTop = boxTop(close);
    return {
      vw: W, vh: H, frameH, wrapTop, ownH: own.offsetHeight, frame: frameBox,
      base, cam1, cam2, cam3, stepCenters, stepTarget, y1, y2, y3,
      clipStart, clipEnd,
      nameStart: wrapTop + 0.03 * H, nameEnd: wrapTop + 0.22 * H, hudEnd: wrapTop + 0.2 * H,
      shots: shots.map(({ el, heading }) => ({ el, shotTop: boxTop(el), headingTop: boxTop(heading) })),
      closeTop, closeStart: closeTop - H, closeEnd: closeTop - 0.55 * H, closeCam,
    };
  };

  const camTransform = (cam: Cam) =>
    `translate3d(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px, 0) scale(${cam.k.toFixed(5)})`;

  const apply = () => {
    if (!plan) plan = measure();
    const p = plan;
    const y = window.scrollY;
    lastY = y;

    const nameP = between(y, p.nameStart, p.nameEnd);
    name.style.opacity = (1 - nameP).toFixed(3);
    name.style.visibility = nameP >= 1 ? "hidden" : "visible";

    const hudP = between(y, p.wrapTop + 0.02 * p.vh, p.hudEnd);
    hud.style.opacity = (1 - hudP).toFixed(3);
    hud.style.transform = `translate3d(0, ${(-0.04 * p.vh * ease(hudP)).toFixed(1)}px, 0)`;
    hud.style.visibility = hudP >= 1 ? "hidden" : "visible";
    hud.style.pointerEvents = hudP > 0 ? "none" : "";
    veil.style.opacity = (1 - hudP).toFixed(3);

    const closeP = between(y, p.clipStart, p.clipEnd);
    if (closeP <= 0) {
      frame.style.clipPath = "none";
    } else {
      const [top, right, bottom, left] = closingInsets(p.frame, p.vw, p.frameH, closeP);
      frame.style.clipPath = `inset(${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px)`;
    }
    /* The steps fade in with the last fifth of the close: opacity 0 at 80%
       and full at 100%, hidden only while completely clear. */
    const ownP = between(closeP, 0.8, 1);
    own.style.opacity = ownP.toFixed(3);
    own.style.visibility = ownP <= 0 ? "hidden" : "visible";

    let cam: Cam;
    if (y <= p.y1) cam = mixCam(p.base, p.cam1, closeP);
    else if (y <= p.y2) cam = mixCam(p.cam1, p.cam2, ease(between(y, p.y1, p.y2)));
    else if (y <= p.y3) cam = mixCam(p.cam2, p.cam3, ease(between(y, p.y2, p.y3)));
    else cam = p.cam3;
    const t = camTransform(cam);
    plate.style.transform = t;
    subject.style.transform = t;

    const targetY = y + p.stepTarget * p.vh;
    steps.forEach((el, i) => {
      const distanceVh = Math.abs(p.stepCenters[i] - targetY) / p.vh;
      el.style.opacity = stepOpacity(distanceVh).toFixed(2);
    });

    for (const shot of p.shots) {
      const inset = projectInsetPct(shot.shotTop, shot.headingTop, y, p.vh);
      shot.el.style.clipPath = inset > 0.01 ? `inset(${inset.toFixed(2)}%)` : "none";
    }

    const closeP2 = between(y, p.closeStart, p.closeEnd);
    close.style.clipPath = closeP2 <= 0 ? "inset(100% 0 0 0)" : closeP2 >= 1 ? "none" : `inset(${closeInset(closeP2).toFixed(2)}% 0 0 0)`;
    closePlate.style.transform = camTransform(p.closeCam);
  };

  const invalidate = () => {
    if (!alive) return;
    plan = null;
    if (!frameId) frameId = window.requestAnimationFrame(tick);
  };

  const tick = () => {
    frameId = 0;
    if (!alive) return;
    apply();
  };

  const onScroll = () => {
    if (!alive) return;
    if (plan && window.scrollY === lastY) return;
    if (!frameId) frameId = window.requestAnimationFrame(tick);
  };

  const onLoad = () => invalidate();
  const ro = new ResizeObserver(() => {
    const key = `${root.offsetWidth}x${root.offsetHeight}`;
    if (key === lastSize) return;
    lastSize = key;
    invalidate();
  });

  apply();
  lastSize = `${root.offsetWidth}x${root.offsetHeight}`;
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onLoad, { passive: true });
  window.addEventListener("load", onLoad);
  ro.observe(root);
  if (document.fonts) {
    void document.fonts.ready.then(() => {
      if (alive) invalidate();
    });
  }

  return () => {
    alive = false;
    if (frameId) window.cancelAnimationFrame(frameId);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onLoad);
    window.removeEventListener("load", onLoad);
    ro.disconnect();
    delete root.dataset.motion;
    const touched: Array<[HTMLElement, string[]]> = [
      [frame, ["clip-path"]],
      [plate, ["transform", "transform-origin"]],
      [subject, ["transform", "transform-origin"]],
      [closePlate, ["transform", "transform-origin"]],
      [veil, ["opacity"]],
      [name, ["opacity", "visibility"]],
      [hud, ["opacity", "transform", "visibility", "pointer-events"]],
      [close, ["clip-path"]],
      [own, ["opacity", "visibility"]],
      ...steps.map((el): [HTMLElement, string[]] => [el, ["opacity"]]),
      ...shots.map(({ el }): [HTMLElement, string[]] => [el, ["clip-path"]]),
    ];
    for (const [el, props] of touched) {
      for (const prop of props) el.style.removeProperty(prop);
    }
  };
}
