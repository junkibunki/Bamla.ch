// Bestenlisten der Geschicklichkeitsspiele (Scheibenschlagen, Schlittenfahren, Abenteuer-Golf …): Jedes Spiel meldet
// sein Ergebnis, die eigene Bestleistung bleibt im Browser, der Server (server/multiplayer.mjs, DISZIPLINEN) führt je
// Disziplin die Liste für das ganze Dorf. Zu sehen im Dorfpass (J) und auf Ergebnistafeln neben den Spielen – im Stil
// einer Vereinstafel: dunkles Brett auf zwei Holzpfosten mit kleinem Dach, mit Kreide beschriftet.
// Schnittstelle (window.game.bestenliste, in Aufgaben und Bräuchen ctx.bestenliste):
// - melde(id, wert) → { neu, best }: Ergebnis melden, neu = eigene Bestleistung verbessert (mit Meldung im Spiel).
//   Geht auch offline, beim nächsten Verbinden werden die eigenen Bestleistungen nachgemeldet.
// - eigene(id) → Wert | null, top(id) → [{ name, wert }] (offline leer), format(id, wert) → Text mit Einheit
// - tafel({ x, z, heading, disziplin, titel? }) → Gruppe; Vorderseite zeigt nach (sin heading, cos heading).
//   visible = false blendet sie aus und nimmt auch ihr Hindernis weg (Jahreszeit)
import * as THREE from 'three';
import { mat, box } from './bauteile.js';

const de = (w, stellen = 0) => w.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const zeit = (stellen) => (w) => {
  if (w < 60) return `${de(w, stellen)} s`;
  const k = 10 ** stellen, t = Math.round(w * k), min = Math.floor(t / (60 * k)), s = t / k - min * 60;
  return `${min}:${s < 10 ? '0' : ''}${de(s, stellen)} min`;
};
const zahl = (eins, viele) => (w) => `${de(w)} ${w === 1 ? eins : viele}`;

// Dieselben Ids, Grenzen und Schritte (genau) wie in server/multiplayer.mjs – dort nachziehen, sonst lehnt der Server ab
// hoch: höher ist besser, sonst niedriger; kurz: Beschriftung des Reiters im Dorfpass
export const DISZIPLINEN = {
  scheibe: { name: 'Scheibenschlagen', kurz: 'Scheibe', hoch: true, min: 0, max: 1500, genau: 10, text: (w) => `${de(w, 1)} m` },
  schlitten: { name: 'Schlittenfahren am Stationenweg', kurz: 'Schlitten', hoch: false, min: 5, max: 600, genau: 100, text: zeit(2) },
  minigolf: { name: 'Abenteuer-Golf, 18 Bahnen', kurz: 'Minigolf', hoch: false, min: 18, max: 200, genau: 1, text: zahl('Schlag', 'Schläge') },
  tennis: { name: 'Tennis, längster Ballwechsel', kurz: 'Tennis', hoch: true, min: 2, max: 1000, genau: 1, text: zahl('Schlag', 'Schläge') },
  rheinauenlauf: { name: 'Rheinauenlauf', kurz: 'Rheinauenlauf', hoch: false, min: 300, max: 3600, genau: 10, text: zeit(1) },
  straussi: { name: 'Umsatz einer Straußi-Schicht', kurz: 'Straußi', hoch: true, min: 0, max: 2000, genau: 100, text: (w) => `${de(w, 2)} €` },
  gugge: { name: 'Gugge-Auftritt', kurz: 'Gugge', hoch: true, min: 0, max: 100000, genau: 1, text: zahl('Punkt', 'Punkte') },
  schlosser: { name: 'Schlosserei Kienzler, Güte des besten Werkstücks', kurz: 'Schlosser', hoch: true, min: 0, max: 100, genau: 10, text: (w) => `${de(w, 1)} %` },
};
const STORE = 'bamla.rekorde';           // { eigene: { id: wert }, strafen }
const ALT_SCHEIBE = 'bamla.scheibe';     // frühere Bestweite beim Scheibenschlagen, wird einmal übernommen
const MEDAILLE = ['🥇', '🥈', '🥉'];
const ZEILEN = 8;                        // Plätze auf der Tafel

export class Bestenliste {
  constructor(ctx) {
    this.ctx = ctx;
    this.q = ctx.quests;
    this.mp = ctx.multiplayer;
    this.listen = {};         // vom Server: id → { top: [[Name, Wert], …], n: Zahl der Namen, p: eigener Platz }
    this.wartet = new Set();  // neue eigene Bestleistungen, deren Platz im Dorf noch nicht gemeldet ist
    this.tafeln = [];
    this.tab = 'scheibe';
    this.laden();
    this.mp.on('online', () => {
      this.strafe();
      for (const [d, w] of Object.entries(this.best)) this.mp.send({ t: 'rekord', d, w });
    });
    this.mp.on('rekorde', (m) => this.empfangen(m));
    // erst nach den Abschnitten aus quests.start und main.js einhängen: ans Ende des Dorfpasses
    queueMicrotask(() => this.q.passSections.push((p, el) => this.renderPass(p, el)));
  }

