// Tischarbeiten der Gärtner:in (Aufgabe 60, braeuche/gaertner.js): fünf kleine Geschicklichkeitsspiele mit ruhender Figur
// und fester Kamera über dem Arbeitstisch (sport.js: busy, hint, use, update).
// - pikieren (Frühling): Das Pikierholz pendelt über der Topfplatte, E sticht das Loch und setzt den Sämling. Neben dem
//   Topf knickt er; jede Reihe geht schneller.
// - kasten (Sommer): drei Geranienkästen nach Bestellzettel: Erde einfüllen (E halten, an der Marke loslassen), mit A/D
//   die Farbe wählen und mit E pflanzen, angießen (E halten, an der Marke loslassen).
// - kranz (Winter): A und D im Wechsel wickeln den Draht um die Tannenbüschel; die Spannung muss im grünen Bereich
//   bleiben, zu fest reißt er. Danach dreht sich der Kranz und vier Kerzen kommen mit Augenmaß gleichmäßig darauf.
// - gesteck (Herbst): Teile mit WASD über die Steckmasse führen und mit E genau auf den kurz gezeigten Platz stecken.
// - stufen (Herbst): Die Herbstdekoration vor dem Verkaufshaus kurz ansehen, merken und aus dem Kopf nachstellen.
// Jedes Spiel liefert am Ende fertig(sterne 0–3, ergebnis); das Ergebnis lässt sich mit zeige… für den Rest des
// Spieltags auf den Tisch stellen.
import * as THREE from 'three';
import { Kit } from './dorfbrunnen.js';
import { VC, geo, mesh, lauf, pflanze, kranzBau, kerzen, TANNE, gesteckTeil, GESTECK_PLAN, GESTECK_NAMEN, wulst } from './gaertner-ware.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lam = (c, o) => { const m = new THREE.MeshLambertMaterial({ color: c, ...o }); m.userData.noSeason = true; return m; };
const teil = (g, ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export const balken = (v, von, bis, farbe = '#ffd400') => `<span style="position:relative;display:block;height:12px;margin:7px auto 3px;width:240px;max-width:70vw;background:#0008;border-radius:6px;overflow:hidden">`
  + (von != null ? `<i style="position:absolute;top:0;bottom:0;left:${von * 100}%;width:${(bis - von) * 100}%;background:#5fd35f99"></i>` : '')
  + `<i style="position:absolute;top:2px;bottom:2px;left:0;width:${clamp(v, 0, 1) * 100}%;background:${farbe};border-radius:4px"></i></span>`;

// ---------- Frühling: Sämlinge pikieren ----------
const PX = 5, PZ = 3, PA = 0.115, WEG = 0.33;
const loch = (i) => [((i % PX) - (PX - 1) / 2) * PA, (Math.floor(i / PX) - 1) * PA];
const platte = () => geo('topfplatte', (k) => {
  k.box(0.64, 0.05, 0.42, 0x2b2b2b, 0, 0.025, 0);
  for (let i = 0; i < PX * PZ; i++) { const [x, z] = loch(i); k.add(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 10), 0x4b3527, x, 0.051, z); }
});
const saemling = () => geo('saemling', (k) => { k.add(new THREE.CylinderGeometry(0.004, 0.005, 0.07, 4), 0x9ac46a, 0, 0.035, 0); for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.022).scale(1.3, 0.3, 0.8), 0x6fae3c, s * 0.024, 0.075, 0, 0, 0, s * 0.3); k.add(new THREE.IcosahedronGeometry(0.012).scale(0.8, 0.8, 1), 0x86c04c, 0, 0.088, 0); });
const setzling = (g, i, dx) => { const m = mesh(saemling()), [x, z] = loch(i); m.position.set(x + clamp(dx, -0.03, 0.03), 0.05, z); m.rotation.set(0, i * 1.9, 0); m.rotation.z = -dx * 14; g.add(m); return m; };
export function zeigePikieren(g, dxs) { g.add(mesh(platte())); dxs.forEach((d, i) => { if (d != null) setzling(g, i, d); }); }

