/* The wall's own tiles: the things a cloud-security engineer looks at all day,
   drawn on canvas. Generic by design: no real account, name or number. */

const W = 640, H = 400;
const DARK = "#0b0f2e", LINE = "#5566ff", SOFT = "#2a3590", LIT = "#eef0ff", HOT = "#ff5140";

type Draw = (g: CanvasRenderingContext2D) => void;

const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string) => {
  g.font = `600 ${px}px ui-monospace, Menlo, Consolas, monospace`;
  g.fillStyle = color;
  g.fillText(s, x, y);
};

const policy: Draw = (g) => {
  const rows: [string, string][] = [["{", LIT], ['  "Effect": "Deny",', HOT], ['  "Action": "iam:*",', LIT], ['  "Resource": "*",', LIT], ['  "Condition": {…}', "#9aa6ff"], ["}", LIT]];
  rows.forEach(([s, c], i) => text(g, s, 44, 78 + i * 56, 40, c));
};
const lock: Draw = (g) => {
  g.lineWidth = 26; g.strokeStyle = LINE;
  g.beginPath(); g.arc(320, 168, 70, Math.PI, 0); g.lineTo(390, 214); g.moveTo(250, 168); g.lineTo(250, 214); g.stroke();
  g.fillStyle = LIT; g.beginPath(); g.roundRect(212, 200, 216, 150, 18); g.fill();
  g.fillStyle = DARK; g.beginPath(); g.arc(320, 262, 20, 0, 7); g.fill(); g.fillRect(311, 266, 18, 48);
};
const path: Draw = (g) => {
  const n: [number, number][] = [[70, 200], [200, 90], [220, 290], [370, 180], [400, 330], [560, 120], [570, 270]];
  const edges = [[0, 1], [0, 2], [1, 3], [2, 4], [2, 3], [3, 5], [4, 6], [3, 6]];
  const link = (a: number, b: number) => { g.beginPath(); g.moveTo(...n[a]); g.lineTo(...n[b]); g.stroke(); };
  g.lineWidth = 6; g.strokeStyle = SOFT; edges.forEach(([a, b]) => link(a, b));
  g.lineWidth = 10; g.strokeStyle = HOT; link(0, 1);
  g.beginPath(); g.moveTo(...n[1]); g.lineTo(275, 130); g.stroke();
  g.fillStyle = LIT; g.save(); g.translate(290, 138); g.rotate(0.5); g.fillRect(-7, -48, 14, 96); g.restore();
  n.forEach(([x, y], i) => { g.fillStyle = i < 2 ? HOT : i === 5 ? LIT : LINE; g.beginPath(); g.arc(x, y, i === 5 ? 34 : 24, 0, 7); g.fill(); });
};
const key: Draw = (g) => {
  g.strokeStyle = LIT; g.lineWidth = 28;
  g.beginPath(); g.arc(190, 200, 76, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(266, 200); g.lineTo(540, 200); g.moveTo(450, 200); g.lineTo(450, 268); g.moveTo(520, 200); g.lineTo(520, 254); g.stroke();
  g.fillStyle = LINE; g.beginPath(); g.arc(190, 200, 26, 0, 7); g.fill();
};
const findings: Draw = (g) => {
  ["Critical", "High", "Medium", "Low"].forEach((s, i) => {
    text(g, s, 44, 92 + i * 84, 36, i ? LIT : HOT);
    g.fillStyle = SOFT; g.fillRect(270, 66 + i * 84, 326, 30);
    g.fillStyle = i ? LINE : HOT; g.fillRect(270, 66 + i * 84, [70, 150, 250, 310][i], 30);
  });
};
const accounts: Draw = (g) => {
  for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
    g.fillStyle = x === 6 && y === 1 ? HOT : (x * 7 + y * 5) % 4 ? SOFT : LINE;
    g.fillRect(40 + x * 63, 34 + y * 68, 50, 54);
  }
};
const shield: Draw = (g) => {
  g.fillStyle = LINE; g.beginPath(); g.moveTo(320, 44); g.lineTo(452, 92); g.lineTo(452, 196); g.bezierCurveTo(452, 290, 388, 340, 320, 366); g.bezierCurveTo(252, 340, 188, 290, 188, 196); g.lineTo(188, 92); g.fill();
  g.strokeStyle = LIT; g.lineWidth = 30; g.beginPath(); g.moveTo(258, 202); g.lineTo(308, 252); g.lineTo(390, 154); g.stroke();
};

export function securityTiles(): HTMLCanvasElement[] {
  return [policy, lock, path, key, findings, accounts, shield].map((draw) => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = DARK; g.fillRect(0, 0, W, H);
    g.strokeStyle = LINE; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
    g.lineCap = g.lineJoin = "round";
    draw(g);
    return c;
  });
}
