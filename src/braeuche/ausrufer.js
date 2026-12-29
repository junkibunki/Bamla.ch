// Der Ausrufer: Dorfbüttel mit Handglocke, wie er früher in den Dörfern die Bekanntmachungen ausgerufen hat. Einer geht
// durch die Ortsmitte von Bamlach (Kirche – altes Rathaus – Storchen – Museum – Halle am Brückleweg – Alte
// Weinstraße – Schafgässle), einer durch Bad Bellingen (Rheinstraße – Rathaus – Rheintreppe – Kurpark –
// Musikpavillon). Beide sind von 6 Uhr bis Mitternacht unterwegs, am Straßenrand und auf den Fußwegen.
//
// Läuft ein Fest aus dem Festkalender (feste.js) oder beginnt es in den nächsten drei Spielstunden, bleibt der
// Ausrufer alle paar Dutzend Meter stehen, schellt und ruft die Ansage des Fests samt Treffpunkt aus. Sonst ruft er ab
// und zu die Uhrzeit. E bei ihm: was heute noch kommt, das nächste Fest wird zum Ziel auf der Minimap.
//
// Dazu die Hinweise, ohne ihn zu suchen: Meldung fünf echte Minuten vor Beginn und zum Beginn (je Fest und Spieltag
// höchstens einmal), 📯 auf der Minimap am Ort eines laufenden oder gleich beginnenden Fests, und der Abschnitt
// „Heute in Bamlach“ im Dorfpass (J). Schnittstelle: ctx.braeuche.get('ausrufer') = { figuren, ziel(id) }.
import * as THREE from 'three';
import { buildPerson, animateWalk } from '../person.js';
import { rng } from '../world.js';
import { audio } from '../hupe.js';
import { zeit, spieltag } from '../zeit.js';
import { uhrzeit, umZeit, ziffern } from '../uhrzeit.js';

const STORE = 'bamla.ausrufer';
const TEMPO = 1.35, RUF_VOR = 3;        // m/s; Spielstunden vor Beginn, ab denen ausgerufen wird
const TOAST_VOR = 5, KARTE_VOR = 10;    // echte Minuten vor Beginn: Meldung, Zeichen auf der Karte
const HOEREN = 90, SEHEN = 45;          // Meter: Glocke hörbar, Sprechblase
const SCHELLEN = 2.2, SATZ = 7;         // Sekunden

