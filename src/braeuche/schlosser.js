// Schlosser:in bei Kienzler Metalltechnik (Aufgabe 58, quests/schlosser.js): eine Arbeit fürs ganze Jahr.
//
// In der Welt: In der offenen Ladezone unter Tor 1 (kienzler.js) stehen an der Westwand die Bandsäge mit Rollenbahn
// (das Material kommt vom Kragarmregal daneben), am vorhandenen Schweißtisch Absaugung, Schweißvorhang und Gasflasche,
// an der Ostwand die Werkbank mit Schraubstock und Schleifbock, daneben das Auftragsbrett mit dem Schild der
// Betriebszeiten und die Vorarbeiterin. Auf dem Hof parkt der Pritschenwagen der Firma. Die Fahrgassen des Staplers
// (Aufgabe 14, Hofrunde) bleiben frei.
//
// So läuft ein Auftrag (ein Werkstück, gut anderthalb Minuten Werkstatt, dazu die Fahrt):
// 1. Auftragsbrett (E, nur zur Betriebszeit 7–18 Uhr Spielzeit; ein angefangener Auftrag darf fertig werden).
// 2. Zuschneiden: Leertaste halten schiebt das Profil über die Rollenbahn – es läuft nach, zurück geht es nicht –,
//    E sägt. Die rote Marke am Maßband zeigt das Maß; je Millimeter daneben sinkt die Güte.
// 3. Schweißen: Der Helm klappt herunter, der Lichtbogen brennt. D führt den Brenner die Naht entlang (A bremst),
//    W/S halten die Spur gegen die unruhige Hand. Zu schnell: die Naht bleibt kalt und reißt; zu langsam: durchgebrannt.
// 4. Entgraten: Leertaste halten, bis der Grat weg ist, und rechtzeitig loslassen – wer zu lang draufhält, schleift
//    eine Kerbe. Ein Zug je Grat.
// 5. Aus Zuschnitt (30 %), Naht (45 %) und Schliff (25 %) ergibt sich die Güte in Prozent. Das Werkstück liegt auf der
//    Pritsche; man fährt zur Kundschaft und montiert es zu Fuß mit E. Es bleibt stehen (Spielstand), Pfusch steht schief.
// Sind alle Plätze der eigenen Stufe bestückt, gibt es Abholaufträge ohne Fahrt (weniger Lohn).
//
// Montageorte (ORTE), nach Luftbild und Photo Spheres ausgesucht – überall fehlte so ein Teil:
// Bushaltestelle Bamlach (Anlehnbügel am Rand des Pflasters südlich der Wartehalle), Friedhof Bamlach (Gießkannenständer
// hinter dem Westtor), Jugendtreff Baracke Rheinweiler (Fahrradständer am Rand des Betonhofs), Kapelle auf dem
// Mariahügel (Handläufe an den zwei Steinstufen), Reitkunstzentrum (Heuraufe im Paddock), Rathaus Bad Bellingen
// (Geländer an der Eingangstreppe der Baustelle). Das Meisterstück, ein Hoftor mit Rebranke, steht als Ausstellungsstück
// am Hofrand zur Römerstraße, mit Namenstafel.
//
// Laufbahn: Azubi → Gesell:in nach 3 guten Aufträgen (Güte ab 60 %) → nach 8 guten Aufträgen steht das Meisterstück am
// Brett; mit mindestens 80 % ist man Meister:in. Titel „Schlossergesell:in“ / „Schlossermeister:in“, Kleidung
// Schweißerschürze, Hupe Flex.
//
// Lohn (Bestand: Aufträge 5–18 € je Runde von 2–5 Minuten, Geldziel Rebstück und Straußi 670 €), ein Auftrag dauert
// mit Fahrt und Montage 4–6 Minuten:
//   Grundlohn Azubi-Stücke (Bügel, Gießkannenständer, Fahrradständer)   8–9 €
//   Grundlohn Gesellen-Stücke (Handlauf, Geländer, Heuraufe)          13–14 €, Meisterstück 18 €
//   × Stufe: Azubi 1 · Gesell:in 1,15 · Meister:in 1,3
//   × Güte: ab 90 % 1,2 · ab 75 % 1 · ab 60 % 0,75 · darunter 0,4 (Pfusch, zählt nicht für die Laufbahn)
//   + Anfahrt: Rheinweiler, Reitzentrum, Mariahügel 2 €, Bad Bellingen 4 €; Abholauftrag ohne Fahrt: 40 %
//   also 3–13 € als Azubi, bis 26 € als Meister:in – rund 120 bis 250 € je Stunde. Am Dienst des Tages doppelt
//   (vereine.js; als einzige Ganzjahresarbeit der Dorfgemeinschaft nur jeden zweiten Spieltag).
//
// Schnittstelle (ctx.braeuche.get('schlosser')): stand(), offen(), verbinde(q), aufgabe(q), orte (Montageplätze), spiel (das Spielobjekt in
// ctx.sport.games), wagen (Pritschenwagen). Spielstand: localStorage bamla.schlosser.
import * as THREE from 'three';
import { HALL, hallPt, BAY } from '../kienzler-site.js';
import { Vehicle } from '../vehicles.js';
import { buildPerson, animateWalk, OUTFITS } from '../person.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';
import { HORNS, audio } from '../hupe.js';
import { zeit } from '../zeit.js';
import { M, MASS, werkstueck, baueWerkstatt, Funken, SAEGE_U, SAEGE_V, TISCH, BANK_U, BANK_V, BRETT_V } from './_schlosser-teile.js';

const STORE = 'bamla.schlosser';
export const ZEIT = [7, 18];
export const STUFEN = ['Azubi', 'Gesell:in', 'Meister:in'];
export const TITEL = { 'Schlossergesell:in': 'schlosser-gesell', 'Schlossermeister:in': 'schlosser-meister' };
export const GUT = 60, GESELL_AB = 3, MEISTER_AB = 8, MEISTER_GUETE = 80;
const FAKTOR = [1, 1.15, 1.3];

// schnitte: Maße in mm; naht: t = Sekunden bei richtigem Tempo, drift = Unruhe der Hand (m/s), welle = Schwung der Naht (m)
export const WERK = {
  buegel: { name: 'Anlehnbügel', stufe: 0, lohn: 8, schnitte: [850, 400], naht: { t: 8, drift: 0.012, welle: 0 }, grate: 4 },
  kannen: { name: 'Gießkannenständer', stufe: 0, lohn: 8, schnitte: [1300, 750], naht: { t: 8, drift: 0.013, welle: 0 }, grate: 4 },
  radstaender: { name: 'Fahrradständer', stufe: 0, lohn: 9, schnitte: [1100, 520, 520], naht: { t: 9, drift: 0.014, welle: 0.006 }, grate: 4 },
  handlauf: { name: 'Handlauf', stufe: 1, lohn: 13, schnitte: [1250, 950, 950], naht: { t: 10, drift: 0.02, welle: 0.012 }, grate: 5 },
  gelaender: { name: 'Treppengeländer', stufe: 1, lohn: 14, schnitte: [1100, 1000, 760], naht: { t: 10, drift: 0.022, welle: 0.016 }, grate: 6 },
  raufe: { name: 'Heuraufe', stufe: 1, lohn: 14, schnitte: [1350, 900, 850], naht: { t: 10, drift: 0.022, welle: 0.014 }, grate: 6 },
  meister: { name: 'Meisterstück', stufe: 1, lohn: 18, schnitte: [1380, 1250, 620, 310], naht: { t: 11, drift: 0.028, welle: 0.024 }, grate: 7 },
};

