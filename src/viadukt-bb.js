// Eisenbahnviadukt Bad Bellingen: Nördlich des Bahnhofs läuft die Rheintalbahn gut 130 m weit auf einem Bogenviadukt
// durch den Ort, über die Hertinger Straße (Durchfahrt 2,9 m) und weiter nördlich über die Rheinstraße (3,2 m).
// Vorlagen: Street View (April/Mai 2022) von beiden Seiten, Luftbild DOP20, LoD2 (ALKIS-Bauwerk 53001: Fahrbahntafel
// 8,8 m breit, fast eben auf Bahnhofshöhe). Südteil aus rotem Buntsandstein: Segmentbögen auf gedrungenen Pfeilern,
// am Südende ein gemauertes Widerlager aus hellen Quadern, die Straße geht durch den ersten, weiteren Bogen, daneben
// ein schmaler für den Gehweg. Nordteil (ab der Rheinstraße) in Beton mit gleichem Rhythmus. Obenauf eine auskragende
// Betonplatte mit grauem Gesims und beiderseits eine sandfarben gestreifte Lärmschutzwand; die Oberleitungsmasten
// stehen auf Konsolen außen an der Platte (fahrleitung.js).
// Das DGM kennt das Bauwerk nicht (dort liegt der Talboden); aus den beiden OSM-Brückenstücken machte bridges.js
// deshalb eine schiefe Rampe und eine Brücke im Nichts. Dieses Modul ersetzt deren Spannweiten durch eigene entlang
// der Mitte zwischen beiden Gleisen (own: eigenes Mesh, blocks: Pfeiler, zwischen denen man durchgeht) und ebnet den
// Boden unter den Bögen auf die Höhe der Westseite ein – die Gasse im Osten liegt wie in echt etwas höher.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './kirschgarten-ecke.js';

// Achse: Mitte zwischen den beiden OSM-Gleisen, Süd → Nord; das letzte Stück verlängert das Gleisende geradlinig
const AXIS = [[484.7, -1699.15], [484.2, -1723.0], [480.95, -1760.85], [476.95, -1786.3], [475.71, -1794.2]];
const CUM = [0];
for (let i = 1; i < AXIS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(AXIS[i][0] - AXIS[i - 1][0], AXIS[i][1] - AXIS[i - 1][1]));
const S0 = -1.5, S1 = 93.6;         // Fahrbahntafel von–bis (Lauflänge ab dem Südende)
const HALF = 4.5, WALL = 3.9;       // halbe Breite der Platte bzw. des Mauerwerks darunter
const SLOPE = 0.0021;               // die Tafel fällt nach Norden kaum merklich (LoD2: 28 cm auf 134 m)
const SLAB = 0.85, CROWN = -2.5, BASE = -8.5; // Plattendicke; Bogenscheitel und Pfeilerfuß unter der Deckslinie
const FLOOR = [20, S1];             // hier wird der Boden unter den Bögen eingeebnet (nördlich der Hertinger Straße)
const FENCE = [[489.9, -1724.5], [490.0, -1730.2], [490.6, -1733.6], [488.3, -1757.0], [487.0, -1766.5]]; // Geländer am Westrand der Gasse

// Bauteile längs: Widerlager, Pfeiler (solid) und Bögen (arch, rise = Stich); m: Mauerwerk
const PARTS = (() => {
  const out = [{ t: 'solid', a: S0, b: 11.95, m: 'ashlar' }, { t: 'arch', a: 11.95, b: 18.95, rise: 1.2, m: 'stone', sign: '2,9 m' },
    { t: 'solid', a: 18.95, b: 20.45, m: 'stone' }, { t: 'arch', a: 20.45, b: 23.05, rise: 1.0, m: 'stone' }, { t: 'solid', a: 23.05, b: 24.65, m: 'stone' }];
  const w = (61.05 - 24.65 - 5 * 1.5) / 6;
  for (let k = 0, s = 24.65; k < 6; k++, s += w + 1.5) {
    out.push({ t: 'arch', a: s, b: s + w, rise: 1.3, m: 'stone' });
    out.push({ t: 'solid', a: s + w, b: k < 5 ? s + w + 1.5 : 62.65, m: k < 5 ? 'stone' : 'conc' });
  }
  for (const [a, b, sign] of [[62.65, 66.52], [68.02, 71.9], [73.4, 79.0, '3,2 m'], [80.5, 84.8], [86.3, 90.6]]) {
    out.push({ t: 'arch', a, b, rise: sign ? 1.1 : 1.2, crown: sign ? -2.2 : CROWN, m: 'conc', sign });
    out.push({ t: 'solid', a: b, b: b > 90 ? S1 : b + 1.5, m: 'conc' });
  }
  return out;
})();

