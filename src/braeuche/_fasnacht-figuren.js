// Figuren der Bamlacher Fasnacht (braeuche/fasnacht.js, braeuche/fasnachtsabend.js): viele Leute auf einmal, deshalb
// nicht als einzelne Klötzchen-Figuren (person.js: 7 Meshes je Figur), sondern alle zusammen als ein InstancedMesh aus
// Würfeln (Menge) – dieselben Maße und Gelenke wie person.js, jede Figur einzeln beweglich (Arme, Beine, Hüpfen,
// Schunkeln, Sitzen). Dazu die Bauteile der Kostüme:
// - Waggis (Basler Fasnachtsfigur, das Häs der Bamlacher Bohnewaggis): blaue Bluse, weiße Hose, rotes Halstuch,
//   Holzschuhe, riesige Larve mit langer Nase und Grinsen, wilde Strohperücke, Räpplisack
// - Gugge: bunte Flickenjacken, Zylinder, geschminkte Gesichter, Pauke, Trommeln, Trompeten, Posaune, Sousaphon, Becken
// - Zuschauer:innen in Winterjacken mit Mütze und Schal, Kinder kleiner; wer Räppli abbekommt, trägt sie im Haar
// Außerdem Räppli (Konfetti) als Punktwolke und Sprechblasen, die von Figur zu Figur wandern.
import * as THREE from 'three';

// Gelenke wie in person.js
const PIV = { body: [0, 0, 0], head: [0, 1.85, 0], legL: [-0.15, 0.88, 0], legR: [0.15, 0.88, 0], armL: [-0.4, 1.58, 0], armR: [0.4, 1.58, 0] };
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const V = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color();

export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Teil: [Gelenk, Breite, Höhe, Tiefe, x, y, z, Farbe, Drehung x?, Name?] – Lage im Gelenk (vorne ist +z)
const koerper = ({ shirt, pants, skin, hair, sleeve = shirt, haar = true, beine = true }) => [
  ['body', 0.6, 0.75, 0.35, 0, 1.25, 0, shirt],
  ['head', 0.36, 0.36, 0.36, 0, 0, 0, skin],
  ...(haar ? [['head', 0.38, 0.1, 0.38, 0, 0.21, 0, hair]] : []),
  ...(beine ? [['legL', 0.24, 0.85, 0.24, 0, -0.425, 0, pants], ['legR', 0.24, 0.85, 0.24, 0, -0.425, 0, pants]] : []),
  ['armL', 0.18, 0.7, 0.18, 0, -0.35, 0, sleeve], ['armR', 0.18, 0.7, 0.18, 0, -0.35, 0, sleeve],
];

const SKIN = [0xe0b48c, 0xc68e64, 0xf0c8a0, 0xd9a882];
const HAIR = [0x3a2a1a, 0x1a1a1a, 0x8a6a3a, 0xbbbbbb, 0x6b3a1a, 0xd8c48a];
const JACKEN = [0x2f4f7a, 0x7a2f3a, 0x2f6a4a, 0x5a5a66, 0x8a5a2a, 0x3a3a4a, 0x6a3a7a, 0xb04a2a, 0x2a6a7a, 0x9a8a5a];
const HOSEN = [0x2b2b3a, 0x34495e, 0x3a3028, 0x1f3a5f, 0x44444a];
const BUNT = [0xd8301e, 0xf2c21a, 0x2f8fd8, 0x3aa84a, 0xe8609a, 0xf08a24, 0x8e5bd0];
export const RAEPPLI = [0xe8301e, 0xffd21a, 0x2f8fe8, 0x3ab84a, 0xff70b0, 0xff9a24, 0xffffff, 0x9e6be0];
const pick = (r, a) => a[Math.floor(r() * a.length)];

// Räppli auf Kopf und Schultern (anfangs versteckt)
const bestreut = (r) => Array.from({ length: 7 }, (_, i) => (i < 4
  ? ['head', 0.07, 0.03, 0.07, (r() - 0.5) * 0.3, 0.3, (r() - 0.5) * 0.3, pick(r, RAEPPLI), 0, 'raeppli']
  : ['body', 0.07, 0.03, 0.07, (i % 2 ? 1 : -1) * (0.14 + r() * 0.12), 1.645, (r() - 0.5) * 0.25, pick(r, RAEPPLI), 0, 'raeppli']));

