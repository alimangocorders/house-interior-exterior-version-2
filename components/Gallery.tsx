"use client";

import { useRef, useState } from "react";

const day: [string, string][] = [
  ["street-1", "From the street"], ["garden-1", "Front garden"], ["car-porch-1", "Car porch"], ["sitout-0", "Sitout and front door"], ["living-0", "Living and dining"], ["living-1", "Living room"], ["living-3", "Living room, towards the front door"], ["dining-0", "Dining"],
  ["kitchen-0", "Kitchen"], ["front-bedroom-0", "Front bedroom"], ["rear-bedroom-0", "Rear bedroom"], ["common-toilet-0", "Common toilet"], ["attached-toilet-1", "Attached toilet"], ["staircase-0", "Staircase"], ["terrace-1", "Roof terrace"], ["whole-house-2", "With the roof off"],
];
const evening: [string, string][] = [["street-night", "From the street"], ["garden-night", "Front garden"], ["living-night", "Living and dining"], ["front-bedroom-night", "Front bedroom"], ["whole-house-night", "With the roof off"]];

export function Gallery() {
  const [dark, setDark] = useState(false), pictures = dark ? evening : day;
  const [open, setOpen] = useState(0), box = useRef<HTMLDialogElement>(null), row = useRef<HTMLUListElement>(null);
  const step = (d: number) => setOpen((o) => (o + d + pictures.length) % pictures.length);
  const slide = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * .6, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const [src, name] = pictures[open] ?? pictures[0];
  const show = (on: boolean) => { setDark(on); setOpen(0); row.current?.scrollTo({ left: 0 }); };
  return (
    <section className="pictures" id="pictures">
      <div className="band">
        <h2>Pictures</h2>
        <p>Rendered in Blender with Cycles. Select one to enlarge it.</p>
        <div className="arrows"><button type="button" aria-pressed={!dark} onClick={() => show(false)}>By day</button><button type="button" aria-pressed={dark} onClick={() => show(true)}>In the evening</button><span /><button type="button" onClick={() => slide(-1)}>Back</button><button type="button" onClick={() => slide(1)}>Forward</button></div>
      </div>
      <ul ref={row}>
        {pictures.map(([file, title], i) => (
          <li key={file}>
            <button type="button" onClick={() => { setOpen(i); box.current?.showModal(); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/stills/${file}.webp`} alt="" loading="lazy" />
              <span>{title}</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={box} className="viewer" aria-label={name} onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/stills/${src}.webp`} alt={name} />
        <div><p aria-live="polite">{name}</p><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button><button type="button" onClick={() => box.current?.close()}>Close</button></div>
      </dialog>
    </section>
  );
}
