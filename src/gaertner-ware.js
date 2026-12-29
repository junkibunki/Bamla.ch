// Ware der Gärtnerei Hugenschmidt im Jahreslauf (Aufgabe 60, braeuche/gaertner.js): Topfpflanzen, Kübel, Christbäume,
// Gestecke. Jede Sorte ist eine zusammengefasste Geometrie mit Farbe je Ecke (Kit aus dorfbrunnen.js), damit ein ganzer
// Verkaufstisch ein einziger Draw-Call ist (InstancedMesh). Alles steht mit dem Boden im Ursprung.
// Im Verkaufshaus liegen je Jahreszeit sechs Sorten auf sechs Tischabschnitten; im Sommer steht dort die bunte Ware,
// mit der gaertnerei.js die Tische ohnehin füllt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './dorfbrunnen.js';
import { ITEMS } from './carry.js';

export const lauf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// VC: unter Glas und Blüten (keine Jahreszeitenfarbe), VC_DRAUSSEN: im Winter liegt Schnee darauf
export const VC = new THREE.MeshLambertMaterial({ vertexColors: true });
VC.userData.noSeason = true;
export const VC_DRAUSSEN = new THREE.MeshLambertMaterial({ vertexColors: true });
const cache = new Map();
export const geo = (id, bau) => { if (!cache.has(id)) { const k = new Kit(); bau(k, lauf(id.length * 131 + id.charCodeAt(0) * 17 + 5)); cache.set(id, mergeGeometries(k.parts)); } return cache.get(id); };
export const mesh = (g, m = VC) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// ---------- Bausteine ----------
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const zyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const topf = (k, c = 0x2b2b2b, r = 0.1, h = 0.14) => { k.add(zyl(r, r * 0.76, h), c, 0, h / 2, 0); k.add(zyl(r * 0.9, r * 0.9, 0.01), 0x3a281c, 0, h - 0.004, 0); };
const kugel = (k, r, n, y, R, h, farben, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = R * Math.sqrt((i + 0.4) / n); k.add(ico(s * (0.8 + r() * 0.5)).scale(1, 0.75, 1), farben[i % farben.length], Math.cos(a) * d, y + h * (1 - (d / R) ** 2 * 0.7) + (r() - 0.5) * 0.02, Math.sin(a) * d, 0, r() * 6); } };
const GRUEN = [0x4f7d34, 0x5d8c3c, 0x46742f];
const bluehend = (laub, bl, { n = 9, R = 0.11, h = 0.13, s = 0.03, pot } = {}) => (k, r) => { topf(k, pot); kugel(k, r, 6, 0.15, R * 0.8, 0.06, laub, 0.065); kugel(k, r, n, 0.18, R, h, bl, s); };