  // ---------- Eigene Bestleistungen ----------
  laden() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE)); } catch { /* privater Modus, kaputter Stand */ }
    this.best = {};
    for (const [d, w] of Object.entries(s?.eigene ?? {})) if (this.gueltig(d, w) != null) this.best[d] = w;
    this.strafen = s?.strafen ?? this.q.state.strafen ?? 0;
    this.strafe();
    try {
      const alt = JSON.parse(localStorage.getItem(ALT_SCHEIBE))?.best, w = this.gueltig('scheibe', alt);
      if (w && this.besser('scheibe', w)) { this.best.scheibe = w; this.sichern(); }
      localStorage.removeItem(ALT_SCHEIBE);
    } catch { /* privater Modus */ }
  }
  sichern() {
    try { localStorage.setItem(STORE, JSON.stringify({ eigene: this.best, strafen: this.strafen })); } catch { /* privater Modus */ }
  }
  // Zu viel gecheatet (quests.cheatStrafe): der Server hat den Namen gestrichen, auch die eigenen Bestleistungen sind weg
  strafe() {
    const n = this.q.state.strafen ?? 0;
    if (n === this.strafen) return;
    this.strafen = n;
    this.best = {};
    this.sichern();
  }

  // gerundeter Wert oder null (unbekannte Disziplin, keine Zahl, außerhalb der Grenzen)
  gueltig(id, wert) {
    const D = Object.hasOwn(DISZIPLINEN, id) ? DISZIPLINEN[id] : null;
    if (!D || !Number.isFinite(wert)) return null;
    const w = Math.round(wert * D.genau) / D.genau;
    return w >= D.min && w <= D.max ? w : null;
  }
  besser(id, w) { const b = this.best[id]; return b == null || (DISZIPLINEN[id].hoch ? w > b : w < b); }

  melde(id, wert) {
    this.strafe();
    const w = this.gueltig(id, wert);
    if (w == null || !this.besser(id, w)) return { neu: false, best: this.eigene(id) };
    this.best[id] = w;
    this.sichern();
    this.wartet.add(id);
    this.mp.send({ t: 'rekord', d: id, w }); // offline: beim nächsten Verbinden
    this.q.toast(`🏅 Neue eigene Bestleistung – ${DISZIPLINEN[id].name}: ${this.format(id, w)}`, 6);
    this.zeigen(id);
    return { neu: true, best: w };
  }
  eigene(id) { return this.best[id] ?? null; }
  format(id, wert) { return DISZIPLINEN[id]?.text(wert) ?? String(wert); }

  // ---------- Listen vom Server ----------
  top(id) { return this.mp.online ? (this.listen[id]?.top ?? []).map(([name, wert]) => ({ name, wert })) : []; }
  platz(id) { return (this.mp.online && this.listen[id]?.p) || null; }

  empfangen(m) {
    for (const [id, l] of Object.entries(m.d)) {
      if (!Object.hasOwn(DISZIPLINEN, id)) continue;
      this.listen[id] = l;
      // Platz 1–3 melden, sobald der Server die neue Bestleistung eingetragen hat
      if (this.wartet.has(id) && l.p && l.top[l.p - 1]?.[1] === this.best[id]) {
        this.wartet.delete(id);
        if (l.p <= 3) this.q.toast(`${MEDAILLE[l.p - 1]} Platz ${l.p} im Dorf – ${DISZIPLINEN[id].name}!`, 7);
      }
    }
    this.zeigen();
  }

  // Tafeln und offener Dorfpass nach neuen Daten
  zeigen(id) {
    for (const t of this.tafeln) if (!id || t.disziplin === id) this.beschriften(t);
    if (this.q.open === 'pass') this.q.renderPass();
  }

  // ---------- Ergebnistafel in der Welt ----------
  tafel({ x, z, heading = 0, disziplin, titel }) {
    const { scene, world } = this.ctx, g = new THREE.Group(), holz = mat(0x5e4330), dach = mat(0x7a3b2a);
    for (const s of [-1, 1]) box(g, 0.1, 2.5, 0.1, holz, s * 0.86, 0.85, -0.03); // Pfosten, 40 cm im Boden
    box(g, 1.72, 1.4, 0.05, holz, 0, 1.3, -0.03);
    for (const s of [-1, 1]) box(g, 2.0, 0.04, 0.26, dach, 0, 2.13, -0.03 + s * 0.11).rotation.x = s * 0.5;
    const c = document.createElement('canvas');
    c.width = 640; c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    // leuchtet ein wenig, damit man die Schrift auch nachts am Feuer lesen kann; kein Schnee darauf
    const m = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x6a6a6a, emissiveMap: tex });
    m.userData.noSeason = true;
    const brett = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.28), m);
    brett.position.set(0, 1.3, 0);
    g.add(brett);
    g.position.set(x, world.heightAt(x, z), z);
    g.rotation.y = heading;
    scene.add(g);
    // Hindernis, solange die Tafel zu sehen ist
    const co = Math.cos(heading), si = Math.sin(heading);
    world.addObstacle([[-0.92, -0.12], [0.92, -0.12], [0.92, 0.08], [-0.92, 0.08]].map(([u, v]) => [x + u * co + v * si, z - u * si + v * co]), 2.2);
    const i = world.heights.length - 1, h = world.heights[i];
    let an = true;
    Object.defineProperty(g, 'visible', { get: () => an, set: (v) => { an = v; world.heights[i] = v ? h : -1e9; } });
    const t = { disziplin, titel: titel ?? DISZIPLINEN[disziplin].name, c, tex, key: null };
    this.tafeln.push(t);
    this.beschriften(t);
    return g;
  }

  beschriften(t) {
    const id = t.disziplin, top = this.top(id).slice(0, ZEILEN), best = this.eigene(id), platz = this.platz(id);
    const ich = best == null ? 'Du bist noch nicht dabei' : `Du: ${this.format(id, best)}${platz ? ` · Platz ${platz}` : ''}`;
    const key = JSON.stringify([top, ich, this.mp.online]);
    if (key === t.key) return;
    t.key = key;
    const g = t.c.getContext('2d'), W = t.c.width, H = t.c.height;
    g.fillStyle = '#26312c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#8a6a48'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.textBaseline = 'alphabetic'; g.textAlign = 'center';
    g.fillStyle = '#ffe08a'; g.font = 'bold 42px Georgia, serif'; g.fillText(t.titel, W / 2, 60, W - 60);
    g.fillStyle = '#cfd8d2'; g.fillRect(40, 78, W - 80, 3);
    const y0 = 120, dy = 41;
    if (!top.length) {
      g.font = 'italic 32px Georgia, serif';
      const text = this.mp.online ? ['Noch steht hier niemand –', 'hol dir den ersten Platz!'] : ['Die Dorfliste gibt es nur online.'];
      text.forEach((z, i) => g.fillText(z, W / 2, 210 + i * 46, W - 60));
    }
    top.forEach(({ name, wert }, i) => {
      const y = y0 + i * dy;
      g.fillStyle = name === this.mp.name ? '#ffd400' : '#f4f4ee';
      g.font = `${i < 3 ? 'bold ' : ''}31px system-ui, sans-serif`;
      g.textAlign = 'right'; g.fillText(`${i + 1}.`, 76, y);
      g.textAlign = 'left'; g.fillText(name, 92, y, 320);
      g.textAlign = 'right'; g.fillText(this.format(id, wert), W - 34, y, 180);
    });
    g.fillStyle = '#cfd8d2'; g.fillRect(40, H - 72, W - 80, 2);
    g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.font = 'bold 30px system-ui, sans-serif';
    g.fillText(ich, W / 2, H - 30, W - 60);
    t.tex.needsUpdate = true;
  }

  // ---------- Dorfpass: ein Reiter je Disziplin ----------
  renderPass(p, el) {
    const b = el('div', 'qdorf qrek');
    b.append(el('b', null, 'Bestenlisten'));
    if (!this.mp.online) {
      b.append(el('div', 'qsmall', 'Die Listen des Dorfs gibt es nur online. Deine Bestleistungen:'));
      const mein = Object.keys(DISZIPLINEN).filter((id) => this.eigene(id) != null);
      for (const id of mein) b.append(this.zeile(el, '', DISZIPLINEN[id].name, this.format(id, this.eigene(id))));
      if (!mein.length) b.append(el('div', null, 'Noch keine – probier’s mit Scheibenschlagen, Schlitten oder Minigolf.'));
      p.append(b);
      return;
    }
    const tabs = el('div', 'qtitles');
    for (const [id, D] of Object.entries(DISZIPLINEN)) {
      const k = el('button', id === this.tab ? 'on' : '', D.kurz);
      k.addEventListener('click', () => { this.tab = id; this.q.renderPass(); });
      tabs.append(k);
    }
    const id = this.tab, top = this.top(id), best = this.eigene(id), platz = this.platz(id), n = this.listen[id]?.n ?? 0;
    b.append(tabs, el('div', 'qsmall', DISZIPLINEN[id].name));
    top.forEach((e, i) => b.append(this.zeile(el, e.name === this.mp.name ? 'me' : '', `${MEDAILLE[i] ?? `${i + 1}.`} ${e.name}`, this.format(id, e.wert))));
    if (!top.length) b.append(el('div', null, 'Noch niemand – sei als Erste:r dabei!'));
    b.append(el('div', 'qich', best == null ? 'Du hast hier noch kein Ergebnis.'
      : `Deine Bestleistung: ${this.format(id, best)}${platz ? ` · Platz ${platz} von ${n}` : ''}`));
    p.append(b);
  }
  zeile(el, cls, links, rechts) {
    const r = el('div', 'qrz ' + cls);
    r.append(el('span', null, links), el('span', null, rechts));
    return r;
  }
}
