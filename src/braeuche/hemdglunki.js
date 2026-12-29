// Hemdglunkiumzug mit Rathausbesetzung in Bad Bellingen, nur im Winter, jeden Spieltag ab 18:30 Uhr. Vorlage ist das
// Fasnachtsprogramm der Gemeinde (Amtsblätter 2013 und 2019): Am Schmutzige Dunschdig zieht die Narrenzunft Bogdemolli
// „vom Narrenbrunnen zum Rathaus“, dann „Rathausstürmung mit Schlüsselübergabe und Ausrufen der Fasnacht“. Der
// Narrenbrunnen (1996 von der Zunft gestiftet) steht am unteren Ende der Rheinstraße: Sandsteintrog, Pfeiler mit dem
// Relief einer Bogdemolli-Maske, obenauf eine kleine „Bogde“ (Bottich) – nach dem Foto der Gemeinde und Street View
// (April 2022). Grün-gelb sind die Fahnen, mit denen die Zunft die Straßen schmückt. Hästräger:innen fehlen, weil es
// keine brauchbaren Bilder vom Häs gab; einen Narrenbaum nennt das Programm nicht.
//
// Ablauf nach der Spieluhr (feste.js), für alle gleich und auch ohne Spieler:in:
// - 18:30 sammelt sich die Zunft am Brunnen. Die Zunftmeister:in (grün-gelbe Schärpe) gibt Nachthemd, Zipfelmütze und
//   ein Lärmgerät aus (E; nochmal E tauscht Topfdeckel, Rätsche und Glocke). Das geht auch später, sie läuft hinten mit.
// - 18:45 zieht der Zug die Rheinstraße hinauf, vorneweg Fahne und Trommeln. R macht Lärm; wer dabei den Schlag der
//   Trommeln trifft (Punkt im HUD), weckt das nächste Haus: ein Fenster geht an, jemand schaut heraus und schimpft oder lacht.
// - Vor dem Rathaus machen alle Lärm, bis der Bürgermeister wach ist (Anzeige). Er kommt im Nachthemd an die Tür, ziert
//   sich, gibt den Rathausschlüssel heraus, und die Narrenfahne geht am Gerüst hoch. Wer dabei war, bei dem hängt sie
//   den Winter über. Ist niemand da, wartet die Zunft damit bis kurz nach halb acht (Spielzeit) auf Nachzügler:innen.
// Autos wenden vor dem Zug und halten vor den Leuten an.
//
// Schnittstelle (ctx.braeuche.get('hemdglunki')): stand ('' | 'sammeln' | 'marsch' | 'rathaus' | 'uebergabe' | 'feiern' |
// 'heim'), geraet, geweckt (Anzahl), mitgemacht, kopf, meister, naechstesHaus(), BRUNNEN, TUER.
// Ereignis quests.emit('hemdglunki', { was: 'hemd' | 'geweckt' | 'uebergabe', mitgemacht }).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildPerson, animateWalk, dressPerson, OUTFITS } from '../person.js';
import { canvasTex, texMat, box, cyl, drape, paverFill } from '../bauteile.js';
import { rng } from '../world.js';
import { audio, HORNS } from '../hupe.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';
import { RATHAUS_BB_TUER } from '../rathaus-bb.js';
import { zeit, spieltag } from '../zeit.js';
import { umZeit } from '../uhrzeit.js';

const STORE = 'bamla.hemdglunki';
export const ZIEL_HAEUSER = 4;           // so viele Häuser muss man wecken …
const ZIEL_TAKTE = 10;                   // … oder so oft vor dem Rathaus im Takt sein (für Nachzügler:innen)
const VON = 18.5, AB = 18.75, BIS = 20;
const SEK = zeit.dauer(VON, VON + 1, 'winter') / 1000; // echte Sekunden je Spielstunde
const V = 1.1, SCHLAG = 0.75, FENSTER = 0.15; // Zugtempo (m/s), Sekunden je Trommelschlag, Treffer ± Sekunden
const HAUS_WACH = 5;                     // Treffer, bis ein Haus wach ist
const SPAET = 395;                       // Sekunden nach dem Abmarsch: ab dann wacht der Bürgermeister auch ohne Spieler:in auf
export const BRUNNEN = { x: 354.5, z: -1447, ry: -1.134 };

// Weg des Zugs: vom Platz am Brunnen auf der Achse der Rheinstraße (rheinstrasse-site.js) durch die Lücke im Bauzaun
const WEG = [[347.5, -1447.5], [343.5, -1452.5], [341, -1457.5], [330.9, -1479.4], [326.7, -1493.3], [333, -1510.8], [357, -1574.2], [364.3, -1590],
  [380.2, -1624.8], [394.6, -1652.5], [399.6, -1660.8], [406.2, -1674], [406.6, -1679.6], [403.6, -1681.5], [398, -1681.5]];
const LEN = [0];
for (let i = 1; i < WEG.length; i++) LEN.push(LEN[i - 1] + Math.hypot(WEG[i][0] - WEG[i - 1][0], WEG[i][1] - WEG[i - 1][1]));
export const STRECKE = LEN[LEN.length - 1];
function ort(s, quer = 0) {
  s = Math.max(0, Math.min(STRECKE, s));
  let i = 1;
  while (i < LEN.length - 1 && LEN[i] < s) i++;
  const [ax, az] = WEG[i - 1], [bx, bz] = WEG[i], L = LEN[i] - LEN[i - 1], k = (s - LEN[i - 1]) / L, dx = (bx - ax) / L, dz = (bz - az) / L;
  return [ax + (bx - ax) * k - dz * quer, az + (bz - az) * k + dx * quer];
}

// Vor der Rathaustür: n zeigt von der Tür weg, q quer dazu
const { door: TD, out: TO } = RATHAUS_BB_TUER;
const TN = [(TO[0] - TD[0]) / Math.hypot(TO[0] - TD[0], TO[1] - TD[1]), (TO[1] - TD[1]) / Math.hypot(TO[0] - TD[0], TO[1] - TD[1])];
export const TUER = { x: TO[0], z: TO[1] };
const vorTuer = (n, q) => [TO[0] + TN[0] * n - TN[1] * q, TO[1] + TN[1] * n + TN[0] * q];
const TUER_RY = Math.atan2(TN[0], TN[1]);
const GASSE = [404.7, -1681.5];          // Durchgang im Bauzaun

// Fenster im Obergeschoss zur Straße, aus den Hausmodellen (rs-*.js): x, z der Wand, Unterkante y, Drehung, Breite, Höhe
const HAEUSER = [
  [332.11, -1466.29, -51.68, 1.757, 1, 1.3], [334.48, -1501.8, -52.39, -2.042, 1, 1.3], [333.63, -1521.93, -52.64, 1.185, 1, 1.3],
  [350.02, -1540.85, -51.82, -2, 0.85, 1.15], [340.88, -1541.9, -52.8, 1.194, 1, 1.25], [356.12, -1560.23, -52.84, -1.944, 1, 1.3],
  [353, -1573.18, -52.9, 1.249, 0.85, 1.2], [366.91, -1578.81, -52.71, -1.979, 0.85, 1.2], [372.26, -1595.19, -52.28, -1.969, 0.95, 1.3],
  [366.1, -1604.33, -52.86, 1.227, 1, 1.2], [369.37, -1613.22, -52.93, 1.168, 0.8, 1.05], [392.59, -1639.06, -52.68, -1.9, 1.05, 1.25],
];
const VON_SELBST = new Set([1, 7]);      // die weckt der Zug auch ohne Spieler:in

const GERAETE = [['topfdeckel', 'Topfdeckel'], ['raetsche', 'Rätsche'], ['glocke', 'Glocke']];
const wahl = (a) => a[Math.floor(Math.random() * a.length)];
const GEWECKT = [['Was isch denn do los?! I ha scho gschlofe!', 1], ['Rueh do unte! Morn mueß i schaffe!', 1], ['Narri, narro! Wartet, i chumm au!'],
  ['Hesch du en Vogel? S isch Nacht!', 1], ['Jo lueg, d Hemdglunki! Isch scho wider Fasnacht?'], ['Mach no emol, des het grad so schön klöpft!'],
  ['Kreiz Birebaum! Mir isch s Gebiss ins Glas gheit!', 1], ['I schmeiß glii e Pantoffel abe!', 1], ['Hoi, wo isch mi Zipfelchappe? I chumm!'],
  ['Dr Hund isch au wach, danke vilmol!', 1], ['Wecket ruehig de Burgi au no!'], ['So e Krach! … Sinn er s nächscht Johr wider do?']];
