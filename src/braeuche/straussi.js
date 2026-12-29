// Männlins Straußi, Kirchstraße 7 in Bamlach (Winzer- und Bauernhof mit Straußwirtschaft seit 1997): Im Markgräflerland
// dürfen Winzer:innen vier Monate im Jahr ihren eigenen Wein ausschenken – ein Reisigbesen (der „Strauß“) an der Tür
// zeigt, dass offen ist. Im Herbst gibt es Neuen Süßen (gärender Most) und ofenfrische Zwiebelwaie.
//
// In der Welt (das ganze Jahr): gepflasterter Vorplatz zwischen Kirchstraße und Wohnhaus, zwei Platanen (um die
// nördliche eine Rundbank, an der südlichen ein Stehfass), schräg vom Treppenfuß zur Straße die Stützmauer aus
// Granitblöcken mit dem alten Heuwender dahinter, vor dem Schopf eine Korbpresse (Trotte) – dort keltert die Winzerin
// im Lohn die Trauben vom eigenen Rebstück (braeuche/rebstueck.js). Das Haus selbst mit Rundbogentor, Schriftzug
// „Männlins Straussi“, Balkon, Garagentor, Fassboden und Außentreppe ist maennlin.js.
// Nur im Herbst: Bierbänke, Stammtisch unterm Sonnenschirm, Schanktisch unterm Balkon, Holzofen an der Stützmauer,
// Lichterkette, Kürbisse.
// Offen ist nach Spielzeit von 16 bis 23 Uhr (Fest „straussi“ im Festkalender, der Ausrufer kündigt es an). Dann
// hängt der Besen, in der Stube brennt Licht, die Wirtin steht am Schanktisch, Stammgäste sitzen unterm Schirm; als
// Gast kauft man mit E ein Glas Neuen Süßen, mit R eine Zwiebelwaie. Vorher steht auf der Tafel „Ab de vieri isch offe“.
// Aushelfen (Aufgabe 55, quests/straussi.js): am Rundbogentor mit E den Besen raushängen bzw. die Schürze umbinden,
// dann läuft eine Schicht mit zehn Gästen (straussi-bedienung.js); eine angefangene Schicht läuft auch nach 23 Uhr
// zu Ende. Der Umsatz jeder Schicht geht an die Bestenliste „straussi“ (bestenliste.js), die Tafel dazu steht neben
// der Trotte.
// Vorlagen: Google Street View Kirchstraße (April 2022), Luftbild, maennlin-bamlach.de, OSM (Knoten „Männlins
// Straußwirtschaft“). Wohnhaus, Schopf und Scheune samt Tor, Fenstern, Balkon und Außentreppe baut maennlin.js;
// hier kommen Hof, Möbel und das Spiel dazu, alles an derselben Fassadenlinie (FASSADE).
import * as THREE from 'three';
import { buildPerson } from '../person.js';
import { euro } from '../carry.js';
import { uhrzeit } from '../uhrzeit.js';
import { laterne } from '../nachtlicht.js';
import { mat, box, cyl, drape, paverFill } from '../bauteile.js';
import { buildMaennlin, FASSADE } from '../maennlin.js';
import { Bedienung, garnitur, fass, besen, holzofen, schanktisch, trotte, kreidetafel, lichterkette, schalter, rechteck } from '../straussi-bedienung.js';

// Westfassade des Wohnhauses (LoD2, wie maennlin.js): t läuft von der Nordwestecke nach Süden, o vom Haus weg zur Straße
const A = FASSADE.a, FL = Math.hypot(FASSADE.b[0] - A[0], FASSADE.b[1] - A[1]), U = [(FASSADE.b[0] - A[0]) / FL, (FASSADE.b[1] - A[1]) / FL], N = [-U[1], U[0]];
const RY = Math.atan2(N[0], N[1]);
const P = (t, o) => [A[0] + U[0] * t + N[0] * o, A[1] + U[1] * t + N[1] * o];
for (const t of [2.85, 5.27]) laterne(P(t, 0.3)[0], 0.4, P(t, 0.3)[1], { gr: 0.7 }); // Wandleuchten links und rechts vom Tor: nachts das Licht im Hof (muss vor dem Start gemeldet sein, nachtlicht.js)
export const STRAUSSI = { tor: P(4.11, 1.4), trotte: P(-5.4, 2.2), name: 'Männlins Straußi' };

