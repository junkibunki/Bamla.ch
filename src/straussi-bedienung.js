// Bedienen in der Straußwirtschaft – ein Stück Code für Männlins Straußi (braeuche/straussi.js) und die eigene
// Straußi am Rebhäusle (braeuche/rebstueck.js), dazu die Möbel, die beide brauchen.
//
// So läuft eine Schicht: Gäste kommen vom Weg, setzen sich (oder stellen sich ans Stehfass) und bestellen auf
// Alemannisch – ein Glas Neuen Süßen (gärender Most), ein Stück Zwiebelwaie oder beides; die Bestellung steht als
// Blase über dem Kopf, darunter läuft ein Balken mit der Geduld ab. An der Theke schenkt man mit E ein, am Ofen holt
// man mit E eine Waie (höchstens vier Sachen auf dem Tablett, alles sind gewöhnliche Gegenstände aus carry.js – wer
// sie selbst trinkt oder isst, muss neu holen). Am Tisch serviert E, was die Gäste dort bestellt haben. Wer rasch
// bedient wird, gibt Trinkgeld; wem die Geduld ausgeht, der geht schimpfend. Sind alle Gäste der Schicht wieder
// weg, kommt die Abrechnung (cfg.ende). Eine Schicht wird nicht gespeichert: Nach dem Neuladen fängt man neu an.
//
// new Bedienung(ctx, { tische: [{ x, z }], plaetze: [{ tisch, x, z, ry, steh?, pfad: [[x, z] …] }], weg: [x, z],
//   theke: [x, z], ofen: [x, z] | null })
// start({ gaeste, mitWaie, preisWein, preisWaie, wein: 'Neuer Süßer', geduld, takt, tipp = 1, plaetze?: [Index …],
//   glas?: () => bool (eigener Vorrat: ein Glas entnehmen), ende(res) }) – res: { gaeste, bedient, veraergert,
//   umsatz, trinkgeld, glaeser, waien }
import * as THREE from 'three';
import { buildPerson, animateWalk } from './person.js';
import { ITEMS, euro } from './carry.js';
import { mat, box, cyl, beam, canvasTex, texMat } from './bauteile.js';

const TABLETT = 4;

