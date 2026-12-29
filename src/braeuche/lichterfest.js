// Lichterfest im Kurpark Bad Bellingen (Aufgabe 53). Vorlage: jedes Jahr an einem Samstag im Juli lädt die Gemeinde in den
// Kurpark ein (2026 zum 52. Mal, 17 bis 2 Uhr) – lange mit Tausenden Windlichtern auf der trockenen Wiese und an den Wegen
// (Herzen und Flaggen aus Lichtern), dazu angeleuchtete Bäume, Lampions und Leuchtbälle, eine Festmeile der Vereine,
// Musik im Pavillon und ein großes Feuerwerk. Wege, Weiher und die große Wiese nördlich vom Spielplatz nach OSM und Luftbild.
//
// Ein Sommertag im Spiel: ab 15 Uhr stehen Buden, Masten und Kisten da (Aufbau). Ab 19 Uhr stellen die Helfer:innen die
// Becher auf – am Weg, um den Weiher, auf der Wiese als Herz, badische Flagge und Noten. In der Dämmerung (21:15) werden sie
// angezündet, auf dem Weiher treiben Schwimmlichter. Feuerwerk um 22:30 und 23:30. Um Mitternacht ist Schluss: Die Lichter
// brennen herunter, bis zum Morgen ist alles abgeräumt. Das schaffen die Helfer:innen auch allein.
//
// Mitmachen: an der Lichter-Ausgabe (zwei Plätze) eine Kiste Becher holen (E, reicht für drei Stellen) und an den
// markierten Stellen aufstellen (E). Ab der Dämmerung ein Stabfeuerzeug holen und anzünden (E) – die Nachbarstelle fängt
// mit an. Am Weiherufer Schwimmlichter aussetzen (E). Später bläst der Wind immer wieder Lichter aus, auch wer spät kommt,
// hat noch zu tun. Wurst, Schorle und Bier gibt es an den Buden.
//
// Die Lichter zeichnet lichterfeld.js, das Feuerwerk prachtfeuerwerk.js. Der Musikverein spielt im Pavillon sein
// Kurkonzert-Programm, während des Fests im ganzen Park zu hören (musikpavillon.fest).
// Schnittstelle (ctx.braeuche.get('lichterfest')): stunde, stellen, ziel(player), ausgabe, imPark(pos), feuerwerk.
// Ereignisse: quests.emit('lichterfest', { n, art }) je Handgriff (n = Zahl der Lichter, art 'stellen' | 'anzuenden' |
// 'schwimm') und quests.emit('lichterfest-feuerwerk') nach einem Feuerwerk, das man aus dem Park gesehen hat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildPerson, animateWalk, OUTFITS } from '../person.js';
import { speechBubble } from '../schloss.js';
import { canvasTex } from '../bauteile.js';
import { rng } from '../world.js';
import { ITEMS } from '../carry.js';
import { OUTFIT_FROM } from '../belohnungen.js';
import { POND, POND_SITE, PARK_TREES, inPond } from '../kurpark-site.js';
import { zeit, spieltag } from '../zeit.js';
import { umZeit, uhrzeit } from '../uhrzeit.js';
import { Lichterfeld } from '../lichterfeld.js';
import { Prachtfeuerwerk, DAUER } from '../prachtfeuerwerk.js';

export const VON = 19, BIS = 24, FEUERWERKE = [22.5, 23.5];
const DAEMMER = 21.25;                     // ab hier wird angezündet
const AUFBAU = 15, WEG = 28;               // Buden und Masten stehen von … bis (28 = 4 Uhr morgens)
const KISTE = 3;                           // Stellen je Kiste
const STORE = 'bamla.lichterfest';
export const MITTE = { x: 215, z: -1500 }; // „im Kurpark“: so weit um diesen Punkt
const PARK_R = 175;
const ABSCHUSS = [178, -1625];             // Feuerwerk hinter der Wiese, vor dem Waldrand
const AUSGABEN = [[198.4, -1479.6], [280.6, -1605.2]]; // Kisten: am Wiesenrand und am Weiher

const WARM = 0xffa648, ROT = 0xff2410, GELB = 0xffc814, GRUEN = 0x4fd86a, BLAU = 0x4a86ff, ROSA = 0xff6aa8, WEISS = 0xffdca8;

// ---------- Gegenstände und Belohnung ----------
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
function teil(g, geo, c, x, y, z) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? lam(c) : c);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
Object.assign(ITEMS, {
  lichterbecher: { name: 'Kiste Lichterbecher', icon: '🕯️', hold: 'arms', build(g) {
    teil(g, new THREE.BoxGeometry(0.56, 0.04, 0.38), 0x9a6a3a, 0, 0.02, 0);
    for (const s of [-1, 1]) { teil(g, new THREE.BoxGeometry(0.56, 0.2, 0.03), 0xb07d48, 0, 0.12, s * 0.18); teil(g, new THREE.BoxGeometry(0.03, 0.2, 0.38), 0xb07d48, s * 0.27, 0.12, 0); }
    const b = new THREE.CylinderGeometry(0.055, 0.042, 0.13, 8), farben = [0xf4ead0, 0xe8604a, 0xf4ead0, 0xf0c040, 0x6ac07a, 0xf4ead0, 0x6a9ae0];
    for (let i = 0; i < 12; i++) teil(g, b, farben[i % 7], -0.19 + (i % 4) * 0.127, 0.2, -0.12 + Math.floor(i / 4) * 0.12);
  } },
  stabfeuerzeug: { name: 'Stabfeuerzeug', icon: '🔥', hold: 'hand', build(g) {
    teil(g, new THREE.BoxGeometry(0.035, 0.14, 0.05), 0xd8302a, 0, 0, 0);
    teil(g, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), 0xb8bcc2, 0, 0.16, 0);
    const f = teil(g, new THREE.SphereGeometry(0.018, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb040 }), 0, 0.285, 0);
    f.scale.y = 1.8;
  } },
});
OUTFIT_FROM.lampion = { quest: 'lichterfest' };
OUTFITS.lampion ??= { name: 'Lampion am Stecken', build(g) {
  // Stecken schräg über der Schulter, vorn baumelt ein leuchtender Lampion
  const st = teil(g, new THREE.CylinderGeometry(0.014, 0.018, 1.7, 6), 0x7a5a34, 0.3, 1.85, 0.12);
  st.rotation.x = 0.95;
  teil(g, new THREE.CylinderGeometry(0.004, 0.004, 0.24, 4), 0x222222, 0.3, 2.23, 0.8);
  const l = teil(g, new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 0.3, 1.98, 0.8);
  l.scale.y = 0.88;
  for (const s of [-1, 1]) teil(g, new THREE.TorusGeometry(0.135, 0.012, 5, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd060 }), 0.3, 1.98 + s * 0.075, 0.8);
  for (const s of [-1, 1]) teil(g, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), 0x2a1a12, 0.3, 1.98 + s * 0.152, 0.8);
} };

