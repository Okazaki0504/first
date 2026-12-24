// 断面模型の部品：質感・箱・人物（時刻 t を渡すと、いつでも同じ姿になる）
import * as THREE from 'three';
import * as A from 'anima3d';

export const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const grain = (g, w, h, n, a, r) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,210'},${a * r()})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); } };
const DRAW = {
  soil(g, w, h) { const r = rng(5); g.fillStyle = '#76502f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '58,36,18' : '150,106,66'},${.10 + .22 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 40, 4 + r() * 16, r() * 3, 0, 7); g.fill(); } grain(g, w, h, 5000, .16, r); for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(30,8%,${45 + r() * 25}%)`; g.beginPath(); g.ellipse(24 + r() * (w - 48), 24 + r() * (h - 48), 4 + r() * 9, 3 + r() * 5, r() * 3, 0, 7); g.fill(); } },
  wood(g, w, h) { const r = rng(9); g.fillStyle = '#9a6234'; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${r() < .5 ? '60,30,8' : '220,160,96'},.16)`; g.fillRect(0, k * h / 4, w, h / 4); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(50,24,6,${.05 + .14 * r()})`; g.fillRect(r() * w * .6 - 40, k * h / 4 + r() * h / 4, 80 + r() * w, 1 + r()); } g.fillStyle = 'rgba(30,14,4,.75)'; g.fillRect(0, k * h / 4, w, 3); g.fillRect((k * 0.37 % 1) * w, k * h / 4, 3, h / 4); } },
  concrete(g, w, h) { const r = rng(3); g.fillStyle = '#a9a8a4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${r() < .5 ? '80,80,84' : '225,225,220'},.07)`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 7); g.fill(); } grain(g, w, h, 5000, .16, r); },
  plaster(g, w, h) { const r = rng(4); g.fillStyle = '#e4ddcd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(150,130,100,${.05 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 20 + r() * 60, 0, 0, 7); g.fill(); } grain(g, w, h, 3000, .08, r); },
  stain(g, w, h) { DRAW.plaster(g, w, h); const r = rng(14); g.fillStyle = 'rgba(120,96,60,.25)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(90,64,30,${.05 + .12 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h * .4, 20 + r() * 50, 30 + r() * 80, 0, 0, 7); g.fill(); } },
  tatami(g, w, h) { const r = rng(6); g.fillStyle = '#b7ad5e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(80,76,24,${.10 + .16 * r()})`; g.fillRect(0, y, w, 1); } g.fillStyle = '#25331f'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); },
  carpet(g, w, h) { const r = rng(7); g.fillStyle = '#4d5a70'; g.fillRect(0, 0, w, h); grain(g, w, h, 16000, .22, r); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); },
  marble(g, w, h) { const r = rng(8); g.fillStyle = '#efece6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,116,120,${.08 + .2 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (r() - .3) * 70, y += (r() - .5) * 70); g.stroke(); } g.strokeStyle = 'rgba(90,90,90,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); },
  asphalt(g, w, h) { const r = rng(11); g.fillStyle = '#5c5f66'; g.fillRect(0, 0, w, h); grain(g, w, h, 14000, .3, r); },
  bldg(g, w, h) { const r = rng(17); g.fillStyle = '#b9c4cf'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { g.fillStyle = r() < .14 ? '#f4e3a8' : `hsl(208,${26 + r() * 14}%,${50 + r() * 16}%)`; g.fillRect((x + .16) * w / 6, (y + .22) * h / 8, w / 6 * .68, h / 8 * .56); } },
  grass(g, w, h) { const r = rng(12); g.fillStyle = '#6e8f3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `hsla(${74 + r() * 34},50%,${24 + r() * 26}%,.6)`; g.fillRect(r() * w, r() * h, 2, 4 + r() * 6); } },
};
const cache = {};
/** 質感つきの面。大きさに合わせて模様をくり返す（1くり返し = m メートル） */
export function mat(kind, sx = 2, sy = 2, o = {}) {
  if (typeof kind === 'number') return new THREE.MeshStandardMaterial({ color: kind, roughness: .75, ...o });
  cache[kind] ??= canvasTex(512, 512, DRAW[kind]);
  const t = cache[kind].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: .85, ...o });
}
/** 箱。x,z は中心、y は底。面ごとに模様の大きさを合わせる */
export function box(p, w, h, d, kind, x, y, z, m = 2, o = {}) {
  const f = (a, b) => mat(kind, a / m, b / m, o);
  const ms = typeof kind === 'number' ? mat(kind, 1, 1, o) : [f(d, h), f(d, h), f(w, d), f(w, d), f(w, h), f(w, h)];
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ms); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; p.add(b); return b;
}
export function sign(p, w, h, x, y, z, draw, o = {}) {
  const t = canvasTex(Math.round(w * (o.res || 400)), Math.round(h * (o.res || 400)), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: .8 }));
  m.position.set(x, y + h / 2, z); m.receiveShadow = !o.glow; p.add(m); m.redraw = f => { const c = t.image; f(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; }; return m;
}
export const cyl = (p, r1, r2, h, c, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 20), mat(c, 1, 1, o)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
export function tree(p, x, z, s = 1, y = 0) {
  cyl(p, .08 * s, .13 * s, 1.5 * s, 0x6a4526, x, y, z); const r = rng(Math.round(x * 97 + z * 31) | 1);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry((.42 + .25 * r()) * s, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(.26 + .05 * r(), .45, .22 + .12 * r()), roughness: 1, flatShading: true })); m.position.set(x + (r() - .5) * 1.0 * s, y + (1.6 + r() * .9) * s, z + (r() - .5) * .8 * s); m.castShadow = m.receiveShadow = true; p.add(m); }
}