const BAU = {
  geranie: bluehend(GRUEN, [0xd8202a, 0xe23a30, 0xd8202a], { pot: 0x8a4e34, h: 0.17, s: 0.036 }),
  fuchsie: (k, r) => { topf(k); kugel(k, r, 8, 0.2, 0.12, 0.08, GRUEN, 0.06); for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 0.13 + (i % 2) * 0.03; k.add(new THREE.ConeGeometry(0.022, 0.05, 5), 0xd82a6a, Math.cos(a) * d, 0.2 + (i % 3) * 0.03, Math.sin(a) * d); k.add(ico(0.014), 0x6a2fb0, Math.cos(a) * d, 0.165 + (i % 3) * 0.03, Math.sin(a) * d); } },
  lavendel: (k, r) => { topf(k, 0x9a8a72); for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.02 + 0.07 * Math.sqrt(i / 15), t = d * 2.6; k.add(zyl(0.004, 0.006, 0.2, 3), 0x7f9a72, Math.cos(a) * d * 1.3, 0.24, Math.sin(a) * d * 1.3, Math.sin(a) * t, 0, -Math.cos(a) * t); k.add(zyl(0.008, 0.013, 0.08, 4), i % 2 ? 0x7a58c0 : 0x8f6ad0, Math.cos(a) * d * 2.1, 0.36 - d * 0.4, Math.sin(a) * d * 2.1, Math.sin(a) * t, 0, -Math.cos(a) * t); } },
  tomate: (k, r) => { topf(k); k.add(zyl(0.008, 0.008, 0.46, 4), 0xc9a86a, 0, 0.36, 0); for (let i = 0; i < 7; i++) { const a = i * 2.2; k.add(ico(0.055).scale(1.2, 0.6, 1.2), GRUEN[i % 3], Math.cos(a) * 0.06, 0.2 + i * 0.05, Math.sin(a) * 0.06); } for (let i = 0; i < 6; i++) { const a = i * 1.9 + 0.5; k.add(ico(0.024, 1), i % 3 ? 0xd8301c : 0xe8902a, Math.cos(a) * 0.1, 0.22 + (i % 4) * 0.06, Math.sin(a) * 0.1); } },
  kraeuter: (k, r) => { k.box(0.26, 0.1, 0.18, 0xb08a58, 0, 0.05, 0); for (let i = 0; i < 18; i++) { const x = -0.09 + (i % 3) * 0.09, art = i % 3; k.add(art === 0 ? new THREE.ConeGeometry(0.012, 0.16, 3) : ico(art === 1 ? 0.03 : 0.024).scale(1, 0.7, 1), [0x5c7a4a, 0x4f9a34, 0x86b04a][art], x + (r() - 0.5) * 0.05, art ? 0.13 + r() * 0.07 : 0.17, (r() - 0.5) * 0.13, 0, r() * 6); } },
  primel: (k, r) => { topf(k, 0x8a4e34, 0.085, 0.1); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(ico(0.05).scale(1.4, 0.25, 0.7), 0x5f9a3c, Math.cos(a) * 0.07, 0.115, Math.sin(a) * 0.07, 0, -a); } const c = [0xf6d23a, 0xe85a9a, 0x4a52c8, 0xf4f0e6]; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.02 + i * 0.006; k.add(ico(0.024).scale(1, 0.5, 1), c[Math.floor(i / 3) % 4], Math.cos(a) * d, 0.15, Math.sin(a) * d); } },
  chrygelb: (k, r) => { topf(k, 0x7a4630, 0.12, 0.15); kugel(k, r, 6, 0.15, 0.12, 0.06, GRUEN, 0.07); kugel(k, r, 26, 0.17, 0.19, 0.17, [0xf0b81c, 0xf6cc3a, 0xe8a010], 0.032); },
  chrylila: (k, r) => { topf(k, 0x7a4630, 0.12, 0.15); kugel(k, r, 6, 0.15, 0.12, 0.06, GRUEN, 0.07); kugel(k, r, 26, 0.17, 0.19, 0.17, [0x9a3a90, 0xb050a8, 0x842a7c], 0.032); },
  heide: (k, r) => { topf(k, 0x5a4a3a, 0.09, 0.11); for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 0.09 * Math.sqrt(i / 24), t = d * 4; k.add(new THREE.ConeGeometry(0.016, 0.17, 4), i % 4 === 0 ? 0x5a7a4a : i % 2 ? 0xc85a92 : 0xb0407a, Math.cos(a) * d * 1.3, 0.19 - d * 0.3, Math.sin(a) * d * 1.3, Math.sin(a) * t, 0, -Math.cos(a) * t); } },
  kuerbis: (k) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.add(new THREE.SphereGeometry(0.085, 7, 6).scale(1, 1.2, 1), i % 2 ? 0xe07a1c : 0xd86c14, Math.cos(a) * 0.065, 0.1, Math.sin(a) * 0.065); } k.add(zyl(0.014, 0.022, 0.08, 5), 0x6a6a34, 0, 0.225, 0, 0.25); },
  gras: (k, r) => { topf(k, 0x4a4a48, 0.1, 0.16); for (let i = 0; i < 26; i++) { const a = i * 2.4, t = 0.15 + r() * 0.4; k.add(new THREE.ConeGeometry(0.007, 0.42, 3), [0xb8a05a, 0xa88a44, 0x8a9050][i % 3], Math.cos(a) * 0.08 * (t + 0.3) * 1.5, 0.34, Math.sin(a) * 0.08 * (t + 0.3) * 1.5, Math.sin(a) * t, 0, -Math.cos(a) * t); } for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(ico(0.022).scale(1, 2.6, 1), 0xe0cfa0, Math.cos(a) * 0.11, 0.52 + (i % 2) * 0.05, Math.sin(a) * 0.11); } },
  alpen: (k, r) => { topf(k, 0xe8e2d4, 0.09, 0.12); for (let i = 0; i < 8; i++) { const a = i * 0.8; k.add(ico(0.045).scale(1.2, 0.3, 1), i % 2 ? 0x4a7048 : 0x7a9a78, Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08); } for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 0.02 + i * 0.007; k.add(zyl(0.003, 0.003, 0.12, 3), 0x8a4a4a, Math.cos(a) * d, 0.18, Math.sin(a) * d); k.add(new THREE.ConeGeometry(0.022, 0.05, 4).rotateX(Math.PI), i % 3 ? 0xd02a68 : 0xf2dce6, Math.cos(a) * d, 0.255, Math.sin(a) * d); } },
};
const stern = (c1, c2) => (k, r) => { topf(k, 0xb08a3a, 0.09, 0.13); kugel(k, r, 7, 0.17, 0.12, 0.05, [0x2f6a30, 0x3a7a38], 0.06); for (let b = 0; b < 4; b++) { const bx = b ? Math.cos(b * 2.1) * 0.09 : 0, bz = b ? Math.sin(b * 2.1) * 0.09 : 0, y = b ? 0.24 : 0.29; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + b; k.add(ico(0.034).scale(1.5, 0.22, 0.7), i % 2 ? c1 : c2, bx + Math.cos(a) * 0.045, y, bz + Math.sin(a) * 0.045, 0, -a); } k.add(ico(0.012), 0xe8c83a, bx, y + 0.012, bz); } };
Object.assign(BAU, {
  sternrot: stern(0xc8141e, 0xe02430), sternweiss: stern(0xf4ecd4, 0xe8dcb4),
  christrose: (k) => { topf(k, 0x6a7a6a); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(ico(0.05).scale(1.5, 0.3, 0.6), 0x2f5a34, Math.cos(a) * 0.09, 0.17, Math.sin(a) * 0.09, 0, -a); } for (let i = 0; i < 5; i++) { const a = i * 1.26, d = i ? 0.07 : 0; k.add(ico(0.045).scale(1, 0.35, 1), 0xf6f4ee, Math.cos(a) * d, 0.24 - d * 0.3, Math.sin(a) * d); k.add(ico(0.014), 0xd8c83a, Math.cos(a) * d, 0.258 - d * 0.3, Math.sin(a) * d); } },
  amaryllis: (k) => { topf(k, 0xf0ece2); k.add(ico(0.06, 1), 0x9a7a4a, 0, 0.15, 0); k.add(zyl(0.012, 0.015, 0.4, 5), 0x6a9a4a, 0, 0.36, 0); for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(0.02, 0.32, 3), 0x4f8a3c, Math.cos(i * 2.1) * 0.05, 0.3, Math.sin(i * 2.1) * 0.05, 0, 0, i - 1); for (let i = 0; i < 4; i++) { const a = i * 1.57; k.add(new THREE.ConeGeometry(0.06, 0.11, 6).rotateZ(Math.PI / 2), 0xc81a24, Math.cos(a) * 0.06, 0.57, Math.sin(a) * 0.06, 0, -a + Math.PI); } },
  tannenbund: (k, r) => { for (let i = 0; i < 46; i++) k.add(new THREE.ConeGeometry(0.018, 0.2, 3), [0x2c5a3a, 0x3b6e45, 0x234a30][i % 3], (r() - 0.5) * 0.34, 0.03 + r() * 0.09, (r() - 0.5) * 0.16, 0, 0, Math.PI / 2 + (r() - 0.5) * 0.9); k.box(0.02, 0.13, 0.2, 0xb8945a, 0, 0.07, 0); },
  kranz: (k, r) => { kranzBau(k, r, 1); kerzen(k, [0, 1, 2, 3].map((i) => i * Math.PI / 2 + 0.4)); },
});
// Adventskranz, r ≈ 0,2 m: Tannenbüschel rundum, vier Kerzen
export const TANNE = [0x2c5a3a, 0x3b6e45, 0x234a30, 0x4a7a4a];
export function kranzBau(k, r, anteil) {
  k.add(new THREE.TorusGeometry(0.19, 0.035, 6, 20).rotateX(Math.PI / 2), 0xb8955a, 0, 0.045, 0);
  for (let i = 0; i < 90 * anteil; i++) { const a = (i / 90) * 6.283, b = r() * 6.283; k.add(new THREE.ConeGeometry(0.016, 0.11, 3).rotateZ(Math.PI / 2 - 0.5), TANNE[i % 4], Math.cos(a) * (0.19 + Math.cos(b) * 0.045), 0.05 + Math.sin(b) * 0.045, Math.sin(a) * (0.19 + Math.cos(b) * 0.045), 0, -a + Math.PI / 2 + (r() - 0.5)); }
}
export function kerzen(k, winkel, flamme) { for (const a of winkel) { k.add(zyl(0.026, 0.026, 0.11, 8), 0xb8141e, Math.cos(a) * 0.19, 0.14, Math.sin(a) * 0.19); k.add(zyl(0.036, 0.036, 0.012, 8), 0xd8b45a, Math.cos(a) * 0.19, 0.085, Math.sin(a) * 0.19); if (flamme) k.add(ico(0.012).scale(1, 2, 1), 0xffc040, Math.cos(a) * 0.19, 0.215, Math.sin(a) * 0.19); } }
export const pflanze = (id) => geo(id, BAU[id]);

