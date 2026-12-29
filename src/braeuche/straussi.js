// Männlins Straußi, Kirchstraße 7 in Bamlach (Winzer- und Bauernhof mit Straußwirtschaft seit 1997): Im Markgräflerland
// dürfen Winzer:innen vier Monate im Jahr ihren eigenen Wein ausschenken – ein Reisigbesen (der „Strauß“) an der Tür
// zeigt, dass offen ist. Im Herbst gibt es Neuen Süßen (gärender Most) und ofenfrische Zwiebelwaie.
//
// In der Welt (das ganze Jahr): gepflasterter Vorplatz zwischen Kirchstraße und Wohnhaus, zwei Platanen (um die
// nördliche eine Rundbank, an der südlichen ein Stehfass), an der Westfassade das verglaste Rundbogentor mit dem
// Schriftzug „Männlins Straussi“, Holzbalkon, Brettertor der Garage, Fassboden als Schild, Außentreppe zum
// Hochparterre, Stützmauer aus Granitblöcken mit altem Heuwender, vor dem Schopf eine Korbpresse (Trotte) – dort
// keltert die Winzerin im Lohn die Trauben vom eigenen Rebstück (braeuche/rebstueck.js).
// Nur im Herbst: Bierbänke, Stammtisch unterm Sonnenschirm, Schanktisch, Holzofen, Lichterkette, Kürbisse.
// Offen ist nach Spielzeit von 16 bis 23 Uhr (Fest „straussi“ im Festkalender, der Ausrufer kündigt es an). Dann
// hängt der Besen, die Wirtin steht am Schanktisch, Stammgäste sitzen unterm Schirm; als Gast kauft man mit E ein Glas
// Neuen Süßen, mit R eine Zwiebelwaie. Vorher steht auf der Tafel „Ab de vieri isch offe“.
// Aushelfen (Aufgabe 55, quests/straussi.js): am Rundbogentor mit E den Besen raushängen bzw. die Schürze umbinden,
// dann läuft eine Schicht mit zehn Gästen (straussi-bedienung.js); eine angefangene Schicht läuft auch nach 23 Uhr
// zu Ende. Der Umsatz jeder Schicht geht an die Bestenliste „straussi“ (bestenliste.js), die Tafel dazu steht neben
// der Trotte.
// Vorlagen: Google Street View Kirchstraße (April 2022, drei Standorte), Luftbild (Esri World Imagery, 2025),
// maennlin-bamlach.de, OSM (Knoten „Männlins Straußwirtschaft“, Gebäudeumriss). Der Baukörper selbst ist das
// OSM-/LoD2-Haus (strassen.js), hier kommen Erdgeschoss und Hof dazu.
import * as THREE from 'three';
import { buildPerson } from '../person.js';
import { euro } from '../carry.js';
import { uhrzeit } from '../uhrzeit.js';
import { laterne } from '../nachtlicht.js';
import { mat, box, cyl, canvasTex, texMat, drape, paverFill, tree } from '../bauteile.js';
import { Bedienung, garnitur, fass, besen, holzofen, schanktisch, trotte, kreidetafel, lichterkette, schalter, rechteck } from '../straussi-bedienung.js';

// Westfassade des Wohnhauses (OSM): t läuft von der Nordwestecke nach Süden, o vom Haus weg zur Straße
const A = [-45.8, 103.9], U = [0.449, 0.894], N = [-0.894, 0.449];
const RY = Math.atan2(N[0], N[1]);
const P = (t, o) => [A[0] + U[0] * t + N[0] * o, A[1] + U[1] * t + N[1] * o];
laterne(P(3.0, 0.3)[0], 0.4, P(3.0, 0.3)[1], { gr: 0.8 }); // Wandleuchte am Tor: nachts das Licht im Hof (muss vor dem Start gemeldet sein, nachtlicht.js)
export const STRAUSSI = { tor: P(4, 1.4), trotte: P(-5.5, 2.0), name: 'Männlins Straußi' };

const VON = 16, BIS = 23; // Öffnungszeit in Spielstunden
const LOHN_GAESTE = 10, PREIS_WEIN = 3, PREIS_WAIE = 4.5;
const C = { putz: 0xf5f3ec, holz: 0xa8703a, braun: 0x6a4428, bretter: 0x8a5632, granit: 0xa9a59c, kies: '#cfc6b2', pflaster: '#a48a7b' };

