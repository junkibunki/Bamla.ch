// Fensterlicht der eigenen Gebäudemodelle bei Nacht (die Standardhäuser aus buildings.js haben eine Lichtkarte, siehe
// jahreszeit.js: userData.fenster). Ein Modul meldet nur sein Glas an, den Rest macht dieses Modul:
//
//   fenster(material, art, { staerke = 1, maske, farben }) → gibt das Material zurück
//   - art: wie das Haus bewohnt ist, siehe ARTEN (haus, gasthaus, amt, halle, laden, markt, therme, kur, heim, gewerbe, kirche, immer)
//   - staerke: 0 … 1, z. B. 0.6 für Gardinen (eigenes Material vor der Scheibe) oder trübes Glas
//   - maske: Textur (gleiche UV wie map), weiß = Scheibe – für Fenster, die mit Rahmen und Läden auf eine Textur gemalt
//     sind; ohne Maske leuchtet die ganze Fläche, bei vorhandener map von ihr getönt
//   - farben: [hex oder [hex, art] …] bei Materialien mit Eckenfarben: nur Teile mit genau diesen Farben sind Glas
//
// Welches Fenster brennt, steht im Vertex-Attribut `fenster` = (Zufallswert, Art + Stärke, u, v). fensterVerteilen() legt
// es einmal nach dem Aufbau der Welt an (StaticBatcher in tiles.js, bevor er Meshes zusammenfasst): Zusammenhängende
// Teile sind eine Scheibe; Scheiben und Gardinen, die näher als FUGE beieinander liegen, sind ein Fenster und gehen
// gemeinsam an und aus. Deshalb kostet das Fensterlicht keine weiteren Draw-Calls, Lichter oder Texturen, und zur
// Laufzeit ändern sich nur ein paar Uniforms. Was erst später in die Welt kommt (Bräuche) und
// kein Attribut hat, leuchtet ganz wie ein Gasthaus; für einzelne Fenster ruft es fensterVerteilen(gruppe) selbst auf.
// Kurzform ohne Import: material.userData.nachtglas = true (Gasthaus: alle Fenster hell bis nach Mitternacht).
import * as THREE from 'three';

// Licht über den Abend: ton = Farbe, zeit = [Spielstunde (12 … 36), Anteil der Fenster, Helligkeit] mit weichem Übergang
export const ARTEN = {
  haus: { ton: [0.92, 0.55, 0.24] },                                                                  // wie die Standardhäuser (anteil von jahreszeit.js)
  gasthaus: { ton: [0.92, 0.57, 0.26], zeit: [[12, 1, 1], [24.4, 1, 1], [24.6, 0.06, 1]] },
  amt: { ton: [0.72, 0.56, 0.34], zeit: [[12, 1, 1], [17.2, 0.6, 1], [19, 0.15, 1], [21.5, 0.07, 0.8], [23, 0.02, 0.7], [30, 0.02, 0.7], [31.5, 0.5, 1]] }, // Rathaus, Schule, Feuerwehr
  halle: { ton: [0.80, 0.56, 0.30], zeit: [[12, 1, 1], [23.6, 1, 1], [23.8, 0.05, 0.6], [31, 0.05, 0.6], [32, 1, 1]] },  // Gemeindehalle: abends Probe oder Fest (Fasnachtsabend bis 23:30)
  laden: { ton: [0.90, 0.64, 0.38], zeit: [[12, 1, 1], [18.6, 1, 1], [19, 1, 0.32], [22.5, 1, 0.32], [23, 1, 0.04], [30, 1, 0.04], [31, 1, 1]] }, // nach Ladenschluss nur Schaufensterlicht
  markt: { ton: [0.78, 0.62, 0.40], zeit: [[12, 1, 1], [21.7, 1, 1], [22.1, 1, 0.16], [30, 1, 0.16], [30.5, 1, 1]] },   // Rewe, Rossmann: bis 22 Uhr, dann Notlicht
  therme: { ton: [0.52, 0.52, 0.40], zeit: [[12, 1, 1], [21.8, 1, 1], [22.4, 1, 0.14], [31, 1, 0.14], [32, 1, 1]] },
  kur: { ton: [0.85, 0.54, 0.26], zeit: [[12, 1, 1], [22.5, 1, 1], [23, 0.12, 0.7], [30, 0.12, 0.7], [31.5, 1, 1]] },    // Kurhaus mit Café
  heim: { ton: [0.88, 0.58, 0.30], zeit: [[12, 0.8, 1], [20, 0.65, 1], [22, 0.25, 0.75], [29.5, 0.25, 0.75], [31, 0.6, 1]] }, // Pflegeheim: Flure brennen durch
  gewerbe: { ton: [0.66, 0.60, 0.44], zeit: [[12, 1, 1], [17.4, 1, 1], [18.4, 0.15, 0.7], [30, 0.1, 0.6], [31, 1, 1]] },
  kirche: { ton: [1.0, 0.68, 0.36], zeit: [[12, 1, 0.42], [21, 1, 0.42], [22, 1, 0.13], [30, 1, 0.13]] },            // schimmert farbig, spät nur das Ewige Licht
  immer: { ton: [0.78, 0.64, 0.42], zeit: [[12, 1, 1]] },                                             // Bus, Zug
};
const NAMEN = Object.keys(ARTEN), KIRCHE = NAMEN.indexOf('kirche'), HAUS = NAMEN.indexOf('haus'), GASTHAUS = NAMEN.indexOf('gasthaus');
const FUGE = 0.32, GARDINE_BIS = 2.6; // m: Spalt innerhalb eines Fensters; breitere Fenster haben keine Gardinen am Rand