// Montageplätze: ry dreht das Werkstück (Vorderseite +z), weit = Anfahrtszuschlag in €, y = feste Höhe (Türschwelle der
// Kapelle, kapelle-mariahuegel.js), sonst steht es auf dem Gelände
export const ORTE = [
  { id: 'bus-1', typ: 'buegel', x: -125.9, z: -66.9, ry: 0, ort: 'Bushaltestelle Bamlach', weit: 0 },
  { id: 'bus-2', typ: 'buegel', x: -125.9, z: -65.1, ry: 0, ort: 'Bushaltestelle Bamlach', weit: 0 },
  { id: 'friedhof', typ: 'kannen', x: -58.9, z: 50.95, ry: 0, ort: 'Friedhof Bamlach', weit: 0 },
  { id: 'baracke-1', typ: 'radstaender', x: -812.92, z: 587.95, ry: -0.4757, ort: 'Jugendtreff Baracke', weit: 2 },
  { id: 'baracke-2', typ: 'radstaender', x: -814.87, z: 586.94, ry: -0.4757, ort: 'Jugendtreff Baracke', weit: 2 },
  { id: 'kapelle-1', typ: 'handlauf', x: 530.435, z: -400.883, ry: -2.3207, y: 59.57, ort: 'Kapelle auf dem Mariahügel', weit: 2 },
  { id: 'kapelle-2', typ: 'handlauf', x: 531.665, z: -399.737, ry: -2.3207, y: 59.57, ort: 'Kapelle auf dem Mariahügel', weit: 2 },
  { id: 'reit', typ: 'raufe', x: -576.2, z: 585.2, ry: 0.5, ort: 'Reitkunstzentrum', weit: 2 },
  { id: 'rathaus-1', typ: 'gelaender', x: 389.97, z: -1682.53, ry: -0.1556, ort: 'Rathaus Bad Bellingen', weit: 4 },
  { id: 'rathaus-2', typ: 'gelaender', x: 389.73, z: -1680.95, ry: -0.1556, ort: 'Rathaus Bad Bellingen', weit: 4 },
];
const SCHAU = { id: 'schau', typ: 'meister', x: -304.9, z: 259.5, ry: 1.3256, ort: 'Ausstellung am Hof', weit: 0 };
const ORT = Object.fromEntries([...ORTE, SCHAU].map((o) => [o.id, o]));
const PARK = { x: -301.6, z: 243.0, h: -0.2446 }; // Pritschenwagen am Hofrand zur Römerstraße
const WAGEN_R = 45, MONTAGE_R = 4.5;

const H_U = Math.atan2(HALL.u[0], HALL.u[1]), H_V = Math.atan2(-HALL.u[1], HALL.u[0]); // Blick entlang der Front bzw. in die Halle
export const BRETT = hallPt(16.05, BRETT_V), SAEGE = hallPt(3.4, SAEGE_V - 0.5), SCHWEISS = hallPt(TISCH[0], 5.0), BANK = hallPt(15.6, BANK_V);
export const SCHRITTE = ['Am Auftragsbrett in der Ladezone einen Auftrag holen (E, 7 bis 18 Uhr)', 'An der Bandsäge zuschneiden (E)',
  'Am Schweißtisch die Naht schweißen (E)', 'An der Werkbank entgraten (E)', 'Mit dem Pritschenwagen zur Kundschaft fahren', 'Das Werkstück montieren (E)'];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rund = (g) => Math.round(g * 10) / 10;
const pct = (g) => `${String(rund(g)).replace('.', ',')} %`;
const rechteck = (x, z, ry, hw, hd) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
};

export function lohn(typ, guete, stufe, ort) {
  const f = guete >= 90 ? 1.2 : guete >= 75 ? 1 : guete >= GUT ? 0.75 : 0.4;
  const basis = WERK[typ].lohn * FAKTOR[stufe] * f;
  return Math.round((ort === 'abhol' ? basis * 0.4 : basis + (ORT[ort]?.weit ?? 0)) * 2) / 2;
}

// ---------- Sprüche (Markgräflerisch) ----------
const SAGT = {
  auftrag: ['Do, e neue Uftrag. Mach’s suuber!', 'Des pressiert nit, aber gnau mueß es sii.', 'Lueg uff s Maß – gschnitte isch gschnitte.'],
  zu: ['Fiirobe! Mir schaffe vo siebe bis sechsi – kumm morn wieder.', 'D Werkstatt isch zue. Vo siebe bis sechsi wird gschafft.'],
  s: [['Uff de Millimeter – so mueß des sii!', 'Suuber gsägt, do fählt nüt.'], ['S goht – aber miss s nächscht Mol zweimol.', 'E Fingerbreit denäbe, s wird scho passe.'], ['Jesses, hesch mit em Meterstab vo de Oma gmesse?', 'Des isch z kurz – un dra schweiße cha mr s nümmi.']],
  n: [['E Naht wie gmolt!', 'Do luegt mr gern ane – suuber zoge.'], ['Hebt, aber schön isch anderscht.', 'S hebt. E Schönheitspriis git’s nit.'], ['Des isch kei Naht, des isch Vogeldreck.', 'Do hesch brote statt gschweißt.']],
  e: [['Glatt wie e Kinderfüdle.', 'Do bliebt keine me hänge.'], ['Do bliebt mr no e weng hänge.', 'Fascht – e paar Grät sin no dra.'], ['Jetz hesch Kerbe drin – weniger isch meh.', 'Mit de Flex isch mr schnell z wit.']],
  kunde: [['Des het jo e Meischter gmacht – merci vielmol!', 'Wie us em Katalog! Vergelt’s Gott.'], ['Passt scho, danke.', 'Recht so, des duet’s.'], ['Hm. Schief isch au e Richtig.', 'Na jo. S nächscht Mol bitte grad.']],
};
const stufeVon = (g) => (g >= 0.85 ? 0 : g >= 0.6 ? 1 : 2);

// ---------- Kleidung und Hupe (belohnungen.js) ----------
OUTFITS.schweisser = { name: 'Schweißerschürze', build(g) {
  // Lederschürze von der Brust bis zum Knie mit Trägern, hochgeklappter Schweißhelm, Stulpenhandschuh am Gürtel
  const teil = (w, h, d, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); };
  teil(0.56, 0.98, 0.02, 0x6b4a2e, 0, 1.0, 0.19);
  for (const x of [-0.17, 0.17]) teil(0.05, 0.2, 0.02, 0x5a3d24, x, 1.56, 0.19);
  teil(0.62, 0.05, 0.37, 0x3a2a1a, 0, 1.18, 0);
  teil(0.4, 0.05, 0.4, 0x2a2c2f, 0, 2.02, 0);
  teil(0.36, 0.3, 0.05, 0x2a2c2f, 0, 2.16, 0.17, -0.9);
  teil(0.2, 0.07, 0.01, 0x2f5a3a, 0, 2.2, 0.29, -0.9);
  teil(0.1, 0.22, 0.06, 0xb08a52, 0.26, 1.06, 0.12);
} };
OUTFIT_FROM.schweisser = { quest: 'schlosser' };
HORNS.flex = { name: 'Flex', play(t, v) { // Winkelschleifer: läuft hoch, kreischt kurz im Metall, läuft aus
  const ac = audio(), out = ac.createGain();
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.3 * v, t + 0.08); out.gain.setValueAtTime(0.3 * v, t + 0.75); out.gain.linearRampToValueAtTime(0, t + 1.05);
  out.connect(ac.destination);
  const o = ac.createOscillator(), og = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(430, t + 0.25); o.frequency.setValueAtTime(390, t + 0.4); o.frequency.exponentialRampToValueAtTime(200, t + 1.05);
  og.gain.value = 0.5; o.connect(og).connect(out); o.start(t); o.stop(t + 1.1);
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
  src.buffer = rauschen(ac); src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 1.5;
  ng.gain.setValueAtTime(0, t); ng.gain.setValueAtTime(0.9, t + 0.3); ng.gain.setValueAtTime(0, t + 0.72);
  src.connect(bp).connect(ng).connect(out); src.start(t); src.stop(t + 1.1);
  setTimeout(() => out.disconnect(), 2500);
} };
HORN_FROM.flex = { quest: 'schlosser' };

