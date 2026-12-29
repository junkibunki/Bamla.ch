// Arbeiten auf dem Campingplatz „Lug ins Land“ (Aufgabe 59 „Platzwart:in“, quests/platzwart.js), im Sommer.
//
// In der Welt: Vor der Rezeption (Beckenseite, neben den Bistro-Tischen) steht von 8 bis 20 Uhr Spielzeit jemand mit
// Klemmbrett und verteilt Arbeit, daneben eine Kreidetafel mit den Zeiten. Auf der Zeltwiese parkt der Aufsitzmäher, an
// der Wirtschaftsschleife stehen die Mülltonnen, um die Feuerstelle am Aussichtspunkt liegen Baumstämme. Die
// Teleskop-Überdachung des Freibads ist nachts zu und tagsüber eingefahren.
//
// Eine Schicht (E an der Rezeption) besteht aus drei Arbeiten, die einem nacheinander per Funk zugeteilt werden – am
// Morgen und am Abend ist eine dabei, die es nur dann gibt, und was in der letzten Schicht dran war, kommt zuletzt
// wieder. Was zu tun ist, steht unten im Bild, das Ziel auf der Karte. Die Arbeiten selbst: _platzarbeiten.js.
//
// Lohn (Bestand: Aufträge 5–18 € je Runde von 2–5 Minuten, Straußi-Schicht 8 € und Trinkgeld), ausgezahlt nach jeder
// Arbeit; wer eine Arbeit verpatzt, bekommt die Hälfte, wer am Kiosk oder am Becken gar nichts tut, nichts:
//   Arbeit                      Lohn   Trinkgeld      Zeit (Spielzeit)      Dauer
//   Gäste einweisen              4 €   0–2 €          8–20 Uhr              gut 1½ Minuten
//   Rasen mähen                  5 €   0–1,50 €       9–20 Uhr (−1 € je Hering)   2 Minuten
//   Kiosk-Schicht                4 €   0–4 €          10–20 Uhr             knapp 2 Minuten
//   Freibad-Aufsicht             4 €   0–1,50 €       10–18:30 Uhr          1½ Minuten
//   Freibad auf-/zumachen        4 €   0–1 €          8–9:45, 18–20 Uhr     gut 1 Minute
//   Tonnen rausstellen           3 €   –              8–20 Uhr              1 Minute
//   Verlorenes suchen            3 €   0,50–1,50 €    8–20 Uhr              1 Minute
//   Lagerfeuer                   4 €   1–2 €          18–20 Uhr             gut 1 Minute
//   ganze Schicht          rund 11–20 € in 4–6 Minuten; am Dienst des Tages 10 € dazu
//
// Laufbahn: Nach RUHE Schichten bietet die Rezeption den Dauerstellplatz C20 beim Freibad an (R, zweimal drücken) –
// ein kleines Geldziel in drei Stufen (STUFEN: 90 + 45 + 30 €). Er bleibt und trägt den eigenen Namen; im Wohnwagen
// kann man schlafen (E): nüchtern aufwachen wie im Zelt (Aufgabe 25).
//
// Abends brennt an der Feuerstelle ein Lagerfeuer (selbst angezündet gleich, sonst ab 20:45 Uhr bis Mitternacht), mit
// Camper:innen drumherum und Stockbrot (E). Im Frühling und Herbst ist die Überdachung zu und nur im Becken wird
// geschwommen, im Winter ist das Bad leer; Arbeit gibt es nur im Sommer.
//
// Spielstand: localStorage bamla.campingjob. Eine laufende Schicht geht nach dem Neuladen am selben Spieltag weiter, die
// angefangene Arbeit beginnt dabei neu. Schnittstelle für die Aufgabe: on('start' | 'ende', fn), lauf(), ziel(), stand().
import * as THREE from 'three';
import { mat, box, cyl, canvasTex, texMat } from '../bauteile.js';
import { ITEMS, euro } from '../carry.js';
import { zeit, spieltag } from '../zeit.js';
import { buildPerson } from '../person.js';
import { speechBubble } from '../schloss.js';
import { Kit, rectFit, toWorld } from '../camping.js';
import { Vehicle } from '../vehicles.js';
import { kreidetafel, lichterkette, schalter, rechteck } from '../straussi-bedienung.js';
import { platzarbeiten, MAEHER_PLATZ, MAEHER_GRUEN } from './_platzarbeiten.js';