export function zuschauer(r, kind = false) {
  const c = pick(r, JACKEN), m = pick(r, BUNT), t = [...koerper({ shirt: c, pants: pick(r, HOSEN), skin: pick(r, SKIN), hair: pick(r, HAIR) })];
  const hut = r();
  if (hut < 0.55) t.push(['head', 0.4, 0.17, 0.4, 0, 0.22, 0, m], ['head', 0.11, 0.11, 0.11, 0, 0.36, 0, 0xf2f2ee]);       // Bommelmütze
  else if (hut < 0.7) t.push(['head', 0.2, 0.34, 0.2, 0, 0.4, 0, m], ['head', 0.42, 0.04, 0.42, 0, 0.24, 0, m]);            // Spitzhut
  else if (hut < 0.8) t.push(['head', 0.12, 0.12, 0.1, 0, -0.03, 0.2, 0xd8201e]);                                           // rote Nase
  if (r() < 0.6) t.push(['body', 0.44, 0.1, 0.4, 0, 1.63, 0, pick(r, BUNT)], ['body', 0.1, 0.3, 0.05, 0.12, 1.45, 0.19, m]); // Schal
  t.push(...bestreut(r));
  if (kind) t.push(['armR', 0.17, 0.17, 0.17, 0, -0.76, 0.06, 0xf08a1a, 0, 'orange']);
  return { teile: t, s: kind ? 0.62 + r() * 0.1 : 0.94 + r() * 0.1, kind };
}

// Larve, Perücke, Halstuch (Teile am Kopf und Rumpf) – auch für die Kleidung der Spielfigur (OUTFITS.waggis)
export function waggisKopf(haar = 0xf2c21a) {
  return [
    ['head', 0.5, 0.52, 0.46, 0, 0.04, 0.02, 0xf2c0a0],                   // Larve
    ['head', 0.14, 0.16, 0.4, 0, -0.03, 0.42, 0xe68a6a],                  // die Nase
    ['head', 0.16, 0.14, 0.1, 0, -0.03, 0.62, 0xd86a50],
    ['head', 0.11, 0.1, 0.03, -0.15, -0.06, 0.25, 0xe2705a], ['head', 0.11, 0.1, 0.03, 0.15, -0.06, 0.25, 0xe2705a], // Backen
    ['head', 0.32, 0.08, 0.03, 0, -0.17, 0.25, 0xfafaf2],                 // Grinsen mit Zähnen
    ['head', 0.36, 0.025, 0.035, 0, -0.125, 0.25, 0x9a2a22],
    ['head', 0.1, 0.1, 0.03, -0.13, 0.12, 0.25, 0xfafaf2], ['head', 0.1, 0.1, 0.03, 0.13, 0.12, 0.25, 0xfafaf2],     // Augen
    ['head', 0.045, 0.05, 0.035, -0.12, 0.11, 0.255, 0x1a1a1a], ['head', 0.045, 0.05, 0.035, 0.12, 0.11, 0.255, 0x1a1a1a],
    ['head', 0.64, 0.2, 0.58, 0, 0.38, -0.02, haar],                      // Strohperücke
    ['head', 0.13, 0.4, 0.42, -0.33, 0.12, -0.06, haar], ['head', 0.13, 0.4, 0.42, 0.33, 0.12, -0.06, haar],
    ['head', 0.6, 0.5, 0.12, 0, 0.1, -0.3, haar],
    ['head', 0.2, 0.12, 0.2, 0.1, 0.52, 0.05, haar], ['head', 0.16, 0.1, 0.16, -0.16, 0.5, -0.1, haar],
    ['body', 0.46, 0.11, 0.42, 0, 1.63, 0, 0xc81e1e],                     // rotes Halstuch
    ['body', 0.2, 0.2, 0.05, 0, 1.5, 0.19, 0xc81e1e],
  ];
}