const SAMMELN = ['Hemd aa, Chappe uff, glii goht s los!', 'Wer no kei Nachthemd het: zue mir cho!', 'Isch des chalt an de Wade!', 'Hesch du au d Topfdeckel vu de Oma?', 'Am viertel vor sibni laufe mr ab!'];
const UNTERWEGS = ['Narri –', 'Hoorig, hoorig, hoorig isch die Katz!', 'Uffwache, ihr Schlofmütze!', 'Lüt, d Fasnacht isch do!', 'Numme luuter, d Rhiistroß schloft no!', 'Uff zum Rathus!'];
const VORM_RATHAUS = ['Burgi, use mit dir!', 'Uffmache!', 'Luuter, der schnarcht no!', 'De Schlüssel wämmer!'];
const FEIERN = ['Narri – narro!', 'Jetz regiere mir!', 'Bis Aschermittwuch isch s Rathus unser!', 'Uff d Fasnacht!'];
const SZENE = [ // [wer, Text]: b = Bürgermeister, z = Zunftmeister:in
  ['b', 'Himmelherrgott, was isch des für e Krach? I ha scho gschlofe!'],
  ['z', 'Burgi, Burgi, lueg di um: d Hemdglunki stöhn drum rum!'],
  ['b', 'Nüt do! De Schlüssel blibt bi mir. I ha morn Gmeindrot!'],
  ['z', 'De Gmeindrot, der cha morn verwache, ab hüt hen d Narre s Sage und s Lache!'],
  ['b', 'Un d Baustell? Wer luegt noch de Baustell?'],
  ['z', 'D Baustell macht jetz Fasnachtsrueh, gib her de Schlüssel un mach d Türe zue!'],
  ['b', 'Also guet … do hen er en. Aber am Aschermittwuch will i en widder!'],
];
const SATZ = 4;                          // Sekunden je Satz
const T_TUER = 2.5, T_REDE = 5, T_SCHLUESSEL = T_REDE + SATZ * 6.4, T_FAHNE = T_REDE + SATZ * 7.4, T_ENDE = T_FAHNE + 9;

// ---------- Klänge ----------
let rausch = null;
function klang(v, dauer) { // Ausgang mit eigener Lautstärke, räumt sich selbst weg
  const ac = audio(), g = ac.createGain();
  g.gain.value = v;
  g.connect(ac.destination);
  setTimeout(() => g.disconnect(), dauer * 1000 + 500);
  return [ac, g];
}
function huelle(ac, ziel, t, a, ab, v) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0005, t + a + ab);
  g.connect(ziel);
  return g;
}
function knack(ac, ziel, t, dauer, typ, f, q = 1) {
  if (!rausch) {
    rausch = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = rausch.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter();
  s.buffer = rausch; b.type = typ; b.frequency.value = f; b.Q.value = q;
  s.connect(b).connect(ziel);
  s.start(t, Math.random() * 0.6); s.stop(t + dauer);
}
const TOENE = {
  trommel(v, wann, wirbel) { // große Trommel, dazu die kleine mit Wirbel vor dem nächsten Schlag
    const [ac, out] = klang(v, 1.2 + wann), t = ac.currentTime + wann, o = ac.createOscillator();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.13);
    o.connect(huelle(ac, out, t, 0.004, 0.32, 0.9)); o.start(t); o.stop(t + 0.4);
    knack(ac, huelle(ac, out, t, 0.002, 0.05, 0.25), t, 0.07, 'lowpass', 900);
    for (const d of wirbel ? [0.375, 0.5, 0.5625, 0.625, 0.6875] : [0.375]) knack(ac, huelle(ac, out, t + d, 0.002, 0.07, 0.22), t + d, 0.09, 'bandpass', 2300, 0.7);
  },
  topfdeckel(v, wann = 0.01) { // zwei Blechdeckel: harter Schlag, unharmonisches Scheppern
    const [ac, out] = klang(v * 0.5, 1 + wann), t = ac.currentTime + wann;
    knack(ac, huelle(ac, out, t, 0.001, 0.09, 0.7), t, 0.12, 'highpass', 1800);
    for (const [f, a, d] of [[623, 0.22, 0.5], [1087, 0.25, 0.42], [1741, 0.2, 0.3], [2633, 0.15, 0.22]]) {
      const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (0.97 + Math.random() * 0.06);
      o.connect(huelle(ac, out, t, 0.002, d, a)); o.start(t); o.stop(t + d + 0.05);
    }
  },
  raetsche(v, wann = 0.01, n = 13) { // Holzzunge schnarrt über das Zahnrad
    const [ac, out] = klang(v * 0.9, 1 + wann), t = ac.currentTime + wann;
    for (let i = 0; i < n; i++) { const ti = t + i * 0.027 + Math.random() * 0.004; knack(ac, huelle(ac, out, ti, 0.001, 0.02, 0.9), ti, 0.03, 'bandpass', 1300 + (i % 3) * 260, 2.5); }
  },
  glocke(v, wann = 0.01) { // Kuhglocke, zwei Schläge
    const [ac, out] = klang(v * 0.5, 1.4 + wann);
    for (const d of [0, 0.17]) for (const [f, a, l] of [[562, 0.4, 0.5], [845, 0.35, 0.4], [1410, 0.12, 0.2]]) {
      const t = ac.currentTime + wann + d, o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f;
      o.connect(huelle(ac, out, t, 0.002, l, a * 0.4)); o.start(t); o.stop(t + l + 0.05);
    }
  },
};
HORNS.topfdeckel = { name: 'Topfdeckel-Scheppern', play(t, v) { // Narrenschlag: dam – dam – dadadam
  const w = Math.max(0.01, t - audio().currentTime);
  for (const d of [0, 0.3, 0.6, 0.75, 0.9]) TOENE.topfdeckel(v * 1.3, w + d);
} };
HORN_FROM.topfdeckel = { quest: 'hemdglunki' };

// ---------- Kleidung ----------
const GRUEN = 0x1f8a3c, GELB = 0xf4c81e;
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
function teil(g, geo, c, x, y, z) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? lam(c) : c);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Zipfelmütze: Bund, nach hinten rechts geknickter Zipfel, Bommel
function zipfel(g, c, streif) {
  teil(g, new THREE.CylinderGeometry(0.255, 0.265, 0.09, 12), streif, 0, 2.03, 0);
  const pts = [[0, 2.06, 0, 0.245], [0.02, 2.2, -0.03, 0.2], [0.09, 2.33, -0.09, 0.14], [0.21, 2.36, -0.17, 0.09], [0.31, 2.27, -0.23, 0.045]];
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, az, ar] = pts[i - 1], [bx, by, bz, br] = pts[i];
    v.set(bx - ax, by - ay, bz - az);
    const m = teil(g, new THREE.CylinderGeometry(br, ar, v.length() + 0.03, 10), i % 2 ? c : streif, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    m.quaternion.setFromUnitVectors(up, v.normalize());
  }
  teil(g, new THREE.SphereGeometry(0.065, 8, 6), streif, 0.33, 2.2, -0.24);
}
function nachthemd(g, { muetze = 0xf6f4ee, streif = 0xc22a2a } = {}) {
  const weiss = 0xf6f4ee, h = teil(g, new THREE.CylinderGeometry(0.34, 0.5, 0.98, 12), weiss, 0, 0.8, 0); // weit, bis unters Knie
  h.scale.z = 0.82;
  teil(g, BOX(0.62, 0.42, 0.37), weiss, 0, 1.42, 0);
  teil(g, new THREE.CylinderGeometry(0.505, 0.515, 0.035, 12), 0xdedbd0, 0, 0.33, 0).scale.z = 0.82; // Saum
  teil(g, BOX(0.3, 0.07, 0.4), 0xe6e3d8, 0, 1.63, 0);                                   // Kragen
  teil(g, BOX(0.07, 0.4, 0.012), 0xe6e3d8, 0, 1.42, 0.19);                              // Knopfleiste
  for (let i = 0; i < 3; i++) teil(g, BOX(0.03, 0.03, 0.012), 0x9a968a, 0, 1.3 + i * 0.12, 0.199);
  zipfel(g, muetze, streif);
}
OUTFITS.nachthemd = { name: 'Hemdglunki-Nachthemd', shirt: 0xf6f4ee, pants: 0xd9ad86, noHair: true, build: (g) => nachthemd(g) };
OUTFIT_FROM.nachthemd = { quest: 'hemdglunki' };

