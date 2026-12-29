// Osterbrunnen: Die Dorfgemeinschaft schmückt den historischen Dorfbrunnen (dorfbrunnen.js) – „nicht nur an Ostern“.
// Vorlage ist der echte Schmuck auf Street View (April 2022): Strohhase im Nest auf dem Steg, große bemalte Holzeier im
// Stroh, Eierketten mit Schleifen am Brunnenstock, Blumenkästen und -schalen auf dem Rand. Dazu, wie bei Osterbrunnen
// üblich, Girlanden aus Buchs um den Trog und eine Krone aus Buchsbögen über dem Stock.
// Der Schmuck hängt nur für diese Spieler:in: im Frühling je nach Stand der Aufgabe 52 (quests/osterbrunnen.js), nach
// ihrem Abschluss auch Geranien im Sommer, Erntegaben im Herbst, Tannengrün mit Lichtern im Winter. Einige Spieltage nach
// der letzten Pflege lassen die Frühlingsblumen die Köpfe hängen, dann lohnt sich „Nochmal“ am Aushang.
// Im Frühling außerdem: Hühner, Nester und Bäuerin auf dem Hofgut im St. Alban, Maltisch vor dem Kindergarten,
// Gärtner:in mit Buchsgirlanden und Blumenkisten vor dem Verkaufshaus. Wer am geschmückten Brunnen vorbeiläuft, bleibt
// ab und zu stehen und sagt etwas dazu. Jede Schmuckstufe ist ein Mesh, die Eier sind zwei InstancedMeshes.
import * as THREE from 'three';
import { BRUNNEN, B, Kit, LIFT } from '../dorfbrunnen.js';
import { canvasTex } from '../bauteile.js';
import { ITEMS } from '../carry.js';
import { buildPerson, animateWalk, OUTFITS } from '../person.js';
import { OUTFIT_FROM } from '../belohnungen.js';
import { P as kiga, A as KA } from '../kindergarten-site.js';
import { P as GP, A as GA } from '../gaertnerei-site.js';
import { spieltag } from '../zeit.js';

const { W, L, H, steg, stock: [SX, SZ] } = BRUNNEN;
export const STUFEN = { girlande: 1, krone: 2, eier: 4, hase: 8, blumen: 16 };
export const ALLES = 31;
const WELK_NACH = 8; // Spieltage (ein echter Tag) bis die Blumen welken

// Orte der Stationen
export const HOF = { nester: [[-197.4, -4.0], [-193.2, 2.6], [-186.2, 1.0]], frau: [-194.4, -3.9] };
export const TISCH = kiga(14.5, 5);
export const GAERTNER = { figur: GP(-21.4, 12.5), kisten: GP(-21.4, 16.4), stand: GP(-22, 14.9) };
// Eier, die der Wind bei der Brunnenpflege heruntergeweht hat (auf dem Pflaster)
export const LOSE = [B(-0.75, -0.25), B(-0.7, 2.3), B(2.75, 1.0), B(2.6, 2.5), B(0.15, -1.05)];

const BUNT = [0xe8364a, 0xf6c324, 0x2f6fd8, 0x3fae5a, 0xf07d2a, 0xe86aa8, 0x8a4fc4, 0x35b8c8];
const BUCHS = [0x3f7a34, 0x55913f, 0x2f6430], TANNE = [0x2c5a3a, 0x3b6e45, 0x234a30];
const ns = (m) => { m.material.userData.noSeason = true; return m; };
const lauf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- Gegenstände und Kleidung ----------
const kiste = (k, c) => { k.box(0.5, 0.03, 0.34, c, 0, 0.015, 0); for (const s of [-1, 1]) { k.box(0.5, 0.14, 0.02, c, 0, 0.08, s * 0.16); k.box(0.02, 0.14, 0.34, c, s * 0.24, 0.08, 0); } };
const korb = (k, y) => { k.add(new THREE.CylinderGeometry(0.13, 0.1, 0.1, 10), 0xb98a4a, 0, y, 0); k.add(new THREE.TorusGeometry(0.13, 0.012, 5, 12, Math.PI), 0x9a6e38, 0, y + 0.04, 0); };
const ei = (k, x, y, z, c, s = 0.03) => k.add(new THREE.SphereGeometry(s, 7, 6).scale(1, 1.3, 1), c, x, y, z);
Object.assign(ITEMS, {
  huehnereier: { name: 'Korb frische Eier', icon: '🥚', hold: 'hand', build(g) {
    const k = new Kit(); korb(k, 0);
    for (let i = 0; i < 7; i++) ei(k, Math.cos(i * 0.9) * 0.07 * (i > 0), 0.065, Math.sin(i * 0.9) * 0.07 * (i > 0), i % 3 ? 0xe2b98c : 0xf4ead8);
    g.add(ns(k.mesh()));
  } },
  ostereier: { name: 'Bemalte Ostereier', icon: '🥚', hold: 'hand', build(g) {
    const k = new Kit(); korb(k, 0);
    for (let i = 0; i < 7; i++) ei(k, Math.cos(i * 0.9) * 0.07 * (i > 0), 0.065, Math.sin(i * 0.9) * 0.07 * (i > 0), BUNT[i]);
    g.add(ns(k.mesh()));
  } },
  strohhase: { name: 'Strohhase', icon: '🐇', hold: 'arms', build(g) { const k = new Kit(); hase(k, 0, 0, 0, 0); g.add(ns(k.mesh())); } },
  buchsgirlanden: { name: 'Buchsgirlanden', icon: '🌿', hold: 'arms', build(g) {
    const k = new Kit(), r = lauf(5); kiste(k, 0x8a6a48);
    for (let i = 0; i < 90; i++) blatt(k, (r() - 0.5) * 0.46, 0.13 + r() * 0.12, (r() - 0.5) * 0.3, BUCHS, r, 0.07);
    g.add(ns(k.mesh()));
  } },
  osterblumen: { name: 'Kiste Frühlingsblumen', icon: '🌷', hold: 'arms', build(g) {
    const k = new Kit(); kiste(k, 0x2f3a2c); strauss(k, 0, 0.14, 0, 0.2, 0.13, 0.16, FRUEHLING, 22, lauf(9)); g.add(ns(k.mesh()));
  } },
});
OUTFITS.osterkranz = { name: 'Osterkranz', build(g) { // Buchskranz mit Blüten und kleinen Eiern auf dem Haar
  const k = new Kit(), r = lauf(3);
  for (let i = 0; i < 80; i++) { const a = (i / 80) * 6.283; blatt(k, Math.cos(a) * 0.25, 2.07 + (r() - 0.5) * 0.07, Math.sin(a) * 0.25, BUCHS, r, 0.075); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; ei(k, Math.cos(a) * 0.29, 2.08, Math.sin(a) * 0.29, i % 2 ? 0xfdf4dc : BUNT[(i / 2) % 8], i % 2 ? 0.028 : 0.036); }
  g.add(k.mesh());
} };
OUTFIT_FROM.osterkranz = { quest: 'osterbrunnen' };

