// Bauteile der Schlosserei (braeuche/schlosser.js): die Werkstücke, die man bei Kienzler Metalltechnik baut und im
// Dorf montiert (verzinkter Stahl, wie die Ausstellungsgeländer vor der Halle), die Arbeitsplätze in der Ladezone
// unter Tor 1 (Bandsäge mit Rollenbahn, Absaugung und Schweißvorhang am Schweißtisch, Werkbank mit Schraubstock und
// Schleifbock, Auftragsbrett mit Betriebszeiten) und der Pritschenwagen der Firma (Art 'pritsche', fahrbar).
// Alles aus Quadern, Rohren und Kugeln, je Material zu einem Mesh zusammengefasst.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS } from '../vehicles.js';
import { canvasTex } from '../bauteile.js';

const lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
export const M = {
  galv: lam(0xb5babd), stahl: lam(0x6d6f72), dunkel: lam(0x33373b), schwarz: lam(0x1c1e20), blau: lam(0x2a6fb0),
  gelb: lam(0xe8b51e), rot: lam(0xc8342c), orange: lam(0xe8781e), holz: lam(0xa9824e), weiss: lam(0xf1f1ee),
  gruen: lam(0x2f6a48), kanne: lam(0x3f8a3a), heu: lam(0xcdb45a), gold: lam(0xc9a23a), gummi: lam(0x1b1b1b),
  glas: lam(0x24313d), grau: lam(0x8d9296), beton: lam(0x9b9993),
  vorhang: lam(0xd9601a, { transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
};

const Y = new THREE.Vector3(0, 1, 0);
// Sammelt Geometrien je Material; at(matrix, fn) baut einen Teil gedreht/verschoben
export class Bau {
  constructor() { this.geos = new Map(); this.m = new THREE.Matrix4(); this.t = new THREE.Matrix4(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); }
  add(mat, geo) {
    geo.applyMatrix4(this.m);
    if (!this.geos.has(mat)) this.geos.set(mat, []);
    this.geos.get(mat).push(geo);
    return this;
  }
  at(matrix, fn) { const alt = this.m.clone(); this.m.multiply(matrix); fn(); this.m.copy(alt); }
  box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d).applyMatrix4(this.t.makeRotationFromEuler(this.e.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)));
  }
  // Rundrohr von a nach b
  rohr(mat, r, a, b, seg = 7) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    this.t.makeRotationFromQuaternion(this.q.setFromUnitVectors(Y, d.normalize())).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(mat, new THREE.CylinderGeometry(r, r, L, seg).applyMatrix4(this.t));
  }
  // Rohrzug durch mehrere Punkte
  zug(mat, r, pts, seg = 7) { for (let i = 1; i < pts.length; i++) this.rohr(mat, r, pts[i - 1], pts[i], seg); return this; }
  kugel(mat, r, x, y, z, sy = 1) { return this.add(mat, new THREE.SphereGeometry(r, 8, 6).scale(1, sy, 1).translate(x, y, z)); }
  zyl(mat, r0, r1, h, x, y, z, seg = 10, rx = 0, rz = 0) {
    return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg).applyMatrix4(this.t.makeRotationFromEuler(this.e.set(rx, 0, rz, 'XYZ')).setPosition(x, y, z)));
  }
  mesh(parent = new THREE.Group()) {
    for (const [mat, geos] of this.geos) {
      const m = new THREE.Mesh(mergeGeometries(geos), mat);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
    }
    return parent;
  }
}

// ---------- Werkstücke (Ursprung unten in der Mitte, Vorderseite nach +z) ----------
// hw/hd: halbe Breite und Tiefe für das Hindernis, h: Höhe
export const MASS = {
  buegel: { hw: 0.5, hd: 0.55, h: 0.9 }, radstaender: { hw: 0.4, hd: 1.15, h: 0.6 }, kannen: { hw: 0.75, hd: 0.2, h: 1.6 },
  handlauf: { hw: 0.7, hd: 0.08, h: 1.0 }, gelaender: { hw: 0.6, hd: 0.08, h: 1.0 }, raufe: { hw: 1.0, hd: 1.0, h: 2.2 },
  meister: { hw: 1.75, hd: 0.35, h: 1.9 },
};

