// Arbeiten in der Gärtnerei Hugenschmidt (Aufgabe 60, quests/gaertner.js): Schichten im Jahreslauf und die Ware dazu.
//
// So spielt es sich: Neben der Schiebetür des Verkaufshauses steht der Meister oder die Meisterin mit einer Kreidetafel.
// Zwischen 8 und 18 Uhr Spielzeit beginnt man dort mit E eine Schicht aus drei Arbeiten, je Jahreszeit andere:
//   Frühling  Sämlinge pikieren (Arbeitstisch) · Kisten auf die Verkaufstische räumen · Kundschaft beraten
//   Sommer    Geranienkästen bepflanzen (Arbeitstisch) · Hitzewache: gießen und lüften · einen Blumenkübel ins Dorf bringen
//   Herbst    Laub rechen · Herbststufen dekorieren · Grabgesteck binden und mit zwei weiteren auf den Friedhof legen
//   Winter    Adventskranz binden · Christbäume verkaufen und einnetzen · Frostschutz: Vlies und Heizung
// Eine Schicht dauert rund vier bis sechs echte Minuten. Jede Arbeit bekommt 0 bis 3 Sterne; geschafft ist die
// Schicht, wenn mindestens zwei Arbeiten einen Stern haben. Die Tischarbeiten stehen in gaertner-tisch.js, die Pflanzen in
// gaertner-ware.js. Außerhalb der Zeit ist die Schiebetür zu (wer drin ist, kommt noch hinaus), eine angefangene Schicht
// darf man fertig machen, auch nach dem Neuladen (die laufende Arbeit beginnt dann neu).
//
// Lohn (zum Vergleich: Aufträge 5–18 € je Runde, Straußi 8 € und Trinkgeld):
//   je Arbeit    ★ 3 €   ★★ 4 €   ★★★ 5 €   ohne Stern nichts         → 6–15 € je Schicht
//   Trinkgeld    1 € (rasch) / 0,50 € je Kund:in, nur Frühling (5 Kund:innen) und Winter (4)
//   Laufbahn     Zuschlag je Schicht: Aushilfe 0 €, Gärtner:in (ab 3 Schichten) 1 €, Vorarbeiter:in (ab 8) 2 €,
//                Gärtnermeister:in (ab 15) 3 €
//   Dienst des Tages  12 € obendrauf (dienstLohn), doppelte Vereinspunkte
//   Alle sechs Kübel im Dorf: einmalig 20 € und 10 Ansehen
//
// Was bleibt: Was man in der Schicht macht, ist bis zum nächsten Spieltag zu sehen (Topfplatte, Kästen, Kranz, volle
// Tische, geharkter Hof, Stufen, verkaufte Bäume, Vlies, Gestecke). Die Blumenkübel im Dorf bleiben für immer und werden
// je Jahreszeit umgepflanzt.
// Sichtbarer Jahreslauf: Im Verkaufshaus liegen auf sechs Tischabschnitten die Sorten der Jahreszeit mit Steckschildern,
// unter dem Dach hängen Petunien, Heidekörbe oder Strohsterne; im Hof Laub und Kompostsilo (Herbst) oder der
// Christbaumverkauf mit Netzmaschine (Winter). Im Sommer ist alles wie von gaertnerei.js gebaut.
// Spielstand: localStorage bamla.gaertner. Schnittstelle für die Aufgabe: laeuft, arbeit, ziel(), on('start' | 'ende').
import * as THREE from 'three';
import { P, A, O, toUV, MAIN, SOUTH, WEST, BEDS } from '../gaertnerei-site.js';
import { KIRCHE } from '../kirche.js';
import { zeit, spieltag } from '../zeit.js';
import { buildPerson, animateWalk, dressPerson } from '../person.js';
import { box, canvasTex, texMat } from '../bauteile.js';
import { kreidetafel, schalter } from '../straussi-bedienung.js';
import { VC, VC_DRAUSSEN, geo, mesh, lauf, pflanze, SORTEN, ampel, kuebel, KUEBEL, christbaum, BAUMARTEN, gesteck, kisteMit, kistenId, topfId, TRAGE, MEINE } from '../gaertner-ware.js';
import { Tischspiel, balken, zeigePikieren, zeigeKaesten, zeigeKranz, zeigeStufen } from '../gaertner-tisch.js';

const STORE = 'bamla.gaertner';
export const VON = 8, BIS = 18;
const LOHN = [0, 3, 4, 5];
export const LAUFBAHN = [[0, 'Aushilfe', 0], [3, 'Gärtner:in', 1], [8, 'Vorarbeiter:in', 2], [15, 'Gärtnermeister:in', 3]];
export const MEISTER = P(-21.9, 9.7);                 // hier beginnt die Schicht
const PLAN = { fruehling: ['pikieren', 'raeumen', 'beraten'], sommer: ['kasten', 'giessen', 'kuebel'], herbst: ['laub', 'stufen', 'gesteck'], winter: ['kranz', 'baeume', 'frost'] };
const TAFEL = { fruehling: ['Pikiere', 'Ruume', 'Verchaufe'], sommer: ['Chäschte', 'Gieße', 'Uslifere'], herbst: ['Laub reche', 'Dekoriere', 'Gsteck binde'], winter: ['Chränz binde', 'Chrischtbäum', 'Froschtschutz'] };
// Plätze der Blumenkübel im Dorf: [x, z, Drehung, Name]
export const KUEBEL_ORTE = [
  [-206.6, -94.3, -0.45, 'Halle und Kindergarten'], [-126.8, -76.5, -1.5, 'Bushaltestelle'], [-145.5, -92.9, 0, 'Bädermuseum'],
  [-67.5, -33.6, 0.1, 'Altes Rathaus'], [-60.0, -47.3, 1.23, 'Storchengasse'], [-61.6, 54.7, -1.57, 'Friedhofstor'],
];
const GRAEBER = [KIRCHE.toWorld(-7.5, 27.2), KIRCHE.toWorld(1.7, 25.9), KIRCHE.toWorld(7.4, 26.0)]; // am Hauptweg, auf dem Grabbeet
const SF = SOUTH.floor, MF = MAIN.floor, WF = WEST.floor;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const mische = (a) => [...a].sort(() => Math.random() - 0.5);
const rect = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), c4 = new THREE.Color();
const setze = (im, i, x, y, z, s = 1, ry = 0, rx = 0) => im.setMatrixAt(i, m4.compose(p4.set(x, y, z), q4.setFromEuler(e4.set(rx, ry, 0)), typeof s === 'number' ? s4.setScalar(s) : s4.set(...s)));

// Schilder von beiden Seiten lesbar
const rueckseite = (m) => { const h = new THREE.Mesh(m.geometry, m.material); h.rotation.y = Math.PI; h.position.z = -0.03; m.add(h); };

// Schriftblase über Kund:innen, bleibt stehen, bis der Wunsch erfüllt ist
function blase(text) {
  const F = 'bold 30px system-ui, sans-serif', z = [''];
  const mess = document.createElement('canvas').getContext('2d');
  mess.font = F;
  for (const w of text.split(' ')) { const l = z[z.length - 1]; if (l && mess.measureText(l + ' ' + w).width > 440) z.push(w); else z[z.length - 1] = l ? l + ' ' + w : w; }
  const B = 484, H = 34 + z.length * 38, t = canvasTex(B, H + 24, (g) => {
    g.fillStyle = '#fffdf4'; g.strokeStyle = '#1d2633'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(3, 3, B - 6, H - 4, 16); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(B / 2 - 12, H - 3); g.lineTo(B / 2, H + 20); g.lineTo(B / 2 + 12, H - 3); g.fill();
    g.fillStyle = '#1d2633'; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle';
    z.forEach((l, i) => g.fillText(l, B / 2, 35 + i * 38));
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, fog: false, depthTest: false }));
  s.scale.set(B * 0.0046, (H + 24) * 0.0046, 1);
  s.center.set(0.5, 0);
  s.renderOrder = 6;
  return s;
}