/** 人物。seg = [{t, clip, x, y, z, ry, speed}] を時刻でなめらかにつなぐ */
export class Actor {
  constructor(parent, opt, seg, extra, vis) {
    this.vis = vis;
    this.rig = A.createHumanoid({ accessories: 'none', ...opt }); parent.add(this.rig.object);
    this.rig.object.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    const lc = A.createLocomotionClips(this.rig), r = this.rig;
    this.speeds = { walk: lc.walkSpeed, run: lc.runSpeed };
    const make = { idle: () => lc.idle, walk: () => lc.walk, run: () => lc.run, climb: () => A.createClimbClip(r), wave: () => A.createWaveClip(r), carry: () => A.createCarryClip(r, 'side'),
      sit: () => A.createPoseClip(r, 'sit'), sitLow: () => A.createPoseClip(r, 'sitLow'), sleep: () => A.createPoseClip(r, 'sleep'), type: () => A.createDeskClip(r, 'type'), read: () => A.createDeskClip(r, 'read'), scroll: () => A.createPhoneClip(r, 'scroll'), phone2: () => A.createPhoneClip(r, 'type') };
    this.mixer = new THREE.AnimationMixer(this.rig.object); this.act = {}; this.seg = seg; this.extra = extra;
    for (const s of seg) for (const c of [].concat(s.clip)) if (!this.act[c]) { const a = this.mixer.clipAction(make[c]()); a.play(); this.act[c] = a; }
  }
  at(t) {
    if (this.vis && !(this.rig.object.visible = t >= this.vis[0] && t < this.vis[1])) return;
    const S = this.seg; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t) i++;
    const s = S[i], n = S[i + 1], o = this.rig.object, F = s.fade ?? .22, k = i ? ease((t - s.t) / F) : 1;
    const w = {}; for (const c in this.act) w[c] = 0;
    const put = (g, v) => { for (const c of [].concat(g.clip)) w[c] += v; };
    put(s, k); if (i) put(S[i - 1], 1 - k);
    const mv = n && s.to ? clamp((t - s.t) / ((s.t1 ?? n.t) - s.t)) : 0, e = s.ease ? ease(mv) : mv, P = s.to ? s.to : s;
    o.position.set(lerp(s.x, P.x ?? s.x, e), lerp(s.y, P.y ?? s.y, s.fall ? e * e : e) + (s.arc || 0) * 4 * e * (1 - e), lerp(s.z, P.z ?? s.z, e));
    let ry = s.ry; if (i) { let d = ry - S[i - 1].ry; d = Math.atan2(Math.sin(d), Math.cos(d)); ry = ry - d * (1 - ease((t - s.t) / .3)); } o.rotation.y = ry;
    for (const c in this.act) { const a = this.act[c]; a.setEffectiveWeight(w[c]); const sp = c === s.clip && s.to && this.speeds[c] ? Math.hypot(s.to.x - s.x, (s.to.z ?? s.z) - s.z) / ((s.t1 ?? n.t) - s.t) / this.speeds[c] : s.rate ?? 1; a.paused = false; a.time = ((t + (s.phase || 0)) * sp) % a.getClip().duration; a.timeScale = 0; }
    // 演技で足した角度が次のコマに残らないよう、動きの計算の前に元へ戻す
    const B = Object.values(this.rig.bones); if (this.keep) B.forEach((b, i) => b.quaternion.copy(this.keep[i]));
    this.mixer.update(0); this.keep = B.map(b => b.quaternion.clone()); if (this.extra) this.extra(this.rig, t);
  }
}
/** ネクタイとえりを胸に付ける（主人公の目印） */
export function tie(rig, color) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: .5 }), W = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 });
  const sh = new THREE.Shape([[-.075, .13], [.075, .13], [0, -.11]].map(p => new THREE.Vector2(...p))); const v = new THREE.Mesh(new THREE.ShapeGeometry(sh), W); g.add(v);
  const ts = new THREE.Shape([[-.022, .12], [.022, .12], [.015, .085], [.034, -.12], [0, -.165], [-.034, -.12], [-.015, .085]].map(p => new THREE.Vector2(...p))); const k = new THREE.Mesh(new THREE.ExtrudeGeometry(ts, { depth: .012, bevelEnabled: false }), m); k.position.z = .004; g.add(k);
  rig.bones.Chest.add(g); return g;
}
export { THREE, A };

