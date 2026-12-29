// Fackelumzug zum Schibefüür (nur im Winter): Am Samstag nach Aschermittwoch zieht das Dorf mit Fackeln von der Halle
// Bamlach zum Schibefüür-Platz am Ortsrand; vorne und hinten geht die Feuerwehr. Kommt der Zug an, wird der Holzstoß
// (scheibenfeuer.js) angezündet. Im Spiel ist jeden Winterabend Umzug, nach der Spielzeit: Sammeln vor der Halle ab
// 17:00 (Sonnenuntergang), Abmarsch 17:30, Ankunft gegen 18:05, Feuer um 18:10 – bis Mitternacht.
// Weg: Brückleweg – Kellermatten – Im Kirschgarten – Fußweg am Ortsrand – Feldweg am Grillplatz vorbei, also abseits
// der Alten Weinstraße; gut 600 m in viereinhalb echten Minuten.
//
// Mitlaufen (Aufgabe quests/fackelumzug.js): E an der Kiste nimmt eine brennende Fackel – auch noch, wenn der Zug schon
// unterwegs ist –, mitgehen, am Holzstoß mit E anzünden, bevor es die anderen tun, oder die Fackel danach hineinwerfen.
//
// Alle Figuren sind reine Funktionen der Uhr (abend() = echte Sekunden seit 17:00): Alle Spieler:innen sehen denselben
// Zug, wer dazukommt, steigt mittendrin ein, und nichts kann hängen bleiben. Verkehr hält vor dem Zug (vehicles.js:
// UMZUEGE), um stehende Fahrzeuge gehen die Leute herum. Die Fackeln sind ein einziges Points-Objekt (Flamme
// und Lichthof), von weitem als Lichterkette zu sehen; echtes Licht wirft nur eine, die eigene oder die nächste.
// Schnittstelle (ctx.braeuche.get('fackelumzug')): KISTE, t, zieht, kiste (gibt es noch Fackeln?), schluss() = Ende des
// Zugs, abstand(x, z) zur nächsten Figur; Ereignis quests.emit('fackelfeuer', { angezuendet }).
import * as THREE from 'three';
import { buildPerson, animateWalk, dressPerson } from '../person.js';
import { speechBubble } from '../schloss.js';
import { ITEMS } from '../carry.js';
import { mat, box, canvasTex } from '../bauteile.js';
import { P as KIGA } from '../kindergarten-site.js';
import { FEUER, ZUENDEN, Weg, abend, ringweg } from '../scheibenfeuer.js';
import { zeit } from '../zeit.js';
import { UMZUEGE } from '../vehicles.js';
import { backen, figurBacken } from './_figur-backen.js';
import { rng } from '../world.js';
import { umZeit } from '../uhrzeit.js';

export const KISTE = KIGA(40.5, 5);           // Fackelkiste auf dem Vorplatz, östlich vom Halleneck
const AUFSTELLEN = 172, ABMARSCH = 214, ANKUNFT = 488; // Sekunden wie abend(): 17:24, 17:30, alle stehen am Feuer 18:08
const KISTE_VON = -20, KISTE_BIS = 445;       // so lange gibt es Fackeln (bis 18:02)
const REIHE = 1.8, ENGER = 1.35;              // Abstand der Reihen im Zug und beim Aufstellen
const ABGEBRANNT = 1100;                      // 19:34

// Straßen- und Wegmitte von der Ecke Brückleweg/Kirchstraße bis zum Schibefüür-Platz
const ROUTE = [[-173, -69], [-205, -82], [-251, -109], [-281, -58], [-291, -43], [-308, -8], [-326, 37], [-310, 42.5], [-295, 49.8],
  [-297, 55], [-321, 92.5], [-333, 96], [-353, 112], [-365, 118], [-370.5, 125], [-405, 168], [-427.5, 205], [-443, 197.5], [-483.5, 172.6], [-487.5, 174.3]];
const KOPF = 37;                              // Zugspitze beim Aufstellen (Meter auf der Route), kurz vor der Halle
const FAHRBAHN = 330;                         // bis hier geht der Zug rechts auf der Straße, danach mitten auf dem Weg

const SAMMELN = ['Hesch dini Fackle scho? Dört an de Kischte git\'s eini.', 'Am halber sechsi goht\'s los!', 'Kalt isch\'s, aber schön.',
  'D Chinder sin scho ganz zappelig.', 'Isch de Punsch scho warm am Füür?', 'Früehner simmer mit em Leiterwage gange.', 'Nemme numme, s het gnueg Fackle!'];
const UNTERWEGS = ['Lueg z\'ruck, wie des lüüchtet!', 'Lauf nit so schnell, d Chleine chömme nit noch!', 'Riichsch s Wachs? So riicht de Winter.',
  'Hüt schlag i mini Schiibe bis an Rhii!', 'Heb si grad, sunscht tropft\'s uff d Händsche.', 'Vorne isch d Füürwehr, do cha nüt passiere.',
  'Hoffentlich isch s Holz trocke.', 'Bim Schibefüür isch s ganz Dorf binand.', 'Eine Punsch trink i, höchschtens zwei.', 'Schön, dass du au mitlaufsch!'];