// ---------- Gegenstände ----------
const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
function teil(g, geo, m, x, y, z) {
  const o = new THREE.Mesh(geo, typeof m === 'number' ? lam(m) : m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function lesekiste(g, farbe, trauben) {
  teil(g, new THREE.BoxGeometry(0.5, 0.03, 0.34), farbe, 0, 0.015, 0).castShadow = true;
  for (const s of [-1, 1]) {
    teil(g, new THREE.BoxGeometry(0.5, 0.22, 0.03), farbe, 0, 0.11, s * 0.155).castShadow = true;
    teil(g, new THREE.BoxGeometry(0.03, 0.22, 0.34), farbe, s * 0.235, 0.11, 0).castShadow = true;
  }
  if (trauben) for (let i = 0; i < 14; i++) teil(g, new THREE.SphereGeometry(0.07, 8, 6), i % 3 ? 0xb9c45a : 0xd2cf6a, -0.18 + (i % 5) * 0.09, 0.2 + (i % 2) * 0.04, -0.1 + Math.floor(i / 5) * 0.1);
}
Object.assign(ITEMS, {
  suesser: { name: 'Glas Neuer Süßer', icon: '🍷', hold: 'hand', eat: 'trinken', drink: 'schorle', build(g) {
    teil(g, new THREE.CylinderGeometry(0.036, 0.03, 0.1, 10), 0xe6d58a, 0, 0, 0);                  // trüb-gelber Most
    teil(g, new THREE.CylinderGeometry(0.042, 0.034, 0.13, 10), lam(0xdfeef2, { transparent: true, opacity: 0.35 }), 0, 0.012, 0);
  } },
  eigentrauben: { name: 'Kiste eigene Trauben', icon: '🍇', hold: 'arms', build(g) { lesekiste(g, 0x7a2a3a, true); } }, // weinrote Kiste, Gutedel
  weinkiste: { name: 'Kiste eigener Gutedel (6 Flaschen)', icon: '🍾', hold: 'arms', build(g) {
    lesekiste(g, 0x9a7a4a, false);
    for (let i = 0; i < 6; i++) {
      const x = -0.15 + (i % 3) * 0.15, z = i < 3 ? -0.075 : 0.075;
      teil(g, new THREE.CylinderGeometry(0.036, 0.036, 0.22, 8), 0x2a4a22, x, 0.14, z);
      teil(g, new THREE.CylinderGeometry(0.013, 0.034, 0.09, 8), 0x2a4a22, x, 0.295, z);
    }
  } },
});

// ---------- Möbel (lokal: Boden im Ursprung) ----------
const HOLZ = 0x8a5a34, HOLZ_D = 0x5e3d22, BIERTISCH = 0xd08a36, GESTELL = 0x2f4a36, STEIN = 0x9a9186, REIF = 0x3a3a3c;

// Bierbank-Garnitur: Tisch 2,2 × 0,6 m längs x, Bänke bei z = ±0,62
export function garnitur(parent, x, y, z, ry) {
  const g = new THREE.Group();
  box(g, 2.2, 0.04, 0.6, BIERTISCH, 0, 0.76, 0);
  for (const s of [-1, 1]) {
    box(g, 0.04, 0.74, 0.5, GESTELL, s * 0.85, 0.37, 0);
    box(g, 2.2, 0.04, 0.26, BIERTISCH, 0, 0.46, s * 0.62);
    for (const e of [-1, 1]) box(g, 0.04, 0.44, 0.22, GESTELL, e * 0.85, 0.22, s * 0.62);
  }
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
// liegendes oder stehendes Fass; als Stehtisch mit Platte
export function fass(parent, x, y, z, { r = 0.36, h = 0.9, platte = 0, farbe = HOLZ } = {}) {
  const g = new THREE.Group();
  const f = cyl(g, r * 0.86, r * 0.86, h, farbe, 0, h / 2, 0, 12);
  f.scale.set(1, 1, 1);
  cyl(g, r, r, h * 0.42, farbe, 0, h / 2, 0, 12);                       // Bauch
  for (const yy of [0.14, 0.36, 0.64, 0.86]) cyl(g, r * (yy > 0.2 && yy < 0.8 ? 1.012 : 0.875), r * (yy > 0.2 && yy < 0.8 ? 1.012 : 0.875), 0.04, REIF, 0, h * yy, 0, 12);
  if (platte) cyl(g, platte, platte, 0.05, HOLZ_D, 0, h + 0.025, 0, 16);
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
// Reisigbesen (der „Strauß“): Stiel nach oben, Bündel unten, rotes Band – Ursprung am Bund
export function besen(parent) {
  const g = new THREE.Group();
  cyl(g, 0.02, 0.02, 1.25, 0xb08a52, 0, 0.62, 0, 6);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, t = cyl(g, 0.012, 0.03, 0.62, i % 2 ? 0x6a4a2a : 0x7c5a34, Math.sin(a) * 0.07, -0.28, Math.cos(a) * 0.07, 5);
    t.rotation.set(Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22);
  }
  cyl(g, 0.055, 0.055, 0.07, 0xb3261e, 0, 0.0, 0, 8);
  for (const s of [-1, 1]) box(g, 0.03, 0.22, 0.01, 0xb3261e, s * 0.05, -0.12, 0.06).rotation.z = s * 0.3; // Bandenden
  parent.add(g);
  return g;
}
// Holzbackofen: gemauerter Sockel, Lehmkuppel, Ofenmund mit Glut, Kamin, daneben ein Brett mit Waien; Mund nach +z
export function holzofen(parent, x, y, z, ry) {
  const g = new THREE.Group();
  box(g, 1.5, 0.8, 1.3, STEIN, 0, 0.4, 0);
  box(g, 1.6, 0.08, 1.4, 0x7e766c, 0, 0.84, 0);
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xcdb394));
  k.position.set(0, 0.88, -0.02); k.scale.set(1, 0.95, 0.92); k.castShadow = true;
  g.add(k);
  box(g, 0.56, 0.36, 0.06, 0x2a2420, 0, 1.08, 0.6);                              // Ofenmund
  const glut = box(g, 0.46, 0.2, 0.05, mat(0xff8a2a, { emissive: 0xff5a10, emissiveIntensity: 1.6 }), 0, 1.02, 0.615);
  glut.castShadow = false;
  cyl(g, 0.11, 0.13, 1.0, 0x4a4642, 0, 1.9, -0.3, 8);                             // Kamin
  cyl(g, 0.16, 0.16, 0.05, 0x3a3632, 0, 2.42, -0.3, 8);
  box(g, 0.9, 0.04, 0.5, HOLZ, 1.25, 0.86, 0.2);                                  // Brett mit fertigen Waien
  for (const s of [-1, 1]) box(g, 0.06, 0.84, 0.06, HOLZ_D, 1.25 + s * 0.38, 0.42, 0.2);
  for (const s of [-1, 1]) { cyl(g, 0.17, 0.17, 0.03, 0xc08440, 1.25 + s * 0.22, 0.9, 0.2, 12); cyl(g, 0.15, 0.15, 0.012, 0xd8b45a, 1.25 + s * 0.22, 0.918, 0.2, 12); }
  for (let i = 0; i < 5; i++) cyl(g, 0.07, 0.07, 0.5, i % 2 ? 0xa87a4a : 0x8a6238, -0.5 + i * 0.15, 0.08 + (i % 2) * 0.12, 0.72, 6).rotation.x = Math.PI / 2; // Scheitholz
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
// Schanktisch: Brett auf Böcken, kleines Fass mit Hahn auf einem Lager, Gläser; Bedienseite +z
export function schanktisch(parent, x, y, z, ry) {
  const g = new THREE.Group();
  box(g, 1.7, 0.05, 0.6, HOLZ, 0, 0.88, 0);
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(g, 0.06, 0.86, 0.06, HOLZ_D, s * 0.72, 0.43, e * 0.22);
  box(g, 1.5, 0.06, 0.05, HOLZ_D, 0, 0.3, -0.22);
  const f = cyl(g, 0.24, 0.24, 0.5, HOLZ, -0.38, 1.21, 0, 12);
  f.rotation.x = Math.PI / 2;
  for (const e of [-1, 1]) cyl(g, 0.245, 0.245, 0.03, REIF, -0.38, 1.21, e * 0.16, 12).rotation.x = Math.PI / 2;
  box(g, 0.5, 0.08, 0.4, HOLZ_D, -0.38, 0.945, 0);
  box(g, 0.03, 0.03, 0.1, 0xc9a23a, -0.38, 1.12, 0.3);                            // Messinghahn
  const glas = mat(0xdfeef2, { transparent: true, opacity: 0.4 });
  for (let i = 0; i < 6; i++) cyl(g, 0.036, 0.03, 0.11, glas, 0.2 + (i % 3) * 0.14, 0.96, -0.1 + Math.floor(i / 3) * 0.16, 8).castShadow = false;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
// Korbpresse (Trotte): Holzkorb aus Dauben mit Eisenreifen auf einem Biet, Spindel mit Hebel, Auslauf und Zuber
export function trotte(parent, x, y, z, ry) {
  const g = new THREE.Group();
  box(g, 1.5, 0.14, 1.5, HOLZ_D, 0, 0.47, 0);                                     // Biet (Pressboden)
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(g, 0.14, 0.4, 0.14, HOLZ_D, s * 0.6, 0.2, e * 0.6);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    box(g, 0.1, 0.8, 0.04, i % 2 ? 0x9a6a3e : HOLZ, Math.sin(a) * 0.52, 0.94, Math.cos(a) * 0.52, a);
  }
  for (const yy of [0.68, 1.2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 5, 20), mat(REIF)); r.rotation.x = Math.PI / 2; r.position.y = yy; g.add(r); }
  cyl(g, 0.045, 0.045, 1.5, 0x4a4a4e, 0, 1.25, 0, 8);                             // Spindel
  cyl(g, 0.5, 0.5, 0.08, HOLZ_D, 0, 1.36, 0, 14);                                 // Pressdeckel
  box(g, 1.5, 0.05, 0.05, 0x4a4a4e, 0.3, 1.95, 0);                                // Hebel
  box(g, 0.16, 0.05, 0.4, HOLZ_D, 0, 0.44, 0.9);                                  // Auslauf
  cyl(g, 0.3, 0.26, 0.32, HOLZ, 0, 0.16, 1.2, 12);                                // Zuber
  cyl(g, 0.27, 0.27, 0.02, 0xd9cf7a, 0, 0.3, 1.2, 12);                            // Most
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
// Kreidetafel als Aufsteller; zeilen: Texte, die man umschalten kann (setze(i))
export function kreidetafel(parent, x, y, z, ry, zeilen) {
  const g = new THREE.Group();
  const tex = zeilen.map((lines) => canvasTex(128, 192, (c) => {
    c.fillStyle = '#23302a'; c.fillRect(0, 0, 128, 192);
    c.fillStyle = '#f2efe4'; c.textAlign = 'center';
    lines.forEach((l, i) => { c.font = `${i ? '' : 'bold '}${i ? 17 : 22}px "Segoe Script", "Comic Sans MS", cursive`; c.fillText(l, 64, 36 + i * 27); });
  }));
  const m = texMat(tex[0]);
  for (const s of [-1, 1]) {
    const b = box(g, 0.62, 0.95, 0.03, HOLZ_D, 0, 0.47, s * 0.17);
    b.rotation.x = -s * 0.19;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.82), m);
    p.position.set(0, 0.49, s * 0.19);
    p.rotation.set(-s * 0.19, s > 0 ? 0 : Math.PI, 0);
    g.add(p);
  }
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  g.setze = (i) => { if (m.map !== tex[i]) { m.map = tex[i]; m.needsUpdate = true; } };
  return g;
}
// Lichterkette: Draht mit Durchhang zwischen Punkten [x, y, z], Glühbirnen als ein InstancedMesh (kein Licht)
export function lichterkette(parent, pts, { n = 7, hang = 0.35 } = {}) {
  const g = new THREE.Group();
  const lampen = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    let vor = a;
    for (let k = 1; k <= n; k++) {
      const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * hang, a[2] + (b[2] - a[2]) * t];
      beam(g, vor, p, 0.015, 0.015, 0x22201c).castShadow = false;
      if (k < n) lampen.push(p);
      vor = p;
    }
  }
  const birnen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 5), mat(0xffe2a0, { emissive: 0xffb040, emissiveIntensity: 1.4 }), lampen.length);
  const m4 = new THREE.Matrix4();
  lampen.forEach((p, i) => birnen.setMatrixAt(i, m4.makeTranslation(p[0], p[1] - 0.06, p[2])));
  g.add(birnen);
  parent.add(g);
  return g;
}
// Hindernis, das sich ein- und ausschalten lässt (Möbel, die nur im Herbst oder ab einer Ausbaustufe stehen)
export function schalter(world, ring, h) {
  const i = world.buildings.length;
  world.addObstacle(ring, h);
  const top = world.heights[i];
  const set = (an) => {
    world.heights[i] = an ? top : -1e9;
    if (an) world.walkTop.delete(i); else world.walkTop.set(i, -1e9);
  };
  set(false);
  return set;
}
export const rechteck = (x, z, ry, hw, hd) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
};