export default function (ctx) {
  const { scene, world, carry, quests, player } = ctx;
  let season = ctx.jahreszeit?.key ?? 'sommer';

  // ---------- Spielstand ----------
  const s = { tag: spieltag(), saison: season, spuren: {}, kuebel: 0, gepflegt: 0, schichten: 0, schicht: null };
  try { Object.assign(s, JSON.parse(localStorage.getItem(STORE))); } catch { /* privater Modus */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* privater Modus */ } };
  const stufe = () => LAUFBAHN.filter(([n]) => s.schichten >= n).pop();
  const offen = () => zeit.stunde >= VON && zeit.stunde < BIS;

  // Rahmen wie gaertnerei.js: lokale x = v, z = −u
  const G = new THREE.Group();
  G.position.set(O[0], 0, O[1]); G.rotation.y = A;
  scene.add(G);
  const L = (o, u, v, y, ry = 0) => { o.position.set(v, y, -u); o.rotation.y = ry; return o; };
  const boden = (u, v) => world.heightAt(...P(u, v));
  const gruppe = (parent = G) => { const g = new THREE.Group(); parent.add(g); return g; };
  const hier = (u, v) => Math.hypot(player.pos.x - P(u, v)[0], player.pos.z - P(u, v)[1]);

  // ---------- HUD ----------
  const hud = document.createElement('div');
  hud.id = 'gaertner-hud';
  hud.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:130px;background:#1d2633e0;color:#fff;border-radius:8px;padding:8px 14px;font-size:14px;line-height:1.45;text-align:center;pointer-events:none;text-shadow:0 1px 2px #000a;max-width:min(440px,calc(100vw - 32px));z-index:15';
  hud.hidden = true;
  document.body.append(hud);
  let hudAlt = '';
  const zeigeHud = (titel, html) => {
    hud.hidden = !titel;
    const t = titel ? `<b>${titel}</b> <small>(Arbeit ${(s.schicht?.i ?? 0) + 1} von 3)</small><br>${html}` : '';
    if (t !== hudAlt) hud.innerHTML = hudAlt = t;
  };

  // ---------- Vor dem Verkaufshaus: Meister:in, Tafel, Schiebetür, Öffnungszeiten ----------
  const chef = buildPerson(lauf(4711), 0x3f7d3a);
  dressPerson(chef, 'strohhut');
  chef.traverse((o) => { if (o.isMesh) o.material.userData.noSeason = true; });
  const chefY = world.groundAt(...P(-21.1, 9.75), boden(-21.1, 9.75) + 1);
  L(chef, -21.1, 9.75, chefY, 0.25);
  G.add(chef);
  const chefOrt = { mesh: { get position() { return chef.getWorldPosition(new THREE.Vector3()); } } };
  const sagt = (t, sek = 6) => { if (quests.ansehen && !player.car && hier(-21.1, 9.75) < 30) quests.ansehen.say(chefOrt, t, false, sek); else quests.toast(`👩‍🌾 Gärtnerei: „${t}“`, sek); };
  const tafeln = Object.fromEntries(Object.keys(PLAN).map((k) => [k, kreidetafel(gruppe(), 0, 0, 0, 0, [['Gärtnerei', `offe ${VON}–${BIS} Uhr`, 'Hilf gsuecht!', ...TAFEL[k]], ['Zue!', 'Mir sin wider', `vo ${VON} bis ${BIS} Uhr`, 'für euch do']])]));
  for (const t of Object.values(tafeln)) t.traverse((o) => { if (o.isMesh) o.material.userData.noSeason = true; }); // dunkelgrüne Tafel blüht nicht
  for (const t of Object.values(tafeln)) L(t, -21.35, 8.55, boden(-21.35, 8.55) + 0.02, 0.35);
  { // Schild mit den Öffnungszeiten am Giebel neben der Tür
    const sch = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), texMat(canvasTex(256, 160, (g) => {
      g.fillStyle = '#f4f1e4'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#2f6b3a'; g.fillRect(0, 0, 256, 46);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 27px system-ui'; g.fillText('Hugenschmidt', 128, 33);
      g.fillStyle = '#23402a'; g.font = '22px system-ui'; g.fillText('Verkauf täglich', 128, 82); g.font = 'bold 34px system-ui'; g.fillText(`${VON} – ${BIS} Uhr`, 128, 126);
    })));
    sch.material.userData.noSeason = true;
    G.add(L(sch, SOUTH.u0 - 0.09, 16.45, SF + 1.45));
  }
  // zweiter Flügel der Schiebetür: steht am Tag hinter dem festen, nach Feierabend vor der Öffnung
  const tuer = gruppe(), glas = new THREE.MeshPhongMaterial({ color: 0xcfe6ea, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  tuer.add(mesh(geo('gtuer', (k) => { for (const x of [-1.2, 0, 1.2]) k.box(0.06, 2.12, 0.05, 0xc6cacd, x, 1.1, 0); for (const y of [0.06, 0.9, 2.14]) k.box(2.46, 0.07, 0.05, 0xc6cacd, 0, y, 0); k.box(0.04, 0.3, 0.05, 0x4a4e52, 1.1, 1.05, 0.04); }), VC));
  { const sch = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.05), glas); sch.position.y = 1.1; sch.renderOrder = 2; tuer.add(sch); }
  let auf = 1;
  const tuerSperre = schalter(world, rect(SOUTH.u0 - 0.3, 13.1, SOUTH.u0 - 0.1, 15.7), 2.6);
  function tuerBewegen(dt) {
    const [pu, pv] = toUV(player.pos.x, player.pos.z);
    const drin = pu > SOUTH.u0 - 0.6 && pu < SOUTH.u0 + 3.5 && pv > 11 && pv < 18; // wer noch drin ist, kommt hinaus
    const will = offen() || s.schicht || drin ? 1 : 0;
    if (auf === will && dt) return;
    auf = dt ? clamp(auf + Math.sign(will - auf) * dt * 0.8, 0, 1) : will;
    L(tuer, SOUTH.u0 - 0.25, 14.4 - 2.4 * auf, SF);
    tuerSperre(auf < 0.4);
  }

  // ---------- Arbeitstisch im Gewächshaus und Herbststufen draußen ----------
  const TV = 7, TU = 1.0, TH = 0.88;
  { const t = mesh(geo('arbeitstisch', (k) => { k.box(2.7, 0.05, 0.95, 0x9a7650, 0, TH - 0.025, 0); for (const x of [-1.25, 1.25]) for (const z of [-0.4, 0.4]) k.box(0.08, TH - 0.05, 0.08, 0x7a5a38, x, (TH - 0.05) / 2, z); k.box(2.5, 0.04, 0.8, 0x8a6844, 0, 0.3, 0); k.box(2.7, 0.14, 0.03, 0x8a6844, 0, TH + 0.06, -0.46);
    for (let i = 0; i < 4; i++) k.add(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 9), 0x8a4e34, -1.15 + (i % 2) * 0.03, TH + 0.08 + i * 0.05, -0.28); k.box(0.42, 0.24, 0.34, 0x3c5a34, 0.9, 0.44, 0.05); k.box(0.42, 0.2, 0.34, 0x466a3c, 0.35, 0.42, 0.05); }));
    G.add(L(t, TU, TV, MF + 0.02, Math.PI));
    world.addObstacle(rect(TU - 0.48, TV - 1.35, TU + 0.48, TV + 1.35), 0.95); }
  const tisch = gruppe(); L(tisch, TU, TV, MF + 0.02 + TH, Math.PI);
  const RAHMEN = { group: tisch, cam: [0, 0.92, 0.86], look: [0, 0.02, -0.04], stand: P(TU + 1.05, TV), facing: A };
  const ablage = gruppe(tisch); ablage.position.set(-0.72, 0, 0); // hier bleibt das Ergebnis stehen
  const stufenG = gruppe(); L(stufenG, -21.0, 17.75, boden(-21.0, 17.75) + 0.02);
  const stufenHolz = mesh(geo('herbststufen', (k, r) => { for (const [z, y] of [[0.32, 0.25], [-0.02, 0.55], [-0.36, 0.85]]) { k.box(1.95, 0.04, 0.34, 0xa8804e, 0, y - 0.02, z); k.box(1.95, y - 0.04, 0.03, 0x8a6238, 0, (y - 0.04) / 2, z + 0.13); } for (const x of [-0.96, 0.96]) k.box(0.03, 0.84, 0.06, 0x7a5630, x, 0.42, -0.5); for (let i = 0; i < 60; i++) k.box(0.12, 0.008, 0.008, 0xd8b860, (r() - 0.5) * 2.2, 0.01, 0.55 + r() * 0.2, 0, r() * 3); }));
  stufenG.add(stufenHolz);
  const stufenSperre = schalter(world, rect(-21.35, 16.75, -20.55, 18.75), 1);
  const RAHMEN_STUFEN = { group: stufenG, cam: [0, 1.75, 1.75], look: [0, 0.62, -0.1], stand: P(-22.5, 17.75), facing: A + Math.PI, ohneFigur: true };
  const stufenWare = gruppe(stufenG);

  // ---------- Verkaufshaus: Sorten der Jahreszeit auf sechs Tischabschnitten ----------
  // [u0, u1, v0, v1, Station [u, v], Schild v, Blickrichtung des Schilds]
  const ABSCHNITT = [
    [-19.8, -10.7, 9.8, 11.5, [-16.5, 12.35], 11.62, Math.PI / 2], [-10.3, -1.2, 9.8, 11.5, [-5.2, 12.35], 11.62, Math.PI / 2],
    [-17.4, -10.4, 13.4, 15.4, [-11.6, 12.5], 13.2, -Math.PI / 2], [-10.0, -3.1, 13.4, 15.4, [-9.0, 16.3], 15.62, Math.PI / 2],
    [-19.8, -10.7, 17.35, 19.0, [-16.2, 16.45], 17.2, -Math.PI / 2], [-10.3, -1.2, 17.35, 19.0, [-4.2, 16.45], 17.2, -Math.PI / 2],
  ];
  const tischY = SF + 0.78;
  const laden = {}; // je Jahreszeit: { g, kisten: [Mesh je Abschnitt], ampeln }
  const schilder = ABSCHNITT.map(([, , , , [su], sv, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.27), texMat(canvasTex(256, 80, () => {}))); m.material.userData.noSeason = true; rueckseite(m); G.add(L(m, su, sv, tischY + 0.62, ry)); m.add(mesh(geo('schildstab', (k) => k.box(0.03, 0.66, 0.02, 0x7a5a38, 0, -0.38, -0.01)))); return m; });
  function ladenBauen(key) {
    const g = gruppe(), r = lauf(key.length * 77 + 3), kisten = [];
    ABSCHNITT.forEach(([u0, u1, v0, v1, [su]], a) => {
      const so = SORTEN[key][a], gap = so.gap ?? 0.37, pl = [], luecke = [];
      for (let u = u0 + gap / 2; u < u1; u += gap) for (let v = v0 + gap / 2; v < v1 - gap * 0.3; v += gap) (key === 'fruehling' && Math.abs(u - su) < 0.95 ? luecke : pl).push([u, v]);
      const im = (list) => {
        const m = new THREE.InstancedMesh(pflanze(so.id), VC, list.length);
        list.forEach(([u, v], i) => setze(m, i, v + (r() - 0.5) * 0.04, tischY, -u + (r() - 0.5) * 0.04, 0.9 + r() * 0.25, r() * 6));
        m.receiveShadow = true;
        m.computeBoundingSphere();
        g.add(m);
        return m;
      };
      im(pl);
      if (luecke.length) kisten[a] = im(luecke); // im Frühling erst nach dem Räumen voll
    });
    if (key !== 'fruehling') { // im Frühling hängen die Petunien von gaertnerei.js
      const pl = [];
      for (let u = -3; u > SOUTH.u0 + 1; u -= 3) for (const v of [SOUTH.v0 + 1.3, (SOUTH.v0 + SOUTH.v1) / 2, SOUTH.v1 - 1.3]) pl.push([u, v]);
      const m = new THREE.InstancedMesh(ampel(key), VC, pl.length);
      pl.forEach(([u, v], i) => setze(m, i, v, SOUTH.eave - 0.45, -u, 1, key === 'winter' ? (i % 3) * 0.5 : i));
      m.computeBoundingSphere();
      g.add(m);
    }
    return { g, kisten };
  }
  const bestand = () => ['gaertnerei-tische', 'gaertnerei-ampeln'].map((n) => scene.getObjectByName(n));
  function ladenZeigen() {
    if (season !== 'sommer') laden[season] ??= ladenBauen(season);
    for (const [k, l] of Object.entries(laden)) l.g.visible = k === season;
    laden.fruehling?.kisten.forEach((m, i) => { m.visible = !!s.spuren.raeumen || !!raeumt?.fertig.has(i); });
    const [t, a] = bestand();
    if (t) t.visible = season === 'sommer';
    if (a) a.visible = season === 'sommer' || season === 'fruehling';
    schilder.forEach((m, i) => {
      m.visible = season !== 'sommer';
      if (season === 'sommer' || m.saison === season) return;
      m.saison = season;
      const g = m.material.map.image.getContext('2d'), so = SORTEN[season][i];
      g.fillStyle = '#f6f2e0'; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#2f6b3a'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 74);
      g.fillStyle = '#23402a'; g.textAlign = 'center'; g.font = 'bold 30px system-ui, "Segoe UI Emoji"'; g.fillText(`${so.icon} ${so.name}`, 128, 51, 236);
      m.material.map.needsUpdate = true;
    });
  }

  // ---------- Herbst: Laub im Hof, Kompostsilo ----------
  const herbst = gruppe(), KOMPOST = [-20.6, -4.6], N_LAUB = 170;
  { const k = mesh(geo('kompostsilo', (kit) => { for (let i = 0; i < 5; i++) { const y = 0.1 + i * 0.2; kit.box(2.0, 0.12, 0.04, 0x8a6a44, 0, y, -1); for (const x of [-1, 1]) kit.box(0.04, 0.12, 2.0, 0x7e603c, x, y, 0); } for (const x of [-1, 1]) for (const z of [-1, 1]) kit.box(0.09, 1.1, 0.09, 0x6a4e30, x, 0.55, z); }), VC_DRAUSSEN);
    L(k, KOMPOST[0], KOMPOST[1], boden(...KOMPOST), Math.PI); herbst.add(k); } // Öffnung nach Norden (+u)
  const kompostSperren = [rect(-21.75, -5.7, -21.5, -3.5), rect(-21.6, -5.75, -19.6, -5.5), rect(-21.6, -3.7, -19.6, -3.45)].map((r) => schalter(world, r, 1.1));
  const haufen = mesh(geo('laubhaufen', (k, r) => { k.add(new THREE.ConeGeometry(0.9, 0.6, 12), 0x7a4a22, 0, 0.3, 0); for (let i = 0; i < 160; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.9; k.add(new THREE.BoxGeometry(0.12, 0.012, 0.09), [0xc8741e, 0xb8501a, 0xd8a02a, 0x8a4a20][i % 4], Math.cos(a) * d, 0.62 * (1 - d / 0.95) + 0.03, Math.sin(a) * d, r() - 0.5, r() * 6, r() - 0.5); } }));
  L(haufen, KOMPOST[0] - 0.05, KOMPOST[1], boden(...KOMPOST)); herbst.add(haufen);
  const laub = { u: new Float32Array(N_LAUB), v: new Float32Array(N_LAUB), r: new Float32Array(N_LAUB), weg: new Uint8Array(N_LAUB), im: new THREE.InstancedMesh(geo('blatt', (k) => { k.box(0.17, 0.012, 0.11, 0xffffff, 0, 0, 0, 0, 0, 0.12); k.box(0.1, 0.012, 0.16, 0xffffff, 0.01, 0.004, 0, 0.1); }), new THREE.MeshLambertMaterial({ vertexColors: true }), N_LAUB) };
  laub.im.material.userData.noSeason = true;
  laub.im.frustumCulled = false;
  for (let i = 0; i < N_LAUB; i++) laub.im.setColorAt(i, c4.setHex([0xd8801e, 0xc8541a, 0xe8b02a, 0x9a4a20, 0xb03a18][i % 5]));
  herbst.add(laub.im);
  const hofY = (u, v) => boden(u, v) + 0.03;
  function laubNeu(leer) {
    const r = lauf(spieltag() % 9999 + 11);
    for (let i = 0; i < N_LAUB; i++) { laub.u[i] = -18.3 + r() * 9.5; laub.v[i] = -9 + r() * 9.2; laub.r[i] = r() * 6; laub.weg[i] = leer && i > 8 ? 1 : 0; }
    laubSetzen();
  }
  const blatt = (i) => setze(laub.im, i, laub.v[i], laub.weg[i] ? -999 : hofY(laub.u[i], laub.v[i]) + (i % 4) * 0.012, -laub.u[i], 1, laub.r[i]);
  function laubSetzen() {
    let n = 0;
    for (let i = 0; i < N_LAUB; i++) { blatt(i); n += laub.weg[i]; }
    laub.im.instanceMatrix.needsUpdate = true;
    haufen.scale.setScalar(0.35 + 0.65 * (n / N_LAUB));
    return n;
  }

  // ---------- Winter: Christbaumverkauf im Hof, Netzmaschine, Vlies, Heizung ----------
  const winter = gruppe(), HOEHEN = { klein: 1.3, mittel: 1.8, gross: 2.4 };
  const BAEUME = [['nord', 'klein'], ['blau', 'mittel'], ['nord', 'gross'], ['blau', 'klein'], ['nord', 'mittel'], ['blau', 'gross'], ['nord', 'mittel'], ['blau', 'klein']]
    .map(([art, gr], i) => ({ art, gr, h: HOEHEN[gr], u: -9.6 - (i % 4) * 2.4 - (i > 3 ? 1.0 : 0), v: i < 4 ? -2.2 : -5.4 }));
  for (const b of BAEUME) {
    b.g = mesh(christbaum(b.art, b.h)); // ohne Schnee: frisch geschlagen, die Arten muss man unterscheiden können
    L(b.g, b.u, b.v, boden(b.u, b.v), b.u); winter.add(b.g);
    b.name = `${BAUMARTEN[b.art].name}, ${b.h.toFixed(2).replace('.', ',')} m`;
  }
  const NETZ = [-20.2, -7.6];
  { const n = mesh(geo('netzmaschine', (k) => { k.add(new THREE.CylinderGeometry(0.42, 0.24, 0.7, 16, 1, true).rotateX(Math.PI / 2), 0xb8bcc0, 0, 0.95, 0.1); k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 16, 1, true).rotateX(Math.PI / 2), 0xf0f0ea, 0, 0.95, -0.5); k.add(new THREE.TorusGeometry(0.43, 0.025, 6, 20), 0xc8281e, 0, 0.95, 0.45); for (const x of [-0.35, 0.35]) for (const z of [-0.6, 0.3]) k.box(0.05, 0.85, 0.05, 0x55595c, x, 0.42, z); k.box(0.76, 0.05, 1.0, 0x55595c, 0, 0.62, -0.15); }), VC_DRAUSSEN);
    n.material.side = THREE.DoubleSide;
    L(n, ...NETZ, boden(...NETZ), -0.6); winter.add(n); }
  { const sch = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), texMat(canvasTex(384, 136, (g) => { g.fillStyle = '#1f4a2c'; g.fillRect(0, 0, 384, 136); g.strokeStyle = '#e8c050'; g.lineWidth = 6; g.strokeRect(6, 6, 372, 124); g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.font = 'bold 46px Georgia, serif'; g.fillText('Christbäume', 192, 62); g.font = '28px Georgia, serif'; g.fillText('frisch us em Schwarzwald', 192, 104); })));
    sch.material.userData.noSeason = true;
    rueckseite(sch);
    L(sch, -20.6, -0.6, boden(-20.6, -0.6) + 1.35, 0.5); winter.add(sch);
    for (const x of [-0.8, 0.8]) { const p = box(sch, 0.07, 1.7, 0.07, 0x6a4a2c, x, -0.55, -0.05); p.castShadow = true; } }
  const baumSperren = BAEUME.map((b) => schalter(world, rect(b.u - 0.25, b.v - 0.25, b.u + 0.25, b.v + 0.25), 2));
  const netzSperre = schalter(world, rect(NETZ[0] - 0.55, NETZ[1] - 0.45, NETZ[0] + 0.55, NETZ[1] + 0.45), 1.3);

  // Vlies: Bahn über Frühbeete, wird beim Ziehen länger. a = Zugrichtung ('u' | 'v'), von → bis, quer q0 … q1
  const vliesMat = new THREE.MeshLambertMaterial({ color: 0xcfe0ee, side: THREE.DoubleSide, transparent: true, opacity: 0.93 });
  vliesMat.userData.noSeason = true;
  const beetHoch = (u, v) => { let y = boden(u, v) + 0.06; for (const b of BEDS) if (u > b.u0 - 0.25 && u < b.u1 + 0.25 && v > b.v0 - 0.2 && v < b.v1 + 0.2) y = Math.max(y, boden((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2) + (b.lid ? 0.7 : 0.5)); return y; };
  const BAHNEN = [
    { a: 'v', von: 3.0, bis: 20.9, q0: -28.75, q1: -22.85, start: [-22.35, 3.4], ende: [-22.35, 20.4], name: 'die langen Beete' },
    { a: 'u', von: -20.95, bis: -1.85, q0: 6.6, q1: 9.12, start: [-19.0, 5.7], ende: [-1.2, 6.3], name: 'die Beete am Verkaufshaus' },
    { a: 'u', von: -1.35, bis: -9.95, q0: 1.35, q1: 6.12, start: [-1.0, 1.0], ende: [-10.2, 1.0], name: 'die Beete am Gewächshaus' },
  ].map((b) => {
    const n = 40, m = 8, pos = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const l = b.von + ((b.bis - b.von) * i) / n, q = b.q0 + ((b.q1 - b.q0) * j) / m, [u, v] = b.a === 'u' ? [l, q] : [q, l]; pos.push(v, beetHoch(u, v) + ((i + j) % 2) * 0.03, -u); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = i * (m + 1) + j; idx.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2); }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals();
    const me = new THREE.Mesh(ge, vliesMat); me.receiveShadow = true; winter.add(me);
    const rolle = mesh(new THREE.CylinderGeometry(0.16, 0.16, Math.abs(b.q1 - b.q0), 10).rotateZ(Math.PI / 2), vliesMat);
    if (b.a === 'u') rolle.rotation.y = 0; else rolle.rotation.y = Math.PI / 2;
    winter.add(rolle);
    const steine = new THREE.InstancedMesh(geo('beschwerstein', (k) => k.add(new THREE.IcosahedronGeometry(0.13).scale(1.3, 0.7, 1), 0x8a8680, 0, 0.06, 0)), VC_DRAUSSEN, 8);
    for (let i = 0; i < 8; i++) { const q = b.q0 + ((b.q1 - b.q0) * (i % 4 + 0.5)) / 4, l = i < 4 ? b.von : b.bis, [u, v] = b.a === 'u' ? [l, q] : [q, l]; setze(steine, i, v, beetHoch(u, v), -u, 1, i); }
    winter.add(steine);
    return Object.assign(b, { n, m, me, rolle, steine, setze(p, fest) {
      const k = Math.floor(clamp(p, 0, 1) * n);
      ge.setDrawRange(0, k * m * 6);
      me.visible = k > 0;
      const l = b.von + ((b.bis - b.von) * k) / n, q = (b.q0 + b.q1) / 2, [u, v] = b.a === 'u' ? [l, q] : [q, l];
      rolle.position.set(v, beetHoch(u, v) + 0.16, -u);
      rolle.visible = !fest; steine.visible = !!fest;
    } });
  });

  // ---------- Sommer: Hahn und Lüftungskurbel, Schattiergewebe unter dem Pultdach ----------
  const HAHN = [-0.75, -1.1], KURBEL = [0.95, -5.4];
  G.add(L(mesh(geo('wasserhahn', (k) => { k.box(0.1, 1.0, 0.1, 0x6a5038, 0, 0.5, 0); k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateX(Math.PI / 2), 0xc9a23a, 0, 0.85, 0.12); k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6), 0xc9a23a, 0, 0.81, 0.2); k.box(0.12, 0.02, 0.02, 0x2f6fd8, 0, 0.93, 0.1); k.add(new THREE.CylinderGeometry(0.3, 0.26, 0.34, 14, 1, true), 0x6f7a80, 0, 0.17, 0.3); k.add(new THREE.CylinderGeometry(0.29, 0.29, 0.01, 14), 0x4f8fb0, 0, 0.28, 0.3); }), VC_DRAUSSEN), -0.25, -1.1, boden(-0.4, -1.1)));
  const kurbel = gruppe(); L(kurbel, 0.2, -5.6, WF + 1.25, Math.PI); // an der Südwand innen
  kurbel.add(mesh(geo('kurbel', (k) => { k.add(new THREE.TorusGeometry(0.17, 0.016, 6, 18), 0x3a3c3e, 0, 0, 0.12); k.box(0.32, 0.025, 0.02, 0x3a3c3e, 0, 0, 0.12); k.box(0.025, 0.32, 0.02, 0x3a3c3e, 0, 0, 0.12); k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6).rotateX(Math.PI / 2), 0xc8281e, 0.15, 0, 0.17); })));
  const gewebeMat = new THREE.MeshLambertMaterial({ color: 0xf1f1ec, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false });
  const gewebe = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.5).rotateX(Math.PI / 2).translate(0, 0, -1.75), gewebeMat); m.position.set(-3.7, WEST.low + 0.42, -(1.8 + i * 3.6)); m.rotation.z = Math.atan2(WEST.high - WEST.low, WEST.v1 - WEST.v0); m.scale.z = 0.08; G.add(m); return m; });

  // ---------- Kübel im Dorf ----------
  const kuebelIm = Object.fromEntries(Object.keys(PLAN).map((k) => { const m = new THREE.InstancedMesh(kuebel(k), VC, KUEBEL_ORTE.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return [k, m]; }));
  const kuebelSperren = KUEBEL_ORTE.map(([x, z, ry]) => { const c = Math.cos(ry), si = Math.sin(ry), [w, , d] = KUEBEL; return schalter(world, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c + b * si, z - a * si + b * c]), 0.6); });
  function kuebelZeigen() {
    for (const [k, m] of Object.entries(kuebelIm)) {
      m.visible = k === season && s.kuebel > 0;
      if (!m.visible) continue;
      m.count = s.kuebel;
      KUEBEL_ORTE.slice(0, s.kuebel).forEach(([x, z, ry], i) => setze(m, i, x, world.groundAt(x, z, world.heightAt(x, z) + 0.6), z, 1, ry));
      m.instanceMatrix.needsUpdate = true;
    }
    kuebelSperren.forEach((f, i) => f(i < s.kuebel));
  }
  // ---------- Gestecke auf dem Friedhof ----------
  const gestecke = GRAEBER.map(([x, z], i) => { const m = mesh(gesteck()); m.scale.setScalar(1.25); m.position.set(x, world.heightAt(x, z) + 0.21, z); m.rotation.y = i * 0.9; m.visible = false; scene.add(m); return m; });

  // ---------- Spuren der Schicht zeigen ----------
  function spurenZeigen() {
    const sp = s.spuren;
    ablage.clear();
    if (season === 'fruehling' && sp.pikieren) zeigePikieren(ablage, sp.pikieren);
    if (season === 'sommer' && sp.kasten) zeigeKaesten(ablage, sp.kasten);
    if (season === 'winter' && sp.kranz) zeigeKranz(ablage, sp.kranz);
    stufenWare.clear();
    if (season === 'herbst' && sp.stufen) zeigeStufen(stufenWare, sp.stufen);
    herbst.visible = season === 'herbst';
    winter.visible = season === 'winter';
    stufenG.visible = season === 'herbst';
    stufenSperre(season === 'herbst');
    for (const f of kompostSperren) f(season === 'herbst');
    if (season === 'herbst') laubNeu(!!sp.laub);
    BAEUME.forEach((b, i) => { b.weg = !!sp.baeume?.includes(i); b.g.visible = !b.weg; baumSperren[i](season === 'winter' && !b.weg); });
    netzSperre(season === 'winter');
    for (const b of BAHNEN) b.setze(sp.frost ? 1 : 0, !!sp.frost), b.rolle.visible = false, b.steine.visible = !!sp.frost;
    gestecke.forEach((m, i) => { m.visible = season === 'herbst' && !!sp.gesteck?.includes(i); });
    ladenZeigen();
    kuebelZeigen();
  }
  function tagPruefen() { // neuer Spieltag oder andere Jahreszeit: alles wieder wie vor der Schicht
    if (s.schicht || (s.tag === spieltag() && s.saison === season)) return false;
    s.tag = spieltag(); s.saison = season; s.spuren = {};
    save();
    return true;
  }

  // ---------- Kund:innen ----------
  const pool = [];
  class Kunde {
    constructor(pfad, platz, blick) {
      this.fig = pool.pop() ?? buildPerson();
      if (!this.fig.parent) { this.fig.traverse((o) => { if (o.isMesh) o.material.userData.noSeason = true; }); scene.add(this.fig); }
      this.fig.visible = true;
      this.pfad = [...pfad, platz].map(([u, v]) => P(u, v));
      this.platz = P(...platz); this.blick = blick;
      [this.x, this.z] = this.pfad[0]; this.y = world.heightAt(this.x, this.z);
      this.i = 1; this.dir = 1; this.phase = 0; this.state = 'kommt';
    }
    geh(dt, v) {
      const [tx, tz] = this.pfad[this.i], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), st = Math.min(d, v * dt);
      if (d > 0.001) { this.x += (dx / d) * st; this.z += (dz / d) * st; this.fig.rotation.y += wrap(Math.atan2(dx, dz) - this.fig.rotation.y) * Math.min(1, dt * 10); }
      this.phase += dt * 7;
      animateWalk(this.fig, this.phase, 0.5);
      this.y = world.groundAt(this.x, this.z, this.y + 0.3);
      this.fig.position.set(this.x, this.y, this.z);
      if (d - st < 0.02) { this.i += this.dir; return this.i < 0 || this.i >= this.pfad.length; }
      return false;
    }
    sag(t) { this.still(); this.blase = blase(t); this.blase.position.set(this.x, this.y + 2.35, this.z); scene.add(this.blase); }
    still() { if (this.blase) { scene.remove(this.blase); this.blase.material.map.dispose(); this.blase.material.dispose(); this.blase = null; } }
    update(dt) { // true, wenn wieder fort
      if (this.state === 'kommt' && this.geh(dt, 2.4)) { this.state = 'wartet'; animateWalk(this.fig, 0, 0); this.da?.(); }
      else if (this.state === 'wartet') { this.fig.rotation.y += wrap(A + this.blick - this.fig.rotation.y) * Math.min(1, dt * 6); this.t = (this.t ?? 0) + dt; }
      else if (this.state === 'geht') return this.geh(dt, 2.6);
      return false;
    }
    adieu() { this.state = 'geht'; this.dir = -1; this.i = this.pfad.length - 2; }
    fort() { this.still(); this.fig.visible = false; pool.push(this.fig); }
  }
  // Kundschaft nacheinander, höchstens zwei zugleich. o: { plaetze, blick, pfad, wuensche: [{ text, … }], geduld, reicht(k), danke, falsch }
  class Kundschaft {
    constructor(o) { this.o = o; this.offen = [...o.wuensche]; this.da = []; this.t = 0.5; this.tipp = 0; this.gut = 0; this.erst = 0; }
    update(dt) {
      const o = this.o;
      if (this.offen.length && this.da.filter((k) => k.state !== 'geht').length < o.plaetze.length && (this.t -= dt) <= 0) {
        const pi = o.plaetze.findIndex((_, i) => !this.da.some((k) => k.pi === i && k.state !== 'geht'));
        const k = new Kunde(o.pfad, o.plaetze[pi], o.blick), w = this.offen.shift();
        Object.assign(k, { pi, w, geduld: o.geduld, fehler: 0, da: () => k.sag(w.text) });
        this.da.push(k);
        this.t = 6;
      }
      for (const k of [...this.da]) {
        if (k.update(dt)) { k.fort(); this.da.splice(this.da.indexOf(k), 1); continue; }
        if (k.state === 'wartet' && (k.geduld -= dt) <= 0) { k.sag('So lang wart i nit. Adie!'); setTimeout(() => k.still(), 2500); k.adieu(); }
      }
      return !this.offen.length && !this.da.some((k) => k.state !== 'geht');
    }
    nah(r = 2.0) { return this.da.filter((k) => k.state === 'wartet').map((k) => [Math.hypot(player.pos.x - k.x, player.pos.z - k.z), k]).filter(([d]) => d < r).sort((a, b) => a[0] - b[0])[0]?.[1]; }
    bediene(k, passt) {
      if (!passt) {
        k.fehler++; k.geduld -= 8;
        quests.toast(`Kundschaft: „${pick(['Nei, des isch nit s Richtig.', 'Do hesch mi falsch verstande.', 'Hm – nei, des passt nit.'])}“`, 3);
        return false;
      }
      const flott = k.geduld > this.o.geduld * 0.45, tipp = k.fehler ? 0 : flott ? 1 : 0.5;
      this.tipp += tipp; this.gut++; if (!k.fehler) this.erst++;
      k.sag(pick(['Genau des het i gsuecht! Merci.', 'Perfekt – stimmt so!', 'Merci vielmol, so isch’s recht!']));
      setTimeout(() => k.still(), 2200);
      k.adieu();
      return true;
    }
    hud() { return this.da.filter((k) => k.state === 'wartet').map((k) => `<span style="opacity:.95">„${k.w.text}“</span>${balken(k.geduld / this.o.geduld, null, null, k.geduld > this.o.geduld * 0.45 ? '#7fe07f' : '#ffb03a')}`).join('') || 'Die nächste Kundschaft ist unterwegs …'; }
    ende() { for (const k of this.da) k.fort(); this.da = []; }
  }
  const aufraeumen = () => { let weg = false; for (const id of MEINE) while (carry.take(id)) weg = true; TRAGE.baum = null; return weg; };

  // ---------- Die Arbeiten ----------
  // { name, ruf (Meister:in), ziel() → [x, z, Text], start(), update(dt, input), hud?(), ende() }
  let raeumt = null, job = null;
  const tischSpiel = new Tischspiel(ctx, zeigeHud);
  ctx.sport.games.push(tischSpiel);
  const tischArbeit = (spiel, name, rahmen, wohin, ruf, dann) => ({
    name, ruf,
    ziel: () => [...rahmen.stand, wohin],
    start() { tischSpiel.biete({ spiel, name, rahmen, los: () => { ablage.visible = false; stufenWare.visible = false; }, fertig: (st, erg) => { ablage.visible = stufenWare.visible = true; dann(st, erg); } }); },
    ende() { tischSpiel.biete(null); tischSpiel.stop(); ablage.visible = stufenWare.visible = true; },
  });
  const spur = (k, v) => { s.spuren[k] = v; spurenZeigen(); };

  const ARBEIT = {
    pikieren: tischArbeit('pikieren', '🌱 Sämlinge pikieren', RAHMEN, 'Arbeitstisch im Gewächshaus', 'Im Gwächshuus sin d Sämling z dicht. Pikier sie in d Topfplatte!', (st, e) => { spur('pikieren', e); fertig(st); }),
    kasten: tischArbeit('kasten', '🌺 Geranienkästen bepflanzen', RAHMEN, 'Arbeitstisch im Gewächshaus', 'Drei Gerani-Chäschte sin bstellt. Lueg uf de Zettel un pflanz sie am Arbeitstisch!', (st, e) => { spur('kasten', e); fertig(st); }),
    kranz: tischArbeit('kranz', '🕯️ Adventskranz binden', RAHMEN, 'Arbeitstisch im Gewächshaus', 'Am Arbeitstisch lit s Tannegrüen parat: Bind e schöne Adventschranz!', (st, e) => { spur('kranz', e); fertig(st); }),
    stufen: tischArbeit('stufen', '🎃 Herbststufen dekorieren', RAHMEN_STUFEN, 'Stufen neben der Tür', 'D Stufe näbe de Tür bruuche no ebbis fürs Aug. Merk dir, wie’s ussieht, un stell’s nooch!', (st, e) => { spur('stufen', e); fertig(st); }),

    // Frühling: Kisten vom Rollwagen auf den richtigen Tisch
    raeumen: (() => {
      const WAGEN = [0.75, 17.4];
      const wagen = gruppe(); L(wagen, ...WAGEN, MF + 0.02); wagen.visible = false;
      wagen.add(mesh(geo('ccwagen', (k) => { for (const x of [-0.68, 0.68]) for (const z of [-0.28, 0.28]) k.box(0.04, 1.8, 0.04, 0x3d7448, x, 1.0, z); for (const y of [0.15, 0.7, 1.25]) k.box(1.36, 0.03, 0.58, 0xc6cacd, 0, y, 0); })));
      const kisten = [0, 1, 2, 3, 4, 5].map((i) => { const m = mesh(kisteMit(SORTEN.fruehling[i].id)); m.position.set(i % 2 ? 0.33 : -0.33, 0.165 + Math.floor(i / 2) * 0.55, 0); wagen.add(m); return m; });
      const sperre = schalter(world, rect(WAGEN[0] - 0.3, WAGEN[1] - 0.7, WAGEN[0] + 0.3, WAGEN[1] + 0.7), 1.9);
      let rest = [], fehler = 0, t = 0;
      const habe = () => SORTEN.fruehling.map((so, i) => (carry.has(kistenId(so.id)) ? i : -1)).filter((i) => i >= 0);
      const an = () => job === ARBEIT.raeumen;
      carry.spot({ x: P(1.6, 17.4)[0], z: P(1.6, 17.4)[1], r: 1.7, when: an, hint: () => (!rest.length ? '' : habe().length >= 2 ? 'Zwei Kisten sind genug – erst wegbringen' : `E: Kiste nehmen (noch ${rest.length})`),
        act: () => { if (habe().length >= 2) return; const i = rest.shift(); kisten[i].visible = false; carry.add(kistenId(SORTEN.fruehling[i].id)); } });
      ABSCHNITT.forEach((a, i) => { const [x, z] = P(...a[4]); carry.spot({ x, z, r: 1.7, when: an, hint: () => (habe().length ? `E: Kiste zu „${SORTEN.fruehling[i].name}“ stellen` : ''),
        act: () => {
          if (!carry.take(kistenId(SORTEN.fruehling[i].id))) { fehler++; quests.toast('Do ghört des nit ane – lueg uf s Schild!', 3); return; }
          raeumt.fertig.add(i); ladenZeigen();
          if (raeumt.fertig.size === 6) { const st = 3 - (fehler > 2 ? 2 : fehler > 0 ? 1 : 0) - (t > 130 ? 2 : t > 85 ? 1 : 0); s.spuren.raeumen = 1; fertig(Math.max(1, st)); }
        } }); });
      return {
        name: '📦 Verkaufstische einräumen', ruf: 'Uf em Rollwage im Gwächshuus sin sechs Chischte. Ruum jedi zum richtige Schild uf de Disch!',
        ziel: () => { const h = habe(); return h.length && (h.length > 1 || !rest.length) ? [...P(...ABSCHNITT[h[0]][4]), SORTEN.fruehling[h[0]].name] : [...P(1.6, 17.4), 'Rollwagen']; },
        start() { delete s.spuren.raeumen; raeumt = { fertig: new Set() }; rest = mische([0, 1, 2, 3, 4, 5]); fehler = t = 0; for (const k of kisten) k.visible = true; wagen.visible = true; sperre(true); ladenZeigen(); },
        update(dt) { if (rest.length < 6) t += dt; },
        hud: () => `Zwei Kisten auf einmal tragen, Steckschilder beachten.<br>Eingeräumt: ${raeumt.fertig.size} / 6 · ${Math.round(t)} s${fehler ? ` · ❌ ${fehler}` : ''}`,
        ende() { wagen.visible = false; sperre(false); raeumt = null; ladenZeigen(); },
      };
    })(),

    // Frühling: Wunsch anhören, passende Pflanze vom Tisch holen
    beraten: (() => {
      let k = null;
      const an = () => job === ARBEIT.beraten, topf = () => SORTEN.fruehling.find((so) => carry.has(topfId(so.id)));
      ABSCHNITT.forEach((a, i) => { const [x, z] = P(...a[4]), so = SORTEN.fruehling[i]; carry.spot({ x, z, r: 1.6, when: an, hint: () => (carry.has(topfId(so.id)) ? 'E: Zurückstellen' : `E: ${so.eine} nehmen`),
        act: () => { if (carry.take(topfId(so.id))) return; const t = topf(); if (t) carry.take(topfId(t.id)); carry.add(topfId(so.id), false); } }); });
      const kasse = [[-18.55, 13.15], [-18.55, 15.65]];
      kasse.forEach((p, i) => { const [x, z] = P(...p); carry.spot({ x, z, r: 2.0, when: () => an() && !!k?.da.some((q) => q.pi === i && q.state === 'wartet'), hint: () => (topf() ? `E: ${topf().eine} geben` : 'Hör dir den Wunsch an und hol die passende Pflanze'),
        act: () => { const t = topf(), q = k.da.find((c) => c.pi === i && c.state === 'wartet'); if (!t || !q) return; if (k.bediene(q, t.id === q.w.id)) carry.take(topfId(t.id)); } }); });
      return {
        name: '💬 Kundschaft beraten', ruf: 'Jetz chunnt Kundschaft! Los guet zue, was sie bruuche, un hol ene s richtige Pflänzli.',
        ziel: () => { const t = topf(), q = k?.da.find((c) => c.state === 'wartet'); return t && q ? [q.x, q.z, 'Kundschaft'] : [...P(-18.0, 14.4), 'Verkaufshaus']; },
        start() { k = new Kundschaft({ plaetze: kasse, blick: Math.PI, geduld: 60, pfad: [[-23.5, -8], [-22.5, -1], [-22.5, 5], [-21.9, 9], [-21.7, 14.4], [-19.7, 14.4]], wuensche: mische(SORTEN.fruehling).slice(0, 5).map((so) => ({ id: so.id, text: pick(so.wunsch) })) }); this.los = false; },
        update(dt) { this.los ||= hier(-16, 14.4) < 14; if (this.los && k.update(dt)) fertig(k.erst >= 5 ? 3 : k.gut >= 4 ? 2 : k.gut >= 2 ? 1 : 0, k.tipp); },
        hud: () => (ARBEIT.beraten.los ? k.hud() : 'Geh ins Verkaufshaus, dort wartet die Kundschaft.'),
        ende() { k?.ende(); k = null; },
      };
    })(),

    // Sommer: gießen, bevor etwas welkt, dazu lüften und schattieren
    giessen: (() => {
      const FF = [[3, -3.675], [8.5, -3.675], [14, -3.675], [19.5, -3.675], [-3.4, 1.0], [-8.4, 1.0], [-3.4, 6.35], [-8.4, 6.35]];
      const DAUER = 100, KANNE = 4;
      let t = 0, los = false, temp = 27, klappe = 0, boe = 0, boen = [], schaden = 0, welk = 0, st = [];
      const an = () => job === ARBEIT.giessen, draussen = (i) => i > 3;
      const tropf = canvasTex(64, 64, (g) => { g.font = '46px system-ui, "Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💧', 32, 35); });
      const zeichen = FF.map(([u, v]) => { const g = gruppe(); L(g, u, v + (v === -3.675 ? 0 : v < 3 ? 1 : -1.2), (v === -3.675 ? WF : boden(u, v)) + 2.1); const b = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x7fe07f, fog: false, depthTest: false })), i = new THREE.Sprite(new THREE.SpriteMaterial({ map: tropf, transparent: true, fog: false, depthTest: false })); i.position.y = 0.42; i.scale.setScalar(0.6); b.renderOrder = i.renderOrder = 6; g.add(b, i); g.b = b; g.i = i; g.visible = false; return g; });
      FF.forEach(([u, v], i) => { const [x, z] = P(u, v); carry.spot({ x, z, r: 2.2, when: () => an() && st[i] < 0.93, hint: () => (!carry.has('gaertnerkanne') ? 'Erst eine Gießkanne am Wasserhahn holen' : TRAGE.voll ? `E: Gießen (Kanne ${TRAGE.voll} / ${KANNE})` : 'Kanne leer – am Wasserhahn auffüllen'),
        act: () => { if (!carry.has('gaertnerkanne') || !TRAGE.voll) return; TRAGE.voll--; st[i] = 1; giesst = 0.9; } }); });
      let giesst = 0;
      { const [x, z] = P(...HAHN); carry.spot({ x, z, r: 1.7, when: an, hint: () => (!carry.has('gaertnerkanne') ? 'E: Gießkanne nehmen und füllen' : TRAGE.voll < KANNE ? 'E: Gießkanne auffüllen' : ''), act: () => { if (!carry.has('gaertnerkanne')) carry.add('gaertnerkanne', false); TRAGE.voll = KANNE; los = true; } }); }
      { const [x, z] = P(...KURBEL); carry.spot({ x, z, r: 1.6, when: () => an() && los, hint: () => (klappe ? 'E: Lüftung schließen' : 'E: Lüftung und Schattierung öffnen'), act: () => { klappe = klappe ? 0 : 1; } }); }
      return {
        name: '💧 Hitzewache', ruf: 'Hüt wird’s heiß! Nimm d Gießkanne am Hahne un lueg, dass nüt welkt. Un vergiss s Lüfte nit!',
        ziel: () => { if (!los || !TRAGE.voll) return [...P(...HAHN), 'Wasserhahn']; const i = st.indexOf(Math.min(...st)); return [...P(...FF[i]), draussen(i) ? 'Frühbeet' : 'Gewächshaus West']; },
        start() { t = 0; los = false; temp = 29; klappe = 0; boe = 0; schaden = welk = 0; boen = [34 + Math.random() * 8, 70 + Math.random() * 8]; st = FF.map(() => 0.5 + Math.random() * 0.45); TRAGE.voll = 0; for (const z of zeichen) z.visible = true; },
        update(dt) {
          for (const g of gewebe) g.scale.z += ((klappe ? 1 : 0.08) - g.scale.z) * Math.min(1, dt * 2);
          kurbel.rotation.z += (klappe * 5 - kurbel.rotation.z) * Math.min(1, dt * 2);
          if (giesst > 0) { giesst -= dt; player.mesh.armL.rotation.x = -1.2 + Math.sin(giesst * 9) * 0.1; }
          zeichen.forEach((g, i) => { const r = st[i]; g.b.scale.set(0.08 + 0.85 * r, 0.1, 1); g.b.material.color.setHex(r > 0.5 ? 0x7fe07f : r > 0.22 ? 0xffd400 : 0xff5a3c); g.i.visible = r < 0.5; });
          if (!los) return;
          t += dt;
          if (boen.length && t > boen[0]) { boen.shift(); boe = 9; quests.toast('🌬️ E Gwitterböe chunnt! Lüftig zue, sunscht schlacht’s d Klappe ab!', 5); }
          if (boe > 0) { boe -= dt; if (klappe && boe < 4.5) { boe = 0; schaden++; klappe = 0; quests.toast('💥 D Böe het e Lüftungsklappe verboge!', 4); } }
          temp = clamp(temp + (klappe ? -1.3 : 0.42) * dt, 25, 42);
          st = st.map((x, i) => { const n = x - dt * (draussen(i) ? 0.0125 : 0.0105 * (temp > 36 ? 2.6 : temp > 32 ? 1.6 : 1)) * (0.8 + ((i * 7) % 5) * 0.1); if (n <= 0) { welk++; quests.toast(`🥀 ${draussen(i) ? 'Im Frühbeet' : 'Im Gewächshaus'} lässt etwas die Köpfe hängen!`, 3); return 0.3; } return n; });
          if (t >= DAUER) { const f = welk + schaden; fertig(f === 0 ? 3 : f <= 2 ? 2 : f <= 5 ? 1 : 0); }
        },
        hud: () => (!los ? 'Hol am Wasserhahn eine Gießkanne.' : `Noch ${Math.ceil(DAUER - t)} s · 🌡️ Gewächshaus <b style="color:${temp > 36 ? '#ff6b4a' : temp > 32 ? '#ffd400' : '#7fe07f'}">${Math.round(temp)} °C</b> · Lüftung ${klappe ? 'offen' : 'zu'} · Kanne ${TRAGE.voll ? `${TRAGE.voll} / ${KANNE}` : 'leer'}`
          + `<br>${boe > 0 ? '<b style="color:#ff6b4a">🌬️ Böe – Lüftung schließen!</b>' : 'Über 32 °C welkt es im Gewächshaus schneller: an der Kurbel lüften.'}${welk ? ` · 🥀 ${welk}` : ''}${schaden ? ` · 💥 ${schaden}` : ''}`),
        ende() { for (const z of zeichen) z.visible = false; for (const g of gewebe) g.scale.z = 0.08; },
      };
    })(),

    // Sommer: Kübel ins Dorf tragen, ohne die Blüten abzuschütteln
    kuebel: (() => {
      let blueten = 100;
      const an = () => job === ARBEIT.kuebel, platz = () => (s.kuebel < KUEBEL_ORTE.length ? s.kuebel : s.gepflegt % KUEBEL_ORTE.length);
      carry.spot({ x: MEISTER[0], z: MEISTER[1], r: 2, when: () => an() && !carry.has('gaertnerkuebel'), hint: () => 'E: Blumenkübel nehmen', act: () => { carry.add('gaertnerkuebel', `🌺 Kübel für: ${KUEBEL_ORTE[platz()][3]}. Nit renne, sunscht gheie d Blüete ab!`); blueten = 100; } });
      KUEBEL_ORTE.forEach(([x, z, , name], i) => carry.spot({ x, z, r: 2.4, when: () => an() && platz() === i && carry.has('gaertnerkuebel'), hint: () => (i < s.kuebel ? 'E: Kübel neu bepflanzen' : 'E: Blumenkübel aufstellen'),
        act: () => {
          carry.take('gaertnerkuebel');
          const neu = i >= s.kuebel;
          if (neu) s.kuebel++; else s.gepflegt++;
          kuebelZeigen();
          if (neu) { // die Figur nicht im Kübel stehen lassen
            const d = Math.hypot(player.pos.x - x, player.pos.z - z) || 1;
            if (d < 0.95) { player.pos.x = x + ((player.pos.x - x) / d) * 0.95; player.pos.z = z + ((player.pos.z - z) / d) * 0.95; }
          }
          quests.toast(neu ? `🌺 ${name}: Der Kübel bleibt jetzt hier stehen (${s.kuebel} / ${KUEBEL_ORTE.length})` : `🌺 ${name}: frisch bepflanzt`, 5);
          if (neu && s.kuebel === KUEBEL_ORTE.length) { carry.earn(20, 'Dorfverschönerung: alle Kübel stehen'); quests.addAnsehen(10, '🌺 Bamlach blüeht! Alle sechs Kübel stehen'); }
          fertig(blueten >= 75 ? 3 : blueten >= 45 ? 2 : 1);
        } }));
      return {
        name: '🚚 Blumenkübel ausliefern', ruf: 'De Kübel do ghört ins Dorf. Bring ihn ane – aber gang schön langsam, sunscht gheie d Blüete ab!',
        ziel: () => (carry.has('gaertnerkuebel') ? KUEBEL_ORTE[platz()].filter((_, i) => i !== 2) : [...MEISTER, 'Blumenkübel abholen']),
        start() { blueten = 100; },
        update(dt) {
          if (!carry.has('gaertnerkuebel')) return;
          const v = player.car ? Math.abs(player.car.speed) * 0.55 : Math.hypot(player.vel.x, player.vel.y);
          blueten = Math.max(0, blueten - dt * (0.16 + (v > 5.5 ? (v - 5) * 0.9 : 0) + (player.pos.y > 0.3 ? 4 : 0)));
        },
        hud: () => (carry.has('gaertnerkuebel') ? `Zum Ziel: <b>${KUEBEL_ORTE[platz()][3]}</b> – gehen, nicht rennen und nicht hüpfen.${balken(blueten / 100, null, null, blueten > 75 ? '#ff7aa8' : blueten > 45 ? '#ffd400' : '#ff6b4a')}Blüten: ${Math.round(blueten)} %` : 'Der Kübel steht neben der Tür bereit.'),
        ende() {},
      };
    })(),

    // Herbst: Laub vor dem Rechen her ins Kompostsilo schieben
    laub: (() => {
      const DAUER = 80, rechen = gruppe(scene);
      rechen.add(mesh(geo('rechen', (k) => { k.add(new THREE.CylinderGeometry(0.016, 0.016, 1.65, 6), 0xb08a52, 0, 0.62, -0.62, 0.95); k.box(1.25, 0.04, 0.04, 0x8a6238, 0, 0.12, 0.05); for (let i = 0; i < 15; i++) k.box(0.02, 0.12, 0.02, 0x6a4a2a, -0.6 + i * 0.0857, 0.05, 0.05); })));
      rechen.visible = false;
      let t = 0, los = false, weg = 0, boen = [];
      const mitte = [-13.6, -4.4];
      return {
        name: '🍂 Laub rechen', ruf: 'De Hof isch voll Laub! Schieb’s mit em Reche ins Kompostsilo – aber nit renne, sunscht fliegt alles umenander.',
        ziel: () => (weg < N_LAUB * 0.3 && hier(...mitte) > 9 ? [...P(...mitte), 'Hof'] : [...P(KOMPOST[0] + 1.2, KOMPOST[1]), 'Kompostsilo']),
        start() { delete s.spuren.laub; laubNeu(false); t = 0; los = false; weg = 0; boen = [28, 55]; rechen.visible = true; },
        update(dt) {
          const [u, v] = toUV(player.pos.x, player.pos.z), f = player.facing - A; // lokal: Blick (sin f, cos f) auf (v, −u)
          const fv = Math.sin(f), fu = -Math.cos(f), geht = player.vel.length();
          rechen.visible = !player.car && hier(...mitte) < 30;
          rechen.position.set(player.pos.x + Math.sin(player.facing) * 0.95, player.mesh.position.y, player.pos.z + Math.cos(player.facing) * 0.95);
          rechen.rotation.y = player.facing;
          if (rechen.visible) { player.mesh.armR.rotation.x = -0.9; player.mesh.armL.rotation.x = -0.6; }
          let neu = false;
          if (!player.car && geht > 0.3) for (let i = 0; i < N_LAUB; i++) {
            if (laub.weg[i]) continue;
            const du = laub.u[i] - u, dv = laub.v[i] - v, vor = du * fu + dv * fv, quer = du * -fv + dv * fu;
            if (vor < 0.45 || vor > 1.2 || Math.abs(quer) > 0.72) continue;
            los = true; neu = true;
            if (geht > 6) { const w = (i % 2 ? 1 : -1) * (0.5 + Math.random() * 0.8); laub.u[i] += -fv * w; laub.v[i] += fu * w; laub.r[i] += w; } // rennen wirbelt auf
            else { const z = 1.22 + (i % 5) * 0.05, q = quer * 0.985; laub.u[i] = u + fu * z - fv * q; laub.v[i] = v + fv * z + fu * q; laub.r[i] += dt * 2; }
            if (Math.abs(laub.u[i] - KOMPOST[0]) < 1.15 && Math.abs(laub.v[i] - KOMPOST[1]) < 1.0) laub.weg[i] = 1;
          }
          if (los) {
            t += dt;
            if (boen.length && t > boen[0]) { boen.shift(); neu = true; const wu = (Math.random() - 0.3) * 1.6, wv = (Math.random() - 0.5) * 2; for (let i = 0; i < N_LAUB; i++) if (!laub.weg[i]) { laub.u[i] = clamp(laub.u[i] + wu * Math.random(), -18.9, -8); laub.v[i] = clamp(laub.v[i] + wv * Math.random(), -10, 0.6); } quests.toast('🌬️ E Windstoß wirbelt s Laub durenander!', 3); }
          }
          if (neu) weg = laubSetzen();
          if (t >= DAUER || weg >= N_LAUB * 0.92) { const a = weg / N_LAUB; if (a >= 0.5) s.spuren.laub = 1; fertig(a >= 0.8 ? 3 : a >= 0.55 ? 2 : a >= 0.3 ? 1 : 0); }
        },
        hud: () => (los ? `Noch ${Math.ceil(DAUER - t)} s · im Kompost: ${Math.round((weg / N_LAUB) * 100)} %${balken(weg / N_LAUB, 0.8, 1, '#e8902a')}` : 'Geh im Hof durchs Laub: Der Rechen schiebt es vor dir her. Ins Silo damit!'),
        ende() { rechen.visible = false; },
      };
    })(),

    // Herbst: ein Gesteck binden, dann mit zwei anderen auf den Friedhof
    gesteck: (() => {
      let sterne = null, gelegt = [];
      const an = () => job === ARBEIT.gesteck && sterne != null, naechstes = () => [0, 1, 2].find((i) => !gelegt.includes(i));
      GRAEBER.forEach(([x, z], i) => carry.spot({ x, z, r: 2.6, when: () => an() && !gelegt.includes(i) && carry.has('grabgesteck'), hint: () => 'E: Gesteck aufs Grab legen',
        act: () => { carry.take('grabgesteck'); gelegt.push(i); s.spuren.gesteck = gelegt; gestecke[i].visible = true; if (gelegt.length === 3) { quests.toast('🕯️ D Gsteck lige un d Lichtli brenne. Des isch schön worre.', 5); fertig(sterne); } else save(); } }));
      const t = tischArbeit('gesteck', '🕯️ Grabgesteck binden', RAHMEN, 'Arbeitstisch im Gewächshaus', '', (st) => { sterne = Math.max(1, st); for (let i = 0; i < 3; i++) carry.add('grabgesteck', false); quests.toast('🕯️ Dein Gesteck ist fertig, zwei weitere lagen schon bereit. Bring alle drei auf den Friedhof.', 6); });
      return {
        name: '🕯️ Gestecke für Allerheiligen', ruf: 'Bald isch Allerheilige: Bind am Arbeitstisch e Grabgsteck un bring d Gsteck no uf de Friedhof!',
        ziel: () => (sterne == null ? t.ziel() : [...GRAEBER[naechstes() ?? 0], 'Grab auf dem Friedhof']),
        start() { sterne = null; gelegt = []; delete s.spuren.gesteck; for (const m of gestecke) m.visible = false; t.start(); },
        update() {},
        hud: () => (sterne == null ? '' : `Bring die Gestecke auf den Friedhof an der Kirche: ${gelegt.length} / 3`),
        ende() { t.ende(); },
      };
    })(),

    // Winter: Wunsch, richtiger Baum, einnetzen, übergeben
    baeume: (() => {
      let k = null, zug = 0, los = false;
      const WUNSCH = {
        nordklein: ['Für s Büebli sini Stube: chlei, un steche darf er nit!', 'E chleine Baum uf s Tischli – de Hund frisst sunscht d Nodle, die dürfe nit falle.'],
        nordmittel: ['So groß wie i, un weich – mir hän chleini Chinder.', 'Nit höcher as zwei Meter, aber au kei Zwergli. Un er soll nit steche!'],
        nordgross: ['Für d Halle: groß muess er si, un d Nodle solle bis Dreikönig halte!', 'De höchscht wo de hesch – aber eine, wo nit sticht!'],
        blauklein: ['Ebbis Chleis für de Balkon – un schmecke soll’s nooch Wald, au wenn’s sticht.', 'E chleine mit so blaue Nodle, wie bi de Oma.'],
        blaumittel: ['Blaui Nodle, un grad so groß wie i.', 'Mir isch’s gliich, wenn’s piekst – blau muess er si, um die eins achtzig.'],
        blaugross: ['E richtige große, silbrig-blaue für de Hof!', 'Groß un blau, wie vorem Rothuus. Händsche han i debii.'],
      };
      const an = () => job === ARBEIT.baeume;
      BAEUME.forEach((b, i) => { const [x, z] = P(b.u, b.v); carry.spot({ x, z, r: 1.7, when: () => an() && (!b.weg || TRAGE.i === i && carry.has('christbaum')), hint: () => (carry.has('christbaum') ? (TRAGE.i === i && !TRAGE.baum.netz ? 'E: Baum zurückstellen' : '') : `E: ${b.name} nehmen`),
        act: () => { if (carry.has('christbaum')) { carry.take('christbaum'); b.weg = false; b.g.visible = true; return; } TRAGE.baum = { art: b.art, h: b.h, gr: b.gr, netz: false }; TRAGE.i = i; b.weg = true; b.g.visible = false; baumSperren[i](false); carry.add('christbaum', false); } }); });
      { const [x, z] = P(NETZ[0] + 0.9, NETZ[1] + 0.6); carry.spot({ x, z, r: 1.9, when: () => an() && carry.has('christbaum') && !TRAGE.baum.netz, hint: () => 'E: Baum durchs Netz ziehen (halten)', act: () => { zug = 0.01; } }); }
      const plaetze = [[-22.4, -2.6], [-22.6, -5.0]];
      plaetze.forEach((p, i) => { const [x, z] = P(...p), kunde = () => k?.da.find((q) => q.pi === i && q.state === 'wartet'); carry.spot({ x, z, r: 2.1, when: () => an() && !!kunde(), hint: () => (!carry.has('christbaum') ? 'Hör dir den Wunsch an und hol den passenden Baum' : TRAGE.baum.netz ? 'E: Christbaum geben' : 'Erst an der Netzmaschine einnetzen'),
        act: () => {
          const q = kunde();
          if (!carry.has('christbaum') || !TRAGE.baum.netz) return;
          if (k.bediene(q, TRAGE.baum.art + TRAGE.baum.gr === q.w.id)) { carry.take('christbaum'); (s.spuren.baeume ||= []).push(TRAGE.i); save(); }
          else { const b = BAEUME[TRAGE.i]; carry.take('christbaum'); b.weg = false; b.g.visible = true; } // zurück auf den Platz
        } }); });
      return {
        name: '🎄 Christbäume verkaufen', ruf: 'D Lüt wänn Chrischtbäum! Hol de richtige, zieh ihn durch s Netz un gib ihn ab.',
        ziel: () => (!carry.has('christbaum') ? [...P(-14, -4), 'Christbäume'] : !TRAGE.baum.netz ? [...P(NETZ[0] + 0.9, NETZ[1] + 0.6), 'Netzmaschine'] : [...P(-22.4, -3.8), 'Kundschaft']),
        start() {
          delete s.spuren.baeume; zug = 0; los = false;
          BAEUME.forEach((b, i) => { b.weg = false; b.g.visible = true; baumSperren[i](true); });
          const ids = mische([...new Set(BAEUME.map((b) => b.art + b.gr))]).slice(0, 4);
          k = new Kundschaft({ plaetze, blick: Math.PI, geduld: 65, pfad: [[-30, -16], [-26, -8], [-23.6, -4]], wuensche: ids.map((id) => ({ id, text: pick(WUNSCH[id]) })) });
        },
        update(dt, input) {
          los ||= hier(-15, -4) < 14;
          if (zug > 0) {
            if (!input.down('KeyE') || !carry.has('christbaum')) zug = 0;
            else if ((zug += dt * 0.55) >= 1) { zug = 0; TRAGE.baum.netz = true; carry.take('christbaum'); carry.add('christbaum', '🎄 Eingenetzt – jetzt zur Kundschaft'); }
          }
          if (los && k.update(dt)) fertig(k.erst >= 4 ? 3 : k.gut >= 3 ? 2 : k.gut >= 1 ? 1 : 0, k.tipp);
        },
        hud: () => (zug > 0 ? `Ziehen …${balken(zug, null, null, '#e8c050')}` : los ? `${k.hud()}<br><small>Nordmanntanne: weich, dunkelgrün · Blaufichte: sticht, blau · 1,30 / 1,80 / 2,40 m</small>` : 'Geh zum Christbaumverkauf im Hof.'),
        ende() { k?.ende(); k = null; TRAGE.i = -1; BAEUME.forEach((b, i) => { b.weg = !!s.spuren.baeume?.includes(i); b.g.visible = !b.weg; baumSperren[i](season === 'winter' && !b.weg); }); },
      };
    })(),

    // Winter: Vlies über die Frühbeete ziehen, Heizung auf, bevor der Frost kommt
    frost: (() => {
      let bahn = -1, zug = 0, fest = [], heiz = false, temp = 4, los = false, erfroren = 0, t = 0;
      const an = () => job === ARBEIT.frost;
      const bahnZug = (b) => { const [u, v] = toUV(player.pos.x, player.pos.z); return clamp(((b.a === 'u' ? u : v) - b.von) / (b.bis - b.von), 0, 1); };
      BAHNEN.forEach((b, i) => {
        const [x, z] = P(...b.start), [x1, z1] = P(...b.ende);
        carry.spot({ x, z, r: 1.7, when: () => an() && bahn < 0 && !fest[i], hint: () => `E: Vlies nehmen (${b.name})`, act: () => { bahn = i; zug = 0; los = true; b.rolle.visible = true; quests.toast('Zieh’s langsam übers Beet – beim Rennen reißt de Wind dra!', 3); } });
        carry.spot({ x: x1, z: z1, r: 1.8, when: () => an() && bahn === i && zug > 0.93, hint: () => 'E: Vlies mit Steinen beschweren', act: () => { fest[i] = true; bahn = -1; b.setze(1, true); if (temp < -2.5) erfroren++; pruefe(); } });
      });
      { const [x, z] = P(...KURBEL); carry.spot({ x, z, r: 1.7, when: () => an() && !heiz, hint: () => 'E: Heizung aufdrehen', act: () => { heiz = true; los = true; quests.toast('🔥 D Heizig blubbert – im Gwächshuus blibt’s warm.', 3); pruefe(); } }); }
      const pruefe = () => { if (heiz && fest.filter(Boolean).length === 3) { s.spuren.frost = 1; fertig(temp > -1.5 && !erfroren ? 3 : temp > -4.5 && erfroren < 2 ? 2 : 1); } };
      return {
        name: '❄️ Frostschutz', ruf: 'Hüt Nacht git’s Froscht! Vlies über d Früehbeet un d Heizig uf – schnell, bevor’s gfriert!',
        ziel: () => (bahn >= 0 ? [...P(...BAHNEN[bahn].ende), 'Vlies bis hierher ziehen'] : (() => { const i = [0, 1, 2].filter((j) => !fest[j]).sort((a, b) => hier(...BAHNEN[a].start) - hier(...BAHNEN[b].start))[0]; return i == null ? [...P(...KURBEL), 'Heizung im Westteil'] : [...P(...BAHNEN[i].start), 'Vlies']; })()),
        start() { delete s.spuren.frost; bahn = -1; zug = 0; fest = []; heiz = false; temp = 4; los = false; erfroren = 0; t = 0; for (const b of BAHNEN) { b.setze(0, false); b.rolle.visible = true; } },
        update(dt) {
          if (!los) return;
          t += dt; temp = 4 - t * 0.085;
          if (bahn >= 0) {
            const b = BAHNEN[bahn], v = player.vel.length(), ziel = bahnZug(b);
            if (player.car || hier(...b.start) > 32) { bahn = -1; b.setze(0, false); b.rolle.visible = true; return; }
            if (v > 6 && zug > 0.05) { zug = Math.max(0, zug - dt * 0.9); } // der Wind greift darunter
            else if (ziel > zug) zug = Math.min(ziel, zug + dt * 0.55);
            b.setze(zug, false);
            player.mesh.armL.rotation.x = player.mesh.armR.rotation.x = 0.5;
          }
          if (temp < -9) fertig(fest.filter(Boolean).length + heiz >= 2 ? 1 : 0);
        },
        hud: () => (los ? `🌡️ <b style="color:${temp > 0 ? '#ffd400' : '#7fc4ff'}">${temp.toFixed(1).replace('.', ',')} °C</b> – unter −1,5 °C wird es knapp.<br>Vlies: ${fest.filter(Boolean).length} / 3 · Heizung im Westteil: ${heiz ? 'an' : 'aus'}${bahn >= 0 ? balken(zug, null, null, '#e8eef4') : ''}` : 'Drei Vliesrollen liegen an den Frühbeeten bereit, die Heizung ist im Gewächshaus West.'),
        ende() { for (const b of BAHNEN) { b.setze(s.spuren.frost ? 1 : 0, !!s.spuren.frost); b.rolle.visible = false; b.steine.visible = !!s.spuren.frost; } },
      };
    })(),
  };

  // ---------- Schicht ----------
  const hooks = { start: [], ende: [] };
  function beginne(neu) {
    const id = PLAN[season][s.schicht.i];
    job = ARBEIT[id];
    aufraeumen();
    job.start();
    if (neu) sagt(job.ruf, 7);
  }
  function schichtStart() {
    if (s.schicht || !offen()) return;
    tagPruefen();
    s.schicht = { saison: season, i: 0, sterne: [], tipp: 0, lohn: 0 };
    save();
    for (const fn of hooks.start) fn();
    beginne(true);
  }
  // Arbeit fertig: Lohn und Trinkgeld gleich auf die Hand, dann die nächste
  function fertig(sterne, tipp = 0) {
    const sch = s.schicht, name = job.name;
    job.ende(); job = null;
    zeigeHud(null);
    aufraeumen();
    sch.sterne.push(sterne); sch.lohn += LOHN[sterne]; sch.tipp += tipp; sch.i++;
    const note = `${name} ${'★'.repeat(sterne)}${'☆'.repeat(3 - sterne)}`;
    if (LOHN[sterne] + tipp) carry.earn(LOHN[sterne] + tipp, tipp ? `${note}, mit Trinkgeld` : note);
    else quests.toast(`${note} – leider nix worre`, 5);
    if (sch.i < 3) { save(); spurenZeigen(); beginne(true); return; }
    const gut = sch.sterne.filter(Boolean).length >= 2, vorher = stufe();
    s.schicht = null;
    if (gut) {
      s.schichten++;
      if (stufe()[2]) carry.earn(stufe()[2], `Zuschlag als ${stufe()[1]}`);
      if (stufe() !== vorher) quests.toast(`🌱 Befördert! In der Gärtnerei bist du jetzt ${stufe()[1]} (+${stufe()[2]} € je Schicht)`, 7);
      sagt(sch.sterne.every((x) => x === 3) ? 'Suuber! Alles tipptopp – dich will i bhalte!' : 'Guet gschafft! Fierobe – bis zum nächschte Mol.', 7);
    } else sagt('Hm, des mien mer no üebe. Probier’s halt nomol!', 7);
    save();
    spurenZeigen();
    for (const fn of hooks.ende) fn({ gut, sterne: sch.sterne });
  }
  function abbruch(text) {
    if (!s.schicht) return;
    job?.ende(); job = null;
    zeigeHud(null);
    aufraeumen();
    s.schicht = null;
    save();
    if (text) quests.toast(text, 6);
    for (const fn of hooks.ende) fn({ gut: false, abbruch: true });
  }
  let frag = 0; // zweimal R gegen Vertippen
  carry.spot({ x: MEISTER[0], z: MEISTER[1], r: 1.9,
    hint: () => (s.schicht ? (performance.now() < frag ? 'R: Wirklich abbrechen?' : 'R: Schicht abbrechen') : offen() ? `E: Schicht beginnen (${TAFEL_HD[season]})` : `Gärtnerei: Arbeit von ${VON} bis ${BIS} Uhr`),
    act: () => (s.schicht ? quests.toast(`Aktuelle Arbeit: ${job?.name ?? ''}`, 3) : schichtStart()),
    alt: () => { if (!s.schicht) return; if (performance.now() < frag) { frag = 0; abbruch('Schicht abgebrochen – der Lohn für fertige Arbeiten bleibt dir.'); } else frag = performance.now() + 4000; } });
  const TAFEL_HD = { fruehling: 'pikieren, einräumen, beraten', sommer: 'Kästen, gießen, ausliefern', herbst: 'Laub, Dekoration, Gestecke', winter: 'Kranz, Christbäume, Frostschutz' };

  quests.passSections.push((p, el) => {
    if (!s.schichten && !s.kuebel) return;
    const n = LAUFBAHN.find(([a]) => a > s.schichten);
    p.append(el('h3', null, '🌱 Gärtnerei Hugenschmidt'), el('p', null, `${stufe()[1]} · ${s.schichten} ${s.schichten === 1 ? 'Schicht' : 'Schichten'}${n ? ` (${n[1]} ab ${n[0]})` : ''} · Blumenkübel im Dorf: ${s.kuebel} / ${KUEBEL_ORTE.length}`));
  });

  // ---------- Start, Jahreszeit, jeden Frame ----------
  let start = true, pruef = 0;
  return {
    get laeuft() { return !!s.schicht; },
    get nr() { return s.schicht?.i ?? -1; },
    get arbeit() { return job; },
    ziel: () => job?.ziel(),
    on: (n, fn) => hooks[n].push(fn),
    stand: () => s, schichtStart, abbruch, spiel: tischSpiel, // stand und spiel auch für Tests
    setSeason(key) {
      const wechsel = key !== season;
      if (wechsel && s.schicht) abbruch('🌱 Die Jahreszeit hat gewechselt – in der Gärtnerei beginnt eine neue Schicht. Der Lohn für fertige Arbeiten bleibt dir.');
      season = key;
      for (const [k, t] of Object.entries(tafeln)) t.visible = k === key;
      if (s.schicht && s.schicht.saison !== key) s.schicht = null;
      tagPruefen();
      spurenZeigen();
      tuerBewegen(0);
    },
    update(dt, input) {
      if (start) { // erstes Bild: liegengebliebene Sachen weg, gespeicherte Schicht fortsetzen
        start = false;
        aufraeumen();
        if (s.schicht) { for (const fn of hooks.start) fn(true); beginne(false); quests.toast(`🌱 Deine Schicht in der Gärtnerei läuft noch: ${job.name}`, 6); }
      }
      tuerBewegen(dt);
      const da = offen() || !!s.schicht;
      if (chef.visible !== da) chef.visible = da;
      if ((pruef -= dt) <= 0) { pruef = 2; tafeln[season].setze(offen() ? 0 : 1); if (tagPruefen()) spurenZeigen(); }
      if (chef.visible && hier(-21.1, 9.75) < 6) { const [u, v] = toUV(player.pos.x, player.pos.z); chef.rotation.y += wrap(Math.atan2(v - 9.75, -(u + 21.1)) - chef.rotation.y) * Math.min(1, dt * 4); }
      if (!job) return;
      job.update?.(dt, input);
      if (job && !tischSpiel.busy) { const h = job.hud?.(); if (h) zeigeHud(job.name, h); else zeigeHud(null); }
    },
  };
}
