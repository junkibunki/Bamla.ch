// Saal der Gemeindehalle Bamlach (Brückleweg 2), begehbar: der Ostteil des langen Baus mit Kindergarten
// (kindergarten.js). Außen nach Fotos und LoD2 gebaut; innen ist nichts überliefert, also eine glaubwürdige kleine
// Mehrzweckhalle: knapp 10 × 11 m, offener Dachstuhl mit Leimbindern unter dem Satteldach, heller Hallenboden mit
// Spielfeldlinien, Holzvertäfelung, Fenster dort, wo sie außen sitzen (Ostgiebel, Oberlichter nach Süden und Norden).
// An der Nordwand die Bühne (80 cm hoch, Portal mit rotem Vorhang, Treppe vorne links), an der Ostwand die Theke.
// Hinein geht es über die Treppe und das Podest am grünen Eingangsbau „HALLE“, durch die offene Glastür und einen
// kurzen Durchgang. Die Hülle des Gebäudes ist von innen unsichtbar (Rückseiten), deshalb stehen alle Innenflächen
// knapp innerhalb. Licht: kein Lampenlicht in der Szene – die Innenflächen leuchten selbst (Saallicht, Bühnenlicht,
// regelbar über HALLE_INNEN.licht), die Scheiben färben sich nach der Tageszeit (zeit.nacht). Unter dem Vordach hängt
// eine Eingangsleuchte (nachtlicht.js).
// Bestuhlung, Schmuck, Publikum und Programm bringt der Bunte Fasnachtsabend mit (braeuche/fasnachtsabend.js).
import * as THREE from 'three';
import { canvasTex } from './bauteile.js';
import { O, A, P, toUV, FH, RIDGE, roofS, roofN, PORCH, HALLE } from './kindergarten-site.js';
import { zeit } from './zeit.js';
import { laterne } from './nachtlicht.js';

export const SAAL = { u0: 26.7, u1: 36.6, v0: -14.6, v1: -3.3 };          // lichte Maße (u nach OSO, v zur Straße)
export const BUEHNE = { v: -11.6, h: 0.8, u0: 27.9, u1: 35.4, top: 4.6, vorhang: -12.5 }; // Bühnenkante, Höhe, Portalöffnung, Vorhanglinie
export const TREPPE = { u0: 27.9, u1: 29.1, v1: -10.4 };                  // Bühnentreppe vorne links
export const THEKE = { u0: 35.3, u1: 35.9, v0: -10.4, v1: -6.4, h: 1.05 };
const decke = (v) => (v > RIDGE.v ? roofS(v) : roofN(v)) - FH - 0.25;     // Unterseite des Dachs über dem Boden

// Schnittstelle für Bräuche (wird beim Bau gefüllt)
export const HALLE_INNEN = { gebaut: false };

// selbstleuchtende Flächen, je Farbe und Lichtkreis (Saal, Bühne) ein Material
const mats = { saal: [], buehne: [] }, cache = new Map();
export function lit(color, wo = 'saal', opts) {
  const key = wo + color;
  if (!opts && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.5, ...opts });
  if (opts?.map) { m.emissiveMap = opts.map; m.emissive.setHex(0xffffff); }
  m.userData.noSeason = true;
  mats[wo].push(m);
  if (!opts) cache.set(key, m);
  return m;
}

const bodenTex = () => canvasTex(512, 512, (g, w) => { // heller Sportboden, 1 Kachel = 4 m, dazu Linien
  g.fillStyle = '#d9b98a'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${i % 2 ? 255 : 90},${i % 2 ? 240 : 60},${i % 2 ? 200 : 20},0.05)`; g.fillRect(0, (i * w) / 40, w, w / 40 - 1); }
  g.fillStyle = 'rgba(90,60,30,0.12)';
  for (let i = 0; i < 8; i++) g.fillRect((i * w) / 8, 0, 1.5, w);
}, true);
const holzTex = () => canvasTex(128, 128, (g, w) => {
  g.fillStyle = '#b98f5e'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(60,35,10,${0.08 + (i % 3) * 0.05})`; g.fillRect(i * 16, 0, 1.5, w); g.fillStyle = 'rgba(255,230,180,0.06)'; g.fillRect(i * 16 + 5, 0, 6, w); }
}, true);
const vorhangTex = () => canvasTex(256, 64, (g, w, h) => {
  for (let x = 0; x < w; x++) { const s = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 16); g.fillStyle = `rgb(${Math.round(110 + 80 * s)},${Math.round(14 + 14 * s)},${Math.round(22 + 16 * s)})`; g.fillRect(x, 0, 1, h); }
  g.fillStyle = '#d8b24a'; g.fillRect(0, h - 5, w, 5);
}, true);

