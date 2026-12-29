// Aussichtssteg am Rhein bei Bad Bellingen (IBA-Projekt „Rheinliebe“, Infotafel am Rheinaueweg): ein hölzerner Steg,
// der an der Kreuzung des Rheinauewegs mit dem Weg zum Kurpark beginnt und sich keilförmig zum Restrhein hin weitet.
// Vorlagen: Luftbild DOP20 (hellgraue Bohlen, Spitze am Weg, ~9 m breites Ende über dem Ufer, Bänke in den Ecken) und OSM
// (Fußweg bridge=yes, surface=wood; Aussichtspunkt mit Blick nach Westnordwest; Holztreppe mit Handlauf daneben).
// Das Ufer fällt dort gut 10 m zum Wasser ab; der Steg bleibt auf Weghöhe und steht auf Holzstützen. Bisher lief der
// OSM-Weg als Band die Böschung hinunter bis unter Wasser.
// Begehbar als eigene Spannweiten in world.bridges (bridges.js): oben hält das Geländer, darunter geht man am Ufer
// frei durch. Die beiden OSM-Wege (Steg und Treppe) liegen auf der Stegfläche und werden nicht als Band gezeichnet.
import * as THREE from 'three';
import { mat, box, beam, canvasTex, texMat } from './bauteile.js';
import { BED } from './bridges.js';

const A = [-208.8, -1313.8];                     // Knoten am Rheinaueweg (OSM)
const U = [-0.94, -0.342], N = [0.342, -0.94];   // Blickrichtung (290°) und quer dazu (Norden positiv)
const START = 1.4, LEN = 27;                     // Stegfläche von–bis ab dem Knoten
const half = (s) => 1.2 + ((4.6 - 1.2) * (s - START)) / (LEN - START);
const P = (s, d = 0) => [A[0] + U[0] * s + N[0] * d, A[1] + U[1] * s + N[1] * d];
const near = (p, q, r = 1) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;

// Vor dem Aufbau der Welt: OSM-Wege des Stegs nicht als Band zeichnen, keine Auwaldbäume durch die Bohlen
export function prepareRheinsteg(data) {
  for (const r of data.roads) {
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if ((r.bridge && r.type === 'footway' && (near(a, A) || near(b, A))) || (r.type === 'steps' && (near(a, A) || near(b, A)) && (near(a, P(26.3, 3), 4) || near(b, P(26.3, 3), 4)))) r.ownMesh = true;
  }
  for (let s = 3; s <= LEN; s += 3) (data.treeFree ||= []).push([...P(s), half(s) + 2.2]);
}

