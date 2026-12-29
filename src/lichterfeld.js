// Lichterfeld (Lichterfest im Kurpark, braeuche/lichterfest.js): viele hundert Windlichter, Schwimmlichter, Lampions und
// Leuchtbälle in einer Handvoll Zeichenaufrufen. Jedes Licht gehört zu einer Stelle; wie viele Lichter einer Stelle schon
// stehen und brennen, sagen zwei Zahlen je Stelle (setze), der Rest passiert im Shader: aufstellen und anzünden der Reihe
// nach (u = Platz des Lichts in seiner Stelle, 0 … 1), flackern, auf dem Wasser vom Ufer hinaustreiben.
// Gezeichnet werden: der Körper (Becher oder Kugel, Instanzen), der Lichthof (Points), der warme Fleck am Boden
// (Instanzen flacher Quadrate), farbig angestrahlte Baumkronen (Hülle über den Kronen aus bauteile.tree) und bei Schwimmlichtern der Lichtstreifen, der sich im Wasser spiegelt (Points).
import * as THREE from 'three';

export const MAX_STELLEN = 48;

const KOPF = /* glsl */ `
#define N ${MAX_STELLEN}
attribute vec3 ort, start, farbe;
attribute vec4 dat;   // Stelle, Platz u, Phase, Größe des Körpers
attribute vec3 hof;   // Lichthof (m), Fleck am Boden (m), so weit zur Kamera vorgezogen (m)
uniform vec2 uS[N];   // je Stelle: Anteil aufgestellt, Anteil brennend
uniform float uT, uWarm;
varying vec3 vC;
varying float vB;
float da, brennt;
vec3 stand() {
  vec2 s = uS[int(dat.x + 0.5)];
  vec3 p = ort;
  if (start.y > -9000.0) { // Schwimmlicht: treibt vom Ufer an seinen Platz und schaukelt dort
    float k = clamp(s.x * 1.5 - dat.y * 0.5, 0.0, 1.0);
    da = step(0.001, k);
    p = mix(start, ort, k * (2.0 - k));
    p.xz += 0.35 * vec2(sin(uT * 0.21 + dat.z), cos(uT * 0.17 + dat.z * 1.7)) * k;
    p.y += 0.012 * sin(uT * 1.6 + dat.z);
  } else da = step(dat.y, s.x * 1.001 - 0.001);
  brennt = da * smoothstep(0.0, 0.05, s.y * 1.06 - dat.y);
  brennt *= 0.86 + 0.14 * sin(uT * 7.3 + dat.z * 9.0) * sin(uT * 4.1 + dat.z * 5.0);
  return p;
}
`;
const NEBEL = 'smoothstep(330.0, 440.0, dist)';
const WEG = 'vec4(2.0, 2.0, 2.0, 1.0)';

const KOERPER_VS = KOPF + /* glsl */ `
varying float vH, vL;
void main() {
  vec3 p = stand() + position * dat.w;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = da > 0.5 ? projectionMatrix * mv : ${WEG};
  vC = farbe; vB = brennt; vH = clamp(uv.y, 0.0, 1.0);
  vL = 0.62 + 0.38 * normal.y;
}`;
const KOERPER_FS = /* glsl */ `
varying vec3 vC;
varying float vB, vH, vL;
uniform float uTag;
void main() {
  vec3 aus = mix(vec3(0.86, 0.85, 0.8), vC, 0.72) * vL * uTag;
  vec3 an = vC * (1.2 - 0.5 * vH) + vec3(0.4, 0.26, 0.1) * (1.0 - vH) * (1.0 - vH);
  gl_FragColor = vec4(mix(aus, an, clamp(vB, 0.0, 1.0)), 1.0);
  #include <colorspace_fragment>
}`;

const HOF_VS = KOPF + /* glsl */ `
uniform float uScale;
varying float vF;
void main() {
  vec4 mv = viewMatrix * vec4(stand(), 1.0);
  float dist = -mv.z;
  mv.xyz -= normalize(mv.xyz) * min(hof.z, dist * 0.5);
  gl_Position = brennt > 0.01 && dist > 0.0 ? projectionMatrix * mv : ${WEG};
  float px = hof.x * uScale / max(dist, 0.7);
  gl_PointSize = clamp(px, 2.5, 150.0);
  vB = brennt * uWarm * (1.0 - ${NEBEL}) * (hof.x > 2.5 ? 0.42 : 1.0);
  vC = farbe; vF = hof.y > 0.0 ? 1.0 : 0.0;
}`;
const HOF_FS = /* glsl */ `
varying vec3 vC;
varying float vB, vF;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float kern = exp(-d * d * 26.0), rand = 0.34 * (1.0 - d) * (1.0 - d);
  rand *= mix(1.0, 1.0 - smoothstep(0.42, 0.66, gl_PointCoord.y), vF); // steht am Boden: nach unten leuchtet der Fleck, sonst schneidet der Boden den Hof hart ab
  float a = kern + rand;
  gl_FragColor = vec4(mix(vC, vC * 0.75 + vec3(0.3, 0.22, 0.12), kern), a * vB);
  #include <colorspace_fragment>
}`;

