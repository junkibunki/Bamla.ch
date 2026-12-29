// Lichter bei Nacht (Tageszeit: zeit.js, Licht und Himmel: jahreszeit.js): Laternen und die Scheinwerfer und
// Rücklichter fahrender Fahrzeuge (auch Bus und Zug) leuchten als weiche Lichtpunkte – alle zusammen ein Points-Objekt, das
// tagsüber unsichtbar ist. Echtes Licht gibt es nur zweimal: ein Punktlicht wandert zur nächsten Laterne bei der
// Spielfigur (blendet beim Wechsel aus und wieder ein), ein Strahler hängt als Scheinwerfer am eigenen Fahrzeug.
// Beide sind immer in der Szene (Stärke 0 am Tag), damit sich die Zahl der Lichter nie ändert und kein Shader neu
// gebaut werden muss. Materialien werden hier bewusst nicht umgefärbt: der StaticBatcher (tiles.js) löst alles aus dem
// Verbund, dessen Material sich ändert. Erleuchtete Fenster: fensterlicht.js.
//
// Wer eine Laterne baut, meldet ihren Leuchtkopf an: laterne(x, y, z, { gr, farbe, schein }) – gr = Größe des
// Lichtpunkts (1 = Straßenlaterne), schein: false = nur der Lichtpunkt, kein echtes Licht (Wandlampen, Lichterketten).
import * as THREE from 'three';

const LATERNEN = [];
export function laterne(x, y, z, { gr = 1, farbe = 0xffd9a0, schein = true } = {}) {
  LATERNEN.push({ x, y, z, gr, farbe, schein });
}

// Bus und Zug stehen nicht in der Fahrzeugliste und melden ihre Lichter selbst an: c = Wagen { x, y, z, heading, on },
// lang = halbe Länge, breit = Abstand der Leuchten von der Mitte, y/yHinten = Höhe über c.y; vorn/hinten: false = keine
const WAGEN = [];
export const wagenlicht = (l) => WAGEN.push({ yHinten: l.y, vorn: true, hinten: true, ...l });

const OHNE = new Set(['bike', 'trike', 'horse', 'schlitten', 'roller', 'ruderboot']); // ohne Beleuchtung
const HOEHE = { car: 0.85, tractor: 1.3, moto: 0.96, quad: 0.78, golfcart: 0.75, wohnmobil: 0.95, forklift: 2.1 }; // Scheinwerfer über dem Boden
const MAX_FZ = 40, JE_FZ = 4;                 // Fahrzeuge mit Licht gleichzeitig, Lichtpunkte je Fahrzeug
const WEIT_FZ = 260, WEIT_LATERNE = 42;       // so weit sieht man Scheinwerfer, so nah muss eine Laterne für echtes Licht sein
const VORN = [1, 0.94, 0.78], HINTEN = [1, 0.08, 0.04];

const VS = /* glsl */ `
attribute vec3 color;
attribute float gr;
uniform float uA, uScale;
varying vec3 vC;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  mv.xyz -= normalize(mv.xyz) * 0.45; // vor den Leuchtkopf, sonst verdeckt er den halben Schein
  float dist = -mv.z;
  gl_Position = gr > 0.0 && uA > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = clamp(gr * uScale / max(dist, 1.0), 3.0, 96.0);
  vA = uA * (1.0 - smoothstep(300.0, 440.0, dist));
  vC = color;
}
`;
const FS = /* glsl */ `
varying vec3 vC;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float a = exp(-d * d * 14.0) + 0.3 * (1.0 - d) * (1.0 - d);
  gl_FragColor = vec4(vC, a * vA);
}
`;

