// Aufgaben (IDEEN.md): Aushänge in der Welt, Lesen und Annehmen, Fortschritt, Belohnungen, Dorfpass (Taste J).
//
// Jede Aufgabe ist eine eigene Datei in src/quests/ (wird automatisch gefunden) mit `export default {
//   id, nr, title, text, goal, board, verein?, punkte?, jahreszeit?, steps?, reward?, nurAngenommen?, setup?(ctx, q) }`:
// - verein: Dorfverein (Ids in vereine.js), ohne Angabe 'dorf'; punkte: Vereinspunkte beim Abschluss (Standard 10)
// - jahreszeit: 'fruehling' | 'sommer' | 'herbst' | 'winter' (jahreszeit.js), ohne Angabe Sommer; 'immer' gilt das ganze
//   Jahr, eine Liste (['fruehling', 'sommer']) in mehreren Jahreszeiten. Aufgaben anderer
//   Jahreszeiten hängen nicht aus, laufen nicht und stehen im Dorfpass ausgegraut.
// - board: Id eines Aushangs aus BOARDS unten oder ein eigener { id, name, x, z, heading, style: 'brett' | 'zettel' }
// - Aufgaben lassen sich auch nebenbei erledigen, ohne sie anzunehmen: update(dt) läuft dann still mit (keine
//   Meldungen, kein Ziel), q.active ist wahr, der Fortschritt steht in state.nebenbei und geht beim Annehmen mit.
//   nurAngenommen: true für Aufgaben, die erst mit dem Annehmen etwas in die Welt bringen (Paletten, Figuren,
//   Zeitläufe, eigene E-Aktionen) – die zählen nur angenommen.
// - steps: Teilschritte als Text (z. B. ['Fleisch beim Metzger kaufen', 'Ins Altersheim bringen'])
// - reward: { ansehen = 10, title, unlock: { id, text }, text }
// - titel: { 'Titel': 'freischalt-id' }: weitere wählbare Titel, sobald die Id freigeschaltet ist (Laufbahn Schlosser:in)
// - repeat: { lohn?, text?, punkte?, dienstLohn?, dorfziel? }: nach dem Abschluss als Auftrag wiederholbar (am Aushang
//   „Nochmal“). Jede weitere Runde zahlt lohn € (text: was es insgesamt gibt, wenn die Aufgabe selbst noch Geld gibt),
//   bringt punkte Vereinspunkte (Standard 3) und zählt fürs Dorfziel (dorfziel: false = nicht). Als Dienst des Tages
//   (vereine.js) gibt es doppelte Punkte und den Lohn zweimal (dienstLohn: zahlt die Aufgabe den Lohn selbst aus).
//   Eine Runde hat eigenes step/data; q.runde zählt hoch (0 = erstes Mal), damit Aufgaben ihre Welt zurücksetzen können.
// - setup(ctx, q): einmal beim Start; ctx = Spielobjekte (wie window.game) plus quests.
//   Gibt optional update(dt) zurück, das jeden Frame läuft, solange die Aufgabe angenommen und offen ist.
// - q: active (angenommen oder nebenbei), accepted, done, step, data (wird gespeichert), complete(), advance(step),
//   target(x, z, label) / target(null),
//   toast(text), save()
// Andere Module fragen Belohnungen über ctx.quests.unlocked(id) / onUnlock(id, fn) ab und können mit
// quests.emit(name, data) Ereignisse melden, auf die Aufgaben mit quests.on(name, fn) hören.
// Belohnungen für alle Aufgaben (belohnungen.js, ansehen.js, postkarten.js) hängen an den erledigten Ids und an:
// - quests.emit('lieferung'): eine Lieferung fürs gemeinsame Dorfziel (Feuerwerk). Nur für Lieferungen, die nicht
//   mit dem Abschluss zusammenfallen – der Abschluss der Lieferaufgaben (LIEFER_QUESTS in belohnungen.js) zählt selbst.
// - quests.addAnsehen(n, grund): Ansehen ändern, auch ins Minus (Betrunken fahren kostet von selbst).
// - quests.passSections: weitere Abschnitte im Dorfpass, fn(panel) hängt Elemente an.
import * as THREE from 'three';
import { BUS_STOP } from './museum.js';
import { Belohnungen } from './belohnungen.js';
import { Ansehen } from './ansehen.js';
import { Sprueche } from './sprueche.js';
import { Postkarten } from './postkarten.js';
import { JAHRESZEITEN } from './jahreszeit.js';
import { Vereine, RANGTITEL, vereinVon } from './vereine.js';

const STORE = 'bamla.quests';
const READ_DIST = 2.4;

// Aushänge an festen Orten; Aufgaben können eigene mitbringen.
const busW = (lx, lz) => {
  const c = Math.cos(BUS_STOP.heading), s = Math.sin(BUS_STOP.heading);
  return [BUS_STOP.x + lx * c + lz * s, BUS_STOP.z - lx * s + lz * c];
};
export const BOARDS = [
  // Schaukasten am Platz vor dem Westtor des Friedhofs (Kirchstraße)
  { id: 'kirche', name: 'Schwarzes Brett an der Kirche', x: -63.2, z: 48.4, heading: -Math.PI / 2, style: 'brett' },
  // Aushang neben der Wartehalle „Bamlach“ (Rathausstraße)
  { id: 'bushaltestelle', name: 'Aushang an der Bushaltestelle', ...xz(busW(2.3, 0.2)), heading: BUS_STOP.heading, style: 'zettel' },
];
function xz([x, z]) { return { x, z }; }