const WAGGIS_HAAR = [0xf2c21a, 0xe8601a, 0x3aa84a, 0xd8301e, 0xf2e04a];
export function waggis(r) {
  return { s: 1, teile: [
    ...koerper({ shirt: 0x2456b8, pants: 0xf2f2ee, skin: 0xf2c0a0, hair: 0, haar: false }),
    ...waggisKopf(pick(r, WAGGIS_HAAR)),
    ['legL', 0.28, 0.13, 0.4, 0, -0.8, 0.06, 0xd9b36a], ['legR', 0.28, 0.13, 0.4, 0, -0.8, 0.06, 0xd9b36a],    // Holzschuhe
    ['body', 0.34, 0.4, 0.18, -0.3, 0.98, 0.12, 0xb48a56], ['body', 0.06, 0.75, 0.37, -0.02, 1.32, 0, 0x8a6a3c], // Räpplisack am Riemen
    ['armR', 0.17, 0.17, 0.17, 0, -0.76, 0.06, 0xf08a1a, 0, 'orange'],
  ] };
}

const GUGGE_FARBEN = [[0x7a3ab8, 0xf2c21a], [0xf2c21a, 0x2f8fd8], [0xd8301e, 0x3aa84a], [0x2f8fd8, 0xe8609a]];
const GOLD = 0xd8b040;
// art: 'pauke' | 'trommel' | 'trompete' | 'posaune' | 'sousaphon' | 'becken' | 'major'
export function guggemusiker(r, art, i = 0) {
  const [a, b] = GUGGE_FARBEN[i % GUGGE_FARBEN.length];
  const t = [
    ...koerper({ shirt: a, sleeve: b, pants: 0x22222a, skin: 0xf4e8de, hair: 0, haar: false }),
    ['body', 0.3, 0.38, 0.02, -0.15, 1.42, 0.18, b], ['body', 0.3, 0.36, 0.02, 0.15, 1.06, 0.18, b],        // Flicken
    ['body', 0.7, 0.1, 0.44, 0, 1.6, 0, b],                                                                // Schulterkragen
    ['head', 0.5, 0.04, 0.5, 0, 0.2, 0, 0x22222a], ['head', 0.34, 0.3, 0.34, 0, 0.36, 0, a], ['head', 0.36, 0.07, 0.36, 0, 0.26, 0, b], // Zylinder
    ['head', 0.1, 0.1, 0.02, -0.1, -0.06, 0.185, a], ['head', 0.1, 0.1, 0.02, 0.1, 0.06, 0.185, b],         // Schminke
  ];
  if (art === 'pauke') t.push(['body', 0.72, 0.72, 0.36, 0, 1.12, 0.42, 0xf4f4f0], ['body', 0.76, 0.76, 0.06, 0, 1.12, 0.58, 0xc81e1e], ['body', 0.76, 0.76, 0.06, 0, 1.12, 0.26, 0xc81e1e],
    ['armR', 0.05, 0.05, 0.34, 0, -0.68, 0.2, 0x8a6a48], ['armR', 0.11, 0.11, 0.11, 0, -0.68, 0.38, 0xf2f2ee]);
  if (art === 'trommel') t.push(['body', 0.44, 0.24, 0.44, 0, 0.98, 0.42, 0xd0d0d6], ['body', 0.46, 0.04, 0.46, 0, 1.1, 0.42, 0xf4f4f0],
    ['armL', 0.03, 0.03, 0.36, 0, -0.68, 0.2, 0xd8c49a], ['armR', 0.03, 0.03, 0.36, 0, -0.68, 0.2, 0xd8c49a]);
  if (art === 'trompete') t.push(['head', 0.06, 0.06, 0.5, 0.05, -0.12, 0.42, GOLD], ['head', 0.17, 0.17, 0.1, 0.05, -0.12, 0.7, GOLD], ['head', 0.1, 0.12, 0.16, 0.05, -0.2, 0.42, GOLD]);
  if (art === 'posaune') t.push(['head', 0.05, 0.05, 0.95, 0.07, -0.12, 0.62, GOLD], ['head', 0.2, 0.2, 0.12, 0.07, -0.12, 1.12, GOLD], ['head', 0.05, 0.05, 0.6, 0.15, -0.16, 0.5, GOLD]);
  if (art === 'sousaphon') t.push(['body', 0.56, 0.56, 0.14, 0.1, 2.42, 0.16, GOLD], ['body', 0.4, 0.4, 0.06, 0.1, 2.42, 0.25, 0x8a6a20], ['body', 0.13, 1.1, 0.13, -0.42, 1.7, -0.05, GOLD],
    ['body', 0.7, 0.13, 0.13, -0.1, 1.05, 0.22, GOLD], ['body', 0.13, 0.5, 0.13, 0.1, 2.1, 0.02, GOLD]);
  if (art === 'becken') t.push(['armL', 0.05, 0.4, 0.4, 0.1, -0.72, 0.1, GOLD], ['armR', 0.05, 0.4, 0.4, -0.1, -0.72, 0.1, GOLD]);
  if (art === 'major') t.push(['armR', 0.04, 0.9, 0.04, 0, -0.75, 0.1, 0xf4f4f0], ['armR', 0.1, 0.1, 0.1, 0, -1.2, 0.1, GOLD]);
  return { s: 1, teile: t, art };
}