function pikieren(g, fertig) {
  g.add(mesh(platte()));
  const holz = mesh(geo('pikierholz', (k) => { k.add(new THREE.CylinderGeometry(0.011, 0.002, 0.1, 6), 0xc09a62, 0, 0.05, 0); k.add(new THREE.CylinderGeometry(0.013, 0.011, 0.1, 6), 0x8a5a34, 0, 0.15, 0); }));
  g.add(holz);
  const schale = mesh(geo('saatschale', (k) => { k.box(0.34, 0.05, 0.24, 0x7a4630, 0, 0.025, 0); k.box(0.31, 0.02, 0.21, 0x4b3527, 0, 0.045, 0); }));
  schale.position.set(0.56, 0, 0.02);
  g.add(schale);
  const vorrat = Array.from({ length: 19 }, (_, i) => { const m = mesh(saemling()); m.scale.setScalar(0.7); m.position.set(0.43 + (i % 5) * 0.063, 0.05, -0.06 + Math.floor(i / 5) * 0.055); g.add(m); return m; });
  const dxs = Array(PX * PZ).fill(null);
  let x = -WEG, dir = 1, reihe = 0, stich = 0, rest = vorrat.length, ende = 0, wort = '';
  const wert = () => dxs.reduce((s, d) => s + (d == null ? 0 : Math.abs(d) < 0.017 ? 1 : 0.6), 0) / dxs.length;
  return {
    hint: () => 'E: Loch stechen und Sämling setzen',
    e() {
      if (stich > 0 || ende) return;
      stich = 0.32;
      let best = -1, bd = 1;
      for (let i = reihe * PX; i < (reihe + 1) * PX; i++) { const d = Math.abs(loch(i)[0] - x); if (d < bd) { bd = d; best = i; } }
      vorrat[--rest].visible = false;
      if (bd < 0.04 && dxs[best] == null) { dxs[best] = +(x - loch(best)[0]).toFixed(3); setzling(g, best, dxs[best]); wort = bd < 0.017 ? '✅ Sitzt!' : '👍 Ein bisschen schief'; } else wort = bd < 0.04 ? '❌ Da steht schon einer' : '❌ Daneben – geknickt';
      while (reihe < PZ && dxs.slice(reihe * PX, (reihe + 1) * PX).every((d) => d != null)) reihe++;
      if (reihe >= PZ || rest <= 0) ende = 1.1;
    },
    update(dt) {
      if (ende) { if ((ende -= dt) <= 0) { const w = wert(); fertig(w > 0.84 ? 3 : w > 0.62 ? 2 : w > 0.35 ? 1 : 0, dxs); } return; }
      if (stich > 0) stich -= dt;
      else { x += dir * dt * (0.25 + reihe * 0.075); if (Math.abs(x) > WEG) { x = Math.sign(x) * WEG; dir = -dir; } }
      holz.position.set(x, 0.085 - Math.sin(clamp(stich / 0.32, 0, 1) * Math.PI) * 0.07, (reihe - 1) * PA);
    },
    hud: () => `Drück E, wenn das Pikierholz über einem leeren Topf steht.<br>Sämlinge: ${rest} · gesetzt: ${dxs.filter((d) => d != null).length} / ${dxs.length} ${wort && '· ' + wort}`,
  };
}

