// Rheinauenlauf in Rheinweiler: Volkslauf des Turnvereins Rheinweiler. Vorlage (tv-rheinweiler.com, Streckenverlauf):
// Start und Ziel am Sportplatz Kapellengrün, durch Reben und Kurpark an den Rhein und über das Schloss zurück. Der
// Sportplatz liegt westlich außerhalb der Spielwelt, darum steht der Startbogen auf dem Feldweg unterm Schloss. Die
// Runde (2,45 km) führt auf vorhandenen Wegen durch die Unterführung Rotbergerstraße auf den Rheinaueweg nach Norden,
// durch die Unterführung „Im Grund“ zurück, auf dem Fußweg neben der Landstraße und die Rotbergstraße ins Ziel – nie
// über Autobahn oder Gleise.
//
// Spielen: E am Startbogen, „3 – 2 – 1 – los“. Die Kontrollpunkte (orange Fahnen, auf der Minimap) der Reihe nach;
// wer ein Fahrzeug nimmt oder die Strecke verlässt, ist raus. Ausdauer: Spurten (Shift bzw. Stick weit) kostet Kraft,
// lockeres Traben erholt; ist sie leer, geht man nur noch, bis man wieder Luft hat. Ein Becher am Verpflegungsstand
// (E, halbe Strecke, einmal pro Lauf) füllt auf. Jede gültige Zeit geht in die Bestenliste.
//
// Im Frühling ist am Vormittag der offizielle Lauf (Festkalender): Zuschauer:innen, Wegposten, Absperrband,
// Verpflegungsstand und in kurzen Abständen Startwellen mit Läufer:innen. Sonst läuft man bei Tageslicht allein
// (Training); Bogen, Schilder und Ergebnistafel stehen das ganze Jahr.
//
// Schnittstelle (ctx.braeuche.get('rheinauenlauf')): START, lauf (null oder laufender Lauf), starten(), abbrechen(grund).
// Ereignis: ctx.quests.emit('rheinauenlauf', { zeit, offiziell }) bei jedem gültigen Zieleinlauf.
import * as THREE from 'three';
import { buildPerson, animateWalk, bibMaterial } from '../person.js';
import { speechBubble } from '../schloss.js';
import { mat, box } from '../bauteile.js';
import { rng } from '../world.js';
import { zeit } from '../zeit.js';
import { uhrzeit, umZeit } from '../uhrzeit.js';
import { OUTFIT_FROM } from '../belohnungen.js';
import { ridingSwing } from '../swing.js';

// Rundkurs (x, z), im Uhrzeigersinn ab dem Startbogen und wieder dorthin
export const ROUTE = [
  [-1265, 494], [-1283, 503], [-1301, 510], [-1297, 502], [-1296, 491], [-1299, 482], [-1305, 473], [-1321, 453],
  [-1323, 444], [-1324, 437], [-1294, 410], [-1193, 326], [-1075, 221], [-968, 115], [-872, 7], [-808, -68],
  [-713, -192], [-611, -354], [-596, -376], [-574, -362], [-549, -345], [-537, -337], [-526, -329], [-515, -322],
  [-520, -314], [-528, -307], [-537, -305], [-547, -303], [-596, -230], [-677, -122], [-734, -46], [-790, 24],
  [-836, 96], [-860, 136], [-872, 157], [-877, 153], [-891, 153], [-909, 171], [-933, 200], [-971, 236],
  [-1008, 274], [-1058, 323], [-1124, 381], [-1162, 413], [-1197, 446], [-1228, 473], [-1265, 494],
];
const S = [0]; // Weglänge bis zu jedem Punkt
for (let i = 1; i < ROUTE.length; i++) S.push(S[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
export const LAENGE = S[S.length - 1];
export const START = { x: ROUTE[0][0], z: ROUTE[0][1] };

// Punkt, Richtung (dx, dz) und rechte Seite (rx, rz) bei Weglänge s
function ort(s) {
  s = Math.max(0, Math.min(LAENGE, s));
  let i = 1;
  while (i < S.length - 1 && S[i] < s) i++;
  const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], L = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / L;
  const dx = (bx - ax) / L, dz = (bz - az) / L;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx, dz, rx: -dz, rz: dx };
}
const seite = (s, quer) => { const p = ort(s); return { ...p, x: p.x + p.rx * quer, z: p.z + p.rz * quer }; };
// nächste Weglänge zu (x, z), nur zwischen a und b (sonst wäre die Abkürzung zum Rückweg auch „auf der Strecke“)
function naechste(x, z, a, b) {
  let best = Infinity, sb = a;
  for (let i = 1; i < ROUTE.length; i++) {
    if (S[i] < a || S[i - 1] > b) continue;
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], dx = bx - ax, dz = bz - az, L = S[i] - S[i - 1] || 1;
    const lo = Math.max(0, (a - S[i - 1]) / L), hi = Math.min(1, (b - S[i - 1]) / L);
    const t = Math.max(lo, Math.min(hi, ((x - ax) * dx + (z - az) * dz) / (L * L)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; sb = S[i - 1] + L * t; }
  }
  return { d: best, s: sb };
}
const bei = (x, z) => naechste(x, z, 0, LAENGE).s;