// Ansager:in mit Narrenkappe, Sprecher:in der BNN im Anzug
export function narrenkappe(a = 0xc81e1e, b = 0xf2c21a) {
  return [
    ['head', 0.4, 0.14, 0.4, 0, 0.24, 0, a], ['head', 0.3, 0.2, 0.36, 0, 0.38, 0, b],
    ['head', 0.14, 0.16, 0.3, 0, 0.5, 0.06, a], ['head', 0.08, 0.08, 0.08, 0, 0.5, 0.24, 0xffd21a],           // Zipfel mit Schelle
    ['head', 0.08, 0.08, 0.08, -0.2, 0.34, 0, 0xffd21a], ['head', 0.08, 0.08, 0.08, 0.2, 0.34, 0, 0xffd21a],
  ];
}
export function ansager(r) {
  return { s: 1, teile: [...koerper({ shirt: 0x7a1420, pants: 0x1d2130, skin: pick(r, SKIN), hair: 0x3a2a1a }), ...narrenkappe(),
    ['body', 0.24, 0.5, 0.02, 0, 1.36, 0.18, 0xf4f4f0], ['body', 0.12, 0.12, 0.03, 0, 1.52, 0.19, 0xf2c21a],
    ['armR', 0.05, 0.05, 0.05, 0, -0.74, 0.05, 0x22222a, 0, 'mikro'], ['armR', 0.07, 0.07, 0.07, 0, -0.82, 0.05, 0x888890, 0, 'mikro']] };
}

