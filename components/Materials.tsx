"use client";

const list: [string, string, string][] = [
  ["plaster", "Painted plaster", "A colour for every room, and ten to choose from"], ["panels", "Wall panels", "Feature walls in the living room and both bedrooms"], ["walnut", "Walnut", "Front door, stairs and the slat wall"],
  ["oak", "Oak", "Inner doors, wardrobes and lower kitchen units"], ["laminate", "Pale wood floor", "Every room except the toilets"], ["marble", "Limestone tile", "Walls and floors of both toilets"],
  ["worktop", "White stone", "Kitchen worktop and the wall behind it"], ["curtain", "Sheer curtains", "Living room and bedrooms, to soften the sun"], ["metal", "Black metal", "Window frames and the front door frame"],
  ["cedar", "Cedar", "Front cladding, gates and the stair room"], ["granite", "Granite", "The sitout and the roof terrace"], ["paving", "Stone paving", "The footpath along the road"],
];
const tilt = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  el.style.setProperty("--rx", `${-y * 22}deg`); el.style.setProperty("--ry", `${x * 26}deg`); el.style.setProperty("--gx", `${(x + .5) * 100}%`); el.style.setProperty("--gy", `${(y + .5) * 100}%`);
};
const rest = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };

export function Materials() {
  return (
    <section className="band materials" id="materials">
      <h2>Materials</h2>
      <p>Twelve finishes, repeated inside and out.</p>
      <ul>{list.map(([file, name, use]) => (
        <li key={file} onPointerMove={tilt} onPointerLeave={rest}>
          <i style={{ backgroundImage: `url(/materials/${file}.webp)` }} /><h3>{name}</h3><p>{use}</p>
        </li>
      ))}</ul>
    </section>
  );
}
