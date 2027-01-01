"use client";

import { useEffect, useRef, useState } from "react";
import { colour, colours, painted, start, styles, type Paint } from "@/lib/paint";
import { rooms } from "@/lib/tour";

type Where = "room" | "all" | "outside";
const named = (id: string) => (id === "living" ? "Living and dining" : rooms.find((r) => r.id === id)?.name ?? "");

/** Day or night, and the colours of the walls. */
export function Decorate({ room, night, onNight, paint, onPaint }: { room: string; night: boolean; onNight: (on: boolean) => void; paint: Paint; onPaint: (p: Paint) => void }) {
  const [open, setOpen] = useState(false), [choice, setChoice] = useState<Where | null>(null), panel = useRef<HTMLDivElement>(null), toggle = useRef<HTMLButtonElement>(null);
  const here = room ? painted(room) : "", where: Where = choice === "room" && !here ? "all" : choice ?? (here ? "room" : "outside");
  const all = Object.values(paint.rooms), now = where === "outside" ? paint.outside : where === "room" ? paint.rooms[here] : all.every((c) => c === all[0]) ? all[0] : "";
  const shut = () => { setOpen(false); toggle.current?.focus({ preventScroll: true }); };
  useEffect(() => { if (open) panel.current?.focus({ preventScroll: true }); }, [open]);
  const pick = (id: string) => onPaint(where === "outside" ? { ...paint, outside: id } : { ...paint, rooms: where === "room" ? { ...paint.rooms, [here]: id } : Object.fromEntries(Object.keys(paint.rooms).map((k) => [k, id])) });
  return (
    <div className="decorate">
      <div className="switches">
        <button type="button" onClick={() => onNight(!night)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{night ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" /></> : <path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2Z" />}</svg>
          {night ? "Day" : "Night"}
        </button>
        <button type="button" ref={toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
          <i style={{ background: `linear-gradient(135deg, ${colour(now || "sand").wall} 50%, ${colour(now || "sand").deep} 50%)` }} />Colours
        </button>
      </div>
      {open && (
        <div className="palette" ref={panel} tabIndex={-1} role="group" aria-label="Wall colours" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); shut(); } }}>
          <div className="head"><h2>Wall colours</h2><button type="button" onClick={shut}>Close</button></div>
          <div className="pick" role="group" aria-label="What to paint">
            {here && <button type="button" aria-pressed={where === "room"} onClick={() => setChoice("room")}>{named(here)}</button>}
            <button type="button" aria-pressed={where === "all"} onClick={() => setChoice("all")}>All rooms</button>
            <button type="button" aria-pressed={where === "outside"} onClick={() => setChoice("outside")}>Outside</button>
          </div>
          <ul className="swatches">{colours.map((c) => <li key={c.id}><button type="button" aria-pressed={now === c.id} onClick={() => pick(c.id)}><i style={{ background: `linear-gradient(135deg, ${c.wall} 50%, ${c.deep} 50%)` }} />{c.name}</button></li>)}</ul>
          <h3>Wall design</h3>
          <div className="pick" role="group" aria-label="Wall design">{styles.map((s) => <button type="button" key={s.id} aria-pressed={paint.style === s.id} onClick={() => onPaint({ ...paint, style: s.id })}>{s.name}</button>)}</div>
          <button type="button" className="reset" onClick={() => onPaint(start)}>Back to the first colours</button>
        </div>
      )}
    </div>
  );
}