export function buildHalleInnen(scene, world, hAt) {
  const g = new THREE.Group();
  g.position.set(O[0], FH, O[1]);
  g.rotation.y = -A; // lokal: x = u, z = v, y = Höhe über dem Saalboden
  scene.add(g);
  const S = SAAL, B = BUEHNE, [d0, d1] = HALLE.door, dH = HALLE.doorH;
  const add = (geo, m, x = 0, y = 0, z = 0, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, m, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
  // Fläche in der Ebene v = const (Blick nach +v oder −v) bzw. u = const
  const wandV = (u0, u1, y0, y1, v, m, nach) => { const o = add(new THREE.PlaneGeometry(u1 - u0, y1 - y0), m, (u0 + u1) / 2, (y0 + y1) / 2, v); o.rotation.y = nach > 0 ? 0 : Math.PI; return o; };

  const ht = holzTex();
  ht.repeat.set(6, 4);
  const wand = lit(0xf1ecdf), holz = lit(0xffffff, 'saal', { map: ht }), dunkel = lit(0x3a2c22), rahmen = lit(0x6a6f76);
  const glas = new THREE.MeshBasicMaterial({ color: 0xbfd8ea });
  glas.userData.noSeason = true;

  // Boden (auch im Durchgang), Wände, Dachuntersicht mit Bindern
  const bt = bodenTex();
  bt.repeat.set((S.u1 - S.u0) / 4, (S.v1 - S.v0) / 4);
  add(new THREE.PlaneGeometry(S.u1 - S.u0, S.v1 - S.v0).rotateX(-Math.PI / 2), lit(0xffffff, 'saal', { map: bt }), (S.u0 + S.u1) / 2, 0.01, (S.v0 + S.v1) / 2);
  const linie = lit(0xf4f4f0);
  for (const [w, d, x, z] of [[7.2, 0.06, 31.65, -9.9], [7.2, 0.06, 31.65, -4.6], [0.06, 5.36, 28.05, -7.25], [0.06, 5.36, 35.25, -7.25], [0.06, 5.3, 31.65, -7.25]])
    add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), linie, x, 0.015, z);
  add(new THREE.RingGeometry(0.87, 0.93, 28).rotateX(-Math.PI / 2), linie, 31.65, 0.015, -7.25);
  box(d1 - d0, 0.02, S.v1 - PORCH.vDoor + 0.4, lit(0x8c8f93), (d0 + d1) / 2, 0.0, (HALLE.vS + PORCH.vDoor) / 2 - 0.15); // Schmutzfangmatte im Durchgang
  // Giebelwände (Fünfeck bis unter das Dach), Längswände
  for (const [u, nach] of [[S.u0, 1], [S.u1, -1]]) {
    const sh = new THREE.Shape([[S.v0, 0], [S.v1, 0], [S.v1, decke(S.v1)], [RIDGE.v, decke(RIDGE.v)], [S.v0, decke(S.v0)]].map(([v, y]) => new THREE.Vector2(nach > 0 ? -v : v, y)));
    const o = add(new THREE.ShapeGeometry(sh), wand, u, 0, 0);
    o.rotation.y = nach > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  wandV(S.u0, S.u1, 0, decke(S.v0), S.v0, wand, 1);
  wandV(S.u0, d0, 0, decke(S.v1), S.v1, wand, -1);
  wandV(d1, S.u1, 0, decke(S.v1), S.v1, wand, -1);
  wandV(d0, d1, dH, decke(S.v1), S.v1, wand, -1);
  // Türlaibung zwischen Saalwand und Durchgang
  for (const u of [d0 - 0.04, d1 + 0.04]) box(0.08, dH + 0.08, 0.42, rahmen, u, dH / 2 + 0.04, S.v1 + 0.15);
  box(d1 - d0 + 0.16, 0.08, 0.42, rahmen, (d0 + d1) / 2, dH + 0.04, S.v1 + 0.15);
  // Dachuntersicht (Holzschalung) und vier Leimbinder
  for (const [va, vb] of [[S.v0, RIDGE.v], [RIDGE.v, S.v1]]) {
    const len = Math.hypot(vb - va, decke(vb) - decke(va));
    const o = add(new THREE.PlaneGeometry(S.u1 - S.u0, len).rotateX(Math.PI / 2), holz, (S.u0 + S.u1) / 2, (decke(va) + decke(vb)) / 2, (va + vb) / 2);
    o.rotation.x = -Math.atan2(decke(vb) - decke(va), vb - va);
  }
  const balken = lit(0xc79a62);
  for (const u of [28.0, 30.45, 32.9, 35.35]) {
    for (const [va, vb] of [[S.v0, RIDGE.v], [RIDGE.v, S.v1]]) {
      const len = Math.hypot(vb - va, decke(vb) - decke(va));
      const o = box(0.16, 0.42, len + 0.1, balken, u, (decke(va) + decke(vb)) / 2 - 0.22, (va + vb) / 2);
      o.rotation.x = -Math.atan2(decke(vb) - decke(va), vb - va);
    }
    box(0.12, 0.22, S.v1 - S.v0, balken, u, decke(S.v0) - 0.35, (S.v0 + S.v1) / 2); // Zugband
    box(0.12, decke(RIDGE.v) - decke(S.v0) - 0.1, 0.12, balken, u, (decke(RIDGE.v) + decke(S.v0)) / 2 - 0.3, RIDGE.v);
  }
  // Vertäfelung (1,1 m) an den freien Wänden
  const tafel = lit(0xb98f5e);
  box(0.04, 1.1, S.v1 - B.v, tafel, S.u0 + 0.02, 0.55, (B.v + S.v1) / 2);
  box(0.04, 1.1, 2.0, tafel, S.u1 - 0.02, 0.55, B.v + 1.0);
  box(d0 - S.u0, 1.1, 0.04, tafel, (S.u0 + d0) / 2, 0.55, S.v1 - 0.02);
  box(S.u1 - d1, 1.1, 0.04, tafel, (S.u1 + d1) / 2, 0.55, S.v1 - 0.02);

  // Fenster wie außen: Ostgiebel (drei hohe, Nebentür), Oberlichter Süd, hohe Fenster Nord (über der Bühne)
  const fenster = (side, c, a, w, y0, y1, n) => {
    const f = new THREE.Group(), h = y1 - y0;
    add(new THREE.PlaneGeometry(w, h), glas, 0, 0, 0.02, f);
    for (const y of [-h / 2, h / 2]) box(w + 0.1, 0.08, 0.06, rahmen, 0, y, 0.03, f);
    for (let i = 0; i <= n; i++) box(0.07, h, 0.06, rahmen, -w / 2 + (w * i) / n, 0, 0.03, f);
    if (side === 'E') { f.position.set(c, (y0 + y1) / 2, a); f.rotation.y = -Math.PI / 2; } else { f.position.set(a, (y0 + y1) / 2, c); f.rotation.y = side === 'N' ? 0 : Math.PI; }
    g.add(f);
  };
  for (const v of [-12.6, -9.6, -6.6]) fenster('E', S.u1 - 0.01, v, 1.6, 1.2, 4.4, 1);
  for (const u of [29.4, 33.5]) fenster('S', S.v1 - 0.01, u, 3.3, 3.5, 5.6, 3);
  for (const u of [28.6, 31.7, 34.8]) fenster('N', S.v0 + 0.01, u, 2.2, 4.75, 5.4, 2);
  // Nebentür im Ostgiebel (Notausgang, zu)
  const tuer = new THREE.Group();
  box(1.1, 2.1, 0.05, lit(0x8d9aa3), 0, 0, 0.02, tuer);
  box(0.5, 0.9, 0.02, glas, 0, 0.35, 0.05, tuer);
  box(0.36, 0.16, 0.03, lit(0x2e9a4a), 0, 1.25, 0.03, tuer); // Notausgang-Schild
  tuer.position.set(S.u1 - 0.01, 1.05, -4.4);
  tuer.rotation.y = -Math.PI / 2;
  g.add(tuer);

  // ---------- Bühne ----------
  const bm = (c, o) => lit(c, 'buehne', o);
  const bt2 = holzTex();
  bt2.repeat.set(5, 2);
  box(S.u1 - S.u0, 0.06, B.v - S.v0, bm(0xffffff, { map: bt2 }), (S.u0 + S.u1) / 2, B.h - 0.03, (S.v0 + B.v) / 2); // Bühnenboden
  box(S.u1 - S.u0, B.h - 0.06, 0.08, dunkel, (S.u0 + S.u1) / 2, (B.h - 0.06) / 2, B.v - 0.04);                      // Stirnseite
  box(B.u1 - B.u0, 0.07, 0.1, lit(0xd8b24a), (B.u0 + B.u1) / 2, B.h + 0.0, B.v + 0.01);                             // Bühnenkante
  // Portal: Seitenwände und Sturz, dahinter schwarzer Bühnenraum
  for (const [a, b] of [[S.u0, B.u0], [B.u1, S.u1]]) box(b - a, decke(B.v) - B.h, 0.16, wand, (a + b) / 2, (decke(B.v) + B.h) / 2, B.v - 0.1);
  box(B.u1 - B.u0, decke(B.v) - B.top, 0.16, wand, (B.u0 + B.u1) / 2, (decke(B.v) + B.top) / 2, B.v - 0.1);
  for (const [a, b] of [[S.u0, B.u0], [B.u1, S.u1]]) box(b - a + 0.02, 1.1 - 0.0, 0.03, tafel, (a + b) / 2, 0.55, B.v + 0.02);
  const schwarz = bm(0x1b1b22);
  wandV(S.u0 + 0.02, S.u1 - 0.02, B.h, 4.7, S.v0 + 0.06, schwarz, 1);  // Rückwand hinter dem Prospekt
  for (const u of [S.u0 + 0.03, S.u1 - 0.03]) { const o = add(new THREE.PlaneGeometry(B.v - S.v0, 4.7 - B.h), schwarz, u, (4.7 + B.h) / 2, (S.v0 + B.v) / 2); o.rotation.y = u < 30 ? Math.PI / 2 : -Math.PI / 2; }
  add(new THREE.PlaneGeometry(S.u1 - S.u0, B.v - S.v0).rotateX(Math.PI / 2), schwarz, (S.u0 + S.u1) / 2, 4.7, (S.v0 + B.v) / 2); // Schnürboden
  // Seitenkulissen (verdecken Auf- und Abgänge)
  for (const [u, s] of [[B.u0 - 0.1, 1], [B.u1 + 0.1, -1]]) box(0.06, 3.7, 1.3, schwarz, u, B.h + 1.85, S.v0 + 1.9).rotation.y = s * 0.25;
  // Vorhang: zwei Hälften, außen aufgehängt, ziehen zur Seite auf
  const vt = vorhangTex(), halb = (B.u1 - B.u0) / 2 + 0.1;
  const vorhang = [-1, 1].map((s) => {
    const m = bm(0xffffff, { map: vt, side: THREE.DoubleSide });
    const o = add(new THREE.PlaneGeometry(halb, B.top - B.h).translate(-s * halb / 2, 0, 0), m, s < 0 ? B.u0 - 0.1 : B.u1 + 0.1, (B.top + B.h) / 2, B.vorhang);
    return o;
  });
  const schal = bm(0x8a1420);
  box(B.u1 - B.u0 + 0.3, 0.5, 0.08, schal, (B.u0 + B.u1) / 2, B.top - 0.2, B.vorhang + 0.08); // Schabracke
  for (const u of [B.u0 - 0.04, B.u1 + 0.04]) box(0.06, B.top - B.h, B.v - 0.18 - B.vorhang, schal, u, (B.top + B.h) / 2, (B.v - 0.18 + B.vorhang) / 2); // Portalschals
  box(B.u1 - B.u0 + 0.14, 0.06, B.v - 0.18 - B.vorhang, schal, (B.u0 + B.u1) / 2, B.top + 0.03, (B.v - 0.18 + B.vorhang) / 2);
  // Treppe vorne links: vier Stufen
  const T = TREPPE, tief = (T.v1 - B.v) / 4;
  for (let i = 0; i < 4; i++) box(T.u1 - T.u0, B.h - i * (B.h / 4) - 0.0, tief, i % 2 ? lit(0xa98455) : lit(0xb98f5e), (T.u0 + T.u1) / 2, (B.h - i * (B.h / 4)) / 2, B.v + (i + 0.5) * tief);

  // ---------- Theke an der Ostwand: Tresen, Rückbuffet mit Flaschen, Zapfhahn ----------
  const K = THEKE, kc = (K.v0 + K.v1) / 2, kl = K.v1 - K.v0;
  box(K.u1 - K.u0, K.h - 0.05, kl, lit(0x8a6a48), (K.u0 + K.u1) / 2, (K.h - 0.05) / 2, kc);
  box(K.u1 - K.u0 + 0.16, 0.06, kl + 0.1, lit(0xd9c19a), (K.u0 + K.u1) / 2 - 0.02, K.h, kc);
  box(0.3, 1.9, kl - 0.4, lit(0x7a5a3c), S.u1 - 0.17, 0.95, kc);
  for (const y of [0.9, 1.35, 1.8]) box(0.34, 0.04, kl - 0.3, lit(0xd9c19a), S.u1 - 0.19, y, kc);
  const fl = [0x5a2d0c, 0x2a4a22, 0xe9d77a, 0x8a1e1e, 0xdfeef2];
  for (let i = 0; i < 22; i++) box(0.07, 0.24 + (i % 3) * 0.03, 0.07, lit(fl[i % 5]), S.u1 - 0.2, (i % 2 ? 1.5 : 1.05) + 0.0, K.v0 + 0.4 + (i >> 1) * 0.3);
  box(0.08, 0.34, 0.08, lit(0xc9ccd0), K.u0 + 0.3, K.h + 0.2, kc - 0.9); // Zapfsäule
  box(0.2, 0.05, 0.05, lit(0xc9ccd0), K.u0 + 0.2, K.h + 0.33, kc - 0.9);

  // Pendelleuchten an den Zugbändern
  const lampe = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  lampe.userData.noSeason = true;
  for (const u of [29.2, 31.65, 34.1]) for (const v of [-9.6, -6.0]) {
    box(0.02, 1.0, 0.02, rahmen, u, decke(S.v0) - 0.95, v);
    box(0.5, 0.12, 0.5, lit(0x34383c), u, decke(S.v0) - 1.47, v);
    box(0.4, 0.05, 0.4, lampe, u, decke(S.v0) - 1.55, v);
  }
  // Leuchte unter dem Vordach über der Glastür
  box(0.5, 0.06, 0.22, lampe, (d0 + d1) / 2, dH + 0.22, PORCH.vDoor + 0.9);
  { const [lx, lz] = P((d0 + d1) / 2, PORCH.vDoor + 0.9); laterne(lx, FH + dH + 0.15, lz, { gr: 0.8 }); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });

  // ---------- Kollision: Wände mit Türöffnung, Böden, Bühne, Theke ----------
  const R = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const obst = (ring, top, walk) => world.addObstacle(ring, top - Math.max(...ring.map(([x, z]) => world.heightAt(x, z))), walk);
  const hoch = FH + 10;
  obst(R(HALLE.u0 - 0.3, HALLE.vN, HALLE.u1, S.v0), hoch);                 // Nordwand
  obst(R(S.u1, HALLE.vN, HALLE.u1, PORCH.v1), hoch);                       // Ostwand bis zur Wange am Podest
  obst(R(PORCH.u0, S.v1, d0, PORCH.vDoor), hoch);                          // Eingangsbau links und rechts vom Durchgang
  obst(R(d1, S.v1, HALLE.u1, PORCH.vDoor), hoch);
  obst(R(HALLE.u0, S.v1, PORCH.u0, HALLE.vS + 0.02), hoch);                // Südwand zum Hallenkubus
  obst(R(HALLE.u0 - 0.3, HALLE.vN, S.u0, HALLE.vS), hoch);                 // Westwand zum Treppenhaus
  world.addDeck(R(HALLE.u0, HALLE.vN, HALLE.u1, HALLE.vS), () => FH);
  world.addDeck(R(PORCH.u0, HALLE.vS, HALLE.u1, PORCH.v1), () => FH);       // Durchgang und Podest
  // Außentreppe wie in kindergarten.js: Rampe über den Stufen
  const pu = (PORCH.u0 + PORCH.u1) / 2, gS = Math.min(hAt(pu, PORCH.v1 + 1.6), FH - 0.17);
  const n = Math.max(1, Math.min(9, Math.round((FH - gS) / 0.17))), lauf = Math.max(0.3, (n - 1) * 0.32 + 0.1);
  world.addDeck(R(pu - 2.2, PORCH.v1, pu + 1.8, PORCH.v1 + lauf), (x, z) => FH - (FH - gS) * Math.max(0, Math.min(1, (toUV(x, z)[1] - PORCH.v1) / lauf)));
  // Bühne: von unten ein Hindernis, über die Treppe begehbar
  obst(R(S.u0, S.v0, S.u1, B.v), FH + B.h, FH + B.h);
  world.addDeck(R(S.u0, S.v0, S.u1, B.v), () => FH + B.h);
  world.addDeck(R(T.u0, B.v, T.u1, T.v1), (x, z) => FH + B.h * Math.max(0, Math.min(1, (T.v1 - toUV(x, z)[1]) / (T.v1 - B.v - tief * 0.5))));
  obst(R(S.u0, S.v0, B.u0, B.v - 0.02), hoch);                              // Portalwände (auf der Bühne)
  obst(R(B.u1, S.v0, S.u1, B.v - 0.02), hoch);
  obst(R(K.u0 - 0.05, K.v0, K.u1 + 0.05, K.v1), FH + K.h + 0.1);            // Tresen

  const farbe = new THREE.Color(), tag = new THREE.Color(0xbfd8ea), nacht = new THREE.Color(0x0e1626);
  let auf = 0, aufZiel = 0, saal = 1, buehne = 0.25;
  Object.assign(HALLE_INNEN, {
    gebaut: true, g, FH,
    toWorld: (u, v) => P(u, v),
    inside(x, z, rand = 0) { const [u, v] = toUV(x, z); return (u > HALLE.u0 - rand && u < HALLE.u1 + rand && v > HALLE.vN - rand && v < HALLE.vS + rand) || (u > d0 - rand && u < d1 + rand && v >= HALLE.vS && v < PORCH.vDoor + rand); },
    // Deckenhöhe für die Kamera (main.js fragt die Innenräume ab; der Brauch hängt den Saal dort ein): null = draußen
    ceilingAt(x, z) {
      const [u, v] = toUV(x, z);
      if (u > S.u0 && u < S.u1 && v > S.v0 && v < S.v1) return FH + decke(v) - 0.4;
      return u > d0 && u < d1 && v >= S.v1 && v < PORCH.vDoor ? FH + dH - 0.15 : null;
    },
    vorhang(offen) { aufZiel = offen ? 1 : 0; },         // Vorhang auf/zu (fährt weich)
    vorhangSofort(offen) { auf = aufZiel = offen ? 1 : 0; },
    get vorhangOffen() { return auf; },
    licht(s, b) { saal = s; buehne = b; },               // Saal- und Bühnenlicht 0 … 1
    // jeden Frame (vom Brauch): Vorhang, Licht, Scheiben; die Kamera bleibt unter dem Dach
    update(dt, player, cam) {
      auf += Math.max(-dt / 2.2, Math.min(dt / 2.2, aufZiel - auf));
      const e = auf * auf * (3 - 2 * auf);
      for (const o of vorhang) o.scale.x = 1 - 0.86 * e;
      for (const m of mats.saal) m.emissiveIntensity += (0.12 + 0.43 * saal - m.emissiveIntensity) * Math.min(1, dt * 3);
      for (const m of mats.buehne) m.emissiveIntensity += (0.1 + 0.75 * buehne - m.emissiveIntensity) * Math.min(1, dt * 3);
      lampe.color.setHex(0xfff0c8).multiplyScalar(0.25 + 0.75 * saal);
      glas.color.copy(farbe.copy(tag).lerp(nacht, Math.min(1, zeit.nacht ?? 0)));
      if (!player.car && this.inside(player.pos.x, player.pos.z, 0.3)) cam.pitch = Math.min(cam.pitch, 0.85);
    },
  });
  return HALLE_INNEN;
}