// Sorten je Jahreszeit in der Reihenfolge der Tischabschnitte; wunsch: was Kund:innen sagen, die diese Pflanze brauchen
export const SORTEN = {
  fruehling: [
    { id: 'geranie', name: 'Geranien', eine: 'Geranie', icon: '🌺', wunsch: ['I ha e Balkon in de pralle Sunne. Bis in Herbscht soll’s blüehje, am liebschte rot!', 'Ebbis Rots für d Fenschterbank uf de Südsitte – wie an de Schwarzwaldhüser!'] },
    { id: 'fuchsie', name: 'Fuchsien', eine: 'Fuchsie', icon: '🌸', wunsch: ['Uf minere Terrass isch de ganz Dag Schatte. Blüeht do überhaupt ebbis?', 'Hesch ebbis mit so Glöckli, wo d Sunne nit vertrait? S isch für d Nordsitte.'] },
    { id: 'lavendel', name: 'Lavendel', eine: 'Lavendel', icon: '🪻', wunsch: ['I vergiss allewiil s Gieße. Un schmecke soll’s wie z Frankriich dunte!', 'Für d Bienli het i gern ebbis – de Bode isch steinig un ganz drucke.'] },
    { id: 'tomate', name: 'Tomaten', eine: 'Tomatenpflanze', icon: '🍅', wunsch: ['D Enkel wänn uf em Balkon ebbis zum Nasche – ebbis Rots zum Abzupfe!', 'I will im Summer selber Salat mache. Was Runds, Saftigs fehlt mer no.'] },
    { id: 'kraeuter', name: 'Küchenkräuter', eine: 'Kräuterkiste', icon: '🌿', wunsch: ['Für Bibbeliskäs un Brägele bruuch i ebbis Frischs us em Töpfli.', 'I choch gern. Ebbis fürs Chuchifenschter, wo mer au esse cha – aber kei Gmües!'] },
    { id: 'primel', name: 'Primeln', eine: 'Primel', icon: '🌼', wunsch: ['Ebbis Chleis, Bunts für de Oschterdisch – s soll jetz scho blüehje!', 'S isch nachts no chalt. Was chleis Bunts haltet des us un choscht nit viil?'] },
  ],
  herbst: [
    { id: 'chrygelb', name: 'Chrysanthemen gelb', icon: '🟡' }, { id: 'kuerbis', name: 'Zierkürbisse', icon: '🎃' }, { id: 'heide', name: 'Heide', icon: '🌾' },
    { id: 'gras', name: 'Ziergräser', icon: '🌾' }, { id: 'chrylila', name: 'Chrysanthemen lila', icon: '🟣' }, { id: 'alpen', name: 'Alpenveilchen', icon: '🌷' },
  ],
  winter: [
    { id: 'sternrot', name: 'Weihnachtssterne', icon: '🌺' }, { id: 'kranz', name: 'Adventskränze', icon: '🕯️', gap: 0.52 }, { id: 'tannenbund', name: 'Tannengrün', icon: '🌲', gap: 0.42 },
    { id: 'amaryllis', name: 'Amaryllis', icon: '🌹' }, { id: 'christrose', name: 'Christrosen', icon: '🤍' }, { id: 'sternweiss', name: 'Weihnachtssterne weiß', icon: '⭐' },
  ],
};

