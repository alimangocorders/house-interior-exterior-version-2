// The walk through the house. Everything is in feet on the plot, as in modern_house_script.py:
// x runs left to right, y from the road to the back, z up from the ground. The floor is at 1.5.
export type Vec = [number, number, number];
export type View = { at: Vec; to: Vec; fov?: number };

export type Stop = {
  id: string;
  name: string;
  text: string;
  size?: string;
  /** Scroll distance, in screens, spent getting here. */
  travel: number;
  /** Scroll distance, in screens, spent looking around. */
  stay: number;
  /** Points passed on the way in, so the camera uses the doors. */
  via?: View[];
  /** Angles shown while the room's text is on screen. */
  views: View[];
};

export const stops: Stop[] = [
  {
    id: "street", name: "From the street",
    text: "Plaster and cedar boards under a deep roof frame. A 5 ft wall with two wooden gates closes off the road.",
    size: "37 × 70 ft plot", travel: 1, stay: 1,
    views: [{ at: [16, -17, 7.5], to: [14, 24, 7.5] }, { at: [16, -17, 7.5], to: [25, 20, 6] }],
  },
  {
    id: "car-porch", name: "Car porch",
    text: "A covered bay beside the house, lined up with the sliding gate.",
    size: "12 × 20 ft", travel: 1.2, stay: 0.8,
    via: [{ at: [30.4, -6, 6.8], to: [30.5, 30, 4.5] }],
    views: [{ at: [30.6, 8, 5.6], to: [30.5, 32, 4] }, { at: [30.6, 8, 5.6], to: [17, 24, 6] }],
  },
  {
    id: "garden", name: "Front garden",
    text: "Lawn on both sides of a stone walkway, with planters, a palm and an outdoor sofa set.",
    size: "25 × 20 ft", travel: 1.2, stay: 0.8,
    views: [{ at: [12.7, 5.2, 5.6], to: [8, 24, 5] }, { at: [12.7, 5.2, 5.6], to: [20, 14, 3.2] }],
  },
  {
    id: "sitout", name: "Sitout",
    text: "Two steps lead up to an open porch with a bench. Keep scrolling to go in through the front door.",
    size: "12 × 7 ft", travel: 1, stay: 0.7,
    views: [{ at: [9.3, 14.5, 5.9], to: [8.6, 27, 5.8] }, { at: [8.8, 22.6, 6.5], to: [8.7, 30, 6.1] }],
  },
  {
    id: "living", name: "Living room",
    text: "One open space runs from the front door to the kitchen. The L-shaped sofa faces a full-height wall of walnut slats.",
    size: "11.6 × 15 ft", travel: 1, stay: 2,
    views: [{ at: [8.6, 30.2, 6.6], to: [6.8, 44, 4.8] }, { at: [8.9, 36.2, 6.6], to: [1.6, 33.4, 4.6] }, { at: [6.2, 41.2, 6.6], to: [11.6, 33, 4.6] }],
  },
  {
    id: "front-bedroom", name: "Front bedroom",
    text: "A double bed under the garden window, with a wardrobe set into its own nook.",
    size: "11.5 × 12 ft", travel: 1.5, stay: 1.3,
    via: [{ at: [8.9, 36.2, 6.6], to: [11, 30, 5.6] }, { at: [10.9, 30, 6.6], to: [18, 29, 5] }],
    views: [{ at: [14.4, 29.8, 6.6], to: [21, 25, 3.9] }, { at: [16.1, 25.6, 6.6], to: [23.6, 25.8, 3.9] }, { at: [16.4, 22.7, 6.6], to: [21, 30, 4.2] }],
  },
  {
    id: "attached-toilet", name: "Attached toilet",
    text: "Private to the front bedroom, tiled to door height, with a stone-topped basin.",
    size: "7 × 5 ft", travel: 1.2, stay: 0.9,
    via: [{ at: [17.2, 27, 6.6], to: [19, 34, 5.2] }, { at: [18.8, 31.4, 6.6], to: [20, 37, 4.8] }],
    views: [{ at: [19.3, 34.5, 6.6], to: [22.8, 36.6, 3.9] }, { at: [19.3, 34.5, 6.6], to: [18.9, 38.2, 4.4] }],
  },
  {
    id: "dining", name: "Dining",
    text: "A table for four under a black pendant, between the living room and the kitchen.",
    size: "10 × 10 ft", travel: 1.9, stay: 1,
    via: [{ at: [18.8, 31.4, 6.6], to: [17, 28, 5] }, { at: [14.4, 29.8, 6.6], to: [11, 30, 5.5] }, { at: [10.9, 30, 6.6], to: [6, 37, 5] }, { at: [8.9, 36.2, 6.6], to: [6.6, 47, 5] }],
    views: [{ at: [6.2, 41.2, 6.6], to: [6, 49.5, 4] }, { at: [9.6, 45.6, 6.6], to: [4.4, 48.6, 4] }],
  },
  {
    id: "kitchen", name: "Kitchen",
    text: "Oak units and a white stone worktop, with the hob on one side and the sink under the rear window.",
    size: "10.3 × 11 ft", travel: 1.2, stay: 1.2,
    via: [{ at: [8.6, 50.6, 6.6], to: [6, 62, 4.9] }],
    views: [{ at: [8.4, 54.9, 6.6], to: [2.6, 61.6, 4.6] }, { at: [5.6, 59.6, 6.6], to: [1, 57.4, 4.6] }],
  },
  {
    id: "rear-bedroom", name: "Rear bedroom",
    text: "The quieter room, away from the road, with a window onto the rear space.",
    size: "12.9 × 11 ft", travel: 1.7, stay: 1.1,
    via: [{ at: [8.4, 54.9, 6.6], to: [8.6, 49, 5.5] }, { at: [9, 50.9, 6.6], to: [14, 50.6, 5.4] }, { at: [12.5, 50.6, 6.6], to: [13.6, 57, 5] }],
    views: [{ at: [13.0, 54.2, 6.6], to: [20.6, 59.6, 4] }, { at: [16.6, 62.9, 6.6], to: [22.6, 57.4, 3.8] }],
  },
  {
    id: "common-toilet", name: "Common toilet",
    text: "A basin, toilet and shower behind a glass partition, opening off the passage.",
    size: "9.9 × 6 ft", travel: 1.6, stay: 0.9,
    via: [{ at: [13.0, 54.2, 6.6], to: [12.8, 48, 5.4] }, { at: [12.5, 50.6, 6.6], to: [14.6, 48.6, 5.2] }, { at: [13.2, 48.7, 6.6], to: [20, 49.2, 4.8] }],
    views: [{ at: [16.1, 48.9, 6.6], to: [21.6, 51, 4.3] }, { at: [19.9, 48.7, 6.6], to: [16.4, 52.2, 4.3] }],
  },
  {
    id: "staircase", name: "Staircase",
    text: "Dark wood steps with a glass railing turn back on themselves and climb to the terrace.",
    size: "9.9 × 8 ft", travel: 1.5, stay: 0.8,
    via: [{ at: [13.2, 48.7, 6.6], to: [10, 45, 5.4] }, { at: [12.3, 45, 6.6], to: [16, 40.4, 6.5] }],
    views: [{ at: [13.3, 40.4, 6.6], to: [21.5, 40.9, 8.6] }, { at: [18.4, 40.4, 10.5], to: [24, 42.4, 12.4] }],
  },
  {
    id: "terrace", name: "Roof terrace",
    text: "The stairs come out in a cedar-clad room that opens onto the whole roof.",
    travel: 2.6, stay: 1.1,
    via: [{ at: [22.3, 42.4, 12.3], to: [16, 44.8, 16] }, { at: [16.4, 44.5, 15.9], to: [10, 44, 18] }, { at: [13, 43.6, 18.1], to: [9, 40.4, 17.6] }, { at: [12.6, 40.4, 18.1], to: [3, 40, 17.4] }, { at: [8.6, 40.3, 18.1], to: [4, 33, 17] }],
    views: [{ at: [5.2, 38.5, 18.1], to: [9, 24, 16.4] }, { at: [20.6, 24.2, 18.1], to: [17.4, 31, 15.6] }],
  },
  {
    id: "whole-house", name: "The whole house",
    text: "The roof and upper walls lift away. Select a room to walk back into it.",
    size: "25 × 45 ft", travel: 1, stay: 1,
    views: [{ at: [20, -14, 50], to: [14, 32, 3] }, { at: [37, 4, 58], to: [14, 33, 0] }],
  },
];

