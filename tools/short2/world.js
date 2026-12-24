// 「湾岸タワマンの買い方」の世界。カメラは1回も切り替わらず、主人公を追い続ける
import { THREE, Actor, box, sign, cyl, tree, mat, canvasTex, rng, clamp, ease, lerp } from './kit.js';
import { dress } from './body.js';
await document.fonts.load('40px MP'); await document.fonts.load('40px Dot');
const W = +(new URLSearchParams(location.search).get('w') || 1080), H = Math.round(W * 16 / 9), ss = +(new URLSearchParams(location.search).get('ss') || 1);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(ss); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; document.body.append(R.domElement);
const S = new THREE.Scene(), G = new THREE.Group(); S.add(G);
// 空
S.background = canvasTex(1024, 1024, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3f78c0'); q.addColorStop(.62, '#a9cdeb'); q.addColorStop(1, '#e8f0f2'); g.fillStyle = q; g.fillRect(0, 0, w, h); const r = rng(21); for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (.12 + r() * .5), s = 40 + r() * 80; for (let k = 0; k < 26; k++) { const a = g.createRadialGradient(0, 0, 0, 0, 0, s * .7); a.addColorStop(0, 'rgba(255,255,255,.22)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(x + (r() - .5) * s * 3.6, y + (r() - .5) * s * .8); g.fillStyle = a; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); } } });
S.fog = new THREE.Fog(0xbdd6ea, 26, 90);
S.add(new THREE.HemisphereLight(0xdfeeff, 0x8a6a4a, 1.25));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -9, near: 1, far: 50 }); S.add(sun, sun.target);
const lamp = (x, y, z, c, i, d = 7) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); G.add(l); return l; };
const txt = (g, s, x, y, px, c, f = 'MP', al = 'center') => { g.font = `${px}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };

// ───── 地面（断面）。z=0 が切り口
const D = 6;
const soil = (x0, x1, y0, y1) => box(G, x1 - x0, y1 - y0, D, 'soil', (x0 + x1) / 2, y0, -D / 2, 4);
soil(-30, 2.2, -16, -.12); soil(6.9, 40, -16, -.12); soil(2.2, 6.9, -16, -3.35);
box(G, 32.2, .12, D, 'asphalt', -13.9, -.12, -D / 2, 3); box(G, 30, .12, D, 'asphalt', 25, -.12, -D / 2, 3);
box(G, 120, .1, 60, 'grass', 0, -.2, -D - 30, 4);
const rr = rng(77); for (let i = 0; i < 46; i++) { const w = 3 + rr() * 5, h = 5 + rr() * 24, x = -62 + i * 2.8 + rr() * 2; const b = box(G, w, h, 4, 'bldg', x, 0, -26 - rr() * 20, 7); b.castShadow = false; }

// ───── タワマン（1〜8階の断面）
const TX = -8.6, TW = 7.6, FH = 3.2;
for (let f = 0; f < 9; f++) {
  const y = f * FH; box(G, TW, .28, D, 'concrete', TX, y - .28 + (f ? 0 : .28), -D / 2); if (f === 8) break;
  box(G, TW, FH, .2, f ? 'plaster' : 'marble', TX, y, -D + .1);
  for (const s of [-1, 1]) box(G, .22, FH, D, 'concrete', TX + s * (TW / 2 - .11), y, -D / 2);
  sign(G, 4.6, 1.9, TX + (f % 2 ? .9 : -.6), y + .75, -D + .22, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a9bdc'); q.addColorStop(.6, '#d6ecfa'); q.addColorStop(.61, '#2f7fb0'); q.addColorStop(1, '#8fd0e8'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f4'; for (const x of [0, .33, .66, .985]) g.fillRect(x * w, 0, w * .015, h); }, { glow: true, res: 120 });
  lamp(TX, y + 2.7, -2.2, 0xffe2b0, 9, 8); cyl(G, .28, .34, .14, 0xfff3d0, TX, y + FH - .44, -2.2, { emissive: 0xffe0a0, emissiveIntensity: 1.2 });
  if (f) { // 部屋：ソファ・テーブル・ワイン・植木
    const m = f % 2 ? 1 : -1, c = [0x8c3f3a, 0x2f5a5a, 0x6a5a8c, 0xb08a4a][f % 4];
    box(G, TW - .44, .04, D - .2, f % 2 ? 'wood' : 'marble', TX, y, -D / 2, 1.6);
    box(G, 2.1, .42, .9, c, TX - m * 1.2, y + .04, -2.6); box(G, 2.1, .55, .22, c, TX - m * 1.2, y + .44, -2.98); box(G, .24, .66, .9, c, TX - m * 1.2 - 1.05, y + .04, -2.6); box(G, .24, .66, .9, c, TX - m * 1.2 + 1.05, y + .04, -2.6);
    box(G, 1.1, .06, .6, 0x3a2a20, TX - m * 1.2, y + .42, -1.35); box(G, .8, .38, .3, 0x2a1e18, TX - m * 1.2, y + .04, -1.35); cyl(G, .045, .05, .26, 0x4a1020, TX - m * 1.0, y + .48, -1.35);
    cyl(G, .2, .15, .4, 0xf0f0f0, TX + m * 2.9, y + .04, -2.4); tree(G, TX + m * 2.9, -2.4, .5, y + .35);
    sign(G, 1.0, .75, TX + m * 3.0, y + 1.5, -D + .24, (g, w, h) => { g.fillStyle = '#d8b04a'; g.fillRect(0, 0, w, h); g.fillStyle = ['#24406a', '#7a2e3a', '#2e5a3a'][f % 3]; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#f0d890'; g.beginPath(); g.arc(w / 2, h / 2, h * .22, 0, 7); g.fill(); }, { res: 200 });
  }
}
// 1階ロビーと「販売中」の看板
box(G, 2.2, 1.05, .7, 0x3a2f2a, TX - .8, 0, -3.4); box(G, 2.3, .07, .8, 'marble', TX - .8, 1.05, -3.4);
const price = sign(G, 1.75, 2.5, -3.2, .55, -2.1, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h * .24); txt(g, '販売中', w / 2, h * .125, w * .24, '#fff'); txt(g, '都心のマンション', w / 2, h * .34, w * .11, '#222'); txt(g, '2億円', w / 2, h * .55, w * .33, '#b3202c'); txt(g, '（税込）', w / 2, h * .73, w * .10, '#444'); txt(g, '即入居OK', w / 2, h * .88, w * .14, '#24406a'); });
box(G, 1.87, 2.62, .06, 0x5a4a3a, -3.2, .49, -2.15); for (const s of [-1, 1]) box(G, .08, .6, .08, 0x5a4a3a, -3.2 + s * .7, 0, -2.15);
tree(G, -1.6, -4.4, 1.15); tree(G, -4.1, -4.9, 1.0); tree(G, 13.2, -3, 1.2);
cyl(G, .05, .07, 4.2, 0x444a52, -.7, 0, -4.6); box(G, .7, .1, .16, 0x444a52, -.45, 4.15, -4.6);

// ───── 会社（1階の断面）と床下の自分の部屋
const OX0 = .6, OX1 = 11.2, OH = 3.3, OM = (OX0 + OX1) / 2, OW = OX1 - OX0, HX0 = 3.55, HX1 = 4.65;
box(G, HX0 - OX0, .2, D, 'carpet', (OX0 + HX0) / 2, -.1, -D / 2, 1.2); box(G, OX1 - HX1, .2, D, 'carpet', (OX1 + HX1) / 2, -.1, -D / 2, 1.2); box(G, HX1 - HX0, .2, D - 2.3, 'carpet', (HX0 + HX1) / 2, -.1, -D + (D - 2.3) / 2, 1.2);
box(G, OW, OH, .2, 'plaster', OM, .1, -D + .1, 3); box(G, OW + .3, .35, D, 'concrete', OM, OH + .1, -D / 2); box(G, .2, OH, D, 'concrete', OX1, .1, -D / 2);
box(G, .2, OH - 2.35, D, 'concrete', OX0, 2.45, -D / 2); box(G, .2, 2.4, D - 3.2, 'concrete', OX0, .1, -D + (D - 3.2) / 2);
for (let i = 0; i < 2; i++) { box(G, OW + .3, OH, .2, 'plaster', OM, OH * (i + 1) + .45, -D + .1, 3); box(G, OW + .3, .3, D, 'concrete', OM, OH * (i + 2) + .45, -D / 2); for (const x of [OX0, OX1]) box(G, .2, OH, D, 'concrete', x, OH * (i + 1) + .45, -D / 2); for (let k = 0; k < 4; k++) { box(G, 1.3, .06, .7, 0xcfc6b4, 2 + k * 2.4, OH * (i + 1) + 1.15, -2.6); box(G, .06, .7, .6, 0x8a8a8a, 1.5 + k * 2.4, OH * (i + 1) + .45, -2.6); box(G, .06, .7, .6, 0x8a8a8a, 2.5 + k * 2.4, OH * (i + 1) + .45, -2.6); box(G, .7, .42, .04, 0x20242c, 2 + k * 2.4, OH * (i + 1) + 1.3, -2.7); } lamp(4, OH * (i + 1) + 3, -2, 0xfff4e0, 6, 9); }
for (const x of [2.4, 5.6, 8.6]) { box(G, 1.6, .07, .3, 0xffffff, x, OH - .02, -2.2, 1, { emissive: 0xffffff, emissiveIntensity: 1.3 }); lamp(x, OH - .5, -2.0, 0xfff2dc, 7, 7); }
sign(G, 2.0, 1.2, 1.95, 1.35, -D + .22, (g, w, h) => { g.fillStyle = '#7fb4e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#dcebf5'; for (let y = 0; y < h; y += 18) g.fillRect(0, y, w, 9); }, { glow: true, res: 120 });
for (let k = 0; k < 2; k++) { box(G, .75, 1.7, .45, 0x8d959c, 5.45 + k * .8, .1, -5.4); for (let j = 0; j < 4; j++) box(G, .62, .05, .02, 0x5a6268, 5.45 + k * .8, .4 + j * .4, -5.16); }
// 上司の机と、壁の「タワマン貯金」
const BX = 8.9; box(G, 1.0, .07, 1.7, 0x6a4226, BX - .95, .78, -2.5); box(G, .9, .7, .08, 0x523018, BX - .95, .1, -1.72); box(G, .9, .7, .08, 0x523018, BX - .95, .1, -3.28);
box(G, .06, .4, .62, 0x20242c, BX - 1.18, 1.0, -2.9); box(G, .16, .16, .1, 0x20242c, BX - 1.18, .85, -2.9); cyl(G, .05, .045, .11, 0xffffff, BX - .7, .85, -2.0); box(G, .3, .1, .22, 0xe8e4d8, BX - .85, .85, -2.35);
cyl(G, .28, .28, .06, 0x222222, BX, .12, -2.5); cyl(G, .04, .04, .36, 0x555555, BX, .16, -2.5); box(G, .5, .1, .5, 0x2a2a30, BX, .47, -2.5); box(G, .1, .8, .5, 0x2a2a30, BX + .3, .55, -2.5);
const chart = sign(G, 2.35, 1.95, BX - .35, 1.42, -D + .24, (g, w, h) => { g.fillStyle = '#fffdf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a4226'; g.lineWidth = 22; g.strokeRect(0, 0, w, h); txt(g, '部長の夢', w * .5, h * .14, h * .12, '#444'); txt(g, 'タワマン貯金', w * .5, h * .30, h * .165, '#24406a'); g.fillStyle = '#dcd6c4'; g.fillRect(w * .10, h * .45, w * .80, h * .14); g.fillStyle = '#d23b3b'; g.fillRect(w * .10, h * .45, w * .024, h * .14); txt(g, 'あと1億9,400万円', w * .5, h * .74, h * .118, '#d23b3b'); txt(g, '（22年目）', w * .5, h * .89, h * .09, '#666'); });
// 床下の部屋
const RY = -3.2, RX0 = 2.3, RX1 = 6.8, RM = (RX0 + RX1) / 2;
box(G, RX1 - RX0, .16, D, 'tatami', RM, RY - .16, -D / 2, 1.8); box(G, RX1 - RX0, 2.95, .2, 'stain', RM, RY, -D + 1.6, 3); for (const x of [RX0 - .02, RX1 + .02]) box(G, .16, 3.0, D, 'wood', x, RY, -D / 2);
box(G, HX0 - RX0, .14, D, 'wood', (RX0 + HX0) / 2, -.26, -D / 2); box(G, RX1 - HX1, .14, D, 'wood', (RX1 + HX1) / 2, -.26, -D / 2);
const bulb = lamp(4.75, -.85, -1.5, 0xffc98a, 12, 7); cyl(G, .01, .01, .45, 0x222222, 3.1, -.75, -1.9); cyl(G, .07, .07, .14, 0xfff0c0, 3.1, -.88, -1.9, { emissive: 0xffd890, emissiveIntensity: 2 });
for (const s of [-1, 1]) box(G, .06, 4.3, .06, 'wood', 4.1 + s * .23, RY, -1.42, 1); for (let i = 0; i < 14; i++) box(G, .46, .045, .045, 'wood', 4.1, RY + .2 + i * .3, -1.42, 1);
box(G, 1.05, .05, .62, 0x7a4a28, 5.75, RY + .34, -1.35); for (const a of [-1, 1]) for (const b of [-1, 1]) box(G, .05, .34, .05, 0x5a341a, 5.75 + a * .45, RY, -1.35 + b * .25);
box(G, .6, .22, 1.6, 0xd8dce6, 2.75, RY, -2.3); box(G, .6, .1, .4, 0xffffff, 2.75, RY + .2, -2.9); cyl(G, .1, .08, .13, 0xe04030, 5.4, RY + .39, -1.4); cyl(G, .1, .08, .13, 0xe04030, 6.55, RY, -2.6); cyl(G, .1, .08, .13, 0xf0f0f0, 6.35, RY, -2.9);
box(G, .46, .31, .46, 0xb98a54, 4.84, RY, -1.38); box(G, .47, .02, .1, 0xd9b27a, 4.84, RY + .302, -1.38);
// 壁の大きな画面（検索の結果）
const scr = sign(G, 2.15, 1.75, 5.62, RY + .98, -2.6, (g, w, h) => { g.fillStyle = '#101418'; g.fillRect(0, 0, w, h); }, { glow: true, res: 420 });
box(G, 2.27, 1.87, .1, 0x14161a, 5.62, RY + .92, -2.67); const sl = lamp(5.6, RY + 1.5, -1.9, 0xa8c8ff, 0, 5);
const Q = '年収の高い資格', T = { room: 6.517, type: 7.9, search: 9.6 }; let lastKey = '';
function screen(t) {
  const n = Math.floor(clamp((t - T.type) / 1.15) * Q.length + .001), k = clamp((t - T.search) / .35), key = n + '|' + k.toFixed(2) + (n < Q.length ? Math.floor(t * 4) % 2 : 0); if (key === lastKey) return; lastKey = key;
  scr.redraw((g, w, h) => {
    g.fillStyle = '#f3f6fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5dbe6'; g.fillRect(0, 0, w, h * .07); ['#ff6058', '#ffbd2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(24 + i * 30, h * .035, 9, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.strokeStyle = '#4a7bd0'; g.lineWidth = 6; g.beginPath(); g.roundRect(w * .05, h * .12, w * .9, h * .16, 50); g.fill(); g.stroke(); txt(g, Q.slice(0, n) + (n < Q.length && Math.floor(t * 4) % 2 ? '|' : ''), w * .10, h * .205, h * .095, '#222', 'MP', 'left');
    if (t > T.search - .25) { g.save(); g.globalAlpha = clamp((t - T.search + .25) / .2); g.fillStyle = '#1c2a52'; const s = .92 + .08 * ease(k); g.translate(w / 2, h * .63); g.scale(s, s); g.beginPath(); g.roundRect(-w * .45, -h * .28, w * .9, h * .56, 26); g.fill(); g.strokeStyle = '#f5c44e'; g.lineWidth = 9; g.stroke(); txt(g, '見つかりました', 0, -h * .165, h * .075, '#aab2d7'); txt(g, '中小企業', 0, -h * .015, h * .155, '#fff'); txt(g, '診断士', 0, h * .165, h * .185, '#f5c44e'); g.restore(); }
  });
}

// ───── 人物
const cast = [], add = (o, look, seg, ex) => { const a = new Actor(G, { height: 1.75, bodyType: 'masculine', ...o }, seg, ex); dress(a.rig, look); cast.push(a); return a; };
const E = Math.PI / 2, bow = (rig, k) => { rig.bones.Spine.rotation.x += .55 * k; rig.bones.Chest.rotation.x += .45 * k; rig.bones.Head.rotation.x += .2 * k; };
const hero = add({ seed: 7 }, { tie: 0xd02a2a }, [
  { t: 0, clip: 'idle', x: -1.75, y: 0, z: -1.5, ry: -2.2 },
  { t: 1.75, clip: 'run', x: -1.75, y: 0, z: -1.5, ry: E, to: { x: 6.75, z: -2.3 }, t1: 3.75 },
  { t: 3.75, clip: 'idle', x: 6.75, y: .1, z: -2.3, ry: E },
  { t: 6.35, clip: 'run', x: 6.75, y: .1, z: -2.3, ry: -E, to: { x: 4.1, z: -1.15 }, t1: 7.05 },
  { t: 7.05, clip: 'climb', x: 4.1, y: .1, z: -1.15, ry: Math.PI, to: { y: RY }, t1: 7.85, rate: 2.2, fade: .1 },
  { t: 7.85, clip: 'run', x: 4.1, y: RY, z: -1.15, ry: E, to: { x: 4.85, z: -1.35 }, t1: 8.12, fade: .12 },
  { t: 8.12, clip: 'sitLow', x: 4.85, y: RY, z: -1.35, ry: E - .25, fade: .25 },
], (rig, t) => {
  if (t < 1.9) { const k = 1 - ease((t - 1.6) / .25); rig.bones.Neck.rotation.x -= .28 * k; rig.bones.Head.rotation.x -= .42 * k; rig.bones.LeftArm.rotation.z += 0; }
  bow(rig, ease((t - 3.8) / .3) * (1 - ease((t - 4.95) / .3)));
  if (t > 9.75) { const k = ease((t - 9.75) / .22); rig.bones.Head.rotation.x -= .25 * k; for (const [s, d] of [['Left', 1], ['Right', -1]]) { rig.bones[s + 'Arm'].rotation.z = lerp(rig.bones[s + 'Arm'].rotation.z, d * 1.0, k); rig.bones[s + 'ForeArm'].rotation.z = lerp(rig.bones[s + 'ForeArm'].rotation.z, d * .5, k); } }
});
add({ seed: 11, height: 1.7 }, { top: 0x6a6a70, bottom: 0x44444c, hair: 0x77706a, tie: 0x2f6a4a, bald: true, mustache: true, belly: .05, brow: .32, mouth: -1 }, [{ t: 0, clip: 'sit', x: BX, y: .1, z: -2.5, ry: -E + .35 }], (rig, t) => {
  const k = ease((t - 5.0) / .35); rig.bones.Head.rotation.y += .55 * k * (1 - 0) ; const d = ease((t - 5.5) / .5); rig.bones.Chest.rotation.x += .28 * d; rig.bones.Head.rotation.x += .42 * d; if (t > 4.2 && t < 5) rig.bones.Head.rotation.y += .22 * Math.sin((t - 4.2) * 16);
});
const rich = (seed, look, x, f, z, clip = 'idle', ry = 0) => add({ seed, height: 1.66 + (seed % 5) * .03 }, look, [{ t: 0, clip, x, y: f * FH + .04, z, ry, phase: seed * .37 }]);
rich(21, { top: 0x7a1f35, bottom: 0x7a1f35, hair: 0x3a2214, skirt: true, brow: -.1 }, TX + 1.2, 1, -2.0, 'idle', .5); rich(22, { top: 0xe9e3d2, bottom: 0x4a4a52, hair: 0x6a5a4a, tie: 0xb08a2a }, TX + .3, 1, -2.1, 'idle', .9);
rich(23, { top: 0x26262c, bottom: 0x26262c, tie: 0xe0c050, hair: 0x9a9a9a }, TX + 1.2, 2, -2.55, 'sit', .2); rich(24, { top: 0x3a6a5a, bottom: 0xd8d0c0, hair: 0x1a1410, skirt: true }, TX + 2.6, 2, -1.6, 'idle', -.7);
rich(25, { top: 0xffffff, bottom: 0x2a3a5a, hair: 0x4a3020 }, TX - 1.2, 3, -2.55, 'sit', .1);
const gl = (a, s) => { const g = new THREE.Group(); cyl(g, .035, .02, .07, 0x8a1c30, 0, .05, 0); cyl(g, .006, .006, .05, 0xdddddd, 0, 0, 0); a.rig.bones[s + 'Hand'].add(g); g.position.set(s === 'Left' ? .06 : -.06, .02, .03); };
// 会社の同僚
add({ seed: 31 }, { top: 0xe8e8ee, bottom: 0x3a3a44, hair: 0x201812 }, [{ t: 0, clip: 'type', x: 2.0, y: .1, z: -3.9, ry: .4 }]);
box(G, 1.4, .06, .7, 0xcfc6b4, 2.2, .82, -3.3); for (const s of [-.6, .6]) box(G, .06, .72, .6, 0x8a8a8a, 2.2 + s, .1, -3.3); box(G, .55, .36, .04, 0x20242c, 2.35, .98, -3.35);

// ───── カメラ：[秒, 見る点x, y, 距離, 上からの角度の高さ]
const K = [[0, -4.9, 5.6, 16.5, .6], [.9, -3.5, 3.0, 11.0, .5], [1.7, -2.45, 1.75, 7.6, .35], [2.5, .8, 1.6, 8.0, .45], [3.7, 7.1, 1.45, 7.2, .35], [4.8, 7.6, 1.5, 6.4, .25], [5.7, 8.35, 1.95, 5.5, .1], [6.35, 8.0, 1.8, 5.9, .2], [7.0, 5.0, .9, 7.6, .5], [7.9, 4.75, -1.75, 7.0, .4], [8.6, 5.1, -2.15, 5.7, .25], [9.6, 5.3, -2.1, 5.2, .15], [12, 5.45, -2.05, 4.7, .1]];
const cam = new THREE.PerspectiveCamera(46, W / H, .1, 200);
function cr(i, k, j) { const p = q => K[clamp(q, 0, K.length - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), h = c[0] - b[0], m1 = (c[j] - a[j]) / Math.max(.001, c[0] - a[0]) * h, m2 = (d[j] - b[j]) / Math.max(.001, d[0] - b[0]) * h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * c[j] + (k3 - k2) * m2; }
function camera(t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const k = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0])), [x, y, d, u] = [1, 2, 3, 4].map(j => cr(i, k, j));
  // 字幕（画面の69%の高さ）に人物が重ならないよう、見る点を画面の中央より上に置く
  const off = d * .155; cam.position.set(x + .35, y + u - off, d - 1.8); cam.lookAt(x, y - off, -1.8);
  sun.target.position.set(x, y, -2); sun.position.set(x - 7, y + 13, 13);
}
window.draw = t => { cast.forEach(a => a.at(t)); screen(t); sl.intensity = 5 * ease((t - T.type) / .3); camera(t); R.render(S, cam); return true; };
window.frame = t => { draw(t); return R.domElement.toDataURL('image/jpeg', .93); };
draw(+(new URLSearchParams(location.search).get('t') || 0)); window.ready = true;