// ---------- Ampeln unter dem Dach ----------
export const ampel = (key) => geo('ampel' + key, (k, r) => {
  if (key === 'winter') { // Strohstern
    for (let i = 0; i < 6; i++) k.box(0.5, 0.025, 0.012, i % 2 ? 0xe8c878 : 0xd8b050, 0, 0, 0, 0, 0, (i / 6) * Math.PI);
    k.add(ico(0.05), 0xc8202a, 0, 0, 0);
    return;
  }
  k.add(zyl(0.17, 0.12, 0.13, 9), 0x8a6a42, 0, -0.02, 0); // Korb mit Heide und Efeu
  kugel(k, r, 14, 0.06, 0.18, 0.12, [0xb0407a, 0xc85a92, 0x5a7a4a], 0.05);
  for (let i = 0; i < 12; i++) { const a = i * 0.52; k.add(ico(0.03).scale(1, 0.5, 1), GRUEN[i % 3], Math.cos(a) * 0.19, -0.03 - (i % 4) * 0.06, Math.sin(a) * 0.19); }
});

// ---------- Blumenkübel fürs Dorf: Lärchenholz, je Jahreszeit anders bepflanzt ----------
export const KUEBEL = [1.0, 0.36, 0.42]; // Breite, Höhe, Tiefe
export const kuebel = (key) => geo('kuebel' + key, (k, r) => {
  const [B, H, T] = KUEBEL;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { k.box(B, H / 3 - 0.012, 0.03, i % 2 ? 0xa8703e : 0xb27a46, 0, 0.05 + H / 6 + (i * H) / 3, s * (T / 2 - 0.015)); k.box(0.03, H / 3 - 0.012, T - 0.06, 0xa06a3a, s * (B / 2 - 0.015), 0.05 + H / 6 + (i * H) / 3, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.05, H + 0.07, 0.05, 0x7a4e2a, x * (B / 2 - 0.01), H / 2 + 0.035, z * (T / 2 - 0.01));
  k.box(B - 0.05, 0.02, T - 0.05, 0x3a281c, 0, H + 0.01, 0);
  const streu = (n, f) => { for (let i = 0; i < n; i++) f((r() * 2 - 1) * (B / 2 - 0.07), (r() * 2 - 1) * (T / 2 - 0.06), i); };
  const y = H + 0.05;
  if (key === 'winter') {
    k.add(new THREE.ConeGeometry(0.17, 0.62, 7), 0x2c5a3a, 0, y + 0.32, 0);
    streu(40, (x, z, i) => k.add(new THREE.ConeGeometry(0.02, 0.18, 3), TANNE[i % 4], x, y + 0.02, z * 1.25, 1.2, r() * 6));
    for (let i = 0; i < 9; i++) k.add(ico(0.022, 1), i % 2 ? 0xc8202a : 0xe8c050, Math.cos(i * 2.2) * (0.15 - i * 0.012), y + 0.14 + i * 0.05, Math.sin(i * 2.2) * (0.15 - i * 0.012));
    return;
  }
  const farben = { fruehling: [0xe8344e, 0xf9d52e, 0x7a5ac8, 0xf28ab8], sommer: [0xd8202a, 0xe23a30, 0xf4f0ea, 0xe85a8a], herbst: [0xf0b81c, 0x9a3a90, 0xb0407a, 0xe07a1c] }[key];
  streu(24, (x, z, i) => k.add(ico(0.06).scale(1, 0.8, 1), GRUEN[i % 3], x, y + 0.03 + r() * 0.05, z));
  streu(38, (x, z, i) => k.add(key === 'fruehling' ? new THREE.OctahedronGeometry(0.032).scale(1, 1.4, 1) : ico(0.036).scale(1, 0.7, 1), farben[Math.floor((x / B + 0.5) * 3.99 + i * 0.13) % 4], x, y + 0.13 + r() * 0.08, z));
  for (let i = 0; i < 18; i++) k.add(ico(0.034).scale(1, 0.8, 0.8), i % 3 ? farben[i % 4] : GRUEN[0], (i / 17 - 0.5) * (B - 0.08), H - 0.02 - (i % 4) * 0.045, T / 2 + 0.02); // hängende Triebe
});

// ---------- Christbäume ----------
export const BAUMARTEN = { nord: { name: 'Nordmanntanne', farben: [0x24523a, 0x2f6444, 0x1f4630] }, blau: { name: 'Blaufichte', farben: [0x5a7f86, 0x6f949a, 0x4a6c74] } };
export const christbaum = (art, h, netz = false) => geo(`cb${art}${h}${netz}`, (k, r) => {
  const F = BAUMARTEN[art].farben, R = h * (netz ? 0.1 : 0.31);
  k.add(zyl(0.03, 0.04, h * 0.5, 6), 0x5a3f28, 0, h * 0.2, 0);
  if (!netz) for (const ry of [0, Math.PI / 2]) k.box(0.5, 0.05, 0.07, 0xb08a5a, 0, 0.035, 0, 0, ry); // Holzkreuz
  const n = Math.round(h * 4.5);
  for (let i = 0; i < n; i++) { const t = i / n, rr = R * (1 - t * 0.88) * (0.92 + r() * 0.16); k.add(new THREE.ConeGeometry(rr, h * 0.26, art === 'nord' ? 8 : 9), F[i % 3], 0, h * (0.16 + 0.76 * t) + h * 0.06, 0, 0, r() * 6); }
  if (netz) for (let i = 0; i < 12; i++) k.add(new THREE.TorusGeometry(R * (1.04 - (i / 12) * 0.8), 0.006, 3, 10).rotateX(Math.PI / 2 + 0.25), 0xf4f4f0, 0, h * (0.14 + 0.068 * i), 0);
});

// ---------- Grabgesteck: Teile zum Stecken, auch als fertiges Gesteck ----------
export const GESTECK = {
  tanne: (k, r) => { for (let i = 0; i < 16; i++) k.add(new THREE.ConeGeometry(0.012, 0.13, 3).rotateX(Math.PI / 2 - 0.25), TANNE[i % 4], (r() - 0.5) * 0.09, 0.02 + r() * 0.02, -0.02 - r() * 0.09, 0, (r() - 0.5) * 1.1); },
  chrysantheme: (k, r) => { kugel(k, r, 20, 0.02, 0.052, 0.045, [0xf6f0dc, 0xf0e4b8, 0xf8f4e8], 0.015); },
  heide: (k) => { for (let i = 0; i < 9; i++) k.add(new THREE.ConeGeometry(0.009, 0.1, 4), i % 2 ? 0xb0407a : 0xc85a92, Math.cos(i * 2.4) * 0.018, 0.05, Math.sin(i * 2.4) * 0.018, Math.sin(i * 2.4) * 0.35, 0, -Math.cos(i * 2.4) * 0.35); },
  zapfen: (k) => { for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.028 - i * 0.004, 0.022, 7), i % 2 ? 0x7a5230 : 0x65432a, 0, 0.012 + i * 0.013, 0); },
  licht: (k) => { k.add(zyl(0.03, 0.027, 0.085, 10), 0xb8141e, 0, 0.05, 0); k.add(zyl(0.031, 0.031, 0.014, 10), 0xd8b45a, 0, 0.098, 0); },
};
export const gesteckTeil = (id) => geo('gt' + id, GESTECK[id]);
export const GESTECK_NAMEN = { tanne: 'Tannenzweig', chrysantheme: 'Chrysantheme', heide: 'Heide', zapfen: 'Zapfen', licht: 'Grablicht' };
export const GESTECK_PLAN = [['tanne', -0.15, 0.02, 1.4], ['tanne', 0.15, 0.02, -1.4], ['tanne', 0, -0.1, 0], ['tanne', 0, 0.12, 3.1], ['chrysantheme', -0.055, 0.045], ['chrysantheme', 0.06, 0.05], ['heide', -0.09, -0.05], ['zapfen', 0.1, -0.04], ['licht', 0, -0.03]];
export const wulst = (x, z) => 0.05 + 0.05 * Math.max(0, 1 - (x / 0.24) ** 2 - (z / 0.16) ** 2); // Steckmasse mit Moos
export const gesteck = () => geo('gesteck', (k, r) => {
  k.add(new THREE.SphereGeometry(0.2, 12, 6, 0, 6.283, 0, Math.PI / 2).scale(1, 0.5, 0.7), 0x5a6a34, 0, 0, 0);
  for (const [id, x, z, ry = 0] of GESTECK_PLAN) { const t = new Kit(); GESTECK[id](t, r); for (const g of t.parts) { g.rotateY(ry); g.translate(x, wulst(x, z), z); k.parts.push(g); } }
});