const flaeche = (w, h, tex, x, y, z, opts) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(tex, opts));
  m.position.set(x, y, z);
  return m;
};

// Texturen der Fassade
const torTex = (oben) => canvasTex(128, 200, (g) => {
  const bogen = () => { g.beginPath(); g.moveTo(4, 200); g.lineTo(4, 64); g.arc(64, 64, 60, Math.PI, 0); g.lineTo(124, 200); g.closePath(); };
  bogen(); g.fillStyle = oben ? '#7a4a2c' : '#a8703a'; g.fill();
  g.save(); bogen(); g.clip();
  g.fillStyle = oben ? '#5e3a22' : '#3d4c54';
  for (const [x, w] of [[14, 46], [68, 46]]) { g.fillRect(x, 78, w, oben ? 112 : 108); }
  g.beginPath(); g.arc(64, 64, 48, Math.PI, 0); g.lineTo(112, 68); g.lineTo(16, 68); g.fill();
  g.strokeStyle = oben ? '#7a4a2c' : '#a8703a'; g.lineWidth = 4;
  for (let i = 1; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI; g.beginPath(); g.moveTo(64, 66); g.lineTo(64 + Math.cos(a) * 50, 66 + Math.sin(a) * 50); g.stroke(); }
  if (!oben) for (const y of [112, 148]) { g.beginPath(); g.moveTo(14, y); g.lineTo(114, y); g.stroke(); }
  g.fillStyle = '#e8eef0'; g.globalAlpha = 0.18; g.fillRect(20, 84, 14, 96); g.fillRect(74, 84, 14, 96);
  g.restore();
});
const schriftTex = (text) => canvasTex(256, 64, (g) => {
  g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 46px "Old English Text MT", "UnifrakturCook", "Lucida Blackletter", Georgia, serif';
  g.fillText(text, 128, 34);
});
const fensterTex = () => canvasTex(96, 96, (g) => {
  g.fillStyle = '#6a4428'; g.fillRect(0, 0, 96, 96);
  g.fillStyle = '#46545c'; g.fillRect(8, 8, 37, 80); g.fillRect(51, 8, 37, 80);
  g.fillStyle = '#6a4428'; g.fillRect(8, 44, 80, 5);
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(12, 12, 9, 28); g.fillRect(55, 12, 9, 28);
});
const bretterTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#8a5632'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = x % 32 ? '#7c4c2c' : '#95603a'; g.fillRect(x + 1, 0, 14, 128); g.fillStyle = '#5a3820'; g.fillRect(x, 0, 1, 128); }
  g.fillStyle = '#3a3a3c'; g.fillRect(0, 24, 128, 5); g.fillRect(0, 100, 128, 5);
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