function buegel(b) { // zwei Anlehnbügel hintereinander, je ein gebogenes Rohr mit Knieholm
  for (const z of [-0.45, 0.45]) {
    b.zug(M.galv, 0.024, [[-0.4, 0, z], [-0.4, 0.72, z], [-0.37, 0.8, z], [-0.3, 0.85, z], [0.3, 0.85, z], [0.37, 0.8, z], [0.4, 0.72, z], [0.4, 0, z]]);
    b.rohr(M.galv, 0.016, [-0.4, 0.42, z], [0.4, 0.42, z]);
    for (const x of [-0.4, 0.4]) b.box(M.galv, 0.13, 0.012, 0.13, x, 0.006, z);
  }
}
function radstaender(b) { // Reihenparker: zwei Bodenschienen, fünf Vorderradbügel abwechselnd hoch und tief
  for (const x of [-0.26, 0.26]) b.box(M.galv, 0.05, 0.04, 2.2, x, 0.02, 0);
  for (let i = 0; i < 5; i++) {
    const z = -0.88 + i * 0.44, top = i % 2 ? 0.58 : 0.42;
    for (const dz of [-0.035, 0.035]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; pts.push([-0.26 * Math.cos(a), 0.04 + top * Math.sin(a), z + dz]); }
      b.zug(M.galv, 0.012, pts, 5);
    }
  }
  for (const z of [-1.08, 1.08]) b.box(M.galv, 0.6, 0.04, 0.05, 0, 0.02, z);
}
function kannen(b, deko) { // Gießkannenständer: Rahmen mit zwei Hakenleisten, darauf grüne Kannen
  for (const x of [-0.65, 0.65]) { b.box(M.galv, 0.05, 1.5, 0.05, x, 0.75, 0); b.box(M.galv, 0.14, 0.012, 0.34, x, 0.006, 0); }
  b.box(M.galv, 1.35, 0.05, 0.05, 0, 1.5, 0);
  for (const y of [0.78, 1.26]) {
    b.box(M.galv, 1.3, 0.04, 0.03, 0, y, 0);
    for (let i = 0; i < 4; i++) { const x = -0.48 + i * 0.32; b.box(M.galv, 0.015, 0.015, 0.1, x, y, 0.06); b.box(M.galv, 0.015, 0.05, 0.015, x, y + 0.02, 0.11); }
  }
  if (!deko) return;
  for (const [x, y] of [[-0.48, 1.26], [-0.16, 1.26], [0.48, 1.26], [-0.16, 0.78], [0.16, 0.78]]) {
    b.zyl(M.kanne, 0.1, 0.11, 0.24, x, y - 0.2, 0.16, 9);
    b.rohr(M.kanne, 0.018, [x + 0.09, y - 0.26, 0.16], [x + 0.3, y - 0.06, 0.16], 5);
    b.zug(M.kanne, 0.012, [[x - 0.08, y - 0.1, 0.16], [x - 0.1, y + 0.0, 0.14], [x, y + 0.03, 0.1], [x + 0.06, y - 0.08, 0.16]], 5);
  }
}
function handlauf(b, fall = 0.5) { // Handlauf an einer kurzen Treppe: zwei Pfosten, Rohr mit Gefälle, Enden nach unten gebogen
  const L = 1.25, y = (x) => 0.95 - fall * ((x + 0.1) / (L + 0.2));
  for (const x of [0.1, L - 0.1]) { b.rohr(M.galv, 0.022, [x, -0.7, 0], [x, y(x) - 0.02, 0]); b.box(M.galv, 0.12, 0.012, 0.12, x, x < 0.5 ? 0.006 : -fall + 0.006, 0); }
  b.zug(M.galv, 0.024, [[-0.16, y(-0.1) - 0.14, 0], [-0.1, y(-0.1), 0], [L + 0.1, y(L + 0.1), 0], [L + 0.16, y(L + 0.1) - 0.14, 0]]);
  b.rohr(M.galv, 0.012, [0.1, y(0.1) - 0.45, 0], [L - 0.1, y(L - 0.1) - 0.45, 0]);
}
function gelaender(b) { // Treppengeländer am Altbau: anthrazit, Flachstahl-Handlauf, Füllstäbe
  const L = 1.1;
  for (const x of [-L / 2, L / 2]) { b.box(M.dunkel, 0.04, 1.3, 0.04, x, 0.35, 0); b.kugel(M.dunkel, 0.035, x, 1.03, 0); }
  b.box(M.dunkel, L + 0.16, 0.025, 0.06, 0, 0.96, 0);
  b.box(M.dunkel, L, 0.03, 0.02, 0, 0.9, 0);
  b.box(M.dunkel, L, 0.03, 0.02, 0, 0.14, 0);
  for (let i = 1; i < 9; i++) b.box(M.dunkel, 0.014, 0.76, 0.014, -L / 2 + (L * i) / 9, 0.52, 0);
}
function raufe(b, deko) { // Heuraufe mit Dach: Trog, Fressgitter rundum, grünes Blechdach
  const s = 0.9;
  for (const x of [-s, s]) for (const z of [-s, s]) b.box(M.galv, 0.06, 2.0, 0.06, x, 1.0, z);
  b.box(M.galv, 1.86, 0.04, 1.86, 0, 0.36, 0);
  for (const y of [0.4, 1.25]) for (const k of [-s, s]) { b.box(M.galv, 1.8, 0.05, 0.05, 0, y, k); b.box(M.galv, 0.05, 0.05, 1.8, k, y, 0); }
  for (let i = 1; i < 6; i++) for (const k of [-s, s]) { const p = -s + i * 0.3; b.rohr(M.galv, 0.012, [p, 0.4, k], [p, 1.25, k], 5); b.rohr(M.galv, 0.012, [k, 0.4, p], [k, 1.25, p], 5); }
  for (const k of [-1, 1]) b.box(M.gruen, 2.3, 0.03, 1.25, 0, 2.2, k * 0.56, k * 0.36);
  b.box(M.galv, 2.3, 0.05, 0.05, 0, 2.42, 0);
  if (deko) { b.box(M.heu, 1.6, 0.75, 1.6, 0, 0.76, 0); b.box(M.heu, 1.2, 0.2, 1.3, 0.1, 1.2, -0.05, 0, 0.3); }
}
// Meisterstück: zweiflügliges Hoftor mit Bogen, Stäben mit Spitzen und einer Rebranke mit goldenen Trauben
function meister(b) {
  for (const x of [-1.62, 1.62]) { b.box(M.dunkel, 0.14, 1.75, 0.14, x, 0.875, 0); b.box(M.dunkel, 0.2, 0.05, 0.2, x, 1.775, 0); b.kugel(M.gold, 0.09, x, 1.88, 0); b.box(M.dunkel, 0.3, 0.02, 0.3, x, 0.01, 0); }
  const fluegel = () => { // Angel bei x = 0, Flügel nach +x, 1,5 m breit
    const top = (x) => 1.3 + 0.38 * Math.sin((x / 1.5) * Math.PI / 2);
    b.box(M.dunkel, 0.04, top(0) - 0.12, 0.04, 0.02, (top(0) + 0.12) / 2, 0);
    b.box(M.dunkel, 0.04, top(1.5) - 0.12, 0.04, 1.48, (top(1.5) + 0.12) / 2, 0);
    b.box(M.dunkel, 1.5, 0.04, 0.03, 0.75, 0.14, 0);
    b.box(M.dunkel, 1.5, 0.03, 0.03, 0.75, 0.62, 0);
    const bogen = [];
    for (let k = 0; k <= 8; k++) { const x = (k / 8) * 1.5; bogen.push([x, top(x), 0]); }
    b.zug(M.dunkel, 0.02, bogen, 5);
    for (let i = 1; i < 12; i++) { const x = i * 0.125; b.box(M.dunkel, 0.016, top(x) - 0.14 + 0.1, 0.016, x, (top(x) + 0.24) / 2, 0); b.kugel(M.gold, 0.022, x, top(x) + 0.12, 0, 1.8); }
    const ranke = [];
    for (let k = 0; k <= 12; k++) { const x = 0.08 + (k / 12) * 1.34; ranke.push([x, 0.98 + 0.13 * Math.sin(k * 1.05), 0.03]); }
    b.zug(M.dunkel, 0.014, ranke, 5);
    for (const [x, y, s] of [[0.32, 1.1, 1], [0.78, 0.84, -1], [1.2, 1.12, 1]]) {
      b.box(M.dunkel, 0.16, 0.012, 0.13, x, y + 0.06 * s, 0.04, Math.PI / 2, 0, 0.5 * s);                 // Rebblatt
      for (let i = 0; i < 6; i++) b.kugel(M.gold, 0.028, x + 0.12 + (i % 3 - 1) * 0.045, y - 0.08 * s - Math.floor(i / 3) * 0.05 - (i === 4 ? 0.05 : 0), 0.045); // Traube
    }
  };
  const m4 = new THREE.Matrix4();
  b.at(m4.makeRotationY(-0.42).setPosition(-1.55, 0, 0), fluegel);
  b.at(new THREE.Matrix4().makeRotationY(Math.PI + 0.42).setPosition(1.55, 0, 0), fluegel);
}
const BAUEN = { buegel, radstaender, kannen, handlauf, gelaender, raufe, meister };

