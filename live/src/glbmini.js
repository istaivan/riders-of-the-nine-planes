// ============================================================================
// GLBMINI - V1207_MODELS. A glTF-Binary reader for three.js, 120 lines.
//
// The vendored three.js (live/vendor/three.js) ships without GLTFLoader, and
// the house does not vendor what it does not read. This reads the one shape of
// file this game writes: a .glb exported by Unreal's glTF exporter (or any
// conforming GLB) with triangle primitives, POSITION / NORMAL / TEXCOORD_0,
// indices, and a PBR baseColorTexture embedded in the BIN chunk. Node TRS and
// hierarchy are honoured. Anything else (skins, animations, KHR extensions,
// draco) is ignored, never fatal.
//
// Never load-bearing: every failure resolves to null and the caller keeps its
// 2D body.
// ============================================================================

const MAGIC = 0x46546c67;   // 'glTF'
const CHUNK_JSON = 0x4e4f534a, CHUNK_BIN = 0x004e4942;
const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** Split a GLB ArrayBuffer into { json, bin } or null. */
export function parseGLB(buf) {
  if (!buf || buf.byteLength < 20) return null;
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== MAGIC) return null;
  const len = dv.getUint32(8, true);
  let off = 12, json = null, bin = null;
  while (off + 8 <= Math.min(len, buf.byteLength)) {
    const cl = dv.getUint32(off, true), ct = dv.getUint32(off + 4, true);
    const body = buf.slice(off + 8, off + 8 + cl);
    if (ct === CHUNK_JSON) json = JSON.parse(new TextDecoder().decode(body).replace(/[\u0000\s]+$/, ''));   // the chunk is padded to 4 bytes with spaces (or NULs from a lax writer)
    else if (ct === CHUNK_BIN) bin = body;
    off += 8 + cl;
  }
  return json ? { json, bin } : null;
}

function accessor(g, bin, idx) {
  const a = g.accessors[idx]; if (!a) return null;
  const bv = g.bufferViews[a.bufferView];
  const T = COMP[a.componentType], n = SIZE[a.type] || 1;
  const start = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const stride = bv.byteStride || 0;
  if (!stride || stride === n * T.BYTES_PER_ELEMENT) return { array: new T(bin, start, a.count * n), size: n, normalized: !!a.normalized };
  const out = new T(a.count * n);   // interleaved: copy out
  for (let i = 0; i < a.count; i++) { const row = new T(bin, start + i * stride, n); out.set(row, i * n); }
  return { array: out, size: n, normalized: !!a.normalized };
}

