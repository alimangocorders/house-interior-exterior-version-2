/** Opens the packed model; the packing is described in model-export/squeeze.py. */
export async function unpack(packed: ArrayBuffer, parts: { verts: number; tris: number }[]): Promise<ArrayBuffer> {
  let raw = packed; const head = new Uint8Array(packed, 0, 2);
  // some hosts hand the file over already unzipped
  if (head[0] === 0x1f && head[1] === 0x8b) raw = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const from = new Uint8Array(raw), out = new ArrayBuffer(raw.byteLength), to = new Uint8Array(out); let at = 0;
  const join = (count: number, size: number) => { // each byte was stored as the change from the one before
    for (let k = 0; k < size; k++) { let b = 0; const src = at + k * count; for (let i = 0, o = at + k; i < count; i++, o += size) { b = (b + from[src + i]) & 255; to[o] = b; } }
    at += count * size;
  };
  for (const { verts, tris } of parts) {
    join(verts, 20); const list = new Uint32Array(out, at, tris * 3); join(tris * 3, 4);
    for (let i = 0, v = 0; i < list.length; i++) { const z = list[i]; v += z & 1 ? -((z + 1) / 2) : z / 2; list[i] = v; }
  }
  to.set(from.subarray(at), at); return out;
}