const seg = (s) => { let i = 0; while (i < AXIS.length - 2 && s > CUM[i + 1]) i++; return i; };
const dirOf = (i) => { const L = CUM[i + 1] - CUM[i]; return [(AXIS[i + 1][0] - AXIS[i][0]) / L, (AXIS[i + 1][1] - AXIS[i][1]) / L]; };
// Punkt bei Lauflänge s, d quer (Osten positiv); an den Knicken der Achse dreht die Querrichtung über 1,6 m weich mit
function at(s, d = 0) {
  const i = seg(s), [ux, uz] = dirOf(i), x = AXIS[i][0] + ux * (s - CUM[i]), z = AXIS[i][1] + uz * (s - CUM[i]);
  let nx = -uz, nz = ux;
  for (const j of [i, i + 1]) {
    if (j < 1 || j > AXIS.length - 2 || Math.abs(s - CUM[j]) >= 0.8) continue;
    const [ax, az] = dirOf(j - 1), [bx, bz] = dirOf(j), t = (s - CUM[j] + 0.8) / 1.6;
    nx = -(az + (bz - az) * t); nz = ax + (bx - ax) * t;
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  }
  return [x + nx * d, z + nz * d];
}
// Lage eines Punkts zur Achse: [s, d]
function local(x, z) {
  let best = Infinity, res = [0, 0];
  for (let i = 0; i < AXIS.length - 1; i++) {
    const [ux, uz] = dirOf(i), L = CUM[i + 1] - CUM[i], dx = x - AXIS[i][0], dz = z - AXIS[i][1];
    const t = Math.max(i ? 0 : -20, Math.min(i < AXIS.length - 2 ? L : L + 20, dx * ux + dz * uz)), d = -dx * uz + dz * ux;
    const off = Math.hypot(dx - ux * t, dz - uz * t);
    if (off < best) { best = off; res = [CUM[i] + t, d]; }
  }
  return res;
}

const via = { h: 0 }; // Deckslinie am Südende (Gleishöhe auf dem Damm), gesetzt in prepareViaduktBB
const deckY = (s) => via.h - SLOPE * s;

// Spannweiten: die Gleisbrücken von bridges.js auf dem Viadukt durch eigene ersetzen (vor dem Glätten der Straßen).
export function prepareViaduktBB(bridges, terrain) {
  const on = (sp) => { const [s, d] = local(sp.a[0] + (sp.ux * sp.L) / 2, sp.a[1] + (sp.uz * sp.L) / 2); return s > S0 && s < S1 && Math.abs(d) < 8; };
  const rest = bridges.filter((sp) => !(sp.rail && !sp.under && on(sp)));
  if (rest.length === bridges.length) return bridges; // Karte ohne dieses Stück Bahn
  via.h = terrain.heightAt(...AXIS[0]);
  via.built = true;
  for (let i = 0; i < AXIS.length - 1; i++) {
    const [ux, uz] = dirOf(i), L = CUM[i + 1] - CUM[i];
    // an den Knicken der Achse 0,6 m überlappen, sonst klafft außen ein Keil ohne Deck (Gleis fiele dort ins Tal)
    const s0 = Math.max(S0, i ? CUM[i] - 0.6 : -Infinity) - CUM[i], s1 = Math.min(S1, i < AXIS.length - 2 ? CUM[i + 1] + 0.6 : Infinity) - CUM[i];
    if (s1 <= s0) continue;
    const blocks = PARTS.filter((p) => p.t === 'solid' && p.b > CUM[i] + s0 && p.a < CUM[i] + s1).map((p) => [Math.max(s0, p.a - CUM[i]), Math.min(s1, p.b - CUM[i])]);
    rest.push({ a: AXIS[i], ux, uz, L, s0, s1, h0: deckY(CUM[i] + s0), h1: deckY(CUM[i] + s1), rail: true, own: true, blocks,
      half: HALF, left: HALF, right: HALF, r0: s0, r1: s1, o0: s0, o1: s1 });
  }
  return rest;
}

