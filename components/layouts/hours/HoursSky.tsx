/* The footer scene: one ink landscape whose sky follows the visitor's clock.
   All three skies are in the page and styles.css shows one, keyed on
   data-daypart, which the <head> script sets before first paint.
   Original drawing. Reference, idea only: a footer scene post (creator not
   recorded). No art or code taken. Decoration, so hidden from assistive
   technology: the clock line in the hero already says the part of the day. */

const STARS = [[452, 62], [514, 128], [588, 44], [668, 104], [742, 38], [984, 138], [996, 58], [1090, 110], [1188, 46], [1300, 96], [118, 84], [262, 40], [352, 132]];

export function HoursSky() {
  return (
    <svg className="hr-sky" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className="hr-sky__day">
        <g className="hr-sky__sun">
          <path d="M868 72c2-22 24-35 45-29 19 6 29 27 20 46-8 17-31 24-47 14-13-7-19-18-18-31Z" />
          <path d="M902 22l1-17M946 38l12-12M962 78l18 1M944 116l13 13M858 36l-12-12M842 80l-18-2M858 118l-13 11M900 126l-2 16" />
        </g>
        <g className="hr-sky__drift">
          <path d="M500 112c-16-1-19-22-2-26 2-18 27-25 38-11 9-16 37-13 40 6 17-2 24 20 10 29-24 5-58 1-86 2Z" />
          <path d="M1130 86c-11-1-13-15-1-18 3-13 20-15 27-6 8-9 24-6 25 6 12 0 14 15 3 19-17 2-36-2-54-1Z" />
        </g>
        <path className="hr-sky__birds" d="M668 76q10-11 19 1q9-13 21-4M720 104q7-8 14 0q7-9 15-3M644 118q6-6 11 1q5-7 12-3" />
      </g>

      <g className="hr-sky__evening">
        <g className="hr-sky__sun" transform="translate(28 0)">
          <path d="M858 224c-1-31 23-55 53-55s54 23 53 53" />
          <path d="M911 148l1-22M958 164l15-18M982 201l23-7M862 166l-15-17M840 203l-23-5" />
        </g>
        <path className="hr-sky__faint" d="M430 96q96-7 190 1M560 120q70-5 128 0M980 82q90-8 184-2M1040 108q52-3 102 1M180 74q64-5 124 0M760 62q40-4 76 0" />
        <path className="hr-sky__birds" d="M612 156q10-10 19 1q9-12 20-3M662 176q7-7 13 0q6-8 14-3" />
      </g>

      <g className="hr-sky__night">
        <path className="hr-sky__moon" d="M922 40c-30 4-50 30-45 59 6 30 39 45 66 32-25 1-43-14-46-37-3-22 7-42 25-54Z" />
        <g className="hr-sky__stars">
          {STARS.map(([x, y], i) => (
            <path key={`${x}-${y}`} style={{ animationDelay: `${(i % 5) * -1.1}s` }} d={i % 3 ? `M${x - 3} ${y}h6M${x} ${y - 3}v6` : `M${x - 7} ${y}q6 0 7-8q1 8 7 8q-6 1-7 8q-1-7-7-8Z`} />
          ))}
        </g>
      </g>

      {/* The ground, the same at every hour: two hills, a tree, a house and a path. */}
      <path d="M-4 268c92-10 150-46 246-44 92 2 130 38 226 40 80 2 128-24 208-26 70-1 120 20 190 18 96-3 150-52 262-50 108 2 164 46 316 40" />
      <path className="hr-sky__faint" d="M-4 242c70-26 116-60 186-58 66 2 98 34 160 52M826 234c60-30 92-66 164-66 62 1 98 30 150 58" />
      <path d="M560 248v-58M560 214l-16-15M560 204l14-17" />
      <path d="M531 196c-17-4-20-28-3-34-3-20 22-31 35-19 13-13 39-1 34 17 17 8 11 34-9 34-6 14-31 16-39 4-6 5-14 4-18-2Z" />
      <path d="M754 240l1-46 38-31 39 32-1 45M746 201l47-39 48 40M812 178v-19h12l1 29" />
      <path className="hr-sky__window" d="M769 201h19v18h-19zM778.500 201v18M769 210h19" />
      <path d="M803 240v-30h15v30" />
      <path d="M806 241c-6 18-46 22-52 40-5 14 8 26 4 39M818 241c2 22-32 30-40 45-6 12 2 22 0 34" />
      {/* Hatching and grass, as in the sketch. */}
      <path className="hr-sky__faint" d="M836 208l-4 30M843 213l-4 26M850 219l-3 20M208 246l-9 13M222 245l-9 14M236 246l-9 14M1096 214l-10 14M1112 214l-10 15M1128 216l-10 14M470 292l4-12l3 12M486 294l5-9l1 10M648 270l3-11l4 11M930 268l4-12l3 11M948 270l5-9l1 10M1210 254l3-11l4 11M330 270l3-10l4 10" />
    </svg>
  );
}
