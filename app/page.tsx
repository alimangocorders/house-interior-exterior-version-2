import { Gallery } from "@/components/Gallery";
import { Materials } from "@/components/Materials";
import { RoomPlan } from "@/components/RoomPlan";
import { Walk } from "@/components/Walk";

export default function Page() {
  return (
    <>
      <main>
        <Walk />
        <RoomPlan />
        <Gallery />
        <Materials />
      </main>
      <footer className="band foot">
        <p className="brand">House 25 × 45</p>
        <p>The model and pictures are computer generated from the Blender design. They are not photographs.</p>
        <a href="#top">Back to the street</a>
      </footer>
    </>
  );
}
