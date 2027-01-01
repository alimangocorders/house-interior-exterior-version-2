// Wall colours: each has a shade for the walls and a deeper one for the feature wall.
export type Style = "plain" | "panels" | "two-tone";
export type Paint = { rooms: Record<string, string>; outside: string; style: Style };
export const colours: { id: string; name: string; wall: string; deep: string }[] = [
  { id: "sand", name: "Sand", wall: "#cbbda8", deep: "#86715a" }, { id: "sage", name: "Sage", wall: "#bfc0b3", deep: "#6a7163" }, { id: "ocean", name: "Ocean", wall: "#b7bec2", deep: "#54636d" }, { id: "stone", name: "Stone", wall: "#bdb8ae", deep: "#6b665e" }, { id: "clay", name: "Clay", wall: "#cfae99", deep: "#945c44" },
  { id: "ochre", name: "Ochre", wall: "#d2bd90", deep: "#9a7434" }, { id: "blush", name: "Blush", wall: "#d0b8b0", deep: "#8d6460" }, { id: "plum", name: "Plum", wall: "#b9abb4", deep: "#5d4656" }, { id: "slate", name: "Slate", wall: "#8d9196", deep: "#3b4046" }, { id: "chalk", name: "Chalk", wall: "#dcd7cd", deep: "#b3aa9c" },
];
export const styles: { id: Style; name: string }[] = [{ id: "plain", name: "Plain" }, { id: "panels", name: "Panels" }, { id: "two-tone", name: "Two-tone" }];
/** Rooms that share their walls are painted together. */
export const painted = (room: string) => (room === "dining" ? "living" : room);
export const start: Paint = { rooms: { living: "sage", kitchen: "stone", "front-bedroom": "sand", "rear-bedroom": "ocean", "attached-toilet": "chalk", "common-toilet": "chalk", staircase: "stone" }, outside: "chalk", style: "panels" };
export const colour = (id: string) => colours.find((c) => c.id === id) ?? colours[0];
export function saved(): Paint {
  try { const p = JSON.parse(localStorage.getItem("house-colours") ?? "null"); if (p?.rooms) return { ...start, ...p, rooms: { ...start.rooms, ...p.rooms } }; } catch { /* nothing saved, or storage is off */ }
  return start;
}
export const save = (p: Paint) => { try { localStorage.setItem("house-colours", JSON.stringify(p)); } catch { /* storage is off */ } };
