// Eigenes Rebstück und eigene Straußi: das langfristige Ziel fürs Geld (Aufgaben 56 und 57, quests/rebstueck.js und
// quests/eigene-straussi.js).
//
// In der Welt: Am Südwestzipfel der Rebzeilen zwischen Alter Weinstraße und Im Rebgärtle (Luftbild: Rebfläche,
// südlich davon eine Wiese) steht ein altes Rebhäusle mit Schopf – das Häusle ist erfunden, solche Rebhäusle stehen
// im Markgräflerland in vielen Rebbergen. Am Schild davor pachtet man die 3,7 Ar Gutedel dahinter (neun Zellen der
// Rebflächen aus vineyards.json, vier Eckpfähle mit weinrotem Band); danach steht der eigene Name darauf.
//
// Der Kreislauf:
// 1. Pachten (E am Schild, zweimal drücken): einmalig 150 €.
// 2. Arbeit übers Jahr, je Jahreszeit einmal je Jahrgang, nur bei Tageslicht: Winter Reben schneiden, Frühling
//    binden, Sommer Laubarbeit – acht Rebstöcke mit einem gelben Zeiger darüber, je einmal E. Jede Arbeit bringt eine Kiste
//    Trauben mehr und eine Stufe Güte (Landwein → Qualitätswein → Kabinett → Spätlese) und 3 Punkte bei den Rebleuten
//    (Lese 3, Keltern 2 – ein ganzer Jahrgang 14, so viel wie vier bis fünf Aufträge).
// 3. Herbsten (Herbst, bei Tageslicht): Trauben abschneiden (E), je zwei Trauben eine Kiste (3 bis 6 Kisten). Die
//    Kisten trägt man zur Trotte bei Männlins Straußi in der Kirchstraße (braeuche/straussi.js). Dort keltert die
//    Winzerin im Lohn: 4 € je Kiste für Kelterlohn, Flaschen und Korken, dafür 4 Flaschen Gutedel in den Keller am
//    Rebhäusle (Regal unterm Schopf, zu sehen). Mit der Lese beginnt der nächste Jahrgang; die Reben tragen erst am
//    nächsten Spieltag wieder (zeit.js, alle 3 echten Stunden) – der Vorrat ist also knapp.
// 4. Verkaufen: am Keller eine Kiste mit 6 Flaschen packen (E) und zum Storchen tragen (2 bis 3,50 € je Flasche)
//    – oder in der eigenen Straußi ausschenken: 4 Gläser je Flasche zu 2,50 bis 4 €.
// 5. Eigene Straußi im Hof vor dem Rebhäusle, in vier Stufen (R an der Tür, zweimal drücken):
//    Besen und Schankerlaubnis (Schanktisch, Stehfass) → Tische und Bänke → Lichterkette (abends offen, mehr
//    Trinkgeld) → Holzofen (Zwiebelwaie). Öffnen (E an der Tür) geht von 11 bis 19 Uhr Spielzeit, mit Lichterkette bis
//    23 Uhr, nicht im Winter, und nur mit Wein im Keller. Es läuft dieselbe Schicht wie bei Männlins
//    (straussi-bedienung.js), auf eigene Rechnung; im Herbst heißt der junge Wein Neuer Süßer.
//
// Die Zahlen (Bestand Dezember 2026: Startgeld 20 €, Aufträge 5–18 € je Runde von 2–5 Minuten, also gut 100–150 € je
// Stunde; Fuhrpark 15–800 €; Läden 1,50–12 €; Cheats über 100 € kosten den Dorfpass):
//   Pacht Rebstück                          150 €   (gut eine Stunde Aufträge)
//   Kelterlohn und Flaschen                   4 €   je Kiste = 1 € je Flasche
//   Ertrag je Jahrgang                 12–24 Fl.    (3–6 Kisten × 4), höchstens ein Jahrgang je Spieltag
//   Flasche an den Storchen       2 / 2,50 / 3 / 3,50 €   je nach Güte: 24–84 € je Jahrgang
//   Glas in der eigenen Straußi   2,50 / 3 / 3,50 / 4 €   = 10–16 € je Flasche: 120–384 € je Jahrgang
//   Zwiebelwaie (ab Stufe 4)               4,50 €   Zutaten 2 € je Stück
//   Stufe 1 Besen und Schankerlaubnis        50 €   5 Gäste je Schicht (1 Stehfass)
//   Stufe 2 Tische und Bänke                100 €   8 Gäste
//   Stufe 3 Lichterkette                    120 €   10 Gäste, bis 23 Uhr, Trinkgeld × 1,25
//   Stufe 4 Holzofen                        250 €   12 Gäste, rund sechs von zehn bestellen Waie
//   Summe Rebstück und Ausbau               670 €
//   Trinkgeld                        bis 1 € je Gast  (0,50 €, wenn es dauert; nichts, wenn es fast zu spät ist)
// Voll ausgebaut bringt ein guter Jahrgang (24 Flaschen Spätlese, neun bis zehn Schichten zu je rund 60 € nach
// Abzug der Zutaten) etwa 600 €, über den Spieltag also rund 200 € je echte Stunde – mehr als Aufträge, aber durch
// die Lese gedeckelt: Für den ganzen Fuhrpark (2340 €) braucht es mindestens vier Spieltage. Ein Jahrgang ohne
// Ausbau und ohne Arbeit im Rebstück bringt beim Storchen nur 24 €; die ersten Stufen (10–30 € je Schicht) tragen
// den Ausbau langsam selbst.
// Spielstand: localStorage bamla.rebstueck. Schnittstelle für die Aufgaben: stand(), ort.
import * as THREE from 'three';
import { mat, box, cyl, canvasTex, texMat, drape } from '../bauteile.js';
import { euro } from '../carry.js';
import { zeit, spieltag } from '../zeit.js';
import { rowSegments } from '../vineyards.js';
import { STORCHEN } from '../laeden.js';
import { laterne } from '../nachtlicht.js';
import { Bedienung, garnitur, fass, besen, holzofen, schanktisch, lichterkette, schalter, rechteck } from '../straussi-bedienung.js';
import { STRAUSSI } from './straussi.js';

