"use client";

import { useState } from "react";
import { rooms } from "@/lib/tour";
import { PlanMap } from "./PlanMap";

export function RoomPlan() {
  const [on, setOn] = useState("");
  const find = (e: React.SyntheticEvent) => setOn((e.target as Element).closest("a")?.getAttribute("href")?.slice(1) ?? "");
  return (
    <section className="band rooms" id="plan" onPointerOver={find} onFocus={find} onPointerLeave={() => setOn("")}>
      <div>
        <h2>Floor plan</h2>
        <p>A central passage links the living space with the kitchen, the stairs and the rear bedroom. Select a room to walk back into it.</p>
        <ul>{rooms.map((r) => <li key={r.id}><a href={`#${r.id}`} data-on={on === r.id}>{r.name}<span>{r.size}</span></a></li>)}</ul>
        <p className="note">Sizes are approximate inside measurements, width × depth.</p>
      </div>
      <PlanMap active={on} names />
    </section>
  );
}