export function buildRheinsteg(scene, world) {
  const way = world.data.roads.some((r) => r.ownMesh && r.bridge && (near(r.pts[0], A) || near(r.pts[r.pts.length - 1], A)));
  if (!way) return; // Karte ohne den Steg
  const g = new THREE.Group(), H = (x, z) => world.heightAt(x, z);
  const Y = H(...A) + 0.14; // Oberkante der Bohlen
  const wood = 0x8c8273, dark = 0x6b5f50, rail = 0x9a907f;
  const ry = Math.atan2(U[0], U[1]); // lokale z-Achse längs

  // Bohlenfläche (Keil) mit Stirnbrettern
  const planks = texMat(canvasTex(64, 64, (c) => {
    for (let x = 0; x < 64; x += 8) { const v = 168 + Math.random() * 26; c.fillStyle = `rgb(${v},${v - 6},${v - 18})`; c.fillRect(x, 0, 8, 64); c.fillStyle = 'rgba(40,34,26,0.55)'; c.fillRect(x, 0, 1, 64); }
  }, true), { side: THREE.DoubleSide });
  const c = [[START, -half(START)], [START, half(START)], [LEN, half(LEN)], [LEN, -half(LEN)]];
  const pos = [], uv = [];
  const quad = (pts, uvs) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...pts[k]); uv.push(...uvs[k]); } };
  const V = (i, y) => { const [x, z] = P(...c[i]); return [x, y, z]; };
  quad([0, 1, 2, 3].map((i) => V(i, Y)), c.map(([s, d]) => [s / 1.1, d / 1.1]));
  quad([3, 2, 1, 0].map((i) => V(i, Y - 0.14)), [3, 2, 1, 0].map((i) => [c[i][0] / 1.1, c[i][1] / 1.1]));
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  deck.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  deck.computeVertexNormals();
  const dm = new THREE.Mesh(deck, planks);
  dm.castShadow = dm.receiveShadow = true;
  g.add(dm);
  const edge = (i, j, w, h, m, y) => beam(g, V(i, y), V(j, y), w, h, m);
  for (const [i, j] of [[0, 3], [1, 2], [2, 3]]) edge(i, j, 0.1, 0.3, dark, Y - 0.16); // Stirnbretter / Randträger
  beam(g, [P(START)[0], Y - 0.27, P(START)[1]], [P(LEN)[0], Y - 0.27, P(LEN)[1]], 0.2, 0.26, dark); // Mittelträger

  // Stützenjoche: Pfosten bis in die Böschung bzw. den Flussgrund, Querholz unter den Bohlen, Kreuzverband
  for (const s of [5.5, 10, 14.5, 19, 23, 26.4]) {
    const w = half(s) - 0.35, ds = w > 2.6 ? [-w, 0, w] : [-w, w];
    for (const d of ds) {
      const [x, z] = P(s, d), bottom = H(x, z) - 0.6;
      if (Y - 0.3 - bottom > 0.5) box(g, 0.24, Y - 0.3 - bottom, 0.24, wood, x, (Y - 0.3 + bottom) / 2, z, ry);
    }
    const [ax, az] = P(s, -w), [bx, bz] = P(s, w), low = Math.max(H(ax, az), H(bx, bz));
    beam(g, [ax, Y - 0.42, az], [bx, Y - 0.42, bz], 0.2, 0.26, dark);
    if (Y - low > 3.2) { beam(g, [ax, Y - 0.6, az], [bx, low + 0.5, bz], 0.1, 0.14, dark); beam(g, [bx, Y - 0.6, bz], [ax, low + 0.5, az], 0.1, 0.14, dark); }
  }

  // Geländer: Pfosten, Handlauf, zwei Holme – an beiden Rändern ab dort, wo es hinuntergeht, und vorn am Ende
  const runs = [[P(3, -half(3) + 0.08), P(LEN - 0.08, -half(LEN) + 0.08)], [P(3, half(3) - 0.08), P(LEN - 0.08, half(LEN) - 0.08)],
    [P(LEN - 0.08, -half(LEN) + 0.08), P(LEN - 0.08, half(LEN) - 0.08)]];
  for (const [p, q] of runs) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 1.8);
    for (let k = 0; k <= n; k++) box(g, 0.09, 1.1, 0.09, rail, p[0] + ((q[0] - p[0]) * k) / n, Y + 0.55, p[1] + ((q[1] - p[1]) * k) / n, ry);
    beam(g, [p[0], Y + 1.12, p[1]], [q[0], Y + 1.12, q[1]], 0.12, 0.06, dark);
    for (const y of [0.42, 0.78]) beam(g, [p[0], Y + y, p[1]], [q[0], Y + y, q[1]], 0.04, 0.07, rail);
  }
  // Zwei Bänke in den Ecken am Ende, Blick auf den Rhein
  for (const side of [-1, 1]) {
    const [x, z] = P(LEN - 1.3, side * (half(LEN) - 1.9));
    const b = new THREE.Group();
    box(b, 1.8, 0.07, 0.45, 0xa5895e, 0, 0.45, 0); box(b, 1.8, 0.38, 0.06, 0xa5895e, 0, 0.78, -0.22);
    for (const e of [-0.8, 0.8]) box(b, 0.07, 0.45, 0.42, 0x5f6468, e, 0.22, 0);
    b.position.set(x, Y, z); b.rotation.y = ry; g.add(b);
  }
  scene.add(g);

  // Begehbar: der Keil in sechs Stücken wachsender Breite; am Ende geschlossen
  const n = 6, step = (LEN - START) / n;
  for (let k = 0; k < n; k++) {
    const s0 = START + k * step, s1 = s0 + step, w = half((s0 + s1) / 2);
    world.bridges.push({ a: A, ux: U[0], uz: U[1], L: LEN, s0, s1, h0: Y - BED, h1: Y - BED, half: w, left: w, right: w, own: true, blocks: [],
      o0: s0, o1: s1, r0: s0, r1: s1, stop: [false, k === n - 1] });
  }
}