// Kontrollpunkte (Weglänge, Name), der letzte ist das Ziel
export const KONTROLLEN = [
  [bei(-1294, 410), 'Unterführung'], [bei(-1075, 221), 'Rheinaue'], [bei(-808, -68), 'Rheinaueweg'],
  [bei(-611, -354), 'Wende am Rheinaueweg'], [bei(-596, -230), 'Fußweg'], [bei(-836, 96), 'Landstraße'],
  [bei(-1008, 274), 'Rotbergstraße'], [LAENGE, 'Ziel'],
];
const STAND_S = bei(-713, -192) - 40;  // Verpflegung, etwa halbe Strecke
const KORRIDOR = 13, RAUS = 4;         // Meter neben der Strecke, Sekunden bis zur Disqualifikation
export const KRAFT = { spurt: 9, trab: 5.5, gehen: 2.8, kostet: 8, trabErholt: 5, stehtErholt: 9, gehErholt: 4, wieder: 40 };
const WELLE = 45, LAEUFER = 16;        // Sekunden zwischen den Startwellen, höchstens so viele Läufer:innen unterwegs

const zeitText = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
const wahl = (a) => a[Math.floor(Math.random() * a.length)];
const PUBLIKUM = ['Hopp, hopp, hopp!', 'Sauber, numme so wyter!', 'Gib Gas, du schaffsch des!', 'Lauf, lauf, s isch nümme wit!',
  'Allez, allez! Sell sagt mer sogar in Rhiiwiler!', 'Di Wade sin e Gedicht!', 'Nit schlappmache jetz!'];
const POSTEN = ['Do lang, do lang!', 'Gueti Form hesch!', 'Numme nit hudle, s goht no wyt!', 'Spar dir e Schnuuf fürs Ziel!', 'Rechts halte, gell!'];
const STAND = ['E Becher Wasser? Nimm en mit!', 'Trink, sunsch kippsch um!', 'Hälfti hesch!'];
const ZIEL_RUF = ['Bravo! Im Ziel!', 'Lueg do, so e Läufer:in!', 'Do cha mer numme klatsche!'];