// Runden: [x, z] am Straßenrand, true = Halt zum Ausrufen. Gegen Kollisionsraster und Straßennetz geprüft; auf
// Fahrstraßen außerhalb der Fahrspuren, auf dem Rückweg vom Brückleweg derselbe Rand.
const RUNDEN = [
  { id: 'bamlach', ort: 'Dorf', start: 5, seed: 1788, weg: [
    [-71.3, 31], [-72, 25], [-73.5, 0], [-73, -18, true], [-72.6, -34], [-73, -42.6], [-77, -42.9, true], [-83, -43.9], [-95, -48.9],
    [-121.3, -59.3, true], [-128, -64.5], [-129.8, -71.2], [-130.9, -87], [-138.4, -89.8, true], [-137.6, -85.7], [-136.7, -71], [-136.7, -62.5],
    [-147.8, -65.3], [-172.2, -71.7, true], [-198.7, -83.1], [-208, -90, true], [-198.7, -83.1], [-172.2, -71.7], [-147.8, -65.3, true], [-138, -62.6],
    [-137.2, -57], [-138, -52.8], [-145.2, -33], [-149, -23.8, true], [-152.3, -17], [-153.2, -15], [-165, -2], [-177.6, 11.7, true], [-183.6, 21.5], [-193.2, 36.7], [-187.5, 45.5, true],
    [-180, 47.5], [-170, 51.7], [-160, 54.3], [-140, 54.6, true], [-120, 54.5], [-105, 53.8, true], [-78, 52.8], [-71.6, 52.4], [-71, 50.1], [-69, 48.4, true], [-69.2, 45], [-70.8, 38]] },
  { id: 'bad-bellingen', ort: 'Kurort', start: 9, seed: 1790, weg: [
    [360, -1576.1, true], [381.6, -1624, true], [388, -1638.4], [390, -1642.8], [396.9, -1653.5], [402, -1660.5], [410, -1674, true], [419.6, -1694.5], [426.1, -1711.2, true], [425.8, -1716.6],
    [416.7, -1720.6], [402.5, -1721.6], [384.5, -1717.6, true], [356.2, -1709.6], [338.3, -1705.1, true], [328.5, -1703.8], [326.6, -1684.1], [321.7, -1651.3, true],
    [318, -1629.4], [313.7, -1601.7, true], [310.9, -1590], [308.4, -1569.1], [301.5, -1539.6, true], [289.8, -1508.4], [275, -1473.2, true], [234.9, -1473.2],
    [228.5, -1479.5], [217, -1480.3], [204.5, -1483.3, true], [200.9, -1470.5], [193, -1456.2], [184.5, -1439.3, true], [160.2, -1400.5], [149, -1403.2, true],
    [160.6, -1399.5], [185.3, -1438.9], [201.7, -1470.1, true], [205.1, -1482.1], [217, -1479.6], [228.5, -1478.6], [234.7, -1472.2, true], [275.6, -1472.2], [290.6, -1508, true],
    [302.3, -1539.4], [309.2, -1568.9, true], [314.5, -1601.5], [317.9, -1629], [322.5, -1651.1, true], [327.4, -1683.9], [329.3, -1703, true], [338.5, -1704.1],
    [347.7, -1705.8], [356.5, -1708.6], [384.7, -1716.7, true], [402.6, -1721], [410.5, -1720.8], [416.5, -1720.2], [424.6, -1716.4], [421.9, -1712.8, true], [415.6, -1696.1], [406, -1675.9], [403.7, -1670.4],
    [398.4, -1662.2, true], [393, -1655.2], [378, -1625.8, true], [357.6, -1580]] },
];