const FLECK_VS = KOPF + /* glsl */ `
uniform float uBoden;
varying vec2 vP;
void main() {
  vec3 p = stand();
  p += position * hof.y;
  p.y += uBoden;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  mv.xyz *= 1.0 - min(0.3, 0.9 / max(dist, 1.0)); // vor den Boden, der zwischen den Netzpunkten etwas höher liegen kann
  gl_Position = brennt > 0.01 && hof.y > 0.0 ? projectionMatrix * mv : ${WEG};
  vP = position.xz * 2.0;
  vB = brennt * uWarm * (1.0 - smoothstep(120.0, 220.0, dist));
  vC = farbe;
}`;
const FLECK_FS = /* glsl */ `
varying vec3 vC;
varying vec2 vP;
varying float vB;
void main() {
  float d = length(vP);
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC, 0.42 * (1.0 - d) * (1.0 - d) * vB);
  #include <colorspace_fragment>
}`;

// Spiegelung: senkrechter, vom Kräuseln zerhackter Streifen unter dem Licht
const STREIF_VS = KOPF + /* glsl */ `
uniform float uScale;
varying float vF;
void main() {
  vec4 mv = viewMatrix * vec4(stand(), 1.0);
  float dist = -mv.z;
  gl_Position = brennt > 0.01 && dist > 0.0 ? projectionMatrix * mv : ${WEG};
  gl_PointSize = clamp(3.4 * uScale / max(dist, 1.0), 4.0, 170.0);
  vB = brennt * uWarm * (1.0 - ${NEBEL});
  vC = farbe; vF = dat.z;
}`;
const STREIF_FS = /* glsl */ `
varying vec3 vC;
varying float vB, vF;
uniform float uT;
void main() {
  float y = (gl_PointCoord.y - 0.5) * 2.0;
  if (y < 0.0) discard;
  float x = (gl_PointCoord.x - 0.5) * 2.0 + 0.05 * sin(y * 23.0 - uT * 3.1 + vF * 7.0) * y;
  float breit = 0.07 + 0.09 * y;
  float a = exp(-x * x / (breit * breit)) * (1.0 - y) * (0.62 + 0.38 * sin(y * 34.0 - uT * 4.3 + vF * 11.0));
  gl_FragColor = vec4(vC, 0.55 * a * vB);
  #include <colorspace_fragment>
}`;

// Angestrahlte Krone: leuchtende Hülle knapp über den Kronenflächen, unten und außen am hellsten
const KRONE_VS = /* glsl */ `
attribute vec3 farbe;
uniform vec2 uS[${MAX_STELLEN}];
uniform float uWarm;
varying vec3 vC;
void main() {
  vec4 w = instanceMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(instanceMatrix) * normal);
  vec4 mv = viewMatrix * w;
  float an = uS[0].y * uWarm;
  gl_Position = an > 0.01 ? projectionMatrix * mv : ${WEG};
  float dist = -mv.z;
  vC = farbe * an * (0.02 + 0.34 * pow(max(0.0, 0.45 - 0.6 * n.y), 1.5)) * (1.0 - ${NEBEL});
}`;
const KRONE_FS = /* glsl */ `
varying vec3 vC;
void main() {
  gl_FragColor = vec4(vC, 1.0);
  #include <colorspace_fragment>
}`;

const FARBE = new THREE.Color();