// Dorf-Ansehen: Stufen (ab 30 grüßen Fußgänger, ab 150 Dorffest, siehe ansehen.js; ab 250 Titel „Urgestein“).
// Ehrenbürger:in wird nur, wer alle Aufgaben erledigt hat (Dorfpass voll).
export const LEVELS = [[-Infinity, 'Dorfschreck'], [0, 'Zugezogen'], [30, 'Bekanntes Gesicht'], [80, 'Nachbar:in'], [150, 'Bamlacher:in'], [250, 'Urgestein']];
const URGESTEIN = 250;

const defs = Object.values(import.meta.glob('./quests/*.js', { eager: true }))
  .map((m) => m.default).filter(Boolean).sort((a, b) => a.nr - b.nr);

// Gespeicherte Titel aus der Zeit vor dem Gendern (sonst wäre der gewählte Titel weg)
const OLD_TITLES = { Essensbote: 'Essensbot:in', Blumenbote: 'Blumenbot:in', 'Guter Nachbar': 'Gute:r Nachbar:in', Ortskundiger: 'Ortskundige:r' };
const genderTitle = (t) => OLD_TITLES[t] ?? t;

function loadState() {
  try {
    const s = { quests: {}, nebenbei: {}, auftraege: {}, unlocks: [], ansehen: 0, title: '', ...JSON.parse(localStorage.getItem(STORE)) };
    if (s.title && !titleExists(s.title)) s.title = genderTitle(s.title) === s.title ? s.title + ':in' : genderTitle(s.title);
    return s;
  } catch { return { quests: {}, nebenbei: {}, auftraege: {}, unlocks: [], ansehen: 0, title: '' }; }
}
const titleExists = (t) => ['Ehrenbürger:in', 'Urgestein', 'Heimatkundler', 'echter Bohnesack'].includes(t) || RANGTITEL.includes(t) || defs.some((d) => d.reward?.title === t || d.titel?.[t]);

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// ---------- 3D: Aushänge und Marker ----------
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(g, w, h, d, m, x, y, z) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = true;
  g.add(b);
  return b;
}

function noteTexture(lines) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#5a3d24'; g.fillRect(0, 0, 256, 192);           // Kork/Holz
  const papers = [[14, 14, 108, 78, '#f6f2e4'], [134, 10, 106, 96, '#fff7b0'], [20, 104, 96, 76, '#dfeaf6'], [130, 116, 112, 66, '#f6f2e4']];
  papers.forEach(([x, y, w, h, col], i) => {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    g.fillStyle = '#0005';
    for (let l = 0; l < 4; l++) g.fillRect(x + 8, y + 16 + l * 14, w - 16 - (l % 2) * 20, 4);
    g.fillStyle = ['#c0392b', '#2e86de', '#27ae60', '#e67e22'][i];
    g.beginPath(); g.arc(x + w / 2, y + 6, 4, 0, Math.PI * 2); g.fill(); // Pinnnadel
  });
  if (lines) { g.fillStyle = '#1d2633'; g.font = 'bold 15px system-ui'; g.fillText(lines, 142, 30); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildBoard(scene, world, b) {
  const g = new THREE.Group();
  const wood = mat(0x6b4a2e), dark = mat(0x3d2a1a);
  const face = new THREE.MeshLambertMaterial({ map: noteTexture(b.style === 'brett' ? 'AUFGABEN' : '') });
  if (b.style === 'zettel') {
    // Pfosten mit einem Blatt in Klarsichthülle
    box(g, 0.08, 1.7, 0.08, mat(0x8a9096), 0, 0.85, -0.05);
    const p = box(g, 0.6, 0.7, 0.03, face, 0, 1.35, 0);
    p.castShadow = false;
    world.addObstacle(ring(b, 0.2, 0.15), 1.7);
  } else {
    // Schaukasten auf zwei Pfosten mit kleinem Satteldach
    for (const x of [-0.75, 0.75]) box(g, 0.1, 2.1, 0.1, dark, x, 1.05, -0.05);
    box(g, 1.6, 1.1, 0.08, wood, 0, 1.45, -0.06);
    const p = box(g, 1.4, 0.95, 0.02, face, 0, 1.45, 0);
    p.castShadow = false;
    for (const s of [-1, 1]) {
      const r = box(g, 1.8, 0.04, 0.42, mat(0x7a3b2a), 0, 2.18, s * 0.1);
      r.rotation.x = s * 0.5;
    }
    world.addObstacle(ring(b, 0.85, 0.15), 2.2);
  }
  g.position.set(b.x, world.heightAt(b.x, b.z), b.z);
  g.rotation.y = b.heading;
  scene.add(g);
  return g;
}
// Grundriss eines Aushangs (halbe Breite, halbe Tiefe) in Weltkoordinaten
function ring(b, hw, hd) {
  const c = Math.cos(b.heading), s = Math.sin(b.heading);
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c]);
}

