"use client";

import { useEffect, useRef, useState } from "react";
import { rooms, stops, timeline } from "@/lib/tour";
import { createWalk } from "@/lib/walk";
import type { House } from "@/lib/house";
import { saved, save, start, type Paint } from "@/lib/paint";
import { Decorate } from "./Decorate";
import { Opening } from "./Opening";
import { PlanMap } from "./PlanMap";

const { marks } = timeline();

export function Walk() {
  const track = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), house = useRef<House | null>(null), exit = useRef<HTMLButtonElement>(null), enter = useRef<HTMLButtonElement>(null);
  const you = useRef<SVGGElement>(null), tags = useRef<HTMLDivElement>(null), menu = useRef<HTMLDialogElement>(null), dark = useRef(false), bar = useRef<HTMLElement>(null), cover = useRef<HTMLDivElement>(null), percent = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false); // open: the loading animation is over; busy: it covers the page
  const [state, setState] = useState<"loading" | "photos">("loading");
  const [active, setActive] = useState<string>("");
  const [solid, setSolid] = useState(false), [free, setFree] = useState(false), [up, setUp] = useState(false);

  const [night, setNight] = useState(false), [paint, setPaint] = useState<Paint>(start), [room, setRoom] = useState(""), [inView, setInView] = useState(true);
  const decorate = (p: Paint) => { setPaint(p); save(p); house.current?.paint(p); };
  const darken = (on: boolean) => { setNight(on); dark.current = on; house.current?.night(on); };

  useEffect(() => {
    let gone = false, last = 0; const began = performance.now();
    const progress = (p: number) => { cover.current?.style.setProperty("--p", String(p)); if (percent.current) percent.current.textContent = String(Math.round(p * 100)); };
    // finish the drawing, light the windows, then uncover the page; never flash past in an instant
    const uncover = () => { progress(1); last = window.setTimeout(() => setOpen(true), Math.max(900, 1700 - (performance.now() - began))); };
    requestAnimationFrame(() => progress(.08));
    const own = saved(); setPaint(own);
    const whereabouts = (f: { x: number; y: number; z: number; labels?: unknown }) => setRoom(f.z > 12.5 || f.labels ? "" : rooms.find((r) => !r.outside && f.x > r.box[0] && f.x < r.box[2] && f.y > r.box[1] && f.y < r.box[3])?.id ?? "");
    const place = (f: { x: number; y: number; heading: number }) => you.current?.setAttribute("transform", `translate(${Math.min(37, Math.max(0, f.x))} ${-Math.min(66, Math.max(0, f.y))}) rotate(${(-f.heading * 180) / Math.PI})`);
    const label = (labels?: { x: number; y: number }[]) => {
        const box = tags.current; if (!box) return;
        box.classList.toggle("on", !!labels);
        labels?.forEach((l, i) => { (box.children[i] as HTMLElement).style.transform = `translate(${Math.min(box.clientWidth - 58, Math.max(58, l.x * box.clientWidth))}px, ${l.y * box.clientHeight}px) translate(-50%, -50%)`; });
    };
    let walk: ReturnType<typeof createWalk> | null = null; // the photos, only where 3D does not work
    const photos = () => { setState("photos"); walk = createWalk({
      box: view.current!, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, onReady: () => {},
      onFrame: (f) => {
        if (house.current) return;
        place(f); label(f.labels);
      },
    }); onScroll(); };
    const at = () => Math.max(0, -track.current!.getBoundingClientRect().top / stage.current!.offsetHeight);
    const onScroll = () => {
      const s = at(); let on = "";
      for (const m of marks) if (s >= m.start - .5) on = m.id;
      setActive(on); if (house.current) house.current.go(s); else walk?.go(s);
    };
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
    onScroll();
    const seen = new IntersectionObserver(([e]) => { setInView(e.isIntersecting); house.current?.look(e.isIntersecting); }); seen.observe(stage.current!);
    import("@/lib/house").then(({ createHouse }) => createHouse({
      canvas: canvas.current!, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, paint: own, night: dark.current, onLoad: (part) => { progress(.08 + .8 * part); if (bar.current) bar.current.style.transform = `scaleX(${part})`; }, onReady: () => { setSolid(true); uncover(); },
      onFrame: (f) => { place(f); setUp(f.level === 1); label(f.labels); whereabouts(f); },
    })).then((h) => { if (gone) return h.dispose(); house.current = h; h.night(dark.current); onScroll(); }).catch((e) => { if (gone) return; console.warn("The 3D walk is not available, showing pictures instead.", e); photos(); uncover(); });
    return () => { gone = true; clearTimeout(last); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); seen.disconnect(); walk?.dispose(); house.current?.dispose(); house.current = null; };
  }, []);

  useEffect(() => { // nothing moves behind the animation
    if (open) return;
    setBusy(true); document.documentElement.style.overflow = "hidden";
    return () => { setBusy(false); document.documentElement.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (!free) return;
    house.current?.free(true); document.documentElement.style.overflow = "hidden"; exit.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !menu.current?.open) setFree(false); };
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("keydown", esc); document.documentElement.style.overflow = ""; house.current?.free(false); requestAnimationFrame(() => enter.current?.focus({ preventScroll: true })); };
  }, [free]);
  // while walking freely, room links lead there on foot
  const lead = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a"), id = a?.getAttribute("href")?.slice(1); if (!free || !id) return;
    if (id === "whole-house" || id === "top" || id === "plan" || id === "pictures") { setFree(false); return; }
    e.preventDefault(); house.current?.visit(id);
  };

  return (
    <div className="walk" id="top" ref={track} data-state={state} data-solid={solid} data-free={free} onClick={lead}>
      <Opening cover={cover} percent={percent} done={open} onSkip={() => setOpen(true)} />
      <header className="top" inert={busy}>
        <a className="brand" href="#top">House 25 × 45</a>
        <nav aria-label="Main">
          {solid && !free && <button type="button" ref={enter} className="freely" onClick={() => setFree(true)}>Walk freely</button>}
          <button type="button" onClick={() => menu.current?.showModal()}>Rooms</button>
          <a href="#plan">Floor plan</a>
          <a href="#pictures">Pictures</a>
        </nav>
      </header>

      {solid && inView && <Decorate room={room} night={night} onNight={darken} paint={paint} onPaint={decorate} />}

      <div className="stage" ref={stage}>
        <div className="views" ref={view} role="img" aria-label="The house, moving from room to room as you scroll">
          {/* the tour's own first view, until the tour itself is ready */}
          {state === "loading" ? <picture><source media="(min-aspect-ratio: 1001/1000)" srcSet="/first-wide.webp" /><img src="/first-tall.webp" alt="" fetchPriority="high" /></picture> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="photo" alt="" style={{ opacity: 0 }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="photo" alt="" style={{ opacity: 0 }} />
        </div>
        <canvas ref={canvas} className="house" tabIndex={-1} aria-label="The house in 3D. Drag to look around." role="img" />
        {!solid && state === "loading" && <div className="loading" role="status"><span>Loading the 3D house</span><b><i ref={bar} /></b></div>}
        <div className="tags" ref={tags}>{rooms.map((r) => <a key={r.id} href={`#${r.id}`}>{r.name}</a>)}</div>
        <div className="mini" data-on={free || (active !== "" && active !== "whole-house")}>
          <PlanMap active={free ? undefined : active}><g ref={you} className="you"><path d="M0 0 L-4.2 -7.5 A8.6 8.6 0 0 1 4.2 -7.5 Z" /><circle r="1.25" /></g></PlanMap>
        </div>
        {free && (
          <div className="guide">
            <p><span className="mouse">Drag to look. Click the floor to walk there, or use the arrow keys.</span><span className="finger">Drag to look. Tap the floor to walk there.</span></p>
            <button type="button" onClick={() => house.current?.stairs()}>{up ? "Go downstairs" : "Go upstairs"}</button>
            <button type="button" ref={exit} onClick={() => setFree(false)}>Back to the tour</button>
          </div>
        )}
      </div>

      <div className="script" inert={busy}>
        <section className="hero">
          <div>
            <h1>Walk through the house</h1>
            <p>Two bedrooms, an open living space and a roof terrace. Scroll for a guided walk, drag to look around, or explore on your own.</p>
            <p className="go">{solid ? <button type="button" className="button" onClick={() => { setFree(true); house.current?.visit("living"); }}>Walk around inside</button> : <a className="button" href="#living">Go straight inside</a>}<a href="#whole-house">See it from above</a></p>
          </div>
        </section>
        {stops.map((s, i) => (
          <section key={s.id} id={s.id} style={{ "--gap": s.travel - 1, "--stay": s.stay + 1 } as React.CSSProperties}>
            <div className="hold">
              <article>
                <h2>{s.name}</h2>
                {s.size && <p className="size">{s.size}</p>}
                <p>{s.text}</p>
                {stops[i + 1] && <a href={`#${stops[i + 1].id}`}>Next: {stops[i + 1].name.replace(/^The/, "the")}</a>}
              </article>
            </div>
          </section>
        ))}
      </div>

      <dialog ref={menu} className="menu" aria-label="Rooms" onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) menu.current?.close(); }}>
        <div>
          <button type="button" onClick={() => menu.current?.close()}>Close</button>
          <ul>{stops.map((s) => <li key={s.id}><a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>{s.name}<span>{s.size}</span></a></li>)}</ul>
        </div>
      </dialog>
    </div>
  );
}
