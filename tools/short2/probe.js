import { THREE, Actor } from './kit.js'; import { dress } from './body.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1400, 700); document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color(0x9fb4cc); s.add(new THREE.HemisphereLight(0xffffff, 0x886644, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(3, 6, 5); s.add(d);
const c = new THREE.PerspectiveCamera(30, 2, .1, 100); c.position.set(0, 1.1, 8.5); c.lookAt(0, .9, 0);
const o = { seed: 7, height: 1.75, build: 1, bodyType: 'masculine', outfit: { top: 'jacket', bottom: 'pants', sleeves: 'long', collar: true, belt: false }, colors: { skin: 0xf0c29c, hair: 0x2a1c14, top: 0x2b3f6e, bottom: 0x24355c, boots: 0x2a1a12 }, hair: { style: 'side-part' }, face: { facialHair: 'none' } };
['idle', 'walk', 'run', 'climb', 'sit', 'sitLow', 'type', 'scroll', 'wave'].forEach((clip, i) => { const a = new Actor(s, o, [{ t: 0, clip, x: -3.6 + i * .9, y: 0, z: 0, ry: clip === 'climb' ? Math.PI : i % 2 ? .9 : 0 }]); dress(a.rig, i === 5 ? { top: 0x5a5a5e, bottom: 0x3c3c40, hair: 0x777777, tie: 0x3a6a4a, bald: true, mustache: true, belly: .05, brow: -.3, mouth: -1 } : { tie: 0xd02a2a }); a.at(.3); });
r.render(s, c); window.ready = true;
