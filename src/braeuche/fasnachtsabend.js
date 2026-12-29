// Bamlacher Fasnacht, der Bunte Fasnachtsabend der Kolpingsfamilie in der Halle (nur im Winter; Saal: halle-innen.js).
// Fest im Kalender (feste.js): Einlass ab 19:30 Uhr, Beginn 20:11 Uhr. Ab dann läuft das Programm in Runden mit kurzer
// Pause bis zum Ende des Abends, wer später kommt, steigt beim laufenden Programmpunkt ein:
//   1. Die Gugge marschiert durch den Saal ein und spielt auf der Bühne (eigener Marsch, _gugge-musik.js)
//   2. „Die zwei Bohnesäck“: Bohni und Säckli hüpfen im Sack auf die Bühne, drei Zwiegespräche mit Pointe
//   3. „BNN – Bamlacher Neuschti Noochrichte“: Nachrichtenpult, Meldungen aus dem Dorf – mindestens eine über das, was
//      diese:r Spieler:in wirklich getan hat (Spielstand: Blitzer, betrunken gefahren, Schlitten, erledigte Aufgaben …)
//   4. Finale: dreifaches „Gääch – berguff“, Tusch, Räppliregen, alle schunkeln
// Sprüche und Meldungen werden je Runde neu gemischt (_fasnacht-texte.js). Tagsüber ist der Saal offen und bestuhlt,
// aber leer; am Eingang hängt das Plakat mit den Zeiten.
// Mitmachen (Aufgabe quests/fasnachtsabend.js): an einem freien Platz hinsetzen (E), dann E: klatschen (nach den
// Pointen, zum Applaus, zum Mitklatschen) und R: „Berguff!“ rufen, wenn von der Bühne „Gääch!“ kommt. Ein Programmpunkt
// zählt, wenn man von Anfang an dabei war und mindestens zweimal richtig mitgemacht hat. Bei der Gugge darf man
// auf die Bühne (Treppe vorne links) und an der Gast-Pauke mitspielen: E Pauke, R Becken im Takt – die Punkte gehen
// an die Bestenliste „gugge“. An der Theke gibt es Bier (E) und Fasnachtsküchle (R).
// Schnittstelle (ctx.braeuche.get('fasnachtsabend')): phase ('aus' | 'einlass' | 'programm'), punkt, sitzt, spielt,
// gesehen; Ereignisse quests.emit('fasnachtsabend-punkt', { id }) und quests.emit('gugge', { punkte, quote }).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from '../bauteile.js';
import { OUTFITS } from '../person.js';
import { HORNS, audio } from '../hupe.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';
import { ITEMS } from '../carry.js';
import { zeit, spieltag } from '../zeit.js';
import { ziffern } from '../uhrzeit.js';
import { P, A, FH, PORCH } from '../kindergarten-site.js';
import { HALLE_INNEN, SAAL, BUEHNE, THEKE, lit } from '../halle-innen.js';
import { Menge, Raeppli, Blasen, rng, zuschauer, guggemusiker, ansager, RAEPPLI } from './_fasnacht-figuren.js';
import { Gugge, stueck, tusch, TAKT, knoten } from './_gugge-musik.js';
import { sekundenSeit } from './fasnacht.js';
import { ZEIT, AUSRUF, SAECK, BELLGER, BELLGER_RUF, SACK_NAMEN, SACK_START, SACK_ENDE, BNN, BNN_START, BNN_WETTER, BNN_EIGEN, ANSAGE, PUBLIKUM, WIRT } from './_fasnacht-texte.js';

const STORE = 'bamla.fasnacht';
const GNADE = 12;                 // Sekunden, die man zu Beginn eines Programmpunkts noch zum Hinsetzen hat
const PAUSE = 36;
const TITEL = { gugge: 'Die Gugge', saeck: 'Die zwei Bohnesäck', bnn: 'BNN – Bamlacher Neuschti Noochrichte', finale: 'Finale', pause: 'Pause' };
const mod24 = (h) => ((h % 24) + 24) % 24;

// ---------- Belohnungen und Theke ----------
OUTFITS.raeppli = { name: 'Räppli im Haar', build(g) {
  // bunte Papierschnipsel im Haar und auf den Schultern, eine Luftschlange um den Hals (keine Kappe: die gehört zum Karneval)
  const teil = (w, h, d, x, y, z, c, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c }));
    m.position.set(x, y, z); m.rotation.z = rz;
    g.add(m);
  };
  const HAAR = [[-0.12, -0.1], [0.1, -0.13], [0.02, 0.02], [-0.06, 0.12], [0.13, 0.08], [-0.14, 0.03], [0.06, -0.03]];
  HAAR.forEach(([x, z], i) => teil(0.07, 0.03, 0.07, x, 2.125, z, RAEPPLI[i % RAEPPLI.length]));
  const SCHULTER = [[-0.24, 0.06], [-0.18, -0.1], [0.2, 0.1], [0.26, -0.04], [0.14, -0.12]];
  SCHULTER.forEach(([x, z], i) => teil(0.07, 0.03, 0.07, x, 1.645, z, RAEPPLI[(i + 3) % RAEPPLI.length]));
  teil(0.5, 0.04, 0.42, 0, 1.64, 0, 0xff70b0); teil(0.05, 0.34, 0.03, 0.14, 1.46, 0.19, 0xff70b0, 0.25); teil(0.05, 0.22, 0.03, -0.1, 1.52, 0.19, 0x2f8fe8, -0.3);
} };
OUTFIT_FROM.raeppli = { quest: 'fasnachtsabend' };
HORNS.tusch = { name: 'Gugge-Tusch', play(t, v) { // Tä-tä-tääää: drei Bläserakkorde, der letzte lang
  const ac = audio(), out = ac.createGain();
  out.gain.value = 0.4 * v;
  out.connect(ac.destination);
  [[0, 0.16], [0.2, 0.16], [0.4, 0.7]].forEach(([dt, d]) => [233.1, 293.7, 349.2, 466.2].forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (i - 1.5) * 14;
    lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.16, t + dt + 0.02); g.gain.setValueAtTime(0.14, t + dt + d); g.gain.linearRampToValueAtTime(0, t + dt + d + 0.06);
    o.connect(lp).connect(g).connect(out);
    o.start(t + dt); o.stop(t + dt + d + 0.1);
  }));
  setTimeout(() => out.disconnect(), 2500);
} };
HORN_FROM.tusch = { quest: 'fasnachtsabend' };
ITEMS.kuechle = { name: 'Fasnachtsküchle', icon: '🍩', hold: 'hand', eat: 'essen', build(g) {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const k = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.13), lam(0xc98a3a));
  k.rotation.y = 0.78;
  const z = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.1), lam(0xf8f6ee)); // Puderzucker
  z.position.y = 0.022; z.rotation.y = 0.78;
  g.add(k, z);
} };