// ---------- Hilfen ----------
const weich = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const wahl = (a) => a[Math.floor(Math.random() * a.length)];
const laenge = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
// Punkt und Richtung bei Weglänge s auf einem Linienzug
function auf(p, s) {
  for (let i = 1; ; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === p.length - 1) { const dx = (bx - ax) / L, dz = (bz - az) / L; s = Math.min(s, L); return { x: ax + dx * s, z: az + dz * s, dx, dz }; }
    s -= L;
  }
}
// Kisten in einem Netz mit Farbe je Ecke
class Bau {
  constructor() { this.geos = []; }
  geo(g, c, x, y, z, ry = 0) {
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    const f = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) f.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.geos.push(g);
  }
  box(w, h, d, c, x, y, z, ry = 0) { this.geo(new THREE.BoxGeometry(w, h, d), c, x, y, z, ry); }
  cyl(a, b, h, c, x, y, z, seg = 8) { this.geo(new THREE.CylinderGeometry(a, b, h, seg), c, x, y, z); }
  netz() {
    const m = new THREE.Mesh(mergeGeometries(this.geos), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// ---------- Sprüche ----------
const STAUNEN = ['Lueg emol, wie des flackeret! Wie im Himmel.', 'Jesses, isch des schön!', 'So viil Liechtli! Wer het die alli azündet?',
  'Des Herz uf de Wiese – do wird mir ganz warm.', 'Gäll-rot-gäll, do goht eim s Herz uf!', 'Bi uns deheim brennt numme d Chuchilampe.',
  'Ich chumm sit vierzig Johr. Un jedes Mol stand i do un staun.', 'Pass uf, dass d nit in e Becher trampsch!', 'Uf em Weiher sieht mer si doppelt, die Liechtli.'];
const WARTEN = ['Wenn s dunkel isch, goht s erscht richtig los.', 'E Schorle un e Wurscht – meh bruuch i nit zum Glück.', 'Hüt Obe git s Füürwerk, am halber elfi!',
  'Die Helfer:inne sin fliißig, lueg emol!', 'De Musikverein spielt scho wieder s Badnerlied.'];
const OOOH = ['Oooooh!', 'Aaaah!', 'Lueg, do! E Herz am Himmel!', 'Jesses, het des gchlöpft!', 'Bravo, bravo!', 'Des sieht mer sicher bis uf Bamla!', 'E goldigi Trurwiide, isch des schön!'];
const HELFER = ['Numme zue, s git no viil z stelle!', 'Alli achzig Zentimeter eins, sait d Chefin.', 'Ich ha scho Rucke vo dene viele Becher.'];
const ZUENDEN = ['Achtung, heiß!', 'Eins macht s ander a, so goht des.', 'Do het de Wind wieder gwunne …'];

export default function (ctx) {
  const { scene, world, carry } = ctx;
  const H = (x, z) => world.heightAt(x, z);
  const q = () => ctx.quests;
  const r0 = rng(1974);

  // ================= Lichter und Stellen =================
  // Stelle 0 = Strom (Lampions, Leuchtbälle, Bäume, Buden). Jede andere Stelle: Weg, den die Helfer:innen beim Arbeiten gehen.
  const lichter = [], stellen = [{ name: 'Strom', lichter: 0 }];
  const licht = (x, z, farbe, st, u, o = {}) => {
    lichter.push({ x, y: (o.y ?? H(x, z)) + (o.hoch ?? 0), z, st, u, farbe, art: 'becher', r: 0.17, hof: 1.15, fleck: 1.9, ...o });
    stellen[st].lichter++;
  };
  function stelle(name, weg, trupp, art = 'becher') {
    const m = auf(weg, laenge(weg) / 2);
    stellen.push({ name, weg, L: laenge(weg), trupp, art, x: m.x, z: m.z, lichter: 0, steht: 0, stehtSoll: 0, brennt: 0, brenntSoll: 0, tStell: 0, tZuend: 0, tAus: 0, tempo: 1 });
    return stellen.length - 1;
  }
  const frei = (x, z) => !inPond(x, z) && !world.collide(x, z, 0.15);

  // an den Wegen: links und rechts im Wechsel mit bunten Bechern dazwischen
  const FOLGE = [WARM, WARM, ROT, WARM, WARM, GELB, WARM, WARM, GRUEN, WARM, WARM, BLAU];
  function amWeg(name, weg, trupp, teile, quer = 1.35, schritt = 1.15) {
    const L = laenge(weg);
    for (let k = 0; k < teile; k++) {
      const a = (L * k) / teile, b = (L * (k + 1)) / teile, pts = [];
      for (let s = a; s <= b + 0.01; s += (b - a) / 6) { const p = auf(weg, s); pts.push([p.x, p.z]); }
      const st = stelle(name, pts, trupp), n = Math.floor((b - a) / schritt);
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const p = auf(weg, a + (i + 0.5) * schritt), x = p.x - p.dz * s * quer, z = p.z + p.dx * s * quer;
        if (frei(x, z)) licht(x, z, FOLGE[(i + k * 5 + (s > 0 ? 6 : 0)) % 12], st, (i + 0.5) / n);
      }
    }
  }
  const HAUPTWEG = [[160.6, -1400.5], [185.3, -1438.9], [193, -1456], [201.2, -1470], [205.1, -1483], [213, -1519], [224, -1557], [226.5, -1575]];
  const OSTWEG = [[233.5, -1480], [245, -1514], [249, -1519], [260, -1551], [264, -1563], [266, -1572], [270, -1581]];
  amWeg('Hauptweg', HAUPTWEG, 0, 8);
  amWeg('Weg zum Pavillon', [[142.5, -1405.4], [152, -1402], [160, -1400]], 0, 1);
  amWeg('Ostweg', OSTWEG, 1, 5);
  amWeg('Weiherweg', [[278.4, -1600.5], [276.2, -1609], [281.5, -1632], [287, -1656]], 1, 2);

  // Muster auf der Wiese, zu den Buden und zum Hauptweg hin lesbar: oben zeigt nach Nordwesten, weg von den Leuten
  const OBEN = [-0.6, -0.8], RECHTS = [0.8, -0.6];
  const muster = (mx, mz) => (a, b) => [mx + RECHTS[0] * a + OBEN[0] * b, mz + RECHTS[1] * a + OBEN[1] * b];
  {
    const P = muster(166.5, -1508.5); // Herz: zwei rote Reihen, innen rosa und warm
    const h = (a, k) => [k * 0.66 * 16 * Math.sin(a) ** 3, k * 0.66 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
    for (const [k, n, farbe] of [[1, 84, ROT], [0.86, 70, ROT], [0.66, 48, ROSA], [0.42, 28, WARM]]) {
      if (k === 1 || k === 0.86 || k === 0.66) stelle('Herz auf der Wiese', Array.from({ length: 13 }, (_, i) => P(...h((i / 12) * 2 * Math.PI, k * 1.08))), 2);
      const st = stellen.length - 1;
      // gleichmäßig nach Bogenlänge verteilen
      const fein = Array.from({ length: 241 }, (_, i) => P(...h((i / 240) * 2 * Math.PI, k))), L = laenge(fein);
      for (let i = 0; i < n; i++) { const p = auf(fein, (i / n) * L); licht(p.x, p.z, farbe, st, (i + 0.5) / n, { fleck: 1.7 }); }
    }
  }
  {
    const P = muster(168, -1540); // badische Flagge gelb-rot-gelb
    const B = 27, HH = 8;
    for (const [z, farbe] of [[2, GELB], [1, ROT], [0, GELB]]) {
      const y0 = (z - 1) * 3 * 1.0;
      const st = stelle('Badische Flagge auf der Wiese', [P(-B * 0.42, y0 - 2), P(B * 0.42, y0 - 2)], 2);
      for (let i = 0; i < B; i++) for (let j = 0; j < 3; j++) licht(...P((i - (B - 1) / 2) * 0.84, y0 + (j - 1) * 1.0), farbe, st, (i + 0.5) / B, { fleck: 1.7 });
    }
    const st = stellen.length - 1; // Fahnenmast
    for (let i = 0; i < HH * 2; i++) licht(...P(-(B / 2) * 0.84 - 0.7, 4.4 - i * 0.95), WEISS, st, i / 16, { fleck: 1.4 });
  }
  {
    const P = muster(143, -1522); // Noten für den Musikverein
    const st = stelle('Noten auf der Wiese', [P(-6, -7), P(-3.4, 0), P(-3.4, 7), P(5, 8), P(5, -5)], 2);
    const punkte = [];
    for (const nx of [-5.2, 3.8]) {
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, u = Math.cos(a) * 2.1, w = Math.sin(a) * 1.35; punkte.push([nx + u * 0.94 - w * 0.34, -6 + u * 0.34 + w * 0.94]); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; punkte.push([nx + Math.cos(a) * 1.0, -6 + Math.sin(a) * 0.6]); }
      for (let k = 0; k < 14; k++) punkte.push([nx + 2.05, -5 + k * 0.95 + (nx > 0 ? 0.5 : 0)]);
    }
    for (let k = 0; k < 11; k++) for (const d of [0, 1]) punkte.push([-3.15 + k * 0.9, 8.1 + k * 0.05 - d]);
    punkte.forEach((p, i) => licht(...P(...p), i % 5 === 4 ? WEISS : BLAU, st, (i + 0.5) / punkte.length, { fleck: 1.7 }));
  }

  // Lichterwiese zwischen den beiden Wegen: geschwungene Reihen
  for (let k = 0; k < 3; k++) {
    const mitte = (b) => [226 + k * 0.5 + (b + 1494) * -0.28, b], za = -1492 - k * 17, st = stelle('Lichterwiese', [mitte(za), mitte(za - 7), mitte(za - 14)].map(([x, z]) => [x, z]), 1);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 13; i++) {
      const z = za - j * 2.05, [mx] = mitte(z), x = mx + (i - 6) * 1.35, zz = z + Math.sin(i * 0.75 + k) * 0.9;
      if (frei(x, zz) && ![HAUPTWEG, OSTWEG].some((w) => { for (let s = 0; s < laenge(w); s += 1) { const p = auf(w, s); if (Math.hypot(p.x - x, p.z - zz) < 2.4) return true; } return false; }))
        licht(x, zz, [WARM, WARM, ROSA, WARM, GELB, WARM, BLAU, WARM][j], st, (j + (i + 0.5) / 13) / 8);
    }
  }

  // rund um den Weiher auf dem Rasen hinter der Granitkante
  {
    const ring = [...POND, POND[0]], L = laenge(ring), teile = 6;
    const flaeche = ring.reduce((s, p, i) => (i ? s + ring[i - 1][0] * p[1] - p[0] * ring[i - 1][1] : 0), 0), aussen = flaeche > 0 ? 1 : -1;
    const ufer = (s, d) => { const p = auf(ring, s); return [p.x + p.dz * d * aussen, p.z - p.dx * d * aussen]; };
    for (let k = 0; k < teile; k++) {
      const a = (L * k) / teile, b = (L * (k + 1)) / teile, weg = [];
      for (let s = a; s <= b + 0.01; s += (b - a) / 10) weg.push(ufer(s, 2.2));
      const st = stelle('Weiherufer', weg, 3), n = Math.floor((b - a) / 1.05);
      for (let i = 0; i < n; i++) {
        const [x, z] = ufer(a + (i + 0.5) * 1.05, 0.75 + (i % 2) * 0.3);
        if (frei(x, z)) licht(x, z, i % 4 === 3 ? BLAU : i % 4 === 1 ? GELB : WARM, st, (i + 0.5) / n);
      }
    }
  }
  // Schwimmlichter: von vier Uferplätzen aus
  const SCHWIMM = [[272.2, -1552], [285.3, -1605], [303.8, -1568], [308, -1621]];
  {
    const st = SCHWIMM.map(([x, z]) => stelle('Schwimmlichter', [[x - 0.5, z], [x + 0.5, z]], -1, 'schwimm'));
    const ziele = [];
    for (let k = 0; ziele.length < 190 && k < 6000; k++) {
      const x = 272 + r0() * 35, z = -1643 + r0() * 102;
      if (![[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([a, b]) => inPond(x + a, z + b)) || z > -1543) continue;
      if (Math.abs(z + 1596) < 2.2 || ziele.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.7)) continue;
      ziele.push([x, z]);
    }
    const jeStelle = SCHWIMM.map(() => []);
    for (const p of ziele) { let best = 0, d = 1e9; SCHWIMM.forEach((s, i) => { const e = Math.hypot(s[0] - p[0], s[1] - p[1]); if (e < d) { d = e; best = i; } }); jeStelle[best].push([...p, d]); }
    jeStelle.forEach((l, i) => l.sort((a, b) => b[2] - a[2]).forEach(([x, z], k) => {
      const [sx, sz] = SCHWIMM[i], cx = 290, cz = sz, d = Math.hypot(cx - sx, cz - sz), lv = POND_SITE.level + 0.02; // Start: ein Stück vor dem Ufer auf dem Wasser
      licht(x, z, [WARM, WEISS, ROSA, WARM, GELB, WARM, BLAU][k % 7], st[i], (k + 0.5) / l.length, { y: lv, r: 0.2, hof: 1.35, fleck: 2.4, von: [sx + ((cx - sx) / d) * 3, lv, sz + ((cz - sz) / d) * 3] });
    }));
  }

  // ---------- Strom: Lampions über der Festmeile, Leuchtbälle, angeleuchtete Bäume, Kette am Pavillon ----------
  const bau = new Bau(), sperren = []; // alles, was nur zum Fest dasteht
  const sperre = (ring, h) => sperren.push([ring, h]);
  let draht;
  const FARBIG = [0xff5a2a, 0xffc020, 0x3ccf6a, 0x3a86ff, 0xff5fa8, 0xfff0c8];
  {
    // Masten abwechselnd links und rechts vom Hauptweg, Lampions im Zickzack dazwischen
    const masten = [], a = 46 + 19 + 13, linien = [];
    for (let i = 0; i < 8; i++) {
      for (const d of [0, 0.8, -0.8, 1.6, -1.6, 2.4]) {
        const p = auf(HAUPTWEG, a + i * 11 + d), s = i % 2 ? 1 : -1, x = p.x - p.dz * s * 2.6, z = p.z + p.dx * s * 2.6;
        if (world.collide(x, z, 0.4)) continue;
        const y = H(x, z);
        masten.push([x, y + 4.1, z]);
        bau.cyl(0.05, 0.07, 4.3, 0x8a6a44, x, y + 2.05, z);
        sperre([[x - 0.1, z - 0.1], [x + 0.1, z - 0.1], [x + 0.1, z + 0.1], [x - 0.1, z + 0.1]], 4);
        break;
      }
    }
    const kette = (p, e, abstand, durch, fn) => {
      const L = Math.hypot(e[0] - p[0], e[2] - p[2]), n = Math.max(2, Math.round(L / abstand));
      let vor = p;
      for (let i = 1; i <= n; i++) {
        const t = i / n, c = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t - Math.sin(Math.PI * t) * durch, p[2] + (e[2] - p[2]) * t];
        linien.push(...vor, ...c);
        if (i < n) fn(c, i);
        vor = c;
      }
    };
    masten.forEach((p, i) => { if (i) kette(masten[i - 1], p, 1.5, 0.75, (c, k) => {
      licht(c[0], c[2], FARBIG[(k + i) % 6], 0, 0.5, { y: c[1] - 0.24, art: 'kugel', r: 0.19, hof: 1.9, fleck: 0, vor: 0.4 });
    }); });
    // Lichterkette an der Vorderkante des Pavillondachs
    const vA = [116.3, H(116.58, -1413.16) + 6.75, -1412.7], vB = [124.4, H(116.58, -1413.16) + 6.75, -1409.4];
    kette(vA, vB, 0.55, 0.18, (c, k) => licht(c[0], c[2], FARBIG[k % 6], 0, 0.5, { y: c[1] - 0.08, art: 'kugel', r: 0.06, hof: 0.8, fleck: 0 }));
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(linien, 3));
    draht = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2a2a }));
  }
  // Leuchtbälle auf den Wiesen am Weg
  for (const [x, z, r, c] of [[196, -1523, 0.75, 0x3a86ff], [199.5, -1527, 0.5, 0xff5fa8], [193.5, -1528, 0.45, 0xffc020], [234, -1500, 0.7, 0xff5a2a], [231, -1504, 0.45, 0x3ccf6a],
    [256, -1532, 0.65, 0xff5fa8], [259, -1528.5, 0.45, 0x3a86ff], [268, -1556, 0.7, 0x3ccf6a], [266.5, -1552, 0.45, 0xfff0c8], [186, -1452.5, 0.55, 0xffc020], [272.5, -1590, 0.6, 0x9a5cff], [173, -1428, 0.6, 0x3a86ff]]) {
    if (world.collide(x, z, r) || inPond(x, z)) continue;
    licht(x, z, c, 0, 0.5, { art: 'kugel', hoch: r * 0.9, r, hof: r * 4.2, fleck: r * 9, vor: r * 1.4 });
    sperre([[x - r * 0.6, z - r * 0.6], [x + r * 0.6, z - r * 0.6], [x + r * 0.6, z + r * 0.6], [x - r * 0.6, z + r * 0.6]], r * 1.6);
  }
  // Bäume am Weg und am Weiher, von unten bunt angestrahlt (Laubbäume aus kurpark.js, jeder sechste ist ein Nadelbaum)
  const baeume = [];
  {
    const wege = [HAUPTWEG, OSTWEG, [[278, -1600], [282, -1632]], [[142, -1406], [160, -1400]], [[185, -1498], [178, -1470]]];
    const nah = (x, z) => Math.min(...wege.map((w) => { let d = 1e9; for (let s = 0; s < laenge(w); s += 3) { const p = auf(w, s); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; }));
    PARK_TREES.forEach(([x, z, r], i) => {
      if (i % 6 === 0 || r < 3 || baeume.length >= 40 || !world.collide(x, z, 0.1) || nah(x, z) > 22) return; // steht dort wirklich einer?
      const farbe = [0x30e060, 0xff8a20, 0xb040ff, 0x2090ff, 0xff4080][baeume.length % 5];
      baeume.push({ x, y: H(x, z), z, s: Math.max(1, r / 2.6), farbe });
      licht(x + 1.2, z + 0.9, farbe, 0, 0.5, { y: H(x, z) + 0.12, art: 'punkt', hof: 1.4, fleck: 6, vor: 0.3 });
    });
  }

  // ---------- Buden der Vereine und Lichter-Ausgabe ----------
  const VORN = 1.352; // Buden schauen nach Osten zum Hauptweg
  const orte = { wurst: null, trinken: null };
  const fest = new THREE.Group(); // Buden, Masten, Kisten
  fest.name = 'lichterfest';
  const schilder = [];
  function bude(x, z, ry, dach, dach2, titel, innen) {
    const y = H(x, z), c = Math.cos(ry), s = Math.sin(ry), W = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    const b = (w, h, d, f, a, yy, t) => { const [wx, wz] = W(a, t); bau.box(w, h, d, f, wx, y + yy, wz, ry); };
    for (const a of [-1.7, 1.7]) for (const t of [-1.15, 1.15]) b(0.08, 2.5, 0.08, 0xe8e6de, a, 1.25, t);
    b(3.5, 1.02, 0.55, 0x9a7448, 0, 0.51, 1.0); b(3.6, 0.05, 0.66, 0xc8a070, 0, 1.04, 1.0);
    b(3.4, 2.4, 0.04, 0xf1eee4, 0, 1.2, -1.17);
    for (const a of [-1.72, 1.72]) b(0.04, 2.4, 2.3, 0xf1eee4, a, 1.2, 0);
    for (let i = 0; i < 9; i++) { // gestreiftes Dach, vorn etwas höher, mit Volant
      const g = new THREE.BoxGeometry(3.9 / 9, 0.05, 3.1).rotateX(0.13), [wx, wz] = W(-1.95 + (i + 0.5) * (3.9 / 9), 0.15);
      bau.geo(g, i % 2 ? dach : dach2, wx, y + 2.62, wz, ry);
      b(3.9 / 9, 0.24, 0.03, i % 2 ? dach : dach2, -1.95 + (i + 0.5) * (3.9 / 9), 2.3, 1.7);
    }
    innen(b);
    const [tx, tz] = W(0, 1.29), t = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.52), new THREE.MeshLambertMaterial({ emissive: 0x555555, map: canvasTex(620, 104, (g, w, h) => {
      g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8262b'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#4a1f16'; g.textAlign = 'center'; g.font = 'bold 44px Georgia, serif'; g.fillText(titel[0], w / 2, 50, w - 40);
      g.font = '26px system-ui, sans-serif'; g.fillText(titel[1], w / 2, 84, w - 40);
    }) }));
    t.position.set(tx, y + 0.6, tz); t.rotation.y = ry;
    schilder.push(t);
    for (let i = 0; i < 9; i++) { const [lx, lz] = W(-1.8 + i * 0.45, 1.74); licht(lx, lz, i % 2 ? WEISS : WARM, 0, 0.5, { y: y + 2.14, art: 'kugel', r: 0.055, hof: 0.75, fleck: 0 }); }
    { const [lx, lz] = W(0, 2.2); licht(lx, lz, WARM, 0, 0.5, { art: 'punkt', y: y + 0.02, hof: 0.01, fleck: 8 }); const [ix, iz] = W(0, 0.5); licht(ix, iz, WARM, 0, 0.5, { art: 'punkt', y: y + 1.7, hof: 4.6, fleck: 0, vor: 1.2 }); }
    sperre([W(-1.8, -1.2), W(1.8, -1.2), W(1.8, 1.3), W(-1.8, 1.3)], 2.6);
    return { x, z, ry, y, W, theke: W(0, 2.2), stand: W(0, 0.25) };
  }
  orte.wurst = bude(201.4, -1490.6, VORN, 0xb8262b, 0xf4f1e8, ['Würscht vom Grill', 'Förderverein · Wurst im Weckle 3,50 €'], (b) => {
    b(1.2, 0.85, 0.5, 0x2a2a2a, -0.6, 0.45, -0.5); b(1.12, 0.03, 0.44, 0xd8501a, -0.6, 0.89, -0.5);
    for (let i = 0; i < 7; i++) b(0.04, 0.04, 0.3, 0x8a3a1c, -1.05 + i * 0.15, 0.93, -0.5);
    b(0.5, 0.14, 0.34, 0xc8904a, 1.0, 1.13, 1.0); b(0.09, 0.2, 0.09, 0xd8b020, 0.5, 1.16, 1.05); b(0.09, 0.2, 0.09, 0xc02a1a, 0.36, 1.16, 1.05);
  });
  orte.trinken = bude(207.3, -1514.5, VORN, 0x1f4c84, 0xf4f1e8, ['Schorle & Bier', 'Musikverein · Schorle 3 € · Bier 3 €'], (b) => {
    b(1.0, 1.7, 0.55, 0xd8dce0, 1.05, 0.85, -0.8); b(0.86, 1.4, 0.02, 0x6a9ab0, 1.05, 0.9, -0.51);
    for (let i = 0; i < 9; i++) b(0.07, 0.24, 0.07, i % 3 ? 0x2a4a22 : 0x5a2d0c, -1.4 + i * 0.16, 1.18, 1.05);
    for (let i = 0; i < 3; i++) b(0.42, 0.3, 0.3, 0x8a3a2a, -1.2, 0.16 + i * 0.31, -0.7);
  });
  // Biertischgarnituren zwischen Buden und Wiese
  for (const [x, z] of [[193.5, -1501], [196.5, -1508.5], [189.5, -1499]]) {
    if (world.collide(x, z, 0.8)) continue;
    const y = H(x, z), ry = VORN + Math.PI / 2, c = Math.cos(ry), s = Math.sin(ry);
    bau.box(2.2, 0.05, 0.5, 0xd89a4a, x, y + 0.74, z, ry);
    for (const t of [-0.62, 0.62]) bau.box(2.2, 0.05, 0.25, 0xd89a4a, x + t * s, y + 0.45, z + t * c, ry);
    for (const a of [-0.85, 0.85]) { bau.box(0.05, 0.72, 0.45, 0x3a5a3a, x + a * c, y + 0.37, z - a * s, ry); for (const t of [-0.62, 0.62]) bau.box(0.05, 0.43, 0.22, 0x3a5a3a, x + a * c + t * s, y + 0.22, z - a * s + t * c, ry); }
    licht(x, z, ROT, 0, 0.5, { y: y + 0.77, r: 0.08, hof: 0.8, fleck: 0 });
    sperre([[-1.1, -0.75], [1.1, -0.75], [1.1, 0.75], [-1.1, 0.75]].map(([a, t]) => [x + a * c + t * s, z - a * s + t * c]), 0.76);
  }
  // Lichter-Ausgabe: Tisch, gestapelte Kisten, Schild
  AUSGABEN.forEach(([x, z], i) => {
    const y = H(x, z), ry = i ? 1.9 : VORN, c = Math.cos(ry), s = Math.sin(ry), W = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    const b = (w, h, d, f, a, yy, t) => { const [wx, wz] = W(a, t); bau.box(w, h, d, f, wx, y + yy, wz, ry); };
    b(1.8, 0.05, 0.7, 0xc8a070, 0, 0.78, 0); for (const a of [-0.8, 0.8]) b(0.06, 0.78, 0.6, 0x6a5a40, a, 0.39, 0);
    const kiste = (a, yy, t) => {
      b(0.6, 0.2, 0.4, 0xb07d48, a, yy + 0.1, t);
      for (let k = 0; k < 8; k++) { const [wx, wz] = W(a - 0.2 + (k % 4) * 0.13, t - 0.08 + Math.floor(k / 4) * 0.16); bau.cyl(0.055, 0.045, 0.1, [0xf4ead0, 0xe8604a, 0xf0c040, 0x6a9ae0][(k * 3) % 4], wx, y + yy + 0.24, wz, 6); }
    };
    kiste(-0.5, 0.8, 0); kiste(0.4, 0.8, 0);
    for (const [a, k] of [[-0.9, 3], [-0.2, 4], [0.5, 2], [1.2, 3]]) for (let j = 0; j < k; j++) kiste(a, j * 0.24, -0.75);
    b(0.06, 1.7, 0.06, 0x8a6a44, 1.25, 0.85, 0.1);
    const [tx, tz] = W(1.25, 0.15), t = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshLambertMaterial({ emissive: 0x444444, map: canvasTex(400, 240, (g, w, h) => {
      g.fillStyle = '#1f3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd27a'; g.textAlign = 'center'; g.font = 'bold 52px Georgia, serif';
      g.fillText('Lichter-', w / 2, 72); g.fillText('Ausgabe', w / 2, 128); g.fillStyle = '#fff'; g.font = '27px system-ui, sans-serif'; g.fillText('Helfer:innen gesucht!', w / 2, 178); g.fillText('ab 19 Uhr', w / 2, 212);
    }) }));
    t.position.set(tx, y + 1.45, tz); t.rotation.y = ry;
    schilder.push(t);
    sperre([W(-1.2, -1), W(1.5, -1), W(1.5, 0.35), W(-1.2, 0.35)], 1);
    licht(...W(-0.75, 0.15), WARM, 0, 0.5, { y: y + 0.81, r: 0.1, hof: 1.2, fleck: 0 });
    { const [lx, lz] = W(0, 1); licht(lx, lz, WARM, 0, 0.5, { art: 'punkt', y: y + 0.02, hof: 0.01, fleck: 4 }); }
  });
  fest.add(bau.netz(), ...schilder, draht);
  fest.visible = false;
  scene.add(fest);

  // Hindernisse nur, solange die Sachen dastehen
  const LEER = [];
  const hindernisse = sperren.map(([ring, h]) => { world.addObstacle(ring, h); const i = world.buildings.length - 1; world.buildings[i] = LEER; return { i, ring }; });
  const stelleHin = (an) => { if (fest.visible === an) return; fest.visible = an; for (const h of hindernisse) world.buildings[h.i] = an ? h.ring : LEER; };

  const feld = new Lichterfeld(lichter, baeume);
  feld.gruppe.visible = false;
  scene.add(feld.gruppe);

  // ================= Zeitplan =================
  // Vier Trupps arbeiten ihre Stellen der Reihe nach ab; Schwimmlichter setzt der Kurverein gegen Ende der Dämmerung aus
  const TRUPPS = [0, 1, 2, 3].map((t) => stellen.map((_, i) => i).filter((i) => stellen[i].trupp === t));
  for (const l of TRUPPS) l.forEach((i, k) => {
    stellen[i].tStell = 19.35 + (1.75 * (k + 0.5)) / l.length;
    stellen[i].tZuend = DAEMMER + 0.08 + (0.72 * (k + 0.5)) / l.length;
  });
  stellen.forEach((s, i) => { if (i) s.tAus = 24.02 + r0() * 0.4; if (s.art === 'schwimm') { s.tStell = 21.55 + r0() * 0.5; s.tZuend = 0; } });

  // Festuhr: 12 … 36, damit die Nacht nach Mitternacht noch zum selben Fest gehört
  const festStunde = () => (zeit.stunde < 12 ? zeit.stunde + 24 : zeit.stunde);
  const festTag = () => spieltag() - (zeit.stunde < 12 ? 1 : 0);
  let sommer = false, h = 12, vorh = null, tag = null, wind = 0;

  // Handgriffe der Spieler:in überstehen ein Neuladen
  let st = { tag: 0, stell: [], brenn: [], kiste: 0 };
  try { st = { ...st, ...JSON.parse(localStorage.getItem(STORE)) }; } catch { /* privater Modus */ }
  const sichern = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* privater Modus */ } };

  function einrichten() { // Stand nach der Uhr (Spielbeginn, Sprung der Testuhr, neuer Tag)
    if (st.tag !== tag) { st = { tag, stell: [], brenn: [], kiste: 0 }; sichern(); while (carry.take('lichterbecher')); while (carry.take('stabfeuerzeug')); }
    stellen.forEach((s, i) => {
      if (!i) return;
      s.stehtSoll = h < 25 && h >= VON && (h >= s.tStell || st.stell.includes(i)) ? 1 : 0;
      s.brenntSoll = s.stehtSoll && h < s.tAus && (s.art === 'schwimm' || h >= s.tZuend || (h > 21 && st.brenn.includes(i))) ? 1 : 0;
      s.steht = s.stehtSoll; s.brennt = s.brenntSoll; s.tempo = 1; s.nachbar = 0;
    });
    if (h > 22 && h < 24) { const l = TRUPPS.flat().filter((i) => !st.brenn.includes(i)); for (let k = 0; k < 7; k++) { const s = stellen[l.splice(Math.floor(r0() * l.length), 1)[0]]; s.brennt = s.brenntSoll = 0.35 + r0() * 0.25; } }
    wind = 25;
  }

  // ================= Mitmachen =================
  const darfStellen = () => sommer && h >= VON && h < 23.9;
  const darfZuenden = () => sommer && h >= DAEMMER - 0.15 && h < 23.95;
  // Was an einer Stelle gerade zu tun ist: 'stellen' | 'anzuenden' | 'schwimm' | null
  function arbeit(s) {
    if (!s.lichter || s === stellen[0]) return null;
    if (s.art === 'schwimm') return s.stehtSoll < 1 && darfZuenden() ? 'schwimm' : null;
    if (s.stehtSoll < 1) return darfStellen() ? 'stellen' : null;
    return s.brenntSoll < 0.99 && s.steht > 0.9 && darfZuenden() ? 'anzuenden' : null;
  }
  const kann = (a) => a === 'schwimm' || (a === 'stellen' ? carry.has('lichterbecher') : a === 'anzuenden' && carry.has('stabfeuerzeug'));
  const abstand = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
  // nächster Punkt der Stelle zur Figur: aufstellen und anzünden geht an der ganzen Reihe
  function griff(s, p) {
    let d = 1e9, x = s.x, z = s.z;
    for (let i = 1; i < s.weg.length; i++) {
      const [ax, az] = s.weg[i - 1], dx = s.weg[i][0] - ax, dz = s.weg[i][1] - az;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, e = Math.hypot(px - p.x, pz - p.z);
      if (e < d) { d = e; x = px; z = pz; }
    }
    return { d, x, z };
  }
  // nächstes Ziel für Aufgabe und Karte
  function ziel(player) {
    let best = null, bd = 1e9;
    for (const s of stellen) { const a = arbeit(s); if (!a || !kann(a)) continue; const d = abstand(s, player.pos); if (d < bd) { bd = d; best = { x: s.x, z: s.z, name: s.name, art: a }; } }
    return best;
  }
  const melde = (n, art) => q().emit('lichterfest', { n, art });

  const spot = carry.spot({ x: 0, z: 0, r: 3.4, when: () => !!spot.s,
    hint: () => ({ stellen: `E: Lichterbecher aufstellen (Kiste reicht noch für ${st.kiste})`, anzuenden: 'E: Lichter anzünden', schwimm: 'E: Schwimmlichter aussetzen' })[spot.art] ?? '',
    act: () => {
      const s = spot.s, i = stellen.indexOf(s), art = spot.art;
      spot.s = null;
      if (art === 'stellen') {
        s.stehtSoll = 1; s.tempo = 5; st.stell.push(i);
        if (--st.kiste <= 0) { carry.take('lichterbecher'); q().toast('🕯️ Kiste leer – an der Lichter-Ausgabe gibt es die nächste.', 4); }
        melde(s.lichter, art);
      } else if (art === 'schwimm') {
        s.stehtSoll = s.brenntSoll = 1; s.brennt = 1; s.tempo = 1; st.stell.push(i); st.brenn.push(i);
        q().toast('🪷 Die Schwimmlichter treiben hinaus auf den Weiher …', 4);
        melde(s.lichter, art);
      } else {
        melde(Math.round(s.lichter * (1 - s.brenntSoll)), art);
        s.brenntSoll = 1; s.tempo = 5; s.nachbar = 7; st.brenn.push(i);
      }
      sichern();
    } });

  const bekommt = (id) => { carry.add(id); if (id === 'lichterbecher') { st.kiste = KISTE; sichern(); } };
  const nochStellen = () => stellen.some((s) => arbeit(s) === 'stellen');
  for (const [i, [x, z]] of AUSGABEN.entries()) {
    const ry = i ? 1.9 : VORN, kiste = () => darfStellen() && nochStellen() && !carry.has('lichterbecher'), feuer = () => darfZuenden() && !carry.has('stabfeuerzeug');
    carry.spot({ x: x + Math.sin(ry) * 1.3, z: z + Math.cos(ry) * 1.3, r: 2.6, when: () => sommer && h >= AUFBAU && h < 24,
      hint: () => (h < VON ? 'Lichterfest: ab 19 Uhr werden Helfer:innen gebraucht'
        : kiste() ? `E: Kiste Lichterbecher nehmen${feuer() ? ' · R: Stabfeuerzeug nehmen' : ''}` : feuer() ? 'E: Stabfeuerzeug nehmen' : ''),
      act: () => { if (h < VON) return; if (kiste()) bekommt('lichterbecher'); else if (feuer()) bekommt('stabfeuerzeug'); },
      alt: () => { if (kiste() && feuer()) bekommt('stabfeuerzeug'); } });
  }
  const offen = () => sommer && h >= 18 && h < 24.3;
  const zu = 'Buden offen ab 18 Uhr';
  carry.spot({ x: orte.wurst.theke[0], z: orte.wurst.theke[1], r: 2.2, when: () => sommer && fest.visible && h < 24.3,
    hint: () => (offen() ? 'E: Grillwurst im Weckle (3,50 €)' : zu),
    act: () => { if (offen() && carry.buy('grillwurst', 3.5, 'Verkäufer:in')) sag(personal[0], 'E Guete! Senf stoht uf de Theke.'); } });
  carry.spot({ x: orte.trinken.theke[0], z: orte.trinken.theke[1], r: 2.2, when: () => sommer && fest.visible && h < 24.3,
    hint: () => (offen() ? 'E: Weinschorle (3 €) · R: Flasche Bier (3 €)' : zu),
    act: () => { if (offen() && carry.buy('schorle', 3, 'Verkäufer:in')) sag(personal[1], 'Zum Wohl! Un nit in d Liechtli trample.'); },
    alt: () => { if (offen() && carry.buy('bier', 3, 'Verkäufer:in')) sag(personal[1], 'E Bierli! Proscht!'); } });

  // Bodenringe an den Stellen, an denen man gerade etwas tun kann
  const ringe = new THREE.InstancedMesh(new THREE.RingGeometry(0.75, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.75, depthWrite: false, fog: false }), stellen.length);
  ringe.frustumCulled = false; ringe.visible = false; ringe.renderOrder = 4;
  scene.add(ringe);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);

  // ================= Leute =================
  const leute = new THREE.Group();
  leute.visible = false;
  scene.add(leute);
  const sag = (f, t, dauer = 4) => { f.blase.say(t); f.blase.sprite.visible = true; f.sagt = dauer; };
  // Die Klötzchen aller beweglichen Figuren zeichnet ein einziges Instanz-Netz (zeichneFiguren), die Figuren selbst sind
  // nur das Gerüst für Haltung und Gang – sonst wären es je Figur sieben Zeichenaufrufe, mit Schatten vierzehn.
  const klotz = [];
  const figur = (name, shirt, kind = false) => {
    const m = buildPerson(r0, shirt);
    if (kind) m.scale.setScalar(0.66);
    m.traverse((o) => { if (o.isMesh) { const { width, height, depth } = o.geometry.parameters; klotz.push({ o, m, gr: new THREE.Vector3(width, height, depth) }); o.layers.disableAll(); o.castShadow = false; } });
    leute.add(m);
    return { m, blase: speechBubble(m, name), sagt: 0, phase: r0() * 6 };
  };
  const personal = [orte.wurst, orte.trinken].map((o, i) => {
    const f = figur(i ? 'Musikverein' : 'Förderverein', i ? 0x1f4c84 : 0xf2f2ee);
    f.m.position.set(o.stand[0], o.y, o.stand[1]); f.m.rotation.y = o.ry; f.m.armL.rotation.x = f.m.armR.rotation.x = -0.5;
    return f;
  });
  // Helfer:innen: je Trupp eine Person mit gelber Weste, geht zur Stelle, die nach dem Zeitplan dran ist
  const helfer = TRUPPS.map((l) => {
    const f = figur('Helfer:in', 0xffb21a);
    const s = stellen[l[0]];
    f.x = s.weg[0][0]; f.z = s.weg[0][1]; f.liste = l;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.34), lam(0xb07d48));
    box.position.set(0, 1.05, 0.42);
    f.m.add(box); f.box = box;
    return f;
  });
  // Laufende Besucher:innen auf den Wegen, Kinder mit Lampion
  const KREIS = [...HAUPTWEG.slice(0, 7), [226, -1567]], OST = [[229, -1476], ...OSTWEG, [273, -1586], [279, -1589], [278, -1601], [276.5, -1609], [283, -1640]];
  const geher = Array.from({ length: 9 }, (_, i) => {
    const kind = i % 3 === 0, f = figur(kind ? 'Kind' : 'Besucher:in', undefined, kind);
    f.weg = i % 2 ? OST : KREIS; f.L = laenge(f.weg); f.s = r0() * f.L; f.richtung = r0() < 0.5 ? 1 : -1; f.v = 0.8 + r0() * 0.5; f.quer = f.richtung * (0.35 + r0() * 0.4);
    if (kind) { // Lampion am Stecken
      const c = FARBIG[i % 5], hand = new THREE.Group();
      hand.position.set(0, -0.66, 0);
      const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5), lam(0x7a5a34)); stab.position.set(0, -0.3, 0.1);
      const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 7), new THREE.MeshBasicMaterial({ color: c })); lampe.position.set(0, -0.85, 0.14);
      const hof = new THREE.Sprite(new THREE.SpriteMaterial({ map: hofTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); hof.scale.setScalar(2.4); hof.position.copy(lampe.position);
      hand.add(stab, lampe, hof); f.m.armR.add(hand); f.lampion = hof;
    }
    return f;
  });

  const kloetze = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), klotz.length);
  kloetze.castShadow = true; kloetze.frustumCulled = false;
  klotz.forEach((k, i) => kloetze.setColorAt(i, k.o.material.color));
  leute.add(kloetze);
  function zeichneFiguren() {
    let n = 0, vor = null;
    klotz.forEach(({ o, m, gr }, i) => {
      if (m !== vor && m.visible) m.updateMatrixWorld(true);
      vor = m;
      if (!m.visible) { kloetze.setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
      kloetze.setMatrixAt(i, M.copy(o.matrixWorld).scale(gr));
      n++;
    });
    kloetze.visible = n > 0;
    kloetze.instanceMatrix.needsUpdate = true;
  }

  // Zuschauer:innen: Klötzchen-Figuren zu je einem Netz verschmolzen, in Instanzen
  const menge = [];
  {
    const plaetze = [];
    const versuch = (x, z, blick) => { if (!world.collide(x, z, 0.4) && !inPond(x, z) && !plaetze.some((p) => Math.hypot(p.x - x, p.z - z) < 0.75) && !lichter.some((l) => l.art === 'becher' && Math.hypot(l.x - x, l.z - z) < 0.55) && !sperren.some(([r]) => r.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6))) plaetze.push({ x, z, ry: Math.atan2(blick[0] - x, blick[1] - z) + (r0() - 0.5) * 0.5 }); };
    for (let i = 0; i < 46; i++) { const a = r0(); versuch(184 + a * 6 + r0() * 6, -1493 - r0() * 40, [166, -1515]); }     // am Wiesenrand
    for (let i = 0; i < 16; i++) versuch(204 + r0() * 7, -1491 - r0() * 26, orte.wurst.stand);                                // Festmeile
    for (let i = 0; i < 18; i++) { const [px, pz] = [[270, -1545], [272.5, -1566], [283, -1582], [283.4, -1600], [282.5, -1612]][i % 5]; versuch(px - r0() * 3, pz + (r0() - 0.5) * 9, [291, pz]); } // Weiher
    for (let i = 0; i < 12; i++) versuch(118 + r0() * 12, -1398 + r0() * 8, [121, -1415]);
    for (let i = 0; i < 10; i++) { const p = auf(OSTWEG, 8 + r0() * 90); versuch(p.x - p.dz * 2.3, p.z + p.dx * 2.3, [290, -1580]); }
    for (let i = plaetze.length - 1; i > 0; i--) { const j = Math.floor(r0() * (i + 1)); [plaetze[i], plaetze[j]] = [plaetze[j], plaetze[i]]; }
    const SORTEN = 10, m = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (let k = 0; k < SORTEN; k++) {
      const p = buildPerson(r0), geos = [], kind = k % 5 === 4;
      if (k % 3 === 1) p.armL.rotation.x = p.armR.rotation.x = 0.3; else if (k % 3 === 2) { p.armL.rotation.x = p.armR.rotation.x = -0.9; p.armL.rotation.z = 0.35; p.armR.rotation.z = -0.35; }
      if (kind) p.scale.setScalar(0.66);
      p.updateMatrixWorld(true);
      p.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.attributes.position.count, a = new Float32Array(n * 3);
        g.deleteAttribute('uv');
        for (let i = 0; i < n; i++) o.material.color.toArray(a, i * 3);
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
        geos.push(g);
      });
      const hier = plaetze.filter((_, i) => i % SORTEN === k), im = new THREE.InstancedMesh(mergeGeometries(geos), m, hier.length);
      im.castShadow = true; im.frustumCulled = false; im.count = 0;
      leute.add(im);
      menge.push({ im, hier });
    }
    menge.zahl = plaetze.length;
    menge.plaetze = plaetze;
  }
  const rufer = Array.from({ length: 3 }, () => { const g = new THREE.Group(); leute.add(g); return { m: g, blase: speechBubble(g, 'Besucher:in'), sagt: 0 }; });
  let schauZu = null, wiege = 0, plauder = 3;
  function stelleMenge(anteil, t) {
    menge.anteil = anteil;
    for (const { im, hier } of menge) {
      const n = Math.round(hier.length * anteil);
      for (let i = 0; i < n; i++) {
        const p = hier[i], ry = schauZu ? Math.atan2(schauZu[0] - p.x, schauZu[1] - p.z) + Math.sin(p.x * 7) * 0.2 : p.ry;
        Q.setFromAxisAngle(HOCH, ry + Math.sin(t * 0.5 + p.x) * 0.12);
        im.setMatrixAt(i, M.compose(V.set(p.x, (p.y ??= H(p.x, p.z)) + Math.max(0, Math.sin(t * 1.7 + p.z)) * 0.02, p.z), Q, S.set(1, 1, 1)));
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
    }
  }

  // ================= Feuerwerk =================
  const fw = new Prachtfeuerwerk(scene);
  let gezuendet = -1, gesehen = 0;
  // Widerschein auf dem Weiher
  const spiegelU = { uFarbe: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } };
  const spiegel = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(POND.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, POND_SITE.level + 0.02, 0),
    new THREE.ShaderMaterial({ uniforms: spiegelU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 p; uniform vec3 uFarbe; uniform float uA, uT;
        void main() { float w = sin(p.x * 1.9 + uT * 1.3) * sin(p.y * 2.7 - uT * 1.7 + sin(p.x * 0.8)) ; gl_FragColor = vec4(uFarbe, uA * (0.12 + 0.45 * smoothstep(0.45, 1.0, w))); 
        #include <colorspace_fragment>
        }` }));
  spiegel.renderOrder = 4; spiegel.visible = false;
  scene.add(spiegel);
  // Widerschein in der Landschaft: jahreszeit.js setzt das Himmelslicht jeden Frame neu, darum erst direkt vor dem Zeichnen
  const heller = (_r, _s, cam) => { if (cam === ctx.camera && fw.blitz > 0) { ctx.hemi.color.lerp(fw.blitzFarbe, 0.55 * fw.blitz); ctx.hemi.intensity *= 1 + 1.5 * fw.blitz; } };

  const imPark = (p) => Math.hypot(p.x - MITTE.x, p.z - MITTE.z) < PARK_R;
  const sekSeit = (a) => zeit.dauer(a, zeit.stunde) / 1000; // echte Sekunden seit Spielstunde a
  function feuerwerk(dt, player) {
    const nr = sommer ? FEUERWERKE.findIndex((a) => zeit.stunde >= a && sekSeit(a) < DAUER - 8) : -1;
    if (nr < 0) gezuendet = fw.laeuft ? gezuendet : -1;
    else if (gezuendet !== nr && !fw.laeuft) {
      gezuendet = nr; gesehen = 0;
      const p = [ABSCHUSS[0], ABSCHUSS[1]];
      fw.beginne({ x: p[0], y: H(...p), z: p[1] }, [0.87, -0.5], festTag() * 7 + nr * 3 + 11, sekSeit(FEUERWERKE[nr]));
      schauZu = p;
      if (Math.hypot(player.pos.x - MITTE.x, player.pos.z - MITTE.z) < 450) q().toast(nr ? '🎆 Zugabe! Noch ein Feuerwerk über dem Kurpark' : '🎆 Feuerwerk über dem Kurpark!', 5);
    }
    const lief = fw.laeuft;
    if (lief && imPark(player.pos)) gesehen += dt;
    fw.update(dt, ctx.camera);
    if (lief && !fw.laeuft) {
      schauZu = null;
      if (gesehen > 25) q().emit('lichterfest-feuerwerk');
      if (imPark(player.pos)) for (const f of rufer) if (f.sagt > 0) sag(f, 'Bravo! Bravo!');
    }
    spiegel.visible = fw.blitz > 0.02;
    spiegelU.uA.value = fw.blitz; spiegelU.uFarbe.value.copy(fw.blitzFarbe); spiegelU.uT.value += dt;
    const hook = fw.active ? heller : THREE.Object3D.prototype.onBeforeRender;
    if (scene.onBeforeRender !== hook) scene.onBeforeRender = hook;
  }
  function stopp() { fw.ende(); schauZu = null; gezuendet = -1; }

  // ================= Echtes Licht: das wandernde Punktlicht aus nachtlicht.js findet auch Kerzenreihen und Buden =================
  const scheine = [];
  for (const [i, s] of stellen.entries()) if (i && s.art !== 'schwimm') scheine.push({ st: i, x: s.x, y: H(s.x, s.z) + 2.8, z: s.z, gr: 0.6, farbe: 0xffa04a, schein: true });
  for (const o of [orte.wurst, orte.trinken]) scheine.push({ st: 0, x: o.theke[0], y: o.y + 2.3, z: o.theke[1], gr: 0.6, farbe: 0xffc070, schein: true });
  scheine.push({ st: 0, x: 120.5, y: H(120.5, -1411) + 5, z: -1411, gr: 1, farbe: 0xffd8a0, schein: true });
  function scheinen() {
    const l = ctx.jahreszeit.nachtlicht.laternen;
    for (const s of scheine) {
      const an = sommer && (s.st ? stellen[s.st].brennt > 0.5 : feld.stellen[0].y > 0.5);
      if (an === !!s.an) continue;
      s.an = an;
      if (an) l.push(s); else l.splice(l.indexOf(s), 1);
    }
  }

  // ================= Kalender =================
  ctx.feste.melde({ id: 'lichterfest', name: 'Lichterfest', ruf: 'S Liechterfescht', jahreszeit: 'sommer', von: VON, bis: BIS,
    ort: { x: 203.5, z: -1481, name: 'Lichter-Ausgabe im Kurpark', ruf: 'Liechterusgab im Kurpark z Bellinge' },
    ansage: `Hüt Obe isch Liechterfescht im Kurpark z Bellinge! ${umZeit(VON).replace(/^a/, 'A')} goht s los mit Musik, Wurscht un Schorle, `
      + `un wer hilft, darf Liechtli ufstelle un azünde. ${umZeit(22.5).replace(/^a/, 'A')} un nomol am ${uhrzeit(23.5)} git s e großes Füürwerk!` });

  // ================= Ablauf =================
  function stellenLauf(dt, player) {
    let duester = 0;
    stellen.forEach((s, i) => {
      if (!i) return;
      if (h >= 25) s.stehtSoll = 0;
      else if (h >= s.tStell && s.stehtSoll < 1) { s.stehtSoll = 1; s.tempo = 1; if (s.art === 'schwimm') s.brenntSoll = s.brennt = 1; }
      if (h >= s.tAus) s.brenntSoll = 0;
      else if (s.art !== 'schwimm' && h >= s.tZuend && !s.auto && s.brenntSoll < 1) { s.brenntSoll = 1; s.tempo = 1; }
      if (h >= s.tZuend) s.auto = true; // danach nur noch, was der Wind ausbläst
      if (s.nachbar > 0 && (s.nachbar -= dt) <= 0) { // ein Licht steckt die nächste Stelle an
        const n = stellen.filter((o) => o.trupp === s.trupp && o !== s && arbeit(o) === 'anzuenden').sort((a, b) => abstand(a, s) - abstand(b, s))[0];
        if (n && abstand(n, s) < 40) { n.brenntSoll = 1; n.tempo = 2; }
      }
      const zuSteht = s.art === 'schwimm' ? dt / 14 : (dt / 14) * s.tempo, zuBrennt = (dt / 12) * s.tempo;
      s.steht += Math.max(-dt / 20, Math.min(zuSteht, s.stehtSoll - s.steht));
      const b = Math.min(s.brenntSoll, s.art === 'schwimm' ? 1 : s.steht);
      s.brennt += Math.max(-dt / (h > 24 ? 14 : 5), Math.min(zuBrennt, b - s.brennt));
      if (s.brenntSoll > 0.01 && s.brenntSoll < 0.99) duester++;
      feld.setze(i, s.steht, s.brennt);
    });
    // Wind: bläst ab 22 Uhr hin und wieder eine halbe Stelle aus, nie direkt neben der Figur
    if (h > 22.1 && h < 23.9 && (wind -= dt) <= 0) {
      wind = 18 + Math.random() * 14;
      const l = duester < 6 ? TRUPPS.flat().map((i) => stellen[i]).filter((s) => s.brenntSoll === 1 && s.brennt > 0.95 && abstand(s, player.pos) > 18) : [];
      if (l.length) { const s = wahl(l); s.brenntSoll = 0.35 + Math.random() * 0.25; }
    }
    // Strom: Lampions, Leuchtbälle und Bäume ab der Dämmerung, kurz nach Mitternacht aus
    feld.setze(0, fest.visible ? 1 : 0, weich(20.6, 21.1, h) * (1 - weich(24.35, 24.4, h)));
  }

  function helferLauf(dt, player) {
    const da = h > 18.6 && h < 24.6;
    for (const f of helfer) {
      f.m.visible = da;
      if (!da) continue;
      // nächste Stelle nach Plan, die noch niemand gemacht hat
      const zuenden = h > 21.18, i = f.liste.find((k) => { const s = stellen[k]; return zuenden ? s.brennt < Math.min(0.97, s.brenntSoll || 1) && h < s.tZuend + 0.2 : s.steht < 0.97; });
      const s = stellen[i ?? f.liste[f.liste.length - 1]], an = zuenden ? s.brennt : s.steht, arbeitet = i != null && an > 0.02 && an < 0.97;
      const p = auf(s.weg, Math.min(0.97, i == null ? 0.5 : an) * s.L), dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
      f.box.visible = !zuenden;
      const weit = Math.hypot(player.pos.x - f.x, player.pos.z - f.z) > 70;
      if (d > 45 && weit) { f.x = p.x; f.z = p.z; } else if (d > 0.5) {
        const v = Math.min(d, (d > 8 ? 2.4 : 1.6) * dt), nx = f.x + (dx / d) * v, nz = f.z + (dz / d) * v, w = weit ? null : world.collide(nx, nz, 0.3);
        f.x = nx + (w?.[0] ?? 0); f.z = nz + (w?.[1] ?? 0);
        f.phase += dt * 7;
        f.m.rotation.y = Math.atan2(dx, dz);
      }
      const y = H(f.x, f.z);
      animateWalk(f.m, f.phase, d > 0.5 ? 0.55 : 0);
      if (!zuenden) { f.m.armL.rotation.x = f.m.armR.rotation.x = -0.9; }
      f.m.rotation.x = arbeitet ? 0.32 + 0.2 * Math.sin(f.phase * 0.7) : 0;
      if (arbeitet) f.m.armR.rotation.x = -0.9;
      f.m.position.set(f.x, y, f.z);
      if (f.sagt <= 0 && Math.random() < dt * 0.06 && Math.hypot(player.pos.x - f.x, player.pos.z - f.z) < 9) sag(f, wahl(zuenden ? ZUENDEN : HELFER));
    }
  }

  function leuteLauf(dt, player) {
    const px = player.pos.x, pz = player.pos.z, da = h > 17 && h < 24.7;
    const anteil = weich(17, 20, h) * 0.4 + weich(20.5, 21.8, h) * 0.6, geht = weich(23.95, 24.6, h);
    leute.visible = (da || h > 18) && h < 24.7 && Math.hypot(px - MITTE.x, pz - MITTE.z) < 380;
    if (!leute.visible) return;
    wiege += dt;
    const jetzt = Math.round(anteil * (1 - geht) * 40) / 40;
    if (jetzt !== menge.anteil || schauZu !== menge.schau || (wiege - (menge.t ?? -9) > 0.1)) { menge.schau = schauZu; menge.t = wiege; stelleMenge(jetzt, wiege); }
    for (const f of personal) f.m.visible = h > 17.5 && h < 24.5;
    geher.forEach((f, i) => {
      f.m.visible = i / geher.length < jetzt * 1.2;
      if (!f.m.visible) return;
      const steht = !!schauZu;
      if (!steht) { f.s += f.v * f.richtung * dt; if (f.s < 0 || f.s > f.L) { f.richtung *= -1; f.s = Math.max(0, Math.min(f.L, f.s)); } f.phase += dt * f.v * 4.6; }
      const p = auf(f.weg, f.s), x = p.x - p.dz * f.quer, z = p.z + p.dx * f.quer;
      f.m.position.set(x, H(x, z), z);
      f.m.rotation.y = steht ? Math.atan2(schauZu[0] - x, schauZu[1] - z) : Math.atan2(p.dx * f.richtung, p.dz * f.richtung);
      animateWalk(f.m, f.phase, steht ? 0 : 0.5);
      if (f.lampion) { f.m.armR.rotation.x = -1.15; f.lampion.material.opacity = 0.15 + 0.6 * zeit.nacht; }
    });
    // Leute in der Nähe reden
    if ((plauder -= dt) <= 0 && jetzt > 0.1) {
      plauder = schauZu ? 1.6 : 4 + Math.random() * 3;
      const frei2 = rufer.find((f) => f.sagt <= 0), nah = [];
      for (const { im, hier } of menge) for (let i = 0; i < im.count; i++) { const d = Math.hypot(hier[i].x - px, hier[i].z - pz); if (d > 2 && d < 15) nah.push(hier[i]); }
      if (frei2 && nah.length) { const p = wahl(nah); frei2.m.position.set(p.x, p.y, p.z); sag(frei2, wahl(schauZu ? OOOH : h > 21.4 ? STAUNEN : WARTEN)); }
    }
    for (const f of [...rufer, ...personal, ...helfer, ...geher]) if (f.sagt > 0 && (f.sagt -= dt) <= 0) f.blase.sprite.visible = false;
  }

  const api = {
    stellen, feld, feuerwerk: fw, ausgabe: AUSGABEN, ziel, imPark,
    get stunde() { return h; },
    get kiste() { return st.kiste; },
    nochStellen, darfZuenden, zahl: lichter.length,
    setSeason(key) { sommer = key === 'sommer'; vorh = null; if (!sommer) { aus(); stopp(); } },
  };
  function aus() {
    stelleHin(false);
    feld.gruppe.visible = leute.visible = ringe.visible = false;
    spot.s = null;
    ctx.musikpavillon.fest = false;
    scheinen();
  }

  api.update = (dt, input, player) => {
    if (!sommer) { if (fw.active) feuerwerk(dt, player); return; }
    h = festStunde();
    const t = festTag();
    if (vorh === null || t !== tag || h < vorh - 0.02 || h > vorh + 0.3) {
      if (tag !== null && vorh !== null && !(t === tag && Math.abs(h - vorh) < 0.3)) stopp();
      tag = t;
      stellen.forEach((s) => { s.auto = h >= s.tZuend; });
      einrichten();
    }
    vorh = h;
    feuerwerk(dt, player);
    stelleHin(h >= AUFBAU && h < WEG);
    ctx.musikpavillon.fest = h >= VON && h < BIS;
    const wach = h >= VON - 0.5 && h < 25.2;
    const weit = Math.hypot(ctx.camera.position.x - MITTE.x, ctx.camera.position.z - MITTE.z);
    feld.gruppe.visible = (wach || fest.visible) && weit < 620;
    if (h >= AUFBAU) stellenLauf(dt, player);
    if (feld.gruppe.visible) feld.update(dt, ctx.camera, ctx.renderer, zeit.nacht);
    scheinen();
    if (h > 16) { leuteLauf(dt, player); if (leute.visible) { helferLauf(dt, player); zeichneFiguren(); } } else leute.visible = false;

    if (h > 21 && carry.has('lichterbecher') && !nochStellen()) { // alles steht: die angebrochene Kiste geht zurück
      while (carry.take('lichterbecher'));
      st.kiste = 0; sichern();
      q().toast('🕯️ Alle Lichter stehen! Zum Anzünden gibt es an der Lichter-Ausgabe ein Stabfeuerzeug.', 5);
    }

    // Wo ist etwas zu tun? Der Ort zum Handeln wandert zur nächsten Stelle mit, Ringe zeigen die übrigen
    spot.s = null;
    let best = 3.4, n = 0;
    if (!player.car && wach) for (const s of stellen) {
      const a = arbeit(s);
      if (!a || !kann(a)) continue;
      const d = abstand(s, player.pos);
      if (d < 90) {
        const gr = 1 + 0.12 * Math.sin(wiege * 4);
        ringe.setMatrixAt(n++, M.compose(V.set(s.x, H(s.x, s.z) + 0.12, s.z), Q.identity(), S.set(gr, 1, gr)));
      }
      if (d < 30) { const g = griff(s, player.pos); if (g.d < best) { best = g.d; spot.s = s; spot.art = a; spot.x = g.x; spot.z = g.z; } }
    }
    ringe.count = n; ringe.visible = n > 0;
    if (n) ringe.instanceMatrix.needsUpdate = true;
  };
  return api;
}

let HOF = null;
const hofTex = () => (HOF ??= canvasTex(64, 64, (g) => {
  const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, 'rgba(255,255,255,0.9)'); v.addColorStop(0.25, 'rgba(255,255,255,0.3)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v; g.fillRect(0, 0, 64, 64);
}));