// ---------- Sprüche ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const BESTELLT = {
  w: ['E Viertele Neue Süeße, bitte!', 'Mir e Glas vom Neue!', 'Bring mer e Süeße, i ha Durscht!', 'Isch de Neu scho do? No eine für mi!'],
  z: ['E Stuck Ziibelewaie, aber warm!', 'Hesch no Ziibelewaie? Eimol für mi!', 'D Waie schmeckt mer bis do ane – eini, bitte!'],
  wz: ['E Neue Süeße un e Ziibelewaie dezue!', 'Eimol Waie un e Viertele, wie allewiil.', 'Zum Neue ghört e Waie – bring mer beides!'],
};
const DANKE = ['Merci vielmol – stimmt so!', 'So isch’s recht. Zum Wohl!', 'Des goht aber flott bi dir!', 'Vergelt’s Gott – de Rescht isch für di.'];
const SAUER = ['Do verdurschtet mer jo! Adie!', 'So lang wart i nit – i gang in de Storche!', 'Isch do niemer, wo bedient? No gang i halt.'];

// ---------- Bestellblase ----------
const blasen = {};
function blase(key) {
  return (blasen[key] ||= canvasTex(160, 100, (g) => {
    g.fillStyle = '#fffdf4'; g.strokeStyle = '#1d2633'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(4, 4, 152, 70, 18); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(66, 72); g.lineTo(80, 97); g.lineTo(94, 72); g.fill(); g.stroke();
    g.fillRect(64, 62, 32, 12);
    g.font = '42px system-ui, "Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d2633';
    g.fillText(key === 'wz' ? '🍷🥧' : key === 'w' ? '🍷' : '🥧', 80, 41);
  }));
}

