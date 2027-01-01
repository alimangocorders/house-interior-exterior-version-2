import { rooms } from "@/lib/tour";

/** The floor plan as links. The road is at the bottom. */
export function PlanMap({ active, names, children }: { active?: string; names?: boolean; children?: React.ReactNode }) {
  return (
    <svg className="plan" viewBox="-0.5 -66.5 38 67" role="group" aria-label="Floor plan, road at the bottom">
      <rect className="plot" x="0" y="-66" width="37" height="66" />
      {rooms.map((r) => {
        const [x0, y0, x1, y1] = r.box, cx = (x0 + x1) / 2, cy = -(y0 + y1) / 2, words = r.name.split(" ");
        return (
          <a key={r.id} href={`#${r.id}`} aria-label={`${r.name}, ${r.size}`} className={r.outside ? "out" : undefined} aria-current={active === r.id ? "true" : undefined}>
            <rect x={x0} y={-y1} width={x1 - x0} height={y1 - y0} />
            {names && words.map((w, i) => <text key={w} x={cx} y={cy + .5 + (i - (words.length - 1) / 2) * 1.5} aria-hidden="true">{w}</text>)}
          </a>
        );
      })}
      {children}
    </svg>
  );
}