// Boden unter den Bögen: quer eben auf der Höhe der Westseite (nur absenken); nach Osten höchstens bis kurz vor die
// Mauerflucht, damit die Böschung des Geländemeshs die Gasse daneben nicht anknabbert.
export function carveViaduktBB(T) {
  if (!via.built) return;
  const west = [];
  for (let s = FLOOR[0]; s <= FLOOR[1] + 1; s++) west.push(Math.min(T.heightAt(...at(s, -5.5)), T.heightAt(...at(s, -3))));
  const xs = AXIS.map((p) => p[0]), zs = AXIS.map((p) => p[1]);
  const c0 = Math.max(0, Math.floor((Math.min(...xs) - 8 - T.minX) / T.step)), c1 = Math.min(T.cols - 1, Math.ceil((Math.max(...xs) + 8 - T.minX) / T.step));
  const r0 = Math.max(0, Math.floor((Math.min(...zs) - 4 - T.minZ) / T.step)), r1 = Math.min(T.rows - 1, Math.ceil((Math.max(...zs) + 4 - T.minZ) / T.step));
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const [s, d] = local(T.minX + c * T.step, T.minZ + r * T.step);
      if (s < FLOOR[0] || s > FLOOR[1] || d < -5.5 || d > 3) continue;
      const k = r * T.cols + c, f = s - FLOOR[0], j = Math.floor(f);
      T.h[k] = Math.min(T.h[k], west[j] + (west[j + 1] - west[j]) * (f - j));
    }
}

