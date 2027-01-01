# House tour

A Next.js site that walks through the 25 × 45 ft house in 3D. Scroll for a guided walk, drag to look around, or press **Walk freely** and go where you like (arrow keys or WASD, or click the floor).

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # writes the finished site to out/, ready for any static web host
python3 -m http.server 3100 -d out   # shows the finished site; smoother than npm run dev
```

| To change | Edit |
| --- | --- |
| Room texts, the camera route, angles and scroll length | `lib/tour.ts` (positions are in feet, as in the Blender script) |
| How walking, looking and drawing work | `lib/house.ts` |
| Wall colours to choose from, and the ones a visitor sees first | `lib/paint.ts` |
| Places the rooms menu leads to | `../model-export/spots.json` |
| Colours and layout | `app/globals.css` |
| Pictures in the gallery | `public/stills/` and `components/Gallery.tsx` |
| Materials section | `components/Materials.tsx` and `../model-export/make_materials.py` |
| Opening animation | `components/Opening.tsx` |
| First view while the 3D loads | `public/first-wide.webp`, `public/first-tall.webp` (screenshots of the tour's opening view; take new ones if the front of the house changes) |

## How it is put together

The website shows a live 3D model of the house with real textures, real leaves and a real sky. The soft light is worked out in Blender beforehand. Sun shadows and reflections are worked out once, when the page opens, so moving around stays smooth. Doors and gates open as you come near and shut behind you; they are listed under `DOORS` in `pack_simple.py`, with the distances at which they open. The size and style of each house door is under `NEW` in the same file. Files are in `public/walk/` (listed below).

Daylight and lamp light are stored separately, so **Night** only has to fade from one to the other. Wall colours are added while drawing, so a new colour shows at once. A visitor's colours are remembered in their browser.

- `model.bin` (packed by `squeeze.py`, opened by `lib/model.ts`), `walk.json`: the model, its materials, and the places the rooms menu leads to
- `tex/`: the textures, the leaves and the sky
- `floor.bin`: where a person can stand, on both floors

The gallery, and browsers without 3D graphics, use the still pictures in `public/stills/`.

## After changing the house

Run these from the folder above. Colours are in the `PALETTE` list in `export_simple.py`. Textures, shine and the brightness of day and night are at the top of `pack_simple.py`. The photos use the first wall colours from `lib/paint.ts`.

```bash
blender --factory-startup -b -P model-export/build_house.py
blender --factory-startup -b -P model-export/export_floor.py
blender --factory-startup -b -P model-export/make_textures.py
blender --factory-startup -Y -b -P model-export/export_simple.py -- 110
blender --factory-startup -b -P model-export/pack_simple.py
blender --factory-startup -Y -b -P model-export/render_stills.py -- house-tour/public/stills 20 900
python3 model-export/make_materials.py
```

The cameras for the stills are in `model-export/stills.json`. Stills that already exist are skipped, so delete the ones you want rendered again.

## Credits

- Sofa, beds, kitchen appliances, bathroom fittings, car, palm and trees: [BlenderKit](https://www.blenderkit.com), free licence. Names and authors are in `../assets/blenderkit/*/source.json`. The model files themselves may not be passed on or sold.
- Other furniture, surfaces and the sky: [Poly Haven](https://polyhaven.com) (CC0, free for any use).