// ---------- Geräusche: Grundton und Rauschen, solange gearbeitet wird ----------
let RAUSCH = null;
function rauschen(ac) {
  if (RAUSCH?.sampleRate === ac.sampleRate) return RAUSCH;
  RAUSCH = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = RAUSCH.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return RAUSCH;
}
const KLANG = { saege: [190, 2600, 0.6], naht: [100, 5200, 0.92], flex: [330, 3800, 0.7], bohrer: [150, 1500, 0.3] }; // Grundton, Bandpass, Rauschanteil
function klang(typ) {
  const [f0, bp, anteil] = KLANG[typ];
  let k = null;
  const an = () => {
    const ac = audio(), out = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(), src = ac.createBufferSource(), fil = ac.createBiquadFilter(), ng = ac.createGain();
    out.gain.value = 0; out.connect(ac.destination);
    o.type = 'sawtooth'; o.frequency.value = f0; og.gain.value = 0.3 * (1 - anteil); o.connect(og).connect(out); o.start();
    src.buffer = rauschen(ac); src.loop = true; fil.type = 'bandpass'; fil.frequency.value = bp; fil.Q.value = 1.2; ng.gain.value = anteil;
    src.connect(fil).connect(ng).connect(out); src.start();
    k = { ac, out, o, src };
  };
  return {
    laut(v, f = 1) {
      try {
        if (!k) { if (v <= 0) return; an(); }
        k.out.gain.setTargetAtTime(v, k.ac.currentTime, 0.03);
        k.o.frequency.value = f0 * f;
      } catch { /* kein Ton verfügbar */ }
    },
    aus() {
      if (!k) return;
      try { k.o.stop(); k.src.stop(); k.out.disconnect(); } catch { /* schon aus */ }
      k = null;
    },
  };
}

const scheinTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, '#d8ecffcc'); gr.addColorStop(0.5, '#7fb4ff44'); gr.addColorStop(1, '#7fb4ff00');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

const N_NAHT = 40; // Abschnitte der Schweißnaht
const NAHT_L = 0.9;

