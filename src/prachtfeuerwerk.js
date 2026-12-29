// Großes Feuerwerk fürs Lichterfest: wie feuerwerk.js, aber mit Drehbuch und verschiedenen Bildern – Kugeln, Ringe, Herzen,
// Palmen, goldene Weiden, Knattersterne und ein Finale. Das Drehbuch kommt aus einem Startwert (Spieltag und Nummer),
// damit alle Mitspieler:innen dasselbe Feuerwerk sehen.
import * as THREE from 'three';
import { Feuerwerk } from './feuerwerk.js';
import { audio, boom } from './hupe.js';
import { rng } from './world.js';

const FARBEN = [0xff3b30, 0xffc21a, 0x34e06a, 0x3f8cff, 0xff4fd0, 0xffffff, 0xff8a1f, 0x9a5cff, 0x2fe6e0].map((c) => new THREE.Color(c));
const GOLD = new THREE.Color(0xffa030), SILBER = new THREE.Color(0xfff2d8);
export const DAUER = 82; // Sekunden

let knall = null;
function knistern(v, spaet) {
  if (v < 0.03) return;
  const ac = audio();
  if (!knall) {
    knall = ac.createBuffer(1, ac.sampleRate * 1.6, ac.sampleRate);
    const d = knall.getChannelData(0);
    for (let k = 0; k < 170; k++) {
      const s = Math.floor(Math.random() * (d.length - 500)), a = 0.3 + Math.random() * 0.7;
      for (let i = 0; i < 380; i++) d[s + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 60);
    }
  }
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = knall; f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = 0.16 * v;
  s.connect(f).connect(g).connect(ac.destination);
  s.start(ac.currentTime + spaet);
}