export default function (ctx) {
  const { scene, world, carry, quests } = ctx;
  const y0 = world.heightAt(...P(4, 0.5));
  const yl = (t, o) => world.heightAt(...P(t, o)) - y0;
  const G = new THREE.Group();                                                   // steht das ganze Jahr
  G.position.set(A[0], y0, A[1]);
  G.rotation.y = RY;
  scene.add(G);
  const H = new THREE.Group();                                                   // nur im Herbst
  G.add(H);
  const OFFEN = new THREE.Group();                                               // nur solange der Besen hängt
  H.add(OFFEN);
  const hindernis = (t, o, hw, hd, h) => world.addObstacle(rechteck(...P(t, o), RY, hw, hd), h);
  const herbstHindernisse = [];
  const hHerbst = (t, o, hw, hd, h) => herbstHindernisse.push(schalter(world, rechteck(...P(t, o), RY, hw, hd), h));

  // ---------- Vorplatz: rotbraunes Pflaster von der Fassade bis zur Kirchstraße, Kiesscheiben um die Platanen ----------
  const BAUM = [[1.5, 3.6], [10.3, 3.4]];
  const PLATZ = [[-48.5, 92.7], [-56.2, 92.7], [-61.6, 94.9], [-60.2, 99.9], [-49.0, 114.9], P(12.9, 7.4), P(12.3, 0.05), P(0, 0.05), P(-0.25, -2.35), [-48.5, 92.7]];
  scene.add(drape(world, [-63, 91.5, -39, 120.5], 8, 0.06, (g, X, Z, ppm) => {
    paverFill(g, () => { g.beginPath(); PLATZ.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); }, C.pflaster, ppm, 55);
    g.fillStyle = C.kies;
    for (const [t, o] of BAUM) { const [x, z] = P(t, o); g.beginPath(); g.arc(X(x), Z(z), 1.7 * ppm, 0, 7); g.fill(); }
    g.fillStyle = '#6e6a66';                                                     // Kanaldeckel
    for (const [t, o] of [[7.2, 6.9], [9.0, 7.4]]) { const [x, z] = P(t, o); g.beginPath(); g.arc(X(x), Z(z), 0.33 * ppm, 0, 7); g.fill(); }
  }));
  for (const [t, o] of BAUM) tree(scene, world, ...P(t, o), 1.45, 0x5d8a3a);     // Platanen
  {
    // Rundbank um die nördliche Platane: acht Sitzbretter mit Lehne
    const [bt, bo] = BAUM[0], by = yl(bt, bo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      box(G, 0.95, 0.06, 0.42, C.holz, bt + s * 0.95, by + 0.45, bo + c * 0.95, a);
      box(G, 0.72, 0.4, 0.05, C.holz, bt + s * 0.72, by + 0.72, bo + c * 0.72, a).rotation.x = -0.12;
      box(G, 0.06, 0.45, 0.06, C.braun, bt + s * 1.1, by + 0.22, bo + c * 1.1, a);
    }
    hindernis(bt, bo, 1.15, 1.15, 0.8);
    // Stehfass an der südlichen Platane, dunkles Fass als Blumenkübel an der Treppe
    fass(G, 11.7, yl(11.7, 4.3), 4.3, { r: 0.42, h: 0.95, platte: 0.5, farbe: 0x4a4642 });
    hindernis(11.7, 4.3, 0.45, 0.45, 1);
  }

  // ---------- Fassade: Erdgeschoss der Straußi ----------
  const tief = Math.min(yl(0, 0), yl(12, 0)) - 0.4;
  box(G, 12.4, 2.95 - tief, 0.08, C.putz, 6.1, (2.95 + tief) / 2, 0.02);          // glatter Putz über dem Fensterraster des Hauses
  G.add(flaeche(1.7, 2.66, torTex(false), 4, 1.33, 0.075, { alphaTest: 0.5 }));
  G.add(flaeche(1.9, 0.48, schriftTex('Männlins'), 2.1, 2.52, 0.07, { alphaTest: 0.4 }));
  G.add(flaeche(1.9, 0.48, schriftTex('Straussi'), 5.9, 2.52, 0.07, { alphaTest: 0.4 }));
  const fenster = fensterTex();
  for (const t of [2.2, 5.9]) {
    G.add(flaeche(1.15, 1.2, fenster, t, 1.5, 0.07));
    box(G, 1.3, 0.06, 0.14, 0xd9d2c0, t, 0.87, 0.08);
    box(G, 0.9, 0.14, 0.16, 0xc4453a, t, 0.97, 0.12);                             // Geranienkasten
  }
  box(G, 0.1, 0.24, 0.1, 0x2a2826, 3.0, 2.0, 0.1);                                // Wandleuchte
  box(G, 0.14, 0.18, 0.14, mat(0xffe2a0, { emissive: 0xffb040, emissiveIntensity: 0.9 }), 3.0, 1.85, 0.14).castShadow = false;
  // Holzbalkon im Obergeschoss
  box(G, 3.9, 0.1, 1.1, C.braun, 6.4, 3.0, 0.55);
  for (let i = 0; i < 13; i++) box(G, 0.24, 0.9, 0.04, C.holz, 4.6 + i * 0.3, 3.5, 1.08);
  for (const t of [4.47, 8.33]) for (let i = 0; i < 4; i++) box(G, 0.04, 0.9, 0.24, C.holz, t, 3.5, 0.15 + i * 0.3);
  box(G, 3.9, 0.06, 0.08, C.braun, 6.4, 3.98, 1.08);
  for (const t of [4.6, 8.2]) box(G, 0.1, 0.5, 0.1, C.braun, t, 2.72, 0.95).rotation.x = 0.5; // Kopfbänder
  // Brettertor der Garage, Fassboden, kleines Fenster
  G.add(flaeche(3.0, 2.45, bretterTex(), 8.6, 1.2 + yl(8.6, 0.2), 0.075));
  const fb = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), texMat(fassbodenTex()));
  fb.position.set(11.0, 2.25, 0.09);
  G.add(fb);
  G.add(flaeche(0.9, 0.8, fenster, 11.75, 1.55, 0.07));
  // Außentreppe nach Süden hinauf zum Hochparterre, Podest, Rundbogentür mit Vordach
  {
    const fuss = yl(12.4, 0.7), oben = yl(15.6, 0.9) + 0.35, n = Math.max(3, Math.round((oben - fuss) / 0.19)), lauf = 2.3 / n;
    for (let i = 0; i < n; i++) box(G, lauf + 0.02, (oben - fuss) * ((i + 1) / n) + 0.3, 1.15, C.granit, 12.45 + lauf * (i + 0.5), fuss + (oben - fuss) * ((i + 1) / n) / 2 - 0.15, 0.68);
    box(G, 1.9, 0.5, 1.35, C.granit, 15.7, oben - 0.25, 0.78);
    for (let i = 0; i <= 4; i++) box(G, 0.05, 0.95, 0.05, C.braun, 12.5 + i * 0.575, fuss + (oben - fuss) * (i / 4) + 0.6, 1.22);
    const hl = box(G, 2.6, 0.07, 0.07, C.holz, 13.65, (fuss + oben) / 2 + 1.07, 1.22);
    hl.rotation.z = Math.atan2(oben - fuss, 2.3);
    box(G, 1.9, 2.7, 0.08, C.putz, 15.7, oben + 1.35, 0.02);
    G.add(flaeche(1.35, 2.2, torTex(true), 15.7, oben + 1.1, 0.075, { alphaTest: 0.5 }));
    box(G, 1.9, 0.08, 1.0, 0x6a3a2a, 15.7, oben + 2.55, 0.5).rotation.x = 0.22;   // Vordach
    for (const t of [14.85, 16.55]) box(G, 0.1, 2.4, 0.1, C.braun, t, oben + 1.2, 0.95);
    world.addObstacle([P(12.4, 0), P(16.7, 0), P(16.7, 1.5), P(12.4, 1.3)], 2.2);
    // Stützmauer aus Granitblöcken vom Treppenfuß zur Straße, Blumenfass, alter Heuwender im Gras
    for (let i = 0; i < 6; i++) {
      const o = 1.75 + i * 1.02, t = 12.45 + i * 0.09;
      box(G, 0.45, 0.62, 1.0, i % 2 ? 0x9d9990 : C.granit, t, yl(t, o) + 0.2, o);
    }
    world.addObstacle([P(12.2, 1.3), P(12.7, 1.3), P(13.2, 7.4), P(12.7, 7.4)], 0.6);
    fass(G, 12.5, yl(12.5, 2.2) + 0.5, 2.2, { r: 0.3, h: 0.45 });
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), mat([0xd8202a, 0xe85a9a, 0x3f8a3a][i % 3])); b.position.set(12.5 + Math.sin(i * 1.05) * 0.18, yl(12.5, 2.2) + 1.03, 2.2 + Math.cos(i * 1.05) * 0.18); G.add(b); }
    const rot = mat(0xb83a2e), ry = yl(14.4, 4.8);
    for (const s of [-1, 1]) {
      const rad = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 5, 16), rot);
      rad.position.set(14.4 + s * 0.75, ry + 0.52, 4.8);
      rad.rotation.y = Math.PI / 2;
      G.add(rad);
      for (let k = 0; k < 4; k++) box(G, 0.02, 1.0, 0.02, rot, 14.4 + s * 0.75, ry + 0.52, 4.8).rotation.x = k * Math.PI / 4;
    }
    box(G, 1.5, 0.05, 0.05, rot, 14.4, ry + 0.52, 4.8);
    for (let k = 0; k < 7; k++) box(G, 0.02, 0.5, 0.02, rot, 13.8 + k * 0.2, ry + 0.3, 5.15).rotation.x = 0.7;
    box(G, 0.05, 0.05, 1.5, rot, 14.4, ry + 0.6, 4.0).rotation.x = 0.25;
  }
  // Schopf zwischen Scheune und Wohnhaus und die Südwand der Scheune: dunkle Bretter mit Toren (OSM-Wände, Street View)
  {
    const bretter = (w, h) => { const t = bretterTex(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 2.2, 1); return texMat(t, { color: 0xb09a8a }); };
    const wand = (a, b, h, tore) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, y = Math.min(world.heightAt(...a), world.heightAt(...b)) - 0.3;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), bretter(l, h));
      m.position.set((a[0] + b[0]) / 2 + nx * 0.07, y + h / 2, (a[1] + b[1]) / 2 + nz * 0.07);
      m.rotation.y = Math.atan2(nx, nz);
      scene.add(m);
      for (const [t, w, th] of tore) { // Torflügel: dunkler Rahmen
        const cx = a[0] + (dx / l) * t + nx * 0.1, cz = a[1] + (dz / l) * t + nz * 0.1, gy = world.heightAt(cx, cz);
        for (const [ox, oy, bw, bh] of [[-w / 2, th / 2, 0.1, th], [w / 2, th / 2, 0.1, th], [0, th, w + 0.1, 0.1], [0, th / 2, 0.06, th]]) {
          const r = box(scene, bw, bh, 0.05, 0x3d2a1c, cx + (dx / l) * ox, gy + oy, cz + (dz / l) * ox, Math.atan2(nx, nz));
          r.castShadow = false;
        }
      }
    };
    wand([-48.6, 92.4], [-43.8, 102.9], 3.4, [[3.4, 3.0, 2.9], [8.6, 2.6, 2.7]]);
    wand([-55.7, 92.3], [-48.6, 92.4], 4.4, [[3.5, 3.6, 3.4]]);
  }
  // Trotte vor den Brettertoren des Schopfs
  trotte(G, -5.5, yl(-5.5, -0.6), -0.6, 0);
  hindernis(-5.5, -0.2, 0.8, 1.25, 1.6);
  // Kreidetafel am Straßenrand
  const tafel = kreidetafel(G, 7.6, yl(7.6, 7.9), 7.9, 0.25, [
    ['Hüt offe!', '', 'Neue Süeße', 'Ziibelewaie', 'us em Holzofe', 'Buurebrot'],
    ['Straußi', '', `Ab de ${uhrzeit(VON)}`, 'isch offe', '', `${VON} – ${BIS} Uhr`],
    ['Straußi', '', 'Gschlosse', '', 'Im Herbscht', 'wieder offe'],
  ]);
  hindernis(7.6, 7.9, 0.35, 0.3, 1);

  // ---------- Herbst: Tische, Schanktisch, Ofen, Lichterkette ----------
  const TISCHE = [[-3.6, 6.2], [0.4, 6.2], [4.4, 6.0], [8.1, 5.6]];
  const plaetze = [];
  TISCHE.forEach(([t, o], i) => {
    garnitur(H, t, yl(t, o), o, 0);
    hHerbst(t, o, 1.15, 0.85, 0.8);
    const nah = P(t - 0.5, o - 0.62), fern = P(t + 0.5, o + 0.62);
    plaetze.push({ tisch: i, x: nah[0], z: nah[1], ry: RY, pfad: [P(-7, 4.9), P(t - 0.5, 4.9)] });
    plaetze.push({ tisch: i, x: fern[0], z: fern[1], ry: RY + Math.PI, pfad: [P(-7, 4.9), P(t + 1.5, 4.9), P(t + 1.5, o + 0.62)] });
  });
  // Stammtisch aus dicken Bohlen unterm weißen Schirm
  const ST = [-2.2, 2.6], sy = yl(...ST);
  box(H, 2.0, 0.08, 0.8, C.holz, ST[0], sy + 0.76, ST[1]);
  for (const s of [-1, 1]) {
    box(H, 0.1, 0.74, 0.6, C.braun, ST[0] + s * 0.8, sy + 0.37, ST[1]);
    box(H, 2.0, 0.07, 0.3, C.holz, ST[0], sy + 0.46, ST[1] + s * 0.72);
    for (const e of [-1, 1]) box(H, 0.08, 0.44, 0.26, C.braun, ST[0] + e * 0.8, sy + 0.22, ST[1] + s * 0.72);
  }
  cyl(H, 0.03, 0.03, 2.5, 0xe8e6e0, ST[0] + 1.25, sy + 1.25, ST[1], 6);
  const schirm = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.55, 8), mat(0xf4f2ea));
  schirm.position.set(ST[0] + 1.25, sy + 2.6, ST[1]);
  schirm.castShadow = true;
  H.add(schirm);
  hHerbst(ST[0], ST[1], 1.05, 0.95, 0.8);
  // Schanktisch unter dem Balkon, Holzofen vor dem Garagentor
  const TH = [6.3, 1.2], OF = [8.9, 1.1];
  schanktisch(H, TH[0], yl(...TH), TH[1], 0);
  hHerbst(TH[0], TH[1], 0.9, 0.4, 1);
  holzofen(H, OF[0], yl(...OF), OF[1], 0);
  hHerbst(OF[0] + 0.3, OF[1], 1.3, 0.75, 1.6);
  // Lichterkette vom Balkon zu den Platanen und über die Tische, Kürbisse am Tor
  lichterkette(H, [[BAUM[0][0], yl(...BAUM[0]) + 3.3, BAUM[0][1]], [4.6, 3.95, 1.1], [8.2, 3.95, 1.1], [BAUM[1][0], yl(...BAUM[1]) + 3.3, BAUM[1][1]]], { n: 8, hang: 0.3 });
  for (const [t, o, r] of [[4.95, 0.35, 0.2], [5.25, 0.5, 0.14], [3.0, 0.3, 0.16]]) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(0xe2761a, { emissive: 0x401800 }));
    k.material.userData.noSeason = true;
    k.position.set(t, yl(t, o) + r * 0.8, o); k.scale.y = 0.78;
    H.add(k);
  }

  // ---------- Besen, Wirtin, Stammgäste ----------
  const strauss = besen(H);
  const besenLage = (draussen) => {
    if (draussen) { strauss.position.set(4.95, 2.35, 0.32); strauss.rotation.set(0.5, 0, Math.PI + 0.25); } // am Tor, Reisig nach oben
    else { strauss.position.set(5.2, 0.75, 0.16); strauss.rotation.set(-0.12, 0, 0.1); }                      // lehnt neben dem Tor
  };
  const sitz = (f, t, o, ry) => {
    f.position.set(t, yl(t, o) - 0.4, o);
    f.rotation.y = ry;
    f.legL.rotation.x = f.legR.rotation.x = -Math.PI / 2;
    f.armR.rotation.x = -0.9;
    OFFEN.add(f);
  };
  const stammgaeste = [];
  const baueLeute = () => { // erst wenn zum ersten Mal offen ist
    if (stammgaeste.length) return;
    const wirtin = buildPerson(Math.random, 0xf4f4f0);
    wirtin.position.set(TH[0] + 0.2, yl(...TH), TH[1] - 0.72);
    box(wirtin, 0.5, 0.8, 0.02, 0x6a1426, 0, 1.0, 0.19);                           // weinrote Schürze
    OFFEN.add(wirtin);
    for (const [dt, s] of [[-0.5, -1], [0.45, -1], [0.1, 1]]) {
      const f = buildPerson();
      sitz(f, ST[0] + dt, ST[1] + s * 0.72, s < 0 ? 0 : Math.PI);
      const gl = cyl(OFFEN, 0.036, 0.03, 0.1, 0xe6d58a, ST[0] + dt + 0.15, sy + 0.86, ST[1] + s * 0.2, 8);
      gl.castShadow = false;
      stammgaeste.push(f);
    }
  };

  // ---------- Bedienen ----------
  const bedienung = new Bedienung(ctx, {
    tische: TISCHE.map(([t, o]) => { const [x, z] = P(t, o); return { x, z }; }),
    plaetze, weg: [-62.5, 90], theke: P(TH[0], TH[1] + 1.2), ofen: P(OF[0], OF[1] + 1.5),
  });

  const fest = ctx.feste?.melde({ id: 'straussi', name: 'Männlins Straußi', jahreszeit: 'herbst', von: VON, bis: BIS,
    ort: { x: STRAUSSI.tor[0], z: STRAUSSI.tor[1], name: 'Kirchstroß' },
    ansage: `Ab de ${uhrzeit(VON)} isch d Strüßi offe – Neue Süeße un Ziibelewaie bi s Männlins in de Kirchstroß!` });
  let season = 'sommer', draussen = false, zeit = 0;
  const offen = () => season === 'herbst' && (fest ? ctx.feste.laeuft('straussi') : true);
  const hooks = { start: [], ende: [] };

  const setze = (b) => {
    draussen = b;
    besenLage(b);
    OFFEN.visible = b;
    if (b) baueLeute();
    tafel.setze(season !== 'herbst' ? 2 : b ? 0 : 1);
  };
  const schichtStart = () => {
    if (bedienung.laeuft || !offen()) return;
    if (!draussen) quests.toast('🧹 Der Besen hängt – die Straußi ist offen. Gäste bestellen am Tisch, Neuer Süßer steht am Schanktisch, die Waie kommt aus dem Ofen', 7);
    else quests.toast('Schürze um – die nächsten Gäste kommen schon', 4);
    setze(true);
    for (const fn of hooks.start) fn();
    bedienung.start({ gaeste: LOHN_GAESTE, mitWaie: true, preisWein: PREIS_WEIN, preisWaie: PREIS_WAIE, wein: 'Neuen Süßen', geduld: 55, takt: 10,
      ende: (res) => {
        quests.toast(`🧾 Abrechnung: ${res.bedient} von ${res.gaeste} Gästen bedient${res.veraergert ? `, ${res.veraergert} verärgert` : ''} · Umsatz ${euro(res.umsatz)} · Trinkgeld ${euro(res.trinkgeld)}`, 9);
        ctx.bestenliste?.melde('straussi', res.umsatz);
        for (const fn of hooks.ende) fn(res);
      } });
  };

  // am Rundbogentor: Schicht beginnen; sonst steht dort, wann offen ist
  carry.spot({ x: STRAUSSI.tor[0], z: STRAUSSI.tor[1], r: 1.9,
    hint: () => (bedienung.laeuft ? ''
      : season !== 'herbst' ? 'Männlins Straußi – erst im Herbst wieder offen'
        : !offen() ? `Männlins Straußi – „Ab de ${uhrzeit(VON)} isch offe“ (${VON} bis ${BIS} Uhr)`
          : draussen ? 'E: Schürze umbinden – nächste Schicht in der Straußi' : 'E: Besen raushängen – Schicht in der Straußi beginnen'),
    act: schichtStart });
  // als Gast am Schanktisch, solange keine Schicht läuft
  const th = P(TH[0], TH[1] + 1.2);
  carry.spot({ x: th[0], z: th[1], r: 1.5, when: () => draussen && !bedienung.laeuft,
    hint: () => `E: Glas Neuen Süßen (${PREIS_WEIN} €) · R: Zwiebelwaie (4,50 €)`,
    act: () => carry.buy('suesser', PREIS_WEIN, 'Wirtin'),
    alt: () => carry.buy('waie', PREIS_WAIE, 'Wirtin') });

  // Ergebnistafel der Bestenliste (Umsatz einer Schicht) neben der Trotte
  const ergebnisse = ctx.bestenliste?.tafel?.({ x: P(-8.6, 0.6)[0], z: P(-8.6, 0.6)[1], heading: Math.atan2(U[0], U[1]), disziplin: 'straussi', titel: 'Beste Schicht in der Straußi' });

  const setSeason = (key) => {
    season = key;
    H.visible = key === 'herbst';
    if (ergebnisse) ergebnisse.visible = H.visible;
    for (const s of herbstHindernisse) s(H.visible);
    if (bedienung.laeuft) bedienung.abbruch();
    setze(false);
  };
  setSeason(ctx.jahreszeit?.key ?? 'sommer');

  return {
    setSeason,
    update(dt, input, player) {
      bedienung.update(dt, player);
      if ((zeit += dt) < 0.5) return;
      zeit = 0;
      const o = offen();
      // wer nicht in der Nähe ist, findet den Besen schon draußen; nach 23 Uhr kommt er herein, sobald die Schicht aus ist
      if (o && !draussen && Math.hypot(player.pos.x - STRAUSSI.tor[0], player.pos.z - STRAUSSI.tor[1]) > 45) setze(true);
      else if (!o && draussen && !bedienung.laeuft) setze(false);
    },
    // Schnittstelle für die Aufgabe (quests/straussi.js) und das Rebstück
    ort: STRAUSSI, bedienung,
    offen, get besenDraussen() { return draussen; },
    schichtStart,
    on(was, fn) { hooks[was].push(fn); },
  };
}