// deko: Zubehör, das erst am Montageort dazukommt (Gießkannen, Heu); name/guete: Tafel am Meisterstück
export function werkstueck(typ, { deko = false, name, guete } = {}) {
  const b = new Bau();
  BAUEN[typ](b, deko);
  const g = b.mesh();
  if (typ === 'meister' && name) {
    const tex = canvasTex(256, 160, (c) => {
      c.fillStyle = '#2d3135'; c.fillRect(0, 0, 256, 160);
      c.strokeStyle = '#c9a23a'; c.lineWidth = 5; c.strokeRect(6, 6, 244, 148);
      c.fillStyle = '#e9d9a8'; c.textAlign = 'center';
      c.font = 'bold 26px Georgia, serif'; c.fillText('Meisterstück', 128, 42);
      c.font = 'bold 24px Arial'; c.fillText(String(name).slice(0, 18), 128, 80);
      c.font = '17px Arial'; c.fillText('Kienzler Metalltechnik', 128, 110);
      if (guete) c.fillText(`Güte ${String(guete).replace('.', ',')} %`, 128, 136);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.35), new THREE.MeshLambertMaterial({ map: tex }));
    p.position.set(2.15, 0.78, 0.2);
    p.rotation.x = -0.35;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), M.dunkel);
    st.position.set(2.15, 0.35, 0.14);
    g.add(p, st);
  }
  return g;
}