const STORE = 'bamla.rebstueck';
export const PACHT = 150, KELTERN = 4, FLASCHEN_JE_KISTE = 4, GLAS_JE_FLASCHE = 4, KISTE_WEIN = 6, WAIE = 4.5, ZUTATEN = 2;
export const STUFEN = [
  { preis: 50, name: 'Besen und Schankerlaubnis', gaeste: 5, neu: 'Schanktisch und Stehfass stehen im Hof – ab 11 Uhr darfst du den Besen raushängen' },
  { preis: 100, name: 'Tische und Bänke', gaeste: 8, neu: 'Drei Bierbänke im Hof – jetzt haben mehr Gäste Platz' },
  { preis: 120, name: 'Lichterkette', gaeste: 10, neu: 'Lichterkette überm Hof – jetzt darfst du bis 23 Uhr offen haben, und abends sitzt das Geld lockerer' },
  { preis: 250, name: 'Holzofen für Zwiebelwaie', gaeste: 12, neu: 'Der Holzofen ist gemauert – ab jetzt gibt es Zwiebelwaie' },
];
const GUETE = ['Landwein', 'Qualitätswein', 'Kabinett', 'Spätlese'];
const GLASPREIS = [2.5, 3, 3.5, 4], FLASCHENPREIS = [2, 2.5, 3, 3.5];
const ARBEIT = {
  winter: { key: 'schnitt', tun: 'Rebe schneiden', icon: '✂️', fertig: 'Die Reben sind geschnitten – je Stock bleibt eine Bogrebe', grund: 'Reben geschnitten' },
  fruehling: { key: 'binden', tun: 'Rebe anbinden', icon: '🪢', fertig: 'Alle Bogreben sind an den Draht gebunden', grund: 'Reben gebunden' },
  sommer: { key: 'laub', tun: 'Laub ausbrechen', icon: '🍃', fertig: 'Die Trauben hängen frei in der Sonne', grund: 'Laubarbeit im Rebstück' },
};
const STOECKE = 8;

// Lage: Rebstück = neun Zellen der Rebfläche, Rebhäusle und Hof auf der Wiese südlich davon
const FELD = { x0: -154.7, x1: -135.3, z0: -285.5, z1: -266.1 };
const HX = -156.5, HZ = -259.5;                      // Mitte des Rebhäusle (3,2 × 2,6 m, Tür nach Süden)
const SCHILD = [-152.2, -264.3];
const TUER = [HX, HZ + 2.2], KELLER = [HX + 2.9, HZ + 2.0];
laterne(HX - 0.75, -18.6, HZ + 1.5, { gr: 0.8 }); // Laterne an der Tür des Rebhäusle (vor dem Start gemeldet, nachtlicht.js)
export const REBSTUECK = { schild: SCHILD, tuer: TUER, name: 'Rebstück am Rebhäusle' };

function laden() {
  const leer = { pacht: false, name: '', arbeit: {}, fort: null, leseTag: null, lese: null, kisteQ: 0, flaschen: 0, glaeser: 0, guete: 0, gesamt: 0, stufe: 0, schichten: 0, umsatz: 0, verkauft: 0 };
  try { return { ...leer, ...JSON.parse(localStorage.getItem(STORE)) }; } catch { return leer; }
}

