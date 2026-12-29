// Bamlacher Fasnacht, der Umzug (nur im Winter): Die Bohnewaggis – so heißt die Narrenzunft der „Bohnesäck“, ihre
// Larven sind Basler Waggis mit riesiger Nase, Strohperücke, blauer Bluse, weißer Hose und rotem Halstuch – ziehen mit
// der Gugge durchs Dorf. Fest im Kalender (feste.js): Aufstellung ab 13:30 Uhr auf dem Brückleweg vor der Halle,
// Abmarsch 14:11 Uhr. Strecke durch die Ortsmitte: Brückleweg – über die Alte Weinstraße – Kirchstraße am Storchen
// und am alten Rathaus vorbei bis zum Platz vor der Kirche (Ständchen am Storchen und an der Kirche), dort wenden und
// denselben Weg zurück zur Halle, wo das Narrentreiben weitergeht, bis das Fest endet. Der Zug läuft für alle, auch
// ohne Aufgabe; am Straßenrand stehen so lange Zuschauer:innen. Die Wimpelketten hängen den ganzen Winter.
// Mitlaufen (Aufgabe quests/bohnewaggis.js): am Leiterwägeli am Ende des Zugs die Larve anziehen (E, auch unterwegs),
// dann mit R Räppli werfen – wer in Wurfrichtung am Straßenrand steht, wird eingeseift und lacht oder schimpft – und
// mit E Kindern eine Orange schenken. Räpplisack und Orangen sind irgendwann leer: am Wägeli nachfüllen.
// Verkehr: Autos, Traktoren und Räder halten vor dem Zug und fahren hinter ihm im Schritt her (Vehicle.obstacles
// bekommt den Zug als Hindernis), der Bus wartet an der Alten Weinstraße, der Ausrufer tritt an den Rand und schaut zu.
// Jeder Client rechnet den Zug selbst; alle starten zur selben Spielzeit, wer später dazukommt, schätzt den Stand.
// Schnittstelle (ctx.braeuche.get('fasnacht')): da, phase ('aufstellung' | 'zug' | 'treiben'), alsWaggis, kopf(),
// wagen(), anziehen(), stand; Ereignisse quests.emit('raeppli' | 'orange' | 'waggis').
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OUTFITS, dressPerson } from '../person.js';
import { HORNS, audio } from '../hupe.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';
import { ROAD_STYLE } from '../world.js';
import { Vehicle } from '../vehicles.js';
import { zeit, TAG_MS } from '../zeit.js';
import { ziffern } from '../uhrzeit.js';
import { Menge, Raeppli, Blasen, rng, zuschauer, waggis, waggisKopf, guggemusiker } from './_fasnacht-figuren.js';
import { Gugge, stueck, ACHTEL } from './_gugge-musik.js';
import { ZEIT, AUSRUF, LACHEN, SCHIMPFEN, SCHON, DANKE, BETTELN, ZURUFE, WARTEN, WAGGIS_RUFE, ZUGMEISTER } from './_fasnacht-texte.js';

const TEMPO = 1.35, SPUR = 1.25;        // Schritttempo (m/s); der Zug läuft rechts der Straßenmitte
const SACK = 8, ORANGEN = 5;            // eine Füllung am Wägeli
const WURF = 6, WINKEL = 0.8;           // Reichweite und halber Öffnungswinkel eines Räppli-Wurfs
// Mitte der Fahrbahn: Brückleweg ab 30 m westlich der Halle, Kirchstraße bis vor die Kirche
const HIN = [[-234, -99.2], [-205, -82], [-173, -69], [-133, -59], [-123, -56], [-102, -48], [-83, -41], [-76.6, -38.4], [-75.2, -28], [-76, -2], [-74, 26], [-73, 33], [-72.4, 44]];
const WENDE = [[-72.2, 47.6], [-73.3, 50.2], [-75.2, 48], [-74.6, 44]]; // enge Schleife auf der Kirchstraße
const HALT = { storchen: [-81, -40.2], kirche: [-72.4, 43.5] };
const PAUSE = { storchen: 32, kirche: 55 };
export const TREFF = { x: -209.5, z: -86.6, name: 'Halle Bamlach' };

const mod24 = (h) => ((h % 24) + 24) % 24;
// echte Sekunden, seit die Spielzeit h war (zeit.dauerBis kennt den Lauf der Uhr; sonst geschätzt)
export function sekundenSeit(h, jeStunde) {
  const d = mod24((zeit.echt ?? zeit.stunde) - h);
  if (zeit.dauerBis && zeit.festgehalten == null && (zeit.tempo ?? 1) === 1) { // nicht bei angehaltener oder geraffter Uhr
    const ms = TAG_MS - zeit.dauerBis(h);
    if (ms >= 0 && ms < TAG_MS && ms / 1000 < d * 1500 + 90) return ms / 1000;
  }
  return d * jeStunde;
}