// ---------- Sommer: Geranienkästen ----------
export const FARBEN = [['Rot', 0xd8202a, '🔴'], ['Weiß', 0xf4f0ea, '⚪'], ['Lila', 0x9a4ad0, '🟣']];
const kleinGeranie = (f) => geo('geranie' + f, (k, r) => {
  for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.03).scale(1.2, 0.5, 1), i % 2 ? 0x4f7d34 : 0x5d8c3c, Math.cos(i * 1.05) * 0.035, 0.035 + (i % 2) * 0.02, Math.sin(i * 1.05) * 0.035);
  for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(0.018), FARBEN[f][1], Math.cos(i * 2.4) * 0.008 * i ** 0.75, 0.115 - i * 0.004, Math.sin(i * 2.4) * 0.008 * i ** 0.75);
  k.add(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), 0x5d8c3c, 0, 0.06, 0);
});
const KB = 0.72, KH = 0.17, KT = 0.18;
const kastenLeer = () => geo('kastenleer', (k) => { for (const s of [-1, 1]) { k.box(KB, KH, 0.012, 0x7a3e26, 0, KH / 2, s * KT / 2); k.box(0.012, KH, KT, 0x6a3420, s * KB / 2, KH / 2, 0); } k.box(KB, 0.01, KT, 0x5a2c1a, 0, 0.005, 0); });
const erde = () => { const m = new THREE.Mesh(geo('kastenerde', (k) => k.box(KB - 0.02, 1, KT - 0.02, 0x4b3527, 0, 0.5, 0)), VC); m.scale.y = 0.004; m.position.y = 0.01; m.receiveShadow = true; return m; };
const platzX = (i, n) => ((i + 0.5) / n - 0.5) * (KB - 0.06);
export function zeigeKaesten(g, kaesten) { kaesten.forEach((k, j) => { const o = new THREE.Group(); o.position.set(0, 0, -0.2 + j * 0.2); g.add(o); o.add(mesh(kastenLeer())); const e = erde(); e.scale.y = KH * 0.8; o.add(e); k.forEach((f, i) => { const m = mesh(kleinGeranie(f)); m.position.set(platzX(i, k.length), KH * 0.8, 0); m.rotation.y = i * 2; o.add(m); }); }); }