export class Prachtfeuerwerk extends Feuerwerk {
  constructor(scene) {
    super(scene, 12000);
    this.points.material.blending = THREE.AdditiveBlending;
    this.plan = []; this.t = -1;
    this.blitz = 0;                        // Widerschein 0 … 1 mit Farbe
    this.blitzFarbe = new THREE.Color();
    this.wucht = new THREE.Vector3();
    // kurzer Lichtblitz beim Zerplatzen
    this.blitze = Array.from({ length: 6 }, () => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.points.material.map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.visible = false; m.renderOrder = 4; m.frustumCulled = false;
      scene.add(m);
      return m;
    });
    this.naechster = 0;
  }

  get laeuft() { return this.t >= 0; }
  // Sekunden der Vorstellung (0 … DAUER), −1 außerhalb
  get stand() { return this.t; }

  // ort: Abschussplatz { x, y, z }, quer: Einheitsvektor [x, z] der Front; ab: so viele Sekunden läuft es schon
  beginne(ort, quer, seed, ab = 0) {
    const r = rng(seed), plan = [], f = () => FARBEN[Math.floor(r() * FARBEN.length)];
    const los = (t, art, seite, h, farbe = f(), farbe2 = r() < 0.4 ? f() : farbe) => plan.push({ t, art, x: ort.x + quer[0] * seite, y: ort.y, z: ort.z + quer[1] * seite, h, farbe, farbe2, seite });
    // Auftakt: goldene Fächer von außen nach innen
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) los(0.4 + i * 1.1, 'komet', s * (52 - i * 9), 42 + i * 5, GOLD);
    los(8, 'kugel', 0, 100, SILBER, GOLD);
    // bunte Kugeln und Ringe
    for (let t = 10; t < 27; t += 0.75 + r() * 0.5) los(t, r() < 0.3 ? 'ring' : 'kugel', (r() - 0.5) * 100, 70 + r() * 40);
    // Palmen und Herzen
    for (let i = 0; i < 5; i++) { los(28 + i * 2.6, 'palme', (i % 2 ? 1 : -1) * (14 + r() * 32), 74 + r() * 18, i % 2 ? GOLD : f()); if (i % 2 === 0) los(29.3 + i * 2.6, 'herz', (r() - 0.5) * 44, 88, FARBEN[0], FARBEN[4]); }
    // Knattersterne
    for (let t = 42; t < 51; t += 1.0 + r() * 0.4) { los(t, 'knatter', (r() - 0.5) * 90, 66 + r() * 30, SILBER); if (r() < 0.5) los(t + 0.4, 'kugel', (r() - 0.5) * 90, 90 + r() * 20); }
    // goldene Weiden, ruhig
    for (let i = 0; i < 6; i++) los(52 + i * 1.9, 'weide', [0, -34, 34, -16, 18, 0][i], 92 + (i % 2) * 14, GOLD);
    // Finale
    for (let t = 65; t < 76; t += 0.3 + r() * 0.16) los(t, ['kugel', 'kugel', 'ring', 'knatter', 'komet'][Math.floor(r() * 5)], (r() - 0.5) * 120, 58 + r() * 60);
    for (const s of [-44, -22, 0, 22, 44]) los(76.5, 'weide', s, 104 - Math.abs(s) * 0.35, GOLD);
    this.plan = plan.sort((a, b) => a.t - b.t).filter((p) => p.t >= ab - 0.5);
    this.t = ab;
  }
  ende() { this.plan = []; this.t = -1; }

  steige(s) {
    if (s.art === 'komet') { // Goldschweif vom Boden, ohne Knall oben
      const vx = -Math.sign(s.seite || 1) * 7;
      for (let k = 0; k < 26; k++) {
        const v = Math.sqrt(2 * 9.81 * s.h) * (1 - k * 0.028);
        this.spawn({ x: s.x, y: s.y, z: s.z, vx: vx * (1 - k * 0.02) + (Math.random() - 0.5), vy: v, vz: (Math.random() - 0.5) * 1.2, life: 1.9 + Math.random() * 1.1, r: s.farbe.r, g: s.farbe.g, b: s.farbe.b, drag: 0.25, fall: 0.8 });
      }
      this.leuchte(s.farbe, 0.25);
      return;
    }
    const v = Math.sqrt(2 * 9.81 * s.h), vx = (Math.random() - 0.5) * 4, vz = (Math.random() - 0.5) * 4, life = v / 9.81;
    this.spawn({ x: s.x, y: s.y, z: s.z, vx, vy: v, vz, life, r: 1, g: 0.8, b: 0.5, rocket: s.farbe, bild: s });
    for (let k = 1; k < 9; k++) this.spawn({ x: s.x, y: s.y - k * 0.6, z: s.z, vx, vy: v * (1 - k * 0.008), vz, life: life * 0.8, r: 0.9, g: 0.35, b: 0.08, drag: 0, fall: 1 });
  }

  leuchte(farbe, wie) {
    this.blitzFarbe.lerp(farbe, this.blitz > 0.05 ? 0.6 : 1);
    this.blitz = Math.min(1, Math.max(this.blitz, wie));
  }

  burst(q, camera) {
    const s = q.bild;
    if (!s) return super.burst(q, camera);
    const { art } = s, c1 = s.farbe, c2 = s.farbe2;
    const funke = (vx, vy, vz, c, life, o) => this.spawn({ x: q.x, y: q.y, z: q.z, vx, vy, vz, life, r: c.r, g: c.g, b: c.b, ...o });
    // Bildebene der Ringe und Herzen: quer zur Blickrichtung
    this.wucht.set(camera.position.x - q.x, 0, camera.position.z - q.z).normalize();
    const rx = this.wucht.z, rz = -this.wucht.x;
    if (art === 'ring') {
      const kipp = 0.35 + Math.random() * 0.6, a0 = Math.random() * 6;
      for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2, u = Math.cos(a) * 62, w = Math.sin(a) * 62 * kipp, y = Math.sin(a) * 40 * Math.sin(a0); funke(rx * u + this.wucht.x * w, y, rz * u + this.wucht.z * w, c1, 2.4 + Math.random() * 0.4); }
      for (let k = 0; k < 50; k++) { const a = Math.random() * 6.28, b = Math.random() * 2 - 1, n = Math.sqrt(1 - b * b); funke(Math.cos(a) * n * 26, b * 26, Math.sin(a) * n * 26, c2, 1.8 + Math.random()); }
    } else if (art === 'herz') {
      for (let k = 0; k < 130; k++) {
        const a = (k / 130) * Math.PI * 2, u = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), n = 3.9 * (k % 3 ? 1 : 0.86);
        funke(rx * u * n, y * n + 4, rz * u * n, k % 3 ? c1 : c2, 3 + Math.random() * 0.3, { drag: 1.9, fall: 0.22 });
      }
    } else if (art === 'weide' || art === 'palme') {
      const arme = art === 'weide' ? 46 : 13, glied = art === 'weide' ? 9 : 16, tempo = art === 'weide' ? 34 : 40;
      for (let i = 0; i < arme; i++) {
        const a = i * 2.399, b = art === 'weide' ? 1 - 1.5 * (i / arme) : 0.25 + 0.5 * Math.random(), n = Math.sqrt(1 - b * b), dreh = 0.9 + Math.random() * 0.2;
        for (let k = 0; k < glied; k++) { // die langsameren Funken bilden den Schweif
          const v = tempo * dreh * (1 - k * (art === 'weide' ? 0.045 : 0.03)), f = 1 - k / (glied * 1.25);
          this.spawn({ x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * n * v, vy: b * v, vz: Math.sin(a) * n * v, life: (art === 'weide' ? 4.6 : 2.8) * (0.85 + 0.15 * f) + Math.random() * 0.5, r: c1.r * f, g: c1.g * f, b: c1.b * f, drag: 0.95, fall: art === 'weide' ? 0.5 : 0.75 });
        }
      }
    } else {
      const n = art === 'knatter' ? 190 : 160, spur = art === 'knatter' ? 1 : 3, tempo = art === 'knatter' ? 46 : 62 + Math.random() * 26;
      for (let k = 0; k < n; k++) {
        const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, m = Math.sqrt(1 - u * u), innen = k % 4 === 0, v = tempo * (innen ? 0.5 : 0.92 + Math.random() * 0.16);
        const c = innen ? c2 : c1, life = art === 'knatter' ? 1.2 + Math.random() * 1.9 : 2.2 + Math.random() * 1.1;
        for (let j = 0; j < spur; j++) { const w = v * (1 - j * 0.05); funke(m * Math.cos(a) * w, u * w, m * Math.sin(a) * w, c, life * (1 - j * 0.12)); } // kurze Striche statt Punkte
      }
    }
    const b = this.blitze[this.naechster++ % this.blitze.length];
    b.position.set(q.x, q.y, q.z); b.scale.setScalar(85); b.material.color.copy(c1); b.material.opacity = 0.75; b.visible = true;
    this.leuchte(c1, { weide: 0.8, palme: 0.65, herz: 0.6, ring: 0.55 }[art] ?? 0.75);
    const d = camera.position.distanceTo(this.wucht.set(q.x, q.y, q.z));
    boom(Math.min(1, 75 / (d + 25)) * (art === 'herz' || art === 'ring' ? 0.7 : 1), d / 340);
    if (art === 'knatter' || art === 'weide') knistern(Math.min(1, 90 / (d + 30)), d / 340 + 0.5);
  }

  update(dt, camera) {
    if (this.t >= 0) {
      this.t += dt;
      while (this.plan.length && this.plan[0].t <= this.t) this.steige(this.plan.shift());
      if (this.t > DAUER) this.ende();
    }
    this.blitz *= Math.exp(-dt * 2.4);
    for (const b of this.blitze) if (b.visible) { b.material.opacity *= Math.exp(-dt * 4.5); b.visible = b.material.opacity > 0.01; }
    if (this.blitz < 0.004) this.blitz = 0;
    super.update(dt, camera);
    this.points.material.size *= 2.1; // kräftigere Funken als beim Dorfziel
  }
}