const KINDER = ['Schibefüür! Schibefüür!', 'Fackle, Fackle, brenn schön hell, mir laufe durch d Nacht, un zwar ganz schnell!', 'Isch\'s no wiit?',
  'Mini Fackle isch die gröscht!', 'Winter, Winter, pack di Sack, s Füür macht dir de Garus, zack!', 'Darf i au emol vorne laufe?', 'I sieh s Füür scho! … Ah nei, des isch d Laterne.'];
const WEHR = ['Schön binander bliibe!', 'Abstand halte mit de Fackle!', 'Halt! Do chunnt de Umzug!', 'Hinte alles guet?', 'Autos warte, mir hen Vorrang!'];
const ANGEKOMMEN = ['So, stellt euch rings ume!', 'Drü … zwei … eis …', 'Alli e Schritt z\'ruck!', 'Jetz wird azündet!'];
const AM_FEUER = ['Oh, isch des schön!', 'Jetz wird\'s warm!', 'Lueg, wie d Funke flüüge!', 'De Winter isch vertriibe!', 'Jetz e Wurscht un e Punsch.', 'Bravo, s brennt!'];

// ---------- Fackel ----------
const HOLZ = new THREE.CylinderGeometry(0.018, 0.024, 0.62, 6).translate(0, 0.1, 0);
const WACHS = new THREE.CylinderGeometry(0.038, 0.03, 0.2, 7).translate(0, 0.47, 0);
const TELLER = new THREE.CylinderGeometry(0.075, 0.06, 0.014, 10).translate(0, 0.16, 0); // Tropfschutz
const SPITZE = 0.6;
const stab = mat(0x9a7a50), wachs = mat(0xb9762f), teller = mat(0xe8dfc6);
let fackelGeo = null; // Stab, Wachs und Tropfschutz als ein Mesh für alle Fackeln
function fackel() {
  if (!fackelGeo) { const g = new THREE.Group(); for (const [geo, m] of [[HOLZ, stab], [WACHS, wachs], [TELLER, teller]]) g.add(new THREE.Mesh(geo, m)); fackelGeo = backen(g); }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(fackelGeo.geometry, fackelGeo.material));
  return g;
}
let eigene = null; // Spitze der Fackel in der Hand der Spieler:in
ITEMS.fackel = { name: 'Brennende Fackel', icon: '🔥', hold: 'hand', build(g) {
  const f = fackel();
  f.position.set(0, 0.04, 0.03);
  f.rotation.x = 0.4; // der Arm ist nach vorn gestreckt, die Fackel steht gerade
  eigene = new THREE.Object3D();
  eigene.position.y = SPITZE;
  f.add(eigene);
  g.add(f);
} };

