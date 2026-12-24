// 骨組み（anima3d）に、丸みのある体を着せる。元の角ばった体はかくす
import * as THREE from 'three';
const M = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
/** 太さの変わる棒（両端が丸い）を v の向きに作る */
function limb(v, r0, r1, m, flat = 1) {
  const L = v.length(), p = [], n = 8;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r1), L + Math.sin(a) * r1)); }
  const g = new THREE.LatheGeometry(p, 18), o = new THREE.Mesh(g, m); o.scale.z = flat;
  const q = new THREE.Group(); q.add(o); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); return q;
}
/** 断面がだ円の胴。[[高さ, 横半径, 奥行き半径], …] */
function torso(rows, m) {
  const N = 28, pos = [], idx = [];
  rows.forEach(([y, a, b]) => { for (let i = 0; i < N; i++) { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), e = .78; pos.push(Math.sign(c) * Math.abs(c) ** e * a, y, Math.sign(s) * Math.abs(s) ** e * b); } });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); m.side = THREE.DoubleSide; return new THREE.Mesh(g, m);
}
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };

export function dress(rig, { skin = 0xeebd97, hair = 0x2a1c14, top = 0x2b3f6e, bottom = 0x26365c, boots = 0x1d1512, tie, shirt = 0xffffff, bald, mustache, belly = 0, brow = 0, mouth = 0, skirt } = {}) {
  rig.mesh.layers.disableAll(); // 骨は mesh の子なので visible では消さない
  const B = rig.bones, h = rig.height / 1.75, S = M(skin, .6), T = M(top), P = M(bottom), H = M(hair, .9), K = M(boots, .45), W = M(shirt), D = M(0x1a1210, .4);
  const child = n => B[n].children.find(c => c.isBone).position;
  for (const s of ['Left', 'Right']) {
    B[s + 'Arm'].add(limb(child(s + 'Arm'), .063 * h, .05 * h, T)); B[s + 'ForeArm'].add(limb(child(s + 'ForeArm').clone().multiplyScalar(.93), .051 * h, .04 * h, T));
    const d = Math.sign(child(s + 'ForeArm').x), hand = new THREE.Group(); hand.add(limb(new THREE.Vector3(d * .05 * h, 0, 0), .03 * h, .036 * h, S, .75), limb(new THREE.Vector3(d * .035 * h, 0, .045 * h), .014 * h, .012 * h, S)); B[s + 'Hand'].add(hand);
    B[s + 'UpLeg'].add(limb(child(s + 'UpLeg'), .088 * h, .064 * h, P)); B[s + 'Leg'].add(limb(child(s + 'Leg').clone().multiplyScalar(.94), .064 * h, .052 * h, P));
    const f = limb(new THREE.Vector3(0, -.006 * h, .13 * h), .046 * h, .04 * h, K, 1); f.position.set(0, -rig.bones[s + 'Foot'].position.y * 0 - .035 * h, -.02 * h); f.scale.y = .85; B[s + 'Foot'].add(f);
    const sh = B[s + 'Arm'].position; B[s + 'Shoulder'].add(ball(.066 * h, T, sh.x * .96, sh.y - .012 * h, sh.z, 1.05, .9, 1));
  }
  const sp = B.Spine.position.y, ch = B.Chest.position.y, nk = B.Neck.position.y, sw = Math.abs(B.LeftShoulder.position.x + B.LeftArm.position.x);
  const b = belly;
  B.Hips.add(torso([[-.10 * h, .0, 0], [-.10 * h, .135 * h, .10 * h], [0, .158 * h, (.112 + b * .6) * h], [sp + .05 * h, .150 * h, (.108 + b) * h]], P));
  B.Spine.add(torso([[-.09 * h, .168 * h, (.121 + b * .7) * h], [ch * .5, .154 * h, (.114 + b) * h], [ch + .08 * h, .172 * h, (.12 + b * .5) * h]], T));
  const C = torso([[-.05 * h, .160 * h, (.116 + b * .8) * h], [nk * .40, sw * 1.0, .128 * h], [nk * .74, sw * 1.03, .112 * h], [nk * .90, sw * .80, .09 * h], [nk * .98, sw * .44, .07 * h], [nk + .012 * h, .055 * h, .055 * h]], T); B.Chest.add(C);
  // えりとネクタイ
  const zf = .142 * h, tri = (pts, z, m) => { const o = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * h, p[1] * h)))), m); m.side = THREE.DoubleSide; o.position.z = z; o.rotation.x = -.16; return o; };
  if (tie !== undefined) { const y0 = nk / h; B.Chest.add(tri([[-.062, y0 - .02], [.062, y0 - .02], [0, y0 - .24]], zf + .004, W)); const t = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-.018, y0 - .03], [.018, y0 - .03], [.012, y0 - .06], [.029, y0 - .22], [0, y0 - .26], [-.029, y0 - .22], [-.012, y0 - .06]].map(p => new THREE.Vector2(p[0] * h, p[1] * h))), { depth: .012, bevelEnabled: false }), M(tie, .45)); t.position.z = zf + .008; t.rotation.x = -.16; B.Chest.add(t); }
  B.Neck.add(limb(B.Head.position.clone(), .052 * h, .05 * h, S));
  // 頭
  const g = new THREE.Group(); g.position.y = .13 * h; g.scale.setScalar(1.16); B.Head.add(g);
  g.add(ball(.112 * h, S, 0, 0, 0, .9, 1.12, .98), ball(.075 * h, S, 0, -.062 * h, .022 * h, .95, .85, .95), ball(.017 * h, S, 0, -.012 * h, .112 * h, .85, 1.25, 1));
  for (const s of [-1, 1]) { g.add(ball(.024 * h, S, s * .101 * h, -.008 * h, 0, .5, 1, .8), ball(.0165 * h, M(0xffffff, .3), s * .038 * h, .014 * h, .094 * h, 1, .95, .6), ball(.0105 * h, D, s * .037 * h, .012 * h, .104 * h, 1, 1.1, .5)); const e = limb(new THREE.Vector3(.036 * h, 0, 0), .0055 * h, .0055 * h, H); e.position.set(s * .038 * h - .018 * h, .046 * h, .101 * h); const q = new THREE.Group(); q.position.set(s * .038 * h, .046 * h, .101 * h); e.position.set(-.018 * h, 0, 0); q.rotation.z = s * -brow; q.add(e); g.add(q); }
  const mo = new THREE.Mesh(new THREE.TorusGeometry(.024 * h, .0038 * h, 8, 16, Math.PI * .7), M(0x9a4a3c)); mo.position.set(0, (-.052 + mouth * .022) * h, .098 * h); mo.rotation.z = Math.PI * (1.15) + (mouth < 0 ? Math.PI : 0); if (mouth < 0) mo.position.y = -.078 * h; g.add(mo);
  if (bald) { for (const s of [-1, 1]) g.add(ball(.05 * h, H, s * .082 * h, .0, -.035 * h, .5, 1, 1.1)); g.add(ball(.09 * h, H, 0, -.02 * h, -.05 * h, 1, .7, .7)); }
  else { const cap = new THREE.Mesh(new THREE.SphereGeometry(.12 * h, 26, 16, 0, 7, 0, 1.45), H); cap.scale.set(.93, 1.14, 1.0); cap.rotation.x = -.34; cap.position.set(0, .006 * h, -.006 * h); g.add(cap); for (let i = 0; i < 5; i++) { const f = ball(.034 * h, H, (-.062 + i * .03) * h, (.092 - Math.abs(i - 1) * .006) * h, .078 * h, 1.1, .62, .8); f.rotation.z = -.5 + i * .16; g.add(f); } }
  if (mustache) g.add(ball(.026 * h, H, .017 * h, -.036 * h, .104 * h, 1, .38, .5), ball(.026 * h, H, -.017 * h, -.036 * h, .104 * h, 1, .38, .5));
  if (skirt) B.Hips.add(torso([[.06 * h, .15 * h, .115 * h], [-.12 * h, .19 * h, .16 * h], [-.40 * h, .20 * h, .18 * h]], P));
  rig.object.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); rig.face = g; return rig;
}
