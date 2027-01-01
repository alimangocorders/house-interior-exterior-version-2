// The walk through the house: a live 3D model with soft light painted on (model-export/export_simple.py), real textures, sun shadows
// and soft reflections. Shadows and reflections are worked out once at the start, so moving stays smooth. Positions are in feet on the plot, as in tour.ts.
import * as THREE from "three";
import { colour, type Paint } from "./paint";
import { unpack } from "./model";
import { rooms, timeline, type Vec } from "./tour";

const FT = .3048, EYE = 5.1;
const world = (v: Vec) => new THREE.Vector3(v[0] * FT, v[2] * FT, -v[1] * FT);
type Info = { parts: { verts: number; tris: number; lo: Vec; hi: Vec; kind: "house" | "land" | "leaves" | "door" }[]; doors: { name: string; hinge: [number, number]; shut: number; turn: number; slide: number; middle: [number, number]; floor: number; reach: [number, number] }[]; glass: number; materials: number[][]; means: Vec[]; sun: Vec; dir: Vec; ambient: number; cell: number; cols: number; rows: number; spots: Record<string, Vec> };
type Spot = { name: string; at: Vec };
export type Frame = { x: number; y: number; z: number; heading: number; level: number; labels?: { x: number; y: number }[] };
export type House = { go(s: number): void; night(on: boolean): void; paint(p: Paint): void; look(on: boolean): void; free(on: boolean): void; visit(room: string): void; stairs(): void; dispose(): void };

const LAYERS = ["laminate", "oak", "walnut", "cedar", "marble", "plaster", "paving", "granite", "cloth", "lawn", "asphalt", "leaves", "painting"];
// light to screen: bright parts roll off gently, as in a photograph
const shared = `precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
vec3 film(vec3 x) { x = max(x, 0.) * .92; x = (x * (2.51 * x * .62 + .06)) / (x * (2.43 * x * .62 + .46) + .12); x = mix(vec3(dot(x, vec3(.25, .65, .1))), x, .84); return mix(x * 12.92, 1.055 * pow(max(x, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, x)); }
uniform sampler2D sky; uniform float night; uniform vec3 dir; const float TURN = .3100857;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 haze() { return mix(vec3(.80, .85, .90), vec3(.07, .09, .145), night); }
vec3 heaven(vec3 d) { float a = atan(-d.z, d.x) + TURN; vec2 q = vec2(fract(-a / 6.2831853 + .5), 1. - clamp(asin(clamp(d.y, -1., 1.)) / 1.5707963, .004, .996)); vec3 t = textureLod(sky, q, 0.).rgb; t = mix(t, vec3(dot(t, vec3(.3, .6, .1))), .12); t = min(t * 1.28 + .03, 1.);
  if (night > 0.) { float cloud = smoothstep(.1, .5, min(t.r, t.b) - .45 * t.b); vec2 c = vec2(a * 90., d.y * 110.), i = floor(c); float star = step(.972, hash(i)) * smoothstep(.16, .02, length(fract(c) - .5)) * (.4 + .6 * hash(i + 7.));
    vec3 dark = mix(vec3(.085, .11, .18), vec3(.03, .042, .09), sqrt(max(d.y, 0.))) + cloud * vec3(.035, .042, .06) + star * (1. - cloud) * smoothstep(.05, .3, d.y); float m = dot(d, dir); dark += vec3(.95, .96, .9) * smoothstep(.99955, .9997, m) + vec3(.16, .19, .26) * pow(max(m, 0.), 220.); t = mix(t, dark, night); }
  return mix(haze(), t, smoothstep(-.01, .16, d.y)); }`;
const vertex = `in vec4 light, lamp; in vec2 facing; in vec2 place; in float what; uniform sampler2D stuff; uniform mat4 sunView;
out vec3 p, n, s, g, h; out vec4 l, k; out vec2 t; flat out vec4 A, B, C;
void main(){ g = position; p = (modelMatrix * vec4(g, 1.)).xyz; l = light; k = lamp; t = place; int m = int(what + .5); A = texelFetch(stuff, ivec2(0, m), 0); B = texelFetch(stuff, ivec2(1, m), 0); C = texelFetch(stuff, ivec2(2, m), 0);
  vec3 v = vec3(facing, 1. - abs(facing.x) - abs(facing.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.); v = normalize(v); h = vec3(v.x, v.z, -v.y); n = mat3(modelMatrix) * h;
  vec4 q = sunView * vec4(p + n * .045, 1.); s = q.xyz / q.w * .5 + .5; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const fragment = `${shared}
in vec3 p, n, s, g, h; in vec4 l, k; in vec2 t; flat in vec4 A, B, C; out vec4 o;
uniform sampler2DArray tex; uniform vec4 means[${LAYERS.length}]; uniform sampler2DShadow shade; uniform samplerCube room; uniform vec3 lo, hi, mid, sun, wall, deep, outer; uniform vec4 side; uniform vec4 zones[8], sides[8]; uniform vec3 walls[8], deeps[8]; uniform float style; uniform float cut, shine, boxed, dot1;
float shadow() { if (s.x < .002 || s.y < .002 || s.x > .998 || s.y > .998) return 1.; float z = s.z - .0004, r = dot1;
  float a = texture(shade, vec3(s.xy, z)), b = texture(shade, vec3(s.xy + vec2(r * 2., -r), z)), c = texture(shade, vec3(s.xy + vec2(-r * 2., r), z)); if (a + b + c < .001) return 0.; if (a + b + c > 2.999) return 1.;
  return .2 * (a + texture(shade, vec3(s.xy + vec2(r, r * .4), z)) + texture(shade, vec3(s.xy + vec2(-r * .4, r), z)) + texture(shade, vec3(s.xy + vec2(-r, -r * .4), z)) + texture(shade, vec3(s.xy + vec2(r * .4, -r), z))); }