// ---------- Texturen ----------
// Mauerwerk aus Quadern; 256 px = 2 m. tones: [r, g, b, Anteil], joint: Fugenfarbe
const ashlarTex = (tones, joint, rows = 5, moss = 0.15) => {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = joint;
    g.fillRect(0, 0, 256, 256);
    const h = 256 / rows;
    for (let y = 0, row = 0; row < rows; y += h, row++)
      for (let x = -(row % 2) * 36; x < 256;) {
        const w = 56 + Math.random() * 80;
        let v = Math.random(), tone = tones[0];
        for (const c of tones) { if (v < c[3]) { tone = c; break; } v -= c[3]; }
        const d = (Math.random() - 0.5) * 24;
        g.fillStyle = `rgb(${tone[0] + d},${tone[1] + d},${tone[2] + d})`;
        g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
        for (let i = 0; i < 14; i++) {
          g.fillStyle = `rgba(${Math.random() < 0.5 ? '50,36,30' : '225,200,180'},0.1)`;
          g.fillRect(x + Math.random() * w, y + Math.random() * h, 3 + Math.random() * 12, 2 + Math.random() * 5);
        }
        if (Math.random() < moss) { g.fillStyle = 'rgba(60,70,50,0.28)'; g.fillRect(x + 3, y + h * 0.6, w * 0.7, h * 0.3); }
        x += w;
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
// Sichtbeton mit Schalbrettern und Wasserläufern; 128 px = 2 m
const concreteTex = (base) => {
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + Math.random() * 0.05})`; g.fillRect(0, y, 128, 7); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,42,38,${0.05 + Math.random() * 0.1})`; g.fillRect(Math.random() * 128, 0, 2 + Math.random() * 5, 30 + Math.random() * 98); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
// Lärmschutzwand auf dem Viadukt: waagrechte Aluminium-Kassetten in Sand- und Cremetönen (v = 1 oben)
const barrierTex = () => {
  const t = canvasTex(32, 128, (g) => {
    const bands = ['#e9e1c7', '#e4d9b9', '#dfd3ad', '#d9cba0', '#d2c191', '#cdb986', '#c6b07a', '#c2aa72'];
    bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 16, 32, 16); g.fillStyle = 'rgba(60,50,30,0.28)'; g.fillRect(0, i * 16 + 14.5, 32, 1.5); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, i * 16, 32, 1.5); });
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
// Verkehrszeichen 265 (zulässige Höhe) für den Scheitel der Durchfahrt
const signTex = (text) => canvasTex(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fillStyle = '#c8202a'; g.fill();
  g.beginPath(); g.arc(64, 64, 47, 0, 7); g.fillStyle = '#f6f6f2'; g.fill();
  g.fillStyle = '#111'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 66);
  g.beginPath(); g.moveTo(52, 28); g.lineTo(64, 40); g.lineTo(76, 28); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(52, 100); g.lineTo(64, 88); g.lineTo(76, 100); g.closePath(); g.fill();
});
const stripeTex = () => canvasTex(96, 16, (g) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f4f4f0' : '#d0222c'; g.fillRect(i * 16, 0, 16, 16); } });

// ---------- Bauwerk ----------
export function buildViaduktBB(scene, world) {
  if (!via.built) return;
  const geo = {}; // Material → { pos, uv }
  const P = (s, y, d) => { const [x, z] = at(s, d); return [x, deckY(s) + y, z]; };
  // Viereck a–b–c–e (lokal [s, y, d]) mit UV in Metern (eine Texturkachel = 2 m)
  const quad = (key, a, b, c, e, uv) => {
    const o = (geo[key] ||= { pos: [], uv: [] }), [A, B, C, E] = [a, b, c, e].map((p) => P(...p)), [ua, ub, uc, ue] = uv([a, b, c, e]);
    o.pos.push(...A, ...B, ...C, ...A, ...C, ...E);
    o.uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ue);
  };
  const face = (q) => q.map(([s, y]) => [s / 2, y / 2]);        // Ansichtsflächen (längs)
  const head = (q) => q.map(([, y, d]) => [d / 2, y / 2]);      // Stirnflächen (quer)
  const flat = (q) => q.map(([s, , d]) => [s / 2, d / 2]);      // waagrechte Flächen
  // Quader [a, b] × [y0, y1] × [d0, d1]; sides: welche Flächen (w/e Ansichten, s/n Stirnen, t/u oben/unten)
  const box = (key, a, b, y0, y1, d0, d1, sides = 'wesn') => {
    if (sides.includes('w')) quad(key, [b, y0, d0], [a, y0, d0], [a, y1, d0], [b, y1, d0], face);
    if (sides.includes('e')) quad(key, [a, y0, d1], [b, y0, d1], [b, y1, d1], [a, y1, d1], face);
    if (sides.includes('s')) quad(key, [a, y0, d0], [a, y0, d1], [a, y1, d1], [a, y1, d0], head);
    if (sides.includes('n')) quad(key, [b, y0, d1], [b, y0, d0], [b, y1, d0], [b, y1, d1], head);
    if (sides.includes('t')) quad(key, [a, y1, d0], [a, y1, d1], [b, y1, d1], [b, y1, d0], flat);
    if (sides.includes('u')) quad(key, [a, y0, d1], [a, y0, d0], [b, y0, d0], [b, y0, d1], flat);
  };
  const top = 0.05 - SLAB; // Unterkante der Platte
  const signs = [];
  for (const p of PARTS) {
    if (p.t === 'solid') { box(p.m, p.a, p.b, BASE, top, -WALL, WALL); continue; }
    // Segmentbogen: Kreis durch die Kämpfer und den Scheitel
    const hw = (p.b - p.a) / 2, mid = (p.a + p.b) / 2, yc = p.crown ?? CROWN, R = (hw * hw + p.rise * p.rise) / (2 * p.rise), th = Math.asin(hw / R), N = 10;
    const pt = (k) => { const a = -th + (2 * th * k) / N; return [mid + R * Math.sin(a), yc - R + R * Math.cos(a)]; };
    for (let k = 0; k < N; k++) {
      const [sa, ya] = pt(k), [sb, yb] = pt(k + 1);
      quad(p.m, [sb, yb, -WALL], [sa, ya, -WALL], [sa, top, -WALL], [sb, top, -WALL], face);
      quad(p.m, [sa, ya, WALL], [sb, yb, WALL], [sb, top, WALL], [sa, top, WALL], face);
      const u0 = (R * 2 * th * k) / N / 2, u1 = (R * 2 * th * (k + 1)) / N / 2; // Laibung: Bogenlänge × Tiefe
      quad(p.m, [sa, ya, -WALL], [sb, yb, -WALL], [sb, yb, WALL], [sa, ya, WALL], () => [[u0, -WALL / 2], [u1, -WALL / 2], [u1, WALL / 2], [u0, WALL / 2]]);
    }
    if (p.sign) signs.push([p, mid, yc]);
  }
  // Fahrbahntafel mit Gesims, an beiden Enden geschlossen
  const stations = [];
  for (let s = S0; s < S1 - 0.1; s += (S1 - S0) / 33) stations.push(s);
  stations.push(S1);
  for (let i = 1; i < stations.length; i++) {
    box('slab', stations[i - 1], stations[i], top, 0.05, -HALF, HALF, 'weu' + (i === 1 ? 's' : '') + (i === stations.length - 1 ? 'n' : ''));
    box('ballast', stations[i - 1], stations[i], top, 0.05, -HALF, HALF, 't'); // Schotterbett zwischen den Wänden
  }
  // Lärmschutzwände: Kassetten zwischen cremefarbenen Pfosten (ein Feld je Stationsabstand), direkt auf dem Plattenrand
  const wallY0 = 0.05, wallY1 = 2.35;
  for (const sg of [-1, 1]) {
    const d0 = sg * (HALF - 0.28), d1 = sg * (HALF - 0.16), da = Math.min(d0, d1), db = Math.max(d0, d1); // West- und Ostfläche
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i], uv = () => [[0, 0], [1, 0], [1, 1], [0, 1]];
      quad('barrier', [b, wallY0, da], [a, wallY0, da], [a, wallY1, da], [b, wallY1, da], uv);
      quad('barrier', [a, wallY0, db], [b, wallY0, db], [b, wallY1, db], [a, wallY1, db], uv);
      quad('post', [a, wallY1, da], [a, wallY1, db], [b, wallY1, db], [b, wallY1, da], flat);
    }
    for (const s of stations) box('post', s - 0.08, s + 0.08, wallY0, wallY1 + 0.08, Math.min(d0, d1) - 0.04, Math.max(d0, d1) + 0.04, 'wesnt');
  }

  const mats = {
    stone: new THREE.MeshLambertMaterial({ map: ashlarTex([[150, 84, 66, 0.5], [168, 108, 90, 0.3], [132, 108, 98, 0.2]], '#4a3530'), side: THREE.DoubleSide }),
    ashlar: new THREE.MeshLambertMaterial({ map: ashlarTex([[196, 184, 160, 0.6], [182, 168, 146, 0.25], [170, 120, 100, 0.15]], '#6a6458', 5, 0.08), side: THREE.DoubleSide }),
    conc: new THREE.MeshLambertMaterial({ map: concreteTex('#b7b1a3'), side: THREE.DoubleSide }),
    slab: new THREE.MeshLambertMaterial({ map: concreteTex('#a29f96'), side: THREE.DoubleSide }),
    barrier: new THREE.MeshLambertMaterial({ map: barrierTex(), side: THREE.DoubleSide }),
    post: new THREE.MeshLambertMaterial({ color: 0xe9e2cc, side: THREE.DoubleSide }),
    ballast: new THREE.MeshLambertMaterial({ color: 0x8a7d70, side: THREE.DoubleSide }),
  };
  const group = new THREE.Group();
  for (const k in geo) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(geo[k].pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(geo[k].uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats[k]);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  // Höhenschilder und rot-weiße Leitmale über den beiden Durchfahrten, auf beiden Seiten
  const stripe = new THREE.MeshBasicMaterial({ map: stripeTex() });
  for (const [p, mid, yc] of signs) {
    const disc = new THREE.MeshBasicMaterial({ map: signTex(p.sign), transparent: true });
    for (const sg of [-1, 1]) {
      const [ux, uz] = dirOf(seg(mid)), ry = Math.atan2(-uz * sg, ux * sg); // Fläche schaut quer nach außen
      const put = (mesh, s, y) => { const [x, z] = at(s, sg * (WALL + 0.04)); mesh.position.set(x, deckY(s) + y, z); mesh.rotation.y = ry; group.add(mesh); };
      put(new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), disc), mid + sg * 0.9, yc + 0.5);
      put(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.2), stripe), mid - sg * 0.3, yc + 0.5);
    }
  }
  // Bügelgeländer an der Gasse im Osten: dahinter fällt der Boden zu den Bögen ab (Street View)
  const steel = new THREE.MeshLambertMaterial({ color: 0x8d9296 }), fence = [];
  const bar = (a, b, w, h) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.BoxGeometry(w, h, L);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    fence.push(g);
  };
  for (let i = 1; i < FENCE.length; i++) {
    const [ax, az] = FENCE[i - 1], [bx, bz] = FENCE[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2), pts = [];
    for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; pts.push([x, world.heightAt(x, z), z]); }
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = pts[k];
      bar([x, y - 0.3, z], [x, y + (k % 2 ? 1.0 : 1.25), z], 0.07, 0.07); // jeder zweite Pfosten überragt den Holm (Bügel)
      if (k) for (const h of [0.2, 0.6, 1.0]) bar([pts[k - 1][0], pts[k - 1][1] + h, pts[k - 1][2]], [x, y + h, z], 0.05, 0.05);
    }
    const nx = -(bz - az) / L * 0.08, nz = (bx - ax) / L * 0.08;
    world.addObstacle([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], 1.1);
  }
  const fm = new THREE.Mesh(mergeGeometries(fence), steel);
  fm.castShadow = true;
  group.add(fm);
  scene.add(group);
}