const STORE = 'bamla.campingjob', AUF = 8, ZU = 20, JE_SCHICHT = 3;
const LOHN = { einweisen: 4, maehen: 5, kiosk: 4, aufsicht: 4, becken: 4, tonnen: 3, fund: 3, feuer: 4 };
export const RUHE = 3;
export const STUFEN = [
  { preis: 90, name: 'Dauerstellplatz mit Wohnwagen', neu: 'Stellplatz C20 beim Freibad gehört jetzt dir, dein Name steht am Schild. Im Wohnwagen kannst du schlafen (E)' },
  { preis: 45, name: 'Vorzelt', neu: 'Das Vorzelt steht, mit Tisch und zwei Stühlen davor' },
  { preis: 30, name: 'Fahne, Lichterkette und Gartenzwerg', neu: 'Jetzt sieht jeder: Hier wohnt ein:e Dauercamper:in' },
];

Object.assign(ITEMS, {
  stockbrot: { name: 'Stockbrot', icon: '🥖', hold: 'hand', eat: 'essen', build(g) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.7, 6), mat(0x7a5a3a)), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), mat(0xd09a4a));
    s.rotation.x = b.rotation.x = 1.0; s.position.set(0, 0.1, 0.2); b.position.set(0, 0.24, 0.42);
    g.add(s, b);
  } },
});

function laden() {
  const leer = { n: 0, lauf: null, letzte: [], heute: { tag: -1, fertig: [] }, stufe: 0, name: '' };
  try { return { ...leer, ...JSON.parse(localStorage.getItem(STORE)) }; } catch { return leer; }
}