// Flammen und Lichthöfe aller Fackeln: je Fackel zwei Punkte
const VS = /* glsl */ `
attribute float gr, art, keim;
uniform float uScale;
varying float vArt, vKeim, vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  mv.xyz -= normalize(mv.xyz) * 0.12;
  float dist = max(-mv.z, 0.1);
  gl_Position = gr > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = clamp(gr * uScale / dist, art > 0.5 ? 8.0 : 2.5, 340.0);
  vA = (1.0 - smoothstep(520.0, 760.0, dist)) * smoothstep(0.3, 1.2, dist);
  vArt = art; vKeim = keim;
}`;
const FS = /* glsl */ `
uniform float uT, uHof;
varying float vArt, vKeim, vA;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float flacker = 0.85 + 0.15 * sin(uT * 11.0 + vKeim * 9.0) * sin(uT * 7.3 + vKeim * 4.0);
  if (vArt > 0.5) { // Lichthof
    float d = length(p);
    if (d > 1.0) discard;
    float a = exp(-d * d * 9.0) * 0.55 + 0.16 * (1.0 - d) * (1.0 - d);
    gl_FragColor = vec4(1.0, 0.5, 0.16, a * uHof * flacker * vA);
  } else {          // Flamme: Tropfen, der oben züngelt
    float t = (0.82 - p.y) / 1.66; // 0 unten … 1 Spitze
    if (t < 0.0 || t > 1.0) discard;
    t = min(1.0, t / (0.8 + 0.2 * flacker));
    float x = p.x + sin(uT * 9.0 + vKeim * 7.0 + t * 5.0) * 0.16 * t * t;
    float w = 1.05 * pow(t, 0.42) * (1.0 - t) * (1.0 - 0.25 * t) + 0.001;
    float k = 1.0 - abs(x) / w;
    if (k <= 0.0) discard;
    vec3 c = mix(vec3(1.0, 0.36, 0.05), vec3(1.0, 0.86, 0.45), smoothstep(0.1, 0.75, k * (1.15 - t)));
    gl_FragColor = vec4(c, smoothstep(0.0, 0.35, k) * 0.95 * vA);
  }
}`;
class Flammen {
  constructor(scene, n) {
    this.n = n;
    const pos = this.pos = new Float32Array(n * 6), gr = this.gr = new Float32Array(n * 2), art = new Float32Array(n * 2), keim = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { art[i] = 1; keim[i] = keim[n + i] = i * 1.37; } // erst die Lichthöfe, darüber die Flammen
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('gr', new THREE.BufferAttribute(gr, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('art', new THREE.BufferAttribute(art, 1));
    g.setAttribute('keim', new THREE.BufferAttribute(keim, 1));
    this.u = { uT: { value: 0 }, uScale: { value: 600 }, uHof: { value: 1 } };
    this.punkte = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.punkte.frustumCulled = false;
    this.punkte.renderOrder = 6;
    this.punkte.visible = false;
    scene.add(this.punkte);
  }
  set(i, x, y, z, an) { // an: 0 … 1 (Größe)
    const n = this.n;
    for (const k of [i, n + i]) { this.pos[k * 3] = x; this.pos[k * 3 + 1] = y + (k < n ? 0.12 : 0.16); this.pos[k * 3 + 2] = z; }
    this.gr[i] = 3.0 * an; this.gr[n + i] = 0.5 * an;
  }
  update(dt, renderer, camera, an) {
    this.punkte.visible = an;
    if (!an) return;
    this.u.uT.value = (this.u.uT.value + dt) % 1000;
    this.u.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.u.uHof.value = 0.35 + 0.65 * zeit.nacht;
    this.geo.attributes.position.needsUpdate = this.geo.attributes.gr.needsUpdate = true;
  }
}

// ---------- Figuren ----------
const MUETZEN = [0xb8262b, 0x2a5a8a, 0x2e7d4a, 0xd8a020, 0x6a3a7a, 0xe8e4d8, 0x30343c, 0xd86a8a];
const KUGEL = new THREE.SphereGeometry(0.07, 7, 5), WUERFEL = new THREE.BoxGeometry(1, 1, 1);
function teil(p, m, w, h, d, x, y, z, geo = WUERFEL) {
  const b = new THREE.Mesh(geo, m);
  if (geo === WUERFEL) b.scale.set(w, h, d);
  b.position.set(x, y, z);
  p.add(b);
  return b;
}
function figur(rand, art) {
  if (art === 'wehr') { // Einsatzjacke dunkelblau mit Reflexstreifen, gelber Helm
    const m = buildPerson(rand, 0x1c2540), streif = mat(0xe6e23c, { emissive: 0x4a4810 });
    dressPerson(m, 'helm');
    for (const y of [1.02, 1.36]) teil(m, streif, 0.615, 0.06, 0.365, 0, y, 0);
    for (const a of [m.armL, m.armR]) teil(a, streif, 0.19, 0.05, 0.19, 0, -0.5, 0);
    for (const l of [m.legL, m.legR]) { l.children[0].material.color.setHex(0x1a2036); teil(l, streif, 0.25, 0.05, 0.25, 0, -0.55, 0); }
    return figurBacken(m); // 21 Leute im Zug: je fünf Meshes statt zwölf und mehr
  }
  const m = buildPerson(rand), c = mat(MUETZEN[Math.floor(rand() * MUETZEN.length)]), s = mat(MUETZEN[Math.floor(rand() * MUETZEN.length)]);
  m.hair.visible = false;
  teil(m, c, 0.4, 0.16, 0.4, 0, 2.07, 0);                       // Wollmütze mit Umschlag und Bommel
  teil(m, s, 0.42, 0.07, 0.42, 0, 2.0, 0);
  teil(m, s, 0, 0, 0, 0, 2.2, 0, KUGEL);
  teil(m, s, 0.44, 0.13, 0.4, 0, 1.63, 0);                      // Schal
  if (art === 'kind') { m.head.scale.setScalar(1.2); m.scale.setScalar(0.62 + rand() * 0.12); }
  return figurBacken(m);
}

export default function (ctx) {
  const { scene, world, player, carry, quests, vehicles, camera, renderer, jahreszeit, scheibenfeuer: sf, feste } = ctx;
  const H = (x, z) => world.heightAt(x, z), r = rng(1788);
  const route = new Weg(ROUTE);
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);

  // Zugfolge: zwei von der Feuerwehr, neun Reihen Leute, am Schluss wieder Feuerwehr. Kinder gehen außen neben Großen.
  const leute = [], KIND = new Set([2, 5, 7, 10, 13, 15]);
  const plaetze = []; // Stehplätze am Straßenrand vor der Halle: Raster neben der Fahrbahn, frei von Hindernissen
  for (let w = 0; w < 4; w++) for (let u = 0; u < 7; u++) {
    const a = 2.6 - u * 1.65 + (w % 2) * 0.7 + (r() - 0.5) * 0.4, b = 3.9 + w * 1.3 + (r() - 0.5) * 0.3;
    const x = -200 + 0.927 * a + 0.375 * b, z = -80 + 0.375 * a - 0.927 * b;
    if (!world.collide(x, z, 0.45) && Math.hypot(x - KISTE[0], z - KISTE[1]) > 1.9) plaetze.push([x, z]);
  }
  // Herkunft: aus der Ortsmitte über den Brückleweg oder von Westen aus den Kellermatten, am Straßenrand
  const VON_OST = [[-136.7, -62.5], [-147.8, -65.3], [-172.2, -71.7], [-190, -79.3]];
  const VON_WEST = [[-266, -83.5], [-252, -107], [-247, -109.8], [-236, -103.6], [-207.5, -86.4]];
  const N = 21;
  for (let i = 0; i < N; i++) {
    const wehr = i < 2 || i === N - 1, kind = KIND.has(i), reihe = i === N - 1 ? 10 : i >> 1, seite = i === N - 1 ? 0 : i % 2 ? 1 : -1;
    const m = figur(r, wehr ? 'wehr' : kind ? 'kind' : ''), k = m.scale.x;
    m.visible = false;
    const f = fackel();
    f.position.set(0, -0.68, 0);
    f.rotation.x = 1.25; // Arm nach vorn, Fackel senkrecht
    m.armR.add(f);
    g.add(m);
    const platz = plaetze[(i * 5) % plaetze.length], her = new Weg([...(i % 3 ? VON_OST : VON_WEST), platz]);
    // Am Feuer: die ersten Reihen gehen am weitesten herum, abwechselnd über Süden und Norden; Kinder stehen vorn
    const winkel = seite === 0 ? 0.12 : seite * (0.3 + (10 - reihe) * 0.245), kreis = kind ? 9.4 : 12.2 + (reihe % 2) * 0.7;
    leute.push({ i, m, k, f, wehr, kind, reihe, seite, platz, her, da: -40 + ((i * 7) % N) * 7.5, tempo: 1.35 + r() * 0.2,
      weg: ringweg(ROUTE, kreis, winkel), heim: 1500 + ((i * 11) % N) * 55 + r() * 20, phase: r() * 6, x: 0, z: 0, ab: 0, face: 0, neu: true, an: 0 });
    // Reihen nebeneinander auf dem kürzeren Weg genauso schnell wie auf dem langen
    leute[i].start = KOPF - reihe * ENGER;
  }
  const flammen = new Flammen(scene, N + 1), EIGEN = N;
  const laengster = Math.max(...leute.map((p) => p.weg.len + p.reihe * REIHE));
  const V = (laengster - KOPF) / (ANKUNFT - ABMARSCH); // Tempo des Zugs, gut 2 m/s

  // Wer redet: feste Sprechblasen an ein paar Figuren (jede kostet eine Textur)
  const NAMEN = { 0: 'Kommandant:in', 2: 'Lina', 3: 'Hedwig', 6: 'Karl', 7: 'Emil', 9: 'Rosi', 13: 'Marie', 16: 'Bruno', 20: 'Feuerwehr' };
  for (const [i, name] of Object.entries(NAMEN)) {
    const p = leute[i];
    p.blase = speechBubble(p.m, name);
    p.blase.sprite.scale.multiplyScalar(1 / p.k);
    p.blase.sprite.position.y = 2.2 + 0.65 / p.k;
  }
  const redner = leute.filter((p) => p.blase);

  // Fackelkiste: Holzkiste mit Fackeln, dahinter jemand von der Feuerwehr
  const kisteG = new THREE.Group();
  kisteG.position.set(KISTE[0], H(...KISTE), KISTE[1]);
  kisteG.rotation.y = -0.457;
  {
    const holz = mat(0x9a7446);
    for (const s of [-1, 1]) { box(kisteG, 1.0, 0.42, 0.04, holz, 0, 0.27, s * 0.28); box(kisteG, 0.04, 0.42, 0.56, holz, s * 0.48, 0.27, 0); }
    box(kisteG, 1.0, 0.04, 0.56, holz, 0, 0.08, 0);
    for (let i = 0; i < 14; i++) {
      const f = fackel();
      f.position.set(-0.38 + (i % 7) * 0.127, 0.3, i < 7 ? -0.12 : 0.12);
      f.rotation.set((i % 3 - 1) * 0.12, 0, ((i * 5) % 7 - 3) * 0.05);
      kisteG.add(f);
    }
    const schild = canvasTex(256, 96, (c, w, h) => {
      c.fillStyle = '#f4efe0'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#b8262b'; c.textAlign = 'center'; c.font = 'bold 44px sans-serif'; c.fillText('FACKELN', w / 2, 46);
      c.fillStyle = '#333'; c.font = '24px sans-serif'; c.fillText('Abmarsch 17:30', w / 2, 80);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.27), new THREE.MeshLambertMaterial({ map: schild }));
    p.position.set(0, 0.27, 0.303);
    kisteG.add(p);
  }
  g.add(kisteG);
  const helfer = { m: figur(r, 'wehr'), weg: new Weg([KIGA(38.7, -14), KIGA(38.9, 1), KIGA(40.4, 4.0)]), blase: null };
  helfer.m.visible = false;
  helfer.blase = speechBubble(helfer.m, 'Sabine');
  g.add(helfer.m);

  // Schein der Fackeln auf dem Boden, je Figur eine weiche Scheibe
  const schein = new THREE.InstancedMesh(new THREE.CircleGeometry(2.1, 18).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c, w) => {
      const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#555'); gr.addColorStop(1, '#000');
      c.fillStyle = gr; c.fillRect(0, 0, w, w);
    }), color: 0xff7a28, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N + 1);
  schein.frustumCulled = false;
  schein.visible = false;
  scene.add(schein);
  const licht = new THREE.PointLight(0xff9a4a, 0, 15, 1.8); // immer in der Szene, damit sich die Zahl der Lichter nie ändert
  scene.add(licht);

  // ---------- Feste ----------
  const T1730 = 17.5, T1810 = 18 + 10 / 60;
  feste.melde({ id: 'fackelumzug', name: 'Fackelumzug', ruf: 'De Fackelumzug', jahreszeit: 'winter', von: 17, bis: 18.25, ort: { x: KISTE[0], z: KISTE[1], name: 'Halle Bamlach', ruf: 'Halle z Bamlach' },
    ansage: `Hüt Obe goht de Fackelumzug zum Schibefüür! ${umZeit(17)[0].toUpperCase()}${umZeit(17).slice(1)} trifft mer sich an de Halle, ${umZeit(T1730)} laufe mir los. Fackle git\'s bi de Füürwehr, d Chinder laufe vorne mit!` });
  feste.melde({ id: 'fasnachtsfeuer', name: 'Fasnachtsfeuer', ruf: 'S Schibefüür', jahreszeit: 'winter', von: T1810, bis: 24, ort: { x: FEUER[0], z: FEUER[1], name: 'Schibefüür-Platz' },
    ansage: `S Schibefüür wird azündet, ${umZeit(T1810)} uff em Schibefüür-Platz hinterm Grillplatz! Bis Mitternacht fliege d Schiibe ins Tal, un am Zelt git\'s Würscht un heiße Punsch!` });

  // ---------- Ablauf ----------
  let on = jahreszeit?.key === 'winter', T = abend(), Tvor = T, redeT = 2, gezaehlt = -1;
  const p1 = [0, 0], p2 = [0, 0], o3 = new THREE.Object3D(), v3 = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0), nah = [];
  const kisteOffen = () => on && T >= KISTE_VON && T < KISTE_BIS;
  const zieht = () => on && T >= ABMARSCH && T < ANKUNFT;
  const hatFackel = () => carry.has('fackel');

  // Stelle auf dem Weg, Ecken gerundet; Richtung nach p.dir
  function stelle(p, s) {
    p.weg.at(s - 1.3, p1); p.weg.at(s + 1.3, p2);
    const dx = p2[0] - p1[0], dz = p2[1] - p1[1], l = Math.hypot(dx, dz) || 1;
    p.dx = dx / l; p.dz = dz / l;
    p.nx = (p1[0] + p2[0]) / 2; p.nz = (p1[1] + p2[1]) / 2;
  }
  const spur = (p, s) => { // Meter rechts der Mitte
    const rechts = Math.min(1, Math.max(0, (FAHRBAHN - s) / 12)), ende = Math.min(1, Math.max(0, (route.len - s) / 6));
    return (rechts * 0.95 + p.seite * (0.62 - 0.07 * (1 - rechts))) * ende;
  };
  const strecke = (p) => Math.max(p.start, KOPF + (T - ABMARSCH) * V - p.reihe * REIHE);

  function bewege(p, dt, sprung) {
    const { m } = p;
    let da = true, blick = null;
    p.unterwegs = false;
    if (T < p.da || T > 3400) da = false;
    else if (T < AUFSTELLEN + p.reihe * 1.5) { // kommt her und wartet
      const s = (T - p.da) * p.tempo * 1.25;
      p.her.at(s, p1);
      p.nx = p1[0]; p.nz = p1[1];
      if (s >= p.her.len) blick = p.blickZu ??= [KISTE[0] + (r() - 0.5) * 4, KISTE[1] + (r() - 0.5) * 3];
    } else if (T < p.heim) {
      const s = strecke(p);
      if (s <= p.start) { // aufstellen
        stelle(p, p.start);
        const q = spur(p, p.start), zx = p.nx - p.dz * q, zz = p.nz + p.dx * q;
        const d = Math.hypot(zx - p.platz[0], zz - p.platz[1]), k = Math.min(1, ((T - AUFSTELLEN - p.reihe * 1.5) * 1.7) / (d || 1));
        p.nx = p.platz[0] + (zx - p.platz[0]) * k; p.nz = p.platz[1] + (zz - p.platz[1]) * k;
        if (k >= 1) blick = [p.nx + p.dx, p.nz + p.dz];
      } else if (s < p.weg.len + 1.3) { // stelle() mittelt über 2,6 m
        stelle(p, s);
        const q = spur(p, s) + ausweichen(p, spur(p, s), dt);
        p.nx -= p.dz * q; p.nz += p.dx * q;
        p.unterwegs = true;
      } else { p.weg.at(p.weg.len, p1); p.nx = p1[0]; p.nz = p1[1]; blick = FEUER; }
    } else { // heim: denselben Weg zurück, bis hinter den Grillplatz
      const s = p.weg.len - (T - p.heim) * 1.4;
      if (s < route.len - 75) da = false;
      else { stelle(p, s); const q = spur(p, s); p.nx -= p.dz * q; p.nz += p.dx * q; }
    }
    p.hier = da;
    // weit weg sieht man nur noch die Flammen
    m.visible = da && Math.hypot(p.nx - camera.position.x, p.nz - camera.position.z) < 230;
    if (!da) { p.neu = true; p.an = 0; return; }
    const dx = p.nx - p.x, dz = p.nz - p.z, weit = Math.hypot(dx, dz);
    p.x = p.nx; p.z = p.nz;
    const ziel = blick ? Math.atan2(blick[0] - p.x, blick[1] - p.z) : weit > 1e-4 ? Math.atan2(dx, dz) : p.face;
    if (p.neu || sprung) p.face = p.unterwegs ? Math.atan2(p.dx, p.dz) : ziel;
    else { const d = ziel - p.face; p.face += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 7); }
    const tempo = dt > 0 && !p.neu && !sprung ? Math.min(3, weit / dt) : 0;
    p.neu = false;
    p.y = H(p.x, p.z);
    // Fackel: brennt ab dem Ankommen an der Halle, am Feuer wird sie nach und nach hineingeworfen
    const wurf = T - (Math.min(ZUENDEN, sf.frueh ?? ZUENDEN) + 25 + p.i * 3.1);
    p.an = p.f.visible = wurf < 0;
    if (wurf >= 0 && wurf < 1.1) {
      const k = wurf / 1.1, c = Math.sin(p.face), e = Math.cos(p.face);
      flammen.set(p.i, p.x + (FEUER[0] - p.x) * k * 0.7 + c * 0.6, p.y + 2 + Math.sin(k * Math.PI) * 2.5, p.z + (FEUER[1] - p.z) * k * 0.7 + e * 0.6, 1);
    } else if (p.an) {
      const c = Math.sin(p.face) * p.k, e = Math.cos(p.face) * p.k; // rechte Hand vorn: lokal (0,4 | 1,96 | 0,64)
      flammen.set(p.i, p.x + 0.4 * e + 0.64 * c, p.y + 1.96 * p.k, p.z - 0.4 * c + 0.64 * e, 1);
    } else flammen.set(p.i, 0, 0, 0, 0);
    if (!m.visible) return;
    m.position.set(p.x, p.y, p.z);
    m.rotation.y = p.face;
    p.phase += dt * (tempo > 0.15 ? (2 + tempo * 3) / Math.sqrt(p.k) : 0);
    animateWalk(m, p.phase, tempo > 0.15 ? Math.min(0.6, 0.25 + tempo * 0.15) : 0);
    if (p.an) m.armR.rotation.x = -1.25;
    else if (wurf < 2) m.armR.rotation.x = -3.0 + Math.min(1, wurf / 0.45) * 2.3;
    else if (blick === FEUER) m.armL.rotation.x = m.armR.rotation.x = -0.5 + Math.sin(T * 0.7 + p.i) * 0.12;
  }

  // Um Fahrzeuge auf dem Weg seitlich herum: zusätzlicher Abstand von der Mitte, weich nachgeführt
  function ausweichen(p, q, dt) {
    let soll = 0;
    for (const v of nah) {
      const dx = v.x - p.nx, dz = v.z - p.nz, laengs = dx * p.dx + dz * p.dz, quer = -dx * p.dz + dz * p.dx;
      const c = Math.abs(Math.cos(v.heading) * p.dz + Math.sin(v.heading) * p.dx), hl = v.k.halfLen * c + v.k.halfW * (1 - c), hw = v.k.halfW * c + v.k.halfLen * (1 - c);
      if (Math.abs(laengs) > hl + 2.6 || Math.abs(quer - q) > hw + 0.75) continue;
      soll = quer + (quer > 0.3 ? -1 : 1) * (hw + 0.75 + (p.seite + 1) * 0.2) - q;
    }
    return (p.ab += (soll - p.ab) * Math.min(1, dt * 4));
  }

  // Verkehr: Wer auf den Zug zufährt, hält an und wartet, bis er vorbei ist; dahinter zuckelt man hinterher. Die
  // Leute des Zugs sind Stützpunkte für die Verkehrs-KI und den Bus (vehicles.js: UMZUEGE)
  const strasse = [];
  UMZUEGE.add(strasse);
  // Solange Leute am Feuer stehen (und schon, bevor sie kommen), drehen Traktoren und Räder auf den Feldwegen vorher um
  function sperre() {
    if (!on || T < 230 || T > 3100) return;
    for (const v of vehicles) {
      const n = v.npc;
      if (!n?.graph || n.update || v.remote) continue;
      const d = Math.hypot(v.x - FEUER[0], v.z - FEUER[1]);
      if (d < 40 || d > 75 || v.fx * (FEUER[0] - v.x) + v.fz * (FEUER[1] - v.z) < 0) continue;
      const pts = n.graph.roads[n.road].pts, ziel = pts[n.idx], zurueck = n.idx - n.dir;
      if (!pts[zurueck] || Math.hypot(ziel[0] - FEUER[0], ziel[1] - FEUER[1]) > d || Math.hypot(pts[zurueck][0] - FEUER[0], pts[zurueck][1] - FEUER[1]) < d) continue;
      n.dir = -n.dir;
      n.idx = zurueck;
    }
  }
  function verkehr() {
    sperre();
    const aktiv = on && T > AUFSTELLEN && T < ANKUNFT + 10;
    nah.length = strasse.length = 0;
    if (!aktiv) return;
    for (const p of leute) if (p.hier) { const q = (p.pt ||= [0, 0]); q[0] = p.x; q[1] = p.z; strasse.push(q); }
    for (const v of vehicles) { // Fahrzeuge in der Nähe: Die Leute gehen um sie herum (ausweichen)
      for (const p of leute) {
        if (!p.hier) continue;
        const dx = p.x - v.x, dz = p.z - v.z;
        if (dx * dx + dz * dz < 400) { nah.push(v); break; }
      }
    }
  }

  // ---------- Reden ----------
  const sag = (p, text) => { p.blase.say(text); p.redet = 4.5; };
  const wahl = (a) => a[Math.floor(Math.random() * a.length)];
  function reden(dt) {
    for (const p of redner) if (p.redet > 0 && ((p.redet -= dt) <= 0 || !p.hier)) { p.redet = 0; p.blase.sprite.visible = false; }
    if (helfer.redet > 0 && (helfer.redet -= dt) <= 0) helfer.blase.sprite.visible = false;
    if ((redeT -= dt) > 0) return;
    redeT = 3 + Math.random() * 3;
    const da = redner.filter((p) => p.hier && !(p.redet > 0) && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < 26);
    if (!da.length) return;
    const p = wahl(da);
    if (T < ABMARSCH) sag(p, p.wehr ? (T > AUFSTELLEN ? 'Uffstelle, mir laufe glii los! Immer zwei un zwei.' : wahl(['Fackle git\'s an de Kischte!', 'Vorsicht mit de Fackle bi de Chleine!'])) : wahl(p.kind ? KINDER : SAMMELN));
    else if (T < ANKUNFT) sag(p, wahl(p.wehr ? WEHR : p.kind ? KINDER : UNTERWEGS));
    else if (T < 640) sag(p, wahl(AM_FEUER));
  }

  // ---------- Fackel der Spieler:in ----------
  carry.spot({
    x: KISTE[0], z: KISTE[1], r: 2.6, when: () => kisteOffen() && !hatFackel(),
    hint: () => 'E: Fackel nehmen',
    act: () => {
      carry.add('fackel', T < ABMARSCH ? '🔥 Fackel genommen – um 17:30 Uhr zieht der Zug los' : '🔥 Fackel genommen – der Zug ist schon unterwegs, hinterher!');
      helfer.blase.say(T < ABMARSCH ? 'So, brennt! Schön grad hebe, gell.' : 'Schnell, si sin d Kellermatte abe! Die hesch glii iigholt.');
      helfer.redet = 5;
    },
  });
  carry.spot({
    x: FEUER[0], z: FEUER[1], r: 9, when: () => on && hatFackel(),
    hint: () => (sf.zuendbar ? 'E: Holzstoß anzünden' : sf.feuer > 0 && T < 2900 ? 'E: Fackel ins Feuer werfen'
      : 'Noch nicht anzünden – erst wenn der Fackelumzug da ist (18:10 Uhr)'),
    act: () => {
      const selbst = sf.zuendbar;
      if (!selbst && !(sf.feuer > 0)) return;
      carry.take('fackel');
      if (selbst) {
        sf.anzuenden();
        quests.toast('🔥 Du hältst die Fackel an den Holzstoß – er brennt!', 5);
        for (const p of redner.slice(0, 5)) sag(p, wahl(AM_FEUER));
      }
      for (let i = 0; i < 30; i++) sf.sparks.emit(player.pos.x + (FEUER[0] - player.pos.x) * 0.45, H(player.pos.x, player.pos.z) + 1.2, player.pos.z + (FEUER[1] - player.pos.z) * 0.45, 0, 2.5, 0, 2.5, 1.2);
      quests.emit('fackelfeuer', { angezuendet: selbst });
    },
  });

  function eigeneFackel(dt) {
    const hat = hatFackel();
    if (hat && (!on || T > ABGEBRANNT || T < KISTE_VON - 5)) { // auch nach dem Neuladen am nächsten Tag
      while (carry.take('fackel')) { /* alle */ }
      if (T > ABGEBRANNT) quests.toast('🕯️ Deine Fackel ist abgebrannt.');
    }
    const an = hat && carry.shown?.id === 'fackel' && carry.eating <= 0 && !player.car && player.mesh.visible && !!eigene;
    if (an) { eigene.getWorldPosition(v3); flammen.set(EIGEN, v3.x, v3.y, v3.z, 1); } else flammen.set(EIGEN, 0, 0, 0, 0);
    return an;
  }

  // Bodenschein und das eine echte Licht (eigene Fackel, sonst die nächste)
  function leuchten(dt, eigen) {
    const px = player.pos.x, pz = player.pos.z, nacht = zeit.nacht;
    let best = 18, bx = 0, by = 0, bz = 0, n = 0;
    const scheibe = (x, y, z) => {
      const e = 0.8;
      v3.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize();
      o3.quaternion.setFromUnitVectors(hoch, v3);
      o3.position.set(x, y + 0.12, z);
      o3.updateMatrix();
      schein.setMatrixAt(n++, o3.matrix);
    };
    if (nacht > 0.1) {
      for (const p of leute) {
        if (!p.hier || !p.an) continue;
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d < 90) scheibe(p.x + Math.sin(p.face) * 0.5, p.y, p.z + Math.cos(p.face) * 0.5);
        if (d < best) { best = d; bx = p.x + Math.sin(p.face) * 0.7; by = p.y + 2.2 * p.k; bz = p.z + Math.cos(p.face) * 0.7; }
      }
      if (eigen) {
        eigene.getWorldPosition(v3);
        best = 0; bx = v3.x; by = v3.y + 0.35; bz = v3.z;
        scheibe(v3.x, H(v3.x, v3.z), v3.z);
      }
    }
    schein.count = n;
    schein.visible = n > 0;
    if (n) { schein.instanceMatrix.needsUpdate = true; schein.material.opacity = 0.3 * nacht; }
    const t = performance.now() / 1000, soll = best < 18 ? (eigen ? 9 : 8) * nacht * (1 - best / 18) : 0;
    licht.userData.i = (licht.userData.i ?? 0) + (soll - (licht.userData.i ?? 0)) * Math.min(1, dt * 5);
    licht.intensity = licht.userData.i < 0.02 ? 0 : licht.userData.i * (0.92 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.04);
    if (soll > 0) licht.position.lerp(v3.set(bx, by, bz), licht.intensity < 0.5 ? 1 : Math.min(1, dt * 12));
  }

  function helferUpdate() { // kommt aus dem Durchgang neben der Halle, geht zum Schluss dorthin zurück
    const s = Math.min(helfer.weg.len, T < KISTE_BIS ? (T + 45) * 1.5 : helfer.weg.len - (T - KISTE_BIS) * 1.4), m = helfer.m;
    m.visible = s > 0 && T > -45 && T < KISTE_BIS + 60;
    kisteG.visible = T >= KISTE_VON - 5 && T < KISTE_BIS + 6;
    if (!m.visible) return;
    helfer.weg.at(s, p1);
    const geht = s < helfer.weg.len, zurueck = T > KISTE_BIS;
    helfer.weg.at(s + (zurueck ? -0.8 : 0.8), p2);
    m.position.set(p1[0], H(...p1), p1[1]);
    m.rotation.y = geht ? Math.atan2(p2[0] - p1[0], p2[1] - p1[1]) : Math.atan2(KISTE[0] - p1[0], KISTE[1] - p1[1]);
    animateWalk(m, s * 4, geht ? 0.5 : 0);
    if (!geht) m.armL.rotation.x = m.armR.rotation.x = -0.5;
  }

  const hindernis = (() => { // Kiste nur hart, solange sie da steht
    const [x, z] = KISTE;
    world.addObstacle([KIGA(40, 4.7), KIGA(41, 4.7), KIGA(41, 5.3), KIGA(40, 5.3)], 0.6);
    const i = world.heights.length - 1;
    return (an) => { world.heights[i] = an ? H(x, z) + 0.6 : -1e9; };
  })();
  hindernis(false);

  const api = {
    KISTE, V, route, leute,
    get t() { return T; },
    get zieht() { return zieht(); },
    get kiste() { return kisteOffen(); },
    abstand(x, z) { let d = Infinity; for (const p of leute) if (p.hier) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; },
    schluss() { const p = leute[N - 1]; return [p.x, p.z]; },
    update(dt) {
      T = abend();
      const sprung = Math.abs(T - Tvor) > 3, aktiv = on && T > -45 && T < 3400;
      Tvor = T;
      g.visible = aktiv;
      hindernis(on && kisteG.visible && aktiv);
      verkehr();
      if (!aktiv) for (const p of leute) { p.hier = false; p.neu = true; flammen.set(p.i, 0, 0, 0, 0); }
      else {
        for (const p of leute) { bewege(p, dt, sprung); if (!p.hier) flammen.set(p.i, 0, 0, 0, 0); }
        helferUpdate();
        reden(dt);
        // kurz vor dem Anzünden zählt die Feuerwehr herunter
        const c = T > ZUENDEN - 26 && T < ZUENDEN && sf.frueh == null ? Math.floor((T - ZUENDEN + 26) / 6.5) : -1;
        if (c !== gezaehlt && c >= 0) sag(leute[0], [ANGEKOMMEN[0], ANGEKOMMEN[2], ANGEKOMMEN[3], ANGEKOMMEN[1]][c]);
        gezaehlt = c;
      }
      const eigen = eigeneFackel(dt);
      flammen.update(dt, renderer, camera, eigen || (aktiv && T < ZUENDEN + 120));
      leuchten(dt, eigen);
    },
    setSeason(key) { on = key === 'winter'; },
  };
  return api;
}