function kasten(g, fertig) {
  const ANZ = [3, 4, 5], wunsch = ANZ.map((n) => { let w; do w = Array.from({ length: n }, () => Math.floor(Math.random() * 3)); while (new Set(w).size < 2); return w; });
  const kaesten = [], punkte = [];
  let j = -1, box, boden, schritt, fuell, wahl = 0, da, zeit = 0, marke, pause = 0, wort = '', wassert = 0, haelt = false, ende = 0;
  const hand = FARBEN.map((_, f) => { const m = mesh(kleinGeranie(f)); m.visible = false; g.add(m); return m; });
  const strahl = teil(g, new THREE.CylinderGeometry(0.018, 0.03, 0.34, 8), lam(0x9fd4f0, { transparent: true, opacity: 0.55 }), 0, 0.42, 0);
  strahl.castShadow = false; strahl.visible = false;
  const neu = () => {
    if (box) { box.position.set(-0.75 + j * 0.1, 0, -0.32); box.scale.setScalar(0.8); box.visible = j < 1; }
    if (++j >= ANZ.length) { ende = 0.6; return; }
    box = new THREE.Group(); g.add(box);
    box.add(mesh(kastenLeer())); boden = erde(); box.add(boden);
    schritt = 'erde'; fuell = 0; da = []; marke = 0.66 + Math.random() * 0.14;
    punkte.push(0);
  };
  neu();
  const messen = () => { const d = fuell - marke; return d >= 0 && d <= 0.13 ? 1 : Math.abs(d - 0.065) < 0.16 ? 0.5 : 0; };
  return {
    hint: () => (schritt === 'pflanzen' ? 'A/D: Farbe zurück/weiter · E: Pflanzen' : schritt === 'erde' ? 'E: Erde einfüllen (halten)' : 'E: Angießen (halten)'),
    e() {
      if (ende || pause > 0) return;
      if (schritt !== 'pflanzen') { haelt = true; return; }
      const n = wunsch[j].length, m = mesh(kleinGeranie(wahl));
      m.position.set(platzX(da.length, n), boden.position.y + boden.scale.y, 0);
      m.rotation.y = da.length * 2;
      box.add(m);
      const gut = wunsch[j][da.length] === wahl;
      wort = gut ? '✅' : '❌ Falsche Farbe';
      if (gut) punkte[j] += 0.5 / n;
      da.push(wahl);
      if (da.length === n) { schritt = 'wasser'; fuell = 0; marke = 0.55 + Math.random() * 0.2; kaesten.push(da); }
    },
    update(dt, input) {
      if (ende) { if ((ende -= dt) <= 0) { const w = punkte.reduce((a, b) => a + b, 0) / ANZ.length - Math.max(0, zeit - 60) * 0.006; fertig(w > 0.82 ? 3 : w > 0.6 ? 2 : w > 0.35 ? 1 : 0, kaesten); } return; }
      zeit += dt;
      if (pause > 0) { if ((pause -= dt) <= 0 && schritt === 'zu') neu(); return; }
      for (const m of hand) m.visible = false;
      strahl.visible = haelt;
      if (schritt === 'pflanzen') {
        if (input.hit('KeyA') || input.hit('ArrowLeft')) wahl = (wahl + 2) % 3;
        if (input.hit('KeyD') || input.hit('ArrowRight')) wahl = (wahl + 1) % 3;
        const m = hand[wahl];
        m.visible = true;
        m.position.set(platzX(da.length, wunsch[j].length), KH + 0.1 + Math.sin(zeit * 5) * 0.008, 0);
      } else if (haelt) {
        fuell = Math.min(1.08, fuell + dt * (schritt === 'erde' ? 0.42 : 0.5));
        strahl.material.color.setHex(schritt === 'erde' ? 0x5a4030 : 0x9fd4f0);
        strahl.position.x = Math.sin(zeit * 3) * 0.26;
        if (schritt === 'erde') boden.scale.y = Math.max(0.004, Math.min(1.08, fuell) * KH * 1.02);
        if (!input.down('KeyE') || fuell >= 1.08) { // losgelassen
          haelt = false; strahl.visible = false;
          const p = messen(); punkte[j] += p * 0.25;
          wort = p === 1 ? '✅ Genau richtig' : fuell > marke ? (schritt === 'erde' ? '❌ Übergelaufen' : '❌ Ersäuft') : p ? '👍 Knapp' : '❌ Zu wenig';
          if (schritt === 'erde') { schritt = 'pflanzen'; } else { schritt = 'zu'; pause = 0.7; }
        }
      }
    },
    hud: () => `Kasten ${Math.min(j + 1, 3)} / 3 · Bestellt: <span style="font-size:20px;letter-spacing:3px">${(wunsch[Math.min(j, 2)]).map((f, i) => (schritt === 'pflanzen' && i === da.length ? `<u>${FARBEN[f][2]}</u>` : FARBEN[f][2])).join('')}</span> ${wort}`
      + (schritt === 'pflanzen' ? `<br>In der Hand: ${FARBEN[wahl][2]} ${FARBEN[wahl][0]}` : balken(fuell / 1.08, marke / 1.08, (marke + 0.13) / 1.08, schritt === 'erde' ? '#a8703a' : '#7fc4f0')) + `<small> · ${Math.round(zeit)} s (gut: unter 60 s)</small>`,
  };
}