// ---------- Arbeitsplätze in der Ladezone (Koordinaten der Halle: u entlang der Front, v in die Tiefe) ----------
export const SAEGE_U = 2.3, SAEGE_V = 3.6;   // Sägeblatt
export const TISCH = [14.48, 6];             // vorhandener Schweißtisch (kienzler.js), Platte auf 0,89 m
export const BANK_U = 16.5, BANK_V = 3.6;    // Schraubstock an der Werkbank
export const BRETT_V = 1.25;                 // Auftragsbrett an der östlichen Seitenwand der Ladezone

const brettTex = () => canvasTex(256, 192, (g) => {
  g.fillStyle = '#7a5a36'; g.fillRect(0, 0, 256, 192);
  g.fillStyle = '#b98f5c'; g.fillRect(8, 8, 240, 176);
  g.fillStyle = '#2b2f33'; g.fillRect(8, 8, 240, 30);
  g.fillStyle = '#f3efe2'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('AUFTRÄGE', 128, 30);
  [[20, 48, 64, 58, '#fff7b0'], [94, 46, 70, 84, '#f6f2e4'], [174, 50, 62, 50, '#dfeaf6'], [22, 116, 60, 58, '#f6f2e4'], [172, 110, 66, 64, '#ffd9c2']].forEach(([x, y, w, h, c], i) => {
    g.fillStyle = c; g.fillRect(x, y, w, h);
    g.fillStyle = '#0006'; for (let l = 0; l < Math.floor(h / 12) - 1; l++) g.fillRect(x + 6, y + 14 + l * 11, w - 12 - (l % 2) * 14, 3);
    g.fillStyle = ['#c0392b', '#2e86de', '#27ae60', '#e67e22', '#8e44ad'][i]; g.beginPath(); g.arc(x + w / 2, y + 5, 4, 0, 7); g.fill();
  });
});
const zeitenTex = (von, bis) => canvasTex(192, 224, (g) => {
  g.fillStyle = '#fbfbf9'; g.fillRect(0, 0, 192, 224);
  g.strokeStyle = '#e8781e'; g.lineWidth = 8; g.strokeRect(4, 4, 184, 216);
  g.fillStyle = '#e8781e'; g.font = 'bold italic 44px Georgia, serif'; g.textAlign = 'center'; g.fillText('KK', 96, 52);
  g.fillStyle = '#2d3135'; g.font = 'bold 22px Arial'; g.fillText('Werkstatt', 96, 86);
  g.font = '17px Arial'; g.fillText('Betriebszeit', 96, 116);
  g.font = 'bold 34px Arial'; g.fillText(`${von} – ${bis} Uhr`, 96, 156);
  g.font = '15px Arial'; g.fillText('Aufträge am Brett', 96, 188); g.fillText('nebenan', 96, 206);
});
const massTex = () => canvasTex(512, 16, (g) => { // Maßband: 1,6 m, Strich alle 5 cm, lang alle 10 cm
  g.fillStyle = '#f0c818'; g.fillRect(0, 0, 512, 16);
  g.fillStyle = '#1c1e20';
  for (let i = 0; i <= 32; i++) g.fillRect(Math.min(510, i * 16), 0, 2, i % 2 ? 7 : 16);
});

