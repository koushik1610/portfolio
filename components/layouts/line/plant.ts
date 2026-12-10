/* The plant's rules, apart from three.js so a test can run them: what rides the
   belt, what is broken, and the three rounds the visitor plays. */

export const KINDS = ["bucket", "server", "database", "key"] as const;
export type Kind = (typeof KINDS)[number];

/** Where things stand along the belt. */
export const X = { start: -15, rules: -8.5, scan: -1, fix: 11.5, launch: 18 } as const;
export const GAP = 3.4;
export const SPEED = 1.25;
/** Seconds from the end of the belt to the sky. */
export const FLIGHT = 3.2;

export interface Item { n: number; kind: Kind; broken: boolean; x: number; scanned: boolean; fixed: boolean; flight: number }

/** Item n never changes: two in seven leave the hopper broken. */
export const isBroken = (n: number) => { const m = ((n % 7) + 7) % 7; return m === 2 || m === 5; };
export const kindOf = (n: number): Kind => KINDS[(((n * 3) % 4) + 4) % 4];

/** Everything on the belt or in the air at time t. No state, so any moment can be drawn. */
export function itemsAt(t: number): Item[] {
  const out: Item[] = [];
  const length = X.launch - X.start;
  const last = Math.floor((t * SPEED) / GAP);
  const first = Math.ceil((t * SPEED - length - FLIGHT * SPEED) / GAP);
  for (let n = first; n <= last; n++) {
    const d = t * SPEED - n * GAP;
    const x = Math.min(X.launch, X.start + d);
    const broken = isBroken(n);
    out.push({ n, kind: kindOf(n), broken, x, scanned: x > X.scan, fixed: broken && x > X.fix, flight: Math.max(0, (d - length) / SPEED / FLIGHT) });
  }
  return out;
}

/** Light i of `count`, packed like the seeds of a sunflower, inside a circle of radius 1. */
export function seed(i: number, count: number): [number, number] {
  const r = Math.sqrt((i + 0.5) / count);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return [r * Math.cos(a), r * Math.sin(a)];
}

export interface Choice { kind: Kind; name: string; says: string }
export interface Round { choices: readonly [Choice, Choice, Choice]; broken: 0 | 1 | 2; why: string }

/* Invented examples of ordinary cloud settings. None is from a real account. */
export const ROUNDS: readonly Round[] = [
  {
    choices: [
      { kind: "server", name: "Server", says: "Only the office can reach it" },
      { kind: "bucket", name: "Bucket", says: "Anyone online can read it" },
      { kind: "key", name: "Key", says: "Stops working in an hour" },
    ],
    broken: 1,
    why: "The bucket is open to the whole internet.",
  },
  {
    choices: [
      { kind: "key", name: "Key", says: "Opens one folder" },
      { kind: "database", name: "Database", says: "Locked, with backups" },
      { kind: "server", name: "Server", says: "Allowed to do anything" },
    ],
    broken: 2,
    why: "The server can do anything, so anyone who breaks in can too.",
  },
  {
    choices: [
      { kind: "key", name: "Key", says: "Never expires, owner left" },
      { kind: "bucket", name: "Bucket", says: "Private, logs every visit" },
      { kind: "database", name: "Database", says: "One app can connect" },
    ],
    broken: 0,
    why: "The key works forever, and nobody is watching it.",
  },
];