// ---------- Bausteine für den Schmuck ----------
function blatt(k, x, y, z, farben, r, len = 0.1) {
  k.add(new THREE.TetrahedronGeometry(1).scale(len * 0.35, len * 0.7, len * 0.35), farben[Math.floor(r() * farben.length)], x, y, z, r() * 3, r() * 6, r() * 3);
}
function schleife(k, x, y, z, ry, c, s = 1) {
  const dreh = (dx, dy, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), y + dy, z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  for (const d of [-1, 1]) {
    k.add(new THREE.ConeGeometry(0.055 * s, 0.13 * s, 5).scale(1, 1, 0.45).rotateZ(d * 1.75), c, ...dreh(d * 0.075 * s, 0.02 * s, 0.01), 0, ry);
    k.add(new THREE.BoxGeometry(0.035 * s, 0.2 * s, 0.008).rotateZ(d * 0.25), c, ...dreh(d * 0.035 * s, -0.11 * s, 0.01), 0, ry);
  }
  k.add(new THREE.IcosahedronGeometry(0.026 * s, 0), c, ...dreh(0, 0, 0.02));
}
// Durchhängende Bögen rund um den Trog: [Anfang, Ende] außen an der Wand, dreh = Blick nach außen
const seite = (a, b, n, ry) => Array.from({ length: n }, (_, i) => ({ a: [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], b: [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n], ry }));
const D = 0.09;
const BOEGEN = [...seite([-D, 0], [-D, L], 3, -Math.PI / 2), ...seite([W + D, 0], [W + D, L], 3, Math.PI / 2),
  ...seite([0, L + D], [W, L + D], 2, 0), ...seite([0, -D], [SX - 0.3, -D], 1, Math.PI), ...seite([SX + 0.3, -D], [W, -D], 1, Math.PI)];