export class Bedienung {
  constructor(ctx, o) {
    this.ctx = ctx;
    this.o = o;
    const { world, carry } = ctx;
    this.plaetze = o.plaetze.map((p) => ({ ...p, gast: null }));
    this.gaeste = [];
    this.pool = [];
    this.run = null;
    this.hud = document.createElement('div');
    this.hud.id = 'schicht-hud'; // Lage mit Touch-Knöpfen: style.css
    this.hud.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:150px;background:#1d2633d0;border-radius:8px;padding:8px 14px;font-size:14px;text-align:center;pointer-events:none;text-shadow:0 1px 2px #000a;min-width:min(320px,calc(100% - 32px))';
    this.hud.hidden = true;
    document.body.append(this.hud);
    this.world = world;

    carry.spot({ x: o.theke[0], z: o.theke[1], r: 1.5, when: () => !!this.run, hint: () => this.thekeHint(), act: () => this.zapfen() });
    if (o.ofen) carry.spot({ x: o.ofen[0], z: o.ofen[1], r: 1.6, when: () => !!this.run?.cfg.mitWaie, hint: () => this.ofenHint(), act: () => this.waieHolen() });
    o.tische.forEach((t, i) => carry.spot({ x: t.x, z: t.z, r: t.r ?? 2.0, when: () => !!this.run, hint: () => this.tischHint(i), act: () => this.servieren(i) }));
  }