export default function (ctx) {
  const { scene, world, carry } = ctx;
  OUTFIT_FROM.laufshirt = { quest: 'rheinauenlauf' };
  const q = () => ctx.quests;
  const y = (x, z) => world.heightAt(x, z);
  const rnd = rng(1962);
  const fest = () => ctx.feste.laeuft('rheinauenlauf');

  const immer = new THREE.Group(), nurFest = new THREE.Group(); // Bogen, Schilder · Publikum, Stand, Band
  immer.name = 'rheinauenlauf'; nurFest.visible = false;
  scene.add(immer, nurFest);

  // ---------- Schilder ----------
  function schild(w, h, malen) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * 200); c.height = Math.round(h * 200);
    malen(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: 0x333333, emissiveMap: t }));
  }
  const text = (g, t, x, yy, px, farbe, max) => {
    g.fillStyle = farbe; g.font = `bold ${px}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, x, yy, max);
  };
  // Pfosten mit Tafel am Wegrand, Vorderseite gegen die Laufrichtung
  function stele(p, w, h, malen, hoch = 1.35) {
    const g = new THREE.Group();
    box(g, 0.07, hoch, 0.07, mat(0x8a9096), 0, hoch / 2 - 0.1, -0.03);
    const s = schild(w, h, malen);
    s.position.set(0, hoch, 0.01);
    g.add(s);
    box(g, w, h, 0.02, mat(0x53585e), 0, hoch, -0.01);
    g.position.set(p.x, y(p.x, p.z), p.z);
    g.rotation.y = Math.atan2(-p.dx, -p.dz);
    immer.add(g);
  }
  for (let m = 500; m < LAENGE - 100; m += 500) {
    stele(seite(m, 2.4), 0.7, 0.5, (g, W, H) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff6a13'; g.fillRect(0, 0, W, 22);
      text(g, `${(m / 1000).toLocaleString('de-DE')} km`, W / 2, H / 2 + 8, 52, '#1d2633', W - 8);
    });
  }
  // Wegweiser vor den Abzweigen: Pfeil nach links, rechts oder geradeaus
  for (const [jx, jz] of [[-1301, 510], [-1324, 437], [-611, -354], [-515, -322], [-547, -303], [-877, 153], [-1197, 446]]) {
    const s = bei(jx, jz), a = ort(s - 8), b = ort(s + 8);
    const dreh = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz); // > 0: rechts herum
    stele(seite(s - 7, 2.3), 0.8, 0.55, (g, W, H) => {
      g.fillStyle = '#ffd400'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H * 0.4); g.rotate(dreh > 0.45 ? Math.PI / 2 : dreh < -0.45 ? -Math.PI / 2 : 0);
      g.fillStyle = '#16181c'; g.beginPath();
      for (const [px, py] of [[0, -36], [34, 0], [13, 0], [13, 34], [-13, 34], [-13, 0], [-34, 0]]) g.lineTo(px, py);
      g.fill(); g.restore();
      text(g, 'LAUF', W / 2, H - 17, 26, '#16181c');
    });
  }

  // ---------- Start- und Zielbogen ----------
  {
    const p = ort(0), g = new THREE.Group(), holz = mat(0xf2f2ee), orange = mat(0xff6a13);
    for (const s of [-1, 1]) {
      box(g, 0.28, 3.6, 0.28, holz, s * 2.7, 1.7, 0);
      for (let i = 0; i < 3; i++) box(g, 0.3, 0.35, 0.3, orange, s * 2.7, 0.55 + i * 1.1, 0);
      const wx = p.x + p.rx * s * 2.7, wz = p.z + p.rz * s * 2.7;
      world.addObstacle([[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]].map(([u, v]) => [wx + u, wz + v]), 3.6);
    }
    box(g, 5.7, 0.9, 0.1, orange, 0, 3.55, 0);
    for (const s of [-1, 1]) { // Banner auf beiden Seiten
      const b = schild(5.4, 0.78, (c, W, H) => {
        c.fillStyle = '#12447a'; c.fillRect(0, 0, W, H);
        text(c, 'START · RHEINAUENLAUF · ZIEL', W / 2, 60, 74, '#fff', W - 40);
        text(c, 'Turnverein Rheinweiler', W / 2, H - 38, 44, '#ffd400', W - 40);
      });
      b.position.set(0, 3.55, s * 0.056);
      b.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(b);
    }
    for (let i = 0; i < 10; i++) box(g, 0.42, 0.012, 0.42, mat(i % 2 ? 0x16181c : 0xf4f4f4), -1.89 + i * 0.42, 0.05, 0.21 * (i % 2 ? 1 : -1)); // Zielstrich
    g.position.set(p.x, y(p.x, p.z), p.z);
    g.rotation.y = Math.atan2(p.dx, p.dz);
    immer.add(g);
  }
  // Ergebnistafel am Start, nordwestlich neben dem Weg
  {
    const p = seite(bei(-1228, 473) + 18, 2.9);
    ctx.bestenliste.tafel({ x: p.x, z: p.z, heading: Math.atan2(-p.rx, -p.rz), disziplin: 'rheinauenlauf', titel: 'Rheinauenlauf' });
  }

  // ---------- Fest: Absperrband, Publikum, Wegposten, Verpflegungsstand ----------
  {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 16;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 16);
    g.fillStyle = '#d3202a';
    for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 10, 0); g.lineTo(x + 26, 0); g.lineTo(x + 16, 16); g.fill(); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const band = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
    // [Abzweig, Richtung in den gesperrten Weg]
    for (const [[jx, jz], [wx, wz]] of [
      [[-1301, 510], [-1484, 626]], [[-1283, 503], [-1232, 622]], [[-1197, 446], [-1175, 469]], [[-1324, 437], [-1340, 450]],
      [[-877, 153], [-842, 93]], [[-596, -376], [-581, -403]], [[-515, -322], [-499, -311]], [[-547, -303], [-537, -316]],
    ]) {
      const L = Math.hypot(wx - jx, wz - jz), dx = (wx - jx) / L, dz = (wz - jz) / L;
      const px = jx + dx * 4.5, pz = jz + dz * 4.5, gr = new THREE.Group();
      for (const s of [-1, 1]) box(gr, 0.08, 1.1, 0.08, mat(0x8a9096), s * 1.8, 0.5, 0);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.12), band);
      b.position.y = 0.95;
      gr.add(b);
      gr.position.set(px, y(px, pz), pz);
      gr.rotation.y = Math.atan2(dx, dz);
      nurFest.add(gr);
    }
  }

  const figuren = []; // Publikum und Wegposten: { m, bubble, art, t, phase, ruhe }
  function figur(s, quer, art, shirt) {
    const p = seite(s, quer), m = buildPerson(rnd, shirt);
    m.position.set(p.x, y(p.x, p.z), p.z);
    const q0 = ort(s);
    m.rotation.y = Math.atan2(q0.x - p.x, q0.z - p.z) + (rnd() - 0.5) * 0.5; // zur Strecke
    nurFest.add(m);
    const f = { m, bubble: speechBubble(m, art === 'posten' ? 'Wegposten' : art === 'stand' ? 'Turnverein' : 'Zuschauer:in'), art, t: 0, ruhe: 0, phase: rnd() * 6 };
    figuren.push(f);
    return f;
  }
  // Zuschauer:innen an Start und Ziel, hinter den Pfosten
  for (const [s, quer] of [[2, 3.4], [3.6, -3.3], [6, 3.7], [8, -3.6], [LAENGE - 3, 3.3], [LAENGE - 4.5, -3.5], [LAENGE - 7, 3.8], [LAENGE - 9, -3.2], [LAENGE - 12, 3.4], [LAENGE - 14, -3.7]]) figur(s, quer, 'publikum');
  for (const [px, pz] of [[-1305, 473], [-968, 115], [-611, -354], [-547, -303], [-872, 157], [-1124, 381]]) {
    const f = figur(bei(px, pz) - 3, -2.6, 'posten', 0x2a4a2a);
    box(f.m, 0.64, 0.6, 0.39, mat(0xd8ff20), 0, 1.3, 0); // Warnweste
    box(f.m, 0.65, 0.07, 0.4, mat(0xd8d8d8), 0, 1.15, 0);
  }
  const standP = seite(STAND_S, 3.1);
  {
    const g = new THREE.Group(), weiss = mat(0xf4f4f0), holz = mat(0x6b4a2e), blau = mat(0x2f7fd0);
    box(g, 2.6, 0.06, 0.8, holz, 0, 0.86, 0);
    box(g, 2.62, 0.5, 0.82, weiss, 0, 0.62, 0);
    for (const x of [-1.15, 1.15]) box(g, 0.08, 0.86, 0.6, holz, x, 0.43, 0);
    const becher = new THREE.CylinderGeometry(0.05, 0.04, 0.11, 8);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(becher, weiss);
      m.position.set(-0.9 + (i % 8) * 0.17, 0.945, 0.3 - Math.floor(i / 8) * 0.17);
      g.add(m);
    }
    for (const x of [0.75, 1.05]) box(g, 0.24, 0.42, 0.24, blau, x, 1.1, -0.18);
    const b = schild(2.6, 0.42, (c, W, H) => {
      c.fillStyle = '#12447a'; c.fillRect(0, 0, W, H);
      text(c, 'Verpflegung · TV Rheinweiler', W / 2, H / 2, 40, '#fff', W - 24);
    });
    b.position.set(0, 0.62, 0.42);
    g.add(b);
    g.position.set(standP.x, y(standP.x, standP.z), standP.z);
    g.rotation.y = Math.atan2(-standP.rx, -standP.rz); // Vorderseite zum Weg
    nurFest.add(g);
  }
  const helfer = [figur(STAND_S - 0.8, 4.1, 'stand', 0x12447a), figur(STAND_S + 0.8, 4.1, 'stand', 0x12447a)];
  const sag = (f, t, dauer = 3.5) => { f.bubble.say(t); f.t = dauer; };

  // ---------- Läufer:innen (NPC) ----------
  const laeufer = [];
  const SHIRT = [0xd92c2c, 0x2467c9, 0x1f9d55, 0xf2c200, 0x8a2fb0, 0x14b8c4, 0xf4f4f4, 0xe85a9a];
  for (let i = 0; i < LAEUFER; i++) {
    const m = buildPerson(rnd, SHIRT[i % SHIRT.length]);
    const bib = bibMaterial(101 + i);
    for (const z of [0.181, -0.181]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), bib);
      p.position.set(0, 1.28, z);
      if (z < 0) p.rotation.y = Math.PI;
      m.add(p);
    }
    m.visible = false;
    scene.add(m);
    laeufer.push({ m, s: 0, v: 5, quer: 0, phase: 0, an: false, h: 0 });
  }
  function losschicken(s = 0) {
    const l = laeufer.find((o) => !o.an);
    if (!l) return;
    l.an = l.m.visible = true;
    l.s = s;
    l.v = 4.3 + Math.random() * 2.2;       // m/s: die Langsamen kann man überholen, die Schnellen nur mit Einteilen
    l.quer = (Math.random() - 0.5) * 2.2;
    l.phase = Math.random() * 6;
    const p = seite(s, l.quer);
    l.h = y(p.x, p.z);
    l.m.position.set(p.x, l.h, p.z);
  }
  let welle = 0;
  function startwelle() { for (let i = 0; i < 4; i++) losschicken(i * 1.3); welle = WELLE; }
  function raeumen() { for (const l of laeufer) l.an = l.m.visible = false; }

  // ---------- Kontrollpunkt-Tor (immer nur das nächste) ----------
  const tor = new THREE.Group();
  {
    const orange = new THREE.MeshBasicMaterial({ color: 0xff6a13, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      box(tor, 0.09, 3.2, 0.09, mat(0xf4f4f4), s * 2.4, 1.5, 0);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), orange);
      f.position.set(s * 1.92, 2.8, 0);
      tor.add(f);
    }
    // Lichtsäule darüber: auch von weitem zu sehen
    const licht = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    licht.position.y = 11;
    tor.add(licht);
    const linie = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.35).rotateX(-Math.PI / 2), orange);
    linie.position.y = 0.08;
    tor.add(linie);
  }
  tor.visible = false;
  scene.add(tor);
  const marke = { x: 0, z: 0, glyph: '🏁', color: '#ff6a13', label: '' };

  // ---------- HUD ----------
  const hud = document.createElement('div');
  hud.id = 'lauf';
  hud.hidden = true;
  hud.innerHTML = '<div class="lz"></div><div class="lk"></div><div class="lb"><i></i></div><div class="lw"></div><button type="button">✖ Aufgeben</button>';
  document.body.append(hud);
  const [hZeit, hInfo, hBalken, hWarn, hKnopf] = hud.children;
  hKnopf.addEventListener('click', () => { hKnopf.blur(); abbrechen('Du hast aufgegeben.'); });

  // ---------- Der Lauf ----------
  let lauf = null, hudAus = 0;
  const api = { START, LAENGE, get lauf() { return lauf; }, laeufer, starten, abbrechen };

  function setzeTor() {
    const [s] = KONTROLLEN[lauf.kp], p = ort(s), ziel = lauf.kp === KONTROLLEN.length - 1;
    tor.visible = !ziel;
    tor.position.set(p.x, y(p.x, p.z), p.z);
    tor.rotation.y = Math.atan2(p.dx, p.dz);
    Object.assign(marke, { x: p.x, z: p.z, label: KONTROLLEN[lauf.kp][1] });
  }
  function starten() {
    const p = ctx.player;
    if (lauf || p.car) return;
    const offiziell = fest();
    if (!offiziell && zeit.nacht > 0.4) return q().toast('Im Dunkeln läuft niemand – komm bei Tageslicht wieder.', 5);
    lauf = { offiziell, zustand: 'count', countdown: 3, t: 0, t0: 0, kp: 0, s: 0, raus: 0, kraft: 100, leer: false, becher: false, x: p.pos.x, z: p.pos.z };
    hudAus = 0;
    hud.hidden = false;
    hKnopf.hidden = false;
    hud.classList.remove('ok');
    setzeTor();
    q().extraMarkers.push(marke);
    q().toast(offiziell ? '🏃 Offizieller Rheinauenlauf – uff d Plätz!' : '🏃 Trainingslauf: allein gegen die Uhr', 4);
  }
  function ende() {
    lauf = null;
    tor.visible = false;
    ctx.player.tempo = 1;
    const i = q().extraMarkers.indexOf(marke);
    if (i >= 0) q().extraMarkers.splice(i, 1);
    hKnopf.hidden = true;
    hWarn.textContent = '';
  }
  function abbrechen(grund) {
    if (!lauf) return;
    ende();
    hud.hidden = true;
    q().toast(`✖ Lauf ungültig. ${grund}`, 6);
  }
  function ziel() {
    const t = lauf.t, offiziell = lauf.offiziell;
    ende();
    hudAus = 8;
    hud.classList.add('ok');
    hZeit.textContent = `🏁 ${zeitText(t)}`;
    hInfo.textContent = offiziell ? 'Im Ziel beim Rheinauenlauf!' : 'Trainingslauf geschafft';
    q().toast(`🏁 Ziel! ${(LAENGE / 1000).toFixed(2).replace('.', ',')} km in ${zeitText(t)} min${offiziell ? '' : ' (Training)'}`, 7);
    ctx.bestenliste?.melde('rheinauenlauf', t);
    for (const f of figuren) if (f.art === 'publikum') { f.ruhe = 3; if (Math.random() < 0.3) sag(f, wahl(ZIEL_RUF)); }
    q().emit('rheinauenlauf', { zeit: t, offiziell });
  }

  function tick(dt, input, player) {
    const L = lauf;
    if (player.car || ctx.bus.rider || ctx.railway.rider || ctx.multiplayer.rider || ridingSwing()) return abbrechen('Zu Fuß, nicht gefahren oder geritten!');
    const { x, z } = player.pos;
    const jetzt = performance.now();
    if (L.zustand === 'count') {
      if (Math.hypot(x - START.x, z - START.z) > 6) return abbrechen('Fehlstart – bleib bis zum „Los“ am Bogen.');
      L.countdown -= dt;
      hZeit.textContent = String(Math.max(1, Math.ceil(L.countdown)));
      hInfo.textContent = 'Uff d Plätz …';
      hBalken.firstChild.style.width = '100%';
      L.x = x; L.z = z;
      if (L.countdown > 0) return;
      L.zustand = 'lauf';
      L.t0 = jetzt;
      q().toast('Los!', 2);
    }
    L.t = (jetzt - L.t0) / 1000;

    // Strecke: Fortschritt nur im Fenster um den letzten Stand, sonst wäre jede Abkürzung gültig
    if (Math.hypot(x - L.x, z - L.z) > 20) return abbrechen('So weit springt niemand – Abkürzung!');
    L.x = x; L.z = z;
    const n = naechste(x, z, L.s - 40, L.s + 45);
    if (n.d <= KORRIDOR) { L.s = n.s; L.raus = 0; }
    else L.raus += dt;
    if (L.raus > RAUS || n.d > 45) return abbrechen('Du hast die Strecke verlassen (Abkürzung).');
    hWarn.textContent = L.raus ? `⚠ Zurück auf die Strecke! ${Math.ceil(RAUS - L.raus)} s` : '';
    const [ks, name] = KONTROLLEN[L.kp], zielPunkt = L.kp === KONTROLLEN.length - 1;
    if (!L.raus && (zielPunkt ? L.s > ks - 2.5 : L.s > ks - 3)) {
      if (zielPunkt) return ziel();
      L.kp++;
      setzeTor();
      q().toast(`✔ Kontrollpunkt ${L.kp}/${KONTROLLEN.length - 1}: ${name} · ${zeitText(L.t)}`, 3);
    }

    // Ausdauer: player.tempo wirkt ab dem nächsten Schritt
    const tempo = Math.hypot(player.vel.x, player.vel.y), laeuft = tempo > 0.5;
    const will = input.down('ShiftLeft', 'ShiftRight');
    if (laeuft && will && !L.leer) L.kraft -= KRAFT.kostet * dt;
    else L.kraft += (!laeuft ? KRAFT.stehtErholt : L.leer ? KRAFT.gehErholt : KRAFT.trabErholt) * dt;
    L.kraft = Math.max(0, Math.min(100, L.kraft));
    if (L.kraft <= 0 && !L.leer) { L.leer = true; q().toast('😮‍💨 Ausser Pumpe! Erst wieder zu Luft kommen …', 3); }
    if (L.leer && L.kraft >= KRAFT.wieder) L.leer = false;
    player.tempo = L.leer ? KRAFT.gehen / (will ? 9 : 4.5) : will ? KRAFT.spurt / 9 : KRAFT.trab / 4.5;

    hZeit.textContent = zeitText(L.t);
    hInfo.textContent = `${zielPunkt ? 'Zum Ziel!' : `Kontrolle ${L.kp + 1}/${KONTROLLEN.length - 1}: ${name}`} · noch ${Math.max(0, Math.round((LAENGE - L.s) / 10) * 10)} m`;
    hBalken.firstChild.style.width = `${L.kraft}%`;
    hud.classList.toggle('leer', L.leer);
  }

  // ---------- E am Startbogen und am Stand ----------
  carry.spot({
    x: START.x, z: START.z, r: 3.6,
    hint: () => (lauf ? '' : fest() ? 'E: Rheinauenlauf starten' : zeit.nacht > 0.4 ? 'Trainingslauf nur bei Tageslicht' : 'E: Trainingslauf starten'),
    act: () => starten(),
  });
  const becher = seite(STAND_S, 1.6);
  carry.spot({
    x: becher.x, z: becher.z, r: 4.5,
    when: () => nurFest.visible || (lauf?.offiziell ?? false),
    hint: () => (lauf?.zustand === 'lauf' && !lauf.becher ? 'E: Becher Wasser nehmen' : ''),
    act: () => {
      if (!lauf || lauf.becher) return;
      lauf.becher = true;
      lauf.kraft = 100;
      lauf.leer = false;
      sag(helfer[0], wahl(STAND));
      q().toast('🥤 Ein Becher Wasser – wieder bei Kräften!', 3);
    },
  });

  // ---------- Fest ----------
  ctx.feste.melde({
    id: 'rheinauenlauf', name: 'Rheinauenlauf', ruf: 'De Rheinauelauf', jahreszeit: 'fruehling', von: 10, bis: 12.5,
    ort: { x: START.x, z: START.z, name: 'Startbogen unterm Schloss Rheinweiler', ruf: 'Startboge unterm Schloss z Rhiiwiler' },
    ansage: `${umZeit(10).replace(/^a/, 'A')} goht z Rhiiwiler de Rheinauelauf los! Zweiehalb Kilometer dur d Rheinaue, `
      + `bis am ${uhrzeit(12.5)} starte d Wälle. Laufschueh a und an de Startboge unterm Schloss!`,
  });

  let dran = null; // Fest beim letzten Frame
  api.update = (dt, input, player) => {
    const an = fest() || (lauf?.offiziell ?? false);
    if (an !== dran) {
      nurFest.visible = an;
      if (an && dran === null) for (let i = 1; i <= 8; i++) losschicken((i / 9) * LAENGE * 0.8); // mitten ins Fest gekommen
      if (an) welle = 0;
      dran = an;
    }
    if (fest() && (welle -= dt) <= 0) startwelle();

    if (lauf) tick(dt, input, player);
    else if (hudAus > 0 && (hudAus -= dt) <= 0) hud.hidden = true;

    const px = player.pos.x, pz = player.pos.z;
    for (const l of laeufer) {
      if (!l.an) continue;
      l.s += l.v * dt * (0.92 + 0.08 * Math.sin(l.phase * 0.05));
      if (l.s >= LAENGE) { l.an = l.m.visible = false; continue; }
      const p = seite(l.s, l.quer * Math.min(1, l.s / 12, (LAENGE - l.s) / 12));
      l.h = world.groundAt(p.x, p.z, l.h); // in der Unterführung unten bleiben, nicht auf der Autobahn
      l.phase += dt * l.v * 2.1;
      l.m.position.set(p.x, l.h, p.z);
      l.m.rotation.y = Math.atan2(p.dx, p.dz);
      if (Math.abs(p.x - px) < 120 && Math.abs(p.z - pz) < 120) animateWalk(l.m, l.phase, 0.85);
    }
    if (!nurFest.visible) return;
    for (const f of figuren) {
      if (f.t > 0 && (f.t -= dt) <= 0) f.bubble.sprite.visible = false;
      const d = Math.hypot(f.m.position.x - px, f.m.position.z - pz);
      f.ruhe -= dt;
      if (d > 90) continue;
      if (lauf && d < 12 && f.ruhe <= 0 && f.art !== 'stand') { f.ruhe = 9; if (Math.random() < 0.7) sag(f, wahl(f.art === 'posten' ? POSTEN : PUBLIKUM)); }
      // anfeuern: Arme hoch, wenn jemand vorbeikommt
      const jubel = f.art !== 'stand' && (d < 14 || laeufer.some((l) => l.an && Math.abs(l.m.position.x - f.m.position.x) < 9 && Math.abs(l.m.position.z - f.m.position.z) < 9));
      f.phase += dt * 9;
      if (jubel) {
        f.m.armL.rotation.set(-2.6 + Math.sin(f.phase) * 0.35, 0, -0.25);
        f.m.armR.rotation.set(-2.6 - Math.sin(f.phase) * 0.35, 0, 0.25);
      } else { f.m.armL.rotation.set(0, 0, 0); f.m.armR.rotation.set(0, 0, 0); }
    }
  };
  api.setSeason = (key) => {
    if (lauf?.offiziell && key !== 'fruehling') abbrechen('Die Jahreszeit hat gewechselt.');
    if (key !== 'fruehling') { raeumen(); nurFest.visible = false; dran = false; }
  };
  return api;
}