// ---------- Winter: Adventskranz binden ----------
export function zeigeKranz(g, w) { g.add(mesh(geo('kranzfertig' + w.map((x) => Math.round(x * 50)).join('_'), (k, r) => { kranzBau(k, r, 1); kerzen(k, w, true); }))); }
function kranz(g, fertig) {
  const N = 90, dreh = new THREE.Group();
  dreh.position.y = 0.02;
  g.add(dreh);
  dreh.add(mesh(geo('strohrohling', (k) => { k.add(new THREE.TorusGeometry(0.19, 0.035, 6, 24).rotateX(Math.PI / 2), 0xc8a565, 0, 0.045, 0); })));
  const nadel = geo('kranznadel', (k) => { for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(0.014, 0.1, 3).rotateZ(Math.PI / 2 - 0.5), 0xffffff, 0, 0, (i - 1) * 0.012, 0, i - 1); });
  const im = new THREE.InstancedMesh(nadel, lam(0xffffff, { vertexColors: true }), N);
  const r = lauf(77), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.283, b = i * 2.1; o.position.set(Math.cos(a) * (0.19 + Math.cos(b) * 0.045), 0.05 + Math.sin(b) * 0.045, Math.sin(a) * (0.19 + Math.cos(b) * 0.045)); o.rotation.set(0, -a + Math.PI / 2 + (r() - 0.5), 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(TANNE[i % 4])); }
  im.count = 0; im.castShadow = true; im.frustumCulled = false;
  dreh.add(im);
  const kerze = () => mesh(geo('kerze', (k) => { const t = new Kit(); kerzen(t, [0], true); for (const p of t.parts) { p.translate(-0.19, 0, 0); k.parts.push(p); } }));
  const vor = kerze(); vor.visible = false; vor.position.set(0, 0.1, 0.19); g.add(vor);
  let phase = 'wickeln', span = 0.3, fort = 0, letzte = '', risse = 0, zeit = 0, ende = 0, wort = '', w = [];
  const guete = () => { // Abstände der Kerzen: Abweichung von je 90°
    const s = [...w].sort((a, b) => a - b); let f = 0;
    for (let i = 0; i < 4; i++) f = Math.max(f, Math.abs((i < 3 ? s[i + 1] - s[i] : s[0] + Math.PI * 2 - s[3]) - Math.PI / 2));
    return f;
  };
  return {
    hint: () => (phase === 'wickeln' ? 'A/D: Draht links/rechts wickeln' : 'E: Kerze aufstecken'),
    e() {
      if (phase !== 'kerzen' || ende) return;
      const a = ((Math.PI / 2 + dreh.rotation.y) % 6.283 + 6.283) % 6.283; // vorn (+z) im Kranz
      if (w.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.35)) { wort = '❌ Zu nah an der letzten Kerze'; return; }
      w.push(+a.toFixed(3));
      const k = kerze(); k.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19); dreh.add(k);
      wort = '';
      if (w.length === 4) { ende = 1.6; vor.visible = false; const f = guete(); wort = f < 0.2 ? '✅ Schön gleichmäßig!' : f < 0.45 ? '👍 Fast gleichmäßig' : '❌ Ein bisschen schief verteilt'; }
    },
    update(dt, input) {
      zeit += dt;
      if (ende) { dreh.rotation.y += dt * 0.5; if ((ende -= dt) <= 0) { const f = guete(), p = (f < 0.2 ? 1 : f < 0.45 ? 0.6 : 0.2) + (risse ? 0.6 / risse : 1) * 0.6 + (zeit < 45 ? 0.4 : zeit < 70 ? 0.2 : 0); fertig(p > 1.65 ? 3 : p > 1.05 ? 2 : p > 0.55 ? 1 : 0, w); } return; }
      if (phase === 'wickeln') {
        const a = input.hit('KeyA') || input.hit('ArrowLeft'), d = input.hit('KeyD') || input.hit('ArrowRight');
        if (a || d) { const t = a ? 'A' : 'D'; if (t !== letzte) { span += 0.15; letzte = t; } else wort = 'Immer abwechseln: A – D – A – D'; }
        span = Math.max(0, span - dt * (0.36 + span * 0.35));
        if (span > 0.97) { risse++; span = 0; fort = Math.max(0, fort - 0.08); wort = '💥 Draht gerissen – langsamer!'; }
        const gut = span > 0.42 && span < 0.78;
        if (gut) { fort += dt / 13; if (wort.startsWith('I')) wort = ''; }
        dreh.rotation.y -= dt * (gut ? 0.9 : span * 0.4);
        im.count = Math.round(clamp(fort, 0, 1) * N);
        if (fort >= 1) { phase = 'kerzen'; wort = '✅ Fertig gewickelt!'; }
      } else { dreh.rotation.y -= dt * 0.75; vor.visible = true; vor.position.y = 0.1 + Math.sin(zeit * 5) * 0.01; }
    },
    hud: () => (phase === 'wickeln' ? `Abwechselnd A und D drücken – die Drahtspannung im Grünen halten.${balken(span, 0.42, 0.78, span > 0.78 ? '#ff6b4a' : '#ffd400')}Kranz: ${Math.round(clamp(fort, 0, 1) * 100)} %` : `Vier Kerzen mit gleichem Abstand – drück E, wenn die richtige Stelle vorn ist. Kerze ${Math.min(4, w.length + 1)} / 4`) + (wort && `<br>${wort}`),
  };
}