export const opening: View = { at: [16, -17, 7.5], to: [9, 24, 10] };

export type Key = View & { s: number };

/** Every camera point with its scroll position in screens. */
export function timeline() {
  const keys: Key[] = [{ ...opening, s: 0 }];
  const marks: { id: string; from: number; start: number; end: number }[] = [];
  const rests: { name: string; s: number }[] = [{ name: "opening-0", s: 0 }];
  let s = 0;
  for (const stop of stops) {
    const from = s, via = stop.via ?? [], legs = via.length + 1;
    // share the travel by real distance, so the walking speed stays even
    const points = [keys[keys.length - 1], ...via, stop.views[0]];
    const d = Array.from({ length: legs }, (_, i) => Math.hypot(...[0, 1, 2].map((k) => points[i + 1].at[k] - points[i].at[k])) + 2.5);
    const sum = d.reduce((a, b) => a + b);
    via.forEach((v, i) => { s += (stop.travel * d[i]) / sum; keys.push({ ...v, s }); });
    s = from + stop.travel;
    marks.push({ id: stop.id, from, start: s, end: s + stop.stay });
    stop.views.forEach((v, i) => { const at = s + (stop.stay * i) / (stop.views.length - 1); keys.push({ ...v, s: at }); rests.push({ name: `${stop.id}-${stop.id === "whole-house" ? i + 1 : i}`, s: at }); });
    s += stop.stay;
  }
  return { keys, marks, rests, length: s };
}

