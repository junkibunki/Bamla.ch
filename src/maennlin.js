// Kirchstraße 7 in Bamlach, das Anwesen von Männlins Straußi: Wohnhaus, Schopf und Scheune als eigenes Modell.
// - Wohnhaus: weißer Putz, steiles rotes Pfannendach (First nach LoD2, 49°), das nach Westen mit einem Aufschiebling
//   tief über das Obergeschoss herunterreicht; darauf zwei Schleppgauben (die lange über Garage und Eingang mit vier
//   Fenstern, die kürzere über dem Balkon), dazwischen ein Dachfenster, zwei Kamine. Im Erdgeschoss zum Hof die
//   Straußi mit Rundbogentor, Schriftzug und zwei Sprossenfenstern, daneben Garagentor, Fassboden und Kellerfenster;
//   darüber die Loggia mit Holzbalkon, Fenster mit hellen Gewänden und braunen Klappläden. Außentreppe zum
//   ummauerten Podest vor der Rundbogentür mit Sandsteinbogen, darüber das vorgezogene Vordach auf zwei Pfosten.
//   Südgiebel mit fünf Fenstern. Gartenseite nach einem Foto der Hofseite im Netz: Laubengang unter dem Dach, davor
//   im Nordosten eine erhöhte Terrasse mit Glasdach (in LoD2 ein Anbau); der Südostanbau wie die übrigen Seiten.
// - Schopf (zwischen Haus und Scheune): dunkle Bretterwand mit Tor und Tür, gemauerter Teil mit weißem Sturz und
//   zweiflügeligem Brettertor; sein Dach läuft mit Kehlen in das Scheunendach.
// - Scheune: weißer Westgiebel, zum Hof eine Bretterwand mit Toren unter dem gut 3 m weit vorgezogenen Dach.
// Vorlagen: LoD2 (LGL, Wände, First, Ostdach), Google Street View vom April 2022 (sechs Standorte an der Kirchstraße,
// daraus entzerrte Ansichten der Fassaden; die Standorte sind über die Hausecken eingemessen), Luftbild.
// Die Fenster leuchten abends (fensterlicht.js): oben wie ein Wohnhaus, die Stube wie ein Gasthaus, solange die
// Straußi offen ist (stubenlicht). Hof, Möbel und Spiel dazu: braeuche/straussi.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Parts } from './kirschgarten-ecke.js';
import { canvasTex } from './bauteile.js';
import { louverTex, boardTex, facade, fbox, fshape, lodWalls, roofSlabs } from './probstei.js';
import { fenster, fensterVerteilen } from './fensterlicht.js';

const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// Westfassade des Wohnhauses (LoD2): t von der Nordwestecke nach Süden, o vom Haus weg zum Hof
export const FASSADE = { a: [-45.58, 103.65], b: [-35.31, 125.24] };
const W = facade(FASSADE.a, FASSADE.b);
const HP = (t, o = 0) => W.at(t, o);
const LEN = W.len;                                   // 23,9 m
const OST = -10.15, OST_S = -12.13, OST_N = -15.45;  // Ostwand, Anbau Südost, Vorderkante der überdachten Terrasse im Nordosten
const T_N = 7.85, T_S = 18.5;                        // bis hier reicht die Terrasse, ab hier der Südostanbau
const FIRST_O = -6.1, FIRST = 11.45, KNICK = -1.05, TRAUFE = 0.85;
// Dachflächen des Wohnhauses als Höhe über o
const Wm = (o) => FIRST - 1.184 * (o - FIRST_O);                 // Westdach, steil
const Wk = (o) => Wm(KNICK) - 0.56 * (o - KNICK);                // Aufschiebling bis zur Traufe
const Em = (o) => FIRST - 1.08 * (FIRST_O - o);                  // Ostdach
const OST_TR = OST - 1.3, Ek = (o) => Em(OST) - 0.5 * (OST - o);  // Ostdach über dem Laubengang: flacher bis zur Traufkante
const GAUBE_O = -0.63, GAUBE_TR = -0.28, Dg = (o) => 7.06 - 0.5 * o; // Schleppgauben: Front, Traufkante, Dachfläche
const GAUBE_HI = (7.06 - Wm(FIRST_O) - 1.184 * FIRST_O) / (0.5 - 1.184); // wo Gauben- und Hauptdach sich treffen (o ≈ −4,1)
const GAUBEN = [[1.2, 6.96], [8.6, 18.9]];
const LOGGIA = [4.3, 8.15, -1.35], BALKON = [4.45, 7.1, 0.95], OG = 1.3; // Loggia t0, t1, Tiefe; Balkon t0, t1, Ausladung; Fußboden Obergeschoss
const PODEST = [15.6, 18.95, 1.3, 0.35], VORDACH = [15.7, 18.9, 1.75];   // Podest t0, t1, Tiefe, Höhe; Vordach t0, t1, Traufkante
const UMRISSE = [[-32.7, 106.9], [-40.4, 89.3]]; // Schwerpunkte der OSM-Umrisse von Wohnhaus und Scheune mit Schopf (skip-Overrides in strassen.js)
const HAUS = [950, 951, 959, 961];  // LoD2-Teile (roofs.json): Schopf, Haus Süd, Haus Nord, Scheune