// ---------- Kleidung und Hupe (Belohnung der Aufgabe, belohnungen.js) ----------
const PIV = { body: [0, 0, 0], head: [0, 1.85, 0] };
OUTFITS.waggis = { name: 'Waggis-Larve', shirt: 0x2456b8, pants: 0xf2f2ee, noHair: true, build(g) {
  // Larve der Bohnewaggis: lange Nase, Grinsen, Strohperücke, rotes Halstuch, Räpplisack; Bluse blau, Hose weiß
  const teile = [...waggisKopf(), ['body', 0.34, 0.4, 0.18, -0.3, 0.98, 0.12, 0xb48a56], ['body', 0.06, 0.75, 0.37, -0.02, 1.32, 0, 0x8a6a3c]];
  for (const [p, w, h, d, x, y, z, c] of teile) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c }));
    m.position.set(x + PIV[p][0], y + PIV[p][1], z + PIV[p][2]);
    m.castShadow = true;
    g.add(m);
  }
} };
OUTFIT_FROM.waggis = { quest: 'bohnewaggis' };
HORNS.raetsche = { name: 'Fasnachts-Rätsche', play(t, v) { // Holzrätsche: schnelle, trockene Schläge, erst langsam, dann rasend
  const ac = audio(), out = ac.createGain();
  out.gain.value = 0.4;
  out.connect(ac.destination);
  let ti = t;
  for (let i = 0; i < 22; i++) {
    const o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = 180 + (i % 3) * 40;
    bp.type = 'bandpass'; bp.frequency.value = 2300 + (i % 2) * 500; bp.Q.value = 2;
    g.gain.setValueAtTime(0.7 * v, ti); g.gain.exponentialRampToValueAtTime(0.001, ti + 0.03);
    o.connect(bp).connect(g).connect(out);
    o.start(ti); o.stop(ti + 0.04);
    ti += Math.max(0.028, 0.085 - i * 0.004);
  }
  setTimeout(() => out.disconnect(), 2500);
} };
HORN_FROM.raetsche = { quest: 'bohnewaggis' };