function markerSprite(glyph, bg) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.strokeStyle = '#1d2633'; g.lineWidth = 8;
  g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#1d2633'; g.font = 'bold 84px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(glyph, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true }));
  s.renderOrder = 5;
  return s;
}

// ---------- Aufgaben ----------
export class Quests {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.state = loadState();
    this.defs = defs;
    this.handles = new Map();
    this.updates = new Map();
    this.listeners = new Map();
    this.unlockFns = new Map();
    this.open = null; // geöffneter Aushang oder 'pass'
    this.toasts = [];
    this.bild = 0;
    this.passSections = []; // weitere Abschnitte im Dorfpass (Kleidung, Postkarten, Bestenliste …)
    this.passOffen = new Set(); // aufgeklappte Abschnitte im Dorfpass (ordnePass), bleibt gemerkt
    try { this.passOffen = new Set(JSON.parse(localStorage.getItem(STORE + '.pass')) || []); } catch { /* leer */ }
    this.extraMarkers = []; // weitere Ziele auf der Minimap (z. B. Dorffest)

    // Aushänge: feste und von Aufgaben mitgebrachte, nur wenn eine Aufgabe dort hängt
    const boards = new Map(BOARDS.map((b) => [b.id, b]));
    for (const d of defs) if (typeof d.board === 'object') boards.set(d.board.id, d.board);
    this.boards = [...boards.values()].filter((b) => defs.some((d) => (d.board?.id ?? d.board) === b.id));
    for (const b of this.boards) {
      b.alle = b.quests = defs.filter((d) => (d.board?.id ?? d.board) === b.id); // quests: nur die der Jahreszeit
      b.mesh = buildBoard(scene, world, b);
      b.marker = markerSprite('!', '#ffd400');
      b.y = world.heightAt(b.x, b.z);
      scene.add(b.marker);
    }
    this.targetMarker = markerSprite('▼', '#7fe07f');
    this.targetMarker.visible = false;
    scene.add(this.targetMarker);