// Baut alles in die Gruppe g (Hallenkoordinaten, y absolut); fl(u, v) = Bodenhöhe. Gibt die beweglichen Teile zurück.
export function baueWerkstatt(g, fl, zeiten) {
  const b = new Bau(), teile = {};
  // --- Bandsäge mit Rollenbahn an der westlichen Seitenwand ---
  { const u = SAEGE_U, f = fl(u, SAEGE_V), v0 = 0.35, v1 = 5.25, vm = (v0 + v1) / 2;
    for (const du of [-0.27, 0.27]) b.box(M.galv, 0.05, 0.08, v1 - v0, u + du, f + 0.8, vm);
    for (let v = v0 + 0.25; v < v1; v += 1.15) for (const du of [-0.27, 0.27]) b.box(M.dunkel, 0.05, 0.78, 0.05, u + du, f + 0.39, v);
    for (let v = v0 + 0.15; v < v1; v += 0.3) if (Math.abs(v - SAEGE_V) > 0.2) b.zyl(M.grau, 0.04, 0.04, 0.5, u, f + 0.84, v, 8, 0, Math.PI / 2);
    b.box(M.blau, 1.0, 0.78, 0.62, u - 0.05, f + 0.39, SAEGE_V);                       // Maschinenständer
    b.box(M.dunkel, 0.9, 0.06, 0.5, u - 0.05, f + 0.81, SAEGE_V);
    b.box(M.gelb, 0.12, 0.5, 0.12, u - 0.52, f + 1.05, SAEGE_V + 0.2);                 // Drehpunkt des Sägearms
    b.box(M.rot, 0.1, 0.12, 0.1, u + 0.5, f + 0.72, SAEGE_V - 0.38);                   // Not-Aus
    b.box(M.dunkel, 0.5, 0.42, 0.7, u, f + 0.21, v1 + 0.5);                            // Kiste für die Zuschnitte
    const band = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.05).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: massTex() }));
    band.rotation.y = Math.PI / 2;                                                       // Länge entlang v
    band.position.set(u + 0.33, f + 0.845, SAEGE_V + 0.8);
    g.add(band);
    // Sägearm: schwenkt um die Achse entlang v nach unten (rotation.z)
    const arm = new THREE.Group(), ab = new Bau();
    ab.box(M.blau, 0.95, 0.16, 0.2, 0.5, 0.05, 0);
    ab.box(M.blau, 0.3, 0.3, 0.26, 0.2, 0.2, 0);                                        // Motor
    ab.box(M.stahl, 0.62, 0.3, 0.012, 0.56, -0.14, -0.2);                               // Sägeband
    ab.box(M.gelb, 0.66, 0.06, 0.05, 0.56, 0.04, -0.2);                                 // Schutz
    ab.box(M.schwarz, 0.04, 0.04, 0.3, 1.0, 0.1, -0.05);                                // Griff
    ab.mesh(arm);
    arm.position.set(u - 0.52, f + 1.2, SAEGE_V + 0.2);
    g.add(arm);
    teile.arm = arm; }

  // --- Schweißplatz: Absaugung über dem Tisch, Schweißvorhang zur Fahrgasse, Gasflasche ---
  { const [tu, tv] = TISCH, f = fl(tu, tv);
    b.zug(M.grau, 0.09, [[tu + 0.3, f + 3.2, 7.92], [tu + 0.3, f + 3.0, 7.2], [tu + 0.1, f + 2.35, 6.5], [tu, f + 1.95, 6.25]], 8);
    b.zyl(M.grau, 0.1, 0.3, 0.26, tu, f + 1.82, 6.22, 10);                              // Absaughaube
    b.box(M.grau, 0.4, 0.5, 0.3, tu + 0.3, f + 3.3, 7.8);
    const vu = tu - 1.22;
    for (const v of [5.15, 7.5]) { b.box(M.dunkel, 0.05, 1.95, 0.05, vu, f + 0.975, v); b.box(M.dunkel, 0.4, 0.03, 0.05, vu, f + 0.015, v); }
    b.box(M.dunkel, 0.05, 0.05, 2.4, vu, f + 1.95, 6.325);
    for (let i = 0; i < 7; i++) b.box(M.vorhang, 0.012, 1.62, 0.31, vu, f + 1.1, 5.33 + i * 0.33);
    b.zyl(M.grau, 0.11, 0.11, 1.25, tu + 2.05, f + 0.63, 6.75, 10);                    // Schutzgasflasche
    b.zyl(M.schwarz, 0.05, 0.09, 0.16, tu + 2.05, f + 1.33, 6.75, 8);
    b.box(M.dunkel, 0.3, 0.04, 0.3, tu + 2.05, f + 0.02, 6.75);
    b.box(M.dunkel, 0.3, 0.4, 0.3, tu - 0.7, f + 0.2, 7.3);                             // Hocker
  }

  // --- Werkbank mit Schraubstock, Schleifbock und Lochwand an der östlichen Seitenwand ---
  { const u = BANK_U, f = fl(u, BANK_V), v0 = 2.6, v1 = 4.6, vm = (v0 + v1) / 2;
    b.box(M.holz, 0.8, 0.06, v1 - v0, u, f + 0.9, vm);
    for (const v of [v0 + 0.08, v1 - 0.08]) for (const du of [-0.33, 0.33]) b.box(M.dunkel, 0.06, 0.87, 0.06, u + du, f + 0.435, v);
    b.box(M.blau, 0.7, 0.55, 0.6, u, f + 0.55, v0 + 0.45);                              // Schubladenblock
    for (const y of [0.42, 0.6, 0.74]) b.box(M.grau, 0.02, 0.02, 0.3, u - 0.36, f + y, v0 + 0.45);
    b.box(M.dunkel, 0.22, 0.1, 0.16, u - 0.22, f + 0.98, BANK_V);                       // Schraubstock
    for (const dv of [-0.11, 0.11]) b.box(M.blau, 0.2, 0.2, 0.05, u - 0.22, f + 1.08, BANK_V + dv);
    b.rohr(M.grau, 0.012, [u - 0.4, f + 1.02, BANK_V - 0.3], [u - 0.4, f + 1.02, BANK_V - 0.02], 5);
    b.box(M.gruen, 0.22, 0.2, 0.2, u, f + 1.03, v1 - 0.4);                              // Schleifbock
    for (const dv of [-0.17, 0.17]) b.zyl(M.grau, 0.11, 0.11, 0.04, u, f + 1.06, v1 - 0.4 + dv, 12, Math.PI / 2);
    b.box(M.grau, 0.03, 0.85, v1 - v0, u + 0.43, f + 1.6, vm);                          // Lochwand
    [[0.3, 0.3, 0.05, M.rot], [0.6, 0.38, 0.04, M.gelb], [0.9, 0.3, 0.06, M.dunkel], [1.25, 0.42, 0.04, M.blau], [1.6, 0.26, 0.08, M.dunkel]]
      .forEach(([dv, h, w, m]) => b.box(m, 0.03, h, w, u + 0.4, f + 1.62 + (0.4 - h) / 2, v0 + dv));
  }
  b.mesh(g);

  // --- Auftragsbrett und Schild mit den Betriebszeiten ---
  { const u = 16.94, f = fl(u, BRETT_V);
    const brett = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshLambertMaterial({ map: brettTex() }));
    brett.position.set(u, f + 1.6, BRETT_V);
    brett.rotation.y = -Math.PI / 2;
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.56), new THREE.MeshLambertMaterial({ map: zeitenTex(...zeiten) }));
    schild.position.set(u, f + 1.68, BRETT_V - 0.95);
    schild.rotation.y = -Math.PI / 2;
    g.add(brett, schild); }
  return teile;
}