// ---------- Figur ----------
let teile = null; // Geometrien und Materialien teilen sich beide Figuren
function kleidung() {
  if (teile) return teile;
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const glocke = new THREE.LatheGeometry([[0, 0.13], [0.035, 0.125], [0.05, 0.09], [0.058, 0.04], [0.085, 0], [0.07, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  teile = { box, glocke, zyl: new THREE.CylinderGeometry(1, 1, 1, 16),
    rock: lam(0x263358), dunkel: lam(0x1a2033), rot: lam(0x9c2424), gold: lam(0xd9b04a), leder: lam(0x6e4527), bart: lam(0xb9b4aa), holz: lam(0x5a3a20),
    papier: lam(0xf3ead0), messing: new THREE.MeshPhongMaterial({ color: 0xc9992f, specular: 0xffe9a8, shininess: 70, side: THREE.DoubleSide }) };
  return teile;
}

function buildAusrufer(seed) {
  const t = kleidung(), g = buildPerson(rng(seed), 0x263358);
  const add = (p, geo, m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(geo, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  const box = (m, ...a) => add(g, t.box, m, ...a);
  for (const l of [g.legL, g.legR]) l.children[0].material = t.dunkel;
  g.hair.visible = false;
  // Gehrock: Schöße bis übers Knie, vorne offen; Stehkragen, zwei Reihen Goldknöpfe, rote Aufschläge an den Ärmeln
  box(t.rock, 0.64, 0.46, 0.1, 0, 0.72, -0.15);
  for (const s of [-1, 1]) {
    box(t.rock, 0.1, 0.46, 0.38, s * 0.28, 0.72, 0);
    box(t.rock, 0.2, 0.46, 0.06, s * 0.22, 0.72, 0.17);
    for (let i = 0; i < 4; i++) box(t.gold, 0.04, 0.04, 0.02, s * 0.11, 1.08 + i * 0.14, 0.18);
    box(t.gold, 0.14, 0.03, 0.2, s * 0.27, 1.64, 0);                          // Schulterstücke
  }
  for (const a of [g.armL, g.armR]) add(a, t.box, t.rot, 0.2, 0.1, 0.2, 0, -0.6, 0);
  box(t.rot, 0.4, 0.07, 0.38, 0, 1.645, 0);
  box(t.dunkel, 0.62, 0.06, 0.37, 0, 0.96, 0);                                // Koppel
  box(t.gold, 0.09, 0.07, 0.02, 0, 0.96, 0.19);
  // Schirmmütze mit rotem Band und Messingschild, Schnauzbart
  add(g, t.zyl, t.rot, 0.21, 0.08, 0.21, 0, 2.07, 0);
  add(g, t.zyl, t.rock, 0.25, 0.07, 0.25, 0, 2.145, 0);
  box(t.dunkel, 0.3, 0.025, 0.14, 0, 2.035, 0.24).rotation.x = 0.25;
  box(t.gold, 0.08, 0.08, 0.02, 0, 2.085, 0.215);
  box(t.bart, 0.22, 0.05, 0.03, 0, 1.79, 0.19);
  // Umhängetasche an der linken Hüfte, Riemen quer über Brust und Rücken
  box(t.leder, 0.1, 0.26, 0.32, -0.37, 0.88, 0.02);
  box(t.holz, 0.02, 0.14, 0.33, -0.43, 0.95, 0.02);
  box(t.gold, 0.02, 0.04, 0.05, -0.445, 0.89, 0.02);
  for (const z of [0.186, -0.186]) box(t.leder, 0.06, 0.92, 0.015, -0.02, 1.3, z).rotation.z = -0.72;
  // Schelle in der rechten Hand (hängt beim Gehen nach unten), Zettel in der linken, nur beim Ausrufen
  g.schelle = new THREE.Group();
  g.schelle.position.set(0, -0.7, 0.03);
  add(g.schelle, t.zyl, t.holz, 0.022, 0.16, 0.022, 0, -0.02, 0);
  add(g.schelle, t.glocke, t.messing, 1.25, 1.25, 1.25, 0, -0.26, 0);
  add(g.schelle, t.box, t.dunkel, 0.03, 0.05, 0.03, 0, -0.26, 0);             // Klöppel
  g.armR.add(g.schelle);
  g.zettel = add(g.armL, t.box, t.papier, 0.24, 0.32, 0.01, 0.08, -0.74, 0.12);
  g.zettel.rotation.x = 1.0;
  g.zettel.visible = false;
  return g;
}

// ---------- Glocke ----------
// Handglocke: helle, unharmonische Teiltöne, zwei Anschläge je Schwung; v nach Entfernung
function schellen(v) {
  if (v < 0.01) return;
  const ac = audio(), t0 = ac.currentTime + 0.05, out = ac.createGain();
  out.gain.value = 0.16 * v;
  out.connect(ac.destination);
  for (let i = 0; i < 9; i++) {
    const t = t0 + i * 0.22, f = i % 2 ? 1240 : 1290;
    for (const [mul, a, dauer] of [[1, 0.5, 0.9], [2.02, 0.35, 0.5], [2.74, 0.3, 0.35], [4.1, 0.15, 0.15]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f * mul;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a * (i % 2 ? 0.8 : 1), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dauer);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dauer + 0.02);
    }
  }
  setTimeout(() => out.disconnect(), 4000);
}

// ---------- Texte ----------
const ortName = (f) => f.ort?.ruf || f.ort?.name || 'z\'Bamlach'; // gesprochen: Alemannisch (ort.ruf), Meldungen und Dorfpass: ort.name
const rufName = (f, mitten) => (f.ruf ? (mitten ? f.ruf.replace(/^./, (c) => c.toLowerCase()) : f.ruf) : f.name); // gesprochen: mit Artikel, Alemannisch
const minuten = (m) => (m < 1.5 ? 'gliich' : m < 90 ? `in öbbe ${Math.round(m)} Minute` : `in öbbe ${Math.round(m / 60)} Stund`);
// nennt die Ansage den Ort schon (z. B. „Halle“)? Ortsnamen allein zählen nicht
const nenntOrt = (a, ort) => !ort || a.includes(ort) || ort.split(/[^\p{L}]+/u).some((w) => w.length > 4 && !['Bamlach', 'Bellingen', 'Rheinweiler'].includes(w) && a.includes(w));
const ansageText = (f, laeuft) => {
  if (laeuft) return `Bekanntmachung! ${rufName(f)} isch grad im Gang! Treffpunkt: ${ortName(f)}. Chömmet alli!`;
  const a = f.ansage || `${umZeit(f.von).replace(/^./, (c) => c.toUpperCase())}: ${f.name}!`;
  return `Bekanntmachung! ${a}${f.ort?.name && !nenntOrt(a, f.ort.name) && !nenntOrt(a, f.ort.ruf) ? ` Treffpunkt: ${ortName(f)}.` : ''}`;
};
function stundenruf(ort, n) {
  const m = Math.round(zeit.stunde * 60) % 60, voll = m <= 5 || m >= 55, h = zeit.stunde;
  const w = voll ? uhrzeit(Math.round(h)) : uhrzeit(h, { genau: false });
  const ruf = voll ? (w === 'Mitternacht' ? 'S isch Mitternacht' : `S het ${w} gschlage`) : `S isch ${w}`;
  const zusatz = h >= 21 ? [`alles rueig im ${ort}!`, 'löschet s Füür un s Liecht!', 'Zit fürs Bett!']
    : h < 9 ? ['uf mit euch, dr Dag isch do!', 'guete Morge mitenand!'] : [`alles rueig im ${ort}!`, 'un nüt Neus z\'vermelde!', 'schaffet nit z\'viil!'];
  return `${ruf}, ${zusatz[n % zusatz.length]}`;
}

// ---------- Laufen und Ausrufen ----------
class Ausrufer {
  constructor(ctx, r) {
    this.ctx = ctx;
    Object.assign(this, { id: r.id, ort: r.ort });
    this.pts = r.weg;
    this.len = [0];
    r.weg.forEach(([x, z], i) => { const q = r.weg[(i + 1) % r.weg.length]; this.len.push(this.len[i] + Math.hypot(q[0] - x, q[1] - z)); });
    this.total = this.len[r.weg.length];
    this.i = r.start;                     // Abschnitt; s = Lauflänge
    this.s = this.len[r.start];
    this.quer = 0;                        // seitlich ausgewichen (rechts +)
    [this.x, this.z] = this.punkt(this.s);
    this.mesh = buildAusrufer(r.seed);
    this.mesh.rotation.y = this.facing = this.richtung();
    this.mesh.position.set(this.x, ctx.world.groundAt(this.x, this.z), this.z);
    ctx.scene.add(this.mesh);
    this.da = true;
    this.phase = this.t = this.ruht = this.wartet = this.nah = this.scan = 0;
    this.halte = this.n = this.dran = 0;  // Halte ohne Ruf, Zähler für wechselnde Texte bzw. Feste
    this.rede = [];                       // Sprechblasen nacheinander: [Text, Sekunden]
    this.autos = [];
    this.spot = ctx.carry.spot({ x: this.x, z: this.z, r: 3, when: () => this.da, hint: () => 'E: Den Ausrufer nach den Festen fragen', act: () => this.auskunft() });
  }

  punkt(s, quer = 0) {
    s = ((s % this.total) + this.total) % this.total;
    let i = this.i;
    if (!(s >= this.len[i] && s < this.len[i + 1])) i = Math.max(0, this.len.findIndex((l) => l > s) - 1);
    const a = this.pts[i], b = this.pts[(i + 1) % this.pts.length], L = this.len[i + 1] - this.len[i], k = (s - this.len[i]) / L;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    return [a[0] + (b[0] - a[0]) * k - uz * quer, a[1] + (b[1] - a[1]) * k + ux * quer];
  }
  richtung() { const a = this.pts[this.i], b = this.pts[(this.i + 1) % this.pts.length]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }

  // Fahrzeuge in der Nähe: steht jemand im Weg, oder kommt gleich jemand vorbei?
  belegt(x, z, rand) {
    for (const v of this.autos) if (v.pushOut(x, z, rand, this.mesh.position.y)) return true;
    return false;
  }
  gefahr(x, z, rand) {
    for (const v of this.autos) {
      const sp = v.speed ?? this.ctx.bus.speed ?? 0;
      if (Math.abs(sp) < 0.5) continue;
      const fx = Math.sin(v.heading) * Math.sign(sp), fz = Math.cos(v.heading) * Math.sign(sp), dx = x - v.x, dz = z - v.z;
      const vor = dx * fx + dz * fz, seite = Math.abs(dx * fz - dz * fx), hl = v.k?.halfLen ?? 6, hw = v.k?.halfW ?? 1.3;
      if (seite < hw + rand && vor > -hl - 0.5 && vor < hl + 2 + Math.abs(sp) * 3) return true;
    }
    return false;
  }

  gehen(dt, fern) {
    const { world } = this.ctx;
    let tempo = TEMPO, ziel = 0;
    if (fern) this.quer = 0;
    else {
      // Seitlich ausweichen: nächster freier Streifen (Wand, Parker, vorbeifahrendes Auto) auf den nächsten Metern
      const frei = (q) => [0.4, 1.5, 2.8, 4].every((d) => { const [x, z] = this.punkt(this.s + d, q); return !world.collide(x, z, 0.3) && !this.belegt(x, z, 0.4); });
      for (const q of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3.2, -3.2]) if (frei(q)) { ziel = q; break; }
      const inGefahr = this.gefahr(this.x, this.z, 0.45);
      if (inGefahr) { // Platz machen: vom Auto weg, sonst zügig weiter
        const weg = [0.6, -0.6, 1.2, -1.2, 1.8, -1.8].find((q) => { const [x, z] = this.punkt(this.s + 0.3, this.quer + q); return !this.gefahr(x, z, 0.5) && !world.collide(x, z, 0.3) && !this.belegt(x, z, 0.4); });
        if (weg !== undefined) ziel = this.quer + weg;
        tempo = 2.6;
      } else if (this.wartet < 12 && [1, 2, 3].some((d) => this.gefahr(...this.punkt(this.s + d, this.quer), 0.45))) { this.wartet += dt; tempo = 0; }
      else this.wartet = Math.max(0, this.wartet - dt * 2);
      this.quer += Math.max(-dt * 1.6, Math.min(dt * 1.6, ziel - this.quer));
    }
    // Ziel wandert auf der Runde voraus, die Figur folgt (rundet Ecken ab)
    let [tx, tz] = this.punkt(this.s, this.quer);
    if (fern || Math.hypot(tx - this.x, tz - this.z) < 0.8) this.s += tempo * dt;
    [tx, tz] = this.punkt(this.s, this.quer);
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), step = fern ? d : Math.min(d, Math.max(tempo, TEMPO) * 1.15 * dt);
    if (d > 0.001) { this.x += (dx / d) * step; this.z += (dz / d) * step; }
    if (!fern) for (const v of this.autos) { const p = v.pushOut(this.x, this.z, 0.35, this.mesh.position.y); if (p) { this.x += p[0]; this.z += p[1]; } }
    const geht = step > 0.2 * TEMPO * dt;
    if (geht && d > 0.02) this.drehen(Math.atan2(dx, dz), dt);
    this.phase += geht ? (step / Math.max(dt, 1e-4)) * dt * 5.2 : 0;
    animateWalk(this.mesh, this.phase, geht ? 0.5 : 0);
    // Ende des Abschnitts: nächster, an Halten ausrufen
    while (this.s >= this.len[this.i + 1]) {
      this.i++;
      if (this.i >= this.pts.length) { this.i = 0; this.s -= this.total; }
      if (this.pts[this.i][2]) this.halt();
    }
  }

  drehen(a, dt) {
    let d = a - this.facing;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.facing += d * Math.min(1, dt * 7);
  }

  // Feste, die laufen oder bald beginnen; laufende zuerst
  anstehend() {
    const f = this.ctx.feste;
    return f.heute().filter((e) => f.laeuft(e.id) || f.stundenBis(e.id) <= RUF_VOR).sort((a, b) => f.stundenBis(a.id) - f.stundenBis(b.id));
  }

  halt() {
    const an = this.anstehend();
    if (!an.length && ++this.halte < 3) return; // ohne Neuigkeiten nur jeder dritte Halt: die Uhrzeit
    this.halte = 0;
    const f = an[this.dran++ % an.length];
    this.ruft = f ? ansageText(f, this.ctx.feste.laeuft(f.id)) : stundenruf(this.ort, this.n++);
    this.t = 0;
    this.ruht = SCHELLEN + SATZ + 0.6;
    this.schellt = true;
    schellen(this.laut() * (f ? 1 : 0.6));
  }

  laut() { const { player } = this.ctx, d = Math.hypot(player.pos.x - this.x, player.pos.z - this.z); return d < HOEREN ? (1 - d / HOEREN) ** 2 : 0; }

  sagen(text, secs) {
    const { player, quests } = this.ctx;
    if (Math.hypot(player.pos.x - this.x, player.pos.z - this.z) < SEHEN) quests.ansehen?.say(this, text, false, secs);
  }

  // E: was heute noch kommt, je Fest eine Sprechblase; das nächste wird Ziel auf der Karte
  auskunft() {
    const { feste } = this.ctx, bald = feste.heute().sort((a, b) => feste.stundenBis(a.id) - feste.stundenBis(b.id)).slice(0, 3);
    this.schellt = false; this.ruft = null; this.t = SCHELLEN;
    this.rede = bald.map((f, i) => [feste.laeuft(f.id) ? `${rufName(f)} isch grad im Gang, Treffpunkt: ${ortName(f)}! Gang gli ane!`
      : `${i ? 'Un denno' : 'Solli! As Nächschts chunnt'}: ${rufName(f, true)}, ${umZeit(f.von)}, ${minuten(feste.minutenBis(f.id))}. Treffpunkt: ${ortName(f)}.`, i ? 5 : 5.5]);
    if (!bald.length) this.rede = [[`Solli! ${stundenruf(this.ort, 0)} Feschte stöhn grad keini aa.`, 5]];
    this.ruht = this.rede.reduce((s, r) => s + r[1], 0.5);
    this.redet = 0;
    if (bald[0]) this.ziel(bald[0].id);
  }

  update(dt, player) {
    const h = zeit.stunde, dx = player.pos.x - this.x, dz = player.pos.z - this.z, dist = Math.hypot(dx, dz);
    // Von Mitternacht bis 6 Uhr daheim; kommt und geht, wenn niemand direkt daneben steht
    const soll = h >= 6;
    if (soll !== this.da && (dist > 35 || !this.mesh.visible && dist > 12)) {
      this.da = soll;
      this.mesh.visible = soll;
      this.ruht = 0; this.ruft = null; this.rede = [];
    } else if (!soll && this.da && !this.gute) { this.gute = true; this.ruht = 5; this.t = SCHELLEN; this.schellt = false; this.ruft = null; this.rede = []; this.sagen('Guet Nacht mitenand! I gang jetz heim.', 4.5); }
    if (soll) this.gute = false;
    if (!this.da) return;
    if (dist < 200 && (this.scan -= dt) <= 0) {
      this.scan = 0.3;
      this.autos = [...this.ctx.vehicles, ...this.ctx.bus.cars].filter((v) => v.on !== false && (v.x - this.x) ** 2 + (v.z - this.z) ** 2 < 1600);
    }
    const m = this.mesh, steht = this.ruht > 0;
    // Wer zu Fuß direkt vor ihm steht, hält ihn kurz auf (damit man ihn ansprechen kann)
    this.nah = !player.car && dist < 2.6 ? this.nah + dt : dist > 6 ? 0 : this.nah;
    if (steht) {
      this.ruht -= dt; this.t += dt;
      if (this.rede.length && (this.redet -= dt) <= 0) { const [text, secs] = this.rede.shift(); this.redet = secs; this.sagen(text, secs); }
      if (this.ruft && this.t > SCHELLEN) { this.sagen(this.ruft, SATZ); this.ruft = null; this.schellt = false; }
      this.drehen(dist < 25 ? Math.atan2(dx, dz) : this.richtung() + Math.PI / 2, dt); // zur Spielfigur, sonst zur Straße
      animateWalk(m, 0, 0);
      if (dist < 200 && this.gefahr(this.x, this.z, 0.4) && !this.rede.length && !this.schellt) this.ruht = 0; // Auto kommt: weiter
    } else if (this.nah > 0 && this.nah < 6) {
      this.drehen(Math.atan2(dx, dz), dt);
      animateWalk(m, 0, 0);
    } else this.gehen(dt, dist > 200);
    // Schelle schwingen: Arm vor der Brust (nie gestreckt nach oben), Handgelenk wackelt; beim Rufen Zettel in der Linken
    const hoch = steht && this.schellt && this.t < SCHELLEN;
    this.arm = (this.arm ?? 0) + ((hoch ? 1 : 0) - (this.arm ?? 0)) * Math.min(1, dt * 9);
    if (this.arm > 0.02) m.armR.rotation.x = -1.3 * this.arm;
    m.armR.rotation.z = this.arm * 0.25;
    m.schelle.rotation.x = this.arm * (1.2 + Math.sin(this.t * Math.PI / 0.22) * 0.75);
    m.zettel.visible = steht && !hoch;
    if (m.zettel.visible) m.armL.rotation.x = -1.25;
    m.position.set(this.x, this.ctx.world.groundAt(this.x, this.z, m.position.y), this.z);
    m.rotation.y = this.facing;
    this.spot.x = this.x; this.spot.z = this.z;
  }
}

// ---------- Hinweise, Karte, Dorfpass ----------
function dauer(min) {
  if (min < 1) return 'gleich';
  const m = Math.round(min);
  return m < 60 ? `in ${m} Min.` : `in ${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`;
}

export default function (ctx) {
  const { feste, quests } = ctx;
  let gemeldet = {}; // 'fackelumzug:start' → Spieltag, damit jede Meldung höchstens einmal je Spieltag kommt
  try { gemeldet = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* leer */ }
  const lief = new Set(), zeichen = new Map(); // laufende Feste beim letzten Blick; Fest-Id → Zeichen auf der Karte
  let wahl = null, takt = 4, zeichne = 0;       // Ziel vom Ausrufer; Sekunden bis zum nächsten Blick auf den Kalender
  const ziel = (id) => {
    const f = feste.alle.get(id);
    if (!f?.ort) return;
    wahl = id;
    karte();
    quests.toast(`📯 Auf der Karte: ${f.name}, ${f.ort.name} (${feste.laeuft(id) ? 'läuft gerade' : `${ziffern(f.von)} Uhr, ${dauer(feste.minutenBis(id))}`})`, 6);
  };
  const figuren = RUNDEN.map((r) => { const a = new Ausrufer(ctx, r); a.ziel = ziel; return a; });

  function karte() {
    const heute = feste.heute();
    if (wahl && !heute.some((f) => f.id === wahl)) wahl = null;
    const an = new Set();
    for (const f of heute) {
      const laeuft = feste.laeuft(f.id);
      if (!f.ort || !(laeuft || f.id === wahl || feste.minutenBis(f.id) <= KARTE_VOR)) continue;
      an.add(f.id);
      let m = zeichen.get(f.id);
      if (!m) { m = { glyph: '📯' }; zeichen.set(f.id, m); quests.extraMarkers.push(m); }
      m.x = f.ort.x; m.z = f.ort.z; m.color = f.id === wahl ? '#7fe07f' : laeuft ? '#ff9d3c' : '#fff';
    }
    for (const [id, m] of zeichen) if (!an.has(id)) { zeichen.delete(id); const i = quests.extraMarkers.indexOf(m); if (i >= 0) quests.extraMarkers.splice(i, 1); }
  }

  function melden() {
    const tag = spieltag(), bald = [], jetzt = [];
    const einmal = (f, was, liste) => { const k = `${f.id}:${was}`; if (gemeldet[k] === tag) return; gemeldet[k] = tag; liste.push(f); };
    for (const f of feste.heute()) {
      if (feste.laeuft(f.id)) { if (!lief.has(f.id)) { lief.add(f.id); einmal(f, 'start', jetzt); } continue; }
      if (lief.delete(f.id) && wahl === f.id) wahl = null;
      if (feste.minutenBis(f.id) <= TOAST_VOR) einmal(f, 'bald', bald);
    }
    for (const id of lief) if (!feste.laeuft(id)) lief.delete(id); // Jahreszeit gewechselt
    if (!bald.length && !jetzt.length) return;
    try { localStorage.setItem(STORE, JSON.stringify(gemeldet)); } catch { /* voll oder gesperrt */ }
    const name = (f) => `${f.name}${f.ort?.name ? ` – Treffpunkt: ${f.ort.name}` : ''}`;
    for (const f of jetzt) quests.toast(`📯 Jetzt: ${name(f)}`, 6); // mehrere stehen zusammen in einer Meldung (quests.toast)
    for (const f of bald) { const m = Math.round(feste.minutenBis(f.id)); quests.toast(`📯 ${m > 1 ? `In ${m} Minuten` : 'Gleich'}: ${name(f)}`, 6); }
  }

  quests.passSections.push((p, el) => {
    const box = el('div', 'qdorf qfeste'), heute = feste.heute();
    box.append(el('b', null, `Heute in Bamlach – es ist ${ziffern(zeit.stunde)} Uhr`));
    if (!heute.length) box.append(el('div', 'qsmall', 'In dieser Jahreszeit steht gerade kein Fest im Kalender.'));
    for (const f of heute) {
      const an = feste.laeuft(f.id), row = el('div', 'qfest' + (an ? ' an' : '')), info = el('div');
      info.append(el('b', null, f.name), el('span', null, f.ort?.name ?? ''));
      row.append(el('time', null, `${ziffern(f.von)}–${ziffern(f.bis)}`), info, el('em', null, an ? 'läuft gerade' : dauer(feste.minutenBis(f.id))));
      box.append(row);
    }
    const oben = p.querySelector('.qlevel'); // ganz oben, vor den Vereinen
    if (oben) oben.after(box); else p.append(box);
  });

  return {
    figuren, ziel,
    setSeason() { takt = Math.min(takt, 0.5); }, // Karte und Meldungen gleich nachziehen
    update(dt, input, player) {
      for (const a of figuren) a.update(dt, player);
      if ((takt -= dt) <= 0) { takt = 1; melden(); karte(); }
      if (quests.open !== 'pass') zeichne = 0;
      else if ((zeichne += dt) > 20) { zeichne = 0; quests.renderPass(); } // Minuten im offenen Dorfpass nachführen
    },
  };
}