  get laeuft() { return !!this.run; }
  tablett() { const c = this.ctx.carry; return c.count('suesser') + c.count('waie'); }

  thekeHint() {
    return this.tablett() >= TABLETT ? `Tablett voll (${TABLETT} Sachen) – erst servieren` : `E: ${this.run.cfg.wein} einschenken`;
  }
  zapfen() {
    const { carry } = this.ctx, cfg = this.run.cfg;
    if (this.tablett() >= TABLETT) return carry.toast('Mehr passt nicht aufs Tablett.');
    if (cfg.glas && !cfg.glas()) return carry.toast('S Fass isch leer – dein Wein ist aus.');
    this.run.glaeser++;
    carry.add('suesser', `🍷 Ein Glas ${cfg.wein} eingeschenkt`);
  }
  ofenHint() {
    return this.tablett() >= TABLETT ? `Tablett voll (${TABLETT} Sachen) – erst servieren` : 'E: Zwiebelwaie aus dem Ofen holen';
  }
  waieHolen() {
    const { carry } = this.ctx;
    if (this.tablett() >= TABLETT) return carry.toast('Mehr passt nicht aufs Tablett.');
    this.run.waien++;
    carry.add('waie', '🥧 Ofenfrische Zwiebelwaie aufs Tablett');
  }
  wartende(tisch) { return this.gaeste.filter((g) => g.platz.tisch === tisch && g.state === 'wartet').sort((a, b) => a.geduld - b.geduld); }
  tischHint(i) {
    const w = this.wartende(i);
    if (!w.length) return '';
    const { carry } = this.ctx;
    const wein = w.some((g) => g.will.w), waie = w.some((g) => g.will.z);
    if ((wein && carry.has('suesser')) || (waie && carry.has('waie'))) return 'E: Servieren';
    return `Bestellt: ${[wein && `🍷 ${this.run.cfg.wein} (Theke)`, waie && '🥧 Zwiebelwaie (Ofen)'].filter(Boolean).join(' · ')}`;
  }
  servieren(i) {
    const { carry, quests } = this.ctx, run = this.run, cfg = run.cfg;
    let etwas = false;
    for (const g of this.wartende(i)) {
      if (g.will.w && carry.take('suesser')) { g.will.w = false; g.fig.glas.visible = true; run.umsatz += cfg.preisWein; etwas = true; }
      if (g.will.z && carry.take('waie')) { g.will.z = false; g.fig.teller.visible = true; run.umsatz += cfg.preisWaie; etwas = true; }
      if (g.will.w || g.will.z) { this.zeigeBlase(g); continue; }
      const r = g.geduld / g.geduld0, tipp = (r > 0.55 ? 1 : r > 0.25 ? 0.5 : 0) * (cfg.tipp ?? 1);
      run.trinkgeld += tipp;
      run.bedient++;
      g.state = 'geniesst';
      g.t = 6 + Math.random() * 4;
      g.fig.blase.visible = g.fig.balken.visible = false;
      if (tipp) quests.toast(`Gast: „${pick(DANKE)}“ (+${euro(tipp)} Trinkgeld)`, 3);
    }
    if (!etwas) carry.toast('Do fehlt no ebbis – schau, was der Tisch bestellt hat.');
  }