// ---------- Menge: alle Figuren als ein InstancedMesh ----------
export class Menge {
  // glow: Anteil Eigenleuchten (im Saal, wo kein Lampenlicht hinkommt)
  constructor(parent, max, glow = 0) {
    this.mat = new THREE.MeshLambertMaterial();
    this.mat.userData.noSeason = true;
    this.glow = { value: glow };
    this.mat.onBeforeCompile = (s) => {
      s.uniforms.uGlow = this.glow;
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uGlow;\nvoid main() {')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    };
    this.mesh = new THREE.InstancedMesh(UNIT, this.mat, max);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false; // die Figuren stehen weit verstreut
    this.mesh.castShadow = true;
    this.max = max;
    this.leute = [];
    this.dirty = false;
    parent.add(this.mesh);
  }

  // def: { teile, s } (zuschauer(), waggis() …); gibt die Figur zurück: x, y, z, ry, hop, lean, sit, armL/armR [x, z], legL/legR, head [x, y]
  add(def, x = 0, y = 0, z = 0, ry = 0) {
    const p = { x, y, z, ry, s: def.s ?? 1, hop: 0, lean: 0, sit: false, armL: [0, 0], armR: [0, 0], legL: 0, legR: 0, head: [0, 0], aus: false,
      i0: this.mesh.count, teile: def.teile, zeig: {}, def };
    if (p.i0 + def.teile.length > this.max) throw new Error('Menge voll');
    def.teile.forEach((t, k) => { this.mesh.setColorAt(p.i0 + k, C.setHex(t[7])); if (t[9]) p.zeig[t[9]] = false; });
    this.mesh.count += def.teile.length;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.leute.push(p);
    this.set(p);
    return p;
  }

  // Matrizen einer Figur neu schreiben
  set(p) {
    const s = p.s;
    M.makeRotationFromEuler(E.set(0, p.ry, p.lean, 'YXZ')).scale(SC.set(s, s, s)).setPosition(p.x, p.y + p.hop - (p.sit ? 0.42 * s : 0), p.z);
    for (let k = 0; k < p.teile.length; k++) {
      const t = p.teile[k], g = t[0], piv = PIV[g];
      if (p.aus || (t[9] && !p.zeig[t[9]])) { this.mesh.setMatrixAt(p.i0 + k, M3.makeScale(0, 0, 0)); continue; }
      if (g === 'body') M2.copy(M);
      else {
        if (g === 'head') E.set(p.head[0], p.head[1], 0, 'YXZ');
        else if (g === 'armL') E.set(p.armL[0], 0, p.armL[1], 'XYZ');
        else if (g === 'armR') E.set(p.armR[0], 0, p.armR[1], 'XYZ');
        else E.set((g === 'legL' ? p.legL : p.legR) + (p.sit ? -1.45 : 0), 0, 0, 'XYZ');
        M2.compose(V.set(piv[0], piv[1], piv[2]), Q.setFromEuler(E), SC.set(1, 1, 1)).premultiply(M);
      }
      M3.compose(V.set(t[4], t[5], t[6]), Q.setFromEuler(E.set(t[8] || 0, 0, 0)), SC.set(t[1], t[2], t[3])).premultiply(M2);
      this.mesh.setMatrixAt(p.i0 + k, M3);
    }
    this.dirty = true;
  }

  zeig(p, name, an = true) { if (p.zeig[name] !== an) { p.zeig[name] = an; this.set(p); } }
  // Laufhaltung wie animateWalk (person.js)
  lauf(p, phase, amount) {
    const s = Math.sin(phase) * amount;
    p.legL = s; p.legR = -s; p.armL[0] = -s * 0.8; p.armR[0] = s * 0.8;
  }
  ruhe(p) { p.hop = p.lean = p.legL = p.legR = 0; p.armL = [0, 0]; p.armR = [0, 0]; p.head = [0, 0]; }
  // einmal je Frame, nachdem alle Figuren gesetzt sind
  flush() { if (this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false; } }
  set visible(v) { this.mesh.visible = v; }
  get visible() { return this.mesh.visible; }
}

// ---------- Räppli: bunte Schnipsel, die fliegen, flattern und eine Weile liegen bleiben ----------
export class Raeppli {
  constructor(parent, n = 1600) {
    this.n = n; this.i = 0;
    this.p = new Float32Array(n * 3).fill(-999); this.c = new Float32Array(n * 3);
    this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.boden = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.085, vertexColors: true, sizeAttenuation: true }));
    this.pts.frustumCulled = false;
    this.aktiv = 0;
    parent.add(this.pts);
  }

  // Wolke: von (x, y, z) mit Schwung (vx, vy, vz), Streuung, Bodenhöhe
  wurf(x, y, z, vx, vy, vz, streu, boden, anzahl = 70, dauer = 7) {
    for (let k = 0; k < anzahl; k++) {
      const i = this.i = (this.i + 1) % this.n, j = i * 3;
      this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z;
      const f = 0.5 + Math.random() * 0.7;
      this.v[j] = vx * f + (Math.random() - 0.5) * streu; this.v[j + 1] = vy * f + (Math.random() - 0.3) * streu; this.v[j + 2] = vz * f + (Math.random() - 0.5) * streu;
      C.setHex(RAEPPLI[Math.floor(Math.random() * RAEPPLI.length)]);
      this.c[j] = C.r; this.c[j + 1] = C.g; this.c[j + 2] = C.b;
      this.life[i] = dauer * (0.7 + Math.random() * 0.6);
      this.boden[i] = boden + 0.03 + Math.random() * 0.02;
    }
    this.aktiv = Math.max(this.aktiv, dauer * 1.4);
    this.pts.geometry.attributes.color.needsUpdate = true;
  }

  update(dt) {
    if (this.aktiv <= 0) return;
    this.aktiv -= dt;
    const { p, v, life, boden } = this, t = performance.now() / 1000;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) continue;
      const j = i * 3;
      if ((life[i] -= dt) <= 0) { p[j + 1] = -999; continue; }
      if (p[j + 1] <= boden[i]) continue; // liegt
      const k = Math.exp(-2.2 * dt);
      v[j] *= k; v[j + 2] *= k;
      v[j + 1] = Math.max(-1.2, v[j + 1] - 5 * dt);
      p[j] += (v[j] + Math.sin(t * 5 + i) * 0.25) * dt; p[j + 2] += (v[j + 2] + Math.cos(t * 4.3 + i * 1.7) * 0.25) * dt;
      p[j + 1] = Math.max(boden[i], p[j + 1] + v[j + 1] * dt);
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
  }

  leeren() { this.p.fill(-999); this.life.fill(0); this.pts.geometry.attributes.position.needsUpdate = true; }
}