const VON = 16, BIS = 23; // Öffnungszeit in Spielstunden
const LOHN_GAESTE = 10, PREIS_WEIN = 3, PREIS_WAIE = 4.5;
const C = { holz: 0xa8703a, braun: 0x6a4428, granit: 0xa9a59c, kies: '#cfc6b2', pflaster: '#a48a7b', beton: '#b5afa3', platten: '#9d9a92' };

export default function (ctx) {
  const { scene, world, carry, quests } = ctx;
  const haus = buildMaennlin(scene, world);                                      // Wohnhaus, Schopf und Scheune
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

  // ---------- Vorplatz: rotbraunes Pflaster vor der Straußi, graue Platten vor Scheune und Schopf, heller Beton vor
  // der Garage bis zur Stützmauer; Kiesscheiben um die Platanen ----------
  const BAUM = [[1.55, 3.5], [9.4, 4.4]], MAUER = [[13.7, 1.9], [17.0, 6.5]];      // Platanen und Stützmauer aus je zwei Standorten eingemessen
  const HOF = [[-47.95, 90.9], [-55.8, 91.25], [-56.3, 92.7], [-61.6, 94.9], [-60.2, 99.9]], STRASSE = [-49.0, 114.9];
  const PLATZ = [...HOF, STRASSE, P(17.6, 7.4), P(17.1, 6.7), P(13.6, 1.75), P(13.75, 0.05), P(0, 0.05), [-43.9, 102.8], [-47.9, 93.8]];
  scene.add(drape(world, [-63, 90, -39, 124.5], 8, 0.06, (g, X, Z, ppm) => {
    const weg = (pts) => () => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
    paverFill(g, weg(PLATZ), C.pflaster, ppm, 55);
    paverFill(g, weg([...HOF, P(-1.2, 7.9), P(-1.2, -1.6), [-47.9, 93.8]]), C.platten, ppm, 21);
    paverFill(g, weg([P(8.3, 0.05), P(13.75, 0.05), P(13.6, 1.75), P(17.1, 6.7), P(17.6, 7.4), P(9.6, 7.8), P(8.3, 3.2)]), C.beton, ppm, 34);
    g.fillStyle = C.kies;
    for (const [t, o] of BAUM) { const [x, z] = P(t, o); g.beginPath(); g.arc(X(x), Z(z), 1.7 * ppm, 0, 7); g.fill(); }
    g.fillStyle = '#6e6a66';                                                     // Kanaldeckel
    for (const [t, o] of [[7.2, 6.9], [9.0, 7.4]]) { const [x, z] = P(t, o); g.beginPath(); g.arc(X(x), Z(z), 0.33 * ppm, 0, 7); g.fill(); }
  }));
  // Platanen: dicker heller Stamm, über Kopfhöhe gestutzt, darüber die breite Krone
  const laub = new THREE.MeshLambertMaterial({ color: 0x5d8a3a });
  laub.userData.keineBlueten = true;                                             // Platanen blühen nicht rosa (jahreszeit.js)
  for (const [t, o] of BAUM) {
    const [x, z] = P(t, o), g = new THREE.Group();
    cyl(g, 0.24, 0.33, 3.3, 0xb5ae96, 0, 1.65, 0, 8);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + t; cyl(g, 0.06, 0.13, 2.2, 0x9a947c, Math.sin(a) * 0.7, 4.0, Math.cos(a) * 0.7, 6).rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7); }
    for (const [dx, dy, dz, r] of [[0, 6.4, 0, 2.5], [1.9, 5.6, 0.6, 1.9], [-1.7, 5.7, -0.9, 2.0], [0.3, 5.5, -2.0, 1.8], [-0.4, 5.7, 1.9, 1.9], [0.2, 7.6, -0.2, 1.7]]) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), laub);
      c.position.set(dx, dy, dz); c.castShadow = true;
      g.add(c);
    }
    g.position.set(x, world.heightAt(x, z), z);
    g.rotation.y = t;
    scene.add(g);
    world.addObstacle([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], 7);
  }
  {
    // Rundbank um die nördliche Platane: acht Sitzbretter mit Lehne
    const [bt, bo] = BAUM[0], by = yl(bt, bo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      box(G, 0.82, 0.06, 0.4, C.holz, bt + s * 0.8, by + 0.45, bo + c * 0.8, a);
      box(G, 0.6, 0.4, 0.05, C.holz, bt + s * 0.58, by + 0.72, bo + c * 0.58, a).rotation.x = -0.12;
      box(G, 0.06, 0.45, 0.06, C.braun, bt + s * 0.95, by + 0.22, bo + c * 0.95, a);
    }
    hindernis(bt, bo, 1.0, 1.0, 0.8);
    // Stehfass an der südlichen Platane
    fass(G, 10.3, yl(10.3, 3.5), 3.5, { r: 0.42, h: 0.95, platte: 0.5, farbe: 0x4a4642 });
    hindernis(10.3, 3.5, 0.45, 0.45, 1);
  }

  // Stützmauer aus Granitblöcken schräg vom Treppenfuß zur Straße, dahinter im Gras ein Blumenfass und der alte Heuwender
  {
    const [[t0, o0], [t1, o1]] = MAUER, L = Math.hypot(t1 - t0, o1 - o0), dt = (t1 - t0) / L, d0 = (o1 - o0) / L, n = Math.round(L);
    for (let i = 0; i < n; i++) {
      const t = t0 + dt * (i + 0.5) * (L / n), o = o0 + d0 * (i + 0.5) * (L / n);
      box(G, 0.45, 0.66, L / n - 0.03, i % 2 ? 0x9d9990 : C.granit, t, yl(t, o) + 0.2, o, Math.atan2(dt, d0));
    }
    world.addObstacle([P(t0 - d0 * 0.25, o0 + dt * 0.25), P(t1 - d0 * 0.25, o1 + dt * 0.25), P(t1 + d0 * 0.25, o1 - dt * 0.25), P(t0 + d0 * 0.25, o0 - dt * 0.25)], 0.6);
    const [bt, bo] = [15.2, 1.85];
    fass(G, bt, yl(bt, bo) + 0.1, bo, { r: 0.3, h: 0.45 });
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), mat([0xd8202a, 0xe85a9a, 0x3f8a3a][i % 3])); b.position.set(bt + Math.sin(i * 1.05) * 0.18, yl(bt, bo) + 0.63, bo + Math.cos(i * 1.05) * 0.18); G.add(b); }
    const rot = mat(0xb83a2e), hw = new THREE.Group();                             // Heuwender gleich hinter der Mauer, Achse schräg zur Straße
    hw.position.set(16.75, yl(16.75, 4.6), 4.6);
    hw.rotation.y = 0.84;
    G.add(hw);
    for (const s of [-1, 1]) {
      const rad = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 5, 16), rot);
      rad.position.set(s * 0.75, 0.52, 0);
      rad.rotation.y = Math.PI / 2;
      hw.add(rad);
      for (let k = 0; k < 4; k++) box(hw, 0.02, 1.0, 0.02, rot, s * 0.75, 0.52, 0).rotation.x = k * Math.PI / 4;
    }
    box(hw, 1.5, 0.05, 0.05, rot, 0, 0.52, 0);
    for (let k = 0; k < 7; k++) box(hw, 0.02, 0.5, 0.02, rot, -0.6 + k * 0.2, 0.3, 0.35).rotation.x = 0.7;
    box(hw, 0.05, 0.05, 1.5, rot, 0, 0.6, -0.8).rotation.x = 0.25;
  }
  // Trotte vor den Brettertoren des Schopfs
  trotte(G, -5.4, yl(-5.4, -0.2), -0.2, 0);
  hindernis(-5.4, 0.2, 0.8, 1.25, 1.6);
  // Kreidetafel am Straßenrand
  const tafel = kreidetafel(G, 7.6, yl(7.6, 7.7), 7.7, 0.25, [
    ['Hüt offe!', '', 'Neue Süeße', 'Ziibelewaie', 'us em Holzofe', 'Buurebrot'],
    ['Straußi', '', `Ab de ${uhrzeit(VON)}`, 'isch offe', '', `${VON} – ${BIS} Uhr`],
    ['Straußi', '', 'Gschlosse', '', 'Im Herbscht', 'wieder offe'],
  ]);
  hindernis(7.6, 7.7, 0.35, 0.3, 1);

  // ---------- Herbst: Tische, Schanktisch, Ofen, Lichterkette ----------
  const TISCHE = [[-3.6, 6.2], [0.4, 6.2], [4.4, 6.0], [7.6, 5.9]];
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
  // Schanktisch unter dem Balkon; der Holzofen steht mit dem Rücken an der Stützmauer, der Ofenmund schaut zum Hof
  const TH = [6.3, 1.25], OF = [14.4, 4.65], OR = -0.955, OV = [Math.sin(OR), Math.cos(OR)];
  schanktisch(H, TH[0], yl(...TH), TH[1], 0);
  hHerbst(TH[0], TH[1], 0.9, 0.4, 1);
  holzofen(H, OF[0], yl(...OF), OF[1], OR);
  herbstHindernisse.push(schalter(world, rechteck(...P(OF[0] + 0.17, OF[1] + 0.25), RY + OR, 1.3, 0.75), 1.6));
  // Lichterkette vom Balkon zu den Platanen und über die Tische, Kürbisse am Tor
  lichterkette(H, [[BAUM[0][0], yl(...BAUM[0]) + 3.3, BAUM[0][1]], [4.5, 3.75, 1.0], [7.05, 3.75, 1.0], [BAUM[1][0], yl(...BAUM[1]) + 3.3, BAUM[1][1]]], { n: 8, hang: 0.3 });
  for (const [t, o, r] of [[5.05, 0.35, 0.2], [5.35, 0.5, 0.14], [3.15, 0.3, 0.16]]) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(0xe2761a, { emissive: 0x401800 }));
    k.material.userData.noSeason = true;
    k.position.set(t, yl(t, o) + r * 0.8, o); k.scale.y = 0.78;
    H.add(k);
  }

  // ---------- Besen, Wirtin, Stammgäste ----------
  const strauss = besen(H);
  const besenLage = (draussen) => {
    if (draussen) { strauss.position.set(5.02, 2.3, 0.3); strauss.rotation.set(0.5, 0, Math.PI + 0.25); } // am Tor, Reisig nach oben
    else { strauss.position.set(5.1, 0.75, 0.16); strauss.rotation.set(-0.12, 0, 0.1); }                      // lehnt neben dem Tor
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
    plaetze, weg: [-62.5, 90], theke: P(TH[0], TH[1] + 1.2), ofen: P(OF[0] + OV[0] * 1.5, OF[1] + OV[1] * 1.5),
  });

  const fest = ctx.feste?.melde({ id: 'straussi', name: 'Männlins Straußi', ruf: 'D Strüßi bi s Männlins', jahreszeit: 'herbst', von: VON, bis: BIS,
    ort: { x: STRAUSSI.tor[0], z: STRAUSSI.tor[1], name: 'Kirchstraße 7', ruf: 'Kirchstroß' },
    ansage: `Ab de ${uhrzeit(VON)} isch d Strüßi offe – Neue Süeße un Ziibelewaie bi s Männlins in de Kirchstroß!` });
  let season = 'sommer', draussen = false, zeit = 0;
  const offen = () => season === 'herbst' && (fest ? ctx.feste.laeuft('straussi') : true);
  const hooks = { start: [], ende: [] };

  const setze = (b) => {
    draussen = b;
    besenLage(b);
    OFFEN.visible = b;
    haus?.stubenlicht(b);                                                        // in der Stube brennt Licht, solange offen ist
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
  const ergebnisse = ctx.bestenliste?.tafel?.({ x: P(-8.5, 1.1)[0], z: P(-8.5, 1.1)[1], heading: Math.atan2(U[0], U[1]), disziplin: 'straussi', titel: 'Beste Schicht in der Straußi' });

  const setSeason = (key) => {
    season = key;
    haus?.setSeason(key);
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