  start(cfg) {
    if (this.run) return false;
    this.run = { cfg: { geduld: 55, takt: 11, tipp: 1, ...cfg }, da: 0, weg: 0, t: 2, umsatz: 0, trinkgeld: 0, bedient: 0, veraergert: 0, glaeser: 0, waien: 0 };
    return true;
  }
  // ohne Abrechnung aufhören (Jahreszeit wechselt)
  abbruch() {
    for (const g of this.gaeste) this.entferne(g);
    this.gaeste.length = 0;
    this.run = null;
    this.hud.hidden = true;
  }

  figur() {
    let f = this.pool.pop();
    if (!f) {
      f = buildPerson();
      f.blase = new THREE.Sprite(new THREE.SpriteMaterial({ map: blase('w'), transparent: true, fog: false }));
      f.blase.scale.set(1.0, 0.62, 1);
      f.blase.renderOrder = 6;
      f.balken = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x7fe07f, fog: false }));
      f.balken.renderOrder = 6;
      f.glas = new THREE.Group();
      ITEMS.suesser.build(f.glas);
      f.teller = new THREE.Group();
      ITEMS.waie.build(f.teller);
      f.add(f.blase, f.balken, f.glas, f.teller);
      this.ctx.scene.add(f);
    }
    f.visible = true;
    f.blase.visible = f.balken.visible = f.glas.visible = f.teller.visible = false;
    return f;
  }
  entferne(g) {
    g.platz.gast = null;
    g.fig.visible = false;
    this.pool.push(g.fig);
  }
  zeigeBlase(g) {
    const f = g.fig, key = (g.will.w ? 'w' : '') + (g.will.z ? 'z' : '');
    f.blase.material.map = blase(key);
    f.blase.visible = f.balken.visible = true;
  }

  kommt() {
    const run = this.run, cfg = run.cfg;
    const frei = this.plaetze.filter((p, i) => !p.gast && (!cfg.plaetze || cfg.plaetze.includes(i)));
    if (!frei.length) return false;
    const platz = pick(frei), fig = this.figur();
    const z = cfg.mitWaie && Math.random() < 0.6, w = !z || Math.random() < 0.75;
    const g = { fig, platz, state: 'kommt', pfad: [this.o.weg, ...(platz.pfad || []), [platz.x, platz.z]], i: 1, x: this.o.weg[0], z: this.o.weg[1],
      will: { w, z }, geduld: cfg.geduld, geduld0: cfg.geduld, phase: Math.random() * 6, t: 0 };
    platz.gast = g;
    this.gaeste.push(g);
    run.da++;
    return true;
  }

  // Schritt entlang des Pfads; true am Ende
  geh(g, dt, v, rueck) {
    const ziel = g.pfad[g.i], dx = ziel[0] - g.x, dz = ziel[1] - g.z, d = Math.hypot(dx, dz);
    if (d > 1e-3) g.fig.rotation.y = Math.atan2(dx, dz);
    if (d <= v * dt) {
      g.x = ziel[0]; g.z = ziel[1];
      g.i += rueck ? -1 : 1;
      if (g.i < 0 || g.i >= g.pfad.length) return true;
    } else { g.x += (dx / d) * v * dt; g.z += (dz / d) * v * dt; }
    g.phase += dt * 7;
    animateWalk(g.fig, g.phase, 0.55);
    g.fig.position.set(g.x, this.world.heightAt(g.x, g.z), g.z);
    return false;
  }
  setze(g) { // hinsetzen bzw. hinstellen und bestellen
    const f = g.fig, p = g.platz, sitzt = !p.steh;
    animateWalk(f, 0, 0);
    f.position.set(p.x, this.world.heightAt(p.x, p.z) - (sitzt ? 0.4 : 0), p.z);
    f.rotation.y = p.ry;
    f.legL.rotation.x = f.legR.rotation.x = sitzt ? -Math.PI / 2 : 0;
    const hoch = sitzt ? 0.4 : 0, tischY = (sitzt ? 0.78 : (p.tischH ?? 0.95)) + hoch + 0.06;
    f.glas.position.set(0.16, tischY, 0.52);
    f.teller.position.set(-0.16, tischY - 0.04, 0.5);
    f.blase.position.set(0, 2.62 + hoch, 0);
    f.balken.position.set(0, 2.25 + hoch, 0);
    g.state = 'wartet';
    this.zeigeBlase(g);
    this.ctx.quests.toast(`Gast: „${pick(BESTELLT[(g.will.w ? 'w' : '') + (g.will.z ? 'z' : '')])}“`, 3.5);
  }
  steh(g) { // aufstehen und gehen
    const f = g.fig;
    f.legL.rotation.x = f.legR.rotation.x = 0;
    f.armR.rotation.x = 0;
    f.glas.visible = f.teller.visible = f.blase.visible = f.balken.visible = false;
    g.state = 'geht';
    g.i = g.pfad.length - 2;
  }

  update(dt, player) {
    const run = this.run;
    if (!run) return;
    const cfg = run.cfg;
    if (run.da < cfg.gaeste && (run.t -= dt) <= 0) run.t = this.kommt() ? cfg.takt * (0.75 + Math.random() * 0.5) : 1.5;
    for (const g of this.gaeste) {
      if (g.state === 'kommt') { if (this.geh(g, dt, 2.1)) this.setze(g); }
      else if (g.state === 'wartet') {
        g.geduld -= dt;
        const r = Math.max(0, g.geduld / g.geduld0);
        g.fig.balken.scale.set(0.08 + 0.8 * r, 0.09, 1);
        g.fig.balken.material.color.setHex(r > 0.55 ? 0x7fe07f : r > 0.25 ? 0xffd400 : 0xff6b4a);
        if (g.geduld <= 0) {
          run.veraergert++;
          this.ctx.quests.toast(`Gast: „${pick(SAUER)}“ 😠`, 4);
          this.steh(g);
        }
      } else if (g.state === 'geniesst') {
        g.t -= dt;
        g.fig.armR.rotation.x = -1.0 - 0.6 * Math.max(0, Math.sin(g.t * 2.2));
        if (g.t <= 0) this.steh(g);
      } else if (g.state === 'geht' && this.geh(g, dt, 2.3, true)) { g.state = 'weg'; this.entferne(g); run.weg++; }
    }
    this.gaeste = this.gaeste.filter((g) => g.state !== 'weg');

    if (run.weg >= cfg.gaeste) {
      this.run = null;
      this.hud.hidden = true;
      cfg.ende({ gaeste: cfg.gaeste, bedient: run.bedient, veraergert: run.veraergert, umsatz: run.umsatz, trinkgeld: run.trinkgeld, glaeser: run.glaeser, waien: run.waien });
      return;
    }
    const c = this.ctx.carry, s = c.count('suesser'), w = c.count('waie'), t0 = this.o.tische[0];
    this.hud.hidden = !!player && Math.hypot(player.pos.x - t0.x, player.pos.z - t0.z) > 45; // wer wegläuft, sieht die Schicht nicht mehr
    this.hud.textContent = `🧹 Schicht: Gast ${Math.min(run.da, cfg.gaeste)} / ${cfg.gaeste} · Umsatz ${euro(run.umsatz)} · Trinkgeld ${euro(run.trinkgeld)}`
      + (run.veraergert ? ` · 😠 ${run.veraergert}` : '') + (s + w ? ` · Tablett: ${'🍷'.repeat(s)}${'🥧'.repeat(w)}` : '');
  }
}