/** The baseColor image of material m as a THREE.Texture (from the BIN chunk), or null. */
function textureOf(THREE, g, bin, m, cache) {
  const ti = m && m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture;
  if (!ti) return null;
  const tex = g.textures[ti.index]; if (!tex) return null;
  const im = g.images[tex.source]; if (!im || im.bufferView == null) return null;
  if (cache.has(tex.source)) return cache.get(tex.source);
  const bv = g.bufferViews[im.bufferView];
  const blob = new Blob([new Uint8Array(bin, bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType || 'image/png' });
  const url = URL.createObjectURL(blob);
  const t = new THREE.TextureLoader().load(url, () => URL.revokeObjectURL(url));
  t.flipY = false;   // glTF UVs
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(tex.source, t);
  return t;
}

/**
 * Build a THREE.Group from a parsed GLB. Returns null if nothing drawable.
 * opts.material(m, tex) may supply a material; default MeshStandardMaterial.
 */
export function toGroup(THREE, parsed, opts = {}) {
  if (!THREE || !parsed || !parsed.json || !parsed.bin) return null;
  const g = parsed.json, bin = parsed.bin, texCache = new Map();
  const matOf = (mi) => {
    const m = g.materials && g.materials[mi];
    const tex = textureOf(THREE, g, bin, m, texCache);
    if (opts.material) return opts.material(m, tex);
    const pbr = (m && m.pbrMetallicRoughness) || {};
    const c = pbr.baseColorFactor || [1, 1, 1, 1];
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0], c[1], c[2]), map: tex || null,
      metalness: pbr.metallicFactor != null ? pbr.metallicFactor * 0.5 : 0.1, roughness: pbr.roughnessFactor != null ? pbr.roughnessFactor : 0.8 });
    if (m && m.doubleSided) mat.side = THREE.DoubleSide;
    if (m && m.emissiveFactor) mat.emissive = new THREE.Color(...m.emissiveFactor);
    return mat;
  };
  const meshOf = (mi) => {
    const m = g.meshes[mi]; if (!m) return null;
    const grp = new THREE.Group();
    for (const p of m.primitives || []) {
      if (p.mode != null && p.mode !== 4) continue;
      const pos = p.attributes && p.attributes.POSITION != null ? accessor(g, bin, p.attributes.POSITION) : null;
      if (!pos) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos.array, 3));
      if (p.attributes.NORMAL != null) { const nr = accessor(g, bin, p.attributes.NORMAL); if (nr) geo.setAttribute('normal', new THREE.BufferAttribute(nr.array, 3)); }
      if (p.attributes.TEXCOORD_0 != null) { const uv = accessor(g, bin, p.attributes.TEXCOORD_0); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv.array, 2, uv.normalized)); }
      if (p.indices != null) { const ix = accessor(g, bin, p.indices); if (ix) geo.setIndex(new THREE.BufferAttribute(ix.array, 1)); }
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      grp.add(new THREE.Mesh(geo, matOf(p.material)));
    }
    return grp.children.length ? grp : null;
  };
  const nodeOf = (ni) => {
    const n = g.nodes[ni]; if (!n) return null;
    const o = n.mesh != null ? (meshOf(n.mesh) || new THREE.Group()) : new THREE.Group();
    if (n.matrix) { o.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix)); }
    else {
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
    }
    for (const c of n.children || []) { const ch = nodeOf(c); if (ch) o.add(ch); }
    return o;
  };
  const root = new THREE.Group();
  const scene = g.scenes && g.scenes[g.scene || 0];
  const roots = scene ? scene.nodes : (g.nodes || []).map((_, i) => i);
  for (const ni of roots || []) { const o = nodeOf(ni); if (o) root.add(o); }
  if (!root.children.length && g.meshes) for (let i = 0; i < g.meshes.length; i++) { const m = meshOf(i); if (m) root.add(m); }
  if (!root.children.length) return null;
  // stand it on the ground, feet at y=0, and remember its height
  const box = new THREE.Box3().setFromObject(root);
  root.position.y -= box.min.y;
  root.userData.height = Math.max(1e-3, box.max.y - box.min.y);
  root.userData.width = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  root.userData.triangles = countTriangles(root);
  return root;
}

export function countTriangles(obj) {
  let t = 0;
  obj.traverse((o) => { if (o.isMesh && o.geometry) { const ix = o.geometry.getIndex(); t += ix ? ix.count / 3 : (o.geometry.getAttribute('position').count / 3); } });
  return t | 0;
}

/** Fetch + parse + build. Resolves null on any failure. */
export async function loadGLB(THREE, url, opts = {}) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const parsed = parseGLB(await res.arrayBuffer());
    return parsed ? toGroup(THREE, parsed, opts) : null;
  } catch (_) { return null; }
}

/** V1207_SELFCHECK_SHAPE - the house runner (tools/selfcheck.mjs) wants problems[]; the harness wants the report string. */
export function selfCheck() {
  try { selfCheckReport(); return []; } catch (e) { return [String((e && e.message) || e)]; }
}
export function selfCheckReport() {
  // a GLB header by hand: magic, version 2, one JSON chunk with an empty scene
  const json = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, scenes: [{ nodes: [] }], nodes: [], meshes: [] }));
  const pad = (4 - (json.length % 4)) % 4;
  const buf = new ArrayBuffer(12 + 8 + json.length + pad);
  const dv = new DataView(buf);
  dv.setUint32(0, MAGIC, true); dv.setUint32(4, 2, true); dv.setUint32(8, buf.byteLength, true);
  dv.setUint32(12, json.length + pad, true); dv.setUint32(16, CHUNK_JSON, true);
  new Uint8Array(buf, 20, json.length).set(json);
  for (let i = 0; i < pad; i++) new Uint8Array(buf)[20 + json.length + i] = 0x20;
  const p = parseGLB(buf);
  if (!p || !p.json || p.json.asset.version !== '2.0') throw new Error('glbmini: header');
  if (parseGLB(new ArrayBuffer(8)) !== null) throw new Error('glbmini: junk is null');
  return 'glbmini OK';
}
