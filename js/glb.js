// Lector de archivos .glb exportados por Blender: mallas, esqueleto y animaciones.
const TY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export function parseGLB(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8;
  const acc = i => {
    const a = J.accessors[i], b = J.bufferViews[a.bufferView], n = N[a.type], T = TY[a.componentType], off = bin + (b.byteOffset || 0) + (a.byteOffset || 0), st = b.byteStride;
    if (!st || st === n * T.BYTES_PER_ELEMENT) return { d: new T(buf.slice(off, off + a.count * n * T.BYTES_PER_ELEMENT)), n, c: a.count, norm: !!a.normalized };
    const d = new T(a.count * n); for (let k = 0; k < a.count; k++) d.set(new T(buf.slice(off + k * st, off + k * st + n * T.BYTES_PER_ELEMENT)), k * n); return { d, n, c: a.count, norm: !!a.normalized };
  };
  const flo = a => { if (a.d instanceof Float32Array) return a.d; const sg = a.d instanceof Int8Array || a.d instanceof Int16Array, m = a.norm ? 1 / (2 ** (8 * a.d.BYTES_PER_ELEMENT - (sg ? 1 : 0)) - 1) : 1; return Float32Array.from(a.d, v => v * m); };
  const meshes = [];
  J.nodes.forEach(nd => {
    if (nd.mesh === undefined) return;
    for (const p of J.meshes[nd.mesh].primitives) {
      const A = p.attributes, g = { name: J.materials?.[p.material]?.name || nd.name, node: nd.name, pos: flo(acc(A.POSITION)), nor: flo(acc(A.NORMAL)), idx: acc(p.indices).d };
      if (A.TEXCOORD_0 !== undefined) g.uv = flo(acc(A.TEXCOORD_0));
      if (A.COLOR_0 !== undefined) { const c = acc(A.COLOR_0), f = flo(c); if (c.n === 4) g.col = f; else { g.col = new Float32Array(c.c * 4); for (let i = 0; i < c.c; i++) g.col.set([f[i * 3], f[i * 3 + 1], f[i * 3 + 2], 1], i * 4); } }
      if (A.JOINTS_0 !== undefined) { g.joi = Uint8Array.from(acc(A.JOINTS_0).d); g.wei = flo(acc(A.WEIGHTS_0)); }
      if (nd.translation) for (let i = 0; i < g.pos.length; i += 3) for (let k = 0; k < 3; k++) g.pos[i + k] += nd.translation[k];
      meshes.push(g);
    }
  });
  let skin = null;
  if (J.skins) {
    const s = J.skins[0], js = s.joints, par = new Int16Array(js.length).fill(-1), ix = new Map(js.map((n, i) => [n, i])); J.nodes.forEach((n, i) => (n.children || []).forEach(c => { if (ix.has(c) && ix.has(i)) par[ix.get(c)] = ix.get(i); }));
    const order = [], seen = new Set(); const visit = i => { if (seen.has(i)) return; if (par[i] >= 0) visit(par[i]); seen.add(i); order.push(i); }; js.forEach((_, i) => visit(i));
    skin = { names: js.map(n => J.nodes[n].name), par, order, ibm: flo(acc(s.inverseBindMatrices)), t: js.map(n => J.nodes[n].translation || [0, 0, 0]), r: js.map(n => J.nodes[n].rotation || [0, 0, 0, 1]) };
  }
  const anims = (J.animations || []).map(a => ({ name: a.name, ch: a.channels.map(c => { const s = a.samplers[c.sampler]; return { node: J.nodes[c.target.node].name, path: c.target.path, t: acc(s.input).d, v: flo(acc(s.output)), step: s.interpolation === 'STEP' }; }) }));
  return { meshes, skin, anims };
}