// ---------- Sprechblasen: ein kleiner Vorrat, der von Figur zu Figur wandert ----------
function blase(parent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 224;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.renderOrder = 10;
  sprite.center.set(0.5, 0);
  sprite.visible = false;
  parent.add(sprite);
  return { sprite, t: 0, wer: null,
    say(name, text, laut) {
      const c = canvas.getContext('2d'), W = 512, H = 224;
      c.clearRect(0, 0, W, H);
      c.font = `${laut ? 'bold ' : ''}26px sans-serif`;
      const lines = [];
      let cur = '';
      for (const w of text.split(' ')) { if (c.measureText(cur + ' ' + w).width > 464 && cur) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
      lines.push(cur);
      const h = (name ? 34 : 14) + lines.length * 31 + 6, wd = name || lines.length > 1 ? W - 8 : Math.min(W - 8, c.measureText(cur).width + 48);
      c.fillStyle = 'rgba(255,255,255,0.95)'; c.strokeStyle = laut ? '#b3261e' : '#333'; c.lineWidth = 3;
      c.beginPath(); c.roundRect((W - wd) / 2, H - h - 18, wd, h, 16); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(W / 2 - 14, H - 20); c.lineTo(W / 2, H - 2); c.lineTo(W / 2 + 14, H - 20); c.fill();
      c.fillStyle = '#222';
      if (name) { c.font = 'bold 21px sans-serif'; c.fillText(name, (W - wd) / 2 + 18, H - h + 6); }
      c.font = `${laut ? 'bold ' : ''}26px sans-serif`;
      lines.forEach((l, k) => c.fillText(l, (W - wd) / 2 + 18, H - h + (name ? 38 : 16) + k * 31));
      tex.needsUpdate = true;
      sprite.visible = true;
    } };
}

export class Blasen {
  constructor(parent, n = 5, breite = 3.4) {
    this.b = Array.from({ length: n }, () => blase(parent));
    this.breite = breite;
  }

  // wer: beliebiger Schlüssel (dieselbe Figur behält ihre Blase), Ort der Kopfoberkante
  say(wer, x, y, z, name, text, secs = 4, laut = false) {
    const b = this.b.find((e) => e.wer === wer) ?? this.b.find((e) => e.t <= 0) ?? this.b.reduce((a, e) => (e.t < a.t ? e : a));
    b.wer = wer; b.t = secs;
    b.say(name, text, laut);
    b.sprite.scale.set(this.breite, (this.breite * 224) / 512, 1);
    b.sprite.position.set(x, y, z);
    return b;
  }
  // Blase mit der Figur mitführen
  bei(wer, x, y, z) { const b = this.b.find((e) => e.wer === wer && e.t > 0); if (b) b.sprite.position.set(x, y, z); }
  still(wer) { for (const b of this.b) if (wer == null || b.wer === wer) { b.t = 0; b.sprite.visible = false; b.wer = null; } }
  update(dt) { for (const b of this.b) if (b.t > 0 && (b.t -= dt) <= 0) { b.sprite.visible = false; b.wer = null; } }
}