const rampe = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export class Nachtlicht {
  constructor(scene, vehicles) {
    this.vehicles = vehicles;
    this.laternen = LATERNEN; // zum Nachsehen in der Konsole: game.jahreszeit.nachtlicht.laternen
    this.an = 0; // 0 = aus … 1 = volle Nacht (setzt jahreszeit.js)
    const nL = this.nL = LATERNEN.length, n = nL + MAX_FZ * JE_FZ, c = new THREE.Color();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), gr = new Float32Array(n);
    LATERNEN.forEach((l, i) => {
      pos.set([l.x, l.y, l.z], i * 3);
      c.set(l.farbe).toArray(col, i * 3);
      gr[i] = 2.6 * l.gr;
    });
    for (let i = nL; i < n; i++) { // je Fahrzeug zwei Scheinwerfer, zwei Rücklichter
      const vorn = (i - nL) % JE_FZ < 2;
      col.set(vorn ? VORN : HINTEN, i * 3);
      gr[i] = vorn ? 2.0 : 1.1;
    }
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('gr', new THREE.BufferAttribute(gr, 1));
    this.u = { uA: { value: 0 }, uScale: { value: 600 } };
    this.punkte = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.punkte.frustumCulled = false;
    this.punkte.visible = false;
    this.punkte.renderOrder = 5;
    scene.add(this.punkte);

    // die zwei echten Lichter
    this.lampe = new THREE.PointLight(0xffd29a, 0, 24, 2);
    this.strahler = new THREE.SpotLight(0xfff0cf, 0, 45, 0.58, 0.7, 1.2);
    scene.add(this.lampe, this.strahler, this.strahler.target);
    this.bei = null;  // Laterne, an der das Punktlicht gerade hängt
    this.blende = 0;  // 0 … 1 beim Wechsel der Laterne
    this.fahrt = 0;   // 0 … 1 Scheinwerfer des eigenen Fahrzeugs
  }

  update(dt, camera, pos, renderer) {
    const an = this.an;
    this.punkte.visible = an > 0.01;
    if (!this.punkte.visible) { this.lampe.intensity = this.strahler.intensity = 0; this.blende = 0; this.bei = null; return; }
    this.u.uA.value = an;
    this.u.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));

    // Scheinwerfer und Rücklichter: wer fährt (Verkehr, Mitspieler:innen, man selbst)
    const eigen = window.game?.player?.car ?? null, p = this.geo.attributes.position, cx = camera.position.x, cz = camera.position.z;
    let i = this.nL;
    for (const { c, lang, breit, y, yHinten, vorn, hinten } of WAGEN) {
      if (!c.on || Math.abs(c.x - cx) > WEIT_FZ || Math.abs(c.z - cz) > WEIT_FZ) continue;
      const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
      for (const q of [1, -1]) for (const e of [breit, -breit]) // was es nicht gibt, liegt tief unter der Erde
        p.setXYZ(i++, c.x + fx * lang * q + fz * e, (q > 0 ? vorn : hinten) ? c.y + (q > 0 ? y : yHinten) : -1e4, c.z + fz * lang * q - fx * e);
    }
    for (const v of this.vehicles) {
      if (!(v.npc || v.remote || v === eigen) || OHNE.has(v.kind) || !v.mesh?.visible) continue;
      if (Math.abs(v.x - cx) > WEIT_FZ || Math.abs(v.z - cz) > WEIT_FZ) continue;
      const fx = Math.sin(v.heading), fz = Math.cos(v.heading), k = v.k, y = v.mesh.position.y + (k.lichtY ?? HOEHE[v.kind] ?? 0.9);
      const s = k.halfW < 0.5 ? 0 : k.halfW * 0.62, l = k.halfLen;
      for (const q of [1, -1]) for (const e of [1, -1]) p.setXYZ(i++, v.x + fx * l * q + fz * s * e, q > 0 ? y : y + 0.05, v.z + fz * l * q - fx * s * e);
      if (i >= this.nL + MAX_FZ * JE_FZ) break;
    }
    this.geo.setDrawRange(0, i);
    if (i > this.nL) { p.clearUpdateRanges(); p.addUpdateRange(this.nL * 3, (i - this.nL) * 3); p.needsUpdate = true; }

    // Punktlicht an der nächsten Laterne; beim Wechsel erst aus-, dann wieder einblenden
    let nah = null, best = WEIT_LATERNE;
    for (const l of LATERNEN) {
      if (!l.schein) continue;
      const d = Math.hypot(l.x - pos.x, l.z - pos.z) - (l === this.bei ? 3 : 0); // nicht bei jedem Schritt wechseln
      if (d < best) { best = d; nah = l; }
    }
    if (nah === this.bei && nah) this.blende = Math.min(1, this.blende + dt * 2.5);
    else if ((this.blende = Math.max(0, this.blende - dt * 4)) === 0) {
      this.bei = nah;
      if (nah) { this.lampe.position.set(nah.x, nah.y - 0.25, nah.z); this.lampe.color.set(nah.farbe); }
    }
    const b = this.bei;
    this.lampe.intensity = b ? 34 * b.gr * an * this.blende * rampe(WEIT_LATERNE, WEIT_LATERNE - 14, Math.hypot(b.x - pos.x, b.z - pos.z)) : 0;

    // Strahler vorn über dem eigenen Fahrzeug, leuchtet schräg nach vorn auf die Straße (so hoch, damit der Boden direkt
    // davor nicht überstrahlt und die Straße weiter vorn trotzdem Licht bekommt)
    const licht = eigen && !OHNE.has(eigen.kind);
    this.fahrt += ((licht ? 1 : 0) - this.fahrt) * Math.min(1, dt * 5);
    this.strahler.intensity = 30 * an * (this.fahrt > 0.01 ? this.fahrt : 0);
    if (licht) {
      const fx = Math.sin(eigen.heading), fz = Math.cos(eigen.heading), y = eigen.mesh.position.y, l = eigen.k.halfLen;
      this.strahler.position.set(eigen.x + fx * l, y + 2, eigen.z + fz * l);
      this.strahler.target.position.set(eigen.x + fx * (l + 12), y, eigen.z + fz * (l + 12));
    }
  }
}
