// Historischer Dorfbrunnen von Bamlach auf der Verkehrsinsel Belchenstraße / Im Rebgärtle / Alte Weinstraße, vor dem
// ehemaligen Gasthof „Blume“. Vorlagen: Street View (April 2022, drei Standpunkte – der Brunnen ist dort gerade
// österlich geschmückt), Lage und Maße aus den drei Bildern trianguliert, Luftbild.
// Fast quadratischer Trog aus verwittertem Kalkstein (2,1 × 2,8 m, knapp 1 m hoch) mit einem Steg quer durchs Becken;
// vor der Nordseite der Brunnenstock (2,4 m) mit Sockel, vertieften Feldern, Gesims und flacher Pyramide, aus einem Rohr
// auf der Beckenseite läuft Wasser. Zwei Gitterroste, Granitpflaster in Segmentbögen mit hellem Randstein, Oleander im
// Terrakottakübel (im Winter eingeräumt), Verkehrsschild „rechts vorbei“ mit Wegweiser zum Campingplatz.
// Den Schmuck (Ostern, Sommer, Herbst, Advent) hängt braeuche/osterbrunnen.js daran.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drape, canvasTex } from './bauteile.js';

// Lokal: Ursprung = Nordwestecke des Trogs, x nach ONO (Breite), z nach SSO (Länge), y = 0 am Fuß
export const BRUNNEN = { x: -125.5, z: -186.3, h: -0.2932, W: 2.1, L: 2.8, H: 0.98, steg: 1.35, stock: [1.28, -0.2], top: 2.38 };
const cs = Math.cos(BRUNNEN.h), sn = Math.sin(BRUNNEN.h);
export const B = (x, z) => [BRUNNEN.x + x * cs + z * sn, BRUNNEN.z - x * sn + z * cs];

// Zwischen den Mittellinien der drei Straßen ist alles asphaltiert (Luftbild); belchenstrasse.js malt das in die Bodentextur
export const BRUNNEN_PLATZ = [[-118.2, -187.9], [-120.5, -179.5], [-125.5, -176], [-128.8, -179.5], [-135.7, -183.9], [-131, -187.7], [-124.2, -189]];
export const LIFT = 0.24; // Pflaster knapp über den Fahrbahnen (die liegen bis 0,21 m über dem Gelände, world.js)
// Pflasterinsel (Weltkoordinaten)
export const BRUNNEN_INSEL = [[-121.4, -185.3], [-122.2, -186.6], [-123.3, -187.4], [-124.7, -187.8], [-126.2, -187.7], [-127.3, -187.2],
  [-128.0, -186.0], [-128.3, -184.4], [-128.0, -182.8], [-127.1, -181.5], [-125.7, -180.9], [-124.2, -181.1], [-122.7, -182.2], [-121.7, -183.7]];