// painted walls, with a feature wall, raised panels or two tones
vec3 coat() {
  vec3 W = wall, D = deep; vec4 S = side; bool home = false; vec2 q = p.xz + h.xz * .1;
  if (p.y > .4 && p.y < 3.72) for (int i = 0; i < 8; i++) if (q.x > zones[i].x && q.x < zones[i].z && q.y > zones[i].y && q.y < zones[i].w) { W = walls[i]; D = deeps[i]; S = sides[i]; home = true; break; }
  if (!home && boxed < .5 && l.a < .5) return outer; if (abs(h.y) > .5) return vec3(.72, .69, .64);
  bool feature = S.w > .5 && dot(h.xz, S.xy) > .9 && abs(dot(p.xz, S.xy) - S.z) < .2; vec3 c = feature ? D : W; float x = abs(h.x) > .5 ? p.z : p.x, y = p.y - .457;
  if (style > 1.5) { float w = fwidth(y), rail = smoothstep(1.02 - w, 1.02, y) * (1. - smoothstep(1.07, 1.07 + w, y)); c = mix(D, W, smoothstep(1.02 - w, 1.02, y)); return mix(c, W * 1.25, rail) * (1. - .3 * smoothstep(.985, 1.02, y) * (1. - step(1.02, y))); }
  if (style > .5 && feature) { float u = (fract(x / .92) - .5) * .92, v = y - 1.56, a = abs(u) - .36, b = abs(v) - 1.33, d = max(a, b), w = max(fwidth(x), fwidth(y)), s = a > b ? -sign(u) : sign(v), far = clamp(.02 / w, 0., 1.);
    float up = smoothstep(-.03 - w, -.03, d) * (1. - smoothstep(-.012, -.012 + w, d)), down = smoothstep(-.012 - w, -.012, d) * (1. - smoothstep(.008, .008 + w, d)); c *= 1. + far * s * (.30 * down - .22 * up); }
  return c; }