const auf = (o, t) => [o.a[0] + (o.b[0] - o.a[0]) * t, H - 0.03 - 0.26 * 4 * t * (1 - t) * Math.min(1, Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1])), o.a[1] + (o.b[1] - o.a[1]) * t];
function girlanden(farben, band, r) {
  const k = new Kit();
  for (const o of BOEGEN) {
    const n = Math.round(Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) * 62);
    for (let i = 0; i <= n; i++) { const [x, y, z] = auf(o, i / n); blatt(k, x + (r() - 0.5) * 0.08, y + (r() - 0.5) * 0.09, z + (r() - 0.5) * 0.08, farben, r, 0.12); }
    schleife(k, o.a[0] + Math.sin(o.ry) * 0.07, H - 0.02, o.a[1] + Math.cos(o.ry) * 0.07, o.ry, band[0], 1.15);
    schleife(k, o.b[0] + Math.sin(o.ry) * 0.07, H - 0.02, o.b[1] + Math.cos(o.ry) * 0.07, o.ry, band[1], 1.15);
  }
  return k;
}
// Krone: Buchsring um das Gesims, vier Bögen, die sich über der Pyramide treffen, obenauf eine Schleife
const KR = 0.52, KY = 2.08, bogen = (a, t) => [SX + Math.cos(a) * KR * Math.cos(t * Math.PI / 2) ** 0.8, KY + 0.86 * Math.sin(t * Math.PI / 2), SZ + Math.sin(a) * KR * Math.cos(t * Math.PI / 2) ** 0.8];
function krone(farben, band, r) {
  const k = new Kit(), e = (v) => (r() - 0.5) * v;
  for (let i = 0; i < 230; i++) { const a = (i / 230) * 6.283; blatt(k, SX + Math.cos(a) * KR + e(0.09), KY + e(0.1), SZ + Math.sin(a) * KR + e(0.09), farben, r, 0.12); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 62; i++) { const [x, y, z] = bogen(Math.PI / 4 + (j * Math.PI) / 2, i / 61); blatt(k, x + e(0.07), y + e(0.07), z + e(0.07), farben, r, 0.11); }
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) schleife(k, SX + Math.sin(ry) * (KR + 0.07), KY - 0.02, SZ + Math.cos(ry) * (KR + 0.07), ry, band[0], 1.5);
  for (const ry of [0, Math.PI / 2]) schleife(k, SX, KY + 0.94, SZ, ry, band[1], 1.9);
  return k;
}
// Blumen: s = [Farbe, Form] – 0 Polster (Primeln, Hornveilchen), 1 Tulpe, 2 Osterglocke
const FRUEHLING = [[0xe8344e, 1], [0xf9d52e, 2], [0xf28ab8, 1], [0x7a5ac8, 0], [0xfdf6e8, 0], [0xf6a52a, 0], [0xf9d52e, 0]];
function strauss(k, x, y, z, rx, rz, h, sorten, n, r, welk = false) {
  const gruen = welk ? [0x8a8048, 0x77703c, 0x9a8a50] : [0x4f8f3c, 0x3f7a34, 0x69a548];
  for (let i = 0; i < n * 2; i++) k.add(new THREE.ConeGeometry(0.018, h * (0.7 + r() * 0.5), 3), gruen[i % 3], x + (r() * 2 - 1) * rx, y + h * 0.35, z + (r() * 2 - 1) * rz, (r() - 0.5) * (welk ? 1.8 : 0.7), 0, (r() - 0.5) * (welk ? 1.8 : 0.7));
  for (let i = 0; i < n; i++) {
    const [c, form] = sorten[Math.floor(r() * sorten.length)], bx = x + (r() * 2 - 1) * rx, bz = z + (r() * 2 - 1) * rz;
    const by = y + (form ? h * (0.95 + r() * 0.35) : h * (0.55 + r() * 0.25)) * (welk ? 0.6 : 1), farbe = welk ? new THREE.Color(c).lerp(new THREE.Color(0x6e5a34), 0.68) : c;
    if (form === 1) k.add(new THREE.OctahedronGeometry(0.034).scale(1, 1.45, 1), farbe, bx, by, bz, welk ? 1.6 : 0, r() * 3);
    else if (form === 2) {
      k.add(new THREE.ConeGeometry(0.048, 0.02, 6), farbe, bx, by, bz, 1.1, r() * 6.28);
      k.add(new THREE.IcosahedronGeometry(0.017, 0), welk ? farbe : 0xf08a1c, bx, by + 0.012, bz);
    } else k.add(new THREE.IcosahedronGeometry(0.034, 0).scale(1, 0.6, 1), farbe, bx, by, bz);
  }
}
const kasten = (k, x, z, w, d, c = 0x4a352e) => k.box(w, 0.14, d, c, x, H + 0.07, z);
function blumen(welk) { // Kästen auf dem West- und Ostrand, Schalen auf Süd- und Nordrand, wie auf dem Foto
  const k = new Kit(), r = lauf(77);
  for (const [x, z, w, d] of [[0.11, 0.62, 0.17, 0.72], [0.11, 2.12, 0.17, 0.72], [W - 0.11, 0.7, 0.17, 0.72], [W - 0.11, 2.1, 0.17, 0.72], [W / 2, L - 0.11, 0.9, 0.17]]) {
    kasten(k, x, z, w, d);
    strauss(k, x, H + 0.13, z, w / 2 + 0.02, d / 2 + 0.02, 0.2, FRUEHLING, 34, r, welk);
  }
  for (const [x, z] of [[0.45, 0.12], [1.85, 0.12]]) { // weiße Schalen neben dem Stock
    k.add(new THREE.CylinderGeometry(0.17, 0.11, 0.13, 12), 0xeceae4, x, H + 0.065, z);
    strauss(k, x, H + 0.12, z, 0.13, 0.13, 0.17, [[0xf06a9a, 0], [0xf9a8c4, 1], [0xfdf6e8, 0]], 20, r, welk);
  }
  return k;
}
// Strohhase, gut 60 cm mit Ohren: Rumpf, Kopf, zwei lange Ohren aus gebundenem Stroh, rote Schleife
function hase(k, x, y, z, ry) {
  const r = lauf(41), STROH = [0xd8b56a, 0xc79f52, 0xe6c981, 0xb98f45], c = Math.cos(ry), s = Math.sin(ry);
  const at = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c];
  const teil = (px, py, pz, rx, h, rz, n) => {
    k.add(new THREE.IcosahedronGeometry(1, 1).scale(rx, h, rz), STROH[1], ...at(px, py, pz), 0, ry);
    for (let i = 0; i < n; i++) { // Halme auf der Oberfläche
      const a = r() * 6.283, b = Math.acos(r() * 2 - 1), nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a);
      k.add(new THREE.BoxGeometry(0.008, 0.1 + r() * 0.06, 0.008), STROH[i % 4], ...at(px + nx * rx, py + ny * h, pz + nz * rz), (r() - 0.5) * 1.5, r() * 3, (r() - 0.5) * 1.5);
    }
  };
  teil(0, 0.15, 0, 0.15, 0.17, 0.14, 90);
  teil(0, 0.37, 0.02, 0.1, 0.105, 0.1, 50);
  for (const d of [-1, 1]) teil(d * 0.055, 0.59, -0.01, 0.034, 0.17, 0.028, 34);
  for (const d of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.016, 0), 0x241a12, ...at(d * 0.045, 0.4, 0.112));
  k.add(new THREE.IcosahedronGeometry(0.018, 0), 0x8a4a3a, ...at(0, 0.36, 0.125));
  schleife(k, ...at(0, 0.27, 0.13), ry, 0xd8242e, 1);
}
function hasennest() {
  const k = new Kit(), r = lauf(19), y = H - 0.04, STROH = [0xb5803c, 0xcf9d4e, 0x9a6a30, 0xe0b868];
  for (let i = 0; i < 420; i++) k.add(new THREE.BoxGeometry(0.16 + r() * 0.16, 0.009, 0.009), STROH[i % 4], 0.24 + r() * (W - 0.48), y + r() * 0.09, steg + (r() - 0.5) * 0.26, 0, r() * 3, (r() - 0.5) * 0.7);
  hase(k, 1.2, y + 0.05, steg, -Math.PI / 2 - 0.5);
  // große bemalte Holzeier im Stroh
  for (const [x, c, c2] of [[0.42, 0xe8a01e, 0x8a2a8a], [0.8, 0x2a48b8, 0xf0d030], [1.62, 0xd83a34, 0xf6e6b0]]) {
    k.add(new THREE.SphereGeometry(0.09, 10, 8).scale(0.45, 1.4, 1), c, x, y + 0.17, steg - 0.06, 0, 0.35);
    for (const dy of [-0.045, 0.01, 0.065]) k.add(new THREE.SphereGeometry(0.091, 10, 3, 0, 6.283, 1.45, 0.2).scale(0.47, 1.4, Math.sqrt(1 - (dy / 0.13) ** 2)), c2, x, y + 0.17 + dy, steg - 0.06, 0, 0.35);
  }
  for (let i = 0; i < 9; i++) ei(k, 0.35 + r() * 1.45, y + 0.1, steg + (r() < 0.5 ? -0.09 : 0.1), BUNT[i % 8], 0.026);
  return k;
}
// Eierketten: im Buchs verteilt, dazu Ketten, die vom Kronenring und an den Bögen herunterhängen
function eierplaetze() {
  const e = [], r = lauf(63), faden = new Kit();
  for (const o of BOEGEN) for (let i = 1; i < 9; i++) { const [x, y, z] = auf(o, i / 9); e.push([x + Math.sin(o.ry) * 0.075, y - 0.03 + (i % 2) * 0.05, z + Math.cos(o.ry) * 0.075]); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; e.push([SX + Math.cos(a) * (KR + 0.075), KY + (i % 2 ? 0.045 : -0.04), SZ + Math.sin(a) * (KR + 0.075)]); }
  for (let j = 0; j < 4; j++) for (let i = 1; i < 9; i++) { const a = Math.PI / 4 + (j * Math.PI) / 2, [x, y, z] = bogen(a, i / 9.6); e.push([x + Math.cos(a) * 0.075, y + 0.03, z + Math.sin(a) * 0.075]); }
  for (let j = 0; j < 8; j++) {
    const a = Math.PI / 8 + (j * Math.PI) / 4, x = SX + Math.cos(a) * KR, z = SZ + Math.sin(a) * KR, n = j % 2 ? 4 : 6;
    for (let i = 0; i < n; i++) e.push([x, KY - 0.14 - i * 0.105, z]);
    faden.box(0.006, n * 0.105 + 0.08, 0.006, 0xc0392b, x, KY - 0.05 - (n * 0.105) / 2, z);
  }
  return { e, r, faden };
}
const eiTex = (art) => canvasTex(64, 64, (g) => { // hell, die Grundfarbe kommt vom Ei
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  if (art) { g.fillStyle = '#5a5a70'; g.fillRect(0, 22, 64, 4); g.fillRect(0, 40, 64, 4); g.lineWidth = 3; g.strokeStyle = '#6a6a80'; g.beginPath(); for (let x = 0; x <= 64; x += 8) g.lineTo(x, x % 16 ? 29 : 37); g.stroke(); }
  else { g.fillStyle = '#66667c'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc((i % 6) * 11 + 5 + (Math.floor(i / 6) % 2) * 5, 14 + Math.floor(i / 6) * 12, 2.4, 0, 7); g.fill(); } }
});