// ---------- Strecke ----------
// Ecken abrunden (Chaikin), dann dicht abtasten: pfad = [x, z, Länge bis hier]
function glatt(pts, n = 3) {
  for (let k = 0; k < n; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      if (Math.hypot(bx - ax, bz - az) < 2.5) { if (i) out.push(pts[i]); continue; } // kurze Stücke nicht weiter teilen
      const c = Math.min(0.25, 2.2 / Math.hypot(bx - ax, bz - az));
      if (i) out.push([ax + (bx - ax) * c, az + (bz - az) * c]);
      if (i < pts.length - 2) out.push([bx - (bx - ax) * c, bz - (bz - az) * c]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}
function strecke() {
  const roh = glatt([...HIN, ...WENDE, ...HIN.slice(0, -1).reverse(), [-240.5, -103]]);
  const pfad = [];
  let L = 0;
  roh.forEach((p, i) => { if (i) L += Math.hypot(p[0] - roh[i - 1][0], p[1] - roh[i - 1][1]); pfad.push([p[0], p[1], L]); });
  return pfad;
}

export default function (ctx) {
  const { scene, world, carry, quests, player, feste } = ctx;
  const pfad = strecke(), LEN = pfad[pfad.length - 1][2];
  const W = ROAD_STYLE.residential.w;
  let merk = 0; // letzter Abschnitt (die Abfragen liegen meist nah beieinander)
  // Ort auf der Strecke bei Lauflänge s, quer nach rechts versetzt: [x, z, Richtung]
  const ort = (s, quer = 0) => {
    s = Math.max(0, Math.min(LEN - 0.001, s));
    let i = merk;
    if (!(pfad[i][2] <= s && pfad[i + 1][2] > s)) { let a = 0, b = pfad.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (pfad[m][2] <= s) a = m; else b = m - 1; } i = merk = a; }
    const p = pfad[i], q = pfad[i + 1], l = q[2] - p[2] || 1, k = (s - p[2]) / l, ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
    return [p[0] + (q[0] - p[0]) * k - uz * quer, p[1] + (q[1] - p[1]) * k + ux * quer, Math.atan2(ux, uz)];
  };
  const naechst = (x, z, von = 0, bis = LEN) => { let best = 0, bd = Infinity; for (const p of pfad) { if (p[2] < von || p[2] > bis) continue; const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = p[2]; } } return best; };
  const S_WENDE = naechst(...WENDE[1]);
  const S_START = 30, S_STORCHEN = naechst(...HALT.storchen, 0, S_WENDE), S_KIRCHE = naechst(...HALT.kirche, 0, S_WENDE), S_ZIEL = LEN - 2;
  // Fahrplan: [Sekunden ab Abmarsch, Lauflänge des Zugkopfs]
  const plan = [[0, S_START]];
  for (const [s, pause] of [[S_STORCHEN, PAUSE.storchen], [S_KIRCHE, PAUSE.kirche], [S_ZIEL, 0]]) {
    const [t0, s0] = plan[plan.length - 1];
    plan.push([t0 + (s - s0) / TEMPO, s]);
    if (pause) plan.push([t0 + (s - s0) / TEMPO + pause, s]);
  }
  const DAUER = plan[plan.length - 1][0];
  const kopfBei = (T) => { // → [Lauflänge, steht?]
    if (T <= 0) return [S_START, true];
    for (let i = 1; i < plan.length; i++) if (T < plan[i][0]) { const [t0, s0] = plan[i - 1], [t1, s1] = plan[i]; return [s0 + ((s1 - s0) * (T - t0)) / (t1 - t0), s1 === s0]; }
    return [S_ZIEL, true];
  };

  const g = new THREE.Group();
  scene.add(g);
  const H = (x, z) => world.groundAt(x, z);
  const r = rng(1411);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- Wimpelketten (den ganzen Winter) ----------
  const deko = new THREE.Group();
  scene.add(deko);
  {
    const geos = [], farbe = new THREE.Color(), BUNT = [0xd8301e, 0xf2c21a, 0x2f8fd8, 0x3aa84a, 0xe8609a, 0xf08a24];
    const faerb = (geo, hex) => { farbe.setHex(hex); const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([farbe.r, farbe.g, farbe.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
    let k = 0;
    for (let s = S_START - 14; s < S_WENDE - 6; s += 27) {
      let a, b, ok = false;
      for (let v = 0; v < 6 && !ok; v++) { a = ort(s + v * 2.5, W / 2 + 1.0); b = ort(s + v * 2.5, -W / 2 - 1.0); ok = !world.collide(a[0], a[1], 0.3) && !world.collide(b[0], b[1], 0.3); }
      if (!ok) continue;
      const ya = H(a[0], a[1]), yb = H(b[0], b[1]), top = Math.max(ya, yb) + 5.4;
      for (const [p, y] of [[a, ya], [b, yb]]) geos.push(faerb(new THREE.BoxGeometry(0.09, top - y + 0.1, 0.09).translate(p[0], (top + y) / 2, p[1]), 0x8a8f96));
      const n = 15, ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = top - 0.05 - Math.sin(t * Math.PI) * 0.55;
        if (i < n) { const t2 = (i + 1) / n, y2 = top - 0.05 - Math.sin(t2 * Math.PI) * 0.55, l = Math.hypot(b[0] - a[0], b[1] - a[1]) / n;
          geos.push(faerb(new THREE.BoxGeometry(0.02, 0.02, Math.hypot(l, y2 - y) + 0.02).rotateX(-Math.atan2(y2 - y, l)).rotateY(ry).translate(x + (b[0] - a[0]) / n / 2, (y + y2) / 2, z + (b[1] - a[1]) / n / 2), 0x555a60)); }
        if (i === 0 || i === n) continue;
        const w = new THREE.BufferGeometry();
        w.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3));
        w.computeVertexNormals();
        geos.push(faerb(w.rotateY(ry + Math.PI / 2).translate(x, y - 0.02, z), BUNT[(i + k) % BUNT.length]));
      }
      k++;
    }
    if (geos.length) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      m.userData.noSeason = true;
      const mesh = new THREE.Mesh(mergeGeometries(geos), m);
      mesh.castShadow = true;
      deko.add(mesh);
    }
  }

  // ---------- Zuschauer:innen am Straßenrand ----------
  const menge = new Menge(g, 2400, 0.14);
  const blasen = new Blasen(g, 6);
  const raeppli = new Raeppli(g);
  // liegt (x, z) auf einer Fahrbahn? (Einmündungen frei lassen)
  const nah = world.data.roads.filter((rd) => ROAD_STYLE[rd.type]?.drive && rd.pts.some(([x, z]) => Math.hypot(x + 150, z + 30) < 260));
  const aufFahrbahn = (x, z) => nah.some((rd) => { const w = (rd.width ?? ROAD_STYLE[rd.type].w) / 2 + 0.3; for (let i = 1; i < rd.pts.length; i++) { const [ax, az] = rd.pts[i - 1], [bx, bz] = rd.pts[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w) return true; } return false; });
  // Grüppchen an beiden Rändern, wo Platz ist (nicht in Einfahrten, vor Mauern notfalls dichter an der Fahrbahn);
  // gleichmäßig über die Strecke ausgedünnt, damit auch an der Kirche noch welche stehen
  const leute = [], plaetze = [];
  for (let s = 5; s < S_WENDE + 3; s += 2.6 + r() * 3.4) for (const seite of [-1, 1]) {
    if (r() < 0.3) continue;
    const n = 1 + Math.floor(r() * 2.6), gruppe = [];
    for (let k = 0; k < n; k++) {
      const kind = r() < 0.3, sk = s + k * 0.75 + (r() - 0.5) * 0.2, weit = r();
      for (const ab of [(kind ? 0.75 : 1.05) + weit * 1.1, 0.7, 0.45]) {
        const [x, z, ri] = ort(sk, seite * (W / 2 + ab));
        if (world.collide(x, z, 0.4) || aufFahrbahn(x, z) || plaetze.some((g) => g.some((l) => Math.hypot(l.x - x, l.z - z) < 0.62)) || gruppe.some((l) => Math.hypot(l.x - x, l.z - z) < 0.62)) continue;
        gruppe.push({ x, z, kind, s: sk, ry: ri + (seite > 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.5 }); // Blick zur Straße
        break;
      }
    }
    if (gruppe.length) plaetze.push(gruppe);
  }
  for (let anzahl = plaetze.flat().length; anzahl > 58;) { const [weg] = plaetze.splice(Math.floor(r() * plaetze.length), 1); anzahl -= weg.length; }
  for (const l of plaetze.flat()) {
    const p = menge.add(zuschauer(r, l.kind), l.x, H(l.x, l.z), l.z, l.ry);
    leute.push({ ...l, p, voll: false, orange: false, t: 0, art: '', ph: r() * 6, name: l.kind ? 'Kind' : '' });
  }

  // ---------- Der Zug: Tambourmajor, Gugge, Waggis, Leiterwägeli ----------
  const zug = [];
  const mit = (def, hinten, quer, rolle) => { const p = menge.add(def); zug.push({ p, hinten, quer, rolle, ph: r() * 6, wurf: 3 + r() * 6, arm: 0, x: 0, z: 0 }); };
  mit(guggemusiker(r, 'major', 0), 0, 0, 'major');
  ['trompete', 'trompete', 'posaune', 'sousaphon', 'trommel', 'becken', 'trommel', 'pauke'].forEach((art, i) => mit(guggemusiker(r, art, i + 1), 2.4 + Math.floor(i / 2) * 2.0, i % 2 ? 0.62 : -0.62, art));
  for (let i = 0; i < 10; i++) mit(waggis(r), 12.6 + Math.floor(i / 2) * 2.4 + (r() - 0.5) * 0.5, i % 2 ? 0.7 : -0.7, 'waggis');
  mit(waggis(r), 25.6, 0, 'meister');
  const ZUGLAENGE = 27.6;
  // Leiterwägeli mit Orangenkiste, Räpplisäcken und einer Larve zum Anziehen
  const wagen = new THREE.Group();
  {
    const lam = (c) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.userData.noSeason = true; return m; };
    const holz = lam(0x9a6a3a), dunkel = lam(0x4a3a2a), put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; wagen.add(o); return o; };
    put(new THREE.BoxGeometry(0.7, 0.06, 1.25), holz, 0, 0.36, 0);
    for (const x of [-0.36, 0.36]) for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.03, 0.05, 1.3), holz, x * (1 + k * 0.12), 0.46 + k * 0.13, 0);
    for (const x of [-0.4, 0.4]) for (const z of [-0.6, 0, 0.6]) put(new THREE.BoxGeometry(0.03, 0.42, 0.03), holz, x * 1.1, 0.56, z);
    for (const x of [-0.4, 0.4]) for (const z of [-0.42, 0.42]) put(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12).rotateZ(Math.PI / 2), dunkel, x, 0.2, z);
    put(new THREE.BoxGeometry(0.04, 0.04, 1.0), holz, 0, 0.42, 1.05).rotation.x = -0.35; // Deichsel
    put(new THREE.BoxGeometry(0.5, 0.22, 0.4), lam(0x3d6a8a), 0, 0.5, 0.33);              // Orangenkiste
    const or = lam(0xf08a1a);
    for (let i = 0; i < 9; i++) put(new THREE.SphereGeometry(0.075, 8, 6), or, -0.15 + (i % 3) * 0.15, 0.64 + (i % 2) * 0.03, 0.22 + Math.floor(i / 3) * 0.11);
    for (const [x, z] of [[-0.14, -0.3], [0.15, -0.22]]) put(new THREE.BoxGeometry(0.3, 0.42, 0.26), lam(0xb48a56), x, 0.6, z); // Räpplisäcke
    for (const [p, w, h, d, x, y, z, c] of waggisKopf(0xe8601a).filter((t) => t[0] === 'head')) put(new THREE.BoxGeometry(w * 0.9, h * 0.9, d * 0.9), lam(c), x * 0.9, 1.02 + y * 0.9, -0.52 + z * 0.9 * -1).userData.p = p; // Larve am Stecken, schaut nach hinten
    put(new THREE.BoxGeometry(0.04, 0.6, 0.04), holz, 0, 0.66, -0.52);
  }
  g.add(wagen);
  const wagenSpot = carry.spot({ x: 0, z: 0, r: 2.6, when: () => da && !player.car,
    hint: () => (alsWaggis ? (stand.sack < SACK || stand.orangen < ORANGEN ? 'E: Räppli und Orangen nachfüllen · ' : '') + 'R: Larve ablegen' : 'E: Als Waggis verkleiden'),
    act: () => (alsWaggis ? fuellen() : anziehen()), alt: () => { if (alsWaggis) ablegen(true); } });

  // ---------- Zustand ----------
  let on = false, da = false, T = null, phase = 'aus', nachlauf = 0, takt = 0, musikT = 0, plaudern = 4, hold = 0;
  let alsWaggis = false, wurfT = 0, armT = 0, weitweg = 0;
  const stand = { sack: 0, orangen: 0, raeppli: 0, verschenkt: 0 }; // dieser Umzug
  const gugge = new Gugge(), marsch = stueck(['A', 'A', 'B', 'A'], 3), staendchen = stueck(['B', 'A', 'B'], 5);
  const sperre = []; // Stützpunkte des Zugs für den Verkehr: [x, z]
  const kopf = () => ort(kopfBei(T ?? 0)[0], SPUR);
  const hud = document.createElement('div');
  hud.id = 'fasnacht-hud';
  hud.style.cssText = 'position:fixed;bottom:92px;left:50%;transform:translateX(-50%);background:rgba(29,38,51,.86);color:#fff;padding:6px 14px;border-radius:10px;font:600 14px system-ui,sans-serif;pointer-events:none;z-index:6;white-space:nowrap';
  hud.hidden = true;
  document.body.append(hud);
  let hudText = '';
  const zeigHud = () => {
    const t = alsWaggis && da ? `🎭 Räppli ${stand.sack} · 🍊 ${stand.orangen} · eingeseift ${stand.raeppli} · verschenkt ${stand.verschenkt}${phase === 'aufstellung' ? ` · Abmarsch ${ziffern(ZEIT.abmarsch)} Uhr` : ''}` : '';
    if (t !== hudText) { hudText = t; hud.textContent = t; hud.hidden = !t; }
  };

  function fuellen() {
    if (stand.sack >= SACK && stand.orangen >= ORANGEN) return;
    stand.sack = SACK; stand.orangen = ORANGEN;
    quests.toast('🎭 Räpplisack voll, fünf Orangen eingesteckt');
    sag('meister', pick(['Do, nimm! Aber nit alles uf eimol.', 'Für d Chinder d Orange, für d Große d Räppli!']));
  }
  function anziehen() {
    alsWaggis = true;
    dressPerson(player.mesh, 'waggis');
    stand.sack = SACK; stand.orangen = ORANGEN;
    quests.toast(phase === 'aufstellung' ? `🎭 Jetzt bist du ein Waggis! Abmarsch ist um ${ziffern(ZEIT.abmarsch)} Uhr – dann R: Räppli werfen, E: Kindern eine Orange schenken`
      : '🎭 Jetzt bist du ein Waggis! R: Räppli auf die Zuschauer:innen werfen, E: Kindern eine Orange schenken', 7);
    sag('meister', 'So gfallsch mer! Narri!');
    quests.emit('waggis', { an: true });
  }
  function ablegen(sagen) {
    if (!alsWaggis) return;
    alsWaggis = false;
    const bel = quests.belohnungen, eigen = bel?.has(OUTFIT_FROM[quests.state.outfit]) ? quests.state.outfit : '';
    if (player.mesh.outfitId === 'waggis') dressPerson(player.mesh, eigen);
    bel?.syncLook();
    if (sagen) quests.toast('🎭 Larve abgelegt');
    quests.emit('waggis', { an: false });
  }
  const meister = () => zug[zug.length - 1];
  function sag(wer, text, secs = 4) {
    const z = wer === 'meister' ? meister() : wer;
    blasen.say(z, z.x ?? z.p.x, z.p.y + 2.45 * z.p.s + 0.3, z.z ?? z.p.z, wer === 'meister' ? 'Zugmeister:in' : z.name || '', text, secs);
  }

  // Zuschauer:in bekommt Räppli ab bzw. eine Orange
  function treffer(l, neu) {
    l.t = 2.6;
    if (!neu) { l.art = 'schimpf'; sag(l, pick(SCHON), 3); return; }
    l.voll = true;
    menge.zeig(l.p, 'raeppli');
    l.art = l.kind || Math.random() < 0.62 ? 'lach' : 'schimpf';
    sag(l, pick(l.art === 'lach' ? LACHEN : SCHIMPFEN), 3.4);
  }
  function werfen() {
    if (wurfT > 0) return;
    if (stand.sack <= 0) { quests.toast('Der Räpplisack ist leer – am Leiterwägeli am Ende des Zugs gibt es Nachschub'); wurfT = 1; return; }
    wurfT = 0.55; armT = 0.4; stand.sack--;
    const f = player.facing, fx = Math.sin(f), fz = Math.cos(f), px = player.pos.x, pz = player.pos.z, y = player.groundY + player.pos.y;
    raeppli.wurf(px + fx * 0.5, y + 1.6, pz + fz * 0.5, fx * 5.5, 2.4, fz * 5.5, 2.4, y, 90);
    const opfer = leute.map((l) => ({ l, dx: l.x - px, dz: l.z - pz })).map((o) => ({ ...o, d: Math.hypot(o.dx, o.dz) }))
      .filter((o) => o.d < WURF && (o.d < 1.6 || Math.acos(Math.max(-1, Math.min(1, (o.dx * fx + o.dz * fz) / o.d))) < WINKEL)).sort((a, b) => a.d - b.d).slice(0, 4);
    let neu = 0;
    for (const { l } of opfer) { const n = !l.voll; treffer(l, n); if (n && phase !== 'aufstellung') neu++; }
    if (opfer.length && phase === 'aufstellung') quests.toast(`Der Zug steht noch – gezählt wird ab dem Abmarsch um ${ziffern(ZEIT.abmarsch)} Uhr`);
    if (neu) { stand.raeppli += neu; quests.emit('raeppli', { n: neu, gesamt: stand.raeppli }); }
  }
  const kindNah = () => { let best = null, bd = 2.5; for (const l of leute) { if (!l.kind || l.orange) continue; const d = Math.hypot(l.x - player.pos.x, l.z - player.pos.z); if (d < bd) { bd = d; best = l; } } return best; };
  function schenken(l) {
    stand.orangen--;
    l.orange = true; l.t = 3; l.art = 'lach';
    menge.zeig(l.p, 'orange');
    sag(l, pick(DANKE), 3.2);
    armT = 0.3;
    if (phase !== 'aufstellung') { stand.verschenkt++; quests.emit('orange', { gesamt: stand.verschenkt }); }
  }
  // E-Taste: Orangen (läuft über sport.js, damit E nicht zugleich ins nächste Auto steigt)
  ctx.sport.games.push({
    busy: false,
    hint(pl) {
      if (!da || !alsWaggis || pl.car) return '';
      const k = kindNah(), teile = [];
      if (k) teile.push(stand.orangen > 0 ? 'E: Orange schenken' : 'Keine Orangen mehr – am Wägeli gibt es neue');
      teile.push(stand.sack > 0 ? 'R: Räppli werfen' : 'R: Räppli werfen (Sack leer – nachfüllen am Wägeli)');
      return teile.join(' · ');
    },
    use(pl) { if (!this.hint(pl)) return false; const k = kindNah(); if (k && stand.orangen > 0) schenken(k); return true; },
    update() {},
  });

  // ---------- Verkehr: der Zug ist ein Hindernis ----------
  const ZUG = { npc: {} };
  ZUG.npc.blocker = ZUG; // steht nicht zum Überholen an
  const hinderlich = (x, z, fx, fz, halfLen) => { // → Abstand, in dem ein stehendes Hindernis vor dem Fahrzeug liegt, oder null
    let bd = Infinity, bx = 0, bz = 0;
    for (const [sx, sz] of sperre) { const d = (sx - x) ** 2 + (sz - z) ** 2; if (d < bd) { bd = d; bx = sx; bz = sz; } }
    if (bd > 30 * 30) return null;
    const d = Math.sqrt(bd), vor = (bx - x) * fx + (bz - z) * fz;
    if (vor < -halfLen - 1.5) return null;                       // der Zug ist hinter dem Fahrzeug: weiterfahren
    if (d < 7.5 + halfLen) return halfLen + 1.2;                 // neben dem Zug: stehen bleiben, bis er vorbei ist
    return vor > d * 0.25 ? Math.max(halfLen + 1.5, vor - 8.5) : null; // auf den Zug zu: davor anhalten bzw. hinterherzuckeln
  };
  const obstacles0 = Vehicle.prototype.obstacles;
  Vehicle.prototype.obstacles = function (vehicles, pl) {
    const list = obstacles0.call(this, vehicles, pl);
    if (!sperre.length || !this.npc) return list;
    const a = hinderlich(this.x, this.z, this.fx, this.fz, this.k.halfLen);
    if (a != null) {
      list.push({ o: ZUG, x: this.x + this.fx * a, z: this.z + this.fz * a, hw: 3, hl: 0.3, h: this.heading, v: 0 });
      this.npc.wait = 0; // nicht nach 10 s „durch“ den Zug hindurch
    }
    return list;
  };
  const bus = ctx.bus, traffic0 = bus?.traffic;
  if (traffic0) bus.traffic = function (vehicles, pl) {
    const list = traffic0.call(this, vehicles, pl), t = this.trip;
    if (!sperre.length || !t?.route) return list;
    for (const [x, z] of sperre) {
      if (Math.abs(x - this.car.x) > 80 || Math.abs(z - this.car.z) > 80) continue;
      const q = t.route.locate(x, z, t.s - 4, t.s + 60);
      if (q && Math.abs(q.off) < 6 && q.s - t.s > 0) { list.push({ o: ZUG, d: Math.max(5, q.s - t.s - 6), off: this.lane, hl: 1, hw: 3, v: 0, foot: true }); t.blockT = 0; }
    }
    return list;
  };

  // ---------- Jeden Frame ----------
  function schluss() { // Fest vorbei oder Jahreszeit gewechselt
    da = false; T = null; phase = 'aus';
    menge.visible = false; wagen.visible = false; raeppli.pts.visible = false;
    raeppli.leeren(); blasen.still(); gugge.stop(); sperre.length = 0;
    ablegen(false);
    zeigHud();
  }
  function beginn() { // neuer Umzug: alle wieder sauber, Kinder ohne Orange
    da = true; T = null; nachlauf = 0;
    menge.visible = true; wagen.visible = true; raeppli.pts.visible = true;
    Object.assign(stand, { raeppli: 0, verschenkt: 0 });
    for (const l of leute) { l.voll = l.orange = false; l.t = 0; l.p.zeig.raeppli = l.p.zeig.orange = false; menge.ruhe(l.p); menge.set(l.p); }
  }
  schluss();

  function update(dt, input, pl) {
    deko.visible = on;
    const laeuft = on && feste.laeuft('bohnewaggis');
    if (!da) { if (!laeuft) return; beginn(); }
    // Spielzeit → Stand des Zugs
    const vor = mod24(zeit.stunde - ZEIT.abmarsch) > 12; // noch vor dem Abmarsch
    if (laeuft && vor) T = null;
    else if (T == null) T = laeuft ? Math.max(0, sekundenSeit(ZEIT.abmarsch, 600)) : DAUER + 1;
    else T += dt;
    phase = T == null ? 'aufstellung' : T < DAUER ? 'zug' : 'treiben';
    if (!laeuft && phase === 'treiben' && (nachlauf += dt) > 25) return schluss(); // nach dem Fest: Zug kommt noch an, dann ist Schluss
    if (!on) return schluss();
    const [sk, steht] = kopfBei(T ?? 0), [kx, kz] = ort(sk, SPUR);
    const fern = Math.hypot(pl.pos.x - kx, pl.pos.z - kz) > 320 && Math.hypot(pl.pos.x + 140, pl.pos.z + 30) > 320;
    takt += dt;
    // Musik: im Zug der Marsch, beim Ständchen und beim Narrentreiben das Ständchen (mit Pausen)
    const spielt = phase === 'zug' || (phase === 'treiben' && (T - DAUER) % 75 < 48);
    const stk = phase === 'zug' && !steht ? marsch : staendchen;
    if (spielt && gugge.stk !== stk) { gugge.spiel(stk); musikT = 0; }
    if (spielt) {
      musikT = (musikT + dt) % stk.length;
      const [gx, gz] = ort(sk - 5, SPUR), d = Math.hypot(pl.pos.x - gx, pl.pos.z - gz);
      gugge.update(musikT, d < 110 ? (1 - d / 110) ** 1.6 : 0);
    } else if (gugge.stk) gugge.stop();
    if (fern) { sperre.length = 0; return; }

    // Zug
    sperre.length = 0;
    const schlag = (musikT / (ACHTEL * 2)) * Math.PI, geht = phase === 'zug' && !steht;
    for (let b = -5; b <= ZUGLAENGE + 3; b += 3.2) { const [x, z] = ort(sk - b, SPUR); sperre.push([x, z]); }
    for (const z of zug) {
      const p = z.p, wag = z.rolle === 'waggis';
      const quer = SPUR + z.quer + (wag ? Math.sin(takt * 0.6 + z.ph) * 0.3 : 0);
      const [x, zz, ri] = ort(sk - z.hinten, quer);
      z.x = x; z.z = zz;
      p.x = x; p.z = zz; p.y = H(x, zz); p.ry = ri;
      menge.ruhe(p);
      if (geht) menge.lauf(p, takt * 6.2 + z.ph, 0.5);
      if (z.rolle === 'major') { p.armR = [-1.9 + Math.sin(schlag) * 0.5, 0]; p.armL = geht ? p.armL : [0, 0]; }
      else if (z.rolle === 'trompete' || z.rolle === 'posaune') { p.armL = [-1.5, 0.35]; p.armR = [-1.5, -0.35]; if (spielt) { p.head = [-0.12 + Math.sin(schlag) * 0.08, 0]; p.lean = Math.sin(schlag / 2) * 0.05; } }
      else if (z.rolle === 'sousaphon') { p.armL = [-0.9, 0.2]; p.armR = [-0.9, -0.2]; if (spielt) p.lean = Math.sin(schlag / 2) * 0.07; }
      else if (z.rolle === 'trommel') { p.armL = [-0.75 + (spielt ? Math.max(0, Math.sin(schlag * 2)) * 0.5 : 0), 0.15]; p.armR = [-0.75 + (spielt ? Math.max(0, -Math.sin(schlag * 2)) * 0.5 : 0), -0.15]; }
      else if (z.rolle === 'pauke') { p.armR = [-0.9 + (spielt ? Math.max(0, Math.cos(schlag)) ** 4 * 0.9 : 0), -0.5]; p.armL = [-0.3, 0.2]; }
      else if (z.rolle === 'becken') { const k = spielt ? Math.max(0, Math.cos(schlag / 2)) ** 6 : 0; p.armL = [-1.2, 0.55 - k * 0.5]; p.armR = [-1.2, -0.55 + k * 0.5]; }
      else if (z.rolle === 'meister') { p.armL = [0.5, 0]; p.armR = geht ? p.armR : [0, 0]; if (!alsWaggis && Math.hypot(pl.pos.x - x, pl.pos.z - zz) < 6 && !pl.car) p.ry = Math.atan2(pl.pos.x - x, pl.pos.z - zz); }
      else { // Waggis: hüpfen, winken, Räppli werfen
        if (!geht) { p.hop = Math.abs(Math.sin(takt * 3.2 + z.ph)) * 0.16; p.ry = ri + Math.sin(takt * 0.7 + z.ph) * 1.2; }
        if (phase !== 'aufstellung' && (z.wurf -= dt) < 0) {
          z.wurf = 4 + Math.random() * 7; z.arm = 0.45;
          const seite = z.quer > 0 ? 1 : -1, wx = Math.cos(ri) * seite * -1, wz = Math.sin(ri) * seite;
          raeppli.wurf(x + wx * 0.4, p.y + 1.7, zz + wz * 0.4, wx * 4.2, 2.2, wz * 4.2, 2, p.y, 40);
          if (Math.random() < 0.3 && Math.hypot(pl.pos.x - x, pl.pos.z - zz) < 30) blasen.say(z, x, p.y + 2.8, zz, '', pick(WAGGIS_RUFE), 2.4, true);
        }
        if (z.arm > 0) { z.arm -= dt; p.armR = [-2.6 + (0.45 - z.arm) * 4, -0.3]; }
      }
      menge.set(p);
      blasen.bei(z, x, p.y + 2.8, zz);
    }
    // Wägeli hinter der Zugmeister:in
    const [wx, wz, wri] = ort(sk - 26.9, SPUR);
    wagen.position.set(wx, H(wx, wz), wz);
    wagen.rotation.y = wri;
    wagenSpot.x = wx; wagenSpot.z = wz;
    if (!alsWaggis && !pl.car && (hold -= dt) < 0 && Math.hypot(pl.pos.x - wx, pl.pos.z - wz) < 9) { hold = 11; sag('meister', pick(ZUGMEISTER), 4.5); }

    // Zuschauer:innen: schauen zu, winken dem Zug, reagieren auf Räppli und Orangen
    for (const l of leute) {
      const p = l.p, am = (s) => s > sk - ZUGLAENGE - 4 && s < sk + 9; // der Zug ist gerade hier
      const nahZug = phase !== 'aufstellung' && (am(l.s) || (sk > S_WENDE && am(naechstRueck(l))));
      l.ph += dt;
      menge.ruhe(p);
      if (l.t > 0) {
        l.t -= dt;
        if (l.art === 'lach') { p.hop = Math.abs(Math.sin(l.ph * 9)) * (l.kind ? 0.22 : 0.12); p.armL = [0, -2.6 + Math.sin(l.ph * 12) * 0.2]; p.armR = [0, 2.6 - Math.sin(l.ph * 12) * 0.2]; }
        else { p.armR = [-2.2 + Math.sin(l.ph * 14) * 0.35, 0]; p.head = [0, Math.sin(l.ph * 10) * 0.25]; }
      } else if (nahZug) {
        if (l.kind) { p.hop = Math.abs(Math.sin(l.ph * 5)) * 0.14; p.armR = [-2.4, 0.2]; if (!l.orange) p.armL = [-1.3, 0]; }
        else if (Math.sin(l.ph * 0.9) > 0) { const k = Math.sin(l.ph * 11) * 0.22; p.armL = [-1.25, 0.5 - k]; p.armR = [-1.25, -0.5 + k]; } // klatschen
        else p.armR = [0, 2.5 + Math.sin(l.ph * 7) * 0.3];                                                                                 // winken
      } else p.lean = Math.sin(l.ph * 0.8) * 0.03;
      if (l.orange) p.armR = [-1.1, 0];
      menge.set(p);
      blasen.bei(l, l.x, p.y + 2.45 * p.s + 0.3, l.z);
    }
    if ((plaudern -= dt) < 0) {
      plaudern = 3 + Math.random() * 4;
      const um = leute.filter((l) => l.t <= 0 && Math.hypot(l.x - pl.pos.x, l.z - pl.pos.z) < 22);
      if (um.length) { const l = pick(um), zugNah = phase !== 'aufstellung' && Math.hypot(l.x - kx, l.z - kz) < 40; sag(l, pick(l.kind && zugNah ? BETTELN : zugNah ? ZURUFE : WARTEN), 3.2); }
    }

    // Spieler:in als Waggis
    if (alsWaggis && pl.mesh.outfitId !== 'waggis') { alsWaggis = false; quests.emit('waggis', { an: false }); } // im Dorfpass umgezogen
    if (alsWaggis) {
      const mp = ctx.multiplayer;
      if (mp?.look && mp.look.o !== 'waggis') mp.look = { ...mp.look, o: 'waggis' }; // die anderen sehen die Larve
      wurfT -= dt;
      if (!pl.car && input.hit('KeyR') && !carry.near(pl)?.alt) werfen();
      if (armT > 0) { armT -= dt; pl.mesh.armR.rotation.x = -2.7 + (0.4 - armT) * 5; }
      // wer dem Zug davonläuft, ist kein Waggis mehr
      weitweg = Math.hypot(pl.pos.x - wx, pl.pos.z - wz) > 140 && Math.hypot(pl.pos.x - kx, pl.pos.z - kz) > 140 ? weitweg + dt : 0;
      if (weitweg > 6) { ablegen(false); quests.toast('🎭 Zu weit weg vom Umzug – die Larve liegt wieder im Leiterwägeli'); }
    }
    // der Ausrufer tritt für den Zug an den Straßenrand und schaut zu
    for (const a of ctx.braeuche.get('ausrufer')?.figuren ?? []) {
      if (a.da === false) continue;
      let nahe = false;
      for (const [x, z] of sperre) if ((a.x - x) ** 2 + (a.z - z) ** 2 < 110) { nahe = true; break; }
      if (!nahe) continue;
      a.ruht = Math.max(a.ruht, 0.6);
      const s = naechst(a.x, a.z), [mx, mz] = ort(s, 0), dx = a.x - mx, dz = a.z - mz, d = Math.hypot(dx, dz) || 1;
      if (d < W / 2 + 0.9) { const nx = a.x + (dx / d) * dt * 1.4, nz = a.z + (dz / d) * dt * 1.4; if (!world.collide(nx, nz, 0.3)) { a.x = nx; a.z = nz; } }
    }
    menge.flush();
    raeppli.update(dt);
    blasen.update(dt);
    zeigHud();
  }
  // Zuschauer:in liegt auf dem Rückweg bei Lauflänge …
  const rueck = new Map();
  function naechstRueck(l) { if (!rueck.has(l)) rueck.set(l, naechst(l.x, l.z, S_WENDE, LEN)); return rueck.get(l); }

  feste.melde({ id: 'bohnewaggis', name: 'Umzug der Bohnewaggis', jahreszeit: 'winter', von: ZEIT.aufstellung, bis: ZEIT.zugEnde, ort: TREFF, ansage: AUSRUF.bohnewaggis });
  feste.on('bohnewaggis', 'start', () => { if (da) schluss(); }); // neuer Spieltag: von vorn

  return {
    update,
    setSeason(key) { on = key === 'winter'; deko.visible = on; if (!on && da) schluss(); if (!on) quests.handles?.get('bohnewaggis')?.target(null); },
    get da() { return da; },
    get phase() { return phase; },
    get alsWaggis() { return alsWaggis; },
    get T() { return T; },
    stand, leute, zug, plan, pfad, DAUER, menge, gugge, sperre,
    kopf, wagen: () => [wagen.position.x, wagen.position.z],
    anziehen, ablegen, werfen, fuellen, ort,
    naechstesKind: () => leute.filter((l) => l.kind && !l.orange).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0],
  };
}