// ---------- Pritschenwagen (fährt die Werkstücke aus) ----------
let LOGO = null;
const logoTex = () => canvasTex(256, 96, (g) => {
  g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#e8781e'; g.font = 'bold italic 54px Georgia, serif'; g.fillText('KK', 8, 62);
  g.fillStyle = '#3a3a3a'; g.font = 'bold 19px Arial'; g.fillText('KIENZLER', 104, 36); g.fillText('METALLTECHNIK', 104, 60);
  g.font = '13px Arial'; g.fillText('Bamlach', 104, 80);
});
function pritscheMesh() {
  const g = new THREE.Group(), b = new Bau();
  g.wheels = [];
  b.box(M.dunkel, 1.86, 0.26, 5.6, 0, 0.56, 0);                         // Rahmen, Stoßfänger
  b.box(M.weiss, 1.92, 0.52, 0.85, 0, 0.96, 2.36);                      // Motorhaube
  b.box(M.weiss, 1.96, 1.3, 1.5, 0, 1.56, 1.3);                         // Fahrerhaus
  b.box(M.orange, 1.98, 0.14, 1.52, 0, 1.08, 1.3);                      // Firmenstreifen
  b.box(M.glas, 1.76, 0.62, 0.05, 0, 1.9, 2.04);                        // Frontscheibe
  for (const x of [-0.985, 0.985]) b.box(M.glas, 0.03, 0.55, 0.95, x, 1.9, 1.42);
  b.box(M.glas, 1.5, 0.45, 0.03, 0, 1.95, 0.545);
  b.box(M.grau, 2.02, 0.08, 3.45, 0, 0.92, -1.2);                       // Pritsche
  for (const x of [-0.99, 0.99]) b.box(M.galv, 0.04, 0.36, 3.45, x, 1.14, -1.2);
  b.box(M.galv, 2.02, 0.36, 0.04, 0, 1.14, -2.91);
  b.box(M.galv, 2.02, 0.5, 0.04, 0, 1.21, 0.51);
  for (const x of [-0.92, 0.92]) b.box(M.dunkel, 0.06, 1.35, 0.06, x, 1.63, 0.46); // Stirngitter für lange Profile
  b.box(M.dunkel, 1.9, 0.06, 0.06, 0, 2.3, 0.46);
  b.box(M.dunkel, 1.9, 0.04, 0.04, 0, 1.85, 0.46);
  b.box(M.orange, 0.2, 0.1, 0.16, 0, 2.28, 1.3);                        // Rundumleuchte
  b.mesh(g);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  LOGO ??= new THREE.MeshLambertMaterial({ map: logoTex() });
  for (const e of [-1, 1]) add(new THREE.PlaneGeometry(1.05, 0.4), LOGO, e * 0.992, 1.42, 1.3).rotation.y = (e * Math.PI) / 2;
  for (const x of [-0.66, 0.66]) {
    add(new THREE.BoxGeometry(0.34, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), x, 1.02, 2.79);
    add(new THREE.BoxGeometry(0.2, 0.14, 0.05), new THREE.MeshBasicMaterial({ color: 0xc0201a }), x * 1.3, 0.78, -2.8);
  }
  const rim = lam(0xb8bcc0);
  for (const x of [-0.84, 0.84]) for (const [z, front] of [[2.0, true], [-1.75, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateZ(Math.PI / 2), M.gummi);
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10).rotateZ(Math.PI / 2), rim));
    pivot.add(w);
    Object.assign(pivot, { front, wheel: w, radius: 0.36 });
    g.add(pivot);
    g.wheels.push(pivot);
  }
  g.bed = new THREE.Group(); // hier liegt das Werkstück
  g.bed.position.set(0, 0.96, -1.2);
  g.add(g.bed);
  return g;
}
KINDS.pritsche = { halfLen: 2.85, halfW: 1.02, wheelbase: 3.75, maxSpeed: 28, accel: 6, brake: 16, rev: 5,
  circles: [1.7, 0, -1.7], r: 1.05, npcSpeed: 12, camDist: 10.5, mesh: pritscheMesh };