// ---------- Lärmgeräte ---------- (hängen an den Armen, Hand bei y = −0,7)
function deckel(arm, s) {
  const g = new THREE.Group();
  g.position.set(-s * 0.03, -0.72, 0.02);
  g.rotation.z = Math.PI / 2;
  teil(g, new THREE.CylinderGeometry(0.19, 0.2, 0.025, 14), 0xb9bdc2, 0, 0, 0);
  teil(g, new THREE.CylinderGeometry(0.035, 0.03, 0.05, 8), 0x2a2a2a, 0, s * 0.035, 0);
  arm.add(g);
  return [g];
}
function geraetBauen(m, art) { // → Gruppen, die an den Armen hängen
  if (art === 'topfdeckel') return [...deckel(m.armR, 1), ...deckel(m.armL, -1)];
  const g = new THREE.Group();
  g.position.set(0, -0.72, 0.03);
  if (art === 'raetsche') {
    teil(g, new THREE.CylinderGeometry(0.02, 0.022, 0.26, 7), 0x6a4526, 0, -0.08, 0);
    teil(g, BOX(0.07, 0.07, 0.36), 0xb5803f, 0, -0.22, 0.13);
    teil(g, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8), 0x7a4a24, 0, -0.2, 0);
    teil(g, BOX(0.075, 0.018, 0.3), 0xd9b070, 0, -0.17, 0.16);
  } else {
    teil(g, BOX(0.12, 0.03, 0.03), 0x5a3a20, 0, -0.02, 0);
    const b = teil(g, new THREE.CylinderGeometry(0.07, 0.12, 0.19, 10), 0xa97b2c, 0, -0.14, 0);
    b.scale.z = 0.75;
    teil(g, new THREE.SphereGeometry(0.03, 6, 5), 0x2a2a2a, 0, -0.24, 0);
  }
  m.armR.add(g);
  return [g];
}
function trommel(m) {
  const g = new THREE.Group();
  g.position.set(0, 1.0, 0.44);
  g.rotation.x = 0.25;
  teil(g, new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16), 0xf2efe4, 0, 0, 0);
  for (const y of [-0.13, 0.13]) teil(g, new THREE.CylinderGeometry(0.262, 0.262, 0.05, 16), y > 0 ? GRUEN : GELB, 0, y, 0);
  m.add(g);
  teil(m, BOX(0.05, 0.75, 0.02), GRUEN, 0, 1.35, 0.2).rotation.z = 0.6;
  for (const a of [m.armL, m.armR]) teil(a, new THREE.CylinderGeometry(0.013, 0.016, 0.34, 6).rotateX(Math.PI / 2), 0xc9a26a, 0, -0.68, 0.16);
}
function laterneBauen(m) { // Stock mit Papierlaterne in der linken Hand
  const g = new THREE.Group();
  g.position.set(0, -0.68, 0);
  teil(g, new THREE.CylinderGeometry(0.014, 0.014, 0.7, 6).rotateX(Math.PI / 2), 0x6a4a2a, 0, 0, 0.3);
  m.armL.add(g);
}
function schluesselBauen() { // großer Rathausschlüssel, Griff im Ursprung
  const g = new THREE.Group(), gold = lam(0xe0b23a);
  gold.emissive.setHex(0x3a2a06);
  teil(g, new THREE.TorusGeometry(0.11, 0.028, 8, 16), gold, 0, 0, 0);
  teil(g, new THREE.CylinderGeometry(0.026, 0.026, 0.62, 8), gold, 0, -0.41, 0);
  teil(g, new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8), gold, 0, -0.15, 0);
  for (const [y, w] of [[-0.56, 0.16], [-0.67, 0.2]]) teil(g, BOX(w, 0.06, 0.03), gold, w / 2, y, 0);
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// Figur aus vielen Klötzen zu fünf Meshes zusammenbacken (Rumpf, Beine, Arme), Farben je Ecke: ein Material für alle
const BUNT = new THREE.MeshLambertMaterial({ vertexColors: true });
function backen(wurzel, ausser = []) {
  const geos = [], c = new THREE.Color();
  wurzel.updateMatrixWorld(true);
  const inv = wurzel.matrixWorld.clone().invert(), M = new THREE.Matrix4();
  (function sammeln(o) {
    if (ausser.includes(o) || !o.visible) return;
    if (o.isMesh) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
      c.copy(o.material.color);
      const f = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < f.length; i += 3) c.toArray(f, i);
      g.setAttribute('color', new THREE.BufferAttribute(f, 3));
      geos.push(g);
    }
    o.children.forEach(sammeln);
  })(wurzel);
  return new THREE.Mesh(mergeGeometries(geos), BUNT);
}
function figurBacken(p) {
  const g = new THREE.Group(), glieder = ['legL', 'legR', 'armL', 'armR'];
  const rumpf = backen(p, glieder.map((k) => p[k]));
  rumpf.castShadow = true;
  g.add(rumpf);
  for (const k of glieder) {
    const a = p[k], n = g[k] = new THREE.Group();
    n.add(backen(a));
    n.position.copy(a.position);
    g.add(n);
  }
  return g;
}
function hemdglunki(r, extra) {
  const p = buildPerson(r, 0xf6f4ee), haut = p.head.material.color.getHex();
  for (const l of [p.legL, p.legR]) { l.children[0].material.color.setHex(haut); teil(l, BOX(0.26, 0.12, 0.32), wahlR(r, [0x8a3a2a, 0x3a4a6a, 0x5a4a3a, 0x2a2a2a]), 0, -0.8, 0.04); } // Hausschuhe
  p.hair.visible = false;
  nachthemd(p, { muetze: wahlR(r, [0xf6f4ee, 0xf6f4ee, 0xc22a2a, 0x2a5fb0, GRUEN, GELB]), streif: wahlR(r, [0xc22a2a, 0x2a5fb0, 0xf6f4ee, GRUEN]) });
  extra?.(p);
  return figurBacken(p);
}
const wahlR = (r, a) => a[Math.floor(r() * a.length)];