// ---------- Texturen ----------
// heller, fein gekörnter Putz (128 px = 2 m)
const putzTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#f7f7f7'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) { const v = 234 + Math.random() * 21; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
}, true);
// Falzziegel: 3 Reihen und 4 Ziegel je Meter, Schatten an der Unterkante
const pfannenTex = () => canvasTex(128, 128, (g) => {
  const rh = 128 / 3, tw = 128 / 4;
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    const v = 200 + Math.random() * 55, c = (f) => `rgb(${v * f},${v * f},${v * f})`, grd = g.createLinearGradient(k * tw, 0, (k + 1) * tw, 0);
    grd.addColorStop(0, c(0.8)); grd.addColorStop(0.35, c(1)); grd.addColorStop(1, c(0.9));
    g.fillStyle = grd; g.fillRect(k * tw, r * rh, tw, rh);
  }
  g.fillStyle = 'rgba(40,28,22,0.5)';
  for (let r = 0; r < 3; r++) g.fillRect(0, (r + 1) * rh - 4, 128, 4);
}, true);
const bogen = (g, w, h, r) => { g.beginPath(); g.moveTo(0, h); g.lineTo(0, r); g.arc(w / 2, r, w / 2, Math.PI, 0); g.lineTo(w, h); g.closePath(); };
// verglastes Rundbogentor der Straußi (helles Holz, Sprossen) und die dunkle Haustür oben; dazu die Scheiben als Maske
const TOR_GLAS = [[14, 78, 46, 108], [68, 78, 46, 108]];
const torTex = (haustuer) => canvasTex(128, 232, (g) => {
  const holz = haustuer ? '#6a4026' : '#b07a42';
  bogen(g, 128, 232, 64); g.fillStyle = holz; g.fill();
  g.save(); bogen(g, 128, 232, 64); g.clip();
  g.fillStyle = haustuer ? '#4c2e1c' : '#3d4c54';
  for (const [x, y, w, h] of TOR_GLAS) g.fillRect(x, y, w, haustuer ? 142 : h + 36);
  g.fillStyle = '#3d4c54';
  g.beginPath(); g.arc(64, 64, 50, Math.PI, 0); g.lineTo(114, 68); g.lineTo(14, 68); g.fill();
  if (haustuer) for (const [x, y, w] of TOR_GLAS) g.fillRect(x + 7, y + 8, w - 14, 62);
  g.strokeStyle = holz; g.lineWidth = 4;
  for (let i = 1; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI; g.beginPath(); g.moveTo(64, 66); g.lineTo(64 + Math.cos(a) * 52, 66 + Math.sin(a) * 52); g.stroke(); }
  for (const y of haustuer ? [116] : [114, 150, 186]) { g.beginPath(); g.moveTo(14, y); g.lineTo(114, y); g.stroke(); }
  if (!haustuer) for (const x of [37, 91]) { g.beginPath(); g.moveTo(x, 78); g.lineTo(x, 222); g.stroke(); }
  g.fillStyle = 'rgba(232,238,240,0.16)'; g.fillRect(20, 84, 12, 100); g.fillRect(74, 84, 12, 100);
  g.restore();
});
const torMaske = () => canvasTex(128, 232, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 232);
  g.fillStyle = '#fff';
  for (const [x, y, w, h] of TOR_GLAS) g.fillRect(x, y, w, h + 36);
  g.beginPath(); g.arc(64, 64, 50, Math.PI, 0); g.lineTo(114, 68); g.lineTo(14, 68); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 4;
  for (let i = 1; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI; g.beginPath(); g.moveTo(64, 66); g.lineTo(64 + Math.cos(a) * 52, 66 + Math.sin(a) * 52); g.stroke(); }
  for (const y of [114, 150, 186]) { g.beginPath(); g.moveTo(14, y); g.lineTo(114, y); g.stroke(); }
  for (const x of [37, 91]) { g.beginPath(); g.moveTo(x, 78); g.lineTo(x, 222); g.stroke(); }
});
// Schriftzug über dem Tor: „Männlins“ links, „Straussi“ rechts vom Bogen, je mit einer Traube
const schriftTex = () => canvasTex(512, 64, (g) => {
  g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '34px "Old English Text MT", "UnifrakturCook", "Lucida Blackletter", Georgia, serif';
  g.fillText('Männlins', 96, 36); g.fillText('Straussi', 424, 36);
  for (const [x, s] of [[188, 1], [330, -1]]) {
    g.fillStyle = '#4a3a5c';
    for (let r = 0; r < 3; r++) for (let i = 0; i <= 2 - r; i++) { g.beginPath(); g.arc(x + (i - (2 - r) / 2) * 9, 30 + r * 8, 4.5, 0, 7); g.fill(); }
    g.fillStyle = '#5a7a3a'; g.beginPath(); g.ellipse(x + s * 8, 17, 10, 6, -0.5 * s, 0, 7); g.fill();
  }
});
const bretterTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#8a5632'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) { g.fillStyle = x % 16 ? '#7c4c2c' : '#95603a'; g.fillRect(x + 1, 0, 7, 128); g.fillStyle = '#5a3820'; g.fillRect(x, 0, 1, 128); }
});
const fassbodenTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#7a5232'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.strokeStyle = '#3a3a3c'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke();
  g.strokeStyle = '#5e3d22'; g.lineWidth = 1;
  for (let x = 20; x < 110; x += 15) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 120); g.stroke(); }
  g.fillStyle = '#3d2a1a';                                                       // geschnitzte Traube mit Blatt
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 3 - r; i++) { g.beginPath(); g.arc(64 + (i - (3 - r) / 2) * 13, 56 + r * 12, 6.5, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(74, 36, 15, 9, -0.5, 0, 7); g.fill();
});

// ---------- Geometrie ----------
// Dachplatte über ein ebenes konvexes Vieleck: oben Ziegel (UV in Metern, v die Falllinie hinauf), unten Holz, an den
// Kanten aus `kanten` (Index der Kante von pts[i] nach pts[i + 1] → Höhe) ein senkrechtes Stirnbrett
function platte(P, key, pts, kanten = {}, { dick = 0.14, unten = 'soffit' } = {}) {
  const n = V(0, 0, 0), N = pts.length;
  for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }
  n.normalize();
  const cw = n.y < 0;
  if (cw) n.negate();
  const e = UP.clone().addScaledVector(n, -n.y), h = e.lengthSq() < 1e-8 ? V(1, 0, 0) : new THREE.Vector3().crossVectors(e.normalize(), n);
  if (e.lengthSq() < 1e-8) e.set(0, 0, 1);
  const top = [], uv = [], bot = [];
  for (let i = 1; i < N - 1; i++) {
    const tri = cw ? [pts[0], pts[i + 1], pts[i]] : [pts[0], pts[i], pts[i + 1]];
    for (const p of tri) { top.push(p.x, p.y, p.z); uv.push(p.dot(h), p.dot(e)); }
    for (const p of [tri[0], tri[2], tri[1]]) bot.push(p.x - n.x * dick, p.y - n.y * dick, p.z - n.z * dick);
  }
  const mk = (pos, tex) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex || new Array((pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  };
  P.add(key, mk(top, uv));
  P.add(unten, mk(bot));
  const side = [];
  for (const i in kanten) {
    const a = pts[+i], b = pts[(+i + 1) % N], k = kanten[i], a2 = a.clone().setY(a.y - k), b2 = b.clone().setY(b.y - k);
    side.push(...[a, a2, b2, a, b2, b].flatMap((p) => [p.x, p.y, p.z]));
  }
  if (side.length) P.add('fascia', mk(side));
}
// Ebene y = a·x + b·z + c durch drei Punkte [x, y, z]
const ebene = (p, q, r) => {
  const n = new THREE.Vector3().subVectors(V(...q), V(...p)).cross(new THREE.Vector3().subVectors(V(...r), V(...p)));
  const a = -n.x / n.y, b = -n.z / n.y;
  return { a, b, c: p[1] - a * p[0] - b * p[2], y(x, z) { return this.a * x + this.b * z + this.c; } };
};
// konvexes Vieleck [[x, z] …] auf f(x, z) ≥ 0 beschneiden (f linear)
function schnitt(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(...p), fq = f(...q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const k = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  }
  return out;
}