export function fenster(m, art, { staerke = 1, maske = null, farben = null } = {}) {
  const i = NAMEN.indexOf(art);
  if (i < 0) throw new Error('fensterlicht: unbekannte Art ' + art);
  m.userData.nachtglas = { art: i, staerke, farben: farben?.map((f) => (Array.isArray(f) ? [f[0], NAMEN.indexOf(f[1])] : [f, i])) ?? null };
  if (maske) { m.emissiveMap = maske; m.emissive.setHex(0); }
  return m;
}
// Maske aus Rechtecken: Scheiben weiß, danach Sprossen schwarz ([x, y, b, h] in Pixeln der Fenstertextur)
export function glasMaske(w, h, scheiben, sprossen = []) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (const [farbe, teile] of [['#000', [[0, 0, w, h]]], ['#fff', scheiben], ['#000', sprossen]]) { g.fillStyle = farbe; for (const r of teile) g.fillRect(...r); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Shader ----------
export const U_FENSTER = {
  fensterArt: { value: NAMEN.map(() => new THREE.Vector4()) }, // je Art: Licht (rgb), Anteil der Fenster
  fensterInnen: { value: 0 },                                  // Kamera im Haus: nahe Scheiben sind von innen dunkel
};
const VS_DECL = /* glsl */ `
attribute vec4 fenster;
uniform vec4 fensterArt[${NAMEN.length}];
uniform float fensterInnen;
varying vec4 vFenster;
varying vec3 vFensterLicht;
`;
const VS_CODE = /* glsl */ `
{
  // ohne Attribut liefert WebGL (0, 0, 0, 1); angelegte Werte haben x > 0 oder w = 0
  bool fOhne = fenster.x == 0.0 && fenster.y == 0.0 && fenster.w == 1.0;
  int fArt = fOhne ? ${GASTHAUS} : int(fenster.y);
  vec4 fL = fensterArt[fArt];
  vec3 fTon = fL.rgb * mix(vec3(1.0), vec3(0.95, 1.2, 1.6), step(0.75, fract(fenster.x * 37.0)));
  float fAn = step(fOhne ? 0.5 : fenster.x, fL.a) * (fOhne ? 1.0 : min(1.0, fract(fenster.y) / 0.9)) * (0.7 + 0.3 * fract(fenster.x * 91.0));
  vFensterLicht = fTon * fAn * (1.0 - fensterInnen * smoothstep(45.0, 25.0, length(mvPosition.xyz)));
  vFenster = fOhne ? vec4(0.0, 0.0, -1.0, 0.7) : vec4(fenster.x, fArt == ${KIRCHE} ? 1.0 : 0.0, fenster.zw);
}
`;
const FS_DECL = /* glsl */ `
varying vec4 vFenster;
varying vec3 vFensterLicht;
`;
const FS_CODE = /* glsl */ `
{
  vec3 fE = vFensterLicht * (0.62 + 0.38 * smoothstep(0.0, 0.85, vFenster.w)); // Deckenlampe: oben heller
  if (vFenster.z >= 0.0) fE *= 0.6 + 0.4 * smoothstep(0.0, 0.03, min(vFenster.z, 1.0 - vFenster.z) - 0.13); // Gardinen
#if defined( USE_EMISSIVEMAP )
  fE *= emissiveColor.rgb;
#elif defined( USE_MAP )
  fE *= 0.35 + 1.1 * dot(sampledDiffuseColor.rgb, vec3(0.3333));
#else
  if (vFenster.y > 0.5) { // Buntglas
    vec2 fc = floor(vec2(vFenster.z < 0.0 ? 0.0 : vFenster.z * 4.0, vFenster.w * 13.0));
    float fh = fract(sin(dot(fc, vec2(12.9898, 78.233)) + vFenster.x * 40.0) * 43758.5453);
    fE *= fh < 0.3 ? vec3(1.25, 0.30, 0.22) : fh < 0.52 ? vec3(0.28, 0.5, 1.7) : fh < 0.64 ? vec3(0.35, 0.9, 0.5) : vec3(1.2, 0.95, 0.6);
  }
#endif
  totalEmissiveRadiance += fE;
}
`;
// Zusatz für Material mit userData.nachtglas (jahreszeit.js: patch)
export function fensterShader(shader) {
  Object.assign(shader.uniforms, U_FENSTER);
  shader.vertexShader = shader.vertexShader.replace('void main() {', VS_DECL + '\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n' + VS_CODE);
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', FS_DECL + '\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FS_CODE);
}