export default function (ctx) {
  const { scene, world, carry } = ctx;
  const q = () => ctx.quests;
  const name = () => ctx.multiplayer?.name || 'du';
  const spieler = () => ctx.player.pos;
  const nah = (x, z) => Math.hypot(spieler().x - x, spieler().z - z);

  // ---------- Narrenbrunnen (das ganze Jahr) ----------
  {
    const y = world.heightAt(BRUNNEN.x, BRUNNEN.z), g = new THREE.Group(), stein = 0x93897a, hell = 0xa3977f;
    g.position.set(BRUNNEN.x, y, BRUNNEN.z);
    g.rotation.y = BRUNNEN.ry;
    scene.add(g);
    for (const [w, d, x, z] of [[2.5, 0.14, 0, 0.42], [2.5, 0.14, 0, -0.42], [0.14, 0.98, -1.18, 0], [0.14, 0.98, 1.18, 0]]) box(g, w, 0.95, d, stein, x, 0.3, z); // Trog, bergab tiefer
    box(g, 2.3, 0.6, 0.8, 0x6e6250, 0, 0.3, 0);
    const wasser = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 0.72).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x5a7a80, userData: { noSeason: true } }));
    wasser.position.y = 0.66; g.add(wasser);
    box(g, 0.5, 2.1, 0.44, hell, 0, 0.95, -0.55);                                       // Pfeiler am hinteren Rand
    box(g, 0.62, 0.1, 0.56, stein, 0, 2.05, -0.55);
    // die „Bogde“ obenauf: kleiner Steinbottich mit Reifen, nach oben weiter
    cyl(g, 0.27, 0.21, 0.36, hell, 0, 2.28, -0.55, 14);
    for (const [h, r] of [[2.17, 0.232], [2.38, 0.272]]) cyl(g, r, r, 0.03, 0x7c715f, 0, h, -0.55, 14);
    // Relief der Maske: nur angedeutet, wie es auf dem Foto zu erkennen ist
    const relief = (w, h, x, yy, t = 0.05) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), lam(0x8c806a)); m.scale.set(w, h, t * 2); m.position.set(x, yy, -0.33); g.add(m); return m; };
    relief(0.36, 0.46, 0, 1.45); relief(0.09, 0.16, 0, 1.44, 0.09); relief(0.2, 0.06, 0, 1.31, 0.08);
    for (const s of [-1, 1]) { relief(0.1, 0.07, s * 0.09, 1.54, 0.075); relief(0.12, 0.2, s * 0.17, 1.66, 0.05); }
    cyl(g, 0.02, 0.02, 0.2, 0x4a4a48, 0, 1.16, -0.26, 6).rotation.x = Math.PI / 2;      // Rohr
    box(g, 1.4, 0.2, 0.2, 0x2f4a38, 0.4, 0.66, 0.59);                                   // Blumenkasten
    const c = Math.cos(BRUNNEN.ry), s = Math.sin(BRUNNEN.ry);
    world.addObstacle([[-1.27, -0.8], [1.27, -0.8], [1.27, 0.7], [-1.27, 0.7]].map(([u, v]) => [BRUNNEN.x + u * c + v * s, BRUNNEN.z - u * s + v * c]), 1);
    // grauer Plattenbelag vom Pflaster der Rheinstraße bis hinter den Brunnen
    const platz = [[348.8, -1444.6], [359, -1443.8], [359, -1451.5], [347.4, -1452.6]];
    scene.add(drape(world, [346, -1454, 360, -1442], 12, 0.05, (cx, X, Z, ppm) => paverFill(cx, () => { cx.beginPath(); platz.forEach(([x, z], i) => (i ? cx.lineTo(X(x), Z(z)) : cx.moveTo(X(x), Z(z)))); cx.closePath(); }, '#8d8a85', ppm, 19)));
    // runder Pflanztrog daneben (Street View)
    const p = [357.6, -1445.2], py = world.heightAt(...p);
    cyl(scene, 0.75, 0.68, 0.6, 0x8a7a72, p[0], py + 0.28, p[1], 18); cyl(scene, 0.62, 0.62, 0.05, 0x3e2e22, p[0], py + 0.57, p[1], 16);
    world.addObstacle([[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].map(([u, v]) => [p[0] + u, p[1] + v]), 0.6);
  }

  // ---------- Leute ----------
  const welt = new THREE.Group(); // nur Sprites und Lichter, die Figuren hängen einzeln in der Szene
  welt.visible = false;
  scene.add(welt);
  const r = rng(1977), leute = [];
  const scheinTex = canvasTex(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,214,140,1)'); d.addColorStop(0.3, 'rgba(255,170,70,0.45)'); d.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  const schein = new THREE.SpriteMaterial({ map: scheinTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const scheinMatt = schein.clone(); scheinMatt.opacity = 0.5;
  const papier = new THREE.MeshBasicMaterial({ color: 0xffb648 });
  function neu(rolle, ab, quer, extra) {
    const m = hemdglunki(r, extra);
    m.visible = false;
    scene.add(m);
    // Platz beim Sammeln: lockere Runde links vom Brunnen
    const n = leute.length, a = n * 2.4, rad = 1.3 + 0.78 * Math.sqrt(n);
    leute.push({ mesh: m, rolle, ab, quer, x: 0, z: 0, facing: 0, phase: r() * 6, gang: 0, sam: [346.2 + Math.cos(a) * rad * 0.8, -1450.2 + Math.sin(a) * rad], arm: r(), an: false });
    return leute[n];
  }
  const fahne = neu('fahne', 0, 0, (p) => {
    teil(p, new THREE.CylinderGeometry(0.022, 0.025, 2.9, 7), 0x7a5a36, 0, 2.15, 0.34);
    teil(p, BOX(0.02, 0.45, 1.05), GRUEN, 0, 3.3, -0.2); teil(p, BOX(0.02, 0.45, 1.05), GELB, 0, 2.85, -0.2);
  });
  for (const [ab, d] of [[1.7, -0.65], [1.7, 0.65], [3.1, -0.65], [3.1, 0.65]]) neu('trommel', ab, d, trommel);
  const laternen = [];
  for (let i = 0; i < 15; i++) {
    const reihe = Math.floor(i / 5) * 2 + (i % 5 > 2 ? 1 : 0), k = i % 5, d = k < 3 ? (k - 1) * 1.15 : (k - 3.5) * 1.25;
    const art = GERAETE[i % 3][0], licht = art !== 'topfdeckel' && i % 2 === 0;
    const l = neu(art, 4.9 + reihe * 1.45 + r() * 0.3, d + (r() - 0.5) * 0.25, (p) => { geraetBauen(p, art); if (licht) laterneBauen(p); });
    if (licht) {
      const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), papier);
      lampe.position.set(0, -0.86, 0.62);
      const s = new THREE.Sprite(schein); s.scale.set(1.5, 1.5, 1); s.position.copy(lampe.position);
      l.mesh.armL.add(lampe, s);
      l.laterne = true;
      laternen.push(l);
    }
  }
  const meister = neu('meister', 14, 0, (p) => {
    const s = teil(p, BOX(0.17, 0.95, 0.43), GRUEN, 0, 1.3, 0); s.rotation.z = 0.68;
    const g = teil(p, BOX(0.06, 0.95, 0.44), GELB, 0, 1.3, 0); g.rotation.z = 0.68;
  });
  meister.sam = [350.2, -1449.6];
  // Plätze vor der Rathaustür: Bögen mit freier Mitte für Spieler:innen
  {
    const plaetze = [];
    for (const [n, qs] of [[4.2, [-3.4, -2, 2, 3.4]], [5.7, [-4.2, -2.8, -1.4, 1.4, 2.8, 4.2]], [7.2, [-3.8, -2.4, 2.4, 3.8, 5.2]], [8.7, [-3.2, -1.7, 1.7, 3.2, 4.7]]]) for (const k of qs) plaetze.push([n, k]);
    let i = 0;
    for (const l of leute) l.rat = l === meister ? vorTuer(2.3, 1.1) : vorTuer(...plaetze[i++]);
  }
  // Bürgermeister im Nachthemd mit Amtskette und Filzpantoffeln
  const burgi = { mesh: figurBacken((() => {
    const p = buildPerson(rng(1604), 0xdfe6f2);
    for (const l of [p.legL, p.legR]) { l.children[0].material.color.setHex(p.head.material.color.getHex()); teil(l, BOX(0.27, 0.13, 0.34), 0x6a2a2a, 0, -0.8, 0.04); }
    p.hair.visible = false;
    nachthemd(p, { muetze: 0x8fa9d8, streif: 0xf6f4ee });
    for (const s of [-1, 1]) teil(p, BOX(0.035, 0.42, 0.03), 0xd4af37, s * 0.12, 1.42, 0.215).rotation.z = s * 0.45;
    teil(p, BOX(0.13, 0.13, 0.03), 0xd4af37, 0, 1.2, 0.225);
    teil(p, BOX(0.2, 0.04, 0.03), 0xb8b8b8, 0, 1.79, 0.19);                               // grauer Schnauz
    return p;
  })()) };
  burgi.mesh.visible = false;
  scene.add(burgi.mesh);
  const schluessel = schluesselBauen();
  schluessel.position.set(0, -0.72, 0.05);

  // ---------- Fenster der Häuser ----------
  const innenTex = (seed) => canvasTex(64, 80, (g, w, h) => { // warm erleuchtete Stube im offenen Fenster
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ffe2a0'); d.addColorStop(1, '#e89a3c');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,60,20,0.35)'; g.fillRect(seed % 2 ? 6 : 40, 30, 18, 50);        // Schrank
    g.fillStyle = 'rgba(255,250,220,0.9)'; g.beginPath(); g.moveTo(26, 8); g.lineTo(38, 8); g.lineTo(43, 20); g.lineTo(21, 20); g.fill(); // Lampe
    g.strokeStyle = '#f4f2ec'; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
  });
  const stuben = [0, 1].map((i) => new THREE.MeshBasicMaterial({ map: innenTex(i) }));
  const nachtScheibe = new THREE.PlaneGeometry(1, 1);
  const haeuser = HAEUSER.map(([x, z, y, ry, w, h], i) => {
    const g = new THREE.Group(), nx = Math.sin(ry), nz = Math.cos(ry);
    g.position.set(x, y, z); g.rotation.y = ry;
    const licht = new THREE.Mesh(nachtScheibe, stuben[i % 2]); licht.scale.set(w - 0.02, h - 0.02, 1); licht.position.set(0, h / 2, 0.105);
    const s = new THREE.Sprite(scheinMatt); s.scale.set(3, 3, 1); s.position.set(0, h / 2, 0.16); // hinter der Figur, sonst überstrahlt er sie
    // jemand lehnt sich heraus: Oberkörper, Kopf, Nachtmütze, Arme auf dem Fensterbrett
    const p = new THREE.Group(), haut = wahlR(r, [0xe0b48c, 0xc68e64, 0xf0c8a0]), hemd = wahlR(r, [0xdfe6f2, 0xf2d9dc, 0xf6f4ee, 0xd8ead2]);
    teil(p, BOX(0.5, 0.5, 0.3), hemd, 0, 0.27, 0); teil(p, BOX(0.32, 0.34, 0.32), haut, 0, 0.7, 0.05);
    if (i % 3) zipfelKlein(p, wahlR(r, [0xc22a2a, 0x2a5fb0, 0xf6f4ee])); else teil(p, BOX(0.36, 0.14, 0.36), wahlR(r, [0x6b3a1a, 0xbbbbbb, 0x3a2a1a]), 0, 0.9, 0.03);
    const arm = new THREE.Group(); arm.position.set(0.27, 0.42, 0.06); teil(arm, BOX(0.13, 0.13, 0.42), hemd, 0, 0, 0.18); teil(arm, BOX(0.12, 0.1, 0.12), haut, 0, 0, 0.42);
    teil(p, BOX(0.13, 0.13, 0.36), hemd, -0.27, 0.12, 0.2);
    const kopf = new THREE.Group(), koerper = backen(p); kopf.add(koerper);
    const armM = new THREE.Group(); armM.add(backen(arm)); armM.position.copy(arm.position); kopf.add(armM);
    kopf.position.set(0, 0, 0.24);
    g.add(licht, s, kopf);
    g.visible = false;
    welt.add(g);
    const m = { x, z, i, nx, nz, g, kopf, arm: armM, wach: false, p: 0, t: 0, mesh: { position: new THREE.Vector3(x + nx * 0.4, y - 1.05, z + nz * 0.4) } };
    return m;
  });
  function zipfelKlein(p, c) {
    teil(p, new THREE.CylinderGeometry(0.215, 0.225, 0.08, 10), 0xf6f4ee, 0, 0.88, 0.05);
    const k = teil(p, new THREE.ConeGeometry(0.2, 0.42, 10), c, 0.08, 1.08, 0.02); k.rotation.z = -0.45;
    teil(p, new THREE.SphereGeometry(0.06, 7, 5), 0xf6f4ee, 0.19, 1.25, 0.02);
  }

  // ---------- Rathaus: Licht hinter Fenstern und Tür, Fahne am Gerüst ----------
  const rathaus = new THREE.Group();
  rathaus.position.set(TD[0], RATHAUS_BB_TUER.y, TD[1]);
  rathaus.rotation.y = TUER_RY; // +z zeigt von der Wand weg, x nach Norden
  scene.add(rathaus);
  const lichtR = new THREE.Group(); // Fensterlage aus rathaus-bb.js (Achsen 2,70 … 13,29, Obergeschoss 4,15–5,90)
  rathaus.add(lichtR);
  for (const s of [5.34 - 7.88, 10.78 - 7.88]) {
    const f = new THREE.Mesh(nachtScheibe, new THREE.MeshBasicMaterial({ color: 0xffcf80, transparent: true, opacity: 0.78 }));
    f.scale.set(1.16, 1.73, 1); f.position.set(s, 5.02, 0.18); lichtR.add(f);
    const h = new THREE.Sprite(schein); h.scale.set(4, 4, 1); h.position.set(s, 5.0, 0.8); lichtR.add(h);
  }
  const tuerLicht = new THREE.Group();
  rathaus.add(tuerLicht);
  {
    const f = new THREE.Mesh(nachtScheibe, stuben[0]); f.scale.set(1.1, 2.6, 1); f.position.set(0, 1.31, 0.19); tuerLicht.add(f);
    const h = new THREE.Sprite(schein); h.scale.set(5, 5, 1); h.position.set(0, 1.5, 0.8); tuerLicht.add(h);
  }
  // Fahnenstange am Gerüst der Ostseite, vom Laufgang bis über die Traufe; im Winter immer da
  const stange = new THREE.Group(), narrenfahne = new THREE.Group(), FX = -7.3, FZ = 1.25; // Südecke, vor dem Gerüst (Außenkante 1,1)
  {
    const holz = 0x7a5a36;
    cyl(stange, 0.035, 0.045, 8.2, holz, FX, 6.4, FZ, 8);
    for (const y of [2.6, 4.6, 6.4]) box(stange, 0.12, 0.08, 0.3, 0x9ea3a6, FX, y, FZ - 0.14);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), lam(0xd4af37)); k.position.set(FX, 10.55, FZ); stange.add(k);
    const tuch = canvasTex(256, 384, (g, w, h) => {
      g.fillStyle = '#1f8a3c'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#f4c81e'; g.fillRect(w / 2, 0, w / 2, h);
      g.fillStyle = '#fbf7e8'; g.beginPath(); g.arc(w / 2, 165, 84, 0, 7); g.fill();
      g.fillStyle = '#8a5a2c'; g.beginPath(); g.moveTo(72, 118); g.lineTo(184, 118); g.lineTo(170, 218); g.lineTo(86, 218); g.fill(); // die Bogde
      g.strokeStyle = '#5a3a1c'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(72 + i * 18.6, 118); g.lineTo(86 + i * 14, 218); g.stroke(); }
      g.strokeStyle = '#3a3a3a'; g.lineWidth = 7; for (const y of [136, 200]) { g.beginPath(); g.moveTo(74 + (y - 118) * 0.14, y); g.lineTo(182 - (y - 118) * 0.14, y); g.stroke(); }
      g.textAlign = 'center'; g.fillStyle = '#14301c'; g.font = 'bold 34px Georgia, serif'; g.fillText('Bogdemolli', w / 2, 292); g.font = 'bold 24px Georgia, serif'; g.fillText('Bad Bellingen', w / 2, 324);
      g.font = 'bold 26px Georgia, serif'; g.fillText('Narri · Narro', w / 2, 52);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.85, 8, 6), texMat(tuch, { side: THREE.DoubleSide, emissive: 0x3a3a3a, emissiveMap: tuch }));
    p.position.set(0, -1.45, 0.06); narrenfahne.add(p); narrenfahne.tuch = p;
    narrenfahne.basis = p.geometry.attributes.position.array.slice();
    box(narrenfahne, 2.0, 0.05, 0.05, holz, 0, 0, 0.03);
    narrenfahne.position.set(FX, 0, FZ + 0.06);
    stange.add(narrenfahne);
  }
  rathaus.add(stange);
  const fahneHoch = (k) => { narrenfahne.visible = k > 0; narrenfahne.position.y = 5.3 + 5.0 * k; };
  let wind = 0;
  function wehen(dt) {
    wind += dt;
    const a = narrenfahne.tuch.geometry.attributes.position, b = narrenfahne.basis;
    for (let i = 0; i < a.count; i++) { const u = (1.42 - b[i * 3 + 1]) / 2.85; a.array[i * 3 + 2] = Math.sin(wind * 2.1 + b[i * 3] * 2.2 + u * 3) * 0.11 * u; }
    a.needsUpdate = true;
  }

  // ---------- Zustand ----------
  let stand = '', t = 0, fest = undefined;   // t: Sekunden seit dem Abmarsch (davor negativ)
  let wach = 0, szene = -1, satz = -1, uebergeben = false, dabei = false, abschluss = false, heim = 0, schlagNr = null, treffer = null, sagt = 6, antwort = 0;
  let geraet = '', geraetTeile = [], takte = 0, letzterTakt = null, armT = 0, zeigtSchluessel = 0, sicht = false;
  let saison = ctx.jahreszeit?.key ?? 'sommer';
  let st = { fahne: false };
  try { st = { ...st, ...JSON.parse(localStorage.getItem(STORE)) }; } catch { /* leer */ }
  const sichern = (fertig) => { // fertig: Übergabe erlebt, nach dem Neuladen zählt derselbe Umzug nicht noch einmal
    Object.assign(st, { tag: spieltag(), um: Date.now(), geraet: geraet || st.geraet, takte: fertig ? 0 : takte, wach: fertig ? [] : haeuser.filter((h) => h.wach && h.ich).map((h) => h.i) });
    try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* voll oder gesperrt */ }
  };
  const vonVorhin = () => !!st.geraet && st.tag === spieltag() && Date.now() - (st.um ?? 0) < 12 * 60000;
  const geweckt = () => haeuser.reduce((n, h) => n + (h.ich ? 1 : 0), 0);
  const mitgemacht = () => !!geraet && (geweckt() >= ZIEL_HAEUSER || takte >= ZIEL_TAKTE);
  const sag = (wer, text, boese, secs = 3.2) => { if (nah(wer.mesh.position.x, wer.mesh.position.z) < 60) q().ansehen?.say(wer, text, boese, secs); };

  let bild = 0; // Dauer des letzten Bilds, für faires Treffen auch bei wenig Bildern je Sekunde
  // Uhr des Umzugs: läuft mit der Spielzeit; hält jemand sie an (zeit.fest zum Testen), läuft der Umzug trotzdem weiter
  function uhr(dt) {
    const roh = (zeit.stunde - AB) * SEK;
    if (zeit.festgehalten == null) { fest = undefined; return roh; }
    if (fest !== zeit.festgehalten) { fest = zeit.festgehalten; return roh; }
    return t + dt;
  }

  // ---------- Verkleiden ----------
  function anziehen(art) {
    for (const g of geraetTeile) g.removeFromParent();
    geraet = art;
    const m = ctx.player.mesh;
    dressPerson(m, 'nachthemd');
    geraetTeile = geraetBauen(m, art);
  }
  function ausziehen() {
    if (!geraet) return;
    for (const g of geraetTeile) g.removeFromParent();
    geraetTeile = []; geraet = '';
    schluessel.removeFromParent();
    const b = q().belohnungen, m = ctx.player.mesh;
    m.armL.rotation.z = 0;
    dressPerson(m, b?.has(OUTFIT_FROM[b.st.outfit]) ? b.st.outfit : '');
    b?.syncLook();
  }
  function ausgeben() {
    const erst = !geraet, i = GERAETE.findIndex(([id]) => id === geraet);
    const [id, was] = erst ? GERAETE[0] : GERAETE[(i + 1) % GERAETE.length];
    anziehen(id);
    TOENE[id]?.(0.5);
    if (erst) {
      sag(meister, wahl(['Do, s Hemd und d Zipfelchappe! Jetz bisch e Hemdglunki.', 'Schlupf ine! Un denn klöpfsch, was es Züg het!']), false, 4);
      q().toast(`👕 Nachthemd, Zipfelmütze und ${was} – R: Lärm machen, am besten im Takt der Trommeln`, 6);
      q().emit('hemdglunki', { was: 'hemd' });
    } else sag(meister, `Do, nimm d ${was}!`, false, 2.5);
    sichern();
  }
  const vorhin = { x: 0, z: 0 };
  const ortMeister = carry.spot({ x: 0, z: 0, r: 2.8, when: () => sicht && !['uebergabe', 'heim'].includes(stand) && meister.an,
    hint: () => (geraet ? `E: Lärmgerät tauschen (${GERAETE[(GERAETE.findIndex(([id]) => id === geraet) + 1) % 3][1]}) · R: Lärm machen` : 'E: Nachthemd, Zipfelmütze und Lärmgerät nehmen'),
    act: () => ausgeben(), alt: () => laerm() });
  // R überall beim Zug: der Ort wandert mit der Spielfigur, liegt aber weiter weg als jeder echte Ort daneben
  const ortLaerm = carry.spot({ x: 0, z: 0, r: 2.6, when: () => !!geraet && darfLaermen(), hint: () => 'R: Lärm machen', alt: () => laerm() });
  const darfLaermen = () => sicht && (stand !== 'heim');

  // ---------- Lärm und Takt ----------
  const beimZug = () => Math.min(...[fahne, leute[9], meister].map((l) => nah(l.x, l.z))) < 32;
  const amRathaus = () => nah(...vorTuer(5, 0)) < 13;
  function naechstesHaus(max = 13) {
    let best = null, bd = max;
    for (const h of haeuser) { if (h.wach) continue; const d = nah(h.x + h.nx * 3, h.z + h.nz * 3); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  function laerm() {
    if (!geraet || !darfLaermen()) return;
    TOENE[geraet](0.55);
    armT = 0.36;
    const n = Math.round((t - bild / 2) / SCHLAG), daneben = Math.max(0, Math.abs(t - bild / 2 - n * SCHLAG) - Math.min(0.08, bild / 2)); // gedrückt irgendwann im letzten Bild
    const trommeln = stand !== 'sammeln' && beimZug();
    const gut = trommeln && daneben < FENSTER && n !== letzterTakt;
    if (gut) letzterTakt = n;
    if (trommeln) treffer = { gut, t: 0.3 };
    if (stand === 'marsch' || (stand === 'rathaus' && !amRathaus())) {
      const h = naechstesHaus();
      if (!h) return;
      h.p = Math.max(0, Math.min(HAUS_WACH, h.p + (gut ? 1 : trommeln ? -0.4 : 0.15)));
      if (h.p >= HAUS_WACH) wecken(h, true);
    } else if (stand === 'rathaus') {
      if (gut) { takte++; if (takte === ZIEL_TAKTE) sichern(); }
      wach = Math.max(0, wach + (gut ? 0.034 : -0.012));
    }
  }
  function wecken(h, ich) {
    h.wach = true; h.t = 0; h.ich = ich; h.p = HAUS_WACH;
    h.g.visible = true;
    const [text, boese] = GEWECKT[h.i % GEWECKT.length];
    sag(h, text, !!boese, 5);
    if (!ich) return;
    const n = geweckt();
    q().toast(`💡 Haus geweckt! ${n < ZIEL_HAEUSER ? `Noch ${ZIEL_HAEUSER - n}` : n === ZIEL_HAEUSER ? 'Das reicht – jetzt weiter zum Rathaus' : `Schon ${n}`}`, 4);
    sichern();
    q().emit('hemdglunki', { was: 'geweckt', n });
  }

  // ---------- HUD ----------
  const hud = document.createElement('div');
  hud.id = 'glunki';
  hud.hidden = true;
  hud.innerHTML = '<i class="gp"></i><span></span><div class="gb"><i></i></div>';
  document.body.append(hud);
  const [hPunkt, hText, hBalken] = hud.children;
  let hudText = '';
  function zeigen(dt) {
    const an = !!geraet && sicht && ['sammeln', 'marsch', 'rathaus'].includes(stand) && (beimZug() || amRathaus()) && !ctx.player.car;
    if (hud.hidden === an) hud.hidden = !an;
    if (!an) return;
    let text, k = 0;
    if (stand === 'sammeln') text = `Abmarsch in ${Math.max(1, Math.ceil(-t))} s`;
    else if (stand === 'rathaus' && amRathaus()) { k = wach; text = `🏛️ Bürgermeister ${wach < 0.25 ? 'schnarcht' : wach < 0.5 ? 'dreht sich um' : wach < 0.8 ? 'brummelt' : 'ist gleich wach'}`; }
    else { const h = naechstesHaus(); k = h ? h.p / HAUS_WACH : 0; text = `${h ? '🏠 Hier schläft noch jemand' : '🏠 Weiter mit dem Zug'} · geweckt ${geweckt()}/${ZIEL_HAEUSER}`; }
    if (text !== hudText) hText.textContent = hudText = text;
    hBalken.firstChild.style.width = `${Math.round(k * 100)}%`;
    const p = stand === 'sammeln' ? 0 : 1 - Math.min(1, Math.abs(t / SCHLAG - Math.round(t / SCHLAG)) * 2.6);
    hPunkt.style.transform = `scale(${(0.55 + 0.6 * p).toFixed(2)})`;
    if (treffer && (treffer.t -= dt) <= 0) treffer = null;
    const cls = treffer ? (treffer.gut ? 'gp gut' : 'gp daneben') : 'gp';
    if (hPunkt.className !== cls) hPunkt.className = cls;
  }

  // ---------- Verkehr ----------
  const zugstrasse = new Set(world.data.roads.filter((s) => s.name === 'Rheinstraße' && s.type === 'living_street'));
  const gewendet = new WeakMap();
  let autos = [], takt = 0;
  function verkehr(dt) {
    if ((takt -= dt) <= 0) {
      takt = 0.25;
      const m = leute[10];
      autos = ctx.vehicles.filter((v) => Math.abs(v.x - m.x) < 320 && Math.abs(v.z - m.z) < 320);
      if (t > -70 && t < STRECKE / V + 25) for (const v of autos) { // auf der Zugstrecke: weg vom Zug, notfalls wenden
        const n = v.npc;
        if (!n?.graph || n.path || v === ctx.player.car) continue;
        const weg = n.graph.roads[n.road], z = weg?.pts[n.idx];
        if (!zugstrasse.has(weg) || !z || (gewendet.get(v) ?? -99) > t - 5 && gewendet.get(v) <= t) continue;
        if ((z[0] - v.x) * (m.x - v.x) + (z[1] - v.z) * (m.z - v.z) <= 0) continue;
        gewendet.set(v, t);
        n.dir = -n.dir;
        n.idx = Math.max(0, Math.min(weg.pts.length - 1, n.idx + n.dir));
        n.pass = null;
      }
    }
    for (const v of autos) { // niemanden anfahren
      if (!v.npc || Math.abs(v.speed) < 0.01) continue;
      const weit = v.k.halfLen + 2.5 + v.speed * 1.6;
      for (const l of leute) {
        if (!l.an) continue;
        const dx = l.x - v.x, dz = l.z - v.z, vor = dx * v.fx + dz * v.fz;
        if (vor > 0 && vor < weit && Math.abs(dx * v.fz - dz * v.fx) < v.k.halfW + 0.9) { v.speed = Math.max(0, v.speed - 14 * dt); if (vor < v.k.halfLen + 2.5) v.speed = 0; break; }
      }
    }
  }

  // ---------- Bewegung ----------
  function zielVon(l) { // [x, z, Blickpunkt x, z]
    if (stand === 'heim') return [421 + l.quer, -1712 - l.ab * 0.5];
    const s = t * V - l.ab;
    if (s < 0) return [...l.sam, BRUNNEN.x - 4.5, BRUNNEN.z - 1];
    if (s < STRECKE - 7) return ort(s, l.quer * Math.min(1, s / 6, Math.max(0.55, (STRECKE - 14 - s) / 6)));
    return [...l.rat, TO[0], TO[1]];
  }
  const vz = [0, 0];
  function bewegen(l, dt, setzen) {
    const [zx, zz, bx, bz] = zielVon(l);
    let gx = zx, gz = zz;
    if (stand === 'heim' && l.x < GASSE[0] + 0.5) { gx = GASSE[0] + 1.5; gz = GASSE[1] + l.quer * 0.4; }
    let dx = gx - l.x, dz = gz - l.z, d = Math.hypot(dx, dz);
    if (setzen || d > 22 && stand !== 'heim') { l.x = gx; l.z = gz; dx = dz = d = 0; l.facing = bx == null ? 0 : Math.atan2(bx - l.x, bz - l.z); if (bx == null) { const p = ort(t * V - l.ab + 1, l.quer); l.facing = Math.atan2(p[0] - l.x, p[1] - l.z); } }
    const v = d < 0.12 ? 0 : Math.min(stand === 'heim' ? 1.5 : 2.3, d * 2), alt = [l.x, l.z];
    if (v) { l.x += (dx / d) * v * dt; l.z += (dz / d) * v * dt; }
    // ausweichen: voneinander, von der Spielfigur, vom Ausrufer, von Fahrzeugen und Wänden
    if (sicht) {
      vz[0] = vz[1] = 0;
      const weg = (x, z, rad) => { const ex = l.x - x, ez = l.z - z, e = Math.hypot(ex, ez); if (e < rad && e > 0.01) { vz[0] += (ex / e) * (rad - e); vz[1] += (ez / e) * (rad - e); } };
      for (const o of leute) if (o !== l && o.an) weg(o.x, o.z, 0.62);
      if (!ctx.player.car) weg(spieler().x, spieler().z, 0.75);
      for (const a of ctx.braeuche.get('ausrufer')?.figuren ?? []) if (a.da) weg(a.x, a.z, 0.9);
      l.x += vz[0] * Math.min(1, dt * 6); l.z += vz[1] * Math.min(1, dt * 6);
      for (const a of autos) { const p = a.pushOut(l.x, l.z, 0.4, l.mesh.position.y); if (p) { l.x += p[0]; l.z += p[1]; } }
      const w = world.collide(l.x, l.z, 0.3);
      if (w) { l.x += w[0]; l.z += w[1]; }
    }
    const tempo = Math.hypot(l.x - alt[0], l.z - alt[1]) / Math.max(dt, 1e-4), geht = v > 0.25;
    const will = geht ? Math.atan2(dx, dz) : bx != null ? Math.atan2(bx - l.x, bz - l.z) : l.facing;
    l.facing += Math.atan2(Math.sin(will - l.facing), Math.cos(will - l.facing)) * Math.min(1, dt * 6);
    l.gang += ((geht ? 1 : 0) - l.gang) * Math.min(1, dt * 6);
    l.phase += dt * Math.max(2, Math.min(9, tempo * 3.8));
    if (stand === 'heim' && l.x > GASSE[0] && Math.hypot(zx - l.x, zz - l.z) < 2) l.an = l.mesh.visible = false;
  }
  function haltung(l, i) {
    const m = l.mesh, b = t / SCHLAG, k = b - Math.floor(b), hieb = Math.max(0, 1 - k * 3); // 1 beim Schlag
    animateWalk(m, l.phase, 0.42 * l.gang);
    const jubel = stand === 'feiern' && (szene < T_FAHNE + 12 || (Math.floor(b / 4) + i) % 3 === 0), still = stand === 'uebergabe' || (stand === 'sammeln' && (Math.floor(b / 6) + i) % 4) || stand === 'heim';
    m.armL.rotation.z = m.armR.rotation.z = 0;
    if (l.rolle === 'fahne') { m.armL.rotation.x = m.armR.rotation.x = -1.05; m.armL.rotation.z = 0.5; m.armR.rotation.z = -0.5; } else if (l.rolle === 'trommel') {
      const h = still ? 0 : hieb, h2 = still ? 0 : Math.max(0, 1 - ((k + 0.5) % 1) * 3);
      m.armR.rotation.x = -0.95 + (1 - h) * -0.45 * (still ? 0 : 1); m.armL.rotation.x = -0.95 - (1 - h2) * 0.45 * (still ? 0 : 1);
      m.armR.rotation.z = -0.3; m.armL.rotation.z = 0.3;
    } else if (l === meister) {
      if (schluessel.parent === m.armR) { m.armR.rotation.x = 0; m.armR.rotation.z = 2.75 + Math.sin(t * 5) * 0.12; } else if (stand === 'marsch') { m.armR.rotation.x = -2.2 + hieb * 0.5; }
      else if (stand === 'uebergabe' && satz >= 0 && SZENE[Math.min(satz, 6)][0] === 'z') m.armR.rotation.x = -1.3 + Math.sin(t * 7) * 0.25;
    } else if (jubel && !l.laterne) { m.armL.rotation.x = -2.7 + Math.sin(t * 9 + i) * 0.3; m.armR.rotation.x = -2.7 - Math.sin(t * 9 + i) * 0.3; } else if (!still || jubel) {
      if (l.rolle === 'topfdeckel') { m.armL.rotation.x = m.armR.rotation.x = -1.45; const a = 0.5 - 0.62 * (1 - hieb); m.armL.rotation.z = a; m.armR.rotation.z = -a; } else if (l.rolle === 'raetsche') { m.armR.rotation.x = -2.5; m.armR.rotation.z = Math.sin(t * 16 + i) * 0.3; } else { m.armR.rotation.x = -1.5 - hieb * 0.7; }
    }
    if (l.laterne) m.armL.rotation.x = -1.15 + Math.sin(l.phase) * 0.06;
    // im Takt wippen, wenn der Zug steht
    const wipp = !still && l.gang < 0.5 ? Math.abs(Math.sin(b * Math.PI)) * 0.05 : 0;
    m.position.set(l.x, world.groundAt(l.x, l.z, m.position.y) + wipp + (jubel ? Math.abs(Math.sin(t * 6 + i)) * 0.12 : 0), l.z);
    m.rotation.y = l.facing;
  }

  // ---------- Rathausbesetzung ----------
  function besetzung(dt) {
    if (stand === 'rathaus') {
      const da = nah(TO[0], TO[1]) < 45;
      // der Zug allein braucht gut eine Minute; ohne Spieler:in wartet die Zunft auf Nachzügler:innen
      wach = Math.min(t < SPAET && !da ? 0.85 : 1, wach + dt * (t > 480 ? 0.05 : t >= SPAET ? 0.02 : 0.011));
      if (wach >= 1) { stand = 'uebergabe'; szene = 0; satz = -1; }
      return;
    }
    if (szene < 0) return;
    const vorher = szene;
    szene += dt;
    const bei = (x) => vorher < x && szene >= x;
    lichtR.visible = szene > 0.2;
    if (bei(0.3)) sag({ mesh: { position: new THREE.Vector3(TO[0], RATHAUS_BB_TUER.y + 3.3, TO[1]) } }, 'Jo, jo, jo! I chumm jo scho!', true, 2.6);
    const m = burgi.mesh, raus = Math.min(1, Math.max(0, (szene - T_TUER) / 2)), rein = Math.min(1, Math.max(0, (szene - T_ENDE - 22) / 2.5)), w = raus - rein;
    tuerLicht.visible = szene > T_TUER - 0.4 && rein < 1;
    m.visible = w > 0;
    if (m.visible) {
      const k = 0.25 + 0.75 * w, x = TD[0] + (TO[0] - TD[0]) * k, z = TD[1] + (TO[1] - TD[1]) * k, dd = Math.hypot(x - TD[0], z - TD[1]);
      const unten = world.heightAt(TO[0], TO[1]);
      m.position.set(x, dd < 1.5 ? RATHAUS_BB_TUER.y + (unten - RATHAUS_BB_TUER.y) * Math.max(0, (dd - 0.75) / 0.75) : unten, z);
      m.rotation.y = TUER_RY + (rein > 0 ? Math.PI : 0);
      animateWalk(m, szene * 9, (raus < 1 || rein > 0) ? 0.45 : 0);
      const redet = stand === 'uebergabe' && satz >= 0 && SZENE[Math.min(satz, 6)][0] === 'b';
      m.armR.rotation.x = schluessel.parent === m.armR && satz >= 6 ? -1.3 : redet ? -1.1 + Math.sin(szene * 8) * 0.3 : m.armR.rotation.x;
      m.armL.rotation.x = redet && satz < 6 ? -0.7 + Math.sin(szene * 6 + 1) * 0.25 : m.armL.rotation.x;
      if (uebergeben && rein === 0) { m.armL.rotation.x = m.armR.rotation.x = -0.9; m.armL.rotation.z = 0.9; m.armR.rotation.z = -0.9; } else m.armL.rotation.z = m.armR.rotation.z = 0; // verschränkt schmollend die Arme
    }
    const i = Math.floor((szene - T_REDE) / SATZ);
    if (i !== satz && i >= 0 && i < SZENE.length) {
      satz = i;
      const [wer, text] = SZENE[i];
      sag(wer === 'b' ? burgi : meister, text, wer === 'b' && i < 6, SATZ - 0.1);
      if (i === 6) burgi.mesh.armR.add(schluessel);
    }
    if (bei(T_SCHLUESSEL)) {
      meister.mesh.armR.add(schluessel);
      uebergeben = true;
      dabei = nah(TO[0], TO[1]) < 26;
      const gut = dabei && mitgemacht();
      if (dabei) { st.fahne = true; sichern(); q().toast('🗝️ Der Bürgermeister rückt den Rathausschlüssel heraus!', 5); if (!gut) q().toast(geraet ? `Fürs Mitmachen zählt: ${ZIEL_HAEUSER} Häuser wecken oder vor dem Rathaus ${ZIEL_TAKTE}-mal den Takt treffen` : 'Fürs Mitmachen brauchst du Nachthemd und Lärmgerät', 7); }
      abschluss = gut;
    }
    if (bei(T_FAHNE)) {
      stand = 'feiern';
      sag(meister, 'S Rathus isch unser! D Fasnacht z Bellinge isch eröffnet! Narri –', false, 4);
      if (abschluss && nah(TO[0], TO[1]) < 26) { // der Schlüssel darf einmal in die eigene Hand
        for (const g of geraetTeile) g.visible = false;
        ctx.player.mesh.armR.add(schluessel);
        zeigtSchluessel = 9;
      }
    }
    if (bei(T_FAHNE + 2.2)) for (const l of [leute[3], leute[8], leute[12], leute[16]]) sag(l, 'Narro!', false, 2.5);
    if (bei(T_FAHNE + 4.5) && abschluss) sag(meister, `${name()}, heb en hoch, de Schlüssel! Des hesch dir verdient.`, false, 4);
    if (bei(T_ENDE) && dabei) {
      q().toast('🎉 Die Narren regieren im Rathaus bis Aschermittwoch!', 6);
      q().emit('hemdglunki', { was: 'uebergabe', mitgemacht: abschluss });
      sichern(true);
    }
    if (szene > T_FAHNE) { fahneHoch(Math.min(1, (szene - T_FAHNE) / 6)); }
  }

  // ---------- Beginn, Ende ----------
  function beginnen() {
    for (const h of haeuser) Object.assign(h, { wach: false, ich: false, p: 0, t: 0 }), (h.g.visible = false);
    wach = 0; szene = satz = -1; uebergeben = dabei = abschluss = false; takte = 0; letzterTakt = schlagNr = null; heim = zeigtSchluessel = 0;
    fahneHoch(0);
    lichtR.visible = tuerLicht.visible = burgi.mesh.visible = false;
    schluessel.removeFromParent();
    if (t > SPAET + 90) { // Fest fast vorbei: alles schon geschehen
      szene = T_ENDE + 30; stand = 'feiern'; uebergeben = true; lichtR.visible = true; fahneHoch(1); meister.mesh.armR.add(schluessel);
    }
    if (t > 0) for (const h of haeuser) if (VON_SELBST.has(h.i) && Math.hypot(h.x - fahneOrt()[0], h.z - fahneOrt()[1]) > 25 && laengs(h) < t * V) wecken(h, false);
    // nach dem Neuladen im selben Umzug: geweckte Häuser wieder da, Nachthemd und Gerät, sobald man beim Zug ist
    if (vonVorhin()) {
      takte = st.takte || 0;
      for (const i of st.wach || []) if (haeuser[i]) { Object.assign(haeuser[i], { wach: true, ich: true, t: 20 }); haeuser[i].g.visible = true; }
    }
    for (const l of leute) { l.an = l.mesh.visible = true; }
    welt.visible = true;
  }
  const fahneOrt = () => ort(Math.max(0, t * V));
  const laengs = (h) => { let b = 1e9, bs = 0; for (let s = 0; s < STRECKE; s += 3) { const [x, z] = ort(s), d = Math.hypot(x - h.x, z - h.z); if (d < b) { b = d; bs = s; } } return bs; };
  function aufraeumen() {
    stand = '';
    for (const l of leute) l.an = l.mesh.visible = false;
    burgi.mesh.visible = false;
    welt.visible = lichtR.visible = tuerLicht.visible = false;
    hud.hidden = true;
    schluessel.removeFromParent();
    if (geraet) { ausziehen(); q().toast(`Der Umzug ist vorbei. ${q().isDone('hemdglunki') ? 'Das Nachthemd hängt jetzt in deinem Schrank (Dorfpass, J).' : 'Das Nachthemd geht zurück an die Zunft.'}`, 5); }
    delete st.geraet;
    try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* egal */ }
    fahneHoch(st.fahne ? 1 : 0);
  }
  lichtR.visible = tuerLicht.visible = false;
  fahneHoch(st.fahne ? 1 : 0);

  // ---------- Festkalender ----------
  const TREFF = { x: 348.5, z: -1449.5, name: 'Narrebrunne z Bellinge' }, imKalender = { ...TREFF };
  ctx.feste.melde({
    id: 'hemdglunki', name: 'Hemdglunkiumzug', jahreszeit: 'winter', von: VON, bis: BIS, ort: imKalender,
    ansage: `Hüt isch Schmutzige Dunschdig! ${umZeit(VON).replace(/^a/, 'A')} träffe sich d Hemdglunki am Narrebrunne z Bellinge, ${umZeit(AB)} goht s ab zum Rathus, de Burgermeischter wecke. Nachthemd aa un ebbis zum Klöpfe mitbringe!`,
  });

  function trommeln() { // Schläge ein Stück im Voraus auf die Audiouhr legen
    const n = Math.floor((t + 0.12) / SCHLAG);
    if (n === schlagNr) return;
    const vorher = schlagNr;
    schlagNr = n;
    if (vorher === null || t < -1 || stand === 'uebergabe' || stand === 'heim') return;
    const l = leute[2], d = nah(l.x, l.z);
    if (d > 130 || document.hidden) return;
    const v = 0.55 * Math.min(1, 9 / (d + 6)) * (1 - d / 140), wann = Math.max(0, n * SCHLAG - t);
    TOENE.trommel(v, wann, n % 4 === 3);
    // dazu das Scheppern der anderen, jeden Schlag ein anderes Gerät
    if (n % 2 === 0) TOENE.topfdeckel(v * 0.35, wann + 0.02);
    if (n % 4 === 1) TOENE.raetsche(v * 0.4, wann + 0.03);
    if (n % 4 === 3) TOENE.glocke(v * 0.35, wann + 0.01);
  }

  const api = {
    BRUNNEN, TUER, TREFF, STRECKE, leute, haeuser, meister, burgi, naechstesHaus, laerm,
    get stand() { return stand; }, get t() { return t; }, get geraet() { return geraet; }, get geweckt() { return geweckt(); }, get takte() { return takte; },
    get wach() { return wach; }, get mitgemacht() { return mitgemacht(); }, get kopf() { const [x, z] = fahneOrt(); return { x, z }; },
    setSeason(key) {
      saison = key;
      stange.visible = key === 'winter';
      if (key !== 'winter') { if (stand) aufraeumen(); if (st.fahne) { st.fahne = false; try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* egal */ } } fahneHoch(0); }
    },
    update(dt, input, player) {
      if (saison !== 'winter') return;
      if (narrenfahne.visible && nah(TO[0], TO[1]) < 120) wehen(dt);
      const an = ctx.feste.laeuft('hemdglunki');
      if (!an && !stand) return;
      const neu = !stand;
      bild = dt;
      if (an) t = uhr(dt); else t += dt;
      if (neu) { stand = 'sammeln'; beginnen(); }
      // Abschnitte: die Uhr führt, die Übergabe läuft zu Ende, danach gehen alle heim
      if (stand === 'sammeln' && t >= 0) { stand = 'marsch'; if (!neu) sag(meister, 'Hemdglunki, Marsch! Narri – narro!', false, 4); }
      if (stand === 'marsch' && t * V > STRECKE + 4) stand = 'rathaus';
      if (!an && stand !== 'heim' && stand !== 'uebergabe' && !(szene >= 0 && szene < T_ENDE + 2)) {
        stand = 'heim';
        burgi.mesh.visible = tuerLicht.visible = false;
        if (nah(TO[0], TO[1]) < 60) sag(meister, 'So, ab ins Bett – oder in d Beiz! Bis morn, ihr Hemdglunki!', false, 5);
      }
      if (stand === 'heim' && ((heim += dt) > 45 || leute.every((l) => !l.an) || nah(TO[0], TO[1]) > 140)) return aufraeumen();

      if (neu) for (const l of leute) bewegen(l, dt, true); // gleich an ihren Platz
      const m = leute[10], d = nah(m.x, m.z);
      sicht = d < 220;
      // Ort im Kalender: unterwegs der Zug, damit Nachzügler:innen ihn auf der Karte finden
      const wo = stand === 'sammeln' ? TREFF : stand === 'marsch' ? { x: m.x, z: m.z, name: 'Rhiistroß Bellinge' } : { x: TUER.x + 5, z: TUER.z, name: 'Rathus Bellinge' };
      Object.assign(imKalender, wo);

      verkehr(dt);
      leute.forEach((l, i) => {
        if (!l.an) return;
        bewegen(l, dt);
        if (sicht) haltung(l, i); else l.mesh.position.set(l.x, world.heightAt(l.x, l.z), l.z);
      });
      ortMeister.x = meister.x; ortMeister.z = meister.z;
      ortLaerm.x = player.pos.x + 2.45; ortLaerm.z = player.pos.z;
      besetzung(dt);
      trommeln();

      // Häuser: der Zug weckt zwei selbst; Geweckte winken oder drohen und machen nach einer Weile wieder zu
      if (stand === 'marsch') for (const h of haeuser) if (!h.wach && VON_SELBST.has(h.i) && Math.hypot(h.x - m.x, h.z - m.z) < 9) wecken(h, h.p >= 2); // wer mitgelärmt hat, dem zählt es
      for (const h of haeuser) {
        if (!h.wach) { if (h.p > 0) h.p = Math.max(0, h.p - dt * 0.12); continue; }
        if (!h.g.visible) continue;
        h.t += dt;
        const boese = GEWECKT[h.i % GEWECKT.length][1];
        h.kopf.visible = h.t < 22;
        h.kopf.position.y = -0.35 * Math.max(0, 1 - h.t * 3);
        h.kopf.rotation.y = Math.sin(h.t * 1.3) * 0.25;
        h.arm.rotation.x = boese ? -1.3 + Math.sin(h.t * 14) * 0.35 : -1.45; h.arm.rotation.z = boese ? 0 : Math.sin(h.t * 9) * 0.5;
        if (h.t > 150) h.g.visible = false;
      }

      // Zurufe
      if (antwort > 0 && (antwort -= dt) <= 0) for (const i of [2, 9, 15]) sag(leute[i], 'Narro!', false, 2);
      if ((sagt -= dt) <= 0 && stand !== 'uebergabe' && stand !== 'heim') {
        sagt = 5 + Math.random() * 4;
        const l = wahl(leute), texte = stand === 'sammeln' ? SAMMELN : stand === 'marsch' ? UNTERWEGS : stand === 'rathaus' ? VORM_RATHAUS : FEIERN;
        if (nah(l.x, l.z) < 30 && !(stand === 'feiern' && szene < T_ENDE)) { const w = wahl(texte); sag(l, w, false, 2.8); if (w === 'Narri –') antwort = 1.1; }
      }

      // eigene Figur: Nachthemd an (auch für Mitspieler:innen), Arme beim Lärmen, Schlüssel hochhalten
      if (!geraet && d < 60 && stand !== 'heim' && vonVorhin()) anziehen(st.geraet);
      if (!geraet) return zeigen(dt);
      const p = player.mesh, look = ctx.multiplayer.look;
      dressPerson(p, 'nachthemd');
      if (look && look.o !== 'nachthemd') ctx.multiplayer.look = { ...look, o: 'nachthemd' };
      if (!(player.sip > 0) && !player.car) {
        const frei = !carry.held;
        p.armL.rotation.z = 0;
        if (zeigtSchluessel > 0) {
          p.armR.rotation.x = 0; p.armR.rotation.z = 2.8 + Math.sin(t * 6) * 0.1;
          if ((zeigtSchluessel -= dt) <= 0) { meister.mesh.armR.add(schluessel); for (const g of geraetTeile) g.visible = true; }
        } else if (armT > 0) {
          armT -= dt;
          const k = Math.sin(Math.min(1, 1 - armT / 0.36) * Math.PI);
          if (geraet === 'topfdeckel') { p.armR.rotation.x = p.armL.rotation.x = -1.45; p.armR.rotation.z = -0.5 * k + 0.12; p.armL.rotation.z = 0.5 * k - 0.12; } else if (geraet === 'raetsche') { p.armR.rotation.x = -2.5; p.armR.rotation.z = Math.sin(armT * 50) * 0.4; } else p.armR.rotation.x = -1.4 - Math.sin(armT * 36) * 0.5;
        } else if (geraet !== 'topfdeckel') p.armR.rotation.x = Math.min(p.armR.rotation.x, 0) - 0.75;
        else if (frei) p.armL.rotation.x -= 0.5, p.armR.rotation.x -= 0.5;
      }
      if (d > 260 && stand !== 'sammeln') { sichern(); ausziehen(); q().toast('Du hast den Umzug verlassen – Nachthemd und Lärmgerät warten bei der Zunft, bis du zurückkommst.', 5); }
      zeigen(dt);
    },
  };
  return api;
}