class Schlosser {
  constructor(ctx) {
    this.ctx = ctx;
    const { scene, world } = ctx;
    this.world = world;
    this.mode = null;
    this.q = null;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE)); } catch { /* privater Modus, kaputter Stand */ }
    this.st = { n: 0, gut: 0, best: 0, stufe: 0, montiert: {}, meister: 0, ...s };

    // Werkstatt in Hallenkoordinaten (u, y absolut, v)
    const G = this.G = new THREE.Group();
    G.position.set(HALL.o[0], 0, HALL.o[1]);
    G.rotation.y = Math.atan2(-HALL.u[1], HALL.u[0]);
    const fl = this.fl = (u, v) => world.heightAt(...hallPt(u, v));
    this.arm = baueWerkstatt(G, fl, ZEIT).arm;
    this.arm.rotation.z = 0.75;
    scene.add(G);
    const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => hallPt(u, v));
    world.addObstacle(rect(BAY.u0, 0.3, 2.8, 5.95), 1.1);             // Säge mit Rollenbahn und Kiste
    world.addObstacle(rect(TISCH[0] - 1, 5.5, TISCH[0] + 1, 6.5), 0.9); // Schweißtisch
    world.addObstacle(rect(15.85, 5.7, BAY.u1, 7.2), 1.3);              // Schweißgerät, Gasflasche
    world.addObstacle(rect(16.08, 2.55, BAY.u1, 4.65), 1.0);            // Werkbank

    this.baueSpielteile();
    this.funken = new Funken(scene);
    this.hud = document.getElementById('sport-hud');
    this.glas = document.createElement('div'); // Blick durchs Schweißglas
    this.glas.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .35s';
    ctx.renderer.domElement.after(this.glas);
    this.ton = { saege: klang('saege'), naht: klang('naht'), flex: klang('flex'), bohrer: klang('bohrer') };

    // Pritschenwagen: steht auf dem Hof, kehrt außer Sicht dorthin zurück (main.js: returnVehicles)
    const w = this.wagen = new Vehicle(scene, 'pritsche', PARK.x, PARK.z, PARK.h, 0xf1f1ee);
    w.name = 'Kienzler-Pritschenwagen';
    w.setHome();
    ctx.vehicles.push(w);
    this.ladung = null;

    // Vorarbeiterin am Auftragsbrett (nur zur Betriebszeit)
    const r = this.rosi = buildPerson(() => 0.37, 0xf07c1e);
    const [rx, rz] = hallPt(16.3, 2.15);
    r.position.set(rx, world.heightAt(rx, rz), rz);
    r.rotation.y = H_U + Math.PI;
    scene.add(r);

    // Was schon montiert ist, steht
    for (const [id, g] of Object.entries(this.st.montiert)) if (ORT[id]) this.stelle(ORT[id], g);
    if (this.st.meister) this.stelle(SCHAU, this.st.meister);

    ctx.quests.passSections.push((p, el) => this.renderPass(p, el));
    addEventListener('pagehide', () => { for (const t of Object.values(this.ton)) t.aus(); });
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.st)); } catch { /* privater Modus */ } }
  stand() { return { ...this.st, rang: STUFEN[this.st.stufe], frei: ORTE.filter((o) => !(o.id in this.st.montiert)).length }; }
  offen() { return zeit.stunde >= ZEIT[0] && zeit.stunde < ZEIT[1]; }
  sagt(text, secs = 5) { this.ctx.quests.toast(`Vorarbeiterin Rosi: „${text}“`, secs); }
  wp(u, y, v) { const [x, z] = hallPt(u, v); return [x, y, z]; }

  // ---------- Bewegliche Teile der drei Arbeitsschritte (in Hallenkoordinaten) ----------
  baueSpielteile() {
    const G = this.G, fl = this.fl;
    const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.visible = false; G.add(m); return m; };
    // Säge: Profilstange, abgesägtes Stück, rote Marke
    const fs = this.fs = fl(SAEGE_U, SAEGE_V);
    const profil = new THREE.MeshLambertMaterial({ color: 0x8c3b2c }); // rotbraun grundiert wie die Profile auf dem Hof
    this.stange = mesh(new THREE.BoxGeometry(0.07, 0.07, 3.3), profil, SAEGE_U, fs + 0.915, SAEGE_V - 1.65);
    this.stueck = mesh(new THREE.BoxGeometry(0.07, 0.07, 1), profil, SAEGE_U, fs + 0.915, SAEGE_V);
    this.marke = mesh(new THREE.BoxGeometry(0.5, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), SAEGE_U + 0.12, fs + 0.955, SAEGE_V);
    const fahne = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.2, 0.012), this.marke.material);
    fahne.position.set(0.25, 0.1, 0);
    this.marke.add(fahne);

    // Schweißtisch: geheftetes Blech mit Fuge, Raupe, Brenner, Lichtbogen
    const [tu, tv] = TISCH, ft = this.ft = fl(tu, tv);
    this.blech = mesh(new THREE.BoxGeometry(1.02, 0.014, 0.46), M.stahl, tu, ft + 0.897, tv);
    const dunkel = new THREE.MeshBasicMaterial({ color: 0x16181a });
    this.fuge = new THREE.InstancedMesh(new THREE.BoxGeometry(NAHT_L / N_NAHT + 0.004, 0.003, 0.008), dunkel, N_NAHT);
    this.raupe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 7, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }), N_NAHT);
    this.raupe.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const m of [this.fuge, this.raupe]) { m.visible = false; m.frustumCulled = false; G.add(m); }
    const br = this.brenner = new THREE.Group();
    const duese = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.007, 0.09, 7), M.gold);
    duese.position.set(0, 0.045, 0);
    const griff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 7), M.schwarz);
    griff.position.set(0, 0.14, -0.1); griff.rotation.x = -1.0;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.11), new THREE.MeshLambertMaterial({ color: 0xb08a52 }));
    hand.position.set(0, 0.2, -0.2);
    br.add(duese, griff, hand);
    br.rotation.x = -0.5;
    br.visible = false;
    G.add(br);
    const tex = scheinTex();
    const sprite = (farbe, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: farbe, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); sp.scale.setScalar(s); sp.visible = false; G.add(sp); return sp; };
    this.bogen = sprite(0xffffff, 0.3);
    this.schein = sprite(0x9fc8ff, 5);
    // Widerschein des Lichtbogens auf Boden und Rückwand (kein echtes Licht)
    const fleck = (w, h, x, y, z) => { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: 0x9fc8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }), x, y, z); return m; };
    this.lichtBoden = fleck(9, 9, tu, ft + 0.1, tv - 0.6);
    this.lichtBoden.rotation.x = -Math.PI / 2;
    this.lichtWand = fleck(7, 4.2, tu, ft + 1.9, BAY.d - 0.1);
    this.lichtWand.rotation.y = Math.PI;

    // Werkbank: Flachstahl im Schraubstock, Grate, Kerben, Flex
    const fb = this.fb = fl(BANK_U, BANK_V), bu = this.bu = BANK_U - 0.22, by = this.by = fb + 1.21;
    this.stab = mesh(new THREE.BoxGeometry(0.05, 0.06, 1.15), M.stahl, bu, by - 0.03, BANK_V);
    const gratGeo = new THREE.SphereGeometry(0.03, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), gratMat = new THREE.MeshLambertMaterial({ color: 0xb8742c, emissive: 0x3a1a00 });
    this.grate = []; this.kerben = [];
    for (let i = 0; i < 8; i++) {
      this.grate.push(mesh(gratGeo, gratMat, bu, by, BANK_V));
      this.kerben.push(mesh(new THREE.BoxGeometry(0.052, 0.02, 0.05), dunkel, bu, by, BANK_V));
    }
    const fx = this.flex = new THREE.Group();
    const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 14), M.dunkel);
    scheibe.rotation.z = Math.PI / 2;
    const leib = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), M.gruen);
    leib.position.set(-0.17, 0.06, 0);
    const haube = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.15), M.schwarz);
    haube.position.set(-0.02, 0.05, 0);
    fx.add(scheibe, leib, haube);
    fx.rotation.y = -1.0; // Griff schräg zur Figur, damit der Grat zu sehen bleibt
    fx.visible = false;
    G.add(fx);
    this.scheibe = scheibe;

    // Schweißhelm an der Figur (klappt beim Schweißen herunter)
    const helm = this.helm = new THREE.Group();
    const schild = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.05), M.schwarz);
    schild.position.set(0, -0.19, 0.21);
    const fenster = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.01), new THREE.MeshBasicMaterial({ color: 0x1f5a36 }));
    fenster.position.set(0, -0.14, 0.24);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), M.schwarz);
    helm.add(schild, fenster, band);
    helm.position.set(0, 2.03, 0);
    helm.visible = false;
    this.ctx.player.mesh.add(helm);
  }

  // ---------- Montiertes ----------
  stelle(o, guete) {
    const { world, scene } = this.ctx, g = werkstueck(o.typ, { deko: true, name: this.ctx.multiplayer?.name || 'Du', guete });
    g.position.set(o.x, o.y ?? world.heightAt(o.x, o.z), o.z);
    g.rotation.y = o.ry;
    if (guete < GUT) g.rotation.z = 0.07; // Pfusch steht schief
    scene.add(g);
    const m = MASS[o.typ];
    world.addObstacle(rechteck(o.x, o.z, o.ry, m.hw, m.hd), m.h);
    return g;
  }
  lade(typ) {
    if (this.ladung?.typ === typ) return;
    this.entlade();
    const g = werkstueck(typ), m = MASS[typ];
    g.typ = typ;
    if (m.hw > m.hd) g.rotation.y = Math.PI / 2; // lange Seite längs zur Pritsche
    if (m.h > 1.7 && typ !== 'raufe') { g.rotation.z = Math.PI / 2; g.position.set(m.h / 2 - 0.1, 0.1, 0); } // Hohes liegt
    this.wagen.mesh.bed.add(g);
    this.ladung = g;
  }
  entlade() { this.ladung?.removeFromParent(); this.ladung = null; }

  // ---------- Aufgabe ----------
  verbinde(q) { this.q = q; }
  get def() { return this.ctx.quests.defs.find((d) => d.id === 'schlosser'); }
  get schritt() { return this.q?.accepted ? this.q.step : -1; }
  get auftrag() { return this.schritt > 0 ? this.q.data.a ?? null : null; }

  // nächster Auftrag: freie Plätze der eigenen Stufe, das Meisterstück, sonst ein Abholauftrag
  neuerAuftrag() {
    const st = this.st;
    if (st.stufe === 1 && st.gut >= MEISTER_AB && !st.meister) return { typ: 'meister', ort: 'schau' };
    const frei = ORTE.filter((o) => !(o.id in st.montiert) && WERK[o.typ].stufe <= Math.min(st.stufe, 1));
    if (frei.length) { const o = frei.filter((f) => WERK[f.typ].stufe === Math.min(st.stufe, 1)); const w = pick(o.length ? o : frei); return { typ: w.typ, ort: w.id }; }
    return { typ: pick(Object.keys(WERK).filter((t) => t !== 'meister' && WERK[t].stufe <= st.stufe)), ort: 'abhol' };
  }
  ziel(a) { return a.ort === 'abhol' ? 'wird abgeholt' : a.ort === 'schau' ? 'für die Ausstellung am Hof' : `Kundschaft: ${ORT[a.ort].ort}`; }

  nimmAuftrag() {
    const { quests } = this.ctx, q = this.q, d = this.def;
    if (!q || !d) return;
    if (!q.accepted) {
      if (!this.offen()) return this.sagt(pick(SAGT.zu));
      quests.accept(d); // erstes Mal oder eine neue Runde
      if (!q.accepted) return;
    }
    if (q.step > 0) return;
    if (!this.offen()) return this.sagt(pick(SAGT.zu));
    const a = this.neuerAuftrag(), w = WERK[a.typ];
    q.data.a = a;
    q.data.g = {};
    q.advance(1);
    quests.toast(`📋 Auftrag: ${w.name}, ${this.ziel(a)} – ${w.schnitte.length} Schnitte, eine Naht, ${w.grate} Grate. Rosi: „${a.typ === 'meister' ? 'Jetz gilt’s: di Meischterstuck, e Hoftor mit Rebranke. Unter achtzig Prozent nimmt’s d Kommission nit ab.' : pick(SAGT.auftrag)}“`, 8);
  }

  // jeden Frame, solange die Aufgabe angenommen ist (quests/schlosser.js): Ziel und Schrittwechsel
  aufgabe(q) {
    const a = q.data.a, s = q.step, w = this.wagen;
    if (!s || !a) { if (s) q.advance(0); return q.target(...BRETT, 'Auftragsbrett'); }
    if (s === 1) return q.target(...SAEGE, 'Bandsäge');
    if (s === 2) return q.target(...SCHWEISS, 'Schweißtisch');
    if (s === 3) return q.target(...BANK, 'Werkbank');
    const o = ORT[a.ort];
    if (!o) return q.target(...BRETT, 'Auftragsbrett');
    q.target(o.x, o.z, o.ort);
    if (a.typ === 'meister') return;
    this.lade(a.typ);
    const p = this.ctx.player;
    // Wagen irgendwo abgestellt und man steht ohne ihn am Hof: er steht wieder auf seinem Platz
    if (p.car !== w && !w.remote && Math.abs(w.speed) < 0.1 && w.awayFromHome() && Math.hypot(w.x - o.x, w.z - o.z) > WAGEN_R
      && Math.hypot(p.pos.x - PARK.x, p.pos.z - PARK.z) < 40 && Math.hypot(w.x - p.pos.x, w.z - p.pos.z) > 60) w.returnHome();
    if (s === 4 && Math.hypot(w.x - o.x, w.z - o.z) < WAGEN_R) q.advance(5);
  }

  // ---------- Hinweise und E ----------
  get busy() { return !!this.mode; }
  get noJump() { return !!this.mode; }

  hint(player) {
    if (player.car) return '';
    if (this.mode === 'saege') return this.sg.phase === 'vor' ? 'Leertaste: Vorschub · E: Sägen · Q: Aufhören' : 'Q: Aufhören';
    if (this.mode === 'naht') return 'D: Brenner führen · A: Bremsen · W/S: Spur halten · Q: Aufhören';
    if (this.mode === 'schliff') return 'Leertaste: Schleifen · Q: Aufhören';
    if (this.mode) return 'Montage läuft …';
    const nah = (p, r) => Math.hypot(player.pos.x - p[0], player.pos.z - p[1]) < r;
    const s = this.schritt, a = this.auftrag;
    if (nah(BRETT, 2.0)) {
      if (a) return `Auftrag: ${WERK[a.typ].name}, ${this.ziel(a)} – ${SCHRITTE[s].replace(' (E)', '')}`;
      return this.offen() ? 'E: Auftrag vom Brett nehmen' : `Werkstatt geschlossen – Betriebszeit ${ZEIT[0]} bis ${ZEIT[1]} Uhr`;
    }
    if (nah(SAEGE, 1.7)) return s === 1 ? 'E: Profile zuschneiden' : a ? '' : 'Bandsäge – erst am Brett einen Auftrag holen';
    if (nah(SCHWEISS, 1.6)) return s === 2 ? 'E: Schweißen' : s === 1 ? 'Schweißtisch – erst zuschneiden' : a ? '' : 'Schweißtisch – erst am Brett einen Auftrag holen';
    if (nah(BANK, 1.6)) return s === 3 ? 'E: Entgraten' : s === 1 || s === 2 ? 'Werkbank – erst sägen und schweißen' : a ? '' : 'Werkbank – erst am Brett einen Auftrag holen';
    if (s >= 4 && a && ORT[a.ort]) {
      const o = ORT[a.ort];
      if (!nah([o.x, o.z], MONTAGE_R)) return '';
      if (a.typ !== 'meister' && Math.hypot(this.wagen.x - o.x, this.wagen.z - o.z) > WAGEN_R) return 'Das Werkstück liegt noch auf dem Pritschenwagen – erst herfahren';
      return a.typ === 'meister' ? 'E: Meisterstück aufstellen' : `E: ${WERK[a.typ].name} montieren`;
    }
    return '';
  }

  use(player) {
    const h = this.hint(player);
    if (!h && !this.mode) return false;
    if (this.mode === 'saege') { if (this.sg.phase === 'vor') this.saegen(); return true; }
    if (this.mode || !h.startsWith('E:')) { if (!this.mode && h.startsWith('Werkstatt geschlossen')) this.sagt(pick(SAGT.zu)); return true; }
    const s = this.schritt;
    if (h.startsWith('E: Auftrag')) this.nimmAuftrag();
    else if (s === 1) this.startSaege(player);
    else if (s === 2) this.startNaht(player);
    else if (s === 3) this.startSchliff(player);
    else if (s >= 4) this.startMontage(player);
    return true;
  }

  // Figur an den Arbeitsplatz stellen, Kamera fest
  platz(player, [x, z], heading, pos, look, nah = !!pos) {
    this.player = player;
    player.pos.set(x, 0, z);
    player.facing = heading;
    player.groundY = this.world.heightAt(x, z);
    const m = player.mesh;
    m.position.set(x, player.groundY, z);
    m.rotation.y = heading;
    animateWalk(m, 0, 0);
    if (pos) this.ctx.cam.free = { pos, look };
    m.visible = !nah; // in der Nahansicht stünde die eigene Figur im Bild
    this.hud.hidden = false;
  }
  ende() {
    const m = this.player?.mesh;
    if (m) { m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0); m.visible = true; }
    this.mode = null;
    delete this.ctx.cam.free;
    this.hud.hidden = true;
    this.glas.style.opacity = 0;
    this.helm.visible = false;
    for (const t of Object.values(this.ton)) t.aus();
    for (const o of [this.brenner, this.bogen, this.schein, this.lichtBoden, this.lichtWand, this.flex, this.marke]) o.visible = false;
    this.zeigeTeile();
  }
  // Das Werkstück liegt dort, wo der nächste Schritt ist
  zeigeTeile() {
    const s = this.schritt;
    this.stange.visible = s === 1;
    if (this.mode !== 'saege') { this.stange.position.z = SAEGE_V - 1.65; this.stueck.visible = false; this.arm.rotation.z = 0.75; }
    this.blech.visible = this.fuge.visible = s === 2;
    this.raupe.visible = s === 2 && this.mode === 'naht';
    this.stab.visible = s === 3;
    if (s !== 3 || this.mode !== 'schliff') for (const g of [...this.grate, ...this.kerben]) g.visible = false;
  }

  bar(titel, text, anteil, marke) { // Balken mit grünem Feld und Zeiger (0 … 1)
    const z = marke == null ? '' : `<div style="position:relative;height:12px;margin-top:6px;border-radius:6px;background:linear-gradient(90deg,#ff6b4a,#ffd400 ${anteil[0] * 100 - 8}%,#7fe07f ${anteil[0] * 100}%,#7fe07f ${anteil[1] * 100}%,#ffd400 ${anteil[1] * 100 + 8}%,#ff6b4a)"><i style="position:absolute;top:-3px;left:${clamp(marke, 0, 1) * 100}%;width:4px;height:18px;margin-left:-2px;background:#fff;border-radius:2px;box-shadow:0 0 3px #000"></i></div>`;
    this.hud.innerHTML = `<b>${titel}</b> · ${text}${z}`;
  }

  // ---------- 1. Zuschneiden ----------
  startSaege(player) {
    const w = WERK[this.q.data.a.typ];
    this.mode = 'saege';
    this.sg = { i: 0, pos: 0, v: 0, t: 0, phase: 'vor', tt: 0, res: [], soll: w.schnitte, name: w.name };
    this.platz(player, SAEGE, H_U + Math.PI, null, null, true);
    this.stange.visible = this.marke.visible = true;
    this.kameraSaege();
  }
  kameraSaege() {
    const sg = this.sg, m = sg.soll[sg.i] / 1000, f = this.fs;
    this.marke.position.z = SAEGE_V + m;
    this.ctx.cam.free = { pos: this.wp(SAEGE_U + 0.95, f + 2.75, SAEGE_V + m * 0.5 - 0.1), look: this.wp(SAEGE_U + 0.1, f + 0.9, SAEGE_V + m * 0.5 - 0.1) };
  }
  saegen() { this.sg.phase = 'schnitt'; this.sg.tt = 0; this.sg.v = 0; }
  updateSaege(dt, input) {
    const sg = this.sg, soll = sg.soll[sg.i], m = this.player.mesh;
    m.armR.rotation.x = -1.15; m.armL.rotation.x = -0.9;
    if (sg.phase === 'vor') {
      sg.v = input.down('Space') ? Math.min(0.5, sg.v + 0.55 * dt) : Math.max(0, sg.v - 1.2 * dt);
      sg.pos = Math.min(1.56, sg.pos + sg.v * dt);
      if ((sg.t += dt) > 12) this.saegen(); // der Automat wartet nicht ewig
      this.ton.saege.laut(sg.v > 0.01 ? 0.05 : 0, 0.4);
      const ist = Math.round(sg.pos * 1000), d = (ist - soll) / 60;
      this.bar(`Zuschnitt ${sg.i + 1} / ${sg.soll.length}`, `${sg.name} · Soll ${soll} mm · Ist <b>${ist} mm</b>`, [0.47, 0.53], 0.5 + d / 2);
    } else if (sg.phase === 'schnitt') {
      sg.tt += dt;
      const k = Math.min(1, sg.tt / 0.8);
      this.arm.rotation.z = 0.75 - 0.75 * Math.sin(k * Math.PI);
      this.ton.saege.laut(0.16, 1 + 0.2 * Math.sin(k * Math.PI));
      if (k > 0.2 && k < 0.8) this.funken.emit(this.wp(SAEGE_U + 0.05, this.fs + 0.95, SAEGE_V), [HALL.u[0] * 0.7, 0.5, HALL.u[1] * 0.7], 4, 2.5);
      if (k >= 1) {
        const err = Math.abs(sg.pos * 1000 - soll), g = clamp(1 - (err - 2) / 38, 0, 1);
        sg.res.push(g);
        sg.text = `Schnitt ${sg.i + 1}: ${Math.round(sg.pos * 1000)} mm – ${err < 2.5 ? 'passt genau' : `${Math.round(err)} mm daneben`}`;
        sg.phase = 'weg'; sg.tt = 0; sg.len = sg.pos;
        this.stueck.visible = sg.len > 0.02;
        this.stueck.scale.z = Math.max(0.02, sg.len);
        this.ton.saege.laut(0);
      }
    } else { // das abgesägte Stück rollt in die Kiste, die Stange steht wieder am Blatt
      sg.tt += dt;
      this.hud.innerHTML = `<b>${sg.text}</b>`;
      sg.pos = 0;
      const weg = Math.max(0, sg.tt - 0.4) * 2.6;
      this.stueck.position.z = SAEGE_V + sg.len / 2 + weg;
      this.stueck.position.y = this.fs + 0.915 - Math.max(0, sg.len + weg - 1.7) * 0.6;
      if (sg.tt > 1.1) {
        this.stueck.visible = false;
        if (++sg.i >= sg.soll.length) return this.fertig('s', sg.res);
        sg.phase = 'vor'; sg.t = 0;
        this.kameraSaege();
      }
    }
    this.stange.position.z = SAEGE_V + sg.pos - 1.65;
  }

  // ---------- 2. Schweißen ----------
  fuge0(x) { const n = this.nt; return n.welle * Math.sin(x * Math.PI * 3 + n.ph); } // Lage der Fuge quer zur Tischmitte
  nahtPunkt(x, y) { return [TISCH[0] + NAHT_L / 2 - NAHT_L * x, TISCH[1] + y]; } // Fortschritt 0 … 1, Querlage → Hallenkoordinaten
  legeFuge(typ, ph) { // Fuge des Auftrags auf dem Blech zeigen
    this.nt = { ...(this.nt || {}), welle: WERK[typ].naht.welle, ph };
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < N_NAHT; i++) { const x = (i + 0.5) / N_NAHT, [u, v] = this.nahtPunkt(x, this.fuge0(x)); this.fuge.setMatrixAt(i, m4.makeTranslation(u, this.ft + 0.905, v)); }
    this.fuge.instanceMatrix.needsUpdate = true;
  }
  startNaht(player) {
    const a = this.q.data.a, w = WERK[a.typ];
    this.mode = 'naht';
    this.nt = { x: 0, v: 1 / w.naht.t, y: 0, t: 0, intro: 0, aus: 0, heat: new Float32Array(N_NAHT), err: new Float32Array(N_NAHT), res: new Float32Array(N_NAHT), gelegt: 0,
      v0: 1 / w.naht.t, drift: w.naht.drift, welle: w.naht.welle, ph: a.ph ?? 0, p1: Math.random() * 6, p2: Math.random() * 6, name: w.name };
    this.nt.y = this.fuge0(0);
    this.raupe.count = 0;
    this.raupe.visible = true;
    const f = this.ft;
    this.platz(player, SCHWEISS, H_V, this.wp(TISCH[0], f + 1.62, TISCH[1] - 0.7), this.wp(TISCH[0], f + 0.9, TISCH[1] - 0.02));
    this.helm.visible = true;
    this.helm.rotation.x = -1.3;
    this.brenner.visible = true;
  }
  updateNaht(dt, input) {
    const n = this.nt, m = this.player.mesh, f = this.ft;
    m.armR.rotation.x = -1.05; m.armL.rotation.x = -0.5;
    n.t += dt;
    if (n.intro < 1) { // Helm herunter
      n.intro = Math.min(1, n.intro + dt / 0.8);
      this.helm.rotation.x = -1.3 * (1 - n.intro);
      this.glas.style.opacity = n.intro;
    } else if (n.x < 1) {
      const ax = input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']), ay = input.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']);
      const zielV = Math.max(0, ax) * 2 * n.v0;
      n.v += (zielV - n.v) * Math.min(1, dt / (ax < 0 ? 0.2 : 0.55));
      const i0 = Math.min(N_NAHT - 1, Math.floor(n.x * N_NAHT));
      n.x = Math.min(1, n.x + n.v * dt);
      n.y = clamp(n.y + (n.drift * (0.6 * Math.sin(n.t * 1.3 + n.p1) + 0.4 * Math.sin(n.t * 2.9 + n.p2)) + ay * 0.05) * dt, -0.1, 0.1);
      n.heat[i0] += dt * n.v0 * N_NAHT;
      n.err[i0] = Math.max(n.err[i0], Math.abs(n.y - this.fuge0(n.x)));
      const i1 = Math.min(N_NAHT, Math.floor(n.x * N_NAHT));
      while (n.gelegt < i1) this.legeRaupe(n.gelegt++);
      // Lichtbogen, Funken, Zischen
      const [u, v] = this.nahtPunkt(n.x, n.y), tip = this.wp(u, f + 0.915, v);
      this.brenner.position.set(u, f + 0.915, v);
      this.bogen.position.set(u, f + 0.925, v);
      this.schein.position.set(u, f + 1.0, v);
      const hell = 0.55 + Math.random() * 0.45; // der Lichtbogen flackert
      this.bogen.visible = this.schein.visible = this.lichtBoden.visible = this.lichtWand.visible = true;
      this.bogen.scale.setScalar(0.2 + hell * 0.22);
      this.schein.material.opacity = 0.5 * hell;
      this.lichtBoden.material.opacity = 0.45 * hell;
      this.lichtWand.material.opacity = 0.4 * hell;
      if (Math.random() < 0.7) this.funken.emit(tip, [0, 1, 0], 2, 1.6, 1.6);
      this.ton.naht.laut(0.1 + Math.random() * 0.08, 0.8 + Math.random() * 0.5);
      const p = new THREE.Vector3(...tip).project(this.ctx.camera);
      this.glas.style.background = `radial-gradient(circle at ${(p.x + 1) * 50}% ${(1 - p.y) * 50}%, rgba(190,255,220,.1) 0, rgba(0,26,14,.42) 16%, rgba(0,14,8,.74) 60%)`;
      const tempo = n.v / n.v0, e = Math.abs(n.y - this.fuge0(n.x));
      this.bar(`Schweißen · ${Math.round(n.x * 100)} %`, `${tempo < 0.7 ? '<b>zu langsam – brennt durch</b>' : tempo > 1.45 ? '<b>zu schnell – Naht bleibt kalt</b>' : 'Tempo gut'} · ${e > 0.035 ? '<b>neben der Fuge!</b>' : e > 0.012 ? 'Spur wackelt' : 'Spur gut'}`, [0.35, 0.72], tempo / 2);
    } else { // Naht fertig: Lichtbogen aus, Helm hoch
      if (!n.aus) { while (n.gelegt < N_NAHT) this.legeRaupe(n.gelegt++); this.bogen.visible = this.schein.visible = this.lichtBoden.visible = this.lichtWand.visible = false; this.ton.naht.laut(0); }
      n.aus += dt;
      this.helm.rotation.x = -1.3 * Math.min(1, n.aus / 0.6);
      this.glas.style.opacity = Math.max(0, 1 - n.aus / 0.5);
      if (n.aus > 1.1) return this.fertig('n', [...n.res]);
    }
  }
  // Abschnitt i bewerten und als Raupe legen: gut = gleichmäßig silbern, kalt = dünn und dunkel, durchgebrannt = schwarz
  legeRaupe(i) {
    const n = this.nt, r = n.heat[i], e = n.err[i];
    const tempo = r < 0.45 ? 0 : r < 0.75 ? (r - 0.45) / 0.3 : r <= 1.45 ? 1 : r < 2.4 ? 1 - (r - 1.45) / 0.95 : 0;
    const spur = e <= 0.012 ? 1 : e < 0.035 ? 1 - (e - 0.012) / 0.023 : 0;
    n.res[i] = tempo * spur;
    const [u, v] = this.nahtPunkt((i + 0.5) / N_NAHT, n.y);
    const s = r < 0.75 ? 0.45 + 0.5 * tempo : r > 1.45 ? 1.25 + Math.min(0.6, (r - 1.45) * 0.5) : 1;
    this.raupe.setMatrixAt(i, new THREE.Matrix4().makeScale(s, 0.6 * Math.min(s, 1.1), s).setPosition(u, this.ft + 0.906, v));
    this.raupe.setColorAt(i, new THREE.Color(r > 2 ? 0x1a1a1a : r > 1.45 ? 0x5a4a3a : r < 0.75 ? 0x5d6166 : spur < 0.5 ? 0x8a8f96 : 0xc9ced4));
    this.raupe.count = i + 1;
    this.raupe.instanceMatrix.needsUpdate = true;
    if (this.raupe.instanceColor) this.raupe.instanceColor.needsUpdate = true;
  }

  // ---------- 3. Entgraten ----------
  startSchliff(player) {
    const w = WERK[this.q.data.a.typ], n = w.grate;
    this.mode = 'schliff';
    this.sl = { i: 0, n, h: 1, phase: 'warte', tt: 0, res: [], name: w.name, lief: false,
      rate: Array.from({ length: n }, () => 0.7 + Math.random() * (w.stufe ? 0.75 : 0.5)), v: Array.from({ length: n }, (_, i) => BANK_V + (i - (n - 1) / 2) * 0.14) };
    this.grate.forEach((g, i) => { g.visible = i < n; if (i < n) { g.position.z = this.sl.v[i]; g.scale.set(1, 1, 1); } });
    this.kerben.forEach((k) => { k.visible = false; });
    const f = this.fb;
    this.platz(player, BANK, H_U, this.wp(this.bu - 0.8, f + 1.78, BANK_V), this.wp(this.bu, f + 1.18, BANK_V));
    this.flex.visible = true;
  }
  updateSchliff(dt, input) {
    const s = this.sl, m = this.player.mesh, v = s.v[s.i], druck = input.down('Space');
    m.armR.rotation.x = -1.2; m.armL.rotation.x = -1.0;
    this.scheibe.rotation.x += dt * 40;
    let an = false;
    if (s.phase === 'warte' && druck) { s.phase = 'schleif'; s.lief = false; }
    if (s.phase === 'schleif') {
      if (druck && s.h > -0.8) {
        s.h -= s.rate[s.i] * dt;
        an = true;
        this.funken.emit(this.wp(this.bu, this.by + 0.01, v), [HALL.u[0] * -0.2 - HALL.u[1] * 0.9, 0.35, HALL.u[1] * -0.2 + HALL.u[0] * 0.9], 5, 4, 0.5);
      } else if (s.h > 0.93) s.phase = 'warte'; // nur angetippt
      else { // losgelassen: ein Zug je Grat
        const r = s.h, g = r >= 0 ? clamp(1 - (r - 0.14) / 0.6, 0, 1) : clamp(1 - (-r - 0.06) / 0.4, 0, 1);
        s.res.push(g);
        s.phase = 'weiter'; s.tt = 0;
      }
      const grat = this.grate[s.i], kerbe = this.kerben[s.i];
      grat.scale.y = Math.max(0.03, s.h);
      grat.visible = s.h > 0;
      kerbe.visible = s.h < -0.04;
      if (kerbe.visible) { kerbe.position.set(this.bu, this.by + 0.011 - Math.min(0.02, -s.h * 0.03), v); }
    } else if (s.phase === 'weiter' && (s.tt += dt) > 0.35) {
      if (++s.i >= s.n) return this.fertig('e', s.res);
      s.phase = 'warte'; s.h = 1;
    }
    const vi = s.v[Math.min(s.i, s.n - 1)];
    this.flex.position.set(this.bu - 0.04, this.by + (an ? 0.07 + Math.max(0, s.h) * 0.028 : 0.16), vi);
    this.ton.flex.laut(an ? 0.16 : 0.035, an ? 1 : 1.25);
    const h = s.phase === 'weiter' ? s.res[s.res.length - 1] : null;
    this.bar(`Entgraten ${Math.min(s.i + 1, s.n)} / ${s.n}`, h != null ? (h > 0.85 ? 'sauber!' : s.h < 0 ? '<b>Kerbe geschliffen</b>' : 'Grat steht noch') : `${s.name} · halten, bis der Grat weg ist – nicht länger`,
      [0.42, 0.56], 0.5 - clamp(s.h, -1, 1) * 0.5);
  }

  // ---------- Schritt fertig ----------
  fertig(key, res) {
    const q = this.q, g = res.reduce((a, b) => a + b, 0) / res.length;
    q.data.g[key] = Math.round(g * 1000) / 1000;
    this.ende();
    const was = { s: 'Zuschnitt', n: 'Schweißnaht', e: 'Schliff' }[key];
    this.ctx.quests.toast(`${was}: ${pct(g * 100)}${this.offen() ? ` – Rosi: „${pick(SAGT[key][stufeVon(g)])}“` : ''}`, 5);
    if (key === 's') { q.data.a.ph = Math.round(Math.random() * 60) / 10; q.advance(2); }
    else if (key === 'n') q.advance(3);
    else this.geschliffen();
    q.save();
    this.zeigeTeile();
  }
  guete(g) { return rund(100 * (0.3 * (g.s ?? 0) + 0.45 * (g.n ?? 0) + 0.25 * (g.e ?? 0))); }
  geschliffen() {
    const q = this.q, a = q.data.a, w = WERK[a.typ], gu = q.data.g.guete = this.guete(q.data.g), { quests } = this.ctx;
    const fertig = `🔧 ${w.name} fertig – Güte ${pct(gu)} (Zuschnitt ${pct(q.data.g.s * 100)}, Naht ${pct(q.data.g.n * 100)}, Schliff ${pct(q.data.g.e * 100)})`;
    if (a.ort === 'abhol' || a.typ === 'meister') quests.toast(fertig, 8);
    if (a.ort === 'abhol') return this.abschluss();
    if (a.typ === 'meister') {
      if (gu < MEISTER_GUETE) { this.sagt(`${pct(gu)} – des langt nit für de Meischterbrief. Hol dr am Brett s Material un mach’s nomol.`, 7); return this.abschluss(); }
      q.advance(5);
      return quests.toast('Die Kommission nickt. Stell dein Meisterstück am Hofrand zur Römerstraße auf (E)', 7);
    }
    q.advance(4);
    this.lade(a.typ);
    quests.toast(`${fertig}. Es liegt auf dem Pritschenwagen im Hof – ab zur Kundschaft: ${ORT[a.ort].ort}`, 9);
  }

  // ---------- Montage ----------
  startMontage(player) {
    const a = this.q.data.a, o = ORT[a.ort], d = Math.max(0.01, Math.hypot(o.x - player.pos.x, o.z - player.pos.z));
    this.mode = 'montage';
    this.entlade();
    this.mt = { t: 0, o, g: this.stelle(o, this.q.data.g.guete), y: 0 };
    this.mt.y = this.mt.g.position.y;
    this.platz(player, [player.pos.x, player.pos.z], Math.atan2((o.x - player.pos.x) / d, (o.z - player.pos.z) / d));
  }
  updateMontage(dt) {
    const mt = this.mt, m = this.player.mesh, T = 3.2;
    mt.t += dt;
    const k = Math.min(1, mt.t / T);
    mt.g.position.y = mt.y + 0.4 * Math.max(0, 1 - mt.t / 0.9) ** 2; // absetzen
    m.armR.rotation.x = -1.0 + 0.15 * Math.sin(mt.t * 30); m.armL.rotation.x = -0.8;
    const bohrt = mt.t > 1 && (mt.t % 0.9) < 0.55;
    this.ton.bohrer.laut(bohrt ? 0.14 : 0, 1 + (mt.t % 0.9) * 0.6);
    this.hud.innerHTML = `<b>Montage</b> · ${k < 0.3 ? 'ausrichten' : k < 0.9 ? 'bohren und verschrauben' : 'festziehen'}<div class="bar"><i style="width:${k * 100}%;background:#7fe07f"></i></div>`;
    if (k < 1) return;
    mt.g.position.y = mt.y;
    this.ende();
    const a = this.q.data.a, gu = this.q.data.g.guete;
    if (a.typ === 'meister') this.st.meister = gu; else this.st.montiert[a.ort] = gu;
    if (a.typ !== 'meister') this.ctx.quests.toast(`Kundschaft: „${pick(SAGT.kunde[gu >= 85 ? 0 : gu >= GUT ? 1 : 2])}“`, 5);
    this.abschluss();
  }

  // Lohn, Laufbahn, Bestenliste; schließt die Aufgabe bzw. den Auftrag ab
  abschluss() {
    const { quests, carry, bestenliste } = this.ctx, q = this.q, a = q.data.a, gu = q.data.g.guete, st = this.st, w = WERK[a.typ];
    const durchgefallen = a.typ === 'meister' && gu < MEISTER_GUETE;
    const l = durchgefallen ? 0 : lohn(a.typ, gu, st.stufe, a.ort);
    st.n++;
    if (gu >= GUT) st.gut++;
    st.best = Math.max(st.best, gu);
    bestenliste?.melde('schlosser', gu);
    if (l) carry.earn(l, `Lohn: ${w.name}, Güte ${pct(gu)}${a.ort === 'abhol' ? ' (Abholauftrag)' : ''}`);
    if (st.stufe === 0 && st.gut >= GESELL_AB) {
      st.stufe = 1;
      quests.unlock(TITEL['Schlossergesell:in']);
      this.sagt('Drei suuberi Stuck – ab hüt bisch Gsell:in! Jetz gits au Gländer un Handläuf für di.', 8);
      quests.toast('🎓 Gesellenbrief! Titel „Schlossergesell:in“ im Dorfpass (J), mehr Lohn, anspruchsvollere Werkstücke', 8);
    } else if (a.typ === 'meister' && !durchgefallen) {
      st.stufe = 2;
      quests.unlock(TITEL['Schlossermeister:in']);
      if (quests.state.title === 'Schlossergesell:in') quests.state.title = 'Schlossermeister:in';
      this.sagt('Meischter:in! Di Tor stoht jetz vor de Halle, dass es jede sieht.', 8);
      quests.toast('🏅 Meisterbrief! Titel „Schlossermeister:in“ im Dorfpass (J), höchster Lohn', 8);
    } else if (st.stufe === 1 && st.gut >= MEISTER_AB && !st.meister && !durchgefallen) quests.toast('Am Auftragsbrett hängt jetzt dein Meisterstück.', 7);
    this.save();
    this.def.repeat.dienstLohn = l; // am Dienst des Tages zahlt quests.js denselben Lohn noch einmal
    if (ORTE.includes(ORT[a.ort])) quests.emit('lieferung'); // ausgeliefert: zählt fürs Dorfziel (repeat.dorfziel: false)
    q.target(null);
    q.complete();
    this.zeigeTeile();
  }

  // ---------- Jeden Frame (sport.js) ----------
  update(dt, input, player) {
    this.funken.update(dt);
    const offen = this.offen();
    if (this.rosi.visible !== offen) this.rosi.visible = offen;
    if (!this.mode) {
      if (this.zuletzt !== this.schritt) { this.zuletzt = this.schritt; this.zeigeTeile(); if (this.schritt === 2 && this.q.data.a) this.legeFuge(this.q.data.a.typ, this.q.data.a.ph ?? 0); }
      return;
    }
    this.player = player;
    if (input.hit('KeyQ') && this.mode !== 'montage') { this.ende(); this.ctx.quests.toast('Aufgehört – der Arbeitsschritt beginnt beim nächsten Mal von vorn.', 4); return; }
    if (this.mode !== 'montage') zeit.innen = true; // Nahansicht: das Werkstattlicht brennt (main.js setzt es danach wieder selbst)
    if (this.mode === 'saege') this.updateSaege(dt, input);
    else if (this.mode === 'naht') this.updateNaht(dt, input);
    else if (this.mode === 'schliff') this.updateSchliff(dt, input);
    else if (this.mode === 'montage') this.updateMontage(dt);
  }

  // ---------- Dorfpass ----------
  renderPass(p, el) {
    const st = this.st;
    if (!st.n && !this.q?.accepted) return;
    const box = el('div', 'qdorf');
    const naechst = st.stufe === 0 ? `noch ${Math.max(0, GESELL_AB - st.gut)} gute bis Gesell:in` : st.stufe === 1 ? (st.gut >= MEISTER_AB ? 'das Meisterstück hängt am Brett' : `noch ${MEISTER_AB - st.gut} gute bis zum Meisterstück`) : `Meisterstück mit ${pct(st.meister)}`;
    box.append(el('b', null, `🔧 Schlosserei Kienzler – ${STUFEN[st.stufe]}`),
      el('div', 'qsmall', `${st.n} ${st.n === 1 ? 'Auftrag' : 'Aufträge'}, davon ${st.gut} gut (ab ${GUT} %) · ${naechst} · beste Güte ${pct(st.best)}`));
    const orte = [...new Set(ORTE.map((o) => o.ort))].map((name) => {
      const alle = ORTE.filter((o) => o.ort === name), da = alle.filter((o) => o.id in st.montiert);
      return `${da.length === alle.length ? '✔' : da.length ? '◐' : '○'} ${name}`;
    });
    box.append(el('div', 'qsmall', `Montiert: ${orte.join(' · ')}`));
    p.append(box);
  }
}

export default function (ctx) {
  const spiel = new Schlosser(ctx);
  ctx.sport.games.push(spiel);
  return {
    spiel, wagen: spiel.wagen, orte: [...ORTE, SCHAU],
    stand: () => spiel.stand(), offen: () => spiel.offen(),
    verbinde: (q) => spiel.verbinde(q), aufgabe: (q) => spiel.aufgabe(q),
  };
}