export default function (ctx) {
  const { scene, world, camping, carry, quests, player, cam, vehicles } = ctx;
  if (!camping?.kiosk?.front || !camping.pool) return {};
  const s = laden(), hoerer = { start: [], ende: [] };
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* privater Modus */ } };
  const melde = (name, d) => { for (const fn of hoerer[name]) fn(d); };
  let season = ctx.jahreszeit?.key ?? 'sommer';
  const tag = () => spieltag(), stunde = () => zeit.stunde, sommer = () => season === 'sommer';
  const offen = () => sommer() && stunde() >= AUF && stunde() < ZU;
  const heute = () => (s.heute.tag === tag() ? s.heute : (s.heute = { tag: tag(), fertig: [] })); // zeitgebundene Arbeiten nur einmal am Tag
  const H = (x, z) => world.heightAt(x, z);
  const front = camping.kiosk.front, K = (lx, lz) => toWorld(front.x, front.z, front.h, lx, lz);
  const P = camping.pool, B = (lx, lz) => toWorld(P.cx, P.cz, P.h, lx, lz);

  // ---------- Rezeption: Person mit Klemmbrett, Kreidetafel ----------
  const REZ = K(3.1, 0.75), VOR = K(3.1, 1.7);
  let saat = 59;
  const wuerfel = () => ((saat = (saat * 16807) % 2147483647) / 2147483647);
  const chef = buildPerson(wuerfel, 0x2d5a2a);
  chef.position.set(REZ[0], H(...REZ), REZ[1]); chef.rotation.y = front.h;
  chef.armL.rotation.x = -1.0; chef.armR.rotation.x = -0.75;
  { const k = new THREE.Group(); box(k, 0.26, 0.34, 0.02, 0x6b4a2e, 0, 0, 0); box(k, 0.22, 0.29, 0.01, 0xf6f6f0, 0, -0.01, 0.014); box(k, 0.1, 0.03, 0.02, 0x9aa0a6, 0, 0.16, 0.015);
    k.position.set(0, -0.7, 0.12); k.rotation.x = 1.9; chef.armL.add(k); }
  const chefSagt = speechBubble(chef, 'Rezeption');
  scene.add(chef);
  const [tx, tz] = K(4.35, 0.75);
  const tafel = kreidetafel(scene, tx, H(tx, tz), tz, front.h, [
    ['Rezeption', '8–20 Uhr', '', 'Mir sueche', 'Hilf ufm Platz!', '→ frog do'], ['Rezeption', 'grad zue', '', 'offe vo', '8 bis 20 Uhr'], ['Saison', 'im Summer', '', 'bis denn –', 'bliibet gsund!']]);
  let sagT = 0;
  const sag = (t, d = 5) => { chefSagt.say(t); sagT = d; };

  // ---------- Anzeige ----------
  const hud = document.createElement('div');
  hud.id = 'platz-hud'; // Lage mit Touch-Knöpfen: style.css
  hud.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:150px;background:#1d2633d0;border-radius:8px;padding:8px 14px;font-size:14px;text-align:center;pointer-events:none;text-shadow:0 1px 2px #000a;min-width:min(320px,calc(100% - 32px));box-sizing:border-box;max-width:calc(100% - 32px)';
  hud.hidden = true;
  document.body.append(hud);
  let hudText = null;
  const zeigHud = (t) => { if (t === hudText) return; hudText = t; hud.hidden = !t; hud.textContent = t || ''; };

  // ---------- Arbeiten ----------
  const maeher = new Vehicle(scene, 'maeher', ...MAEHER_PLATZ, MAEHER_GRUEN);
  maeher.name = 'Aufsitzmäher';
  maeher.sync(0, world);
  maeher.setHome();
  vehicles.push(maeher);

  let pause = 0, selbstDach = null, dachZiel = null;
  const job = {
    ctx, lohn: LOHN, arbeit: null, spiel: null, maeher, stunde, nacht: () => zeit.nacht,
    funk: (t, d = 6) => quests.toast(`📻 Rezeption: „${t}“`, d),
    // Spiel mit ruhender Figur (einwinken, kurbeln): { start, update(dt, input), hint(), use?() }
    setSpiel(g) {
      job.spiel = g;
      if (g) { player.vel.set(0, 0); g.start(); return; }
      cam.free = null;
      player.mesh.armL.rotation.set(0, 0, 0); player.mesh.armR.rotation.set(0, 0, 0);
    },
    dachFertig(auf) { selbstDach = { tag: tag(), auf }; },
    feuerAn() { heute().feuer = true; save(); },
    // Ergebnis einer Arbeit: auszahlen, nächste zuteilen
    fertig({ gut, lohn, tipp = 0, text }) {
      const l = s.lauf, a = job.arbeit;
      if (!l || !a) return;
      const verdient = lohn && Math.max(1, Math.round((gut ? lohn : lohn / 2) * 2) / 2);
      if (a.art === 'zeit') heute().fertig.push(a.id);
      l.i++; l.lohn += verdient + tipp; if (gut) l.gut++;
      a.ende(false);
      job.arbeit = null;
      pause = 3.5;
      quests.toast(`${gut ? '✔' : '😬'} ${text}${gut ? '' : lohn ? ' – dafür gibt’s nur den halben Lohn' : ' – dafür gibt’s keinen Lohn'}`, 5);
      if (verdient + tipp) carry.earn(verdient + tipp, tipp ? `${a.name} (davon ${euro(tipp)} Trinkgeld)` : a.name);
      save();
    },
  };
  const arbeiten = platzarbeiten(job), nach = Object.fromEntries(arbeiten.map((a) => [a.id, a]));
  const geht = (a) => (a.art === 'zeit' ? a.geht(stunde()) && !heute().fertig.includes(a.id) : stunde() >= a.von && stunde() < a.bis);

  // drei Arbeiten für jetzt: eine zeitgebundene, sonst zwei lange und eine kurze; zuletzt Gemachtes kommt hinten dran
  function verteile() {
    const da = arbeiten.filter(geht), alt = (a) => s.letzte.lastIndexOf(a.id);
    const reihe = (art) => da.filter((a) => a.art === art).map((a) => [a, alt(a) + Math.random() * 1.5]).sort((p, q) => p[1] - q[1]).map(([a]) => a);
    const z = reihe('zeit').slice(0, 1), lang = reihe('lang'), kurz = reihe('kurz');
    const wahl = [...z];
    wahl.push(...lang.splice(0, z.length ? 1 : 2));
    while (wahl.length < JE_SCHICHT) { const q = kurz.length && (!z.length || !lang.length || Math.random() < 0.5) ? kurz.shift() : lang.shift(); if (!q) break; wahl.push(q); }
    const rang = (a) => (a.art === 'zeit' ? (stunde() < 13 ? -1 : 2) : Math.random()); // morgens zuerst das Bad, abends zuletzt Bad oder Feuer
    return wahl.map((a) => [a.id, rang(a)]).sort((p, q) => p[1] - q[1]).map(([id]) => id);
  }
  function starte(ids = verteile()) {
    if (s.lauf || !ids.length) return false;
    s.lauf = { tag: tag(), ids, i: 0, gut: 0, lohn: 0 };
    s.letzte = [...s.letzte, ...ids].slice(-6);
    save();
    melde('start');
    sag('Super, dass de hilfsch! Do hesch e Funkgrät – i sag dir, was z tue isch.', 6);
    pause = 1.5;
    return true;
  }
  function naechste() {
    const l = s.lauf, a = nach[l.ids[l.i]];
    if (!a) return feierabend();
    job.arbeit = a;
    a.start();
    quests.toast(`📋 Arbeit ${l.i + 1} von ${l.ids.length}: ${a.name}`, 5);
    job.funk(a.text, 8);
  }
  function feierabend() {
    const l = s.lauf, gut = l.gut * 2 > l.ids.length;
    s.lauf = null;
    if (gut) s.n++;
    save();
    zeigHud(null);
    quests.toast(`🏕️ Feierabend! ${l.gut} von ${l.ids.length} Arbeiten gut erledigt, ${euro(l.lohn)} verdient`, 7);
    job.funk(gut ? 'Des het gfätzt! Kumm ruhig wieder, z tue gits immer ebbis.' : 'Hm, des üebe mer nomol. Kumm eifach wieder!');
    if (gut && s.n === RUHE && !s.stufe) job.funk('Du ghörsch jo scho halber zum Platz! Wenn de magsch: Stellplatz C20 wär frei – frog an de Rezeption (R)', 9);
    melde('ende', { gut: l.gut, von: l.ids.length, geschafft: gut, lohn: l.lohn, n: s.n });
  }
  function abbruch(leise) {
    if (job.spiel) job.setSpiel(null);
    job.arbeit?.ende(true);
    job.arbeit = null;
    if (!s.lauf) return;
    const l = s.lauf;
    s.lauf = null;
    save();
    zeigHud(null);
    if (!leise) quests.toast('🏕️ Schicht abgebrochen – was du schon gemacht hast, ist bezahlt', 5);
    melde('ende', { gut: l.gut, von: l.ids.length, geschafft: false, abbruch: true });
  }
  // Neu geladen: am selben Spieltag geht die Schicht weiter
  if (s.lauf && (s.lauf.tag !== tag() || !Array.isArray(s.lauf.ids))) { s.lauf = null; save(); }
  let weiter = !!s.lauf;

  let frage = null; // zweimal drücken
  const zweimal = (key, text) => {
    if (frage?.key === key && performance.now() < frage.bis) { frage = null; return true; }
    frage = { key, bis: performance.now() + 5000 };
    quests.toast(text, 5);
    return false;
  };
  function baueAus() {
    const st = STUFEN[s.stufe];
    if (!st || s.n < RUHE || s.lauf) return;
    if (carry.money < st.preis) { quests.toast(`${st.name} kostet ${st.preis} € – dir fehlen noch ${euro(st.preis - carry.money)}`, 5); return; }
    if (!zweimal('stufe' + s.stufe, `${st.name} für ${st.preis} € kaufen? Nochmal R`)) return;
    carry.pay(st.preis);
    if (!s.stufe) s.name = ctx.multiplayer?.name || 'Camper:in';
    s.stufe++;
    save();
    stellplatz();
    quests.toast(`🏕️ ${st.name} (−${st.preis} €): ${st.neu}`, 9);
  }
  carry.spot({ x: VOR[0], z: VOR[1], r: 1.7, when: () => sommer(),
    hint: () => {
      if (s.lauf) return 'E: Schicht vorzeitig beenden';
      if (!offen()) return `Die Rezeption ist von ${AUF} bis ${ZU} Uhr besetzt`;
      const st = s.n >= RUHE && STUFEN[s.stufe];
      return 'E: Schicht als Platzwart:in anfangen' + (st ? ` · R: ${st.name} (${st.preis} €)` : '');
    },
    act: () => {
      if (s.lauf) { if (zweimal('ende', 'Wirklich aufhören? Nochmal E')) abbruch(); } else if (offen()) starte();
      else quests.toast(`🕗 Es ist ${zeit.text(5)} Uhr. Arbeit gibt’s wieder von ${AUF} bis ${ZU} Uhr`, 5);
    },
    alt: () => offen() && baueAus() });

  // ---------- Eigener Dauerstellplatz C20 ----------
  const C20 = (() => {
    const p = camping.camp.pitches.find((q) => q.name === 'C20'), r = rectFit(p.pts.slice(0, -1)), [cx, cz] = r.c, w = camping.nearestRoadPoint(cx, cz);
    const d = (w[0] - cx) * r.u[0] + (w[1] - cz) * r.u[1] >= 0 ? 1 : -1; // Deichsel an der langen Achse zum Weg
    return { cx, cz, h: Math.atan2(r.u[0] * d, r.u[1] * d), hl: r.hu, hw: r.hv };
  })();
  let platzGr = null, platzZu = [];
  function stellplatz() {
    platzGr?.removeFromParent();
    platzZu.forEach((f) => f(false));
    platzZu = [];
    if (!s.stufe) return;
    platzGr = new THREE.Group();
    scene.add(platzGr);
    const { cx, cz, h, hl, hw } = C20, zelt = s.stufe >= 2, q = (lx, lz) => toWorld(cx, cz, h, lx, lz);
    // derselbe Wohnwagen wie auf den anderen Plätzen (camping.js), aber mit eigenem Baukasten, Zufall und Hindernis
    const kit = new Kit(), folge = [0.6, 0.35, 0.3, 0.9, 0.9];
    const bau = Object.assign(Object.create(camping), { solid: kit, r: () => folge.shift() ?? 0.9, scene: platzGr,
      obstacle(ax, az, ah, bw, bl, hoehe, ox = 0, oz = 0) { const z = schalter(world, rechteck(...toWorld(ax, az, ah, ox, oz), ah, bw, bl), hoehe); z(true); platzZu.push(z); } });
    bau.placeCaravan(cx, cz, h, hw, hl, { awning: zelt });
    platzGr.add(kit.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    // Schild mit dem eigenen Namen an der Zufahrt
    const [sx, sz] = q(-hw + 0.5, hl - 0.4), g = new THREE.Group();
    g.position.set(sx, H(sx, sz), sz); g.rotation.y = h;
    box(g, 0.07, 1.0, 0.07, 0x5b3b22, 0, 0.5, -0.03);
    box(g, 0.95, 0.5, 0.04, 0x5b3b22, 0, 1.05, 0);
    const tex = canvasTex(256, 128, (c) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#2d5a2a'; c.textAlign = 'center'; c.font = 'bold 24px Georgia, serif'; c.fillText('Dauerstellplatz C20', 128, 40, 240); c.font = 'bold 40px Georgia, serif'; c.fillText((s.name || 'Camper:in').slice(0, 14), 128, 92, 236); });
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.44), texMat(tex)); t.position.set(0, 1.05, 0.025); g.add(t);
    platzGr.add(g);
    if (zelt) { // Tisch und Stühle vor dem Vorzelt
      const [x, z] = q(1.9, hl - 1.5), m = new THREE.Group();
      m.position.set(x, H(x, z), z); m.rotation.y = h;
      box(m, 0.8, 0.04, 0.8, 0xf2f2f2, 0, 0.72, 0); for (const a of [-0.35, 0.35]) for (const b of [-0.35, 0.35]) box(m, 0.03, 0.72, 0.03, 0x777777, a, 0.36, b);
      for (const e of [-1, 1]) { box(m, 0.46, 0.05, 0.46, 0x2f6a3a, e * 0.72, 0.44, 0); box(m, 0.05, 0.55, 0.46, 0x2f6a3a, e * 0.97, 0.72, 0); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) box(m, 0.03, 0.44, 0.03, 0x666666, e * 0.72 + a, 0.22, b); }
      platzGr.add(m);
    }
    if (s.stufe >= 3) { // Badische Fahne, Lichterkette, Gartenzwerg
      const [fx, fz] = q(-hw + 0.5, -hl + 0.8), f = new THREE.Group();
      f.position.set(fx, H(fx, fz), fz); f.rotation.y = h;
      cyl(f, 0.03, 0.035, 5.0, 0xe0e0e0, 0, 2.5, 0, 8);
      [0xffd700, 0xd00000, 0xffd700].forEach((c, i) => box(f, 0.03, 0.26, 1.2, c, 0, 4.7 - i * 0.26, 0.64));
      platzGr.add(f);
      const pk = [q(-hw + 0.5, hl - 0.4), q(0, hl - 0.2), q(hw - 0.3, hl - 0.4), q(hw - 0.3, 0)].map(([x, z]) => [x, H(x, z) + 2.35, z]);
      for (const [x, y, z] of pk) cyl(platzGr, 0.03, 0.03, 2.4, 0x5b3b22, x, y - 1.18, z, 6);
      lichterkette(platzGr, pk, { n: 7, hang: 0.3 });
      const [zx, zz] = q(-hw + 1.25, hl - 0.5), zw = new THREE.Group();
      zw.position.set(zx, H(zx, zz), zz); zw.rotation.y = h;
      cyl(zw, 0.09, 0.12, 0.24, 0x2a5aa8, 0, 0.12, 0, 10);
      const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat(0xe8b890)); kopf.position.y = 0.3; zw.add(kopf);
      const bart = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), mat(0xf4f4f0)); bart.position.set(0, 0.24, 0.05); bart.rotation.x = Math.PI; zw.add(bart);
      const hut = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 10), mat(0xd0201a)); hut.position.y = 0.43; zw.add(hut);
      platzGr.add(zw);
    }
  }
  stellplatz();
  // Schlafen: vor der Tür des Wohnwagens bzw. am Eingang des Vorzelts
  const nacht = document.createElement('div');
  Object.assign(nacht.style, { position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', transition: 'opacity 1s', display: 'grid', placeItems: 'center', color: '#fff', font: '700 42px system-ui', zIndex: '9' });
  nacht.textContent = 'Zzz …';
  document.body.append(nacht);
  let schlaf = 0;
  const BETT = toWorld(C20.cx, C20.cz, C20.h, 1.0, C20.hl - 0.9);
  carry.spot({ x: BETT[0], z: BETT[1], r: 2.3, when: () => s.stufe > 0 && schlaf <= 0 && !job.spiel, hint: () => 'E: Im eigenen Wohnwagen schlafen',
    act: () => { schlaf = 4; player.setVisible(false); nacht.style.opacity = '1'; } });

  // ---------- Stockbrot am Lagerfeuer ----------
  const [fx, fz] = nach.feuer.ort;
  let brot = null;
  carry.spot({ x: fx, z: fz, r: 3.2, when: () => sommer() && nach.feuer.gluehtGut() && job.arbeit !== nach.feuer && !carry.has('stockbrot'),
    hint: () => (brot == null ? 'E: Stockbrot über die Glut halten' : `E: Herausnehmen (${brot < 4 ? 'noch teigig' : brot < 8 ? 'goldgelb!' : brot < 12 ? 'wird dunkel …' : 'verbrannt'})`),
    act: () => {
      if (brot == null) { brot = 0; return; }
      const t = brot;
      brot = null;
      if (t < 4) quests.toast('🥖 Noch ganz teigig – nochmal übers Feuer', 3);
      else if (t < 10) carry.add('stockbrot', '🥖 Goldgelbes Stockbrot!');
      else quests.toast('🖤 Kohle am Stecken. Das nächste Mal früher herausnehmen', 3);
    } });

  // ---------- Freibad nach der Uhr ----------
  const dachSperre = schalter(world, [B(-P.hv - 0.9, -P.hu - 0.6), B(P.hv + 0.9, -P.hu - 0.6), B(P.hv + 0.9, P.hu + 1.2), B(-P.hv - 0.9, P.hu + 1.2)], 2.6);
  let betrieb = '';
  function freibad(dt) {
    const h = stunde(), so = sommer();
    let zu = !so || h < 10 || h >= ZU; // morgens öffnet das Bad spätestens um 10, abends schließt es um 20 Uhr
    if (so && selbstDach?.tag === tag()) { if (selbstDach.auf && h >= AUF && h < ZU) zu = false; if (!selbstDach.auf && h >= 17) zu = true; }
    if (so && job.arbeit === nach.aufsicht) zu = false;
    const hand = job.arbeit === nach.becken && nach.becken.dachSelbst;
    if (!hand) {
      const ziel = zu ? 1 : 0;
      if (dachZiel === null || Math.hypot(player.pos.x - P.cx, player.pos.z - P.cz) > 120) { if (camping.dach !== ziel) camping.setDach(ziel); }
      else if (camping.dach !== ziel) camping.setDach(camping.dach + Math.max(-dt / 12, Math.min(dt / 12, ziel - camping.dach)));
      dachZiel = ziel;
    }
    const becken = season !== 'winter' && (so ? h >= AUF && h < 21 : h >= 10 && h < 18), liegen = so && h >= 9 && h < 20.5;
    const key = `${becken}${liegen}${camping.dach > 0.35}`;
    if (key === betrieb) return;
    betrieb = key;
    camping.setBetrieb({ becken, liegen });
    dachSperre(camping.dach > 0.35);
    if (so && !liegen) nach.becken.raeume();
  }

  // Spiel mit ruhender Figur in sport.js einhängen (main.js: E, Hinweise, Figur steht still)
  ctx.sport.games.push({
    get busy() { return !!job.spiel || schlaf > 0; },
    hint: () => job.spiel?.hint() ?? '',
    use() { if (!job.spiel) return schlaf > 0; job.spiel.use?.(); return true; },
    update(dt, input) { job.spiel?.update(dt, input); },
  });

  quests.passSections.push((p, el) => {
    if (!s.n) return;
    const st = STUFEN[s.stufe];
    p.append(el('div', 'qlevel', `🏕️ Campingplatz: ${s.n} ${s.n === 1 ? 'Schicht' : 'Schichten'} als Platzwart:in${s.stufe ? ' · Dauerstellplatz C20' : ''}${s.n < RUHE ? ` · nach ${RUHE} Schichten gibt’s einen eigenen Stellplatz` : st ? ` · als Nächstes: ${st.name} (${st.preis} €, an der Rezeption)` : ''}`));
  });

  function setSeason(key) {
    season = key;
    if (!sommer() && (s.lauf || job.arbeit)) { abbruch(true); quests.toast('🏕️ Die Saison auf dem Campingplatz ist vorbei, deine Schicht auch', 5); }
    for (const a of arbeiten) if (!sommer()) a.ende(true);
    job.feuerplatz.visible = sommer();
    betrieb = '';
    dachZiel = null; // gleich umstellen
    const i = vehicles.indexOf(maeher);
    if (sommer() && i < 0) vehicles.push(maeher); else if (!sommer() && i >= 0 && player.car !== maeher) vehicles.splice(i, 1);
    maeher.mesh.visible = vehicles.includes(maeher);
  }

  return {
    setSeason,
    update(dt) {
      const auf = offen();
      chef.visible = auf || (sommer() && !!s.lauf);
      tafel.setze(!sommer() ? 2 : auf ? 0 : 1);
      if (sagT > 0 && (sagT -= dt) <= 0) chefSagt.sprite.visible = false;
      if (!chef.visible) chefSagt.sprite.visible = false;
      else if (!s.lauf && auf) {
        const nahe = Math.hypot(player.pos.x - REZ[0], player.pos.z - REZ[1]) < 7;
        if (nahe && !chef.nah) sag('Sali! Hesch Ziit? Mir chönnte Hilf bruuche ufm Platz.');
        chef.nah = nahe;
      }
      if (weiter && sommer()) { weiter = false; quests.toast('🏕️ Deine Schicht auf dem Campingplatz geht weiter', 5); pause = 2; melde('start'); }
      if (s.lauf && !job.arbeit && (pause -= dt) <= 0) naechste();
      job.arbeit?.update(dt);
      for (const a of arbeiten) a.immer?.(dt);
      if (sommer()) nach.feuer.brenne(dt, stunde() >= 20.75 || (!!heute().feuer && stunde() >= 17)); else nach.feuer.brenne(1, false);
      if (stunde() < 17 && job.arbeit !== nach.feuer) nach.feuer.loesche();
      if (brot != null) { brot += dt; if (Math.hypot(player.pos.x - fx, player.pos.z - fz) > 4) brot = null; }
      freibad(dt);
      if (schlaf > 0 && (schlaf -= dt) <= 0) {
        player.setVisible(true);
        nacht.style.opacity = '0';
        ctx.drunk.left = 0;
        quests.toast('☀️ Ausgeschlafen! Im eigenen Wohnwagen schläft es sich am besten', 4);
        quests.emit('ausgeschlafen');
      }
      const a = job.arbeit;
      if (!s.lauf) zeigHud(null);
      else {
        const fern = Math.hypot(player.pos.x - front.x, player.pos.z - front.z) > 420; // wer den Platz verlässt, sieht die Schicht nicht mehr
        zeigHud(fern ? null : a ? a.hud() : '📻 Funkgerät: gleich geht’s weiter …');
      }
    },
    on: (name, fn) => hoerer[name].push(fn),
    lauf: () => s.lauf, offen, stand: () => ({ ...s }),
    ziel: () => (s.lauf ? job.arbeit?.ziel() ?? null : [...VOR, 'Rezeption „Lug ins Land“']),
    starte, abbruch, job, arbeiten: nach, stellplatz: C20, rezeption: VOR, bett: BETT,
  };
}