// jeden Frame (jahreszeit.js: applyLight): h = Spielstunde, hell = 0 (Tag) … 1, hausAnteil = Anteil bei Wohnhäusern
export function fensterZeit(h, hell, hausAnteil, innen) {
  const t = h < 12 ? h + 24 : h;
  NAMEN.forEach((n, i) => {
    const { ton, zeit } = ARTEN[n], v = U_FENSTER.fensterArt.value[i];
    let anteil = hausAnteil, k = 1;
    if (zeit) {
      let j = 0;
      while (j < zeit.length - 1 && zeit[j + 1][0] <= t) j++;
      const a = zeit[j], b = zeit[j + 1] ?? a, f = b === a ? 0 : (t - a[0]) / (b[0] - a[0]);
      anteil = a[1] + (b[1] - a[1]) * f;
      k = a[2] + (b[2] - a[2]) * f;
    }
    k *= hell;
    v.set(ton[0] * k, ton[1] * k, ton[2] * k, hell > 0 ? anteil : -1);
  });
  U_FENSTER.fensterInnen.value = innen;
}

// ---------- Fenster suchen und Attribut anlegen ----------
export function fensterVerteilen(scene) {
  scene.updateMatrixWorld(true);
  const teile = [], p = new THREE.Vector3(), farbe = new THREE.Color();
  scene.traverse((o) => {
    let ng = o.isMesh && [o.material].flat().find((m) => m.userData.nachtglas)?.userData.nachtglas; // Bus und Zug: Seiten mit eigenem Material
    if (!ng || !o.geometry.attributes.position) return;
    if (ng === true) ng = { art: GASTHAUS, staerke: 1, farben: null };
    if (o.geometry.attributes.fenster) o.geometry = o.geometry.clone(); // geteilte Geometrie: jedes Fenster für sich
    const g = o.geometry, pos = g.attributes.position, n = pos.count, col = ng.farben && g.attributes.color, ix = g.index;
    const attr = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
    // Ecken am selben Ort und Dreiecke verbinden (Union-Find)
    const vater = new Int32Array(n), ort = new Map(), w = new Float32Array(n * 3);
    const wurzel = (i) => { while (vater[i] !== i) i = vater[i] = vater[vater[i]]; return i; };
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).toArray(w, i * 3);
      const key = (Math.round(p.x * 50) + 3e5) * 6e5 * 1e4 + (Math.round(p.z * 50) + 3e5) * 1e4 + Math.round(p.y * 50) + 5e3;
      if (ort.has(key)) vater[i] = ort.get(key); else { vater[i] = i; ort.set(key, i); }
    }
    const m = ix ? ix.count : n, at = (k) => (ix ? ix.getX(k) : k);
    for (let k = 0; k + 2 < m; k += 3) { const a = wurzel(at(k)); vater[wurzel(at(k + 1))] = a; vater[wurzel(at(k + 2))] = wurzel(a); }
    const hier = new Map(), glas = ng.farben?.map(([hex, art]) => ({ c: new THREE.Color(hex), art }));
    for (let i = 0; i < n; i++) {
      let art = ng.art;
      if (col) {
        farbe.fromBufferAttribute(col, i);
        const f = glas.find(({ c }) => Math.abs(c.r - farbe.r) + Math.abs(c.g - farbe.g) + Math.abs(c.b - farbe.b) < 0.0015);
        if (!f) continue;
        art = f.art;
      }
      const r = wurzel(i);
      let t = hier.get(r);
      if (!t) { hier.set(r, t = { art, wert: art + 0.9 * Math.min(1, ng.staerke), attr, w, ecken: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); teile.push(t); }
      t.ecken.push(i);
      for (let a = 0; a < 3; a++) { t.lo[a] = Math.min(t.lo[a], w[i * 3 + a]); t.hi[a] = Math.max(t.hi[a], w[i * 3 + a]); }
    }
    g.setAttribute('fenster', attr);
  });
  // Scheiben zu Fenstern: Hüllen mit weniger als FUGE Abstand gehören zusammen
  teile.sort((a, b) => a.lo[0] - b.lo[0]);
  const vater = teile.map((_, i) => i), wurzel = (i) => { while (vater[i] !== i) i = vater[i] = vater[vater[i]]; return i; };
  let weit = 0;
  for (const t of teile) weit = Math.max(weit, t.hi[0] - t.lo[0]);
  for (let i = 0; i < teile.length; i++) for (let j = i + 1; j < teile.length && teile[j].lo[0] <= teile[i].hi[0] + FUGE; j++) {
    const a = teile[i], b = teile[j];
    if (a.art === b.art && a.lo[2] <= b.hi[2] + FUGE && b.lo[2] <= a.hi[2] + FUGE && a.lo[1] <= b.hi[1] + FUGE && b.lo[1] <= a.hi[1] + FUGE) vater[wurzel(j)] = wurzel(i);
  }
  const alle = new Map();
  teile.forEach((t, i) => {
    const r = wurzel(i), f = alle.get(r) ?? { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], teile: [] };
    alle.set(r, f);
    f.teile.push(t);
    for (let a = 0; a < 3; a++) { f.lo[a] = Math.min(f.lo[a], t.lo[a]); f.hi[a] = Math.max(f.hi[a], t.hi[a]); }
  });
  for (const { lo, hi, teile } of alle.values()) {
    const s = Math.sin((lo[0] + hi[0]) * 6.4949 + (lo[1] + hi[1]) * 39.1165 + (lo[2] + hi[2]) * 11.717) * 43758.5453, zufall = Math.max(0.002, s - Math.floor(s));
    const dx = hi[0] - lo[0], dy = Math.max(0.01, hi[1] - lo[1]), dz = hi[2] - lo[2], a = dx > dz ? 0 : 2, breit = Math.max(dx, dz, 0.01);
    const gardine = teile[0].art !== KIRCHE ? Math.hypot(dx, dz) <= GARDINE_BIS && (teile[0].art === HAUS || NAMEN[teile[0].art] === 'heim' || NAMEN[teile[0].art] === 'gasthaus') : true;
    for (const { attr, w, ecken, wert } of teile) for (const i of ecken)
      attr.setXYZW(i, zufall, wert, gardine ? (w[i * 3 + a] - lo[a]) / breit : -1, (w[i * 3 + 1] - lo[1]) / dy);
  }
  return alle.size;
}