// ───── ドット絵を立体のブロックにする
export function voxel(rows, pal, s, depth = 1) {
  const g = new THREE.Group(), by = {}, h = rows.length, w = Math.max(...rows.map(r => r.length));
  rows.forEach((r, y) => [...r].forEach((c, x) => { const k = pal[c]; if (k !== undefined) (by[k] ??= []).push([x - w / 2 + .5, h - y - .5]); }));
  for (const k in by) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, s * depth), new THREE.MeshStandardMaterial({ color: +k, roughness: .6 }), by[k].length), M = new THREE.Matrix4(); by[k].forEach(([x, y], i) => m.setMatrixAt(i, M.makeTranslation(x * s, y * s, 0))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
}
export const loadImg = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('読めない画像 ' + src)); i.src = src; });
export function voxelImg(img, s, depth = 3) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, by = {}, G = new THREE.Group();
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (d[i + 3] > 100) { const k = ((d[i] >> 3 << 3) << 16) | ((d[i + 1] >> 3 << 3) << 8) | (d[i + 2] >> 3 << 3); (by[k] ??= []).push([x - c.width / 2, c.height - y]); } }
  const n = Object.values(by).reduce((a, b) => a + b.length, 0), m = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, s * depth), new THREE.MeshStandardMaterial({ roughness: .7 }), n), M = new THREE.Matrix4(), C = new THREE.Color(); let j = 0;
  for (const k in by) for (const [x, y] of by[k]) { m.setMatrixAt(j, M.makeTranslation(x * s, y * s, 0)); m.setColorAt(j++, C.setHex(+k)); }
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); return G;
}