void main(){
  vec3 N = normalize(n), c = A.rgb; float alpha = 1.;
#ifdef LEAF
  vec4 q = texture(tex, vec3(t.x, 1. - t.y, 11.), -1.4); alpha = clamp((q.a - .5) / max(fwidth(q.a), .0001) + .5, 0., 1.); if (alpha < .1) discard; c = pow(q.rgb, vec3(1.12)) * vec3(.64, .84, .98);
#else
  bool over = p.x > -.5 && p.x < 11.7 && p.z < -5. && p.z > (p.x < 7.75 ? -20.2 : -12.4); // seen from above, the house is cut open at this height
  if (over && p.y > cut) discard;
  if (over && cut < 5. && !gl_FrontFacing && p.y > .55) { o = vec4(.25, .235, .27, 1.); return; } // the inside of a cut wall
  if (C.w > 1.5) c = coat();
  if (A.w > 11.5) c = texture(tex, vec3(t.x, 1. - t.y, 12.)).rgb;
  else if (A.w > -.5) { // the texture is laid on from the side the surface faces, with its grain in the right direction
    vec3 a = abs(h); int d = a.y > .6 ? 1 : a.x > a.z ? 0 : 2, e = int(B.y + .5); if (e == d) e = (d + 1) % 3; int j = int(A.w + .5); vec2 q = vec2(g[3 - d - e], g[e]) / B.x;
    vec2 gx = dFdx(g.xz + g.yy * vec2(.7, .3)) / B.x, gy = dFdy(g.xz + g.yy * vec2(.7, .3)) / B.x; vec3 x = textureGrad(tex, vec3(q, A.w), gx, gy).rgb / means[j].rgb;
    if (j == 9) { vec3 y = texture(tex, vec3(q.yx * .23 + .37, A.w)).rgb / means[j].rgb; x = mix(x, y, .45); }
    c *= max(mix(vec3(1.), x, B.z), .05);
  }
#endif
  float face = dot(N, dir);
#ifdef LEAF
  float lit = .25 + .75 * smoothstep(-.5, .9, face);
#else
  float lit = max(face, 0.) * smoothstep(.02, .3, face); // sunlight that only skims a surface fades out
#endif
  bool cloth = C.w > .5 && C.w < 1.5; if (cloth) lit = .3 * smoothstep(0., .25, dir.y); else if (lit > 0.) lit *= shadow(); // curtains glow evenly
  vec3 e = l.rgb * l.rgb * 4. + sun * lit * (1. + 1.3 * l.a), x; e = mix(e, k.rgb * k.rgb * 4. + l.rgb * l.rgb * 4. * mix(vec3(.10, .135, .21), vec3(.02, .028, .05), l.a) + sun * lit * vec3(.035, .047, .075), night); if (cloth) { float w = abs(dot(N, normalize(p - cameraPosition))); e *= .62 + .42 * w; } x = film(c * e); if (C.z > .5) x = mix(c * .92, mix(c, vec3(1.), .6), max(night, .3));
#ifndef LEAF
  if (shine > 0. && B.w > 0.) {
    vec3 v = normalize(p - cameraPosition), r = reflect(v, dot(N, v) > 0. ? -N : N); float f = B.w + (1. - B.w) * pow(1. - abs(dot(N, v)), 5.) * max(0., 1. - C.x * .17);
    if (boxed > 0.) { vec3 k = (mix(lo, hi, step(0., r)) - p) / (abs(r) + 1e-4) * sign(r + 1e-6) * sign(r + 1e-6); k = abs(mix(lo, hi, step(0., r)) - p) / max(abs(r), 1e-4); r = p + r * min(k.x, min(k.y, k.z)) - mid; }
    vec3 y = textureLod(room, r, C.x).rgb; if (C.y > .5) y *= mix(vec3(1.), sqrt(A.rgb / max(max(A.r, A.g), A.b)), .8); x = sqrt(mix(x * x, y * y, f * shine));
  }
#endif
  float mist = smoothstep(26., 78., length(p.xz - vec2(5., -11.))); o = vec4(mix(x, haze(), mist * mist * .9 + .1 * mist), alpha);
}`;
const glassVertex = `out vec3 p; void main(){ p = position; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const glassFragment = `${shared} in vec3 p; out vec4 o; void main(){ vec3 N = normalize(cross(dFdx(p), dFdy(p))), v = normalize(p - cameraPosition), r = reflect(v, N); float f = .05 + .8 * pow(1. - abs(dot(N, v)), 4.); o = vec4(heaven(vec3(r.x, abs(r.y), r.z)), f); }`;
const skyFragment = `${shared} in vec3 p; out vec4 o; void main(){ o = vec4(heaven(normalize(p)), 1.); }`;
const depthVertex = `in vec2 place; out vec2 t; void main(){ t = place; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const depthFragment = `precision highp float; precision highp sampler2DArray; in vec2 t; uniform sampler2DArray tex; out vec4 o; void main(){
#ifdef LEAF
  if (texture(tex, vec3(t.x, 1. - t.y, 11.)).a < .5) discard;
#endif
  o = vec4(1.); }`;
// one picture of reflections for each of these places, in feet on the plot
const PLACES: { id: string; side?: [number, number, number]; box: [number, number, number, number]; eye: [number, number] }[] = [{ id: "living", side: [1, 0, .75], box: [.75, 27.75, 14, 52.85], eye: [7.5, 39] }, ...["kitchen", "rear-bedroom", "common-toilet", "staircase", "attached-toilet", "front-bedroom"].map((id) => { const b = rooms.find((r) => r.id === id)!.box; return { id, side: id.endsWith("bedroom") ? [-1, 0, -24.25] as [number, number, number] : undefined, box: b, eye: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] as [number, number] }; })];
// which room a wall belongs to, looked up for every point on it; the wardrobe nook of the front bedroom comes first
const ZONES = [{ ...PLACES[PLACES.length - 1], box: [12.6, 32.5, 17.2, 38.3] }, ...PLACES];

export async function createHouse(o: { canvas: HTMLCanvasElement; reduced: boolean; paint: Paint; night: boolean; onLoad: (part: number) => void; onReady: () => void; onFrame: (f: Frame) => void }): Promise<House> {
  const gl = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance" }), touch = matchMedia("(pointer: coarse)").matches;
  const get = (f: string) => fetch(`/walk/${f}`).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; });
  const [info, packed, floor] = await Promise.all([get("walk.json").then((r) => r.json() as Promise<Info>), get("model.bin").then(async (r) => { // by far the largest file, so this is what the loading bar shows
    // hosts that compress files, such as Vercel, do not say how large they are: then go by the usual size
    if (!r.body) return r.arrayBuffer(); const all = Number(r.headers.get("content-length")) || 8.6e6, from = r.body.getReader();
    const bits: Uint8Array<ArrayBuffer>[] = []; let got = 0; for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); got += value.length; o.onLoad(Math.min(1, got / all)); }
    return new Blob(bits).arrayBuffer();
  }), get("floor.bin").then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))]), model = await unpack(packed, info.parts);
  const picture = (name: string) => new Promise<HTMLImageElement>((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error(name)); i.src = `/walk/tex/${name}.webp`; });
  const [skyPicture, ...pictures] = await Promise.all(["sky", ...LAYERS].map(picture));

  // ---------- textures ----------
  const SIZE = touch ? 512 : 1024, texels = new Uint8Array(SIZE * SIZE * 4 * LAYERS.length), sheet = document.createElement("canvas"); sheet.width = sheet.height = SIZE; const brush = sheet.getContext("2d", { willReadFrequently: true })!;
  pictures.forEach((im, n) => { brush.clearRect(0, 0, SIZE, SIZE); brush.drawImage(im, 0, 0, SIZE, SIZE); const d = brush.getImageData(0, 0, SIZE, SIZE).data; if (LAYERS[n] === "leaves") for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 24) { d[i] = 96; d[i + 1] = 98; d[i + 2] = 38; } texels.set(d, n * SIZE * SIZE * 4); });
  const tex = new THREE.DataArrayTexture(texels, SIZE, SIZE, LAYERS.length); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 2; tex.needsUpdate = true;
  const sky = new THREE.Texture(skyPicture); sky.flipY = false; sky.minFilter = THREE.LinearFilter; sky.generateMipmaps = false; sky.wrapS = THREE.RepeatWrapping; sky.needsUpdate = true;
  const stuff = new THREE.DataTexture(new Float32Array(info.materials.flat()), 3, info.materials.length, THREE.RGBAFormat, THREE.FloatType); stuff.needsUpdate = true;
  const DARK = touch ? 2048 : 4096, sunCam = new THREE.OrthographicCamera(-13, 13, 13, -13, 1, 90), dir = new THREE.Vector3(info.dir[0], info.dir[2], -info.dir[1]), heart = new THREE.Vector3(5.8, 1, -10.5); sunCam.position.copy(heart).addScaledVector(dir, 45); sunCam.lookAt(heart); sunCam.updateMatrixWorld(); sunCam.updateProjectionMatrix();
  const shade = new THREE.WebGLRenderTarget(DARK, DARK, { depthTexture: new THREE.DepthTexture(DARK, DARK, THREE.UnsignedIntType), generateMipmaps: false }); shade.depthTexture!.compareFunction = THREE.LessEqualCompare; shade.depthTexture!.minFilter = shade.depthTexture!.magFilter = THREE.LinearFilter;
  const common = { tex: { value: tex }, sky: { value: sky }, stuff: { value: stuff }, means: { value: info.means.map((m) => new THREE.Vector4(...m, 1)) }, shade: { value: shade.depthTexture }, sunView: { value: new THREE.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse) }, sun: { value: new THREE.Vector3(...info.sun) }, dir: { value: dir }, outer: { value: new THREE.Color() }, zones: { value: ZONES.map(({ box: b }) => new THREE.Vector4(b[0] * FT, -b[3] * FT, b[2] * FT, -b[1] * FT)) }, sides: { value: ZONES.map(({ side: v }) => (v ? new THREE.Vector4(v[0], 0, v[2] * FT, 1) : new THREE.Vector4())) }, walls: { value: ZONES.map(() => new THREE.Color()) }, deeps: { value: ZONES.map(() => new THREE.Color()) }, style: { value: 1 }, night: { value: 0 }, cut: { value: 99 }, shine: { value: 0 }, dot1: { value: 1.1 / DARK } };
  const cubes: THREE.WebGLCubeRenderTarget[] = [], skins: THREE.ShaderMaterial[] = [];
  const skin = (place?: (typeof PLACES)[0], leaf = false) => { // the same material for every place, each with its own reflections
    const cube = new THREE.WebGLCubeRenderTarget(touch ? 128 : 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); cubes.push(cube); const b = place?.box ?? [0, 0, 1, 1];
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide, defines: leaf ? { LEAF: 1 } : {}, alphaToCoverage: leaf, uniforms: { ...common, room: { value: cube.texture }, wall: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, side: { value: place?.side ? new THREE.Vector4(place.side[0], 0, place.side[2] * FT, 1) : new THREE.Vector4() }, boxed: { value: place ? 1 : 0 }, lo: { value: world([b[0], b[3], 1.5]) }, hi: { value: world([b[2], b[1], 12]) }, mid: { value: place ? world([...place.eye, 6.2]) : world([8, 4, 7]) } } }); skins.push(m); return m;
  };
  const doors: { m: THREE.Mesh; d: Info["doors"][0]; open: number }[] = [];
  const outside = skin(), inside = PLACES.map((p) => skin(p)), leafy = skin(undefined, true);

  // ---------- the model ----------
  const blocks: THREE.BufferGeometry[] = [];
  const scene = new THREE.Scene(), solids: THREE.Mesh[] = []; let from = 0;
  const placeOf = (x: number, y: number, z: number) => { if (z > 3.72 || z < .4) return -1; x /= FT; y /= FT; if (x > 12.6 && x < 17.2 && y > 32.5 && y < 38.3) return PLACES.length - 1; return PLACES.findIndex(({ box: b }) => x > b[0] - .2 && x < b[2] + .2 && y > b[1] - .2 && y < b[3] + .2); };
  let nth = 0;
  info.parts.forEach((part) => { // cut into rooms and blocks, so whatever is out of view is skipped
    const q = new Uint16Array(model, from, part.verts * 10), fine = new Uint8Array(model, from, part.verts * 20), turnT = new Int8Array(model, from, part.verts * 20), tris = new Uint32Array(model, from + part.verts * 20, part.tris * 3); from += part.verts * 20 + part.tris * 12;
    const house = part.kind === "house", size = part.hi.map((h, i) => (h - part.lo[i]) / 65535), at = (v: number, i: number) => part.lo[i] + q[v * 10 + i] * size[i], BLOCK = house ? 3.2 : part.kind === "door" ? 1000 : 25, groups = new Map<number, number[]>(), map = new Int32Array(part.verts).fill(-1);
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i + 1], c = tris[i + 2], x = (at(a, 0) + at(b, 0) + at(c, 0)) / 3, y = (at(a, 1) + at(b, 1) + at(c, 1)) / 3, z = (at(a, 2) + at(b, 2) + at(c, 2)) / 3, place = house ? placeOf(x, y, z) : -1;
      const k = (Math.floor((x + 100) / BLOCK) * 1000 + Math.floor((y + 100) / BLOCK)) * 20 + (place + 1) * 2 + (house && z > 3.75 ? 1 : 0); let g = groups.get(k); if (!g) groups.set(k, (g = [])); g.push(a, b, c);
    }
    for (const [k, g] of groups) {
      const list: number[] = [], index = new Uint32Array(g.length); for (let i = 0; i < g.length; i++) { const v = g[i]; if (map[v] < 0) { map[v] = list.length; list.push(v); } index[i] = map[v]; }
      const n = list.length, pos = new Float32Array(n * 3), what = new Uint16Array(n), light = new Uint8Array(n * 4), lamp = new Uint8Array(n * 4), facing = new Int8Array(n * 2), spot = new Uint8Array(n * 2);
      list.forEach((v, i) => { pos[i * 3] = at(v, 0); pos[i * 3 + 1] = at(v, 2); pos[i * 3 + 2] = -at(v, 1); what[i] = q[v * 10 + 3]; for (let j = 0; j < 4; j++) { light[i * 4 + j] = fine[v * 20 + 8 + j]; lamp[i * 4 + j] = fine[v * 20 + 16 + j]; } for (let j = 0; j < 2; j++) { facing[i * 2 + j] = turnT[v * 20 + 12 + j]; spot[i * 2 + j] = fine[v * 20 + 14 + j]; } map[v] = -1; });
      const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.BufferAttribute(pos, 3)); b.setAttribute("what", new THREE.BufferAttribute(what, 1)); b.setAttribute("light", new THREE.BufferAttribute(light, 4, true)); b.setAttribute("lamp", new THREE.BufferAttribute(lamp, 4, true)); b.setAttribute("facing", new THREE.BufferAttribute(facing, 2, true)); b.setAttribute("place", new THREE.BufferAttribute(spot, 2, true));
      b.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1)); b.computeBoundingSphere(); b.computeBoundingBox(); blocks.push(b);
      const place = Math.floor((k % 20) / 2) - 1, m = new THREE.Mesh(b, part.kind === "leaves" ? leafy : place < 0 ? outside : inside[place]); m.matrixAutoUpdate = false; if (part.kind === "door") { const d = info.doors[nth++]; m.material = d.floor > 1 ? inside[0] : outside; doors.push({ m, d, open: -1 }); } if (part.kind !== "leaves") solids.push(m); else m.renderOrder = .5; scene.add(m);
    }
  });
  const pane = new THREE.BufferGeometry(), g = new Float32Array(model.slice(from, from + info.glass * 12)); for (let i = 0; i < g.length; i += 3) { const y = g[i + 1]; g[i + 1] = g[i + 2]; g[i + 2] = -y; }
  pane.setAttribute("position", new THREE.BufferAttribute(g, 3)); const glass = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: glassVertex, fragmentShader: glassFragment, uniforms: { sky: common.sky, night: common.night, dir: common.dir }, transparent: true, depthWrite: false, side: THREE.DoubleSide }); const panes = new THREE.Mesh(pane, glass); scene.add(panes);
  const air = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: `out vec3 p; void main(){ p = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.)).xyww; }`, fragmentShader: skyFragment, uniforms: { sky: common.sky, night: common.night, dir: common.dir }, side: THREE.BackSide, depthWrite: false }), dome = new THREE.SphereGeometry(10, 32, 16), heavens = new THREE.Mesh(dome, air); heavens.frustumCulled = false; heavens.renderOrder = 1; scene.add(heavens);
  const mirror = (m: THREE.ShaderMaterial) => { // take a new picture of what a room reflects
    const i = skins.indexOf(m), cut = common.cut.value, hidden = panes.visible; common.shine.value = 0; common.cut.value = 99; panes.visible = true; m.uniforms.room.value = null; const eye = new THREE.CubeCamera(.05, 400, cubes[i]); eye.position.copy(m.uniforms.mid.value as THREE.Vector3); scene.add(eye); eye.update(gl, scene); scene.remove(eye);
    m.uniforms.room.value = cubes[i].texture; common.shine.value = 1; common.cut.value = cut; panes.visible = hidden;
  };
  const coat = (p: Paint) => {
    const put = (c: unknown, hex: string) => (c as THREE.Color).set(hex); // turned into plain light values by three.js
    PLACES.forEach((q, i) => { const c = colour(p.rooms[q.id]); put(inside[i].uniforms.wall.value, c.wall); put(inside[i].uniforms.deep.value, c.deep); }); ZONES.forEach((q, i) => { const c = colour(p.rooms[q.id]); put(common.walls.value[i], c.wall); put(common.deeps.value[i], c.deep); }); const s = colour(p.rooms.staircase); put(outside.uniforms.wall.value, s.wall); put(outside.uniforms.deep.value, s.deep);
    put(common.outer.value, colour(p.outside).wall); common.style.value = ["plain", "panels", "two-tone"].indexOf(p.style);
  };
  coat(o.paint); common.night.value = o.night ? 1 : 0;
  { // once: the sun's shadows, then what each room reflects
    const flat = (leaf: boolean) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: depthVertex, fragmentShader: depthFragment, side: THREE.DoubleSide, defines: leaf ? { LEAF: 1 } : {}, uniforms: { tex: common.tex } }), a = flat(false), b = flat(true), own = new Map<THREE.Mesh, THREE.Material>();
    scene.children.forEach((c) => { const m = c as THREE.Mesh; if (m === panes || m === heavens || doors.some((d) => d.m === m)) { m.visible = false; return; } own.set(m, m.material as THREE.Material); m.material = m.material === leafy ? b : a; });
    gl.setRenderTarget(shade); gl.render(scene, sunCam); gl.setRenderTarget(null); own.forEach((m, k) => (k.material = m)); panes.visible = heavens.visible = true; doors.forEach((d) => (d.m.visible = true)); a.dispose(); b.dispose();
    skins.forEach((m) => { if (m !== leafy) mirror(m); });
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.17, .22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthTest: false })); ring.visible = false; ring.renderOrder = 2; scene.add(ring);
  const cam = new THREE.PerspectiveCamera(58, 1, .05, 700);
  // nearest first, so that whatever a wall hides is never painted
  const away = (m: THREE.Object3D) => { const b = (m as THREE.Mesh).geometry?.boundingSphere; return b ? b.center.distanceTo(cam.position) - b.radius : 0; };
  gl.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || away(a.object) - away(b.object));

  // ---------- the floor: which quarter-foot squares a person can stand on ----------
  const { cols, rows, cell } = info, N = cols * rows, NONE = 65535;
  const square = (x: number, y: number) => Math.min(rows - 1, Math.max(0, Math.floor(y / cell))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / cell)));
  const stands = (l: number, c: number) => floor[l * N + c] > 0, height = (l: number, c: number) => floor[l * N + c] / 10;
  const middle = (c: number): [number, number] => [((c % cols) + .5) * cell, (Math.floor(c / cols) + .5) * cell];
  const nearest = (l: number, x: number, y: number, reach = 12) => { // closest square to stand on
    const c0 = square(x, y); if (stands(l, c0)) return c0;
    let best = -1, d = reach * reach; const i0 = c0 % cols, j0 = Math.floor(c0 / cols), r = Math.ceil(reach / cell);
    for (let j = Math.max(0, j0 - r); j <= Math.min(rows - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(cols - 1, i0 + r); i++) { const c = j * cols + i; if (!stands(l, c)) continue; const e = ((i - i0) ** 2 + (j - j0) ** 2) * cell * cell; if (e < d) { d = e; best = c; } }
    return best;
  };
  function spread(l: number, from: number) { // walking distance, in squares, from one square to all others
    const far = new Uint16Array(N).fill(NONE); if (from < 0) return far;
    const todo = new Int32Array(N); let a = 0, b = 0; todo[b++] = from; far[from] = 0;
    while (a < b) { const c = todo[a++], i = c % cols; for (const [n, ok] of [[c + 1, i < cols - 1], [c - 1, i > 0], [c + cols, c + cols < N], [c - cols, c >= cols]] as [number, boolean][]) if (ok && far[n] === NONE && stands(l, n) && Math.abs(height(l, n) - height(l, c)) < .8) { far[n] = far[c] + 1; todo[b++] = n; } }
    return far;
  }
  const levelOf = (z: number) => (z > 14.5 ? 1 : 0), onStairs = (x: number, y: number, z: number) => z > 7.2 && z < 17.4 && y > 37 && y < 47;
  const spots: Spot[] = Object.entries(info.spots).map(([name, at]) => ({ name, at }));

  // ---------- moving ----------
  const { keys: route } = timeline(), end = route[route.length - 1].s, point = new THREE.Vector3();
  let me: Vec = [...route[0].at], yaw = 0, pitch = 0, target = 0, now = 0, free = false, level = 0, raf = 0, then = 0, visible = true;
  let turn = 0, tilt = 0, turnTo = 0, tiltTo = 0, path: Vec[] = [], tour: { yaw: number; pitch: number } | null = null; // turn and tilt: looking around on top of the tour
  let lead = false, face: [number, number] | null = null; // led to a room: look where you walk, then into the room
  const held = new Set<string>(), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (t: number) => t * t * (3 - 2 * t);
  const aim = (k: { at: Vec; to: Vec }) => ({ yaw: Math.atan2(k.to[0] - k.at[0], k.to[1] - k.at[1]), pitch: Math.atan2(k.to[2] - k.at[2], Math.hypot(k.to[0] - k.at[0], k.to[1] - k.at[1])) });
  function along(s: number) {
    let i = 0; while (i < route.length - 2 && s >= route[i + 1].s) i++;
    const a = route[i], b = route[i + 1], t = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s || 1))), e = .5 * t + .5 * ease(t), A = aim(a), B = aim(b);
    me = [0, 1, 2].map((n) => a.at[n] + (b.at[n] - a.at[n]) * e) as Vec; yaw = A.yaw + wrap(B.yaw - A.yaw) * ease(t); pitch = A.pitch + (B.pitch - A.pitch) * ease(t);
  }
  function walkTo(x: number, y: number) {
    const from = nearest(level, me[0], me[1], 4), to = nearest(level, x, y); if (from < 0 || to < 0) return false;
    const far = spread(level, to); if (far[from] === NONE) return false;
    const cells = [from]; let c = from;
    while (c !== to) { let best = c; for (const n of [c + 1, c - 1, c + cols, c - cols]) if (n >= 0 && n < N && far[n] < far[best]) best = n; if (best === c) break; c = best; cells.push(c); }
    const clear = (a: number, b: number) => { const [x0, y0] = middle(a), [x1, y1] = middle(b), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .12); for (let i = 1; i < n; i++) if (!stands(level, square(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n))) return false; return true; };
    path = []; for (let i = 0; i < cells.length - 1;) { let j = Math.min(cells.length - 1, i + 160); while (j > i + 1 && !clear(cells[i], cells[j])) j = j - i > 12 ? j - 4 : j - 1; const [a, b] = middle(cells[j]); path.push([a, b, height(level, cells[j]) + EYE]); i = j; }
    lead = false; face = null; wake(); return true;
  }
  function roam(dt: number) {
    const f = (held.has("ArrowUp") || held.has("KeyW") ? 1 : 0) - (held.has("ArrowDown") || held.has("KeyS") ? 1 : 0), side = (held.has("KeyD") ? 1 : 0) - (held.has("KeyA") ? 1 : 0), spin = (held.has("ArrowRight") || held.has("KeyE") ? 1 : 0) - (held.has("ArrowLeft") || held.has("KeyQ") ? 1 : 0);
    yaw += spin * dt * 1.5;
    if (f || side) {
      path = []; const v = 5.2 * dt, dx = (Math.sin(yaw) * f + Math.cos(yaw) * side) * v, dy = (Math.cos(yaw) * f - Math.sin(yaw) * side) * v, here = square(me[0], me[1]);
      const ok = (x: number, y: number) => { const c = square(x, y); return stands(level, c) && Math.abs(height(level, c) - (stands(level, here) ? height(level, here) : height(level, c))) < .8; };
      if (ok(me[0] + dx, me[1] + dy)) { me[0] += dx; me[1] += dy; } else if (ok(me[0] + dx, me[1])) me[0] += dx; else if (ok(me[0], me[1] + dy)) me[1] += dy; else if (!stands(level, here)) { const c = nearest(level, me[0], me[1]); if (c >= 0) { const [x, y] = middle(c); me[0] += (x - me[0]) * .2; me[1] += (y - me[1]) * .2; } }
    }
    if (f || side || spin) { lead = false; face = null; }
    if (lead || face) {
      const g = lead && path.length ? path[Math.min(path.length - 1, 1)] : face; if (!path.length) lead = false;
      const d = g ? Math.hypot(g[0] - me[0], g[1] - me[1]) : 0, off = g && d > .6 ? wrap(Math.atan2(g[0] - me[0], g[1] - me[1]) - yaw) : 0; yaw += off * (1 - Math.exp(-dt * 3.2)); if (!path.length && Math.abs(off) < .01) face = null;
    }
    if (path.length) {
      let left = 6.5 * dt; while (path.length && left > 0) { const p = path[0], d = Math.hypot(p[0] - me[0], p[1] - me[1], p[2] - me[2]); if (d <= left) { me = [...p]; path.shift(); left -= d; } else { for (let n = 0; n < 3; n++) me[n] += ((p[n] - me[n]) * left) / d; left = 0; } }
      if (!path.length) { ring.visible = false; level = levelOf(me[2]); }
    } else { const c = square(me[0], me[1]); if (stands(level, c)) me[2] += (height(level, c) + EYE - me[2]) * (1 - Math.exp(-dt * 9)); }
    return !!(f || side || spin || path.length || face);
  }

  // ---------- doors: each one opens as you come near and shuts behind you ----------
  let dark = o.night ? 1 : 0; const stale: THREE.ShaderMaterial[] = [], refresh = () => { const here = PLACES.findIndex(({ box: b }) => me[0] > b[0] && me[0] < b[2] && me[1] > b[1] && me[1] < b[3]), all = [outside, ...inside]; stale.splice(0, stale.length, ...(here < 0 ? all : [inside[here], ...all.filter((m) => m !== inside[here])])); };
  const place = new THREE.Matrix4();
  function swing(dt: number, at: Vec) {
    let moving = false;
    for (const x of doors) {
      const { d } = x, up = at[2] - d.floor, away = Math.hypot(at[0] - d.middle[0], at[1] - d.middle[1]), gate = d.floor < 1, near = gate ? up < 12 : up > -1 && up < 9;
      const home = d.name === "front" && at[2] < 14 && at[1] < 66 && (at[1] > 29.9 || (at[0] > 10.6 && at[1] > 28)); // once inside, the front door stays shut; on foot it opens again right in front of it
      const want = home ? (free && away < 4.4 ? ease(Math.min(1, (4.4 - away) / 1)) : 0) : at[2] > 24 && !gate ? 1 : near ? ease(Math.min(1, Math.max(0, (d.reach[1] - away) / (d.reach[1] - d.reach[0])))) : 0; if (x.open === want) continue;
      const next = x.open < 0 || o.reduced ? want : x.open + (want - x.open) * (1 - Math.exp(-dt * 7)); x.open = Math.abs(want - next) < .002 ? want : next; if (x.open !== want) moving = true;
      const a = d.turn ? d.turn * x.open : d.shut * (1 - x.open), h = d.hinge; x.m.matrix.makeTranslation(h[0] + d.slide * x.open, 0, -h[1]).multiply(place.makeRotationY(a)).multiply(place.makeTranslation(-h[0], 0, h[1])); x.m.matrixWorldNeedsUpdate = true;
    }
    return moving;
  }

  // ---------- drawing ----------
  let wide = 0, tall = 0, told = false, over = false;
  const most = Math.min(devicePixelRatio, touch ? 1.75 : 1.15); let full = most, sharp = most, scale = 1, slow = 0;
  // a very large window is drawn a little softer
  const resize = () => { const w = o.canvas.clientWidth, h = o.canvas.clientHeight; if (!w || !h || (w === wide && h === tall)) return; wide = w; tall = h; full = Math.min(most, Math.sqrt(1.45e6 / (w * h))); sharp = full * scale; gl.setPixelRatio(sharp); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  function frame(t: number) {
    raf = 0; const gap = t - then, dt = Math.min(.08, gap / 1000 || .016); then = t; resize(); let busy = false;
    // a slow computer settles on a softer picture, once or twice, and stays there: switching back and forth would stutter
    if (gap > 22 && gap < 200) slow++; else slow = Math.max(0, slow - .2); if (slow > 20 && scale > .6) { scale -= .2; slow = 0; }
    if (free) busy = roam(dt);
    else { const jump = Math.abs(target - now) > 4; now = o.reduced || jump ? target : now + (target - now) * (1 - Math.exp(-dt * 6)); if (Math.abs(target - now) < .0006) now = target; along(now); busy = now !== target; }
    turn += (turnTo - turn) * (1 - Math.exp(-dt * 14)); tilt += (tiltTo - tilt) * (1 - Math.exp(-dt * 14)); if (Math.abs(turnTo - turn) + Math.abs(tiltTo - tilt) > .0005) busy = true;
    if (swing(dt, me)) busy = true;
    if (common.night.value !== dark) { const v = common.night.value, step = o.reduced ? 1 : dt / 1.1; common.night.value = v < dark ? Math.min(dark, v + step) : Math.max(dark, v - step); busy = true; if (common.night.value === dark) refresh(); } else if (stale.length) { mirror(stale.shift()!); busy = true; }
    const a = yaw + turn, b = Math.min(1.35, Math.max(-1.35, pitch + tilt)); cam.position.copy(world(me)); cam.rotation.set(b, -a, 0, "YXZ");
    const want = full * scale; if (Math.abs(want - sharp) > .01) { sharp = want; gl.setPixelRatio(sharp); }
    const up = ease(Math.min(1, Math.max(0, (me[2] - 26) / 18))); common.cut.value = up ? 9 - 6.6 * up : 99; panes.visible = !up; const fov = wide > tall ? 56 : 70 + 20 * up; if (fov !== cam.fov) { cam.fov = fov; cam.updateProjectionMatrix(); } // the roof goes as the camera rises
    gl.render(scene, cam); if (!told) { told = true; o.onReady(); }
    o.onFrame({ x: me[0], y: me[1], z: me[2], heading: -a, level, labels: !free && now > end - .25 ? rooms.map((r) => { point.copy(world([r.tag?.[0] ?? (r.box[0] + r.box[2]) / 2, r.tag?.[1] ?? (r.box[1] + r.box[3]) / 2, 3])).project(cam); return { x: .5 + point.x / 2, y: .5 - point.y / 2 }; }) : undefined });
    if (busy) wake();
  }
  const wake = () => { if (!raf && !over && visible) raf = requestAnimationFrame(frame); };

  // ---------- hand and keyboard ----------
  let drag: { x: number; y: number; far: number; id: number } | null = null; const ray = new THREE.Raycaster();
  const pick = (e: PointerEvent, solid = false) => { // the floor under the pointer
    const r = o.canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam);
    if (solid) { // a click: see what was really hit, and go to the floor beside it
      const hit = ray.intersectObjects(solids)[0]; if (!hit || hit.distance > 20) return null; const x = hit.point.x / FT, y = -hit.point.z / FT, c = nearest(level, x, y, 5); return c < 0 ? null : middle(c);
    }
    const d = ray.ray.direction, p = ray.ray.origin, ground = (me[2] - EYE) * FT, k = d.y < -.02 ? (ground - p.y) / d.y : -1; return k > 0 && k < 25 ? ([(p.x + d.x * k) / FT, -(p.z + d.z * k) / FT] as [number, number]) : null;
  };
  const down = (e: PointerEvent) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }; if (free || e.pointerType === "mouse") o.canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag) { if (free && e.pointerType === "mouse") { const g = pick(e), c = g ? nearest(level, g[0], g[1], .6) : -1; if (!path.length) { ring.visible = c >= 0; if (c >= 0) { const m = middle(c); ring.position.copy(world([m[0], m[1], height(level, c) + .05])); } wake(); } } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
    lead = false; face = null; const k = ((cam.fov * Math.PI) / 180 / tall) * 1.15; turnTo -= dx * k; if (free || e.pointerType === "mouse") tiltTo = Math.min(1.35 - pitch, Math.max(-1.35 - pitch, tiltTo + dy * k)); wake();
  };
  const up = (e: PointerEvent) => { const d = drag; drag = null; if (!d || d.far > 7 || !free || e.type === "pointercancel") return; const g = pick(e, true); if (g && walkTo(...g)) { const c = nearest(level, ...g), m = middle(c); ring.position.copy(world([m[0], m[1], height(level, c) + .05])); ring.visible = true; } };
  const WALK = /^(Arrow(Up|Down|Left|Right)|Key[WASDQE])$/;
  const key = (e: KeyboardEvent) => { if (!free || e.ctrlKey || e.metaKey || e.altKey || !WALK.test(e.code)) return; if (e.type === "keydown") { held.add(e.code); e.preventDefault(); ring.visible = false; } else held.delete(e.code); wake(); };
  const blur = () => held.clear(), awake = () => wake();
  o.canvas.addEventListener("pointerdown", down); o.canvas.addEventListener("pointermove", move); o.canvas.addEventListener("pointerup", up); o.canvas.addEventListener("pointercancel", up);
  addEventListener("keydown", key); addEventListener("keyup", key); addEventListener("blur", blur); addEventListener("resize", awake); document.addEventListener("visibilitychange", awake);
  along(0); wake();

  const SEEN: Record<string, string> = { "car-porch": "drive", garden: "garden", sitout: "sitout", living: "living", "front-bedroom": "bed", "attached-toilet": "bath", dining: "dining", kitchen: "kitchen", "rear-bedroom": "rear-bed", "common-toilet": "bath2", staircase: "stairs", terrace: "terrace", street: "gate" };
  const UP: Vec[] = [[13.3, 40.4, 6.6], [14.8, 40.4, 7.2], [20.9, 40.4, 12], [22.3, 40.7, 12.3], [22.3, 44.3, 12.3], [20.6, 44.5, 12.6], [14.3, 44.5, 17.6], [13, 44, 17.6], [12.6, 41.5, 17.6]];
  return {
    go(s) { if (s !== target) { target = s; if (!free) turnTo = tiltTo = 0; } wake(); },
    night(on) { dark = on ? 1 : 0; wake(); },
    paint(p) { coat(p); refresh(); wake(); },
    look(on) { visible = on; if (on) wake(); },
    free(on) {
      free = on; held.clear(); path = []; ring.visible = false; if (on) { tour = { yaw, pitch }; yaw = wrap(yaw + turn); pitch = 0; tiltTo = tilt = Math.min(1.3, Math.max(-1.3, tour.pitch + tilt)); turnTo = turn = 0; level = levelOf(me[2]);
        if (me[2] > 24 || onStairs(...me) || me[1] < 0 || nearest(level, me[0], me[1], 3) < 0) { const s = spots.find((k) => k.name === (me[1] < 2 ? "garden" : "stairs"))!; me = [...s.at]; level = 0; } }
      else { now = target; turnTo = turn = tiltTo = tilt = 0; } wake();
    },
    visit(room) {
      const s = spots.find((k) => k.name === SEEN[room]); if (!s) return; const l = levelOf(s.at[2]);
      if (l !== level || !walkTo(s.at[0], s.at[1]) || path.length > 60) { level = l; me = [...s.at]; path = []; }
      const r = rooms.find((k) => k.id === room); face = r ? [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2] : null; lead = true; yaw = wrap(yaw + turn); turnTo = turn = 0; tiltTo = -.12;
      if (!path.length && face) { yaw = Math.atan2(face[0] - me[0], face[1] - me[1]); }
      wake();
    },
    stairs() { const up = level === 0, steps = up ? UP : [...UP].reverse(); if (!walkTo(steps[0][0], steps[0][1])) { me = [...steps[0]]; path = []; } path.push(...steps.map((p) => [...p] as Vec)); lead = true; face = up ? [4, 36] : [5, 41]; tiltTo = -.05; yaw = wrap(yaw + turn); turnTo = turn = 0; wake(); },
    dispose() { over = true; cancelAnimationFrame(raf); removeEventListener("keydown", key); removeEventListener("keyup", key); removeEventListener("blur", blur); removeEventListener("resize", awake); document.removeEventListener("visibilitychange", awake);
      o.canvas.removeEventListener("pointerdown", down); o.canvas.removeEventListener("pointermove", move); o.canvas.removeEventListener("pointerup", up); o.canvas.removeEventListener("pointercancel", up); blocks.forEach((b) => b.dispose()); pane.dispose(); dome.dispose(); skins.forEach((m) => m.dispose()); cubes.forEach((c) => c.dispose()); tex.dispose(); sky.dispose(); stuff.dispose(); shade.depthTexture?.dispose(); shade.dispose(); glass.dispose(); air.dispose(); gl.dispose(); },
  };
}