export class Lichterfeld {
  // lichter: { x, y, z, st, u, farbe, art: 'becher' | 'kugel' | 'punkt', r?, hof?, fleck?, vor?, von?: [x, y, z] (Schwimmlicht) }
  // baeume: { x, y, z, s, farbe } – mit bauteile.tree gebaute Bäume, deren Krone angestrahlt wird (Strom: Stelle 0)
  constructor(lichter, baeume = []) {
    this.zahl = lichter.length;
    this.gruppe = new THREE.Group();
    this.stellen = Array.from({ length: MAX_STELLEN }, () => new THREE.Vector2());
    this.u = { uS: { value: this.stellen }, uT: { value: 0 }, uWarm: { value: 1 }, uTag: { value: 1 }, uScale: { value: 600 } };
    const daten = (l) => {
      const n = l.length, a = { ort: new Float32Array(n * 3), start: new Float32Array(n * 3), farbe: new Float32Array(n * 3), dat: new Float32Array(n * 4), hof: new Float32Array(n * 3) };
      l.forEach((q, i) => {
        a.ort.set([q.x, q.y, q.z], i * 3);
        a.start.set(q.von ?? [0, -9999, 0], i * 3);
        FARBE.set(q.farbe).toArray(a.farbe, i * 3);
        a.dat.set([q.st, q.u, (i * 2.399) % 6.283, q.r ?? 1], i * 4);
        a.hof.set([q.hof ?? 1, q.fleck ?? 0, q.vor ?? 0.2], i * 3);
      });
      return a;
    };
    const GR = { ort: 3, start: 3, farbe: 3, dat: 4, hof: 3 };
    const matte = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...this.u, ...u }, vertexShader: vs, fragmentShader: fs, ...o });
    const leucht = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const haenge = (o, ordnung) => { o.frustumCulled = false; o.renderOrder = ordnung; o.castShadow = o.receiveShadow = false; this.gruppe.add(o); return o; };
    const instanzen = (form, l, m, ordnung) => {
      if (!l.length) return;
      const g = new THREE.InstancedBufferGeometry(), a = daten(l);
      g.index = form.index;
      for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, form.attributes[k]);
      for (const k in GR) g.setAttribute(k, new THREE.InstancedBufferAttribute(a[k], GR[k]));
      g.instanceCount = l.length;
      haenge(new THREE.Mesh(g, m), ordnung);
    };
    const punkte = (l, m, ordnung) => {
      if (!l.length) return;
      const g = new THREE.BufferGeometry(), a = daten(l);
      for (const k in GR) g.setAttribute(k, new THREE.BufferAttribute(a[k], GR[k]));
      g.setAttribute('position', g.attributes.ort);
      haenge(new THREE.Points(g, m), ordnung);
    };
    const koerper = matte(KOERPER_VS, KOERPER_FS, { side: THREE.DoubleSide });
    const becher = new THREE.CylinderGeometry(0.62, 0.45, 1.25, 7, 1, true).translate(0, 0.625, 0);
    instanzen(becher, lichter.filter((l) => l.art === 'becher'), koerper, 0);
    instanzen(new THREE.SphereGeometry(1, 12, 9), lichter.filter((l) => l.art === 'kugel'), koerper, 0);
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    instanzen(quad, lichter.filter((l) => l.fleck), matte(FLECK_VS, FLECK_FS, leucht, { uBoden: { value: 0.03 } }), 3);
    if (baeume.length) {
      const KRONE = [[0, 3.6, 0, 1.9], [0.9, 3.1, 0.4, 1.3], [-0.8, 3.2, -0.5, 1.35], [0.2, 4.4, -0.3, 1.2]]; // wie bauteile.tree
      const g = new THREE.IcosahedronGeometry(1, 0), farbe = new Float32Array(baeume.length * 12), M = new THREE.Matrix4(), T = new THREE.Matrix4();
      const im = new THREE.InstancedMesh(g, matte(KRONE_VS, KRONE_FS, { ...leucht, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), baeume.length * 4);
      baeume.forEach((b, i) => KRONE.forEach(([dx, dy, dz, r], k) => {
        M.makeRotationY(b.x * 1.7 + b.z).setPosition(b.x, b.y, b.z);
        im.setMatrixAt(i * 4 + k, M.multiply(T.makeScale(r * b.s, r * b.s, r * b.s).setPosition(dx * b.s, dy * b.s, dz * b.s)));
        FARBE.set(b.farbe).toArray(farbe, (i * 4 + k) * 3);
      }));
      g.setAttribute('farbe', new THREE.InstancedBufferAttribute(farbe, 3));
      haenge(im, 3);
    }
    punkte(lichter, matte(HOF_VS, HOF_FS, leucht), 6);
    punkte(lichter.filter((l) => l.von), matte(STREIF_VS, STREIF_FS, leucht), 5);
  }

  setze(st, steht, brennt) { this.stellen[st].set(steht, brennt); }

  // nacht: 0 = heller Tag … 1 = Nacht; bei Tag sieht man die Flammen kaum
  update(dt, camera, renderer, nacht) {
    const u = this.u;
    u.uT.value = (u.uT.value + dt) % 3600;
    u.uTag.value = 1 - 0.86 * nacht;
    u.uWarm.value = 0.25 + 0.75 * nacht;
    u.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
}