const SPRUECHE = [
  'Lueg emol, dr Brunne! So schön isch er no nie gsi.', 'Wie viel Eier sin des ächt? Ich ha bi hundert ufghört zelle.',
  'Des hän d Chinder vom Kindergarte gmolt. S blaue isch vo minere Enkelin!', 'Dr Strohhas luegt mich a. Ich glaub, er will e Riebli.',
  'Z Bamlach chönne mir ebbe nit numme Wii, mir chönne au Brunne.', 'E Foto! Des schick i mim Vetter uf Schliege, der wird neidisch.',
];
const SPRUECHE_JAHR = {
  sommer: ['Die Geranie am Brunne! Do wird’s eim ganz warm ums Herz.', 'Schön, dass öbber dr Brunne au im Summer pflegt.'],
  herbst: ['Kürbis am Brunne – jetz isch Herbscht, do cha me nüt mache.', 'Erntedank am Dorfbrunne. S fehlt numme no e Glas Neue Süeße.'],
  winter: ['Tannegrüen un Liechtli am Brunne … do wird’s eim ganz wiehnächtlig.', 'Bi uns isch dr Brunne s ganz Johr schön, nit numme an Oschtere!'],
};
const WELK = ['Oje, d Blüemli am Brunne lön d Chöpf hänge. Do sott emol öbber gieße.', 'Dr Brunne chönnt wieder e weng Pflege vertrage, gäll?'];

