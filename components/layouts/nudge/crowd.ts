/* The crowd and what it does, from the real tests (PROJECTS.security-mcp):
   0 of 24 builds used his rules, then 22 of 24 after a one-line hint, then 32
   of 33 after 19 rounds. One robot is one build. No React here. */

export interface Round { total: number; turned: number; says: string; next: string }

export const ROUNDS: readonly [Round, Round, Round] = [
  { total: 24, turned: 0, says: "AI builds used my security rules.", next: "Give them a hint" },
  { total: 24, turned: 22, says: "used them, after a one-line hint.", next: "Keep testing" },
  { total: 33, turned: 32, says: "used them, with the team’s final design after 19 rounds.", next: "Start again" },
];

export interface Bot {
  id: number;
  row: 0 | 1 | 2;
  /** Centre, as a percentage of the stage's width. */
  x: number;
  shape: 0 | 1 | 2;
  /** Joins in the last round only. */
  late: boolean;
  /** The round it turns in. 3 is never. */
  turnsIn: 1 | 2 | 3;
  /** How long after the hint it notices, 0 to 1: nearest him first. */
  wait: number;
}

/** Back, middle, front. The back two rows leave a gap in the middle, where he
 *  stands. `size` and `lift` are in the stage's own unit, --u in styles.css. */
export const ROWS = [
  { n: 13, late: [2, 6, 10], gap: 13, size: 5.4, lift: 18 },
  { n: 11, late: [1, 5, 9], gap: 14, size: 6.8, lift: 9 },
  { n: 9, late: [1, 4, 7], gap: 0, size: 9.4, lift: -1.5 },
] as const;
/* Both plainly in view, off to the sides. */
const NEVER_LISTENS = { row: 2, i: 8 }, TAKES_19_ROUNDS = { row: 1, i: 2 };

const spread = (i: number, n: number, gap: number): number => {
  /* The front row is the widest, so it starts further in, clear of the edges. */
  if (!gap) return 8 + (i / (n - 1)) * 84;
  const left = Math.ceil(n / 2);
  return i < left ? ((i + 0.5) / left) * (50 - gap) : 50 + gap + ((i - left + 0.5) / (n - left)) * (50 - gap);
};

export const CROWD: ReadonlyArray<Bot> = ROWS.flatMap(({ n, late, gap }, row) =>
  Array.from({ length: n }, (_, i): Bot => {
    const x = spread(i, n, gap);
    const is = (who: { row: number; i: number }) => who.row === row && who.i === i;
    return {
      id: row * 100 + i,
      row: row as Bot["row"],
      x,
      shape: ((i * 2 + row) % 3) as Bot["shape"],
      late: (late as readonly number[]).includes(i),
      turnsIn: is(NEVER_LISTENS) ? 3 : is(TAKES_19_ROUNDS) ? 2 : 1,
      wait: Math.min(1, Math.abs(x - 50) / 50),
    };
  }),
);

export const here = (b: Bot, round: number): boolean => !b.late || round === 2;
export const turned = (b: Bot, round: number): boolean => here(b, round) && round >= b.turnsIn;