export default function (ctx) {
  const { scene, world, carry, quests } = ctx;
  const s = laden();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* privater Modus */ } };
  let season = ctx.jahreszeit?.key ?? 'sommer';
  const tag = () => zeit.nacht < 0.5;
  const NACHT = 'Z Nacht sieht mer d Räbe nit – kumm am Dag wieder';
  const gueteName = () => GUETE[Math.round(s.guete)];
  const glaeserDa = () => s.flaschen * GLAS_JE_FLASCHE + s.glaeser;

  // ---------- Rebstöcke: Stellen an den eigenen Zeilen ----------
  const vin = world.vineyards, half = (vin?.cell ?? 6.4) / 2;
  const zeilen = (vin?.cells ?? []).filter(([x, z]) => x > FELD.x0 && x < FELD.x1 && z > FELD.z0 && z < FELD.z1)
    .flatMap((c) => rowSegments(c, half)).filter(([x0, z0, x1, z1]) => Math.hypot(x1 - x0, z1 - z0) > 3);
  const stellen = []; // [x, z, Richtung der Zeile]
  for (let i = 0; i < 12; i++) {
    const seg = zeilen[Math.floor(((i + 0.5) / 12) * zeilen.length)];
    if (!seg) { stellen.push([FELD.x0 + 3 + (i % 4) * 4.5, FELD.z1 - 3 - Math.floor(i / 4) * 5, 0]); continue; }
    const [x0, z0, x1, z1] = seg, t = 0.3 + 0.4 * ((i * 0.618) % 1), l = Math.hypot(x1 - x0, z1 - z0);
    stellen.push([x0 + (x1 - x0) * t + ((z1 - z0) / l) * 0.45, z0 + (z1 - z0) * t - ((x1 - x0) / l) * 0.45, Math.atan2(x1 - x0, z1 - z0)]);
  }
  const yAt = (x, z) => world.heightAt(x, z);

  // ---------- Welt: Schild, Eckpfähle, Rebhäusle ----------
  const schildTex = canvasTex(256, 160, () => {});
  const malSchild = () => {
    const g = schildTex.image.getContext('2d');
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#6a1426'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 152);
    g.fillStyle = '#3a2a1a'; g.textAlign = 'center';
    if (s.pacht) {
      g.font = 'italic 24px Georgia, serif'; g.fillText('Rebstück', 128, 36);
      g.font = 'bold 40px Georgia, serif'; g.fillText((s.name || 'Winzer:in').slice(0, 14), 128, 84, 230);
      g.font = '22px Georgia, serif'; g.fillText(s.gesamt ? `${s.gesamt} Flaschen Gutedel` : 'Gutedel', 128, 122, 232);
      g.font = 'italic 17px Georgia, serif'; g.fillText('Bamlacher Rebberg', 128, 145);
    } else {
      g.font = 'bold 28px Georgia, serif'; g.fillText('Rebstück', 128, 44); g.fillText('zu verpachten', 128, 80);
      g.font = '21px Georgia, serif'; g.fillText('3,7 Ar Gutedel mit Rebhäusle', 128, 114, 232);
      g.font = 'bold 24px Georgia, serif'; g.fillStyle = '#6a1426'; g.fillText(`${PACHT} €`, 128, 144);
    }
    schildTex.needsUpdate = true;
  };
  malSchild();
  {
    const g = new THREE.Group(), [x, z] = SCHILD;
    for (const sx of [-0.7, 0.7]) box(g, 0.08, 1.9, 0.08, 0x5e3d22, sx, 0.95, 0);
    box(g, 1.7, 1.08, 0.05, 0x5e3d22, 0, 1.35, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), texMat(schildTex));
    p.position.set(0, 1.35, 0.03);
    g.add(p);
    g.position.set(x, yAt(x, z), z);
    scene.add(g);
    world.addObstacle(rechteck(x, z, 0, 0.85, 0.1), 1.9);
  }
  // Eckpfähle mit weinrotem Band (erst mit der Pacht)
  const pfaehle = new THREE.Group();
  for (const [x, z] of [[FELD.x0, FELD.z0], [FELD.x1, FELD.z0], [FELD.x1, FELD.z1], [FELD.x0, FELD.z1]]) {
    cyl(pfaehle, 0.05, 0.06, 1.9, 0x7a5a36, x, yAt(x, z) + 0.95, z, 6);
    cyl(pfaehle, 0.065, 0.065, 0.22, 0x8a1e3a, x, yAt(x, z) + 1.7, z, 6);
  }
  scene.add(pfaehle);

  // Rebhäusle: gekalkter Bruchstein auf Sockel, Ziegeldach, Brettertür, Fensterladen; Schopf mit Weinregal im Osten
  const y0 = yAt(HX, HZ);
  const R = new THREE.Group();
  R.position.set(HX, y0, HZ);
  scene.add(R);
  const L = (x, z) => [x - HX, yAt(x, z) - y0, z - HZ]; // Welt → lokal
  box(R, 3.3, 0.5, 2.7, 0x9a9186, 0, 0.1, 0);
  box(R, 3.2, 2.2, 2.6, 0xe9e2d0, 0, 1.3, 0);
  for (const sgn of [-1, 1]) {
    const d = box(R, 3.7, 0.09, 1.95, 0x8a4430, 0, 2.86, sgn * 0.75);
    d.rotation.x = sgn * 0.62;
  }
  for (const sx of [-1.58, 1.58]) {
    const giebel = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(1.3, 0), new THREE.Vector2(0, 0.93)]), { depth: 0.04, bevelEnabled: false }), mat(0xe9e2d0));
    giebel.rotation.y = Math.PI / 2;
    giebel.position.set(sx - 0.02, 2.4, 0);
    R.add(giebel);
  }
  box(R, 0.9, 1.85, 0.07, 0x6a4428, 0, 1.3, 1.32);                                // Tür
  for (const yy of [0.75, 1.9]) box(R, 0.8, 0.07, 0.09, 0x3a3a3c, 0, yy, 1.33);
  box(R, 0.07, 0.75, 0.6, 0x2f5a3a, -1.63, 1.55, 0.2);                            // grüner Laden im Westen
  box(R, 0.05, 0.05, 0.2, 0x2a2826, -0.75, 2.2, 1.4);                             // Laterne neben der Tür
  box(R, 0.14, 0.2, 0.14, mat(0xffe2a0, { emissive: 0xffb040, emissiveIntensity: 0.9 }), -0.75, 2.05, 1.5).castShadow = false;
  box(R, 1.2, 0.06, 0.34, 0x8a5a34, -1.0, 0.48, 1.55);                            // Bänkle vor dem Haus
  for (const sx of [-1.5, -0.5]) box(R, 0.06, 0.48, 0.3, 0x5e3d22, sx, 0.24, 1.55);
  world.addObstacle(rechteck(HX, HZ, 0, 1.65, 1.35), 3.4);
  // Schopf: Pultdach auf zwei Pfosten, darunter das Regal („Keller“) und die Fässer
  const dach = box(R, 2.5, 0.07, 2.7, 0x7a3b2a, 2.8, 2.05, 0);
  dach.rotation.z = -0.2;
  for (const sz of [-1.2, 1.2]) box(R, 0.1, 1.85, 0.1, 0x5e3d22, 3.9, 0.92, sz);
  box(R, 0.4, 1.5, 2.1, 0x4e3420, 1.85, 0.85, -0.1);
  for (const yy of [0.5, 0.9, 1.3]) box(R, 0.46, 0.04, 2.14, 0x3a2616, 1.85, yy, -0.1);
  const regal = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.3, 6).rotateZ(Math.PI / 2), mat(0x2a4a22), 48);
  {
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 48; i++) regal.setMatrixAt(i, m4.makeTranslation(1.95, 0.25 + Math.floor(i / 12) * 0.4 + ((i % 12) % 2) * 0.075, -1.0 + (i % 12) * 0.165));
  }
  R.add(regal);
  const faesser = [0, 1, 2].map((i) => {
    const f = new THREE.Group();
    cyl(f, 0.3, 0.3, 0.75, 0x7a5232, 0, 0, 0, 12).rotation.x = Math.PI / 2;
    for (const e of [-1, 1]) cyl(f, 0.31, 0.31, 0.04, 0x3a3a3c, 0, 0, e * 0.24, 12).rotation.x = Math.PI / 2;
    f.position.set(3.0, i < 2 ? 0.34 : 0.86, i < 2 ? -0.75 + i * 0.66 : -0.42);
    f.rotation.y = Math.PI / 2;
    R.add(f);
    return f;
  });
  world.addObstacle(rechteck(HX + 2.2, HZ - 0.1, 0, 0.6, 1.2), 1.8);

  // ---------- Hof der eigenen Straußi: je Ausbaustufe eine Gruppe ----------
  const S = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); R.add(g); return g; });
  const hindernisse = [[], [], [], [], []];
  const hof = [[-159.6, -256.9], [-159.8, -247.6], [-157, -245.4], [-144, -245.2], [-141.6, -247.5], [-141.8, -258.6], [-152.6, -258.9], [-152.6, -256.9]];
  const kies = drape(world, [-161, -260, -140.5, -244], 6, 0.05, (g, X, Z) => {
    g.fillStyle = '#c9bfa6';
    g.beginPath(); hof.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,110,90,0.25)';
    for (let i = 0; i < 500; i++) g.fillRect(((i * 97) % 123) / 123 * g.canvas.width, ((i * 57) % 101) / 101 * g.canvas.height, 2, 2);
  });
  kies.material.userData.geraeumt = true;
  scene.add(kies);
  // Stufe 1: Besen, Schild über der Tür, Schanktisch, Stehfass
  const namensTex = canvasTex(256, 64, () => {});
  const malName = () => {
    const g = namensTex.image.getContext('2d');
    g.fillStyle = '#5e4630'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#f2e6c8'; g.textAlign = 'center'; g.font = 'italic bold 30px Georgia, serif';
    g.fillText(`Straußi ${(s.name || '').slice(0, 12)}`, 128, 42, 240);
    namensTex.needsUpdate = true;
  };
  malName();
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), texMat(namensTex)); p.position.set(0, 2.45, 1.32); S[1].add(p); }
  const strauss = besen(S[1]);
  const besenLage = (draussen) => {
    if (draussen) { strauss.position.set(0.72, 2.1, 1.5); strauss.rotation.set(0.5, 0, Math.PI + 0.3); }
    else { strauss.position.set(0.75, 0.72, 1.42); strauss.rotation.set(-0.1, 0, 0.12); }
  };
  besenLage(false);
  const TH = [-153.2, -255.0], FASS = [-148.5, -253.2], OF = [-158.3, -252.2];
  schanktisch(S[1], ...L(...TH), 0);
  hindernisse[1].push(schalter(world, rechteck(...TH, 0, 0.9, 0.4), 1));
  fass(S[1], ...L(...FASS), { r: 0.42, h: 0.95, platte: 0.5 });
  hindernisse[1].push(schalter(world, rechteck(...FASS, 0, 0.45, 0.45), 1));
  // Stufe 2: drei Bierbänke
  const TISCHE = [[-146, -257.2], [-145.4, -250.2], [-151.6, -248.2]];
  for (const [x, z] of TISCHE) {
    garnitur(S[2], ...L(x, z), 0);
    hindernisse[2].push(schalter(world, rechteck(x, z, 0, 1.15, 0.85), 0.8));
  }
  // Stufe 3: Lichterkette an vier Pfosten und am First, Laternen auf den Tischen
  {
    const ecken = [[-159.2, -247.2], [-142.4, -246.6], [-142.2, -258.2]];
    for (const [x, z] of ecken) { const [lx, ly, lz] = L(x, z); cyl(S[3], 0.05, 0.06, 3.0, 0x5e3d22, lx, ly + 1.5, lz, 6); }
    const oben = (x, z) => { const [lx, ly, lz] = L(x, z); return [lx, ly + 2.95, lz]; };
    lichterkette(S[3], [[0, 3.2, 0.6], oben(...ecken[0]), oben(...ecken[1]), oben(...ecken[2]), [1.4, 2.6, 0.9]], { n: 9, hang: 0.45 });
    const licht = mat(0xffe2a0, { emissive: 0xffb040, emissiveIntensity: 1.3 });
    for (const [x, z] of [...TISCHE, FASS]) {
      const [lx, ly, lz] = L(x, z), h = x === FASS[0] ? 1.0 : 0.78;
      box(S[3], 0.1, 0.16, 0.1, licht, lx + 0.3, ly + h + 0.1, lz).castShadow = false;
      box(S[3], 0.13, 0.02, 0.13, 0x2a2826, lx + 0.3, ly + h + 0.19, lz);
    }
  }
  // Stufe 4: Holzofen am Westrand, Mund zum Hof
  holzofen(S[4], ...L(...OF), Math.PI / 2);
  hindernisse[4].push(schalter(world, rechteck(OF[0], OF[1] - 0.3, Math.PI / 2, 1.3, 0.75), 1.6));

  const zeigeStufe = () => {
    pfaehle.visible = s.pacht;
    kies.visible = s.stufe >= 1;
    for (let i = 1; i <= 4; i++) { S[i].visible = s.stufe >= i; for (const h of hindernisse[i]) h(s.stufe >= i); }
    regal.count = Math.min(48, s.flaschen);
    regal.visible = s.flaschen > 0;
    faesser.forEach((f, i) => { f.visible = s.gesamt > [0, 40, 100][i]; });
  };
  zeigeStufe();

  // ---------- Zeiger und Spuren der Arbeit, Trauben ----------
  const zeiger = [], spuren = { schnitt: [], binden: [], laub: [] }, trauben = [];
  const gelb = mat(0xffd400, { emissive: 0xa07800 });
  gelb.userData.noSeason = true;
  const beere = mat(0xc9c860);
  beere.userData.noSeason = true;
  stellen.forEach(([x, z, ry], i) => {
    const y = yAt(x, z);
    const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), gelb); // gelber Zeiger über dem Stock, an dem etwas zu tun ist
    d.position.set(x, y + 2.1, z);
    d.visible = false;
    scene.add(d);
    zeiger.push(d);
    if (i < STOECKE) {
      // Winter: abgeschnittenes Rebholz am Boden; Frühling: Bastband am Draht; Sommer: ausgebrochenes Laub
      const holz = new THREE.Group();
      for (let k = 0; k < 4; k++) { const st = cyl(holz, 0.012, 0.016, 0.7, 0x6a4a2e, (k - 1.5) * 0.09, 0.03 + k * 0.012, (k % 2) * 0.08, 5); st.rotation.set(Math.PI / 2, 0, 0.3 * (k - 1.5)); }
      const bast = new THREE.Group();
      for (const e of [-0.5, 0.5]) box(bast, 0.05, 0.1, 0.05, 0xe2c26a, 0, 0.95, e);
      const laub = new THREE.Group();
      for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), mat(0x6f9440)); b.position.set(Math.sin(k * 2.2) * 0.22, 0.08, Math.cos(k * 2.2) * 0.22); b.scale.y = 0.5; laub.add(b); }
      for (const [key, g] of [['schnitt', holz], ['binden', bast], ['laub', laub]]) {
        g.position.set(x, y, z);
        g.rotation.y = ry;
        g.visible = false;
        scene.add(g);
        spuren[key].push(g);
      }
    }
    const t = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const r = k < 4 ? 0 : k < 7 ? 1 : 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 4), beere);
      b.position.set(((k % 4) - 1.5) * 0.1 * (1 - r * 0.3), -r * 0.11, ((k * 7) % 3 - 1) * 0.045);
      t.add(b);
    }
    t.position.set(x, y + 1.05, z);
    t.visible = false;
    scene.add(t);
    trauben.push(t);
  });

  const arbeit = () => ARBEIT[season];
  const arbeitOffen = () => { const a = arbeit(); return !!a && s.pacht && !s.arbeit[a.key]; };
  const getan = (i) => { const a = arbeit(); return !a || s.arbeit[a.key] || (s.fort?.art === a.key && s.fort.done.includes(i)); };
  const leseN = () => s.lese?.n ?? 2 * (3 + ['schnitt', 'binden', 'laub'].filter((k) => s.arbeit[k]).length);
  const leseFertig = () => !!s.lese && s.lese.cut.length >= s.lese.n;
  const leseOffen = () => s.pacht && season === 'herbst' && (s.lese ? !leseFertig() : s.leseTag !== spieltag());
  const zeigeFeld = () => {
    if (leseFertig() && s.leseTag !== spieltag()) { s.lese = null; save(); } // neuer Spieltag: die Reben tragen wieder
    const a = arbeit();
    const n = leseN(), lese = leseOffen();
    for (const [key, liste] of Object.entries(spuren)) liste.forEach((g, i) => { g.visible = s.pacht && a?.key === key && getan(i); });
    trauben.forEach((t, i) => { t.visible = lese && i < n && !s.lese?.cut.includes(i); });
    zeiger.forEach((d, i) => { d.visible = trauben[i].visible || (i < STOECKE && arbeitOffen() && !getan(i)); });
  };

  // ---------- Pachten ----------
  let bestaetigen = null; // { was, t }: zweites Drücken innerhalb von 6 s kauft
  const zweimal = (was, text) => {
    if (bestaetigen?.was === was) { bestaetigen = null; return true; }
    bestaetigen = { was, t: 6 };
    quests.toast(text, 5);
    return false;
  };
  const jahrgang = () => ['schnitt', 'binden', 'laub'].map((k, i) => `${['✂️', '🪢', '🍃'][i]} ${s.arbeit[k] ? '✓' : '–'}`).join(' ');
  carry.spot({ x: SCHILD[0], z: SCHILD[1] + 0.9, r: 2.0,
    hint: () => (!s.pacht ? `E: Rebstück pachten (${PACHT} €)`
      : `Dein Rebstück – Jahrgang: ${jahrgang()} · Keller: ${s.flaschen} Flaschen${s.flaschen ? ' ' + gueteName() : ''}${leseFertig() ? ' · gelesen, die Reben tragen am nächsten Spieltag wieder' : ''}`),
    act: () => {
      if (s.pacht) return quests.toast('Winter: schneiden · Frühling: binden · Sommer: Laubarbeit · Herbst: herbsten. Jede Arbeit bringt eine Kiste und eine Stufe Güte mehr', 7);
      if (carry.money < PACHT) return quests.toast(`Verpächter: „Des langt nit – d Pacht koschtet ${PACHT} €. Dir fehle no ${euro(PACHT - carry.money)}.“`, 5);
      if (!zweimal('pacht', `Rebstück mit Rebhäusle für ${PACHT} € pachten? Nochmal E`)) return undefined;
      carry.pay(PACHT);
      s.pacht = true;
      s.name = ctx.multiplayer?.name || 'Winzer:in';
      save();
      malSchild(); malName(); zeigeStufe(); zeigeFeld();
      quests.toast(`🍇 Das Rebstück gehört jetzt dir (−${PACHT} €)! Auf dem Schild steht dein Name. Im Herbst kannst du herbsten, die Arbeit in den anderen Jahreszeiten bringt mehr Ertrag`, 9);
      ctx.vereine?.punkte('winzer', 5, 'Rebstück gepachtet');
      return undefined;
    } });

  // ---------- Arbeit und Lese an den Rebstöcken ----------
  stellen.forEach(([x, z], i) => carry.spot({ x, z, r: 1.4,
    hint: () => {
      if (leseOffen() && i < leseN() && !s.lese?.cut.includes(i)) return tag() ? 'E: Trauben abschneiden' : NACHT;
      if (i < STOECKE && arbeitOffen() && !getan(i)) return tag() ? `E: ${arbeit().tun}` : NACHT;
      return '';
    },
    act: () => {
      if (!tag()) return quests.toast(`„${NACHT}.“`, 4);
      if (leseOffen() && i < leseN() && !s.lese?.cut.includes(i)) return lesen(i);
      const a = arbeit();
      if (s.fort?.art !== a.key) s.fort = { art: a.key, done: [] };
      s.fort.done.push(i);
      if (s.fort.done.length >= STOECKE) {
        s.arbeit[a.key] = true;
        s.fort = null;
        quests.toast(`${a.icon} ${a.fertig}. Das gibt im Herbst eine Kiste mehr und besseren Wein`, 7);
        ctx.vereine?.punkte('winzer', 3, a.grund);
      } else carry.toast(`${a.icon} ${a.tun}: ${s.fort.done.length} / ${STOECKE}`);
      save();
      zeigeFeld();
      return undefined;
    } }));
  function lesen(i) {
    if (!s.lese) { // erster Schnitt: Der Jahrgang steht fest, die Arbeit zählt ab jetzt für den nächsten
      const q = ['schnitt', 'binden', 'laub'].filter((k) => s.arbeit[k]).length;
      s.lese = { n: 2 * (3 + q), cut: [], q };
      s.leseTag = spieltag();
      s.kisteQ = q;
      s.arbeit = {};
      s.fort = null;
    }
    s.lese.cut.push(i);
    if (s.lese.cut.length % 2 === 0) carry.add('eigentrauben', `🍇 Eine Kiste ist voll (${s.lese.cut.length / 2} / ${s.lese.n / 2})`);
    else carry.toast(`🍇 Trauben gelesen: ${s.lese.cut.length} / ${s.lese.n}`);
    if (leseFertig()) {
      quests.toast(`🍇 Geherbstet: ${s.lese.n / 2} Kisten Gutedel (${GUETE[s.lese.q]}). Bring sie zur Trotte bei Männlins Straußi in der Kirchstraße`, 8);
      ctx.vereine?.punkte('winzer', 3, 'Eigenes Rebstück geherbstet');
    }
    save();
    zeigeFeld();
  }

  // ---------- Keltern an der Trotte bei Männlins ----------
  carry.spot({ x: STRAUSSI.trotte[0], z: STRAUSSI.trotte[1], r: 2.4,
    hint: () => { const n = carry.count('eigentrauben'); return n ? `E: ${n === 1 ? 'Kiste' : n + ' Kisten'} keltern lassen (${euro(KELTERN)} je Kiste für Kelterlohn und Flaschen)` : s.pacht ? 'Trotte – hier keltert die Winzerin deine Trauben' : ''; },
    act: () => {
      const n = Math.min(carry.count('eigentrauben'), Math.floor(carry.money / KELTERN));
      if (!carry.has('eigentrauben')) return quests.toast('Winzerin: „Bring mer dini Trübel im Herbscht, no keltere mer si.“', 5);
      if (!n) return quests.toast(`Winzerin: „Des langt nit – ${euro(KELTERN)} für d Kischte.“`, 5);
      carry.pay(n * KELTERN);
      for (let i = 0; i < n; i++) carry.take('eigentrauben');
      const neu = n * FLASCHEN_JE_KISTE;
      s.guete = (s.guete * s.flaschen + s.kisteQ * neu) / (s.flaschen + neu);
      s.flaschen += neu;
      s.gesamt += neu;
      save();
      malSchild(); zeigeStufe();
      quests.toast(`Winzerin: „Schöni Trübel! D Fläsche stell i dir ins Rebhiisli.“ 🍾 +${neu} Flaschen Gutedel ${GUETE[s.kisteQ]} (−${euro(n * KELTERN)})`, 8);
      ctx.vereine?.punkte('winzer', 2, 'Eigenen Wein gekeltert');
      return undefined;
    } });

  // ---------- Keller am Rebhäusle, Verkauf an den Storchen ----------
  const glas = () => {
    if (!s.glaeser) { if (!s.flaschen) return false; s.flaschen--; s.glaeser = GLAS_JE_FLASCHE; }
    s.glaeser--;
    save();
    zeigeStufe();
    return true;
  };
  carry.spot({ x: KELLER[0], z: KELLER[1], r: 1.7, when: () => s.pacht,
    hint: () => (carry.has('weinkiste') ? 'E: Kiste zurück ins Regal stellen'
      : !glaeserDa() ? 'Dein Keller ist leer – im Herbst herbsten und bei Männlins keltern lassen'
        : `Dein Keller: ${s.flaschen} Flaschen Gutedel ${gueteName()}${s.flaschen >= KISTE_WEIN ? ` · E: Kiste mit ${KISTE_WEIN} Flaschen für den Storchen packen` : ''} · R: ein Glas probieren`),
    act: () => {
      if (carry.take('weinkiste')) { s.flaschen += KISTE_WEIN; save(); zeigeStufe(); return carry.toast('Kiste zurück im Regal'); }
      if (s.flaschen < KISTE_WEIN) return carry.toast(`Für eine Kiste brauchst du ${KISTE_WEIN} Flaschen.`);
      s.flaschen -= KISTE_WEIN;
      save();
      zeigeStufe();
      return carry.add('weinkiste', `🍾 Kiste mit ${KISTE_WEIN} Flaschen gepackt – der Storchen zahlt ${euro(FLASCHENPREIS[Math.round(s.guete)])} je Flasche`);
    },
    alt: (pl) => { if (!(pl.sip > 0) && glas()) pl.drink('schorle'); } });
  carry.spot({ x: STORCHEN[0], z: STORCHEN[1], r: 2.6,
    hint: () => (carry.has('weinkiste') ? `E: Kiste Gutedel an den Storchen verkaufen (${euro(KISTE_WEIN * FLASCHENPREIS[Math.round(s.guete)])})` : ''),
    act: () => {
      if (!carry.give('weinkiste', 'Wirt: „Guetedel vo do – de chunnt uf d Kart!“')) return;
      carry.earn(KISTE_WEIN * FLASCHENPREIS[Math.round(s.guete)], 'Wein an den Storchen verkauft');
      s.verkauft += KISTE_WEIN;
      save();
      quests.emit('lieferung');
    } });

  // ---------- Eigene Straußi ----------
  const stehplatz = (dx, ry) => ({ tisch: 0, x: FASS[0] + dx, z: FASS[1], ry, steh: true, pfad: [[-141.5, -253.6]] });
  const plaetze = [stehplatz(-0.78, Math.PI / 2), stehplatz(0.78, -Math.PI / 2)];
  TISCHE.forEach(([x, z], i) => {
    plaetze.push({ tisch: i + 1, x: x - 0.5, z: z + 0.62, ry: Math.PI, pfad: [[-141.5, -253.6], [x - 0.5, z + 1.5]] });
    plaetze.push({ tisch: i + 1, x: x + 0.5, z: z - 0.62, ry: 0, pfad: [[-141.5, -253.6], [x + 1.5, z + 1.4], [x + 1.5, z - 0.62]] });
  });
  const bedienung = new Bedienung(ctx, {
    tische: [{ x: FASS[0], z: FASS[1], r: 1.8 }, ...TISCHE.map(([x, z]) => ({ x, z }))],
    plaetze, weg: [-126, -250], theke: [TH[0], TH[1] + 1.2], ofen: [OF[0] + 1.7, OF[1]],
  });
  const bis = () => (s.stufe >= 3 ? 23 : 19);
  const zu = () => (s.stufe < 1 ? 'x' : season === 'winter' ? 'Im Winter bleibt deine Straußi zu – draußen sitzt jetzt niemand'
    : zeit.stunde < 11 || zeit.stunde >= bis() ? `Deine Straußi darf von 11 bis ${bis()} Uhr öffnen${s.stufe < 3 ? ' (mit Lichterkette bis 23 Uhr)' : ''}`
      : !glaeserDa() ? 'Kein Wein im Keller – ohne eigenen Wein keine Straußi' : '');
  const oeffnen = () => {
    if (bedienung.laeuft || zu()) return;
    const st = STUFEN[s.stufe - 1], q = Math.round(s.guete), herbst = season === 'herbst';
    besenLage(true);
    quests.toast(`🧹 Der Besen hängt – deine Straußi ist offen. ${herbst ? 'Neuer Süßer' : 'Gutedel'} ${GUETE[q]}: ${euro(GLASPREIS[q])} das Glas`, 6);
    bedienung.start({ gaeste: Math.min(st.gaeste, glaeserDa()), mitWaie: s.stufe >= 4, preisWein: GLASPREIS[q], preisWaie: WAIE,
      wein: herbst ? 'Neuen Süßen' : 'Gutedel', geduld: 55, takt: s.stufe >= 2 ? 10 : 13, tipp: s.stufe >= 3 ? 1.25 : 1,
      plaetze: s.stufe >= 2 ? null : [0, 1], glas,
      ende: (res) => {
        besenLage(false);
        const zutaten = res.waien * ZUTATEN, rein = res.umsatz + res.trinkgeld - zutaten;
        s.schichten++;
        s.umsatz += res.umsatz;
        save();
        quests.toast(`🧾 Deine Abrechnung: ${res.bedient} von ${res.gaeste} Gästen bedient${res.veraergert ? `, ${res.veraergert} verärgert` : ''} · Umsatz ${euro(res.umsatz)} · Trinkgeld ${euro(res.trinkgeld)}${zutaten ? ` · Zutaten −${euro(zutaten)}` : ''} · im Keller noch ${s.flaschen} Flaschen`, 10);
        if (rein > 0) carry.earn(rein, 'Einnahmen deiner Straußi');
        else if (rein < 0) carry.pay(Math.min(carry.money, -rein));
        ctx.bestenliste?.melde('straussi', res.umsatz);
        if (res.bedient) ctx.vereine?.punkte('winzer', 2);
      } });
  };
  const ausbau = () => {
    const st = STUFEN[s.stufe];
    if (!st || !s.pacht || bedienung.laeuft) return;
    if (carry.money < st.preis) { quests.toast(`${st.name} kostet ${st.preis} € – dir fehlen noch ${euro(st.preis - carry.money)}`, 5); return; }
    if (!zweimal('stufe' + s.stufe, `${st.name} für ${st.preis} € kaufen? Nochmal R`)) return;
    carry.pay(st.preis);
    s.stufe++;
    save();
    malName(); zeigeStufe();
    quests.toast(`🔨 ${st.name} (−${st.preis} €): ${st.neu}`, 9);
    ctx.vereine?.punkte('winzer', 3, 'Eigene Straußi ausgebaut');
  };
  carry.spot({ x: TUER[0], z: TUER[1], r: 1.8, when: () => s.pacht && !bedienung.laeuft,
    hint: () => {
      const st = STUFEN[s.stufe], bau = st ? `R: ${s.stufe ? 'Ausbau' : 'Eigene Straußi'} – ${st.name} (${st.preis} €)` : '';
      if (!s.stufe) return bau;
      return [zu() || 'E: Besen raushängen – eigene Straußi öffnen', bau].filter(Boolean).join(' · ');
    },
    act: oeffnen, alt: ausbau });

  // Dorfpass: Stand von Rebstück und Keller
  quests.passSections.push((p, el) => {
    if (!s.pacht) return;
    const box2 = el('div', 'qlevel', `🍇 Rebstück ${s.name}: Jahrgang ${jahrgang()} · Keller ${s.flaschen} Flaschen${s.flaschen ? ' ' + gueteName() : ''} · ${s.gesamt} gekeltert`
      + (s.stufe ? ` · Straußi Stufe ${s.stufe} / 4 (${s.schichten} Schichten, ${euro(Math.round(s.umsatz))} Umsatz)` : ''));
    p.append(box2);
  });

  const setSeason = (key) => {
    season = key;
    if (bedienung.laeuft) { bedienung.abbruch(); besenLage(false); }
    zeigeFeld();
  };
  setSeason(season);

  let takt = 0;
  return {
    setSeason,
    update(dt, input, player) {
      bedienung.update(dt, player);
      if (bestaetigen && (bestaetigen.t -= dt) <= 0) bestaetigen = null;
      const t = performance.now() / 1000;
      for (const d of zeiger) if (d.visible) d.rotation.y = t * 2;
      if ((takt += dt) > 2) { takt = 0; zeigeFeld(); } // neuer Spieltag
    },
    // Schnittstelle für die Aufgaben
    ort: REBSTUECK, bedienung, stellen,
    stand: () => ({ pacht: s.pacht, stufe: s.stufe, flaschen: s.flaschen, gesamt: s.gesamt, kisten: carry.count('eigentrauben'), leseOffen: leseOffen(), leseFertig: leseFertig(), arbeit: { ...s.arbeit }, guete: s.guete, schichten: s.schichten }),
    state: s, // zum Testen
  };
}