// ---------- Funken (Säge, Schweißen, Flex): ein Punktewolken-Objekt für alle ----------
export class Funken {
  constructor(scene, n = 220) {
    this.n = n;
    this.pos = new Float32Array(n * 3).fill(-1e4);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.next = 0;
    this.alive = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffc866, size: 0.02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.pts.frustumCulled = false;
    this.pts.visible = false;
    scene.add(this.pts);
  }
  // n Funken ab p in Richtung d (Weltkoordinaten), streu = Streuung, v = Tempo
  emit(p, d, n, v = 3, streu = 0.6) {
    for (let k = 0; k < n; k++) {
      const i = this.next = (this.next + 1) % this.n, s = v * (0.4 + Math.random() * 0.8);
      this.pos.set(p, i * 3);
      this.vel[i * 3] = (d[0] + (Math.random() - 0.5) * streu) * s;
      this.vel[i * 3 + 1] = (d[1] + (Math.random() - 0.5) * streu) * s;
      this.vel[i * 3 + 2] = (d[2] + (Math.random() - 0.5) * streu) * s;
      this.life[i] = 0.25 + Math.random() * 0.45;
    }
    this.alive = 1;
    this.pts.visible = true;
  }
  update(dt) {
    if (!this.pts.visible) return;
    let lebt = false;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      if ((this.life[i] -= dt) <= 0) { this.pos[j + 1] = -1e4; continue; }
      lebt = true;
      this.vel[j + 1] -= 6 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    if (!lebt) this.pts.visible = false;
  }
}