/** Rooms on the plan: x0, y0, x1, y1 in feet. */
export const rooms: { id: string; name: string; size: string; box: [number, number, number, number]; outside?: boolean; tag?: [number, number] }[] = [
  { id: "kitchen", name: "Kitchen", size: "10.3 × 11 ft", box: [.75, 53.2, 11, 64.25] },
  { id: "rear-bedroom", name: "Rear bedroom", size: "12.9 × 11 ft", box: [11.4, 53.2, 24.25, 64.25] },
  { id: "dining", name: "Dining", size: "10 × 10 ft", box: [.75, 42.75, 14, 52.85] },
  { id: "common-toilet", name: "Common toilet", size: "9.9 × 6 ft", box: [14.4, 46.9, 24.25, 52.85] },
  { id: "staircase", name: "Staircase", size: "9.9 × 8 ft", box: [14.4, 38.5, 24.25, 46.5] },
  { id: "living", name: "Living room", size: "11.6 × 15 ft", box: [.75, 27.75, 12.4, 42.75] },
  { id: "attached-toilet", name: "Attached toilet", size: "7 × 5 ft", box: [17.25, 33.1, 24.25, 38.1] },
  { id: "front-bedroom", name: "Front bedroom", size: "11.5 × 12 ft", box: [12.75, 20.75, 24.25, 32.75] },
  { id: "sitout", name: "Sitout", size: "12 × 7 ft", box: [0, 20, 12, 27], outside: true },
  { id: "car-porch", name: "Car porch", size: "12 × 20 ft", box: [25, 20, 36.5, 40], outside: true },
  { id: "garden", name: "Front garden", size: "25 × 20 ft", box: [.5, .5, 25, 20], outside: true, tag: [19, 6] },
];