const _c = new THREE.Color();
// Sammelt Teile mit Farbe je Ecke zu einem einzigen Mesh (auch für den Schmuck in braeuche/osterbrunnen.js)
export class Kit {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed();
    geo.deleteAttribute('uv');
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    geo.translate(x, y, z);
    _c.set(color);
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) _c.toArray(a, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(geo);
    return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  mesh(opts = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.parts), new THREE.MeshLambertMaterial({ vertexColors: true, ...opts }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// Verwitterter Stein: helle und dunkle Flecken, unten dunkler von der Nässe; 1 Textureinheit = 2 m
function steinTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#cbbb9c'; g.fillRect(0, 0, 256, 256);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const x = r() * 256, y = r() * 256, q = 10 + r() * 34, k = g.createRadialGradient(x, y, 0, x, y, q);
      const c = r() < 0.5 ? '225,218,200' : r() < 0.6 ? '140,118,86' : '116,112,88';
      k.addColorStop(0, `rgba(${c},0.30)`); k.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 70 : 235; g.fillStyle = `rgba(${v},${v},${v - 15},${0.08 + r() * 0.16})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  });
}
// Weltgroße UVs für Quader: 1 Einheit = 2 m, an allen Seiten
function steinBox(list, w, h, d, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  geo.translate(x, y, z);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    uv.setXY(i, (nx > 0.5 ? p.getZ(i) : p.getX(i)) / 2, (ny > 0.5 ? p.getZ(i) : p.getY(i)) / 2);
  }
  list.push(geo);
}

function schildTex(art) {
  return canvasTex(art === 'pfeil' ? 128 : 96, art === 'pfeil' ? 128 : 144, (g, w, h) => {
    g.fillStyle = '#1557b8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = '#fff';
    if (art === 'pfeil') { // Zeichen 222: rechts vorbei
      g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.stroke();
      g.lineWidth = 15; g.beginPath(); g.moveTo(36, 36); g.lineTo(84, 84); g.stroke();
      g.beginPath(); g.moveTo(94, 48); g.lineTo(94, 94); g.lineTo(48, 94); g.lineTo(60, 80); g.lineTo(80, 80); g.lineTo(80, 62); g.fill();
      return;
    }
    g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillRect(17, 14, 62, 84); g.fillStyle = '#1d1d1d';
    g.beginPath(); g.moveTo(48, 20); g.lineTo(72, 52); g.lineTo(24, 52); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(48, 36); g.lineTo(56, 52); g.lineTo(40, 52); g.fill();
    g.fillStyle = '#1d1d1d'; g.fillRect(23, 64, 44, 22); g.fillRect(67, 80, 8, 3);
    g.beginPath(); g.arc(44, 88, 5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(28, 68, 12, 8); g.fillRect(50, 68, 10, 16);
    g.lineWidth = 6; g.beginPath(); g.moveTo(24, 118); g.lineTo(68, 118); g.moveTo(56, 107); g.lineTo(70, 118); g.lineTo(56, 129); g.stroke();
  });
}

// Granit-Kleinpflaster in Segmentbögen, außen eine Reihe heller Randsteine
function pflaster(world) {
  const xs = BRUNNEN_INSEL.map((p) => p[0]), zs = BRUNNEN_INSEL.map((p) => p[1]);
  const m = drape(world, [Math.min(...xs) - 0.2, Math.min(...zs) - 0.2, Math.max(...xs) + 0.2, Math.max(...zs) + 0.2], 90, LIFT, (g, X, Z, ppm) => {
    let s = 11;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pfad = () => { g.beginPath(); BRUNNEN_INSEL.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
    g.save(); pfad(); g.clip();
    g.fillStyle = '#8f897f'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    const st = 0.105 * ppm, bogen = 1.3 * ppm;
    for (let bx = 0; bx < g.canvas.width + bogen; bx += bogen) for (let k = -10; k * st < g.canvas.height + bogen; k++) {
      const n = Math.round(bogen / st);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5, px = bx + t * bogen, py = k * st + t * t * 4 * 0.32 * ppm, v = 172 + r() * 28, d = r() < 0.08 ? 16 : 0;
        g.save(); g.translate(px, py); g.rotate(t * 1.6);
        g.fillStyle = `rgb(${v - d},${v - 3 - d},${v - 12 - d})`;
        g.fillRect(-st * 0.44, -st * 0.43, st * 0.86, st * 0.84);
        g.restore();
      }
    }
    pfad(); g.lineWidth = 0.3 * ppm; g.strokeStyle = '#8d8880'; g.stroke();
    g.lineWidth = 0.26 * ppm; g.strokeStyle = '#c9c5ba'; g.setLineDash([0.2 * ppm, 0.015 * ppm]); g.stroke();
    g.restore();
  });
  m.material.map.anisotropy = 8;
  m.material.userData.geraeumt = true; // im Winter wie die Straßen
  return m;
}

export function buildDorfbrunnen(scene, world) {
  const { W, L, H, steg, stock: [sx, sz], top, h } = BRUNNEN;
  const y0 = Math.max(...[[0, 0], [W, 0], [W, L], [0, L]].map(([x, z]) => world.heightAt(...B(x, z)))) + LIFT;
  const g = new THREE.Group();
  g.position.set(BRUNNEN.x, y0, BRUNNEN.z);
  g.rotation.y = h;
  const px = BRUNNEN_PLATZ.map((p) => p[0]), pz = BRUNNEN_PLATZ.map((p) => p[1]);
  const asphalt = drape(world, [Math.min(...px), Math.min(...pz), Math.max(...px), Math.max(...pz)], 8, 0.1, (c, X, Z) => {
    c.fillStyle = '#6b6e73'; c.beginPath(); BRUNNEN_PLATZ.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.fill();
  });
  asphalt.material.userData.geraeumt = true;
  scene.add(g, asphalt, pflaster(world));

  // ---------- Trog, Steg, Brunnenstock ----------
  const st = [], T = 0.2, U = 0.5; // Wandstärke; Wände reichen am Hang nach unten
  const wand = (w, d, x, z) => steinBox(st, w, H - 0.1 + U, d, x, (H - 0.1 - U) / 2, z);
  wand(T, L, T / 2, L / 2); wand(T, L, W - T / 2, L / 2);
  wand(W - 2 * T, T, W / 2, T / 2); wand(W - 2 * T, T, W / 2, L - T / 2);
  const o = 0.035, R = T + 0.05; // Randstein mit kleinem Überstand
  steinBox(st, R + o, 0.1, L + 2 * o, (R - o) / 2, H - 0.05, L / 2); steinBox(st, R + o, 0.1, L + 2 * o, W - (R - o) / 2, H - 0.05, L / 2);
  steinBox(st, W - 2 * R, 0.1, R + o, W / 2, H - 0.05, (R - o) / 2); steinBox(st, W - 2 * R, 0.1, R + o, W / 2, H - 0.05, L - (R - o) / 2);
  steinBox(st, W - 2 * T, 0.6, 0.18, W / 2, H - 0.35, steg);
  steinBox(st, W - 2 * T, 0.05, L - 2 * T, W / 2, 0.15, L / 2); // Beckenboden
  // Stock: Sockel, Schaft mit vertieften Feldern (Rahmenleisten), Gesims, flache Pyramide
  steinBox(st, 0.54, 0.6 + U, 0.54, sx, (0.6 - U) / 2, sz); steinBox(st, 0.49, 0.06, 0.49, sx, 0.63, sz);
  steinBox(st, 0.4, 1.35, 0.4, sx, 1.33, sz);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) steinBox(st, 0.07, 1.35, 0.07, sx + dx * 0.19, 1.33, sz + dz * 0.19);
  for (const y of [0.71, 1.96]) steinBox(st, 0.44, 0.1, 0.44, sx, y, sz);
  for (const [b, hh, y] of [[0.5, 0.06, 2.03], [0.56, 0.06, 2.09], [0.64, 0.12, 2.18]]) steinBox(st, b, hh, b, sx, y, sz);
  const pyr = new THREE.ConeGeometry(0.44, 0.14, 4).rotateY(Math.PI / 4).toNonIndexed();
  pyr.translate(sx, top - 0.07, sz);
  st.push(pyr);
  const stein = new THREE.Mesh(mergeGeometries(st), new THREE.MeshLambertMaterial({ map: steinTex() }));
  stein.material.map.wrapS = stein.material.map.wrapT = THREE.RepeatWrapping;
  stein.castShadow = stein.receiveShadow = true;
  g.add(stein);

  // ---------- Wasser, Rohr, Gitterroste, Oleander ----------
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T, L - 2 * T).rotateX(-Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0x3d5a55, specular: 0xbfd8e8, shininess: 80, transparent: true, opacity: 0.8 }));
  wasser.position.set(W / 2, H - 0.16, L / 2);
  wasser.material.userData.noSeason = true;
  g.add(wasser);
  const k = new Kit(), rost = 0x4a352c;
  k.add(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), 0x6e6248, sx, 1.33, sz + 0.41, Math.PI / 2);
  k.add(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8), 0x6e6248, sx, 1.295, sz + 0.62);
  const gitter = (x, z, w, d) => {
    const y = Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => world.heightAt(...B(x + (i * w) / 2, z + (j * d) / 2))))) - y0 + LIFT + 0.012;
    k.box(w, 0.015, d, 0x1a1614, x, y, z);
    const quer = w > d, n = Math.round((quer ? w : d) / 0.055);
    for (let i = 0; i <= n; i++) { const t = i / n - 0.5; k.box(quer ? 0.02 : w, 0.03, quer ? d : 0.02, rost, x + (quer ? t * w : 0), y + 0.012, z + (quer ? 0 : t * d)); }
  };
  gitter(0.55, -0.42, 0.85, 0.5); gitter(-0.45, 0.62, 0.5, 0.95);
  // Mast mit den Schildern nach Westen
  const mx = -1.2, mz = 1.3, my = world.heightAt(...B(mx, mz)) - y0 + LIFT;
  k.add(new THREE.CylinderGeometry(0.03, 0.03, 2.75, 8), 0x9aa0a4, mx, my + 1.37, mz);
  k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), 0x8d9296, mx - 0.045, my + 1.45, mz, 0, 0, Math.PI / 2);
  k.box(0.02, 0.63, 0.42, 0x8d9296, mx - 0.045, my + 2.12, mz);
  g.add(k.mesh());
  for (const [art, geo, y] of [['pfeil', new THREE.CircleGeometry(0.3, 28), 1.45], ['camping', new THREE.PlaneGeometry(0.42, 0.63), 2.12]]) {
    const m = new THREE.Mesh(geo.rotateY(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: schildTex(art) }));
    m.material.userData.noSeason = true;
    m.position.set(mx - 0.058, my + y, mz);
    g.add(m);
  }
  // Oleander: viele schmale Blätter an schräg nach außen stehenden Trieben
  const ox = 2.95, oz = -0.4, oy = world.heightAt(...B(ox, oz)) - y0 + LIFT, ol = new Kit();
  ol.add(new THREE.CylinderGeometry(0.3, 0.24, 0.46, 14), 0xa84f35, ox, oy + 0.27, oz);
  ol.add(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 14), 0xb2573b, ox, oy + 0.5, oz);
  ol.add(new THREE.CylinderGeometry(0.4, 0.36, 0.05, 14), 0x9c4830, ox, oy + 0.03, oz);
  let s = 23;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.28, n = 0.1 + r() * 0.95, len = 0.7 + r() * 0.6, dx = Math.sin(n) * Math.cos(a), dz = Math.sin(n) * Math.sin(a), dy = Math.cos(n);
    ol.add(new THREE.CylinderGeometry(0.007, 0.012, len, 3).translate(0, len / 2, 0), 0x6b5a3a, ox, oy + 0.5, oz, Math.acos(dy), Math.PI / 2 - a);
    for (let j = 0; j < 16; j++) {
      const t = len * (0.35 + 0.65 * (j / 15));
      ol.add(new THREE.ConeGeometry(0.022, 0.17, 3).translate(0, 0.085, 0), [0x6f8d48, 0x8aa35c, 0x567540, 0x7c9850][j % 4], ox + dx * t, oy + 0.5 + dy * t, oz + dz * t, n * 0.6 + 0.5 + r() * 0.6, r() * 6.28);
    }
  }
  const oleander = ol.mesh();
  oleander.material.userData.noSeason = true; // immergrün, kein Frühlingslaub
  g.add(oleander);

  // ---------- Kollision ----------
  world.addObstacle([B(0, 0), B(W, 0), B(W, L), B(0, L)], H);
  const quad = (x, z, q) => [B(x - q, z - q), B(x + q, z - q), B(x + q, z + q), B(x - q, z + q)];
  world.addObstacle(quad(sx, sz, 0.28), top);
  world.addObstacle(quad(mx, mz, 0.06), 2.7);
  world.addObstacle(quad(ox, oz, 0.32), 0.6);

  Object.assign(BRUNNEN, { group: g, y0, oleander });
  return g;
}
