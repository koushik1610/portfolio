/* One robot, drawn twice: its back, and the face it shows once it turns. */

const HEAD = ["M22 30h56a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14H22A14 14 0 0 1 8 78V44a14 14 0 0 1 14-14Z", "M50 24a40 36 0 0 1 40 36v8a24 24 0 0 1-24 24H34a24 24 0 0 1-24-24v-8a40 36 0 0 1 40-36Z", "M16 34h68l8 12v46H8V46Z"] as const;

export function Robot({ shape, look }: { shape: 0 | 1 | 2; look: -1 | 1 }) {
  return (
    <>
      <svg className="ng-body" viewBox="0 0 100 60" aria-hidden="true" focusable="false">
        <path d="M40 0h20v14H40Z" className="ng-neck" />
        <path d="M14 60V34a22 22 0 0 1 22-22h28a22 22 0 0 1 22 22v26Z" className="ng-shell" />
      </svg>
      <div className="ng-head">
        <svg className="ng-side ng-side--back" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path d="M50 30V10" className="ng-wire" /><circle cx="50" cy="9" r="6" className="ng-bulb" />
          <path d={HEAD[shape]} className="ng-shell" />
          <path d="M34 54h32M34 64h32M34 74h32" className="ng-vent" />
        </svg>
        <svg className="ng-side ng-side--face" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path d="M50 30V10" className="ng-wire" /><circle cx="50" cy="9" r="6" className="ng-bulb ng-bulb--on" />
          <path d={HEAD[shape]} className="ng-shell" />
          <rect x="17" y="42" width="66" height="42" rx="15" className="ng-lit" />
          <g transform={`translate(${look * 4} 0)`} className="ng-ink">
            <circle cx="36" cy="58" r="6" /><circle cx="64" cy="58" r="6" />
            <path d="M39 70q11 9 22 0" className="ng-smile" />
          </g>
        </svg>
      </div>
    </>
  );
}