// ---------- Herbst: Grabgesteck stecken ----------
function gesteckSpiel(g, fertig) {
  g.add(mesh(geo('steckmasse', (k) => { k.add(new THREE.SphereGeometry(0.2, 14, 7, 0, 6.283, 0, Math.PI / 2).scale(1.15, 0.5, 0.8), 0x5a6a34, 0, 0, 0); k.add(new THREE.CylinderGeometry(0.2, 0.17, 0.03, 16).scale(1.15, 1, 0.8), 0x6a4a30, 0, 0.005, 0); })));
  const geist = new THREE.MeshLambertMaterial({ color: 0xffe070, transparent: true, opacity: 0.6, depthWrite: false });
  let i = -1, akt, soll, x = 0, z = 0.2, vx = 0, vz = 0, t = 0, rest = 60, summe = 0, wort = '', ende = 0;
  const naechstes = () => {
    if (soll) g.remove(soll);
    if (++i >= GESTECK_PLAN.length) { ende = 1.4; return; }
    const [id, sx, sz, ry = 0] = GESTECK_PLAN[i];
    akt = mesh(gesteckTeil(id)); akt.rotation.y = ry; g.add(akt);
    soll = new THREE.Mesh(gesteckTeil(id), geist); soll.rotation.y = ry; soll.position.set(sx, wulst(sx, sz), sz); g.add(soll);
    x = (Math.random() - 0.5) * 0.4; z = 0.24; vx = vz = 0; t = 0;
  };
  naechstes();
  return {
    hint: () => 'E: Stecken · W/S/A/D: Hand vor/zurück/links/rechts',
    e() {
      if (ende || !akt) return;
      const [id, sx, sz] = GESTECK_PLAN[i], d = Math.hypot(x - sx, z - sz), p = d < 0.022 ? 1 : d < 0.05 ? 0.6 : d < 0.09 ? 0.25 : 0;
      akt.position.set(x, wulst(x, z), z);
      summe += p;
      wort = (p === 1 ? '✅ Perfekt' : p === 0.6 ? '👍 Gut' : p ? '😕 Daneben' : '❌ Weit daneben') + ` (${GESTECK_NAMEN[id]})`;
      naechstes();
    },
    update(dt, input) {
      if (ende) { g.rotation.y += dt * 0.8; if ((ende -= dt) <= 0) { const w = summe / GESTECK_PLAN.length; fertig(w > 0.8 ? 3 : w > 0.55 ? 2 : w > 0.3 ? 1 : 0, null); } return; }
      t += dt;
      if ((rest -= dt) <= 0) { ende = 1; return; }
      const ax = input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']), az = input.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
      vx += (ax * 0.34 - vx) * Math.min(1, dt * 7); vz += (az * 0.34 - vz) * Math.min(1, dt * 7);
      x = clamp(x + vx * dt + Math.sin(t * 2.3) * 0.0004, -0.3, 0.3); z = clamp(z + vz * dt + Math.cos(t * 1.9) * 0.0004, -0.22, 0.28);
      akt.position.set(x, wulst(x, z) + 0.05, z);
      geist.opacity = clamp(2.1 - t, 0, 1) * 0.6; // der Platz ist nur kurz zu sehen
    },
    hud: () => `${ende ? 'Fertig!' : `Teil ${i + 1} / ${GESTECK_PLAN.length}: <b>${GESTECK_NAMEN[GESTECK_PLAN[Math.min(i, 8)][0]]}</b> – merk dir den gelben Platz, führ die Hand hin und drück E.`}<br>${Math.ceil(Math.max(0, rest))} s ${wort && '· ' + wort}`,
  };
}