export default function (ctx) {
  const { scene, world, carry, quests, player, feste, cam } = ctx;
  const H = HALLE_INNEN, S = SAAL, B = BUEHNE;
  if (!H.gebaut) return {}; // ohne Saal kein Abend
  const U = [Math.cos(A), Math.sin(A)], V = [-Math.sin(A), Math.cos(A)];
  const blick = (du, dv) => Math.atan2(du * U[0] + dv * V[0], du * U[1] + dv * V[1]); // Drehung für eine Richtung im Saal
  const ZUR_BUEHNE = blick(0, -1), ZUM_SAAL = blick(0, 1);
  const mitte = P((S.u0 + S.u1) / 2, (S.v0 + S.v1) / 2);
  // Der Saal ist ein Innenraum: Kamera bleibt unter dem Dach, nachts bleibt es drinnen hell (main.js: innenraeume)
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // was die BNN über die Spieler:in wissen: eigene Merkliste, gefüllt aus Ereignissen im Spiel
  let merk = {};
  try { merk = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* leer */ }
  const merke = (k, v) => { merk[k] = v; try { localStorage.setItem(STORE, JSON.stringify(merk)); } catch { /* privater Modus */ } };
  quests.on('geblitzt', ({ kmh }) => { if (kmh > (merk.blitz || 0)) merke('blitz', kmh); });
  quests.on('scheibe', ({ weit }) => { if (weit > (merk.scheibe || 0)) merke('scheibe', weit); });
  quests.on('waggis', ({ an }) => { if (an) merke('waggis', spieltag()); });
  const ansehen0 = quests.addAnsehen.bind(quests);
  quests.addAnsehen = (n, grund) => { // die Gründe stehen nirgends im Spielstand – hier mitlesen
    if (/betrunken/i.test(grund || '')) merke('bsoffe', (merk.bsoffe || 0) + 1);
    if (/Schlitten geklaut/.test(grund || '')) merke('schlitten', (merk.schlitten || 0) + 1);
    return ansehen0(n, grund);
  };
  const eigen = () => ({ name: ctx.multiplayer?.name || 'öbber us em Publikum', done: (id) => quests.isDone(id), n: quests.doneCount(), ansehen: quests.state.ansehen,
    geld: carry.money, cheat: quests.state.cheat || 0, blitz: merk.blitz || 0, bsoffe: merk.bsoffe || 0, schlitten: merk.schlitten || 0, scheibe: merk.scheibe || 0, waggis: merk.waggis === spieltag() });

  // ---------- Bestuhlung und Schmuck (den ganzen Winter) ----------
  const g = new THREE.Group(); // im Saal: x = u, z = v, y = Höhe über dem Boden
  g.position.copy(H.g.position);
  g.rotation.copy(H.g.rotation);
  scene.add(g);
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const REIHEN = [28.6, 30.9, 33.2], TISCHE = [-8.3, -6.1];
  const sitze = [], hindernisse = [];
  {
    const holz = [], stahl = [];
    for (const u of REIHEN) {
      for (const v of TISCHE) {
        holz.push(new THREE.BoxGeometry(0.5, 0.04, 2.18).translate(u, 0.76, v));
        for (const s of [-1, 1]) {
          holz.push(new THREE.BoxGeometry(0.25, 0.04, 2.18).translate(u + s * 0.62, 0.46, v));
          for (const e of [-0.85, 0.85]) { stahl.push(new THREE.BoxGeometry(0.04, 0.74, 0.04).translate(u + s * 0.2, 0.37, v + e)); stahl.push(new THREE.BoxGeometry(0.2, 0.44, 0.04).translate(u + s * 0.62, 0.22, v + e)); }
          for (const o of [-0.72, 0, 0.72]) sitze.push({ u: u + s * 0.62, v: v + o, frei: v + o > -5.6 });
        }
      }
      const ring = [P(u - 0.3, TISCHE[0] - 1.12), P(u + 0.3, TISCHE[0] - 1.12), P(u + 0.3, TISCHE[1] + 1.12), P(u - 0.3, TISCHE[1] + 1.12)];
      world.addObstacle(ring, FH + 0.82 - Math.max(...ring.map(([x, z]) => world.heightAt(x, z))));
      hindernisse.push({ i: world.heights.length - 1, h: world.heights[world.heights.length - 1] });
    }
    add(mergeGeometries(holz), lit(0xc9a46a), 0, 0, 0);
    add(mergeGeometries(stahl), lit(0x4a4d52), 0, 0, 0);
    // Krüge und Gläser auf den Tischen
    const glas = [], rr = rng(77);
    for (const u of REIHEN) for (const v of TISCHE) for (let i = 0; i < 5; i++) glas.push(new THREE.BoxGeometry(0.07, 0.14, 0.07).translate(u + (rr() - 0.5) * 0.3, 0.85, v + (rr() - 0.5) * 1.9));
    add(mergeGeometries(glas), lit(0xe9c86a), 0, 0, 0);
  }
  const sr = rng(2011);
  for (let n = 0; n < 4;) { const s = sitze[Math.floor(sr() * sitze.length)]; if (!s.frei) { s.frei = true; n++; } } // dazu vier freie Plätze mittendrin
  for (const s of sitze) [s.x, s.z] = P(s.u, s.v);

  // Girlanden, Wimpel und Luftschlangen unter den Bindern, Luftballons am Portal (ein Mesh, leuchtet selbst)
  {
    const geos = [], farbe = new THREE.Color(), BUNT = [0xe8301e, 0xffd21a, 0x2f8fe8, 0x3ab84a, 0xff70b0, 0xff9a24, 0x9e6be0], dr = rng(411);
    const faerb = (geo, hex) => { farbe.setHex(hex); const gg = geo.index ? geo.toNonIndexed() : geo, n = gg.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([farbe.r, farbe.g, farbe.b], i * 3); gg.setAttribute('color', new THREE.BufferAttribute(c, 3)); gg.deleteAttribute('uv'); gg.deleteAttribute('normal'); return gg; };
    const kette = (a, b, sag, n, wimpel) => { // von a nach b ([u, y, v]) durchhängend
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, c = BUNT[i % BUNT.length];
        if (wimpel) { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.32, 0], 3)); geos.push(faerb(w.rotateY(Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2).translate(x, y, z), c)); }
        else geos.push(faerb(new THREE.BoxGeometry(0.16, 0.1, 0.16).rotateY(i).translate(x, y, z), c));
      }
    };
    for (const v of [-10.6, -8.4, -6.2, -4.2]) kette([S.u0 + 0.1, 5.2, v], [S.u1 - 0.1, 5.2, v], 0.7, 34, v !== -8.4 && v !== -4.2);
    kette([S.u0 + 0.1, 5.0, -11.2], [S.u1 - 0.1, 5.0, -3.6], 0.9, 40, false);
    kette([S.u1 - 0.1, 5.0, -11.2], [S.u0 + 0.1, 5.0, -3.6], 0.9, 40, false);
    for (let i = 0; i < 46; i++) { const l = 0.5 + dr() * 1.1; geos.push(faerb(new THREE.BoxGeometry(0.035, l, 0.035).rotateZ((dr() - 0.5) * 0.3).translate(S.u0 + 0.6 + dr() * (S.u1 - S.u0 - 1.2), 5.45 - l / 2, -11 + dr() * 7.4), BUNT[i % BUNT.length])); }
    for (const [u, v] of [[B.u0 - 0.5, B.v + 0.15], [B.u1 + 0.5, B.v + 0.15]]) for (let i = 0; i < 7; i++) geos.push(faerb(new THREE.SphereGeometry(0.2, 8, 6).translate(u + (dr() - 0.5) * 0.6, 3.5 + dr() * 0.9, v + dr() * 0.25), BUNT[i % BUNT.length]));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    add(mergeGeometries(geos), m, 0, 0, 0);
  }
  // Prospekt hinter der Bühne: Narrensonne, Bohnen, Schriftzug
  const prospekt = canvasTex(1024, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a2f7a'); gr.addColorStop(1, '#7a2a6a');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const pr = rng(5);
    for (let i = 0; i < 260; i++) { c.fillStyle = ['#e8301e', '#ffd21a', '#2f8fe8', '#3ab84a', '#ff70b0', '#ffffff'][i % 6]; c.fillRect(pr() * w, pr() * h, 7, 7); }
    c.fillStyle = '#ffd21a'; c.beginPath(); c.arc(w / 2, h * 0.52, 120, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 16; i++) { c.save(); c.translate(w / 2, h * 0.52); c.rotate((i / 16) * Math.PI * 2); c.fillRect(-9, 132, 18, 52); c.restore(); }
    c.fillStyle = '#b3261e'; c.beginPath(); c.arc(w / 2, h * 0.56, 62, 0.15, Math.PI - 0.15); c.fill();            // Grinsen
    c.fillStyle = '#1d1d1d'; for (const x of [-42, 42]) { c.beginPath(); c.arc(w / 2 + x, h * 0.46, 13, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#e2705a'; c.beginPath(); c.ellipse(w / 2, h * 0.53, 20, 34, 0, 0, Math.PI * 2); c.fill();       // Nase
    for (const [x, y, ro] of [[150, 330, 0.5], [860, 300, -0.6], [240, 150, -0.3], [790, 160, 0.4]]) { c.save(); c.translate(x, y); c.rotate(ro); c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(0, 0, 44, 66, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#2a2f7a'; c.lineWidth = 7; c.beginPath(); c.arc(-30, -6, 26, -0.6, 0.9); c.stroke(); c.restore(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 76px Georgia, serif'; c.fillText('GÄÄCH – BERGUFF', w / 2, 96);
    c.font = 'bold 38px Georgia, serif'; c.fillText('Bunter Fasnachtsabend · Kolpingsfamilie Bamlach', w / 2, h - 34);
  });
  add(new THREE.PlaneGeometry(7.6, 3.6), lit(0xffffff, 'buehne', { map: prospekt }), (B.u0 + B.u1) / 2, B.h + 1.95, S.v0 + 0.12);
  // Plakat am Eingang (links neben der Glastür) mit den Zeiten
  const plakat = add(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshLambertMaterial({ map: canvasTex(256, 352, (c, w, h) => {
    c.fillStyle = '#ffd21a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b3261e'; c.fillRect(0, 0, w, 74); c.fillRect(0, h - 34, w, 34);
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = 'bold 30px Georgia, serif'; c.fillText('Bunter', w / 2, 32); c.fillText('Fasnachtsabend', w / 2, 64);
    c.fillStyle = '#1d2633'; c.font = 'bold 21px sans-serif'; c.fillText('der Kolpingsfamilie', w / 2, 108);
    c.font = '20px sans-serif'; ['Gugge', 'Die zwei Bohnesäck', 'BNN – Bamlacher', 'Neuschti Noochrichte'].forEach((t, i) => c.fillText(t, w / 2, 146 + i * 27));
    c.font = 'bold 26px sans-serif'; c.fillText(`Hüt z Obe ${ziffern(ZEIT.beginn).replace(':', '.')} Uhr`, w / 2, 268);
    c.font = '19px sans-serif'; c.fillText(`Einlass ${ziffern(ZEIT.einlass).replace(':', '.')} Uhr · in de Halle`, w / 2, 298);
    c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.fillText('Gääch berguff!', w / 2, h - 11);
  }) }), 32.55, 1.45, PORCH.vDoor + 0.09);
  plakat.material.userData.noSeason = true;

  // ---------- Requisiten auf der Bühne ----------
  const bm = (c, o) => lit(c, 'buehne', o);
  // Gast-Pauke mit Becken (links vorn, neben der Treppe)
  const PAUKE = { u: 28.45, v: -13.6 };
  const pauke = new THREE.Group();
  pauke.position.set(PAUKE.u, B.h, PAUKE.v + 0.55);
  add(new THREE.CylinderGeometry(0.36, 0.3, 0.42, 14), bm(0xb3261e), -0.15, 0.95, 0, pauke);
  const fell = add(new THREE.CylinderGeometry(0.37, 0.37, 0.03, 14), bm(0xf4f1e6), -0.15, 1.17, 0, pauke);
  for (const [x, z] of [[-0.4, 0.2], [0.1, 0.2], [-0.15, -0.25]]) add(new THREE.BoxGeometry(0.04, 0.76, 0.04), bm(0x4a4d52), x, 0.38, z, pauke);
  add(new THREE.BoxGeometry(0.03, 1.3, 0.03), bm(0x4a4d52), 0.42, 0.65, 0.05, pauke);
  const becken = add(new THREE.CylinderGeometry(0.24, 0.24, 0.015, 14), bm(0xd8b040), 0.42, 1.32, 0.05, pauke);
  g.add(pauke);
  // Nachrichtenpult der BNN mit Bildwand
  const studio = new THREE.Group();
  studio.position.set((B.u0 + B.u1) / 2, B.h, -13.25);
  add(new THREE.BoxGeometry(2.0, 0.95, 0.6), bm(0x1f3f7a), 0, 0.475, 0, studio);
  add(new THREE.BoxGeometry(2.1, 0.05, 0.7), bm(0xe8e8ee), 0, 0.97, 0, studio);
  add(new THREE.PlaneGeometry(1.9, 0.7), bm(0xffffff, { map: canvasTex(512, 192, (c, w, h) => {
    c.fillStyle = '#1f3f7a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd21a'; c.font = 'bold 110px Georgia, serif'; c.textAlign = 'center'; c.fillText('BNN', w / 2, 108);
    c.fillStyle = '#fff'; c.font = 'bold 27px sans-serif'; c.fillText('Bamlacher Neuschti Noochrichte', w / 2, 160);
  }) }), 0, 0.5, 0.305, studio);
  const bild = document.createElement('canvas');
  bild.width = 512; bild.height = 320;
  const bildTex = new THREE.CanvasTexture(bild);
  bildTex.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.BoxGeometry(2.3, 1.5, 0.08), bm(0x22252c), 2.1, 2.05, -0.7, studio);
  add(new THREE.PlaneGeometry(2.14, 1.34), bm(0xffffff, { map: bildTex }), 2.1, 2.05, -0.65, studio);
  add(new THREE.BoxGeometry(0.08, 1.3, 0.08), bm(0x22252c), 2.1, 0.65, -0.7, studio);
  let bildJetzt; // undefined: noch nichts gezeichnet
  const zeigBild = (b) => {
    if (b === bildJetzt) return;
    bildJetzt = b;
    const c = bild.getContext('2d');
    c.fillStyle = '#1f3f7a'; c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#ffd21a'; c.fillRect(0, 250, 512, 70);
    c.textAlign = 'center';
    if (b) { c.font = '150px sans-serif'; c.fillStyle = '#fff'; c.fillText(b[0], 256, 180); c.fillStyle = '#1d2633'; c.font = `bold ${b[1].length > 20 ? 30 : 38}px sans-serif`; c.fillText(b[1], 256, 298); }
    else { c.fillStyle = '#ffd21a'; c.font = 'bold 150px Georgia, serif'; c.fillText('BNN', 256, 190); c.fillStyle = '#1d2633'; c.font = 'bold 30px sans-serif'; c.fillText('Alles wohr, s Meischt erfunde', 256, 296); }
    bildTex.needsUpdate = true;
  };
  zeigBild(null);
  g.add(studio);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });

  // ---------- Leute: Publikum, Wirt:in, Ansager:in, Gugge, Bohnesäck, Sprecher:in ----------
  const saal = new Menge(scene, 900, 0.5), buehne = new Menge(scene, 700, 0.6);
  const blasen = new Blasen(scene, 5, 3.9), raeppli = new Raeppli(scene, 900);
  const pr = rng(811);
  const publikum = sitze.filter((s) => !s.frei).map((s) => { const p = saal.add(zuschauer(pr, pr() < 0.12, true), s.x, FH, s.z, ZUR_BUEHNE + (pr() - 0.5) * 0.3); p.sit = true; if (p.s < 0.9) p.y = FH + 0.2; saal.set(p); return { p, s, ph: pr() * 6, t: 0 }; });
  const wirt = saal.add({ s: 1, teile: zuschauer(pr, false, true).teile.filter((t) => !t[9]).concat([['body', 0.5, 0.7, 0.02, 0, 1.05, 0.18, 0xf4f4f0]]) }, ...(([x, z]) => [x, FH, z])(P(36.22, -8.4)), blick(-1, 0));
  const ans = buehne.add(ansager(pr), 0, 0, 0, ZUM_SAAL);
  const ARTEN = ['trompete', 'trompete', 'posaune', 'trommel', 'trommel', 'pauke', 'sousaphon', 'becken'];
  const PLATZ = [[29.3, -13.1], [30.6, -13.1], [32.7, -13.1], [34.0, -13.1], [29.6, -14.05], [31.0, -14.05], [32.4, -14.05], [33.8, -14.05]];
  const band = [{ p: buehne.add(guggemusiker(pr, 'major', 0), 0, 0, 0, ZUM_SAAL), art: 'major', platz: [31.65, -12.75] },
    ...ARTEN.map((art, i) => ({ p: buehne.add(guggemusiker(pr, art, i + 1), 0, 0, 0, ZUM_SAAL), art, platz: PLATZ[i] }))];
  const sack = (hemd, haar) => ({ s: 1, teile: [
    ['body', 0.6, 0.75, 0.35, 0, 1.25, 0, hemd], ['head', 0.36, 0.36, 0.36, 0, 0, 0, 0xe0b48c], ['armL', 0.18, 0.7, 0.18, 0, -0.35, 0, hemd], ['armR', 0.18, 0.7, 0.18, 0, -0.35, 0, hemd],
    ['body', 0.66, 1.3, 0.48, 0, 0.66, 0, 0xb48a56], ['body', 0.7, 0.1, 0.52, 0, 1.33, 0, 0x9c7646], ['body', 0.68, 0.03, 0.5, 0, 1.24, 0, 0xe8d8b0],   // Jutesack mit Kordel
    ['body', 0.3, 0.4, 0.012, 0, 0.72, 0.245, 0x9a2a22], ['body', 0.12, 0.16, 0.014, -0.05, 0.78, 0.25, 0xb48a56], ['body', 0.42, 0.05, 0.012, 0, 1.06, 0.245, 0x9a2a22], // Bohnen-Stempel
    ['head', 0.38, 0.1, 0.38, 0, 0.21, 0, haar],                                                                                                             // Haare, keine Mütze
  ] });
  const saecke = [buehne.add(sack(0x3a7a4a, 0x5a3a1e)), buehne.add(sack(0xb04a2a, 0x2a2a2e))];
  const SACK_ORT = [[30.55, -13.0], [32.75, -13.0]];
  const sprecher = buehne.add({ s: 1, teile: [
    ['body', 0.6, 0.75, 0.35, 0, 1.25, 0, 0x2b2f3a], ['head', 0.36, 0.36, 0.36, 0, 0, 0, 0xd9a882], ['head', 0.38, 0.12, 0.38, 0, 0.22, 0, 0x6b3a1a],
    ['armL', 0.18, 0.7, 0.18, 0, -0.35, 0, 0x2b2f3a], ['armR', 0.18, 0.7, 0.18, 0, -0.35, 0, 0x2b2f3a], ['legL', 0.24, 0.85, 0.24, 0, -0.425, 0, 0x23262f], ['legR', 0.24, 0.85, 0.24, 0, -0.425, 0, 0x23262f],
    ['body', 0.2, 0.5, 0.02, 0, 1.36, 0.18, 0xf2f2f0], ['body', 0.07, 0.4, 0.025, 0, 1.33, 0.19, 0xffd21a], ['head', 0.3, 0.07, 0.03, 0, 0.03, 0.19, 0x1a1a1a], // Hemd, gelbe Krawatte, Brille
    ['armR', 0.16, 0.02, 0.22, 0, -0.72, 0.1, 0xf4f4f0],                                                                                                        // Blatt
  ] });
  const setz = (p, u, v, y, ry) => { const [x, z] = P(u, v); p.x = x; p.z = z; p.y = FH + y; if (ry != null) p.ry = ry; };
  const kopfUeber = (p) => [p.x, p.y + p.hop + 2.5 * p.s + (p.sit ? -0.42 : 0), p.z];

  // Einmarsch der Gugge: zur Saaltür herein, hinten quer, den linken Gang vor und über die Treppe auf die Bühne
  const WEG = [[34.2, -1.6, 0], [34.2, -4.3, 0], [27.35, -4.3, 0], [27.35, -10.15, 0], [28.5, -10.45, 0], [28.5, -11.75, B.h]];
  const wegLen = [0];
  WEG.forEach((p, i) => { if (i) wegLen.push(wegLen[i - 1] + Math.hypot(p[0] - WEG[i - 1][0], p[1] - WEG[i - 1][1])); });
  const EIN_TEMPO = 1.85, ABSTAND = 1.05;
  // Ort eines Musikers s Meter nach der Saaltür: [u, v, Höhe, Richtung du, dv] oder null (noch draußen)
  function einmarsch(m, s) {
    if (s <= 0) return null;
    const L = wegLen[wegLen.length - 1], ziel = m.platz, e = WEG[WEG.length - 1], rest = Math.hypot(ziel[0] - e[0], ziel[1] - e[1]);
    if (s >= L + rest) return [ziel[0], ziel[1], B.h, 0, 1, true];
    if (s >= L) { const k = (s - L) / rest; return [e[0] + (ziel[0] - e[0]) * k, e[1] + (ziel[1] - e[1]) * k, B.h, ziel[0] - e[0], ziel[1] - e[1]]; }
    let i = 1;
    while (wegLen[i] < s) i++;
    const a = WEG[i - 1], b = WEG[i], k = (s - wegLen[i - 1]) / (wegLen[i] - wegLen[i - 1]);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, b[0] - a[0], b[1] - a[1]];
  }

  // ---------- Programm einer Runde ----------
  const gugge = new Gugge();
  const KONZERT = stueck(['marsch', 'marsch', 'A', 'B', 'A', 'schluss'], 11), FINALE = stueck(['A', 'schluss'], 12), TUSCH = tusch();
  const MARSCH_ENDE = TAKT * 8, B_TEIL = [TAKT * 16, TAKT * 24];
  const dauerVon = (text) => 1.4 + text.length * 0.046;
  function punkt(id, fn) {
    const z = [], kl = [], na = [];
    let t = 0;
    const api = {
      zeilen: z,
      get t() { return t; }, set t(v) { t = v; },
      sag(wer, text, o = {}) { const d = dauerVon(text); z.push({ t0: t, t1: t + d, wer, text, ...o }); t += d + 0.3; },
      warte(s) { t += s; },
      klatsch(d = 3.3, zaehlt = true) { kl.push([t, t + d, zaehlt]); t += d; },
      narri(d = 2.9) { na.push([t, t + d]); t += d; },
      fenster(a, b) { kl.push([a, b, true]); },
    };
    const extra = fn(api) || {};
    return { id, zeilen: z, klatsch: kl, narri: na, dauer: t, vorhang: [], musik: [], ...extra };
  }
  function baueRunde(nr) {
    const r = rng(spieltag() * 97 + nr * 13 + 5), misch = (a) => a.map((x) => [r(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
    const teile = [];
    teile.push(punkt('gugge', (p) => {
      p.sag('ansage', ANSAGE.gugge);
      p.sag('ansage', 'Gääch –', { laut: true }); p.narri();
      const m0 = p.t;
      p.fenster(m0 + B_TEIL[0], m0 + B_TEIL[1]); // Mitklatschen im zweiten Teil
      p.t = m0 + KONZERT.length;
      const k0 = p.t;
      p.klatsch(6.5);
      p.zeilen.push({ t0: k0 + 0.6, t1: k0 + 0.6 + dauerVon(ANSAGE.guggeEnde), wer: 'ansage', text: ANSAGE.guggeEnde });
      p.warte(3);
      return { musik: [[m0, KONZERT]], m0, vorhang: [[1, k0 + 5.5]], k0 };
    }));
    teile.push(punkt('saeck', (p) => {
      p.sag('ansage', ANSAGE.saeck);
      const auf = p.t - 1.6, rein = p.t;
      p.warte(3.9);
      for (const [w, t] of SACK_START) p.sag('sack' + w, t);
      // zwei Witze aus dem Dorf, dazwischen einer über die Bellger mit dem Spottruf „Bellgernarre – tschudriuu!“
      const witze = misch(SAECK).slice(0, 2), bellger = misch(BELLGER)[0];
      for (const d of [witze[0], bellger, witze[1]]) {
        d.forEach(([w, t], i) => p.sag('sack' + w, t, { pointe: i === d.length - 1 }));
        if (d === bellger) { const w = d[d.length - 1][0]; p.warte(0.6); p.sag('sack' + w, BELLGER_RUF[0]); p.sag('sack' + (1 - w), BELLGER_RUF[1]); }
        p.klatsch(3.4); p.warte(0.5);
      }
      for (const [w, t] of SACK_ENDE) p.sag('sack' + w, t);
      const raus = p.t;
      p.klatsch(4.6);
      p.warte(2.2);
      return { vorhang: [[auf, raus + 4.4]], rein, raus };
    }));
    teile.push(punkt('bnn', (p) => {
      p.sag('ansage', ANSAGE.bnn);
      const auf = p.t - 1.2;
      const jingle = p.t;
      p.warte(2.8);
      p.sag('bnn', BNN_START);
      const s = eigen(), passt = BNN_EIGEN.slice(0, -1).map((f) => f(s)).filter(Boolean), ueber = misch(passt).slice(0, passt.length >= 4 ? 2 : 1);
      if (!ueber.length) ueber.push(BNN_EIGEN[BNN_EIGEN.length - 1](s));
      const allg = misch(BNN).slice(0, ueber[1] ? 2 : 3), folge = [allg[0], ueber[0], allg[1], ...(ueber[1] ? [ueber[1]] : [allg[2]])];
      for (const m of folge) { p.sag('bnn', m[2], { bild: m, pointe: true }); p.klatsch(3.1); p.warte(0.4); }
      p.sag('bnn', BNN_WETTER[Math.floor(r() * BNN_WETTER.length)], { bild: ['🌨️', 'Das Wetter'] });
      p.sag('bnn', 'Des sin si gsi, d BNN. Bliibe Si suuber – un: Gääch –', { laut: true });
      p.narri();
      const zu = p.t;
      p.klatsch(4.2);
      p.warte(2.2);
      return { vorhang: [[auf, zu + 3.6]], musik: [[jingle, TUSCH]], eigene: ueber.map((m) => m[1]) };
    }));
    teile.push(punkt('finale', (p) => {
      p.sag('ansage', ANSAGE.finale);
      p.sag('ansage', ANSAGE.vers, { laut: true });
      for (const t of ANSAGE.narri) { p.sag('ansage', t, { laut: true }); p.narri(2.7); }
      const tu = p.t;
      p.warte(TUSCH.length + 0.2);
      const m0 = p.t;
      p.fenster(m0, m0 + FINALE.length); // schunkeln und mitklatschen
      p.t = m0 + FINALE.length;
      const k0 = p.t;
      p.klatsch(5.5);
      p.warte(2.5);
      return { vorhang: [[0.8, k0 + 5]], musik: [[tu, TUSCH], [m0, FINALE]], regen: tu, m0, k0 };
    }));
    teile.push(punkt('pause', (p) => { p.warte(2); p.sag('ansage', ANSAGE.pause[nr % ANSAGE.pause.length]); p.t = PAUSE; }));
    let t = 0;
    for (const p of teile) { p.t0 = t; t += p.dauer; }
    return { nr, teile, laenge: t };
  }

  // ---------- Zustand ----------
  let on = false, phase = 'aus', runde = null, tR = 0, pk = null, tl = 0, einlassT = 6, zeile = null, klatschAn = null, narriAn = null, regenT = 0, nahe = false;
  let sitz = null, spielt = false, klatschT = 0, rufT = 0, pssst = 0, wegT = 0, schlussT = 0, wirtT = 0;
  let dabei = null;                 // { id, mit: Set der Fenster, ok } für den laufenden Programmpunkt
  const gesehen = new Set();        // heute ganz gesehen und mitgemacht
  const spiel = { punkte: 0, combo: 0, treffer: 0, noten: [], ab: 0, text: '', textT: 0, schlagR: 0, schlagL: 0 };
  const hud = document.createElement('div');
  hud.id = 'abend-hud';
  hud.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);width:min(640px,92vw);background:rgba(29,38,51,.88);color:#fff;padding:8px 14px;border-radius:10px;font:15px system-ui,sans-serif;pointer-events:none;z-index:6;text-align:center';
  hud.hidden = true;
  document.body.append(hud);
  let hudHtml = '';
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  const sagAuf = (wer, p, name, text, secs, laut) => blasen.say(wer, ...kopfUeber(p), name, text, secs, laut);
  const figur = (wer) => (wer === 'ansage' ? [ans, 'Ansager:in'] : wer === 'bnn' ? [sprecher, 'BNN'] : wer === 'sack0' ? [saecke[0], SACK_NAMEN[0]] : [saecke[1], SACK_NAMEN[1]]);

  function aufstehen(zurueck = true) {
    if (!sitz && !spielt) return;
    const m = player.mesh;
    m.legL.rotation.x = m.legR.rotation.x = 0; m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0);
    if (spielt) { delete cam.free; if (zurueck) { const [x, z] = P(PAUKE.u + 0.9, PAUKE.v + 0.2); player.pos.set(x, 0, z); player.groundY = FH + B.h; } }
    else if (zurueck) { const s = sitz, [x, z] = P(s.u + (REIHEN.some((u) => Math.abs(s.u - 0.62 - u) < 0.01) ? 0.55 : -0.55), s.v); player.pos.set(x, 0, z); player.groundY = FH; }
    sitz = null; spielt = false;
    spiel.noten = [];
  }
  function setzen(s) {
    sitz = s; wegT = 0;
    cam.yaw = Math.atan2(V[0], V[1]); cam.pitch = 0.3; // Kamera hinter dem Platz, Blick zur Bühne
    if (phase === 'einlass') quests.toast(`🎭 Platz genommen. Um ${ziffern(ZEIT.beginn)} Uhr geht es los – an der Theke gibt es solange Bier und Küchle`, 6);
    else if (pk?.id === 'pause') quests.toast('🎭 Platz genommen. Gleich geht das Programm weiter');
  }
  function mitspielen() {
    spielt = true; sitz = null; wegT = 0;
    const m0 = pk.m0, jetzt = tl - m0;
    Object.assign(spiel, { punkte: 0, combo: 0, treffer: 0, ab: jetzt, text: 'Los geht’s: E Pauke, R Becken – immer wenn die Note am Strich ist', textT: 4,
      noten: KONZERT.schlaege.filter((n) => n.t > jetzt + 1.2).map((n) => ({ ...n, ok: 0 })) });
    spiel.gesamt = spiel.noten.length;
    spiel.frueh = jetzt < KONZERT.length * 0.35;
  }
  function wertung() {
    if (!spiel.gesamt) return;
    const quote = spiel.treffer / spiel.gesamt, punkte = Math.round(spiel.punkte);
    quests.toast(`🥁 Gugge-Auftritt: ${punkte} Punkte, ${Math.round(quote * 100)} % getroffen${quote > 0.85 ? ' – die Gugge will dich behalten!' : quote > 0.5 ? ' – schön schräg!' : ''}`, 7);
    ctx.bestenliste?.melde('gugge', punkte);
    quests.emit('gugge', { punkte, quote });
    if (dabei?.id === 'gugge' && spiel.frueh && quote >= 0.4) { dabei.mit.add('spiel1'); dabei.mit.add('spiel2'); }
    spiel.gesamt = 0;
  }
  function trommeln(k) { // E: Pauke, R: Becken
    const jetzt = tl - pk.m0;
    gugge.schlag(k === 'E' ? 'bd' : 'cym', 1.1);
    if (k === 'E') spiel.schlagR = 0.16; else spiel.schlagL = 0.16;
    let best = null;
    for (const n of spiel.noten) if (!n.ok && n.k === k && Math.abs(n.t - jetzt) < 0.24 && (!best || Math.abs(n.t - jetzt) < Math.abs(best.t - jetzt))) best = n;
    if (!best) { spiel.combo = 0; spiel.punkte = Math.max(0, spiel.punkte - 15); spiel.text = 'Daneben!'; spiel.textT = 0.7; return; }
    const d = Math.abs(best.t - jetzt), p = d < 0.075 ? 100 : d < 0.15 ? 60 : 25;
    best.ok = 1; spiel.treffer++; spiel.combo++;
    spiel.punkte += p + Math.min(50, spiel.combo * 5);
    spiel.text = (d < 0.075 ? 'Perfekt!' : d < 0.15 ? 'Gut!' : 'Naja …') + (spiel.combo > 3 ? ` ×${spiel.combo}` : ''); spiel.textT = 0.7;
  }
  function klatschen() {
    klatschT = 0.7;
    gugge.schlag('sn', 0.5);
    if (klatschAn && dabei) { if (!dabei.mit.has(klatschAn)) { dabei.mit.add(klatschAn); } return; }
    if (phase === 'programm' && pk?.id !== 'pause' && zeile && pssst <= 0) { // mitten in den Satz geklatscht
      pssst = 9;
      const n = publikum.map((q) => [Math.hypot(q.s.x - player.pos.x, q.s.z - player.pos.z), q]).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (n) sagAuf(n, n.p, '', pick(PUBLIKUM), 2.2);
    }
  }
  function rufen() {
    if (rufT > 0) return;
    rufT = 1.3;
    blasen.say(player, player.pos.x, player.mesh.position.y + 2.3, player.pos.z, '', 'BERGUFF!', 1.6, true);
    if (narriAn && dabei) dabei.mit.add(narriAn);
  }

  // E-Taste: hinsetzen, klatschen, Pauke (über sport.js; solange man sitzt oder spielt, ruht die Figur)
  const freierSitz = () => { let best = null, bd = 1.25; for (const s of sitze) { if (!s.frei) continue; const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z); if (d < bd) { bd = d; best = s; } } return best; };
  const anDerPauke = () => { const [x, z] = P(PAUKE.u, PAUKE.v); return player.groundY > FH + B.h - 0.2 && Math.hypot(x - player.pos.x, z - player.pos.z) < 1.5; };
  const paukeFrei = () => phase === 'programm' && pk?.id === 'gugge' && tl < pk.m0 + KONZERT.length - 22;
  ctx.sport.games.push({
    get busy() { return !!sitz || spielt; },
    hint(pl) {
      if (!on || pl.car) return '';
      if (spielt) return 'E: Pauke · R: Becken · S: Aufhören';
      if (sitz) return 'E: Klatschen · R: „Berguff!“ rufen · S: Aufstehen';
      if (!H.inside(pl.pos.x, pl.pos.z)) return '';
      if (anDerPauke()) return paukeFrei() ? 'E: Bei der Gugge mitspielen (Pauke und Becken)' : phase === 'programm' ? 'Die Gast-Pauke: mitspielen kannst du, wenn die Gugge dran ist' : '';
      if (!freierSitz()) return '';
      return phase === 'aus' ? `Bestuhlt für den Bunten Fasnachtsabend: Einlass ${ziffern(ZEIT.einlass)} Uhr, Beginn ${ziffern(ZEIT.beginn)} Uhr` : 'E: Platz nehmen';
    },
    use(pl) {
      if (!this.hint(pl)) return false;
      if (spielt) trommeln('E');
      else if (sitz) klatschen();
      else if (anDerPauke()) { if (paukeFrei()) mitspielen(); } else if (phase !== 'aus') { const s = freierSitz(); if (s) setzen(s); }
      return true;
    },
    update() {},
  });
  // Theke
  const [tx, tz] = P(THEKE.u0 - 0.55, -8.4);
  const kauf = (id, preis, satz) => { if (carry.buy(id, preis, 'Wirt:in')) { sagAuf(wirt, wirt, 'Wirt:in', satz, 3.5); wirtT = 10; } };
  carry.spot({ x: tx, z: tz, r: 1.7, when: () => phase !== 'aus' && !player.car && !sitz && !spielt, hint: () => 'E: Flasche Bier (2,50 €) · R: Fasnachtsküchle (1,50 €)',
    act: () => kauf('bier', 2.5, 'Proscht – gääch berguff!'), alt: () => kauf('kuechle', 1.5, 'Frisch us em Fett – loss der s schmecke!') });

  // ---------- Ablauf ----------
  function zeigAlle(an) { saal.visible = buehne.visible = an; }
  function ende(sofort) {
    phase = 'aus'; runde = null; pk = null; zeile = null; klatschAn = narriAn = null; dabei = null;
    aufstehen();
    zeigAlle(false);
    blasen.still(); gugge.stop(); raeppli.leeren();
    studio.visible = false;
    H.vorhang(false); H.licht(1, 0.25);
    if (sofort) H.vorhangSofort(false);
    hud.hidden = true; hudHtml = '';
  }
  function starteProgramm(seit) { // seit: Sekunden seit Beginn (wer später kommt, steigt mittendrin ein)
    let nr = 0, r = baueRunde(0);
    while (seit >= r.laenge) { seit -= r.laenge; r = baueRunde(++nr); }
    runde = r; tR = seit; phase = 'programm';
  }
  const fensterAn = (liste, t, vorlauf = 0) => { for (let i = 0; i < liste.length; i++) if (t >= liste[i][0] - vorlauf && t < liste[i][1]) return i; return -1; };

  function update(dt, input, pl) {
    H.update(dt, pl, cam);
    g.visible = on;
    if (!on) return;
    const laeuft = feste.laeuft('fasnachtsabend'), vorBeginn = mod24(zeit.stunde - ZEIT.beginn) > 12;
    // Phase nach der Spielzeit
    if (phase === 'aus') {
      if (!laeuft) return;
      phase = 'einlass'; gesehen.clear();
      zeigAlle(true); studio.visible = false;
      for (const m of [...band, ...saecke.map((p) => ({ p })), { p: sprecher }]) { m.p.aus = true; buehne.set(m.p); }
    }
    if (phase === 'einlass' && !vorBeginn) starteProgramm(Math.max(0, sekundenSeit(ZEIT.beginn, 420)));
    if (phase === 'einlass' && !laeuft) return ende();
    if (phase === 'programm') {
      tR += dt;
      if (tR >= runde.laenge) { tR -= runde.laenge; runde = baueRunde(runde.nr + 1); }
      if (!laeuft && tR >= runde.teile[4].t0) { // der Abend ist um: nach dem Finale ist Schluss
        if (schlussT === 0) { sagAuf('ansage', ans, 'Ansager:in', ANSAGE.schluss, 6); if (sitz) quests.toast('🎭 Der Bunte Abend ist zu Ende – morgen um dieselbe Zeit wieder'); }
        if ((schlussT += dt) > 7) { schlussT = 0; return ende(); }
      } else schlussT = 0;
    }
    nahe = Math.hypot(pl.pos.x - mitte[0], pl.pos.z - mitte[1]) < 85;
    zeigAlle(nahe);
    if (!nahe) { if (gugge.stk) gugge.stop(); if (sitz || spielt) aufstehen(false); return; }
    const drin = H.inside(pl.pos.x, pl.pos.z), dTuer = Math.hypot(pl.pos.x - mitte[0], pl.pos.z - mitte[1]);
    const vol = drin ? 1 : Math.max(0, 1 - dTuer / 70) ** 2 * 0.45;
    const takt = (performance.now() / 1000);

    // ---- Programmpunkt, Sprechzeile, Fenster zum Mitmachen ----
    let neueZeile = null;
    klatschAn = narriAn = null;
    if (phase === 'programm') {
      const p = runde.teile.find((q) => tR < q.t0 + q.dauer) ?? runde.teile[4];
      if (p !== pk) { // nächster Programmpunkt
        if (dabei && pk) abrechnen();
        pk = p;
        dabei = p.id === 'pause' ? null : { id: p.id, mit: new Set(), ok: true, spaet: tR - p.t0 > GNADE };
        if (spielt) { wertung(); aufstehen(); }
        wegT = 0;
      }
      tl = tR - pk.t0;
      neueZeile = pk.zeilen.find((z) => tl >= z.t0 && tl < z.t1) ?? null;
      const k = fensterAn(pk.klatsch, tl), n = fensterAn(pk.narri, tl);
      if (k >= 0) { klatschAn = pk.klatsch[k][2] ? 'k' + k : null; if (pk.klatschLief !== k) { pk.klatschLief = k; gugge.ctx(); gugge.out.gain.setTargetAtTime(vol * 0.5, gugge.ac.currentTime, 0.05); if (vol > 0 && pk.klatsch[k][1] - pk.klatsch[k][0] < 8) gugge.klatsch(pk.klatsch[k][1] - pk.klatsch[k][0], 70); } }
      if (n >= 0) narriAn = 'n' + n;
      // dabei sein: sitzen oder mitspielen, kurze Wege zählen nicht
      if (dabei) {
        if (sitz || spielt) wegT = 0; else if ((wegT += dt) > GNADE) dabei.ok = false;
      }
      // Vorhang, Licht, Musik
      H.vorhang(pk.vorhang.some(([a, b]) => tl >= a && tl < b));
      H.licht(pk.id === 'pause' ? 1 : 0.4, pk.id === 'pause' ? 0.3 : 1);
      const mu = pk.musik.filter(([t0, s]) => tl >= t0 && tl < t0 + s.length + 0.3).pop();
      if (mu) { if (gugge.stk !== mu[1]) gugge.spiel(mu[1]); gugge.update(tl - mu[0], vol, spielt); } else if (gugge.stk) { gugge.spiel(null); }
      if (!mu && gugge.out) gugge.out.gain.setTargetAtTime(vol * 0.5, gugge.ac.currentTime, 0.2);
    } else { // Einlass
      pk = null; tl = 0;
      H.vorhang(false); H.licht(1, 0.3);
      if ((einlassT -= dt) < 0) { einlassT = 13 + Math.random() * 8; sagAuf('ansage', ans, 'Ansager:in', pick(ANSAGE.einlass), 5); }
    }
    if (neueZeile !== zeile) {
      zeile = neueZeile;
      if (zeile) { blasen.still('ansage'); blasen.still('sack0'); blasen.still('sack1'); blasen.still('bnn'); const [p, name] = figur(zeile.wer); sagAuf(zeile.wer, p, name, zeile.text, zeile.t1 - zeile.t0 + 0.2, zeile.laut); if (zeile.bild) zeigBild(zeile.bild); }
    }

    // ---- Figuren ----
    // Ansager:in vorn rechts an der Rampe
    setz(ans, 34.75, -12.02, B.h, ZUM_SAAL - 0.25);
    buehne.ruhe(ans);
    const redet = zeile?.wer === 'ansage';
    ans.armR = redet ? [-1.4 + Math.sin(takt * 6) * 0.08, -0.5] : [0, 0];
    ans.armL = redet && zeile.laut ? [0, -2.6] : [0, 0];
    ans.zeig.mikro = true;
    buehne.set(ans);
    const id = pk?.id;
    // Gugge
    const guggeDa = id === 'gugge' || id === 'finale';
    for (const [i, m] of band.entries()) {
      const p = m.p;
      p.aus = !guggeDa;
      if (!guggeDa) { buehne.set(p); continue; }
      buehne.ruhe(p);
      let spieltJetzt = false, pos;
      if (id === 'gugge') {
        const mt = tl - pk.m0;
        pos = einmarsch(m, (mt + 0.4) * EIN_TEMPO - i * ABSTAND);
        if (tl > pk.k0 + 6.5) pos = null; // Vorhang zu
        spieltJetzt = mt > 0 && mt < KONZERT.length;
        if (pos && !pos[5]) buehne.lauf(p, mt * 7 + i, 0.5);
      } else { pos = [m.platz[0], m.platz[1], B.h, 0, 1, true]; spieltJetzt = tl > pk.m0 && tl < pk.k0; if (tl < 0.8 || tl > pk.k0 + 5.6) pos = null; }
      if (!pos) { p.aus = true; buehne.set(p); continue; }
      setz(p, pos[0], pos[1], pos[2], pos[5] ? ZUM_SAAL : blick(pos[3], pos[4]));
      const schlag = ((tl - (pk.m0 ?? 0)) / (TAKT / 4)) * Math.PI;
      if (m.art === 'major') p.armR = [-1.15 + (spieltJetzt ? Math.sin(schlag) * 0.35 : 0), 0];
      else if (m.art === 'trompete' || m.art === 'posaune') { p.armL = [-1.5, 0.35]; p.armR = [-1.5, -0.35]; if (spieltJetzt) { p.head = [-0.12 + Math.sin(schlag) * 0.08, 0]; if (pos[5]) p.lean = Math.sin(schlag / 2) * 0.06; } }
      else if (m.art === 'sousaphon') { p.armL = [-0.9, 0.2]; p.armR = [-0.9, -0.2]; if (spieltJetzt && pos[5]) p.lean = Math.sin(schlag / 2) * 0.08; }
      else if (m.art === 'trommel') { p.armL = [-0.75 + (spieltJetzt ? Math.max(0, Math.sin(schlag * 2)) * 0.5 : 0), 0.15]; p.armR = [-0.75 + (spieltJetzt ? Math.max(0, -Math.sin(schlag * 2)) * 0.5 : 0), -0.15]; }
      else if (m.art === 'pauke') { p.armR = [-0.9 + (spieltJetzt ? Math.max(0, Math.cos(schlag)) ** 4 * 0.9 : 0), -0.5]; p.armL = [-0.3, 0.2]; }
      else if (m.art === 'becken') { const k = spieltJetzt ? Math.max(0, Math.cos(schlag / 2)) ** 6 : 0; p.armL = [-1.2, 0.55 - k * 0.5]; p.armR = [-1.2, -0.55 + k * 0.5]; }
      if (!spieltJetzt && pos[5] && id === 'gugge' && tl > pk.k0) p.head = [0.35 + Math.sin((tl - pk.k0) * 3) * 0.2, 0]; // verbeugen
      buehne.set(p);
    }
    // Bohnesäck: hüpfen herein, wackeln beim Reden, hüpfen hinaus
    for (const [i, p] of saecke.entries()) {
      const da = id === 'saeck' ? tl > pk.rein - 0.2 && tl < pk.raus + 4.3 : id === 'finale' && tl > 0.8 && tl < pk.k0 + 5.6;
      p.aus = !da;
      if (!da) { buehne.set(p); continue; }
      buehne.ruhe(p);
      const ziel = id === 'finale' ? [i ? 33.6 : 29.7, -12.85] : SACK_ORT[i];
      let u = ziel[0], huepf = 0;
      if (id === 'saeck') {
        const rein = Math.min(1, Math.max(0, (tl - pk.rein - (i ? 0.7 : 0)) / 3.4)), raus = Math.min(1, Math.max(0, (tl - pk.raus - (i ? 0 : 0.7)) / 3.4));
        u = 36.1 + (ziel[0] - 36.1) * rein + (36.1 - ziel[0]) * raus;
        if ((rein > 0 && rein < 1) || (raus > 0 && raus < 1)) huepf = Math.abs(Math.sin(tl * 8.5)) * 0.3;
        p.aus = u > 35.75;
      }
      setz(p, u, ziel[1], B.h, huepf && id === 'saeck' ? blick(tl > pk.raus ? 1 : -1, 0.25) : ZUM_SAAL + (i ? 0.3 : -0.3) * (id === 'saeck' ? -1 : 0));
      p.hop = huepf;
      const spricht = zeile?.wer === 'sack' + i;
      if (spricht) { p.hop = Math.abs(Math.sin(tl * 9)) * 0.06; p.armR = [-1.2 + Math.sin(tl * 5) * 0.4, -0.2]; p.head = [0, Math.sin(tl * 3) * 0.15]; }
      else if (klatschAn && id === 'saeck') { p.hop = Math.abs(Math.sin(tl * 7 + i)) * 0.14; p.lean = Math.sin(tl * 7) * 0.08; }
      else if (id === 'finale' && tl > pk.m0) { p.lean = Math.sin(((tl - pk.m0) / TAKT) * Math.PI) * 0.2; p.armL = [0, -2.5]; p.armR = [0, 2.5]; }
      buehne.set(p);
    }
    // BNN
    const bnnDa = id === 'bnn' || (id === 'finale' && tl > 0.8 && tl < pk.k0 + 5.6);
    studio.visible = id === 'bnn';
    if (id !== 'bnn' && bildJetzt) zeigBild(null);
    sprecher.aus = !bnnDa;
    if (bnnDa) {
      buehne.ruhe(sprecher);
      if (id === 'bnn') { setz(sprecher, 31.65, -13.8, B.h, ZUM_SAAL); sprecher.armR = [-1.3, -0.25]; sprecher.armL = [-1.0, 0.3]; if (zeile?.wer === 'bnn') sprecher.head = [Math.sin(tl * 2.2) * 0.06 + 0.06, Math.sin(tl * 0.9) * 0.2]; }
      else { setz(sprecher, 31.65, -12.85, B.h, ZUM_SAAL); if (tl > pk.m0) { sprecher.lean = Math.sin(((tl - pk.m0) / TAKT) * Math.PI) * 0.2; sprecher.armL = [0, -2.5]; sprecher.armR = [0, 2.5]; } }
    }
    buehne.set(sprecher);
    // Finale: Räppliregen von der Decke
    if (id === 'finale' && tl > pk.regen && tl < pk.k0 + 2 && (regenT -= dt) < 0) {
      regenT = 0.22;
      const [x, z] = P(S.u0 + 1 + Math.random() * (S.u1 - S.u0 - 2), -11.5 + Math.random() * 7.5);
      raeppli.wurf(x, FH + 5.2, z, 0, -0.4, 0, 2.4, FH, 46, 9);
    }

    // Publikum: klatschen, „Berguff!“, schunkeln, lachen
    const naIdx = pk ? fensterAn(pk.narri, tl) : -1, naT = naIdx >= 0 ? tl - pk.narri[naIdx][0] : -1;
    const klIdx = pk ? fensterAn(pk.klatsch, tl) : -1, schunkel = id === 'finale' && tl > pk.m0 && tl < pk.k0;
    const mitklatsch = klIdx >= 0 && pk.klatsch[klIdx][1] - pk.klatsch[klIdx][0] >= 8;
    if (naT >= 0.7 && pk.narroLief !== naIdx) { pk.narroLief = naIdx; for (const q of [...publikum].sort(() => Math.random() - 0.5).slice(0, 3)) sagAuf(q, q.p, '', 'BERGUFF!', 1.5, true); }
    for (const q of publikum) {
      const p = q.p;
      q.ph += dt;
      saal.ruhe(p);
      if (naT >= 0.7 && naT < 2.2) { p.armL = [0, -2.7]; p.armR = [0, 2.7]; p.hop = Math.abs(Math.sin(q.ph * 9)) * 0.05; }
      else if (schunkel) { p.lean = Math.sin(((tl - pk.m0) / TAKT) * Math.PI) * 0.2; const k = Math.sin(((tl - pk.m0) / (TAKT / 4)) * Math.PI) * 0.2; p.armL = [-1.25, 0.5 - k]; p.armR = [-1.25, -0.5 + k]; }
      else if (klIdx >= 0) { const k = (mitklatsch ? Math.sin(((tl - pk.m0) / (TAKT / 4)) * Math.PI) : Math.sin(q.ph * 15)) * 0.22; p.armL = [-1.25, 0.5 - k]; p.armR = [-1.25, -0.5 + k]; if (!mitklatsch && pk.zeilen.length && id !== 'gugge') p.head = [-0.15 + Math.sin(q.ph * 8) * 0.1, 0]; }
      else { p.lean = Math.sin(q.ph * 0.6) * 0.025; p.head = [0, Math.sin(q.ph * 0.23) * (phase === 'einlass' || id === 'pause' ? 0.7 : 0.12)]; if (phase === 'einlass' || id === 'pause') p.armR = Math.sin(q.ph * 0.31) > 0.8 ? [-1.4, -0.5] : [-0.3, 0]; }
      saal.set(p);
    }
    // Wirt:in
    if (wirtT > 0) wirtT -= dt;
    else if (drin && Math.hypot(pl.pos.x - tx, pl.pos.z - tz) < 3.2 && !sitz) { wirtT = 14; sagAuf(wirt, wirt, 'Wirt:in', pick(WIRT), 3.5); }

    // ---- Spieler:in: sitzen, mitspielen ----
    klatschT -= dt; rufT -= dt; pssst -= dt;
    if ((sitz || spielt) && (input.hit('KeyS') || input.hit('ArrowDown') || input.hit('Space'))) { if (spielt) wertung(); aufstehen(); }
    if (spielt && !(id === 'gugge' && tl < pk.k0 + 4)) { wertung(); aufstehen(); }
    const m = pl.mesh;
    if (sitz) {
      pl.pos.set(sitz.x, 0, sitz.z); pl.groundY = FH; pl.facing = ZUR_BUEHNE;
      m.position.set(sitz.x, FH - 0.42, sitz.z); m.rotation.set(0, ZUR_BUEHNE, 0);
      m.legL.rotation.x = m.legR.rotation.x = -1.45;
      if (input.hit('KeyR')) rufen();
      if (klatschT > 0) { const k = Math.sin(klatschT * 30) * 0.25; m.armL.rotation.set(-1.25, 0, 0.5 - k); m.armR.rotation.set(-1.25, 0, -0.5 + k); }
      else if (rufT > 0.5) { m.armL.rotation.set(0, 0, -2.6); m.armR.rotation.set(0, 0, 2.6); }
      else { m.armR.rotation.set(-0.4, 0, 0); if (!carry.held) m.armL.rotation.set(-0.4, 0, 0); }
      blasen.bei(player, sitz.x, FH + 1.95, sitz.z);
    } else if (spielt) {
      const [x, z] = P(PAUKE.u, PAUKE.v), jetzt = tl - pk.m0;
      pl.pos.set(x, 0, z); pl.groundY = FH + B.h; pl.facing = ZUM_SAAL;
      m.position.set(x, FH + B.h, z); m.rotation.set(0, ZUM_SAAL, 0);
      m.legL.rotation.x = m.legR.rotation.x = 0;
      if (input.hit('KeyR')) trommeln('R');
      spiel.schlagR -= dt; spiel.schlagL -= dt;
      m.armR.rotation.set(spiel.schlagR > 0 ? -0.75 : -1.35, 0, 0.15); m.armL.rotation.set(spiel.schlagL > 0 ? -0.8 : -1.45, 0, 0.55);
      fell.scale.y = spiel.schlagR > 0 ? 0.5 : 1; becken.rotation.z = spiel.schlagL > 0 ? 0.25 : 0;
      for (const n of spiel.noten) if (!n.ok && n.t < jetzt - 0.24) { n.ok = -1; spiel.combo = 0; }
      const [cx, cz] = P(31.9, -7.4), [lx, lz] = P(30.6, -13.2);
      cam.free = { pos: [cx, FH + 3.1, cz], look: [lx, FH + 1.7, lz] };
    }

    // ---- Anzeige ----
    let html = '';
    if (spielt) {
      const jetzt = tl - pk.m0, W = 560;
      spiel.textT -= dt;
      const marken = spiel.noten.filter((n) => n.t > jetzt - 0.3 && n.t < jetzt + 3.2).map((n) => {
        const x = 70 + (n.t - jetzt) * 150, e = n.k === 'E';
        return `<i style="position:absolute;left:${x.toFixed(0)}px;top:${e ? 6 : 34}px;width:${e ? 24 : 20}px;height:${e ? 24 : 20}px;margin-left:-${e ? 12 : 10}px;border-radius:50%;background:${n.ok > 0 ? '#5fd06a' : n.ok < 0 ? '#6a6f78' : e ? '#ff8a3a' : '#ffd84a'};opacity:${n.ok ? 0.5 : 1}"></i>`;
      }).join('');
      html = `<b>🥁 Gugge</b> · ${Math.round(spiel.punkte)} Punkte${spiel.combo > 1 ? ` · Serie ${spiel.combo}` : ''} <span style="color:#ffd84a">${spiel.textT > 0 ? esc(spiel.text) : ''}</span>`
        + `<div style="position:relative;height:60px;width:${W}px;max-width:100%;margin:6px auto 0;overflow:hidden;background:rgba(255,255,255,.08);border-radius:8px;text-align:left">`
        + '<span style="position:absolute;left:8px;top:8px;font-weight:700;color:#ff8a3a">E</span><span style="position:absolute;left:8px;top:34px;font-weight:700;color:#ffd84a">R</span>'
        + `<span style="position:absolute;left:69px;top:0;width:3px;height:60px;background:#fff"></span>${marken}</div>`;
    } else if (sitz) {
      if (phase === 'einlass') html = `<b>Bunter Fasnachtsabend</b> · Beginn um ${ziffern(ZEIT.beginn)} Uhr, jetzt ist es ${zeit.text()}`;
      else {
        const n = dabei ? dabei.mit.size : 0, hin = narriAn ? '🗣 R: „Berguff!“' : klatschAn ? '👏 E: klatschen!' : '';
        const lage = !dabei ? '' : dabei.spaet ? 'zu spät gekommen – zählt beim nächsten Mal' : !dabei.ok ? 'zwischendurch weg – zählt beim nächsten Mal' : `mitgemacht: ${n}${n < 2 ? ' (ab 2 zählt es)' : ' ✔'}`;
        html = `<b>${TITEL[pk.id]}</b>${lage ? ` · ${lage}` : ''}${gesehen.size ? ` · heute gesehen ${gesehen.size} / 4` : ''} <b style="color:#ffd84a">${hin}</b>`
          + (zeile ? `<div style="margin-top:4px;font-size:14px;opacity:.95"><b>${esc(figur(zeile.wer)[1])}:</b> ${esc(zeile.text)}</div>` : '');
      }
    }
    if (html !== hudHtml) { hudHtml = html; hud.innerHTML = html; hud.hidden = !html; }

    saal.flush(); buehne.flush();
    saal.glow.value += ((phase === 'programm' && id !== 'pause' ? 0.3 : 0.5) - saal.glow.value) * Math.min(1, dt * 3);
    raeppli.update(dt);
    blasen.update(dt);
  }
  // Programmpunkt vorbei: gesehen und mitgemacht?
  function abrechnen() {
    const d = dabei;
    dabei = null;
    if (!d || d.spaet || !d.ok) return;
    if (d.mit.size < 2) { quests.toast(`🎭 ${TITEL[d.id]}: dabei gewesen, aber kaum mitgemacht – klatschen (E) und „Berguff!“ rufen (R)`, 6); return; }
    const neu = !gesehen.has(d.id);
    gesehen.add(d.id);
    quests.emit('fasnachtsabend-punkt', { id: d.id, neu });
  }

  feste.melde({ id: 'fasnachtsabend', name: 'Bunter Fasnachtsabend', ruf: 'De Bunte Fasnachtsobe', jahreszeit: 'winter', von: ZEIT.einlass, bis: ZEIT.abendEnde, ort: { x: P(34.2, 2.6)[0], z: P(34.2, 2.6)[1], name: 'Halle Bamlach', ruf: 'Halle z Bamlach' }, ansage: AUSRUF.fasnachtsabend });
  ende(true);

  return {
    update,
    setSeason(key) {
      on = key === 'winter';
      g.visible = on;
      for (const o of hindernisse) world.heights[o.i] = on ? o.h : -1e9;
      if (!on) { ende(true); quests.handles?.get('fasnachtsabend')?.target(null); }
    },
    get phase() { return phase; },
    get punkt() { return pk?.id ?? null; },
    get tl() { return tl; },
    get tR() { return tR; }, set tR(v) { tR = v; }, // zum Testen: in der Runde springen
    knoten,
    get sitzt() { return !!sitz; },
    get spielt() { return spielt; },
    get runde() { return runde; },
    get dabei() { return dabei; },
    get fenster() { return { klatsch: klatschAn, narri: narriAn }; },
    gesehen, sitze, gugge, spiel, saal, buehne, merk,
    freierPlatz: () => sitze.filter((s) => s.frei)[0],
    pauke: () => P(PAUKE.u, PAUKE.v),
  };
}