export function buildMaennlin(scene, world) {
  const roofs = world.data.roofs;
  if (!roofs || HAUS.some((i) => !roofs.b[i])) return null;
  const H = (x, z) => world.heightAt(x, z);
  const rough = putzTex(), pfannen = pfannenTex(), louver = louverTex(), boards = boardTex(), bretter = bretterTex(), tor = torTex(false), maske = torMaske();
  rough.repeat.set(0.5, 0.5);
  const dach = (c) => lambert(c, { map: pfannen, side: THREE.DoubleSide });
  const mats = {
    wall: lambert(0xfbf9f1, { map: rough, side: THREE.DoubleSide }), barnWall: lambert(0xf6f3ea, { map: rough, side: THREE.DoubleSide }),
    plinth: lambert(0xa8a49a), sand: lambert(0xdcd2b8), frame: lambert(0x7a4a2c), stubeHolz: lambert(0x8a5630),
    shutter: lambert(0xb27c54, { map: louver }), shutterD: lambert(0x6e4c38, { map: louver }), tile: dach(0xdc7654), tileAlt: dach(0xd27252), tileBarn: dach(0xcc7052), ridge: lambert(0xb85c40),
    soffit: lambert(0x56402f, { side: THREE.DoubleSide }), fascia: lambert(0x4c382b, { side: THREE.DoubleSide }), rafters: lambert(0x6a4a34, { side: THREE.DoubleSide }),
    holz: lambert(0xa8693c), holzHell: lambert(0xb9814e, { side: THREE.DoubleSide }), post: lambert(0x5a3a26),
    glass: fenster(lambert(0x2a3440), 'haus'), curtain: fenster(lambert(0xe8e6de), 'haus', { staerke: 0.7 }), dark: lambert(0x2a2622),
    stubeAn: fenster(lambert(0x3d4c54), 'gasthaus'), stubeAus: lambert(0x3d4c54),
    torAn: fenster(lambert(0xffffff, { map: tor, alphaTest: 0.5 }), 'gasthaus', { maske }), torAus: lambert(0xffffff, { map: tor, alphaTest: 0.5 }),
    haustuer: lambert(0xffffff, { map: torTex(true), alphaTest: 0.5 }), schrift: lambert(0xffffff, { map: schriftTex(), alphaTest: 0.4 }),
    garage: lambert(0xffffff, { map: bretter }), fass: lambert(0xffffff, { map: fassbodenTex() }),
    boards: lambert(0x66483a, { map: boards, side: THREE.DoubleSide }), gate: lambert(0x8a5a40, { map: boards }), beam: lambert(0x3a2a20), iron: lambert(0x3a3a3c),
    granit: lambert(0xa9a59c), chimney: lambert(0x6e665e), metal: lambert(0x4a382c), zink: lambert(0xb4bcc0), schild: lambert(0x2e4634),
    geranie: lambert(0xc4453a), petunie: lambert(0xd0409a), laub: lambert(0x4a7a3a), glasdach: lambert(0xcfdde2, { side: THREE.DoubleSide, transparent: true, opacity: 0.55 }), gelaender: lambert(0xa06e42, { map: boards, side: THREE.DoubleSide }), laube: lambert(0x7a5232), sockel: lambert(0xb9b5ab), lampe: lambert(0xffe2a0, { emissive: 0xffb040, emissiveIntensity: 0.9 }), bild: lambert(0xcbb894), tafel: lambert(0xf4f2ea),
  };
  const P = new Parts();
  const p3 = (t, o, y) => { const [x, z] = HP(t, o); return V(x, y, z); };
  // senkrechte Wandfläche: pts = [[u, y] …] in der Ebene der Fassade F (u ab F.a), o nach außen versetzt
  const wand = (F, key, pts, o = 0) => fshape(P, F, key, new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y))), 0, 0, o);
  const plane = (F, key, w, h, u, y, o) => { const [x, z] = F.at(u, o); P.add(key, new THREE.PlaneGeometry(w, h).rotateY(F.ry).translate(x, y, z)); };
  const quer = (t, o0 = 0, o1 = -20) => facade(HP(t, o0), HP(t, o1));              // Schnitt quer durchs Haus: u = Abstand von o0 nach Osten

  // Fenster: Scheibe, Gardinen, Rahmen mit Kämpfer, helles Gewände mit Bank, Klappläden
  function fensterAt(F, u, y0, w, h, { laden = 0.5, laeden = 'shutter', glas = ['glass'], gard = true, gew = 'sand', rahmen = 'frame', o = 0, sprossen = 0 } = {}) {
    const yc = y0 + h / 2;
    for (const k of glas) fbox(P, F, k, w, h, 0.02, u, yc, o + 0.012);
    if (gard) for (const s of [-1, 1]) fbox(P, F, 'curtain', w * 0.2, h * 0.86, 0.01, u + s * w * 0.31, yc + h * 0.02, o + 0.027);
    if (gew) {
      for (const s of [-1, 1]) fbox(P, F, gew, 0.12, h + 0.24, 0.06, u + s * (w / 2 + 0.06), yc, o + 0.03);
      fbox(P, F, gew, w + 0.24, 0.12, 0.06, u, y0 + h + 0.06, o + 0.03);
      fbox(P, F, gew, w + 0.34, 0.07, 0.15, u, y0 - 0.035, o + 0.075);
    }
    const b = sprossen ? 0.09 : 0.06;
    for (const s of [-1, 1]) fbox(P, F, rahmen, b, h, 0.05, u + s * (w / 2 - b / 2), yc, o + 0.04);
    for (const y of [y0 + h - b / 2, y0 + b / 2]) fbox(P, F, rahmen, w, b, 0.05, u, y, o + 0.04);
    if (w > 0.6) fbox(P, F, rahmen, 0.06, h, 0.05, u, yc, o + 0.045);
    if (sprossen) for (let i = 1; i <= sprossen; i++) fbox(P, F, rahmen, w, 0.035, 0.04, u, y0 + (h * i) / (sprossen + 1), o + 0.04);
    else if (h > 1) fbox(P, F, rahmen, w, 0.05, 0.05, u, y0 + h * 0.7, o + 0.045);
    if (laden) for (const s of [-1, 1]) fbox(P, F, laeden, laden, h + 0.08, 0.04, u + s * (w / 2 + (gew ? 0.13 : 0.01) + laden / 2), yc, o + 0.05);
  }

  // ================= Wohnhaus: Wände =================
  const GB = -2.1;                                                                // Wandfuß unter dem Gelände
  const [L0, L1, LT] = LOGGIA, [B0, B1, BA] = BALKON, BR = OG + 0.95;             // Brüstung des Balkons
  wand(W, 'wall', [[0, GB], [LEN, GB], [LEN, Wk(0) - 0.03], [L1, Wk(0) - 0.03], [L1, BR], [B1, BR], [B1, OG], [B0, OG], [B0, BR], [L0, BR], [L0, Wk(0) - 0.03], [0, Wk(0) - 0.03]]);
  wand(facade(HP(L0, LT), HP(L1, LT)), 'wall', [[0, OG], [L1 - L0, OG], [L1 - L0, 4.2], [0, 4.2]]);         // Rückwand der Loggia
  for (const t of [L0, L1]) wand(quer(t), 'wall', [[0, OG], [-LT, OG], [-LT, 4.2], [0, 4.2]]);              // ihre Wangen
  fbox(P, W, 'wall', L1 - L0, 0.18, -LT, (L0 + L1) / 2, OG - 0.09, LT / 2);                                 // Boden der Loggia
  const giebel = (ost) => [[0, Wk(0) - 0.03], [-KNICK, Wm(KNICK) - 0.03], [-FIRST_O, FIRST - 0.03], [-ost, Em(ost) - 0.04]];
  wand(quer(LEN), 'wall', [[0, GB], ...giebel(OST_S), [-OST_S, GB]]);                                       // Südgiebel
  wand(quer(0), 'wall', [[0, GB], ...giebel(OST), [-OST, GB]]);                                             // Nordgiebel
  const rechteckWand = (F, y0, y1) => wand(F, 'wall', [[0, GB], [F.len, GB], [F.len, y1], [0, y0]]);
  rechteckWand(facade(HP(LEN, OST_S), HP(T_S, OST_S)), Em(OST_S) - 0.04, Em(OST_S) - 0.04);                 // Anbau Südost
  rechteckWand(facade(HP(T_S, OST_S), HP(T_S, OST)), Em(OST_S) - 0.04, Em(OST) - 0.04);
  const OSTW = facade(HP(T_S, OST), HP(0, OST));
  rechteckWand(OSTW, Em(OST) - 0.04, Em(OST) - 0.04);                                                       // Ostwand zum Garten
  // Gauben: Front und Wangen
  const wange = (t) => wand(quer(t), 'wall', [[-GAUBE_O, Wk(GAUBE_O) - 0.05], [-GAUBE_O, Dg(GAUBE_O) - 0.03], [-GAUBE_HI, Dg(GAUBE_HI) - 0.03], [-KNICK, Wm(KNICK) - 0.05]]);
  const GF = GAUBEN.map(([t0, t1]) => { wange(t0); wange(t1); const F = facade(HP(t0, GAUBE_O), HP(t1, GAUBE_O)); wand(F, 'wall', [[0, Wk(GAUBE_O) - 0.05], [F.len, Wk(GAUBE_O) - 0.05], [F.len, Dg(GAUBE_O) - 0.03], [0, Dg(GAUBE_O) - 0.03]]); return F; });

  // ================= Wohnhaus: Dach =================
  const VN = -0.35, VS = LEN + 0.4;                                               // Ortgang Nord / Süd
  const feld = (key, t0, t1, o0, o1, y, kanten, opt) => platte(P, key, [p3(t0, o0, y(o0)), p3(t1, o0, y(o0)), p3(t1, o1, y(o1)), p3(t0, o1, y(o1))], kanten, opt);
  const TJ = 7.7;                                                                 // Nordteil mit älteren Ziegeln
  const teile = (t0, t1, fn) => { if (t0 < TJ) fn('tileAlt', t0, Math.min(t1, TJ), t0 === VN, false); if (t1 > TJ) fn('tile', Math.max(t0, TJ), t1, false, t1 === VS); };
  const ORT = 0.24;                                                               // Ortgangbrett
  // Westen: oben durchgehend, zwischen und neben den Gauben bis zum Aufschiebling, davor der Streifen bis zur Traufe
  teile(VN, VS, (k, a, b, n, s) => feld(k, a, b, FIRST_O, GAUBE_HI, Wm, { ...(n && { 3: ORT }), ...(s && { 1: ORT }) }));
  for (const [a, b] of [[VN, GAUBEN[0][0]], [GAUBEN[0][1], GAUBEN[1][0]], [GAUBEN[1][1], VS]]) teile(a, b, (k, a2, b2, n, s) => {
    feld(k, a2, b2, GAUBE_HI, KNICK, Wm, { ...(n && { 3: ORT }), ...(s && { 1: ORT }) });
    feld(k, a2, b2, KNICK, GAUBE_O, Wk, { ...(n && { 3: ORT }), ...(s && { 1: ORT }) });
  });
  const [V0, V1, VT] = VORDACH, STIRN = Wk(TRAUFE) - 3.8;                         // Stirnbrett des Traufkastens
  teile(VN, V0, (k, a, b, n) => feld(k, a, b, GAUBE_O, TRAUFE, Wk, { 2: STIRN, ...(n && { 3: STIRN }) }));
  feld('tile', V0, V1, GAUBE_O, TRAUFE, Wk);
  feld('tile', V1, VS, GAUBE_O, TRAUFE, Wk, { 2: STIRN, 1: STIRN });
  feld('tile', V0, V1, TRAUFE, VT, Wk, { 1: 0.45, 2: 0.5, 3: 0.45 });        // Vordach über dem Eingang
  // Traufkasten: waagrechte Untersicht, über der Loggia aus hellem Holz
  for (const [a, b, k, o0] of [[VN, L0, 'soffit', 0], [L0, L1, 'holzHell', LT], [L1, VS, 'soffit', 0]]) fbox(P, W, k, b - a, 0.04, TRAUFE - o0, (a + b) / 2, 3.82, (TRAUFE + o0) / 2);
  fbox(P, W, 'soffit', V1 - V0, 0.04, VT - TRAUFE, (V0 + V1) / 2, Wk(VT) - 0.48, (VT + TRAUFE) / 2);
  // Schleppgauben: Dach mit Traufbrett und Untersicht
  GAUBEN.forEach(([t0, t1], i) => {
    feld(i ? 'tile' : 'tileAlt', t0 - 0.25, t1 + 0.25, GAUBE_HI, GAUBE_TR, Dg, { 1: 0.2, 2: 0.3, 3: 0.2 });
    fbox(P, W, 'soffit', t1 - t0 + 0.5, 0.04, GAUBE_TR - GAUBE_O, (t0 + t1) / 2, Dg(GAUBE_TR) - 0.27, (GAUBE_TR + GAUBE_O) / 2);
  });
  // Osten: Hauptdach, Traufe an der Ostwand, weiter hinunter über den Südostanbau, Pultdach des Nordostanbaus
  teile(VN, VS, (k, a, b, n, s) => feld(k, a, b, OST, FIRST_O, Em, { ...(n && { 3: ORT }), ...(s && { 1: ORT }) }));
  teile(VN, T_S - 0.3, (k, a, b, n) => feld(k, a, b, OST_TR, OST, Ek, { 0: 0.25, ...(n && { 3: ORT }), ...(b > TJ && { 1: 0.2 }) }));
  feld('tile', T_S - 0.3, VS, OST_S - 0.5, OST, Em, { 0: 0.22, 1: ORT, 3: ORT });
  { const [ax, az] = HP(VN - 0.05, FIRST_O), [bx, bz] = HP(VS + 0.05, FIRST_O);  // First
    P.add('ridge', new THREE.CylinderGeometry(0.13, 0.13, Math.hypot(bx - ax, bz - az), 8).rotateZ(Math.PI / 2).rotateY(-Math.atan2(bz - az, bx - ax)).translate((ax + bx) / 2, FIRST + 0.04, (az + bz) / 2)); }
  // Kamine (Lage aus zwei Standorten eingemessen), Dachfenster zwischen den Gauben und auf dem Ostdach (Luftbild)
  for (const [t, o, top] of [[15.7, -4.2, 11.5], [18.9, -6.55, 12.6]]) {
    const y0 = Math.min(Wm(o), Em(o)) - 0.6, [x, z] = HP(t, o);
    P.add('chimney', new THREE.BoxGeometry(0.6, top - y0, 0.6).rotateY(W.ry).translate(x, (top + y0) / 2, z));
    P.add('beam', new THREE.BoxGeometry(0.78, 0.1, 0.78).rotateY(W.ry).translate(x, top + 0.05, z));
  }
  const dachfenster = (t, o, y, w = 0.8, l = 1.1) => {
    const a = p3(t, o, y(o)), up = p3(t, o - 0.5, y(o - 0.5)).sub(a).normalize(), x = V(W.t[0], 0, W.t[1]), n = new THREE.Vector3().crossVectors(x, up);
    if (n.y < 0) { n.negate(); x.negate(); }
    const m = new THREE.Matrix4().makeBasis(x, up, n).setPosition(a.addScaledVector(n, 0.04));
    P.add('beam', new THREE.BoxGeometry(w, l, 0.08).applyMatrix4(m));
    P.add('dark', new THREE.BoxGeometry(w - 0.14, l - 0.14, 0.1).applyMatrix4(m));
  };
  dachfenster(7.78, -2.5, Wm);
  dachfenster(3.2, -2.9, Dg);
  for (const [t, o] of [[15.6, -8.3], [12.4, -8.0], [6.3, -7.8], [3.3, -7.8]]) dachfenster(t, o, Em);
  // Fallrohre: Südwestecke, am Vordach, an den Gauben
  const rohr = (t, o, y0, y1) => { const [x, z] = HP(t, o); P.add('metal', new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 6).translate(x, (y0 + y1) / 2, z)); };
  rohr(LEN - 0.12, 0.12, H(...HP(LEN, 0.3)) - 0.2, 3.8);
  rohr(V1 - 0.35, PODEST[2] + 0.12, H(...HP(V1, 1.5)) - 0.2, Wk(VT) - 0.4);
  for (const [t0, t1] of GAUBEN) rohr(t1 + 0.12, GAUBE_O + 0.1, Wk(GAUBE_O) - 0.1, Dg(GAUBE_TR) - 0.25);
  for (const [a, b, o] of [[VN, V0, TRAUFE], [V0, V1, VT], [V1, VS, TRAUFE]]) fbox(P, W, 'metal', b - a, 0.1, 0.12, (a + b) / 2, Wk(o), o + 0.06); // Dachrinne

  // ================= Hofseite: Erdgeschoss mit Straußi =================
  const hof = H(...HP(4, 0.5));
  // Rundbogentor (an / aus je einmal: stubenlicht schaltet um), Schriftzug, zwei Sprossenfenster mit Geranien, Wandleuchten
  const TOR = [4.11, 1.38, 1.05];                                                 // Mitte, Breite, Scheitel
  for (const k of ['torAn', 'torAus']) plane(W, k, TOR[1], TOR[2] - hof + 0.05, TOR[0], (TOR[2] + hof - 0.05) / 2, 0.03);
  plane(W, 'schrift', 3.9, 0.49, TOR[0], 0.93, 0.025);
  for (const u of [1.88, 6.45]) {
    fensterAt(W, u, -0.55, 0.92, 1.4, { laden: 0, gard: false, glas: ['stubeAn', 'stubeAus'], rahmen: 'stubeHolz', sprossen: 3 });
    fbox(P, W, 'holz', 0.9, 0.16, 0.18, u, -0.69, 0.2);                           // Geranienkasten
    for (let i = 0; i < 5; i++) { const [x, z] = HP(u - 0.34 + i * 0.17, 0.2); P.add(i % 2 ? 'laub' : 'geranie', new THREE.IcosahedronGeometry(0.11, 0).translate(x, -0.55 + (i % 2) * 0.03, z)); }
  }
  for (const u of [2.85, 5.27]) {
    fbox(P, W, 'iron', 0.05, 0.05, 0.16, u, 0.52, 0.08);
    fbox(P, W, 'iron', 0.13, 0.05, 0.13, u, 0.54, 0.17);
    fbox(P, W, 'lampe', 0.11, 0.2, 0.11, u, 0.41, 0.17);
    fbox(P, W, 'iron', 0.09, 0.04, 0.09, u, 0.29, 0.17);
  }
  fbox(P, W, 'frame', 0.38, 0.48, 0.03, 7.3, 0.25, 0.02); fbox(P, W, 'bild', 0.28, 0.38, 0.03, 7.3, 0.25, 0.03); // Bild neben dem Fenster
  fbox(P, W, 'tafel', 0.6, 0.42, 0.02, 5.55, -0.08, 0.02);                        // weiße Tafel mit den Öffnungszeiten
  for (const [a, b] of [[0, 3.4], [4.82, 8.38]]) for (let u = a; u < b - 0.01; u += 0.5) { // grau gestrichener Sockel
    const l = Math.min(0.5, b - u), g = H(...HP(u + l / 2, 0.3));
    fbox(P, W, 'sockel', l + 0.01, 0.75, 0.03, u + l / 2, g + 0.12, 0.015);
  }
  // Garagentor aus Brettern, Fassboden als Schild, Vitrine, Kellerfenster
  const gy = H(...HP(9.9, 0.3));
  plane(W, 'garage', 3.0, 1.1 - gy, 9.9, (1.1 + gy) / 2, 0.03);
  for (const s of [-1, 1]) fbox(P, W, 'sand', 0.1, 1.2 - gy, 0.05, 9.9 + s * 1.55, (1.2 + gy) / 2 - 0.05, 0.025);
  fbox(P, W, 'sand', 3.2, 0.1, 0.05, 9.9, 1.15, 0.025);
  { const [x, z] = HP(12.33, 0.06); P.add('fass', new THREE.CircleGeometry(0.41, 20).rotateY(W.ry).translate(x, 1.08, z)); }
  fbox(P, W, 'frame', 0.8, 0.5, 0.1, 12.33, 0.2, 0.05); fbox(P, W, 'dark', 0.68, 0.36, 0.02, 12.33, 0.22, 0.1);
  for (let i = 0; i < 4; i++) fbox(P, W, 'zink', 0.08, 0.22, 0.06, 12.09 + i * 0.16, 0.16, 0.09);            // Flaschen in der Vitrine
  fensterAt(W, 13.87, 0.09, 1.2, 1.07, { laden: 0, gard: false, sprossen: 1 });

  // ================= Hofseite: Obergeschoss, Loggia mit Balkon, Eingang =================
  const FY = 2.4, FH = 1.3;                                                       // Brüstung und Höhe der Fenster im Obergeschoss
  fensterAt(W, 1.45, FY, 1.0, FH);
  fensterAt(W, 3.1, FY, 0.9, FH, { laden: 0.42 });
  const LW = facade(HP(L0, LT), HP(L1, LT));                                      // Rückwand der Loggia: Balkontür und Fenster
  fensterAt(LW, 1.05, OG + 0.05, 0.95, 2.15, { laden: 0, gew: null });
  fensterAt(LW, 2.55, FY - 0.15, 1.5, FH + 0.15, { laden: 0, gew: null });
  // Balkon: Platte auf Kragbalken, Brüstung aus senkrechten Brettern mit Geländerholm
  fbox(P, W, 'post', B1 - B0, 0.16, BA, (B0 + B1) / 2, OG - 0.08, BA / 2);
  for (const u of [B0 + 0.15, (B0 + B1) / 2, B1 - 0.15]) fbox(P, W, 'post', 0.12, 0.14, BA + 0.1, u, OG - 0.23, BA / 2);
  const nb = Math.round((B1 - B0) / 0.24), bw = (B1 - B0) / nb;
  for (let i = 0; i < nb; i++) fbox(P, W, 'holz', bw - 0.03, 0.95, 0.03, B0 + bw * (i + 0.5), OG + 0.5, BA);
  for (const u of [B0, B1]) for (let i = 0; i < 4; i++) fbox(P, W, 'holz', 0.03, 0.95, BA / 4 - 0.03, u, OG + 0.5, (BA * (i + 0.5)) / 4);
  fbox(P, W, 'iron', B1 - B0 + 0.06, 0.04, 0.05, (B0 + B1) / 2, OG + 1.02, BA);
  // Fenster: das breite mit Rollladen über der Garage, zwei weitere, hinter dem Eingang zwei im Südteil
  fensterAt(W, 9.75, FY, 1.8, FH, { laden: 0.58 });
  for (const u of [12.63, 15.15, 19.78, 22.25]) fensterAt(W, u, FY, 1.02, FH, { laden: 0.55 });
  // Podest mit Brüstung, Außentreppe von Norden herauf, Rundbogentür im Sandsteinbogen, Pfosten des Vordachs
  const [P0, P1, PT, PY] = PODEST, PB = 1.25;
  fbox(P, W, 'wall', P1 - P0, PY - GB, PT, (P0 + P1) / 2, (PY + GB) / 2, PT / 2);
  fbox(P, W, 'granit', P1 - P0 - 0.2, 0.05, PT - 0.2, (P0 + P1) / 2 - 0.1, PY, PT / 2 - 0.1);
  fbox(P, W, 'wall', P1 - P0, PB - PY + 0.3, 0.2, (P0 + P1) / 2, (PB + PY - 0.3) / 2, PT - 0.1);              // Brüstung zum Hof und nach Süden, im Norden kommt die Treppe an
  fbox(P, W, 'wall', 0.2, PB - PY + 0.3, PT, P1 - 0.1, (PB + PY - 0.3) / 2, PT / 2);
  fbox(P, W, 'sand', P1 - P0 + 0.1, 0.06, 0.3, (P0 + P1) / 2, PB + 0.03, PT - 0.1);
  fbox(P, W, 'sand', 0.3, 0.06, PT, P1 - 0.1, PB + 0.03, PT / 2);
  const T0 = 13.9, fuss = H(...HP(T0, 0.6)), ns = Math.max(4, Math.round((PY - fuss) / 0.17)), lauf = (P0 - T0) / ns;
  for (let i = 0; i < ns; i++) { const y = fuss + ((PY - fuss) * (i + 1)) / ns; fbox(P, W, 'granit', lauf + 0.02, y - GB, 1.15, T0 + lauf * (i + 0.5), (y + GB) / 2, 0.62); }
  for (let i = 0; i <= 3; i++) fbox(P, W, 'post', 0.07, 0.95, 0.07, T0 + 0.1 + ((P0 - T0) * i) / 3, fuss + ((PY - fuss) * i) / 3 + 0.5, 1.2);
  { const [ax, az] = HP(T0, 1.2), [bx, bz] = HP(P0 + 0.2, 1.2), a = V(ax, fuss + 0.98, az), b = V(bx, PY + 0.98, bz), m = a.clone().add(b).multiplyScalar(0.5);
    const g = new THREE.BoxGeometry(0.09, 0.07, a.distanceTo(b)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize())); P.add('holz', g.translate(m.x, m.y, m.z)); }
  const TUER = [17.47, 1.28, 3.09];                                               // Mitte, Breite, Scheitel
  plane(W, 'haustuer', TUER[1], TUER[2] - PY, TUER[0], (TUER[2] + PY) / 2, 0.03);
  { const r = TUER[1] / 2, k = TUER[2] - r - PY, ring = new THREE.Shape();
    ring.moveTo(r + 0.3, 0); ring.lineTo(r + 0.3, k); ring.absarc(0, k, r + 0.3, 0, Math.PI, false); ring.lineTo(-r - 0.3, 0); ring.lineTo(-r, 0); ring.lineTo(-r, k); ring.absarc(0, k, r, Math.PI, 0, true); ring.lineTo(r, 0);
    fshape(P, W, 'sand', ring, TUER[0], PY, 0.035); }
  fbox(P, W, 'zink', 0.14, 0.2, 0.06, 16.25, 1.95, 0.03);                         // Klingel
  for (const u of [16.05, 18.4]) fbox(P, W, 'post', 0.16, Wk(VT) - 0.5 - PB, 0.16, u, (Wk(VT) - 0.5 + PB) / 2, PT - 0.1);
  fbox(P, W, 'post', V1 - V0 - 0.2, 0.18, 0.14, (V0 + V1) / 2, Wk(VT) - 0.59, PT - 0.1);
  // Gauben: Fenster mit Läden (lange Gaube nach Street View; in der kurzen ist nur das schmale Fenster zu sehen)
  for (const [u, w] of [[1.4, 0.7], [4.0, 0.9], [6.4, 0.9], [8.83, 0.9]]) fensterAt(GF[1], u, 5.55, w, 1.1, { laden: 0.42 });
  fensterAt(GF[0], 1.0, 5.55, 0.9, 1.1, { laden: 0.42 });
  fensterAt(GF[0], 3.0, 5.55, 0.9, 1.1, { laden: 0.42 });
  fensterAt(GF[0], 5.07, 5.55, 0.56, 1.1, { laden: 0 });

  // ================= Südgiebel, Ostseite, Nordgiebel =================
  const S = quer(LEN);
  for (const u of [3.24, 8.18]) { fensterAt(S, u, 2.5, 1.0, 1.25, { laden: 0.6 }); fensterAt(S, u, 5.2, 1.0, 1.2, { laden: 0.6 }); }
  fensterAt(S, 5.73, 7.8, 0.8, 1.1, { laden: 0.58 });
  // Gartenseite (Foto auf maennlin-bamlach.de): Laubengang aus dunklem Holz unter dem vorgezogenen Dach, Blumenkästen,
  // dahinter Türen und Fenster mit dunklen Läden, unten Fenster und Terrassentüren. Im Nordosten (LoD2: Anbau) die
  // erhöhte Terrasse unter einem Glasdach auf Pfosten.
  {
    const LG = 4.2, T = 1.2, L = OSTW.len - 0.6, n = 8, yp = Ek(OST - T) - 0.2;   // Boden des Laubengangs, Tiefe, Länge, Felder, Pfette
    fbox(P, OSTW, 'laube', L - 0.1, 0.14, T + 0.1, L / 2, LG - 0.07, T / 2);
    fbox(P, OSTW, 'laube', L - 0.1, 0.14, 0.12, L / 2, yp, T);
    for (let i = 0; i <= n; i++) {
      const u = 0.12 + ((L - 0.24) * i) / n;
      fbox(P, OSTW, 'laube', 0.13, yp - LG, 0.13, u, (yp + LG) / 2, T);
      fbox(P, OSTW, 'laube', 0.12, 0.16, T, u, LG - 0.22, T / 2);
      if (i < n) for (const k of [0, 1, 2, 3]) { const [x, z] = OSTW.at(u + (L / n) * 0.5 + (k - 1.5) * 0.17, T + 0.16); P.add(k % 2 ? 'laub' : 'petunie', new THREE.IcosahedronGeometry(0.17, 0).translate(x, LG + 0.7 - (k % 2) * 0.16, z)); }
    }
    wand(OSTW, 'gelaender', [[0.1, LG + 0.08], [L - 0.1, LG + 0.08], [L - 0.1, LG + 0.92], [0.1, LG + 0.92]], T);
    fbox(P, OSTW, 'laube', L - 0.1, 0.07, 0.1, L / 2, LG + 0.95, T);
    [1.2, 3.1, 5.0, 6.9, 8.8, 10.9, 12.9, 14.9, 16.8].forEach((u, i) => { const tuer = i % 3 === 0;
      fensterAt(OSTW, u, tuer ? LG + 0.05 : LG + 0.85, tuer ? 0.9 : 1.0, tuer ? 2.05 : 1.25, { laden: tuer ? 0 : 0.5, laeden: 'shutterD', gard: !tuer }); });
    for (const u of [1.6, 4.2, 9.2, 12.0, 16.4]) fensterAt(OSTW, u, FY, 1.05, FH, { laden: 0 });
    for (const u of [6.7, 14.2]) fensterAt(OSTW, u, OG + 0.3, 0.95, 2.1, { laden: 0, gard: false });
    // Terrasse: gemauerte Stufe über dem tieferen Gelände, Glasdach vom Laubengang hinunter auf drei Pfosten
    const TY = OG + 0.15, a = T_S - T_N + 0.1, tief = OST - OST_N, y0 = LG - 0.2, y1 = TY + 2.3;
    fbox(P, OSTW, 'wall', L + 0.6 - a, TY - GB, tief, (L + 0.6 + a) / 2, (TY + GB) / 2, tief / 2);
    fbox(P, OSTW, 'granit', L + 0.5 - a, 0.05, tief - 0.1, (L + 0.6 + a) / 2, TY, tief / 2);
    const [mx, mz] = OSTW.at((L + a) / 2, (T + tief) / 2);
    P.add('glasdach', new THREE.BoxGeometry(L - a, 0.05, Math.hypot(tief - T, y0 - y1)).rotateX(Math.atan2(y0 - y1, tief - T)).rotateY(OSTW.ry).translate(mx, (y0 + y1) / 2, mz));
    for (const u of [a + 0.1, (L + a) / 2, L - 0.1]) {
      fbox(P, OSTW, 'laube', 0.1, y1 - TY, 0.1, u, (y1 + TY) / 2, tief - 0.15);
      P.add('tafel', new THREE.BoxGeometry(0.06, 0.06, Math.hypot(tief - T, y0 - y1)).rotateX(Math.atan2(y0 - y1, tief - T)).rotateY(OSTW.ry).translate(...((q) => [q[0], (y0 + y1) / 2 + 0.03, q[1]])(OSTW.at(u, (T + tief) / 2))));
    }
    fbox(P, OSTW, 'laube', L - a, 0.1, 0.1, (L + a) / 2, y1 - 0.05, tief - 0.15);
  }
  // Südostanbau: ohne Aufnahmen der Fenster, wie die übrigen Seiten
  fensterAt(facade(HP(LEN, OST_S), HP(T_S, OST_S)), 2.7, FY, 1.02, FH);

  // ================= Scheune und Schopf =================
  const [schopf, , , scheune] = HAUS.map((i) => roofs.b[i]);
  const S_SW = [-55.79, 91.26], S_SO = [-30.19, 90.09], SCH = facade(S_SW, S_SO);  // Hofwand der Scheune, o nach Süden
  const C_NW = [-47.92, 93.79], C_SW = [-43.88, 102.86], SCP = facade(C_NW, C_SW); // Westwand des Schopfs, o zum Hof
  const eS = ebene([-56.05, 8.27, 85.24], [-30.49, 8.27, 84.05], [-55.79, 4.17, 91.26]), eN = ebene([-56.05, 8.27, 85.24], [-30.49, 8.27, 84.05], [-56.27, 3.13, 80.25]);
  const eW = ebene([-43.65, 7.89, 93.52], [-40.24, 7.89, 101.06], [-47.92, 3.19, 93.79]), eO = ebene([-43.65, 7.89, 93.52], [-40.24, 7.89, 101.06], [-39.03, 3.23, 93.23]);
  // LoD2-Wände, oben auf die Dachflächen gekappt (an der Verschneidung der beiden Dächer hat LoD2 eine Giebelwand, die es nicht gibt)
  const eP = ebene([-39.03, 2.82, 93.23], [-30.05, 2.8, 92.83], [-30.19, 4.08, 90.09]);                   // Pultdach hinter dem Schopf (LoD2)
  const unterDach = (x, z) => Math.max(Math.min(eS.y(x, z), eN.y(x, z)), Math.min(eW.y(x, z), eO.y(x, z)), eP.y(x, z)) - 0.03;
  const gekappt = (rec) => ({ ...rec, wall: rec.wall.map((v, i, w) => (i % 3 === 1 ? Math.min(v, unterDach(w[i - 1], w[i + 1])) : v)) });
  lodWalls(P, world, [gekappt(schopf), gekappt(scheune)], () => 'barnWall');
  const flaeche = (poly, e, kanten, opt) => { if (poly.length >= 3) platte(P, 'tileBarn', poly.map(([x, z]) => V(x, e.y(x, z), z)), kanten, { unten: 'rafters', ...opt }); };
  const SV = 3.2, CV = 1.0, FS = -6.03, NW = -11.02;                               // Vordach Scheune, Dachüberstand Schopf, First und Nordwand der Scheune
  const srect = (t0, t1, o0, o1) => [SCH.at(t0, o0), SCH.at(t1, o0), SCH.at(t1, o1), SCH.at(t0, o1)];
  flaeche(srect(-0.35, SCH.len + 0.35, NW - 0.5, FS), eN, { 0: 0.2, 1: 0.2, 3: 0.2 });
  // Süddach der Scheune samt Vordach, wo es höher liegt als das Schopfdach (Kehlen)
  const hoeher = (e, f) => (x, z) => e.y(x, z) - f.y(x, z);
  for (const r of [srect(-0.35, SCH.len + 0.35, FS, 0), srect(-0.35, 9.5, 0, SV)]) {
    flaeche(schnitt(r, hoeher(eS, eW)), eS);
    flaeche(schnitt(schnitt(r, hoeher(eW, eS)), hoeher(eS, eO)), eS);
  }
  // Schopfdach: Westfläche mit Überstand zum Hof, Ostfläche; beide laufen nach Norden in das Scheunendach
  const crect = (o0, o1) => [SCP.at(-9, o0), SCP.at(SCP.len + 0.06, o0), SCP.at(SCP.len + 0.06, o1), SCP.at(-9, o1)];
  flaeche(schnitt(crect(-4.01, CV), hoeher(eW, eS)), eW);
  flaeche(schnitt(crect(-8.9, -4.01), hoeher(eO, eS)), eO);
  { const a = SCP.at(-6.8, -4.01), b = SCP.at(SCP.len, -4.01);
    P.add('ridge', new THREE.CylinderGeometry(0.12, 0.12, Math.hypot(b[0] - a[0], b[1] - a[1]), 8).rotateZ(Math.PI / 2).rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, 7.93, (a[1] + b[1]) / 2));
    const c = SCH.at(-0.35, FS), d = SCH.at(SCH.len + 0.35, FS);
    P.add('ridge', new THREE.CylinderGeometry(0.12, 0.12, Math.hypot(d[0] - c[0], d[1] - c[1]), 8).rotateZ(Math.PI / 2).rotateY(-Math.atan2(d[1] - c[1], d[0] - c[0])).translate((c[0] + d[0]) / 2, 8.31, (c[1] + d[1]) / 2)); }
  roofSlabs(P, [{ roof: [scheune.roof[0]], wall: scheune.wall }], { key: 'tileBarn', eave: 0.3, verge: 0.2 }); // Pultdach hinter dem Schopf
  // Traufbretter am Hof: Scheune und Schopf, schräges Fallrohr von der Rinne zurück zur Giebelecke
  { const y = eS.y(...SCH.at(0, SV)); fbox(P, SCH, 'zink', 8.0, 0.1, 0.12, 3.7, y, SV + 0.05);
    const a = V(SCH.at(-0.2, SV)[0], y - 0.1, SCH.at(-0.2, SV)[1]), b = V(SCH.at(-0.1, 0.1)[0], hof + 2.3, SCH.at(-0.1, 0.1)[1]), m = a.clone().add(b).multiplyScalar(0.5);
    const g = new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())); P.add('zink', g.translate(m.x, m.y, m.z));
    P.add('zink', new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6).translate(b.x, hof + 1.05, b.z));
    fbox(P, SCP, 'zink', SCP.len - 0.6, 0.1, 0.12, SCP.len / 2 + 0.3, eW.y(...SCP.at(5, CV)), CV + 0.05); }
  // Hofwand der Scheune: Bretter, kleines Doppeltor, großes Scheunentor mit Schlupftür; Betonsockel am Westgiebel
  const sg = H(...SCH.at(4, 1)), sTop = eS.y(...SCH.at(0, 0)) - 0.03;
  wand(SCH, 'boards', [[0.02, sg - 0.4], [7.84, sg - 0.4], [7.84, sTop], [0.02, sTop]], 0.03);
  wand(facade([-47.98, 90.9], C_NW), 'boards', [[0, sg - 0.4], [2.89, sg - 0.4], [2.89, unterDach(...C_NW)], [0, unterDach(-47.98, 90.9)]], 0.03);
  const tor2 = (F, u, y0, w, h, key = 'gate') => {                                 // zweiflügeliges Brettertor mit Rahmen und Bändern
    wand(F, key, [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, y0 + h], [u - w / 2, y0 + h]], 0.05);
    for (const [du, dy, bw, bh] of [[-w / 2, h / 2, 0.1, h], [w / 2, h / 2, 0.1, h], [0, h, w + 0.1, 0.1], [0, h / 2, 0.05, h]]) fbox(P, F, 'beam', bw, bh, 0.05, u + du, y0 + dy, 0.07);
    for (const s of [-1, 1]) for (const dy of [0.35, h - 0.45]) fbox(P, F, 'iron', w * 0.36, 0.07, 0.02, u + s * w * 0.3, y0 + dy, 0.08);
  };
  tor2(SCH, 1.15, sg, 1.9, 2.45);
  tor2(SCH, 5.5, sg, 4.0, 3.3);
  fbox(P, SCH, 'beam', 0.85, 1.9, 0.02, 5.0, sg + 0.95, 0.085);                    // Schlupftür
  { const G = facade([-56.27, 80.25], S_SW); for (let u = 0; u < G.len; u += 1) fbox(P, G, 'plinth', Math.min(1, G.len - u) + 0.01, 0.9, 0.05, u + Math.min(1, G.len - u) / 2, H(...G.at(u + 0.5, 0.5)) + 0.1, 0.025); }
  // Westwand des Schopfs: Bretter mit hellerem Tor und Tür, Tafeln; gemauerter Teil mit weißem Sturz und Brettertor
  const cg = H(...SCP.at(5, 1)), cTop = eW.y(...SCP.at(0, 0)) - 0.03;
  wand(SCP, 'boards', [[0, cg - 0.4], [4.9, cg - 0.4], [4.9, cTop], [0, cTop]], 0.03);
  wand(SCP, 'gate', [[1.05, cg], [4.88, cg], [4.88, cg + 2.3], [1.05, cg + 2.3]], 0.05);
  for (const [u, y, w, h] of [[2.96, cg + 2.3, 3.9, 0.08], [1.05, cg + 1.15, 0.08, 2.3], [2.7, cg + 0.85, 0.05, 1.7], [3.6, cg + 0.85, 0.05, 1.7], [3.15, cg + 1.7, 0.95, 0.05]]) fbox(P, SCP, 'beam', w, h, 0.03, u, y, 0.07);
  fbox(P, SCP, 'schild', 0.62, 0.36, 0.03, 2.78, cg + 3.2, 0.06); fbox(P, SCP, 'schild', 0.78, 0.26, 0.03, 2.78, cg + 2.8, 0.06);
  fbox(P, SCP, 'wall', SCP.len - 4.9 + 0.1, 0.32, 0.1, (SCP.len + 4.9) / 2, 1.66, 0.05);
  tor2(SCP, 7.75, cg, 3.6, 1.45 - cg);
  { const [x, z] = HP(0.25, 0.14); P.add('zink', new THREE.CylinderGeometry(0.045, 0.045, 3.8 - hof, 6).translate(x, (3.8 + hof) / 2, z)); } // Fallrohr an der Hausecke

  // ---------- Zusammenbauen ----------
  const meshes = {}, gruppe = new THREE.Group();
  for (const k in P.geos) {
    const m = meshes[k] = new THREE.Mesh(mergeGeometries(P.geos[k]), mats[k]);
    m.castShadow = m.receiveShadow = true;
    gruppe.add(m);
  }
  scene.add(gruppe);
  fensterVerteilen(gruppe);                                                       // das Haus entsteht nach dem Start: Fenster hier einzeln verteilen
  for (const k of ['lampe', 'schrift']) meshes[k].castShadow = false;
  // Stube dunkel oder erleuchtet
  const stubenlicht = (an) => { for (const k of ['stube', 'tor']) { meshes[k + 'An'].visible = an; meshes[k + 'Aus'].visible = !an; } };
  stubenlicht(false);

  // Kollision: Umrisse nach LoD2 statt OSM (die OSM-Wände liegen bis zu 1 m daneben), Treppe und Podest
  const ringe = [
    [HP(0), HP(LEN), HP(LEN, OST_S), HP(T_S, OST_S), HP(T_S, OST), HP(T_N, OST), HP(T_N, OST_N), HP(0, OST_N)],
    [[-56.27, 80.25], S_SW, [-47.98, 90.9], C_NW, C_SW, [-36.31, 99.12], [-39.03, 93.23], [-30.05, 92.83], S_SO, [-30.73, 79.04]],
  ];
  UMRISSE.forEach((c, k) => {
    const bi = world.buildings.findIndex((r) => r.length > 2 && Math.hypot(r.reduce((s, p) => s + p[0], 0) / r.length - c[0], r.reduce((s, p) => s + p[1], 0) / r.length - c[1]) < 3);
    if (bi >= 0) { world.buildings[bi] = ringe[k]; world.addToGrid(ringe[k], bi); }
  });
  world.addObstacle([HP(T0, 0), HP(P1 + 0.05, 0), HP(P1 + 0.05, PT + 0.05), HP(P0, PT + 0.05), HP(T0, 1.25)], 2.4);
  for (const u of [16.05, 18.4]) world.addObstacle([HP(u - 0.1, PT - 0.2), HP(u + 0.1, PT - 0.2), HP(u + 0.1, PT), HP(u - 0.1, PT)], 5);

  // Geranien und Petunien stehen im Winter nicht draußen
  const setSeason = (key) => { for (const k of ['geranie', 'petunie']) meshes[k].visible = key !== 'winter'; };

  return { stubenlicht, setSeason, hof };
}