// ---------- Herbst: Stufen vor dem Verkaufshaus ----------
export const STUFEN_PLATZ = [[-0.62, 0.32], [0, 0.32], [0.62, 0.32], [-0.62, -0.02], [0, -0.02], [0.62, -0.02], [-0.31, -0.36], [0.31, -0.36]]; // x, z; Höhe je Reihe
const stufenY = (z) => (z > 0.2 ? 0.26 : z > -0.2 ? 0.56 : 0.86);
export const DEKO = [['kuerbis', 'Kürbis', '🎃', 1.5], ['heide', 'Heide', '🌾', 1.25], ['chrygelb', 'Chrysantheme gelb', '🟡', 1.05], ['chrylila', 'Chrysantheme lila', '🟣', 1.05]];
const dekoTeil = (f, i) => { const m = mesh(pflanze(DEKO[f][0])), [x, z] = STUFEN_PLATZ[i]; m.scale.setScalar(DEKO[f][3]); m.position.set(x, stufenY(z), z); m.rotation.y = i * 1.7; return m; };
export function zeigeStufen(g, belegung) { belegung.forEach((f, i) => { if (f != null) g.add(dekoTeil(f, i)); }); }
function stufen(g, fertig) {
  const muster = Array.from({ length: 8 }, (_, i) => i % 4).sort(() => Math.random() - 0.5), vorlage = new THREE.Group(), meins = [];
  zeigeStufen(vorlage, muster);
  g.add(vorlage);
  let t = 8, wahl = 0, wort = '', ende = 0, zeit = 0, nochmal = 1, gut = 0;
  const hand = DEKO.map((_, f) => { const m = dekoTeil(f, 0); m.visible = false; g.add(m); return m; });
  const pfeil = teil(g, new THREE.ConeGeometry(0.05, 0.12, 4).rotateX(Math.PI), lam(0xffd400, { emissive: 0x806000 }), 0, 0, 0);
  pfeil.visible = false;
  return {
    hint: () => (t > 0 ? 'E: Gemerkt – los!' : `A/D: Pflanze zurück/weiter · E: Hinstellen${nochmal ? ' · R: Vorlage nochmal zeigen' : ''}`),
    e() {
      if (ende) return;
      if (t > 0) { t = 0; return; }
      const i = meins.length;
      g.add(dekoTeil(wahl, i));
      if (muster[i] === wahl) { gut++; wort = '✅'; } else wort = '❌';
      meins.push(wahl);
      if (meins.length === 8) { ende = 1.5; pfeil.visible = false; wort = gut === 8 ? '✅ Genau wie die Vorlage!' : `${gut} von 8 wie die Vorlage`; }
    },
    update(dt, input) {
      if (ende) { for (const m of hand) m.visible = false; if ((ende -= dt) <= 0) fertig(gut === 8 ? 3 : gut >= 6 ? 2 : gut >= 4 ? 1 : 0, meins); return; }
      zeit += dt;
      if (t > 0) t -= dt;
      else if (nochmal && input.hit('KeyR')) { nochmal = 0; t = 3; }
      vorlage.visible = t > 0;
      if (t <= 0) {
        if (input.hit('KeyA') || input.hit('ArrowLeft')) wahl = (wahl + 3) % 4;
        if (input.hit('KeyD') || input.hit('ArrowRight')) wahl = (wahl + 1) % 4;
      }
      const [x, z] = STUFEN_PLATZ[meins.length];
      hand.forEach((m, f) => { m.visible = t <= 0 && f === wahl; m.position.set(x, stufenY(z) + 0.1 + Math.sin(zeit * 5) * 0.02, z); });
      pfeil.visible = t <= 0; pfeil.position.set(x, stufenY(z) + 0.62 + Math.sin(zeit * 5) * 0.03, z);
    },
    hud: () => (t > 0 ? `So soll es aussehen – gut merken! Noch ${Math.ceil(t)} s` : `Aus dem Kopf nachstellen, von unten links nach oben: ${Math.min(8, meins.length + 1)} / 8<br>In der Hand: ${DEKO[wahl][2]} ${DEKO[wahl][1]} ${wort}`),
  };
}