// ---------- Gegenstände zum Tragen ----------
const kiste = (k, c) => { k.box(0.52, 0.03, 0.36, c, 0, 0.015, 0); for (const s of [-1, 1]) { k.box(0.52, 0.1, 0.02, c, 0, 0.06, s * 0.17); k.box(0.02, 0.1, 0.36, c, s * 0.25, 0.06, 0); } };
// Kiste mit sechs Pflanzen einer Sorte
export const kisteMit = (id) => geo('kiste' + id, (k) => { kiste(k, 0x2b2f2b); for (let i = 0; i < 6; i++) k.parts.push(pflanze(id).clone().scale(0.85, 0.85, 0.85).translate(-0.16 + (i % 3) * 0.16, 0.03, i < 3 ? -0.08 : 0.08)); });
export const kistenId = (id) => 'gaertnerkiste-' + id, topfId = (id) => 'gaertnertopf-' + id;
for (const s of SORTEN.fruehling) {
  ITEMS[kistenId(s.id)] = { name: `Kiste ${s.name}`, icon: s.icon, hold: 'arms', build(g) { g.add(mesh(kisteMit(s.id))); } };
  ITEMS[topfId(s.id)] = { name: s.eine, icon: s.icon, hold: 'arms', build(g) { g.add(mesh(pflanze(s.id))); } };
}
export const TRAGE = { baum: null, voll: 0 }; // getragener Christbaum { art, h, netz }; Füllung der Gießkanne
Object.assign(ITEMS, {
  gaertnerkanne: { name: 'Gießkanne', icon: '🚿', hold: 'hand', build(g) {
    const m = mesh(geo('kanne', (k) => { k.add(zyl(0.1, 0.11, 0.24, 10), 0x4a8a58, 0, 0, 0); k.add(zyl(0.012, 0.016, 0.34, 6), 0x3f7a4c, 0, 0.03, 0.2, 0.95); k.add(zyl(0.045, 0.02, 0.05, 8), 0x3f7a4c, 0, 0.13, 0.35, 0.95); k.add(new THREE.TorusGeometry(0.09, 0.012, 5, 12, Math.PI), 0x3f7a4c, 0, 0.12, 0, 0, Math.PI / 2); }));
    m.position.y = -0.2;
    g.add(m);
  } },
  gaertnerkuebel: { name: 'Blumenkübel', icon: '🌺', hold: 'arms', build(g) { const m = mesh(kuebel('sommer')); m.scale.setScalar(0.8); m.position.set(0, -0.12, 0.08); g.add(m); } },
  grabgesteck: { name: 'Grabgesteck', icon: '🕯️', hold: 'arms', build(g) { const m = mesh(gesteck()); m.scale.setScalar(1.3); g.add(m); } },
  christbaum: { name: 'Christbaum', icon: '🎄', hold: 'arms', build(g) { // quer vor dem Bauch
    const b = TRAGE.baum;
    if (!b) return;
    const m = mesh(christbaum(b.art, b.h, b.netz));
    m.rotation.z = Math.PI / 2 - 0.12;
    m.position.set(b.h * 0.42, 0.06, 0.1);
    g.add(m);
  } },
});
export const MEINE = [...SORTEN.fruehling.flatMap((s) => [kistenId(s.id), topfId(s.id)]), 'gaertnerkanne', 'gaertnerkuebel', 'grabgesteck', 'christbaum'];
