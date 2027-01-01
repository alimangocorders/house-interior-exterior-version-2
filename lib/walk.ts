// Moves through the Cycles pictures as the page scrolls. Scrolling pushes forward into the current view;
// past the halfway point the next one fades in by itself, so the page never rests on two mixed rooms. The pictures come from model-export/render_stills.py.
import { rooms, timeline, type Vec, type View } from "./tour";

export type Frame = { x: number; y: number; heading: number; labels?: { x: number; y: number }[] };
const { rests, keys } = timeline();
const views = rests.map((r) => ({ ...r, view: keys.find((k) => k.s === r.s) as View }));
const WIDE = 2.1; // width : height of the pictures
// on narrow screens, the part of the picture to keep in sight (0 left, 1 right; the middle if not listed)
const FOCUS: Record<string, number> = { "opening-0": .72, "street-0": .42, "car-porch-0": .52, "garden-1": .28, "sitout-0": .42, "living-1": .3, "living-2": .36, "front-bedroom-0": .3, "front-bedroom-2": .78, "attached-toilet-0": .8, "kitchen-0": .36, "kitchen-2": .44, "rear-bedroom-0": .74, "rear-bedroom-1": .22, "common-toilet-0": .34, "whole-house-0": .45, "whole-house-2": .6 };
const focus = (i: number) => FOCUS[views[i].name] ?? .5;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where a point of the plot lands on screen in a given view, from 0 to 1. */
function project(p: Vec, v: View, aspect: number) {
  const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: Vec): Vec => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = unit(sub(v.to, v.at)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), d = sub(p, v.at), k = Math.tan(((v.fov ?? 60) * Math.PI) / 360) / 1.6, grow = Math.max(1, aspect / WIDE);
  return { x: .5 + (dot(d, r) / dot(d, f) / k / aspect) * grow * .5, y: .5 - (dot(d, u) / dot(d, f) / k) * grow * .5 };
}

export function createWalk(o: { box: HTMLElement; reduced: boolean; onReady: () => void; onFrame: (f: Frame) => void }) {
  const layers = [...o.box.querySelectorAll("img.photo")] as HTMLImageElement[];
  const ready = new Map<number, string>(), asked = new Set<number>(), retries: number[] = [];
  let target = 0, now = 0, raf = 0, last = 0, told = false, over = false;
  let front = 0, shown = -1, old = -1, fade = 1; // which layer is on top, the views on both, and how far the fade is
  const load = (i: number) => {
    if (i < 0 || i >= views.length || asked.has(i)) return;
    asked.add(i); const im = new Image(); im.src = `/stills/${views[i].name}.webp`;
    im.decode().then(() => { if (over) return; ready.set(i, im.src); wake(); },
      () => { if (!over) retries.push(window.setTimeout(() => { asked.delete(i); wake(); }, 4000)); }); // try again shortly
  };
  const zoom = (i: number) => { // how far into view i the scroll position has pushed
    if (o.reduced || i === views.length - 1) return 1; // the last view carries the room labels
    const v = views[i], a = i ? (v.s + views[i - 1].s) / 2 : v.s, b = i < views.length - 1 ? (v.s + views[i + 1].s) / 2 : v.s;
    return 1 + .14 * Math.min(1, Math.max(0, (now - a) / (b - a || 1)));
  };
  function frame(t: number) {
    raf = 0; const gap = (t - last) / 1000 || .016, dt = Math.min(.05, gap); last = t;
    now = o.reduced || Math.abs(target - now) > 3 ? target : mix(now, target, 1 - Math.exp(-dt * 8)); if (Math.abs(target - now) < .0008) now = target;
    let i = 0; while (i < views.length - 2 && now >= views[i + 1].s) i++;
    const a = views[i], b = views[i + 1], k = Math.min(1, Math.max(0, (now - a.s) / (b.s - a.s))), sameRoom = a.name.replace(/-\d$/, "") === b.name.replace(/-\d$/, ""), want = k > (sameRoom ? .5 : .64) ? i + 1 : i; // between rooms, wait for the last room's text to leave
    for (const d of [0, 1, -1, 2, 3]) load(want + d);
    if (want !== shown && ready.has(want) && fade === 1) {
      front = 1 - front; old = shown; shown = want; layers[front].src = ready.get(want)!; layers[front].style.objectPosition = `${focus(want) * 100}% 50%`; fade = old < 0 || o.reduced ? 1 : 0;
      layers[front].style.zIndex = "1"; layers[1 - front].style.zIndex = "0";
      if (!told) { told = true; o.onReady(); }
    }
    if (shown >= 0) {
      fade = Math.min(1, fade + Math.min(.15, gap) / .4); const e = smooth(0, 1, fade);
      layers[front].style.opacity = String(e); layers[front].style.transform = `scale(${zoom(shown) + (o.reduced ? 0 : .05 * (1 - e))})`;
      if (old >= 0) layers[1 - front].style.transform = `scale(${zoom(old) + (o.reduced ? 0 : .1 * e)})`;
    }
    const at = (n: 0 | 1) => mix(a.view.at[n], b.view.at[n], k), h = (v: View) => Math.atan2(v.to[0] - v.at[0], v.to[1] - v.at[1]);
    const turn = h(b.view) - h(a.view), short = Math.atan2(Math.sin(turn), Math.cos(turn)), aspect = o.box.clientWidth / o.box.clientHeight, end = views[views.length - 1];
    o.onFrame({ x: at(0), y: at(1), heading: -(h(a.view) + short * k),
      labels: shown === views.length - 1 && now > end.s - .12 ? rooms.map((r) => project([r.tag?.[0] ?? (r.box[0] + r.box[2]) / 2, r.tag?.[1] ?? (r.box[1] + r.box[3]) / 2, 3], end.view, aspect)).map((q) => ({ x: q.x + Math.max(0, WIDE / aspect - 1) * (.5 - focus(views.length - 1)), y: q.y })) : undefined });
    if (now !== target || fade < 1 || (shown !== want && ready.has(want))) wake();
  }
  const wake = () => { if (!raf && !over) raf = requestAnimationFrame(frame); };
  wake();
  return { go(s: number) { target = s; wake(); }, dispose() { over = true; cancelAnimationFrame(raf); retries.forEach(clearTimeout); } };
}