const SPIELE = { pikieren, kasten, kranz, gesteck: gesteckSpiel, stufen };

// rahmen: { group (Blick des Spielers nach −z, rechts = +x), cam, look (lokal), stand: [x, z] (Welt), facing }
export class Tischspiel {
  constructor(ctx, zeigeHud) { this.ctx = ctx; this.zeigeHud = zeigeHud; this.lauf = null; this.angebot = null; }
  get busy() { return !!this.lauf; }
  // was gerade am Tisch wartet: { spiel, rahmen, name, los?(), fertig(sterne, ergebnis) }
  biete(a) { this.angebot = a; }
  nah(player) { const a = this.angebot; return a && !player.car && Math.hypot(player.pos.x - a.rahmen.stand[0], player.pos.z - a.rahmen.stand[1]) < 1.8; }
  hint(player) { return this.lauf ? this.lauf.s.hint() : this.nah(player) ? `E: ${this.angebot.name}` : ''; }
  use(player) {
    if (this.lauf) { this.lauf.s.e(); return true; }
    if (!this.nah(player)) return false;
    const a = this.angebot, g = new THREE.Group(), v = new THREE.Vector3();
    a.los?.();
    a.rahmen.group.add(g);
    a.rahmen.group.updateWorldMatrix(true, false);
    const w = (p) => a.rahmen.group.localToWorld(v.set(...p)).toArray();
    [player.pos.x, player.pos.z] = a.rahmen.stand;
    player.vel.set(0, 0);
    player.facing = a.rahmen.facing;
    player.mesh.position.x = player.pos.x; player.mesh.position.z = player.pos.z; player.mesh.rotation.y = a.rahmen.facing;
    this.ctx.cam.free = { pos: w(a.rahmen.cam), look: w(a.rahmen.look) };
    player.mesh.visible = !a.rahmen.ohneFigur; // sonst steht sie im Bild
    this.lauf = { a, g, s: SPIELE[a.spiel](g, (sterne, erg) => { this.stop(); a.fertig(sterne, erg); }) };
    return true;
  }
  stop() {
    if (!this.lauf) return;
    this.lauf.g.removeFromParent();
    this.lauf = null;
    this.angebot = null;
    delete this.ctx.cam.free;
    const m = this.ctx.player.mesh;
    m.visible = true;
    m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0);
    this.zeigeHud(null);
  }
  update(dt, input, player) {
    const l = this.lauf;
    if (!l) return;
    const t = performance.now() / 1000, m = player.mesh; // Hände arbeiten
    m.legL.rotation.x = m.legR.rotation.x = 0;
    m.armL.rotation.x = -1.0 + Math.sin(t * 4) * 0.12; m.armR.rotation.x = -1.0 - Math.sin(t * 4 + 1) * 0.12;
    l.s.update(dt, input);
    if (this.lauf) this.zeigeHud(l.a.name, l.s.hud());
  }
}