export default function (ctx) {
  const { scene, world } = ctx;
  let season = 'sommer', maske = -1;

  // ---------- Schmuck am Brunnen ----------
  const teile = {};
  const haenge = (id, k, opts) => { const m = k.isObject3D ? k : k.mesh(opts); m.visible = false; if (m.material && !opts?.jahreszeit) ns(m); BRUNNEN.group.add(m); return (teile[id] = m); };
  haenge('girlande', girlanden(BUCHS, [0xf4c21e, 0xe23a4a], lauf(101)));
  haenge('krone', krone(BUCHS, [0xf4c21e, 0xe23a4a], lauf(202)));
  haenge('hase', hasennest());
  haenge('blumen', blumen(false));
  haenge('welk', blumen(true));
  const E = new THREE.Group(), { e, r, faden } = eierplaetze(), eGeo = new THREE.SphereGeometry(0.036, 9, 7).scale(1, 1.32, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color();
  for (const art of [0, 1]) {
    const pl = e.filter((_, i) => i % 2 === art), im = new THREE.InstancedMesh(eGeo, new THREE.MeshLambertMaterial({ map: eiTex(art) }), pl.length);
    pl.forEach(([x, y, z], i) => {
      im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5)), new THREE.Vector3().setScalar(0.9 + r() * 0.3)));
      im.setColorAt(i, C.set(BUNT[(i * 3 + art) % 8]));
    });
    im.castShadow = true;
    im.computeBoundingSphere();
    E.add(ns(im));
  }
  E.add(ns(faden.mesh()));
  haenge('eier', E);

  // Sommer: Geranienkästen außen am Trog; Herbst: Kürbisse, Mais, Trauben, Astern; Winter: Tanne, rote Schleifen, Lichter
  { const k = new Kit(), g = lauf(12), GER = [[0xd8202c, 0], [0xe8364a, 0], [0xf0608a, 0]];
    for (const [x, z, w, d] of [[-0.13, 0.7, 0.17, 0.8], [-0.13, 1.95, 0.17, 0.8], [W + 0.13, 0.7, 0.17, 0.8], [W + 0.13, 1.95, 0.17, 0.8], [W / 2, L + 0.13, 0.9, 0.17]]) {
      k.box(w, 0.16, d, 0x5a3a2c, x, H - 0.12, z);
      strauss(k, x, H - 0.05, z, w / 2 + 0.06, d / 2 + 0.03, 0.26, GER, 46, g);
      strauss(k, x, H - 0.2, z, w / 2 + 0.07, d / 2, 0.16, GER, 18, g); // hängende Triebe
    }
    haenge('sommer', k); }
  { const k = new Kit(), g = lauf(33);
    const kuerbis = (x, y, z, s, c) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.add(new THREE.SphereGeometry(s * 0.62, 7, 6).scale(1, 1.15, 1), c, x + Math.cos(a) * s * 0.45, y + s * 0.65, z + Math.sin(a) * s * 0.45); } k.add(new THREE.CylinderGeometry(s * 0.09, s * 0.14, s * 0.5, 5), 0x6a6a34, x, y + s * 1.45, z, 0.25); };
    for (const [x, z, s, c] of [[0.13, 0.25, 0.15, 0xe07a1c], [0.12, 1.35, 0.11, 0xd8a23a], [0.13, 2.6, 0.16, 0xd8621a], [W - 0.13, 0.4, 0.12, 0xe8902a], [W - 0.13, 2.45, 0.15, 0xe07a1c], [W / 2 + 0.2, L - 0.12, 0.12, 0x8a9a4a]]) kuerbis(x, H, z, s, c);
    for (const [x, z, s, c] of [[-0.35, -0.12, 0.24, 0xe07a1c], [2.42, 2.7, 0.22, 0xd8621a], [2.5, 2.25, 0.15, 0xd8a23a]]) kuerbis(x, world.heightAt(...B(x, z)) - BRUNNEN.y0 + LIFT, z, s, c);
    for (let i = 0; i < 160; i++) k.add(new THREE.BoxGeometry(0.2, 0.01, 0.01), [0xcf9d4e, 0xb5803c, 0xe0b868][i % 3], 0.24 + g() * (W - 0.48), H - 0.03 + g() * 0.06, steg + (g() - 0.5) * 0.24, 0, g() * 3, (g() - 0.5) * 0.6);
    for (let i = 0; i < 5; i++) k.add(new THREE.CylinderGeometry(0.02, 0.035, 0.24, 7), 0xf0b92e, 0.45 + i * 0.09, H + 0.05, steg + (g() - 0.5) * 0.08, 1.4, g() - 0.5); // Maiskolben
    for (const x of [1.15, 1.35]) for (let i = 0; i < 26; i++) k.add(new THREE.IcosahedronGeometry(0.024, 0), i % 3 ? 0x4a2a5a : 0x6a3a72, x + (g() - 0.5) * 0.13, H + 0.02 + g() * 0.08, steg + (g() - 0.5) * 0.17);
    for (const z of [0.75, 2.0]) { k.add(new THREE.CylinderGeometry(0.13, 0.1, 0.16, 10), 0xa8543a, 0.11, H + 0.08, z); strauss(k, 0.11, H + 0.15, z, 0.14, 0.16, 0.16, [[0x9a4ab0, 0], [0xc87ad8, 0], [0xe8b83a, 0]], 34, g); }
    haenge('herbst', k); }
  { const W3 = new THREE.Group();
    W3.add(girlanden(TANNE, [0xb8182a, 0xb8182a], lauf(404)).mesh(), krone(TANNE, [0xb8182a, 0xb8182a], lauf(505)).mesh());
    const l = [];
    for (const o of BOEGEN) for (let i = 1; i < 7; i++) { const [x, y, z] = auf(o, i / 7); l.push([x + Math.sin(o.ry) * 0.06, y, z + Math.cos(o.ry) * 0.06]); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const a = Math.PI / 4 + (j * Math.PI) / 2, [x, y, z] = bogen(a, i / 8); l.push([x + Math.cos(a) * 0.05, y, z + Math.sin(a) * 0.05]); }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.017, 0), new THREE.MeshBasicMaterial({ color: 0xffdf94 }), l.length);
    l.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p)));
    im.computeBoundingSphere();
    W3.add(ns(im));
    haenge('winter', W3, { jahreszeit: true }); }

  // Wasserstrahl aus dem Rohr mit Ringen auf dem Becken (im Winter abgestellt)
  const strahlTex = canvasTex(16, 64, (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(235,246,255,${0.3 + Math.random() * 0.6})`; g.fillRect(Math.random() * 16, Math.random() * 64, 2, 6 + Math.random() * 14); } }, true);
  const strahl = ns(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.44, 7, 1, true), new THREE.MeshLambertMaterial({ map: strahlTex, color: 0xe8f4ff, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  strahl.position.set(SX, H + 0.06, SZ + 0.62);
  const ringe = [0, 0.5].map((phase) => {
    const m = ns(new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdcecf4, transparent: true, depthWrite: false })));
    m.position.set(SX, H - 0.15, SZ + 0.62);
    m.phase = phase;
    return m;
  });
  const wasser = new THREE.Group();
  wasser.add(strahl, ...ringe);
  BRUNNEN.group.add(wasser);

  // Heruntergewehte Eier (Brunnenpflege)
  const lose = LOSE.map(([x, z], i) => { const m = ns(new THREE.Mesh(eGeo.clone().rotateZ(1.4).scale(1.5, 1.5, 1.5), new THREE.MeshLambertMaterial({ color: BUNT[i] }))); m.position.set(x, world.heightAt(x, z) + LIFT + 0.05, z); m.visible = false; scene.add(m); return m; });

  // ---------- Stationen (nur im Frühling) ----------
  const nurFruehling = new THREE.Group();
  scene.add(nurFruehling);
  const figur = ([x, z], shirt, [fx, fz], seed) => {
    const m = buildPerson(lauf(seed), shirt);
    m.position.set(x, world.groundAt(x, z, world.heightAt(x, z) + 1), z);
    m.rotation.y = Math.atan2(fx - x, fz - z);
    animateWalk(m, 0, 0);
    m.traverse((o) => o.isMesh && ns(o)); // grüne Kleidung blüht nicht
    nurFruehling.add(m);
    return { mesh: m };
  };
  // Hofgut im St. Alban: Bäuerin, Hühner, drei Strohnester in Holzkisten
  const bauer = figur(HOF.frau, 0x4a7a5a, [-191, 4], 88);
  { const m = new Kit(); m.box(0.5, 0.75, 0.02, 0xe8e2d0, 0, 0.85, 0.19); m.box(0.62, 0.05, 0.38, 0xe8e2d0, 0, 1.18, 0); m.add(new THREE.CylinderGeometry(0.36, 0.38, 0.03, 14), 0xd9b566, 0, 2.06, 0); m.add(new THREE.CylinderGeometry(0.2, 0.23, 0.15, 12), 0xd9b566, 0, 2.14, 0); bauer.mesh.add(ns(m.mesh())); } // Schürze, Strohhut
  const nester = HOF.nester.map(([x, z], n) => {
    const k = new Kit(), g = lauf(n + 7), y = world.heightAt(x, z) + 0.03;
    k.box(0.6, 0.04, 0.45, 0x8a6a48, 0, 0.02, 0);
    for (const s of [-1, 1]) { k.box(0.6, 0.18, 0.03, 0x9a7650, 0, 0.1, s * 0.21); k.box(0.03, 0.18, 0.45, 0x8a6a48, s * 0.29, 0.1, 0); }
    for (let i = 0; i < 110; i++) { const a = g() * 6.283, d = 0.1 + g() * 0.14; k.add(new THREE.BoxGeometry(0.16, 0.01, 0.01), [0xd8b56a, 0xc79f52, 0xe6c981][i % 3], Math.cos(a) * d, 0.1 + d * 0.5, Math.sin(a) * d * 0.75, 0, a + 1.57 + (g() - 0.5), (g() - 0.5) * 0.6); }
    const kist = k.mesh(), eier = new Kit();
    for (let i = 0; i < 4; i++) ei(eier, Math.cos(i * 1.57) * 0.05, 0.17, Math.sin(i * 1.57) * 0.05, i % 2 ? 0xe2b98c : 0xf4ead8, 0.034);
    const em = ns(eier.mesh());
    for (const m of [kist, em]) { m.position.set(x, y, z); m.rotation.y = n * 1.3 + 0.4; nurFruehling.add(m); }
    return em;
  });
  const HUHN = [0xf2ece0, 0xb0642e, 0x6a4028, 0xf2ece0, 0xc88040];
  const huehner = HUHN.map((c, i) => {
    const k = new Kit();
    k.add(new THREE.IcosahedronGeometry(1, 1).scale(0.1, 0.11, 0.16), c, 0, 0.24, 0);
    k.add(new THREE.ConeGeometry(0.07, 0.2, 5), c, 0, 0.34, -0.16, -0.7);
    k.add(new THREE.CylinderGeometry(0.035, 0.06, 0.16, 6), c, 0, 0.35, 0.12, 0.25);
    k.add(new THREE.IcosahedronGeometry(0.05, 1), c, 0, 0.44, 0.15);
    k.box(0.015, 0.05, 0.07, 0xd02828, 0, 0.5, 0.15);
    k.add(new THREE.ConeGeometry(0.016, 0.05, 4), 0xe0a030, 0, 0.43, 0.215, Math.PI / 2);
    for (const s of [-1, 1]) k.box(0.015, 0.16, 0.015, 0xd8a838, s * 0.045, 0.08, 0);
    const m = ns(k.mesh());
    nurFruehling.add(m);
    return { m, x: -196 + i * 0.8, z: -1 + (i % 3) * 1.2, a: i * 1.7, t: i, tx: null };
  });
  // Kindergarten: niedriger Maltisch mit Farbtöpfen, Eierkarton, drei Kinder
  const tisch = new THREE.Group();
  tisch.position.set(TISCH[0], world.heightAt(...TISCH), TISCH[1]);
  tisch.rotation.y = -KA;
  nurFruehling.add(tisch);
  { const k = new Kit();
    k.box(1.9, 0.05, 0.75, 0xd9b27a, 0, 0.56, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.06, 0.55, 0.06, 0xb98a55, sx * 0.86, 0.27, sz * 0.3);
    k.box(1.5, 0.004, 0.55, 0xf4f1e6, 0, 0.587, 0); // Zeitungspapier
    BUNT.slice(0, 6).forEach((c, i) => { const x = -0.6 + i * 0.24; k.add(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), 0xf4f4f4, x, 0.62, 0.22); k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 8), c, x, 0.657, 0.22); });
    k.box(0.32, 0.05, 0.22, 0x9a9488, 0.72, 0.61, -0.12);
    tisch.add(ns(k.mesh())); }
  const malEier = Array.from({ length: 6 }, (_, i) => { const m = ns(new THREE.Mesh(eGeo, new THREE.MeshLambertMaterial({ color: 0xf4ead8 }))); m.position.set(-0.6 + i * 0.22, 0.64, -0.02); m.visible = false; tisch.add(m); return m; });
  const kinder = [[-0.65, 0xf2c230, 5], [0, 0xe84393, 17], [0.62, 0x2ec4b6, 29]].map(([x, c, seed]) => {
    const m = buildPerson(lauf(seed * 997), c);
    m.scale.setScalar(0.55);
    m.position.set(x, 0, -0.62);
    m.armL.rotation.x = -0.9; m.armR.rotation.x = -1.0;
    m.traverse((o) => o.isMesh && ns(o));
    tisch.add(m);
    return { mesh: { get position() { return m.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.95, 0)); } }, m }; // Sprechblase auf Kinderhöhe
  });
  // Gärtnerei: Gärtner:in, Kiste mit Buchsgirlanden, Kisten mit Frühlingsblumen
  const gaertner = figur(GAERTNER.figur, 0x2f7a3c, GP(-24, 13), 131);
  { const k = new Kit(), g = lauf(55), y = 0;
    for (let i = 0; i < 3; i++) { const o = new Kit(); kiste(o, i ? 0x2f3a2c : 0x8a6a48);
      if (i) strauss(o, 0, 0.13, 0, 0.21, 0.14, 0.18, FRUEHLING, 26, g); else for (let j = 0; j < 130; j++) blatt(o, (g() - 0.5) * 0.48, 0.12 + g() * 0.16, (g() - 0.5) * 0.32, BUCHS, g, 0.09);
      for (const q of o.parts) { q.translate((i - 1) * 0.58, y, 0); k.parts.push(q); } }
    const m = ns(k.mesh());
    m.position.set(GAERTNER.kisten[0], world.groundAt(...GAERTNER.kisten, world.heightAt(...GAERTNER.kisten) + 1), GAERTNER.kisten[1]);
    m.rotation.y = GA;
    nurFruehling.add(m); }

  // ---------- Stand der Aufgabe → Schmuck ----------
  const stand = () => ctx.quests?.state?.quests?.osterbrunnen;
  const runde = () => ctx.quests?.state?.auftraege?.osterbrunnen?.run;
  const welk = () => { const s = stand(); if (s?.status !== 'done') return false; const l = runde(); return l ? !l.data?.gesetzt : spieltag() - (s.data?.gepflegt ?? spieltag()) >= WELK_NACH; };
  function schmuecken() {
    const s = stand(), fertig = s?.status === 'done', l = runde();
    const m = season === 'fruehling' ? (fertig ? ALLES : s?.data?.stufen ?? 0) : fertig ? ALLES : 0, w = m & STUFEN.blumen && welk();
    const eier = season === 'fruehling' && l ? 31 & ~(l.data?.lose ?? 0) : 0, key = m + 64 * !!w + 128 * eier + 8192 * ['fruehling', 'sommer', 'herbst', 'winter'].indexOf(season);
    if (key === maske) return;
    maske = key;
    const fr = season === 'fruehling';
    for (const id of Object.keys(STUFEN)) teile[id].visible = fr && !!(m & STUFEN[id]) && !(id === 'blumen' && w);
    teile.welk.visible = fr && !!w;
    for (const id of ['sommer', 'herbst', 'winter']) teile[id].visible = season === id && m === ALLES;
    lose.forEach((o, i) => { o.visible = !!(eier & (1 << i)); });
  }

  // ---------- Vorbeikommende ----------
  const mitte = B(W / 2, L / 2), cool = new Map();
  let pruef = 0, t = 0, queue = [];
  function passanten() {
    const s = stand(), q = ctx.quests, pl = ctx.player;
    if (!q?.ansehen || q.state.ansehen < 0 || q.ansehen.bm || pl.car || Math.hypot(pl.pos.x - mitte[0], pl.pos.z - mitte[1]) > 28) return;
    if (s?.status !== 'done' && !((s?.data?.stufen ?? 0) & (STUFEN.krone | STUFEN.eier))) return;
    if (season !== 'fruehling' && s?.status !== 'done') return;
    for (const p of q.ansehen.walkers()) {
      if (Math.hypot(p.x - mitte[0], p.z - mitte[1]) > 9 || (cool.get(p) ?? 0) > t || Math.random() > 0.5) continue;
      cool.set(p, t + 90);
      p.pause = Math.max(p.pause, 6);
      p.facing = Math.atan2(mitte[0] - p.x, mitte[1] - p.z);
      if (!queue.length) queue = (season !== 'fruehling' ? SPRUECHE_JAHR[season] : welk() ? WELK : SPRUECHE).slice().sort(() => Math.random() - 0.5);
      q.ansehen.cool.set(p, q.ansehen.t + 45); // nicht gleich danach noch grüßen
      if (q.sprueche) q.sprueche.cool = Math.max(q.sprueche.cool, 12);
      q.ansehen.say(p, queue.pop(), false, 5.5);
      pruef = 12;
      return;
    }
  }

  // Tisch und Kinder stehen nur im Frühling da: Figur an der Kante hinausschieben statt festes Hindernis
  const schieb = (player) => {
    if (player.car) return;
    const c = Math.cos(KA), s = Math.sin(KA), dx = player.pos.x - TISCH[0], dz = player.pos.z - TISCH[1], u = dx * c + dz * s, v = -dx * s + dz * c;
    if (Math.abs(u) > 1.25 || v > 0.68 || v < -1.2) return;
    const raus = Math.min(0.68 - v, v + 1.2, 1.25 - Math.abs(u)); // zur nächsten Kante
    const [nu, nv] = raus === 0.68 - v ? [u, 0.68] : raus === v + 1.2 ? [u, -1.2] : [Math.sign(u) * 1.25, v];
    player.pos.x = TISCH[0] + nu * c - nv * s; player.pos.z = TISCH[1] + nu * s + nv * c;
  };

  let malt = 0;
  return {
    bauer, kinder, gaertner, nester,
    // Kinder malen: rest = verbleibender Anteil 1 … 0, Eier werden nacheinander bunt
    malen(anzahl, bunt) { malEier.forEach((m, i) => { m.visible = i < anzahl; m.material.color.set(i < bunt ? BUNT[(i * 3) % 8] : 0xf4ead8); }); malt = anzahl && bunt < anzahl ? 1 : 0; },
    setSeason(key) {
      season = key;
      queue = [];
      nurFruehling.visible = key === 'fruehling';
      BRUNNEN.oleander.visible = key !== 'winter';
      wasser.visible = key !== 'winter';
      schmuecken();
    },
    update(dt, input, player) {
      t += dt;
      schmuecken();
      const px = player.pos.x, pz = player.pos.z, nah = Math.hypot(px - mitte[0], pz - mitte[1]) < 90;
      if (nah && wasser.visible) {
        strahlTex.offset.y = (t * 2.2) % 1;
        for (const m of ringe) { const p = (t * 0.7 + m.phase) % 1; m.scale.set(0.04 + p * 0.3, 1, 0.04 + p * 0.3); m.material.opacity = 0.5 * (1 - p); }
      }
      if ((pruef -= dt) <= 0) { pruef = 1.5; passanten(); }
      if (season !== 'fruehling') return;
      if (Math.hypot(px - TISCH[0], pz - TISCH[1]) < 60) {
        schieb(player);
        kinder.forEach(({ m }, i) => { m.armR.rotation.x = -1.0 + (malt ? Math.sin(t * 9 + i * 2) * 0.16 : 0); m.rotation.y = Math.sin(t * 0.7 + i * 2.1) * 0.25; });
      }
      if (Math.hypot(px + 192, pz) < 80) for (const h of huehner) { // scharren, ein paar Schritte, vor der Figur ausweichen
        const d = Math.hypot(px - h.x, pz - h.z);
        if ((h.t -= dt) <= 0 || (d < 1.1 && !player.car && !h.flucht)) {
          h.flucht = d < 1.1;
          const a = h.flucht ? Math.atan2(h.x - px, h.z - pz) : Math.random() * 6.283, w = 0.8 + Math.random() * 1.5;
          h.tx = Math.max(-197, Math.min(-192.3, h.x + Math.sin(a) * w)); h.tz = Math.max(-3, Math.min(2.4, h.z + Math.cos(a) * w));
          h.t = h.flucht ? 0.8 : 2 + Math.random() * 4;
        }
        const dx = (h.tx ?? h.x) - h.x, dz = (h.tz ?? h.z) - h.z, l = Math.hypot(dx, dz), geht = l > 0.06;
        if (geht) { const v = Math.min(l, dt * (h.flucht ? 2.4 : 0.55)); h.x += (dx / l) * v; h.z += (dz / l) * v; h.a = Math.atan2(dx, dz); }
        h.m.position.set(h.x, world.heightAt(h.x, h.z) + 0.03 + (geht ? Math.abs(Math.sin(t * 14)) * 0.02 : 0), h.z);
        h.m.rotation.set(geht ? 0 : Math.max(0, Math.sin(t * 2.3 + h.x * 9)) ** 6 * 0.7, h.a, 0, 'YXZ'); // picken
      }
    },
  };
}
