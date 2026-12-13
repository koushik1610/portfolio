/* Hours character prototype: a jointed SVG figure that sits at a desk in the
   morning, falls through the day and lands at night.

   Forked from Character_Portfolio by Ravi Paribrajak
   https://github.com/Ravi-paribrajak/Character_Portfolio
   MIT License, Copyright (c) 2026 Ravi Paribrajak. Full text: /licenses/character-portfolio.txt

   Kept from the source: the capsule-limb rig (RIG, poseActor, setPart), the
   spring that chases each pose, the ink-then-fill garment drawing, and the
   free-fall route through waypoints.
   Changed: new head, hair, beard, face and clothes, hand-traced from the
   owner's own photo; new colours; new chair, desk and cup; a "stand" pose in
   place of "cheer"; no hood, strings, yo-yo, intro, altimeter or content.
   Added: still poses for review (?pose=sit|fall|land|stand) and a still,
   snap-to-pose version under prefers-reduced-motion. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (v, a, b) => clamp((v - a) / ((b - a) || 1), 0, 1);
  const smooth = t => t * t * (3 - 2 * t);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STILL = new URLSearchParams(location.search).get('pose');
  const D2R = Math.PI / 180;
  const INK = '#1a1714';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  /* Colours sampled from the owner's photo, then pushed to flat cartoon values. */
  const CH = {
    skin: '#b57c58',
    hair: '#16120f',
    beard: '#231b16',
    iris: '#3a2418',
    shirt: '#f6f4ef',
    shirtShade: '#d8d2c6',
    trousers: '#2f3a4f',
    shoes: '#6a4430',
    cup: '#e9e3d6',
    accent: '#d9813f',
  };

  /* ---------- artwork (drawn for this fork) ---------- */
  function setArt() {
    const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    // chair: the seat point (where his hips sit) is 0,0
    const chair = `
      <path d="M-58-150q0-14 14-14h88q14 0 14 14v104h-116z" fill="#8a5a3c" ${s}/>
      <path d="M-46-150h92M-46-120h92M-46-90h92" fill="none" stroke="#6f4630" stroke-width="3"/>
      <path d="M-50 12-60 128M50 12 60 128M-30 12-34 120M30 12 34 120" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
      <path d="M-50 12-60 128M50 12 60 128M-30 12-34 120M30 12 34 120" fill="none" stroke="#7a4d33" stroke-width="5" stroke-linecap="round"/>
      <rect x="-74" y="-4" width="148" height="20" rx="7" fill="#9c6a48" ${s}/>`;
    // desk to his right, with an open laptop, a lamp and a plant
    const desk = `
      <path d="M120-44v172M300-44v172" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
      <path d="M120-44v172M300-44v172" fill="none" stroke="#5c6470" stroke-width="5" stroke-linecap="round"/>
      <rect x="104" y="-58" width="214" height="16" rx="5" fill="#c79a6b" ${s}/>
      <path d="M128-60h78l6 4h-90z" fill="#9aa3ae" ${s}/>
      <path d="M200-60 214-122q1-5 6-4l3 1q4 1 3 5l-14 60" fill="#7c8592" ${s}/>
      <circle cx="217" cy="-96" r="3" fill="#f6f4ef"/>
      <path d="M258-58q-2-22 12-22t12 22z" fill="${CH.accent}" ${s}/>
      <path d="M270-80c-14-10-12-30-2-36M270-80c10-12 18-14 26-10M270-80c-4-14 6-24 14-26" fill="none" stroke="#3f6b47" stroke-width="5" stroke-linecap="round"/>
      <path d="M296-58v-78q0-8-8-10l-26-8" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M250-160l26 4-10 22z" fill="#3c4655" ${s}/>`;
    return { chair, desk };
  }

  function actorArt() {
    const c = CH;
    const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    const line = w => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
    const skinSh = mix(c.skin, '#4a1f0e', .28);
    const trSh = mix(c.trousers, '#000000', .35);
    const fold = `fill="none" stroke="${mix(c.trousers, '#ffffff', .28)}" stroke-width="2.2" stroke-linecap="round"`;
    const crease = `fill="none" stroke="${c.shirtShade}" stroke-width="2.2" stroke-linecap="round"`;
    const hairHi = mix(c.hair, '#8d8aa0', .34);
    const stubble = mix(c.skin, c.beard, .32);

    // Limb outlines follow the source rig so the joints line up at any angle.
    const thigh = o => `
      <path class="b" d="M-21 0A21 21 0 0 1 21 0C23 32 20 62 18 92A18 18 0 0 1-18 92C-20 62-23 32-21 0z" fill="${c.trousers}" ${s}/>
      <path class="d" d="M-21 0A21 21 0 0 1 21 0C21.7 8 21.9 14 21.7 20Q0 26-21.7 20C-21.9 14-21.7 8-21 0z" fill="${trSh}"/>
      <path class="d" d="M${o * 6} 8L${o * 4} 86" ${fold} opacity=".7"/>`;
    const shin = o => `
      <path d="M-22 84Q-28 106-16 114H24Q36 112 30 100Q24 90 12 86z" fill="${c.shoes}" ${s}/>
      <path class="d" d="M-14 92q10-4 18 0M${o * 8} 96l${o * 3} 4" ${line(1.8)} opacity=".6"/>
      <path d="M-20 113H30" ${line(5)}/>
      <path class="b" d="M-18 0A18 18 0 0 1 18 0C20 30 23 60 25 88Q0 96-25 88C-23 60-20 30-18 0z" fill="${c.trousers}" ${s}/>
      <path class="d" d="M-25 88Q0 96 25 88" ${line(3)}/>
      <path class="d" d="M${o * 5} 6L${o * 7} 84M-14 62q10 6 22 2" ${fold} opacity=".7"/>`;
    const upper = o => `
      <path class="b" d="M-15 0A15 15 0 0 1 15 0C15 22 13 42 12 60A12 12 0 0 1-12 60C-13 42-15 22-15 0z" fill="${c.shirt}" ${s}/>
      <path class="d" d="M${o * 6} 8C${o * 9} 24 ${o * 8} 40 ${o * 6} 54" ${crease}/>`;
    const fore = `
      <path d="M-9 49q-4 17 9 20q12-3 8-20z" fill="${c.skin}" ${s}/>
      <path d="M-9 54q-7 4-6 11q4 1 7-4" fill="${c.skin}" ${s}/>
      <path class="b" d="M-12 0A12 12 0 0 1 12 0C12.6 18 11.4 34 10.5 47h-21C-11.4 34-12.6 18-12 0z" fill="${c.shirt}" ${s}/>
      <rect x="-11.5" y="40" width="23" height="11" rx="3" fill="${c.shirt}" ${s}/>
      <circle class="d" cx="5" cy="45.5" r="1.8" fill="${c.shirtShade}" stroke="${INK}" stroke-width="1"/>
      <path class="d" d="M-6 12q6 6 12 2M-4 30q5 3 9 0" ${crease}/>`;

    return {
      thL: thigh(-1), thR: thigh(1), shL: shin(-1), shR: shin(1),
      // a white band-collar shirt, worn untucked, top button open
      torso: `
        <path class="b" d="M-37 10C-36-20-33-52-35-80C-38-100-50-110-58-120A14 14 0 0 1-44-134Q-30-139-16-144H16Q30-139 44-134A14 14 0 0 1 58-120C50-110 38-100 35-80C33-52 36-20 37 10Q0 18-37 10z" fill="${c.shirt}" ${s}/>
        <path class="d" d="M44-134A14 14 0 0 1 58-120C50-110 38-100 35-80C33-52 36-20 37 10q-5 1.6-11 2.4C25-20 22-52 24-80C26-104 36-120 38-136z" fill="${c.shirtShade}"/>
        <path class="d" d="M-30-6Q0 2 30-6" ${crease}/>
        <path class="d" d="M-27-96q8 12 6 30M-30-40q6 14 4 34M14-60q4 20 2 44" ${crease}/>
        <path class="d" d="M3-128V-62" ${line(2)}/>
        <path class="d" d="M9-128V-62" ${line(1.4)} opacity=".35"/>
        <g class="d" fill="${c.shirtShade}" stroke="${INK}" stroke-width="1.2"><circle cx="6" cy="-112" r="2"/><circle cx="6" cy="-94" r="2"/><circle cx="6" cy="-76" r="2"/></g>
        <path class="d" d="M-7-140L1-124 7-140z" fill="${c.skin}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path class="d" d="M-17-147Q-12-138-7-140L-8-132Q-14-134-18-138z" fill="${c.shirt}" ${s} stroke-width="2.2"/>
        <path class="d" d="M17-147Q12-138 7-140L8-132Q14-134 18-138z" fill="${c.shirt}" ${s} stroke-width="2.2"/>`,
      cup: `
        <path d="M-4-14q15 0 15 11T-4 8" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
        <path class="d" d="M-4-14q15 0 15 11T-4 8" fill="none" stroke="${c.cup}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M-32-22h28l-3 32q-11 5-22 0z" fill="${c.cup}" ${s}/>
        <path class="d" d="M-31-6h26l-.5 6h-25z" fill="${c.accent}"/>
        <ellipse class="d" cx="-18" cy="-22" rx="14" ry="4" fill="#8a5a36" ${s} stroke-width="2.4"/>
        <g class="steam d" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M-23-32q-5-7 0-13t0-12"/><path d="M-12-34q-5-6 0-12t0-11"/></g>`,
      uaL: upper(-1), uaR: upper(1), faL: fore, faR: fore,
      head: `
        <path d="M-10-20h20v24q-10 7-20 0z" fill="${c.skin}" ${s}/>
        <path class="d" d="M-8.5-18h17v9q-8.5 6-17 0z" fill="${skinSh}"/>
        <g class="hairwind"><path d="M-20-84C-24-104-8-112 0-98C4-116 22-116 22-98C30-108 42-100 34-84z" fill="${c.hair}" ${s}/></g>
        <path d="M-30-46C-35-72-26-94 2-97C28-97 37-74 31-46z" fill="${c.hair}" ${s}/>
        <ellipse cx="-26.5" cy="-41" rx="5" ry="7.5" fill="${c.skin}" ${s}/><ellipse cx="26.5" cy="-41" rx="5" ry="7.5" fill="${c.skin}" ${s}/>
        <path class="d" d="M-27.5-45q-2 4 0 8M27.5-45q2 4 0 8" ${line(1.4)} opacity=".6"/>
        <path d="M-25-58C-26-38-22-24-10-12Q0-6 10-12C22-24 26-38 25-58C25-84-25-84-25-58z" fill="${c.skin}" ${s}/>
        <path class="d" d="M-24-58Q0-50 24-58V-70H-24z" fill="${skinSh}" opacity=".8"/>
        <path class="d" d="M25-56C26-38 22-24 10-12.5Q17-28 18.5-56z" fill="${skinSh}" opacity=".6"/>
        <path class="d" d="M-23.5-33C-21-24-16-17-10-12Q0-6 10-12C16-17 21-24 23.5-33C19-27 14-24.5 8-24Q0-23-8-24C-14-24.5-19-27-23.5-33z" fill="${stubble}" opacity=".6"/>
        <g class="d">
          <path d="M-9-16.5Q-11-11-6-8Q0-5.5 6-8Q11-11 9-16.5Q4-14 0-14.5Q-4-14-9-16.5z" fill="${c.beard}"/>
          <path d="M-14-25.5Q-13.5-20-10-15.5M14-25.5Q13.5-20 10-15.5" fill="none" stroke="${c.beard}" stroke-width="2.6" stroke-linecap="round"/>
          <g class="eyes">
            <path d="M-20.5-44Q-13-51.5-5.5-44.5Q-13-39.5-20.5-44z" fill="#fff"/>
            <path d="M20.5-44Q13-51.5 5.5-44.5Q13-39.5 20.5-44z" fill="#fff"/>
            <g class="iris"><circle cx="-12.6" cy="-44.6" r="3.5" fill="${c.iris}"/><circle cx="12.6" cy="-44.6" r="3.5" fill="${c.iris}"/>
              <circle cx="-13.8" cy="-45.8" r="1.1" fill="#fff"/><circle cx="11.4" cy="-45.8" r="1.1" fill="#fff"/></g>
          </g>
          <path class="lid" d="M-21.5-44Q-13-52.5-4.5-45M21.5-44Q13-52.5 4.5-45" ${line(2.8)}/>
          <path d="M1-43Q3.5-37 4-33.5Q1-31.5-3-33" ${line(1.7)}/>
          <path d="M-14-25.5Q-13-32-4-32.5Q0-31 4-32.5Q13-32 14-25.5Q8-29 0-28.5Q-8-29-14-25.5z" fill="${c.hair}"/>
          <g class="mouth mouth--smile"><path d="M-10.5-27Q0-24.5 10.5-27Q8.5-17 0-16.5Q-8.5-17-10.5-27z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
            <path d="M-8.5-21.5Q0-18.5 8.5-21.5Q6-17.5 0-17.2Q-6-17.5-8.5-21.5z" fill="#5a1f1a"/></g>
          <g class="mouth mouth--o"><path d="M-5-26q5-3 10 0q0 11-5 11t-5-11z" fill="#5a1f1a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
          <path class="brow" d="M-22.5-52.5Q-14-58.5-4.5-54M22.5-52.5Q14-58.5 4.5-54" fill="none" stroke="${c.hair}" stroke-width="3.8" stroke-linecap="round"/>
        </g>
        <path d="M-30-46C-36-66-30-88-10-96C6-100 24-101 35-93C40-88 38-81 34-77C37-67 35-56 31-46L28-58C24-64 18-68 10-70L12-65C4-69-6-67-12-64L-10-60C-16-62-22-60-26-55z" fill="${c.hair}" ${s}/>
        <g class="d" fill="none" stroke="${hairHi}" stroke-width="1.6" stroke-linecap="round">
          <path d="M-18-84q14-10 34-8M-6-77q14-6 30-3M22-92q8 0 12 6"/>
        </g>`,
    };
  }

  /* ---------- rig ---------- */
  const RIG = { hipX: 20, thigh: 92, shin: 90, shX: 48, shY: -120, upper: 60, fore: 58, neckY: -138, head: .9 };
  const POSES = {
    sit:   { torso: 0, head: -4, thL: 58, thR: 62, thS: .72, shL: 2,   shR: -10, uaL: 22,  faL: 140, uaR: 30,  faR: 76,  wind: 0,  free: 0 },
    fall:  { torso: 0, head: -8, thL: 26, thR: 40, thS: 1,   shL: -20, shR: 14,  uaL: 122, faL: 152, uaR: 132, faR: 100, wind: 1,  free: 1 },
    brace: { torso: 0, head: 4,  thL: 10, thR: 10, thS: 1,   shL: 4,   shR: 4,   uaL: 80,  faL: 96,  uaR: 80,  faR: 96,  wind: .6, free: 0 },
    squat: { torso: 0, head: 10, thL: 64, thR: 64, thS: 1,   shL: -24, shR: -24, uaL: 50,  faL: 64,  uaR: 50,  faR: 64,  wind: 0,  free: 0 },
    stand: { torso: 0, head: -3, thL: 6,  thR: 6,  thS: 1,   shL: 2,   shR: 2,   uaL: 16,  faL: 20,  uaR: 112, faR: 160, wind: 0,  free: 0 },
  };
  const PK = Object.keys(POSES.sit);
  const actor = {
    el: $('.actor'), body: $('.actor__body'), svg: $('.actor__svg'),
    parts: {}, cur: { ...POSES.sit }, vel: {}, target: {}, state: '',
    fx: null, fy: 0, landedAt: 0, footY: 204, blinkAt: 2,
  };
  PK.forEach(p => { actor.vel[p] = 0; });

  function buildActor() {
    const art = actorArt();
    const g = n => `<g data-p="${n}">${art[n]}</g>`;
    const legs = ['thL', 'thR', 'shL', 'shR'], top = ['torso', 'uaL', 'uaR', 'faL', 'faR'];
    const order = [...legs, ...top, 'cup', 'head'];
    // Each garment is drawn twice: all pieces as an ink silhouette, then all
    // pieces as flat fill on top, so a bent joint shows no seam.
    const garment = (parts, between = '') => `<g class="ink">${parts.map(g).join('')}</g>${between}<g class="fl">${parts.map(g).join('')}</g>`;
    actor.svg.innerHTML = `<g class="ol">${order.map(g).join('')}</g><g class="art">${garment(legs)}${garment(top, g('cup'))}${g('head')}</g>`;
    order.forEach(n => { actor.parts[n] = $$(`[data-p="${n}"]`, actor.svg); });
    actor.hairwind = $$('.hairwind', actor.svg);
    actor.eyes = $('.art .eyes', actor.svg);
    actor.steam = $('.art .steam', actor.svg);
    const set = setArt();
    $('.set__chair').innerHTML = set.chair;
    $('.set__desk').innerHTML = set.desk;
  }

  function setPart(name, x, y, r, sx, sy) {
    let t = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)})`;
    if (sx !== undefined) t += ` scale(${sx.toFixed(3)} ${sy.toFixed(3)})`;
    const els = actor.parts[name];
    for (let i = 0; i < els.length; i++) els[i].setAttribute('transform', t);
  }

  function poseActor(p, t) {
    const tr = p.torso * D2R, ct = Math.cos(tr), st = Math.sin(tr);
    const rot = (x, y) => [x * ct - y * st, x * st + y * ct];
    setPart('torso', 0, 0, p.torso);
    const [nx, ny] = rot(0, RIG.neckY);
    setPart('head', nx, ny, p.torso + p.head, RIG.head, RIG.head);
    let footY = 0, handL = [0, 0];
    for (const side of [-1, 1]) {
      const L = side < 0 ? 'L' : 'R';
      const hx = side * RIG.hipX, ta = p['th' + L] * D2R, sa = p['sh' + L] * D2R;
      const kx = hx + side * Math.sin(ta) * RIG.thigh * p.thS, ky = Math.cos(ta) * RIG.thigh * p.thS;
      setPart('th' + L, hx, 0, -side * p['th' + L], 1, p.thS);
      setPart('sh' + L, kx, ky, -side * p['sh' + L]);
      footY = Math.max(footY, ky + Math.cos(sa) * (RIG.shin + 24));
      const [sx, sy] = rot(side * RIG.shX, RIG.shY);
      const ua = p['ua' + L] * D2R, fa = p['fa' + L] * D2R;
      const ex = sx + side * Math.sin(ua) * RIG.upper, ey = sy + Math.cos(ua) * RIG.upper;
      setPart('ua' + L, sx, sy, -side * p['ua' + L]);
      setPart('fa' + L, ex, ey, -side * p['fa' + L]);
      if (side < 0) handL = [ex - Math.sin(fa) * RIG.fore, ey + Math.cos(fa) * RIG.fore];
    }
    // the cup stays in his hand while seated, then floats beside him
    const fr = clamp(p.free, 0, 1.2);
    const mx = handL[0] + 4 + fr * (-52 + Math.sin(t * .9) * 16);
    const my = handL[1] - 4 + fr * (-64 + Math.cos(t * 1.2) * 14);
    setPart('cup', mx, my, fr * (150 + Math.sin(t * .7) * 50));
    const showCup = actor.state === 'sit' || actor.state === 'fall' || actor.state === 'brace';
    actor.parts.cup.forEach(el => { el.style.opacity = showCup ? 1 : 0; });
    actor.steam.style.opacity = actor.state === 'sit' ? clamp(1 - fr * 3, 0, 1) : 0;
    const hw = `translate(0 -90) scale(1 ${(.1 + clamp(p.wind, 0, 1.1) * .9).toFixed(3)}) translate(0 90)`;
    actor.hairwind.forEach(h => h.setAttribute('transform', hw));
    actor.footY = footY;
  }

  /* ---------- page measure and route ---------- */
  const S = { y: 0, smooth: 0, vel: 0 };
  const M = { max: 1 };
  const setEl = $('.set'), groundEl = $('.ground');
  let vw = 0, vh = 0, k = 1, mobile = false, free = [];

  function measure() {
    vw = innerWidth; vh = innerHeight; mobile = vw < 700;
    k = mobile ? clamp(vw / 620, .5, .8) : clamp(Math.min(vw / 1280, vh / 820), .6, 1.15);
    M.max = Math.max(1, document.documentElement.scrollHeight - vh);
    const sy = scrollY;
    // seat: in the first screen, left of centre (centred on phones)
    M.seat = { x: (mobile ? .34 : .36) * vw, y: (mobile ? .6 : .62) * vh };
    const g = groundEl.getBoundingClientRect();
    M.ground = { x: (mobile ? .5 : .62) * vw, y: g.top + sy };
    // free fall: the figure stays near mid-screen while the page moves past
    const X = (d, m) => (mobile ? m : d) * vw;
    free = [
      { s: .1,  x: X(.38, .4), y: .4 * vh, r: -18 },
      { s: .3,  x: X(.24, .3), y: .44 * vh, r: 28 },
      { s: .5,  x: X(.7, .66), y: .42 * vh, r: -32 },
      { s: .7,  x: X(.34, .36), y: .46 * vh, r: 20 },
      { s: .84, x: X(.6, .52), y: .44 * vh, r: -6 },
    ].map(w => ({ ...w, s: w.s * M.max }));
  }

  /* ---------- sky ---------- */
  const sky = { day: $('.sky__day'), gold: $('.sky__gold'), night: $('.sky__night'), sun: $('.sky__sun'), moon: $('.sky__moon') };
  function skyFrame(p) {
    sky.day.style.opacity = smooth(ramp(p, .1, .28)).toFixed(3);
    sky.gold.style.opacity = smooth(ramp(p, .34, .5)).toFixed(3);
    sky.night.style.opacity = smooth(ramp(p, .68, .84)).toFixed(3);
    // the sun climbs, crosses and sets; the moon rises at night
    const a = ramp(p, 0, .78);
    const sx = lerp(.12, .88, a) * vw, sy = (.72 - Math.sin(a * Math.PI) * .58) * vh;
    sky.sun.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`;
    sky.sun.style.opacity = (1 - smooth(ramp(p, .74, .84))).toFixed(3);
    const m = smooth(ramp(p, .78, 1));
    sky.moon.style.transform = `translate3d(${(.8 * vw).toFixed(1)}px,${((.5 - m * .34) * vh).toFixed(1)}px,0)`;
    sky.moon.style.opacity = m.toFixed(3);
    document.documentElement.classList.toggle('is-night', p > .74);
  }

  /* ---------- frame ---------- */
  function actorFrame(t, dt) {
    const s = S.smooth, sy = S.y, n = free.length;
    let fx, fy, fr;
    if (s <= free[0].s) { fx = free[0].x; fy = free[0].y; fr = free[0].r; }
    else if (s >= free[n - 1].s) { fx = free[n - 1].x; fy = free[n - 1].y; fr = free[n - 1].r; }
    else {
      let i = 0; while (i < n - 2 && s >= free[i + 1].s) i++;
      const a = free[i], b = free[i + 1], p0 = free[i - 1] || a, p3 = free[i + 2] || b;
      const u = (s - a.s) / (b.s - a.s), u2 = u * u, u3 = u2 * u;
      const cr = key => .5 * (2 * a[key] + (-p0[key] + b[key]) * u + (2 * p0[key] - 5 * a[key] + 4 * b[key] - p3[key]) * u2 + (-p0[key] + 3 * a[key] - 3 * b[key] + p3[key]) * u3);
      fx = cr('x'); fy = cr('y'); fr = lerp(a.r, b.r, smooth(u));
    }
    const wSeat = 1 - smooth(ramp(s, 0, free[0].s));
    const gT = ramp(s, free[n - 1].s, M.max), wG = gT * gT;
    const speed = clamp(Math.abs(S.vel) / 60, 0, 1);
    const calm = REDUCED || STILL;

    if (calm) fr = clamp(fr, -12, 12);
    else {
      fx += Math.sin(t * .9) * 11 * k; fy += Math.cos(t * 1.25) * 9 * k;
      fr += Math.sin(t * .7) * 7 + clamp(S.vel * .05, -16, 16);
    }
    if (actor.fx === null || STILL) { actor.fx = fx; actor.fy = fy; }
    const f = 1 - Math.exp(-dt * 7);
    actor.fx = lerp(actor.fx, fx, f); actor.fy = lerp(actor.fy, fy, f);

    const seatScale = mobile ? .62 : .7, fallScale = mobile ? .5 : .56, landScale = mobile ? .56 : .62;
    const sc = k * lerp(lerp(fallScale, seatScale, wSeat), landScale, wG);
    let x = lerp(actor.fx, M.seat.x, wSeat), y = lerp(actor.fy, M.seat.y - sy, wSeat);
    x = lerp(x, M.ground.x, wG); y = lerp(y, M.ground.y - sy - actor.footY * sc, wG);
    const r = calm ? lerp(lerp(fr, 0, wSeat), 0, wG) : lerp(lerp(fr, 0, wSeat), 360, wG);

    // the chair and desk scroll away with the first screen
    const setSc = k * seatScale;
    setEl.style.transform = `translate3d(${M.seat.x.toFixed(2)}px,${(M.seat.y - sy).toFixed(2)}px,0) scale(${setSc.toFixed(4)})`;

    let state;
    if (wSeat > .965) state = 'sit';
    else if (gT >= .985) {
      if (!actor.landedAt) actor.landedAt = t;
      state = STILL === 'stand' ? 'stand' : STILL ? 'squat' : REDUCED ? 'stand' : (t - actor.landedAt < .34 ? 'squat' : 'stand');
    } else state = gT > .6 ? 'brace' : 'fall';
    if (gT < .97) actor.landedAt = 0;
    if (state !== actor.state) { actor.state = state; actor.el.dataset.state = state; }

    const P = POSES[state], T = actor.target;
    PK.forEach(key => { T[key] = P[key]; });
    if (!REDUCED) {
      if (state === 'fall') {
        const a = .55 + speed * .8;
        T.uaL += Math.sin(t * 5.1) * 14 * a;  T.faL += Math.sin(t * 6.3 + 1) * 24 * a;
        T.uaR += Math.sin(t * 4.7 + 2) * 14 * a; T.faR += Math.sin(t * 5.9 + .5) * 24 * a;
        T.thL += Math.sin(t * 4.3) * 11 * a;  T.shL += Math.sin(t * 5.2 + 1) * 20 * a;
        T.thR += Math.sin(t * 3.9 + 2) * 11 * a; T.shR += Math.sin(t * 4.8 + .3) * 20 * a;
        T.head += Math.sin(t * 3.1) * 6;
      } else if (state === 'sit') {
        T.head += Math.sin(t * 1.3) * 2.2; T.faL += Math.sin(t * .9) * 4;
        T.faR += Math.max(0, Math.sin(t * 9)) * 6;
      } else if (state === 'stand') {
        T.faR += Math.sin(t * 6) * 16; T.head += Math.sin(t * 1.7) * 3;
      }
    }
    // landing uses a stiff spring with light damping, so the squat overshoots
    const K = state === 'squat' ? 300 : state === 'stand' ? 170 : 95, Dm = state === 'squat' ? 20 : 13;
    const steps = Math.max(1, Math.ceil(dt * 90)), h = dt / steps;
    PK.forEach(key => {
      if (calm) { actor.cur[key] = T[key]; return; }
      for (let i = 0; i < steps; i++) {
        actor.vel[key] += ((T[key] - actor.cur[key]) * K - actor.vel[key] * Dm) * h;
        actor.cur[key] += actor.vel[key] * h;
      }
    });
    poseActor(actor.cur, t);

    if (!calm && t > actor.blinkAt + .13) actor.blinkAt = t + 2 + Math.random() * 3;
    const bl = !calm && t > actor.blinkAt ? .1 : 1;
    actor.eyes.setAttribute('transform', `translate(0 -45) scale(1 ${bl}) translate(0 45)`);

    actor.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    actor.body.style.transform = `rotate(${r.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    skyFrame(s / M.max);
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const y = scrollY;
    S.vel = lerp(S.vel, (y - S.y) / Math.max(dt, .001) * .016, .2);
    S.y = y;
    S.smooth = REDUCED || STILL ? y : lerp(S.smooth, y, 1 - Math.exp(-dt * 10));
    actorFrame(STILL ? 1.1 : now / 1000, dt);
    if (!STILL) requestAnimationFrame(tick);
  }

  buildActor();
  measure();
  addEventListener('resize', measure);
  if (STILL) {
    document.documentElement.classList.add('is-still');
    const at = { sit: 0, fall: .5, land: 1, stand: 1 }[STILL] ?? 0;
    scrollTo(0, at * M.max);
    S.y = S.smooth = scrollY;
    // two passes: the first settles the landing time, the second draws
    actorFrame(1.1, 0); actorFrame(1.1, 0);
    document.documentElement.dataset.ready = '1';
  } else {
    S.y = S.smooth = scrollY;
    requestAnimationFrame(tick);
  }
})();