    this.buildDom();
    this.vereine = new Vereine(this); // Punkte, Ränge, Dienst des Tages
  }

  // Nach dem Aufbau der Welt: Aufgaben einrichten (ctx wie window.game)
  start(ctx) {
    ctx.vereine = this.vereine; // window.game.vereine
    this.ctx = { ...ctx, quests: this };
    this.eingerichtet = new Set();
    this.setSeason(ctx.jahreszeit?.key ?? 'sommer');
    for (const id of this.state.unlocks) this.fireUnlock(id);
    // Belohnungen für alle Aufgaben: Kleidung, Hupen, Lack, Multiplayer; Grüßen und Dorffest; Postkarten
    this.belohnungen = new Belohnungen(this.ctx);
    this.ansehen = new Ansehen(this.ctx);
    this.sprueche = new Sprueche(this.ctx, this.ansehen); // Sprüche uff Alemannisch an besonderen Orten
    this.postkarten = new Postkarten(this.ctx);
    this.renderTrack();
    this.vereine.melde();
    if (this.state.strafeHinweis) { // nach cheatStrafe
      delete this.state.strafeHinweis;
      this.save();
      this.toast('🚨 Zu viel gecheatet: Dorfpass leer, alle Aufgaben beginnen von vorne', 8);
    }
  }

  inSeason(d) { const j = d.jahreszeit ?? 'sommer'; return j === 'immer' || [].concat(j).includes(this.season ?? 'sommer'); }

  // beim Start und nach einem Wechsel im Dorfpass (jahreszeit.js): Aushänge bestücken, Aufgaben der Jahreszeit einrichten
  setSeason(key) {
    this.season = key;
    for (const b of this.boards) b.quests = b.alle.filter((d) => this.inSeason(d)); // leere Aushänge bleiben stehen
    for (const d of defs.filter((d) => this.inSeason(d) && !this.eingerichtet.has(d.id))) {
      this.eingerichtet.add(d.id);
      const upd = d.setup?.(this.ctx, this.handle(d));
      if (typeof upd === 'function') this.updates.set(d.id, upd);
    }
    this.renderTrack();
    if (this.open === 'pass') this.renderPass(); else if (this.open) this.renderBoard(this.open);
  }

  handle(d) {
    if (this.handles.has(d.id)) return this.handles.get(d.id);
    const self = this;
    const st = () => this.state.quests[d.id];
    const nebenbei = () => !st() && !d.nurAngenommen; // noch nicht angenommen, zählt aber schon
    const runde = () => this.runde(d); // laufende Wiederholung
    const cur = () => runde() ?? st() ?? (nebenbei() ? (this.state.nebenbei[d.id] ||= { step: 0, data: {} }) : null);
    const q = {
      def: d,
      get status() { return st()?.status ?? 'neu'; },
      get accepted() { return st()?.status === 'active' || !!runde(); },
      get runde() { return runde() ? (self.state.auftraege[d.id].n || 0) + 1 : 0; },
      get active() { return q.accepted || nebenbei(); },
      get done() { return st()?.status === 'done'; },
      get step() { return cur()?.step ?? 0; },
      get data() { const s = cur(); if (!s) return {}; return (s.data ||= {}); },
      complete() { self.complete(d); },
      advance(step = q.step + 1) {
        if (!q.active || step === q.step) return;
        cur().step = step;
        self.save();
        if (!q.accepted) return;
        if (d.steps?.[step]) self.toast(`${d.title}: ${d.steps[step]}`);
        self.renderTrack();
      },
      target(x, z, label) { q.targetPos = x == null ? null : { x, z, label }; },
      toast: (t) => { if (q.accepted) self.toast(t); },
      save: () => self.save(),
    };
    this.handles.set(d.id, q);
    return q;
  }

  save() {
    try { localStorage.setItem(STORE, JSON.stringify(this.state)); } catch { /* privater Modus */ }
  }

  // Wiederholbare Aufträge: auftraege[id] = { n: erledigte Wiederholungen, run: { step, data } solange einer läuft }
  runde(d) { return d.repeat && this.isDone(d.id) ? this.state.auftraege[d.id]?.run ?? null : null; }
  canRepeat(d) { return !!d.repeat && this.isDone(d.id) && !this.runde(d); }
  running(d) { return this.state.quests[d.id]?.status === 'active' || !!this.runde(d); }
  offers(b) { return b.quests.filter((d) => !this.state.quests[d.id] || this.canRepeat(d)); } // am Aushang annehmbar

  accept(d) {
    if (this.canRepeat(d)) {
      (this.state.auftraege[d.id] ||= { n: 0 }).run = { step: 0, data: {}, ...(this.vereine.istDienst(d) && { dienst: true }) };
      this.save();
      this.toast(`Neuer Auftrag: ${d.title}`);
      this.renderTrack();
      if (this.open && this.open !== 'pass') this.renderBoard(this.open);
      return;
    }
    if (this.state.quests[d.id]) return;
    const n = this.state.nebenbei[d.id]; // schon nebenbei Erreichtes geht mit
    delete this.state.nebenbei[d.id];
    this.state.quests[d.id] = { status: 'active', step: n?.step ?? 0, data: n?.data ?? {}, ...(this.vereine.istDienst(d) && { dienst: true }) };
    this.save();
    this.toast(`Neue Aufgabe: ${d.title}`);
    this.renderTrack();
    if (this.open && this.open !== 'pass') this.renderBoard(this.open);
  }

  complete(d) {
    if (this.runde(d)) {
      const a = this.state.auftraege[d.id], v = this.vereine.verdienst(d, a.run, true);
      a.n = (a.n || 0) + 1;
      delete a.run;
      this.handle(d).targetPos = null;
      this.toast(`✔ Auftrag „${d.title}“ erledigt (${a.n + 1}. Mal) · +${v.punkte} Vereinspunkte${v.dienst ? ' (⭐ Dienst des Tages)' : ''} – am Aushang gibt’s den nächsten`, 6, true);
      if (d.repeat.lohn) this.ctx.carry.earn(d.repeat.lohn, `Lohn: ${d.title}`);
      if (v.lohn) this.ctx.carry.earn(v.lohn, 'Doppelter Lohn am Dienst des Tages');
      this.save();
      this.renderTrack();
      this.vereine.punkte(vereinVon(d), v.punkte);
      if (d.repeat.dorfziel !== false) this.emit('lieferung'); // die Wiederholung zählt fürs Dorfziel
      return;
    }
    let s = this.state.quests[d.id];
    const nebenbei = !s && !d.nurAngenommen;
    if (nebenbei) { s = this.state.quests[d.id] = { data: this.state.nebenbei[d.id]?.data ?? {} }; delete this.state.nebenbei[d.id]; }
    if (!s || s.status === 'done') return;
    const v = this.vereine.verdienst(d, s, false);
    delete s.dienst;
    s.status = 'done';
    s.at = Date.now();
    const r = d.reward || {};
    const before = this.level();
    this.state.ansehen = Math.max(-100, this.state.ansehen + (r.ansehen ?? 10));
    const parts = ['Stempel im Dorfpass', `+${r.ansehen ?? 10} Ansehen`, `+${v.punkte} Vereinspunkte${v.dienst ? ' (⭐ Dienst des Tages)' : ''}`];
    if (r.title) parts.push(`Titel „${r.title}“`);
    if (r.unlock) { this.unlock(r.unlock.id); parts.push(r.unlock.text); }
    if (r.text) parts.push(r.text);
    this.handle(d).targetPos = null;
    this.toastOhne(`${d.title}: `); // der letzte Schritt im selben Bild ist mit dem Abschluss überholt
    this.toast(`✔ ${d.title} ${nebenbei ? 'nebenbei ' : ''}erledigt!`, 7, true); // eine Meldung für alles, was es dafür gibt
    this.toast(parts.join(' · '), 7);
    if (this.level() !== before) this.toast(`Dein Ansehen im Dorf: ${this.level()}`, 6);
    if (defs.length && defs.every((x) => this.state.quests[x.id]?.status === 'done')) {
      this.unlock('dorfpass-voll');
      this.toast('Dorfpass voll! Titel „Ehrenbürger:in“ freigeschaltet', 8);
    }
    this.save();
    this.renderTrack();
    this.vereine.punkte(vereinVon(d), v.punkte);
    this.emit('complete', d);
  }

  // Belohnungen
  unlock(id) {
    if (this.state.unlocks.includes(id)) return;
    this.state.unlocks.push(id);
    this.save();
    this.fireUnlock(id);
  }
  unlocked(id) { return this.state.unlocks.includes(id); }

  // Mehr als 100 € ercheatet (main.js): alle Aufgaben, ihre Freischaltungen, Titel und Ansehen sind weg, der
  // Cheat-Zähler beginnt bei 0, das Spiel lädt neu. Geld, Gutscheine, Geldschein-Anzug und Bohnesack bleiben.
  cheatStrafe() {
    const s = this.state;
    Object.assign(s, { quests: {}, nebenbei: {}, auftraege: {}, vereine: {}, ansehen: 0, title: '', cheat: 0, strafen: (s.strafen || 0) + 1, strafeHinweis: true });
    s.unlocks = s.unlocks.filter((u) => u === 'cheater' || u === 'bohnesack');
    this.save();
    this.toast('🚨 Mehr als 100 € ercheatet! Alle Aufgaben sind weg – du fängst von vorne an', 6);
    setTimeout(() => location.reload(), 4000);
  }
  onUnlock(id, fn) {
    if (!this.unlockFns.has(id)) this.unlockFns.set(id, []);
    this.unlockFns.get(id).push(fn);
    if (this.ctx && this.unlocked(id)) fn();
  }
  fireUnlock(id) { for (const fn of this.unlockFns.get(id) || []) fn(); }

  // Wählbare Titel: aus erledigten Aufgaben, Vereinsrängen, Ansehen-Stufe und vollem Dorfpass
  titles() {
    const t = defs.filter((d) => this.state.quests[d.id]?.status === 'done' && d.reward?.title).map((d) => d.reward.title);
    for (const d of defs) for (const [name, id] of Object.entries(d.titel ?? {})) if (this.unlocked(id)) t.push(name);
    if (this.unlocked('dorfpass-voll')) t.push('Ehrenbürger:in');
    if (this.state.ansehen >= URGESTEIN) t.push('Urgestein');
    if (this.postkarten?.complete) t.push('Heimatkundler');
    if (this.unlocked('bohnesack')) t.push('echter Bohnesack'); // versteckt: in echt in Bamlach (bohnesack.js)
    t.push(...this.vereine.titel());
    return [...new Set(t)];
  }
  get title() { return this.titles().includes(this.state.title) ? this.state.title : ''; }
  setTitle(t) { this.state.title = t; this.save(); this.renderPass(); }
  level() { return LEVELS.filter(([n]) => this.state.ansehen >= n).pop()[1]; }
  doneCount() { return defs.filter((d) => this.state.quests[d.id]?.status === 'done').length; }
  isDone(id) { return this.state.quests[id]?.status === 'done'; }
  addAnsehen(n, why) {
    const before = this.level();
    this.state.ansehen = Math.max(-100, this.state.ansehen + n);
    if (why) this.toast(`${why} (${n > 0 ? '+' : ''}${n} Ansehen)`);
    if (this.level() !== before) this.toast(`Dein Ansehen im Dorf: ${this.level()}`, 6);
    this.save();
    this.renderPass();
  }

  // Ereignisse
  on(name, fn) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(fn);
  }
  emit(name, data) { for (const fn of this.listeners.get(name) || []) fn(data); }

  // ---------- Aushang in der Nähe ----------
  nearBoard(player) {
    if (player.car) return null;
    let best = null, bd = READ_DIST;
    for (const b of this.boards) {
      const d = Math.hypot(b.x - player.pos.x, b.z - player.pos.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  hint(player) {
    const b = this.nearBoard(player);
    return b ? `E: ${b.style === 'brett' ? 'Schwarzes Brett' : 'Aushang'} lesen` : '';
  }
  read(player) {
    const b = this.nearBoard(player);
    if (b) this.show(b);
  }

  // Panel offen: Spielsteuerung ruht (main.js)
  get busy() { return !!this.open; }

  show(what) {
    this.open = what;
    this.justOpened = true; // dieselbe E-Taste soll nicht gleich wieder schließen
    document.exitPointerLock?.();
    if (what === 'pass') this.renderPass(); else this.renderBoard(what);
    this.panel.hidden = false;
  }
  close() { this.open = null; this.panel.hidden = true; document.querySelector('.qzoom')?.remove(); }

  // ---------- Jeden Frame ----------
  update(dt, input, player, camera) {
    if (this.justOpened) this.justOpened = false;
    else if (this.open) {
      if (input.hit('Escape') || input.hit('KeyE') || input.hit('KeyF') || (this.open === 'pass' && input.hit('KeyJ'))) this.close();
      else if (this.open !== 'pass') {
        const offer = this.offers(this.open);
        for (let i = 0; i < 9; i++) if (input.hit('Digit' + (i + 1)) && offer[i]) this.accept(offer[i]);
        if (input.hit('Enter') && offer[0]) this.accept(offer[0]);
      }
    } else if (input.hit('KeyJ')) this.show('pass');

    for (const [id, upd] of this.updates) {
      const h = this.handles.get(id);
      if (h.active && this.inSeason(h.def)) upd(dt); // angenommen oder nebenbei, in der Jahreszeit
    }
    this.belohnungen?.update(dt, input);
    this.ansehen?.update(dt);
    this.sprueche?.update(dt);
    this.postkarten?.update(dt);
    this.vereine.update();

    // Marker: wippen, nur in der Nähe sichtbar (von weitem zeigt sie die Minimap)
    const t = performance.now() / 1000;
    for (const b of this.boards) {
      b.fresh = b.quests.some((d) => !this.state.quests[d.id]);
      const d = Math.hypot(camera.position.x - b.x, camera.position.z - b.z);
      b.marker.visible = b.fresh && d < 15;
      if (!b.marker.visible) continue;
      b.marker.scale.set(0.8, 0.8, 1);
      b.marker.position.set(b.x, b.y + 3.3 + Math.sin(t * 2.5) * 0.15, b.z);
    }
    const tg = this.currentTarget();
    this.targetMarker.visible = !!tg;
    if (tg) {
      const gy = this.world.heightAt(tg.x, tg.z);
      const d = camera.position.distanceTo(this.targetMarker.position);
      const s = Math.max(0.7, d * 0.025);
      this.targetMarker.scale.set(s, s, 1);
      this.targetMarker.position.set(tg.x, gy + 2.5 + s * 0.5 + Math.sin(t * 3) * 0.2, tg.z);
    }

    this.updateToasts(dt);
  }

  currentTarget() {
    for (const q of this.handles.values()) if (q.accepted && q.targetPos) return q.targetPos;
    return null;
  }

  // Für die Minimap: Aushänge mit neuen Aufgaben, Ziele angenommener Aufgaben
  get markers() {
    const m = this.boards.filter((b) => b.fresh).map((b) => ({ x: b.x, z: b.z, glyph: '!', color: '#ffd400' }));
    m.push(...this.extraMarkers);
    for (const q of this.handles.values()) if (q.accepted && q.targetPos) m.push({ ...q.targetPos, glyph: '▼', color: '#7fe07f' });
    return m;
  }

  // ---------- HTML ----------
  buildDom() {
    this.panel = el('div', 'qpanel');
    this.panel.id = 'quest-panel';
    this.panel.hidden = true;
    this.panel.addEventListener('click', (e) => {
      const a = e.target.closest('[data-accept]');
      if (a) this.accept(defs.find((d) => d.id === a.dataset.accept));
      const t = e.target.closest('[data-title]');
      if (t) this.setTitle(t.dataset.title);
      if (e.target.closest('[data-close]')) this.close();
    });
    this.track = el('div');
    this.track.id = 'quest-track';
    this.toastBox = el('div');
    this.toastBox.id = 'quest-toast';
    document.body.append(this.panel, this.track, this.toastBox);
  }

  renderBoard(b) {
    const p = this.panel;
    p.replaceChildren();
    const head = el('div', 'qhead');
    head.append(el('b', null, b.name), el('button', 'qclose', '✕'));
    head.lastChild.dataset.close = '';
    p.append(head);
    if (!b.quests.length) p.append(el('div', 'qnote', `Gerade hängt hier nichts aus. Die Aufgaben für den ${JAHRESZEITEN[this.season].name} kommen bald.`));
    let n = 0;
    for (const d of b.quests) {
      const s = this.state.quests[d.id];
      const card = el('div', 'qnote' + (s ? ' ' + s.status : '') + (this.canRepeat(d) ? ' wieder' : ''));
      card.append(this.vereine.karte(d, el), el('div', 'qtitle', `${d.title}`), el('div', 'qtext', d.text));
      if (d.reward?.title || d.reward?.unlock) {
        card.append(el('div', 'qreward', 'Belohnung: ' + [d.reward.title && `Titel „${d.reward.title}“`, d.reward.unlock?.text].filter(Boolean).join(' · ')));
      }
      if (d.repeat) card.append(el('div', 'qreward', `Wiederholbar: ${[d.repeat.text ?? (d.repeat.lohn && d.repeat.lohn + ' € Lohn'), `${d.repeat.punkte ?? 3} Vereinspunkte`].filter(Boolean).join(', ')} pro Auftrag`));
      const wdh = this.state.auftraege[d.id]?.n;
      if (s) card.append(el('div', 'qstatus', this.runde(d) ? '📜 Auftrag läuft'
        : s.status === 'done' ? `✔ Erledigt${wdh ? ` · ${wdh}× wiederholt` : ''}` : '📜 Angenommen'));
      if (!s || this.canRepeat(d)) {
        const btn = el('button', 'qaccept', `${s ? 'Nochmal' : 'Annehmen'} (${++n})`);
        btn.dataset.accept = d.id;
        card.append(btn);
      }
      p.append(card);
    }
    p.append(el('div', 'qfoot', 'Zahl / Enter: annehmen · E / Esc: schließen · J: Dorfpass'));
  }

  brettName(d) { return (typeof d.board === 'object' ? d.board : BOARDS.find((b) => b.id === d.board))?.name ?? 'Aushang suchen'; }

  // Stempel einer Aufgabe im Dorfpass (vereine.js ordnet sie nach Vereinen)
  stempel(d, dienst) {
    const s = this.state.quests[d.id], wdh = this.state.auftraege[d.id]?.n;
    const c = el('div', 'qstamp ' + (this.runde(d) ? 'active' : s?.status ?? 'neu') + (this.inSeason(d) ? '' : ' aus') + (dienst ? ' dienst' : ''));
    c.append(el('i', null, s?.status === 'done' ? '✔' : String(d.nr)), el('span', null, s ? d.title : '???'));
    if (wdh || (d.repeat && s?.status === 'done')) c.append(el('small', null, wdh ? `${wdh}× wiederholt` : 'wiederholbar'));
    c.title = s ? `${d.title}: ${d.goal || d.text}${wdh ? ` (${wdh}× wiederholt)` : ''}` : 'Noch nicht gefunden – halte Ausschau nach Aushängen';
    if (!this.inSeason(d)) c.title += ` · nur im ${[].concat(d.jahreszeit ?? 'sommer').map((j) => JAHRESZEITEN[j].name).join(' und ')}`;
    if (dienst) c.title += ` · Dienst des Tages ×2: ${this.brettName(d)}`;
    return c;
  }

  renderPass() {
    if (this.open !== 'pass') return;
    const p = this.panel, scroll = p.scrollTop;
    p.replaceChildren();
    requestAnimationFrame(() => { p.scrollTop = scroll; }); // Neuzeichnen (Auswahl, Bestenliste) springt nicht nach oben
    const head = el('div', 'qhead');
    head.append(el('b', null, 'Dorfpass Bamlach'), el('button', 'qclose', '✕'));
    head.lastChild.dataset.close = '';
    const done = defs.filter((d) => this.state.quests[d.id]?.status === 'done').length;
    p.append(head, el('div', 'qlevel', `Ansehen: ${this.state.ansehen} – ${this.level()} · Stempel: ${done} / ${defs.length}`));
    this.vereine.renderPass(p, el, (d, dienst) => this.stempel(d, dienst), (d) => this.brettName(d));
    const titles = this.titles();
    if (titles.length) {
      const row = el('div', 'qtitles');
      row.append(el('span', null, 'Titel: '));
      for (const t of ['', ...titles]) {
        const b = el('button', t === this.title ? 'on' : '', t || 'keiner');
        b.dataset.title = t;
        row.append(b);
      }
      p.append(row);
    }
    for (const fn of this.passSections) fn(p, el);
    this.ordnePass(p);
    p.append(el('div', 'qfoot', 'J / Esc: schließen'));
  }

  // Dorfpass übersichtlich halten: Die langen Abschnitte der Module (Titel, Kleidung, Hupe, Lack, Postkarten, Fuhrpark)
  // klappen ein und zeigen im Kopf nur, was gewählt ist; die Wahl bleibt gemerkt. Reihenfolge: Feste, Vereine,
  // Auswahlzeilen, Bestenlisten und Dorfziel, Postkarten, Fuhrpark, Jahreszeit.
  ordnePass(p) {
    const offen = this.passOffen;
    const klappe = (key, kopf, els, innen = els) => {
      const auf = offen.has(key), box = el('div', 'qklappe' + (auf ? ' offen' : '')), btn = el('button', 'qkkopf');
      btn.append(el('span', null, kopf), el('i', null, auf ? '▾' : '▸'));
      btn.setAttribute('aria-expanded', auf);
      btn.addEventListener('click', () => {
        if (!offen.delete(key)) offen.add(key);
        try { localStorage.setItem(STORE + '.pass', JSON.stringify([...offen])); } catch { /* privater Modus */ }
        this.renderPass();
      });
      for (const e of els) e.remove();
      box.append(btn);
      if (auf) box.append(...innen);
      return box;
    };
    const kinder = [...p.children], hat = (e, c) => e.classList.contains(c), neu = [];
    for (const e of kinder.filter((e) => hat(e, 'qtitles'))) { // „Kleidung: “ + Knöpfe → Kopf „Kleidung: Waggis-Larve“
      const label = e.firstChild.textContent.replace(/:\s*$/, ''), an = e.querySelector('button.on')?.textContent;
      e.firstChild.hidden = true;
      neu.push(klappe(label, `${label}: ${an ?? '–'} (${e.querySelectorAll('button:not(:disabled)').length - 1} zur Wahl)`, [e]));
    }
    neu.push(...kinder.filter((e) => hat(e, 'qrek')), ...kinder.filter((e) => hat(e, 'qdorf') && e.classList.length === 1));
    const karten = kinder.find((e) => hat(e, 'qcards')), kopf = karten?.previousElementSibling;
    if (karten && kopf) neu.push(klappe('Postkarten', kopf.textContent, [kopf, karten], [karten]));
    const fuhr = kinder.find((e) => hat(e, 'qfuhr'));
    if (fuhr) { const b = fuhr.querySelector('b'); neu.push(klappe('Fuhrpark', b.textContent, [fuhr])); b.hidden = true; }
    neu.push(...kinder.filter((e) => hat(e, 'qjz')));
    p.append(...neu); // alles Übrige (Kopf, Feste, Vereine, Unbekanntes) bleibt davor stehen
  }

  renderTrack() {
    const t = this.track;
    t.replaceChildren();
    const active = defs.filter((d) => this.running(d) && this.inSeason(d));
    const max = document.body.classList.contains('touch') ? 2 : 4; // höchstens vier (mit Touch-Knöpfen zwei), der Rest steht im Dorfpass
    for (const d of active.slice(0, max)) {
      const s = this.runde(d) ?? this.state.quests[d.id];
      const row = el('div');
      row.append(el('b', null, d.title), document.createTextNode(' – ' + (d.steps?.[s.step] ?? d.goal ?? d.text)));
      t.append(row);
    }
    if (active.length > max) t.append(el('div', null, `+ ${active.length - max} weitere (${max < 4 ? '📜' : 'J:'} Dorfpass)`));
  }

  // Meldungen: Was im selben Bild gemeldet wird (und kurz nach einem Abschluss: Verein, Rang, Kleidung, Bestenliste …),
  // steht als weitere Zeile in derselben Meldung. Höchstens drei Meldungen sind zu sehen (schmal oder flach: zwei), der
  // Rest rückt nach; dieselbe Meldung kommt nicht doppelt. kopf: Zeile nach oben, Meldung bleibt 0,6 s offen für Weiteres.
  toast(text, secs = 4, kopf = false) {
    const now = performance.now(), zeile = (tag) => { const z = el(tag, null, text); z.dataset.text = text; return z; };
    const gleich = this.toasts.find((t) => t.left > 0.6 && t.texte.includes(text));
    if (gleich) { // dieselbe Meldung noch einmal: zählen statt stapeln
      const n = (gleich.mal ||= {}), z = [...gleich.e.children].find((c) => c.dataset.text === text);
      n[text] = (n[text] || 1) + 1;
      if (z) z.textContent = `${text} (×${n[text]})`;
      if (gleich.da) gleich.left = Math.max(gleich.left, Math.min(secs, 3));
      return;
    }
    let t = this.toasts.at(-1);
    if (t && t.texte.length < 6 && t.left > 0.6 && (t.bild === this.bild || now < t.offenBis)) {
      if (kopf) { const alt = t.e.firstChild, z = el('small', null, alt.textContent); z.dataset.text = alt.dataset.text; alt.replaceWith(z); t.e.prepend(zeile('b')); } else t.e.append(zeile('small'));
      t.left = Math.min(14, Math.max(t.left, secs) + 1.5);
    } else {
      t = { e: el('div'), left: secs, texte: [], bild: this.bild, offenBis: 0, da: false };
      t.e.append(zeile(kopf ? 'b' : 'span'));
      this.toasts.push(t);
    }
    t.texte.push(text);
    if (kopf) t.offenBis = now + 600;
  }
  // Zeilen, die mit `anfang` beginnen, aus der Meldung dieses Bilds nehmen
  toastOhne(anfang) {
    const t = this.toasts.at(-1);
    if (!t || t.bild !== this.bild) return;
    [...t.e.children].forEach((z) => { if (z.dataset.text.startsWith(anfang)) { t.texte.splice(t.texte.indexOf(z.dataset.text), 1); z.remove(); } });
    if (!t.texte.length) { t.e.remove(); this.toasts.pop(); }
  }
  // Meldungen stehen oben, gleich unter der Aufgabenliste und den Anzeigen dort (Lauf, Umzug, Zeit, Chat) – in der
  // Bildmitte verdecken sie die Sprechblasen. Mit Touch-Knöpfen (Karte und Leiste oben) beginnen sie bei 22 % der Höhe.
  toastLage() {
    let unten = 0;
    for (const id of ['quest-track', 'lauf', 'glunki', 'quest-timer', 'chat']) { const e = document.getElementById(id); if (e && !e.hidden && e.offsetHeight) unten = Math.max(unten, e.getBoundingClientRect().bottom); }
    const frei = document.body.classList.contains('touch') ? innerHeight * 0.22 : 44, top = `${Math.round(Math.max(frei, unten + 8))}px`;
    if (this.toastBox.style.top !== top) this.toastBox.style.top = top;
  }
  updateToasts(dt) {
    this.bild = (this.bild || 0) + 1;
    if (this.toasts.length && this.bild % 20 === 0) this.toastLage(); // die Aufgabenliste kann inzwischen gewachsen sein
    const max = innerWidth < 600 || innerHeight < 500 ? 2 : 3, eilig = this.toasts.length > max + 1 ? 1.6 : 1; // Stau: schneller durch
    this.toasts.forEach((t, i) => {
      if (i >= max) return;
      if (!t.da) { t.da = true; this.toastLage(); this.toastBox.append(t.e); }
      t.left -= dt * eilig;
      if (t.left < 0.6) t.e.style.opacity = Math.max(0, t.left / 0.6);
      if (t.left <= 0) t.e.remove();
    });
    this.toasts = this.toasts.filter((t) => t.left > 0);
  }
}
