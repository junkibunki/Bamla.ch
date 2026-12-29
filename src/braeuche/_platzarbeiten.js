// Die Arbeiten einer Schicht auf dem Campingplatz „Lug ins Land“ (campingjob.js verteilt je Schicht drei davon):
// - einweisen: Ein Wohnmobil wartet an der Einfahrt. Es fährt der Spieler:in auf den Wegen des Platzes bis zu einem
//   freien Stellplatz nach; dort winkt man es rückwärts zwischen die Hecken (W/S: zurück/vor, A/D: Heck nach
//   links/rechts, Leertaste: Halt) – gesehen wird es von hinten über den Stellplatz. Danach Stromkabel anschließen.
// - maehen: die Zeltwiese (Luftbild: große Wiese nördlich der Einfahrt) mit dem Aufsitzmäher abfahren. Die Bahnen
//   werden als helle und dunkle Streifen sichtbar; an den Zelten stehen Heringe, die man nicht erwischen darf.
// - kiosk: Badegäste stehen an der Theke an. Eis und Apfelschorle gehen sofort, Pommes brauchen Zeit in der Fritteuse
//   und verbrennen, wenn man sie vergisst. Auf dem Tablett ist Platz für vier Sachen.
// - aufsicht: am Freibad aufpassen. Wer zu weit hinausschwimmt, rennt oder in die Leute springen will, wird
//   zurückgepfiffen; wer einen Krampf hat, bekommt den Rettungsring; wer bloß winkt, wird in Ruhe gelassen.
// - becken: morgens die Überdachung aufkurbeln (gleichmäßig, sonst verkantet sie), Wasser prüfen, Liegen aufstellen;
//   abends zukurbeln und liegengebliebene Handtücher einsammeln.
// - tonnen: die richtigen Tonnen (heute Papier? Gelb? Rest?) an die Römerstraße ziehen.
// - fund: ein Kind hat etwas verloren; „kalt, warm, heiß“ führt hin.
// - feuer: abends auf der Wiese am Aussichtspunkt Holz aufschichten, anzünden und im richtigen Augenblick pusten.
//
// Jede Arbeit ist { id, name, von, bis, art: 'lang' | 'kurz' | 'zeit', text, start(), update(dt, input, player),
// ziel(), hud(), stand(), ende() } und meldet sich mit job.fertig({ gut, lohn, tipp, text }) zurück; ende() räumt auf (auch bei
// Abbruch, Neuladen und Wechsel der Jahreszeit). Die Lohntabelle steht in campingjob.js.
import * as THREE from 'three';
import { mat, box, cyl, beam, canvasTex } from '../bauteile.js';
import { buildPerson, animateWalk } from '../person.js';
import { buildBather, rectFit, toWorld } from '../camping.js';
import { speechBubble } from '../schloss.js';
import { Vehicle, KINDS } from '../vehicles.js';
import { Weg } from '../scheibenfeuer.js';
import { honk } from '../hupe.js';
import { schalter, rechteck } from '../straussi-bedienung.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const misch = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const balken = (t, n = 10) => '█'.repeat(Math.round(klemm(t, 0, 1) * n)) + '░'.repeat(n - Math.round(klemm(t, 0, 1) * n));

// ---------- Aufsitzmäher (Fahrzeug) ----------
function maeherMesh(farbe) {
  const g = new THREE.Group(), lack = new THREE.MeshLambertMaterial({ color: farbe }), dunkel = mat(0x26282a), gelb = mat(0xf0c41a);
  g.wheels = [];
  box(g, 0.62, 0.34, 0.8, lack, 0, 0.62, 0.52);                     // Haube
  box(g, 0.5, 0.2, 0.03, dunkel, 0, 0.6, 0.93);                     // Grill
  for (const s of [-1, 1]) box(g, 0.12, 0.07, 0.02, mat(0xfff6d0), s * 0.2, 0.74, 0.93);
  box(g, 0.7, 0.12, 1.5, dunkel, 0, 0.4, 0.1);                      // Rahmen
  box(g, 1.3, 0.16, 0.62, lack, 0, 0.24, 0.02);                     // Mähwerk zwischen den Achsen
  box(g, 0.7, 0.2, 0.55, lack, 0, 0.56, -0.48);                     // Kotflügel
  box(g, 0.46, 0.1, 0.42, gelb, 0, 0.72, -0.42);                    // Sitz
  box(g, 0.46, 0.42, 0.08, gelb, 0, 0.95, -0.64);
  beam(g, [0, 0.7, 0.2], [0, 1.02, 0.02], 0.05, 0.05, dunkel);
  const lenk = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 5, 14), dunkel);
  lenk.position.set(0, 1.04, 0.0); lenk.rotation.x = -1.0;
  g.add(lenk);
  const rad = (r, b, x, z, vorn) => {
    const p = new THREE.Group();
    p.position.set(x, r, z);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b, 14).rotateZ(Math.PI / 2), mat(0x1b1b1b));
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, b + 0.02, 10).rotateZ(Math.PI / 2), gelb));
    p.add(w);
    Object.assign(p, { front: vorn, wheel: w, radius: r });
    g.add(p); g.wheels.push(p);
  };
  for (const s of [-1, 1]) { rad(0.2, 0.16, s * 0.4, 0.68, true); rad(0.29, 0.26, s * 0.46, -0.5, false); }
  const f = buildPerson();
  f.legL.rotation.x = f.legR.rotation.x = -1.3; f.armL.rotation.x = f.armR.rotation.x = -0.95;
  f.position.set(0, -0.08, -0.4); f.scale.setScalar(0.95);
  g.add(f);
  g.rider = f;
  return g;
}
KINDS.maeher = { halfLen: 0.95, halfW: 0.6, wheelbase: 1.15, maxSpeed: 3.6, accel: 3.2, brake: 8, rev: 1.6, circles: [0.35, -0.35], r: 0.6,
  npcSpeed: 2, camDist: 6.5, mesh: maeherMesh, hint: 'E: Absteigen', lichtY: 0.74 };
export const MAEHER_GRUEN = 0x2f7a35;

// ---------- Zeltwiese: lokale Achsen u (entlang des Stichwegs nach Südosten) und v (nach Nordosten) ----------
const WO = [-333, 434], WU = [0.9056, 0.424], WV = [0.424, -0.9056], WH = Math.atan2(WU[0], WU[1]);
const W = (u, v) => [WO[0] + WU[0] * u + WV[0] * v, WO[1] + WU[1] * u + WV[1] * v];
export const MAEHER_PLATZ = [...W(-3.5, 3.5), WH];

// Tafel mit einem Zeichen oder mehreren als Sprite (Bestellung, Ausrufezeichen)
const zeichenTex = {};
function zeichen(text) {
  return (zeichenTex[text] ||= canvasTex(256, 100, (g) => {
    const b = Math.max(74, 30 + [...text].length * 44), x = 128 - b / 2;
    g.fillStyle = '#fffdf4'; g.strokeStyle = '#1d2633'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(x, 4, b, 70, 18); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(114, 72); g.lineTo(128, 97); g.lineTo(142, 72); g.fill(); g.stroke();
    g.fillRect(112, 62, 32, 12);
    g.font = '40px system-ui, "Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d2633';
    g.fillText(text, 128, 42);
  }));
}
function schild(parent, text, y, k = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zeichen(text), transparent: true, fog: false }));
  s.scale.set(1.6 * k, 0.62 * k, 1); s.position.y = y; s.renderOrder = 6;
  parent.add(s);
  s.zeige = (t) => { s.visible = !!t; if (t) s.material.map = zeichen(t); };
  return s;
}

export function platzarbeiten(job) {
  const { ctx, lohn: L } = job;
  const { scene, world, camping, carry, cam, player, vehicles } = ctx;
  const H = (x, z) => world.heightAt(x, z);
  const nah = (x, z, r) => Math.hypot(player.pos.x - x, player.pos.z - z) < r;
  const an = (a) => job.arbeit === a && !job.spiel; // diese Arbeit läuft und die Figur ist frei
  const ort = (a, x, z, r, hint, act, alt, voucher) => carry.spot({ x, z, r, when: () => an(a), hint, act, alt, voucher });
  const frei = (x, z, r) => !world.collide(x, z, r, H(x, z) + 0.1);
  const front = camping.kiosk.front, K = (lx, lz) => toWorld(front.x, front.z, front.h, lx, lz);
  const P = camping.pool, B = (lx, lz) => toWorld(P.cx, P.cz, P.h, lx, lz), hu = P.hu, hv = P.hv;
  const stelle = (o, x, z, h) => { o.position.set(x, H(x, z), z); if (h != null) o.rotation.y = h; };

  // ============================== Einweisen ==============================
  const einweisen = (() => {
    const WARTE = [-349, 498.4], NAMEN = ['S34', 'R83', 'P75', 'P52', 'E05'];
    const GAESTE = ['Grüezi! Mir chömed us Züri. Wo dörfe mer ane?', 'Goeiedag! Waar mogen we staan?', 'Moin aus Kiel! Wo dürfen wir denn hin?',
      'Bonjour ! Où est notre place ?', 'Grüß Gottle! Wo derfet mir na?'];
    const a = { id: 'einweisen', name: 'Gäste einweisen', von: 8, bis: 20, art: 'lang',
      text: 'An der Einfahrt wartet ein Wohnmobil. Geh voraus zum Stellplatz und wink es rückwärts hinein.' };
    let plaetze = null, letzter = null, wm = null, blase = null, saeule = null, rahmen = null, kabel = null, st = null;

    // Stellplatz als Rechteck; Kopfende (+z lokal) zeigt zum Weg
    function platz(name) {
      const p = camping.camp.pitches.find((q) => q.name === name);
      if (!p) return null;
      const r = rectFit(p.pts.slice(0, -1)), [cx, cz] = r.c, w = camping.nearestRoadPoint(cx, cz);
      const best = [[r.u, r.hu, r.hv], [r.v, r.hv, r.hu]].flatMap(([d, hl, hw]) => [1, -1].map((s) => ({ d: [d[0] * s, d[1] * s], hl, hw })))
        .sort((p1, p2) => (p2.d[0] - p1.d[0]) * (w[0] - cx) + (p2.d[1] - p1.d[1]) * (w[1] - cz))[0];
      return frei(cx, cz, 1.6) && { name, cx, cz, h: Math.atan2(best.d[0], best.d[1]), hl: best.hl, hw: best.hw, weg: w };
    }
    // kürzester Weg auf den Platzwegen (Knoten: gemeinsame Punkte der OSM-Wege; verbaute Stücke fallen weg)
    let netz = null;
    function route(von, bis) {
      if (!netz) {
        netz = new Map();
        const k = (p) => p.join(','), dran = (p, q, l) => { if (!netz.has(k(p))) netz.set(k(p), { p, n: [] }); netz.get(k(p)).n.push([k(q), l]); };
        for (const r of camping.roads) if (r.type === 'service') for (let i = 1; i < r.pts.length; i++) {
          const p = r.pts[i - 1], q = r.pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          let zu = false;
          for (let s = 0; s <= l && !zu; s += 1) zu = !frei(p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l, 1.2);
          if (!zu) { dran(p, q, l); dran(q, p, l); }
        }
      }
      let start = null, bd = Infinity;
      for (const [k, { p }] of netz) { const d = Math.hypot(p[0] - von[0], p[1] - von[1]); if (d < bd) { bd = d; start = k; } }
      const dist = new Map([[start, 0]]), vor = new Map(), offen = new Set([start]);
      while (offen.size) {
        let k = null;
        for (const o of offen) if (k === null || dist.get(o) < dist.get(k)) k = o;
        offen.delete(k);
        for (const [n, l] of netz.get(k).n) if (dist.get(k) + l < (dist.get(n) ?? Infinity)) { dist.set(n, dist.get(k) + l); vor.set(n, k); offen.add(n); }
      }
      // Ziel liegt auf einer Kante: über das nähere Ende
      let best = null;
      for (const [k, { p, n }] of netz) for (const [m, l] of n) {
        const q = netz.get(m).p, t = klemm(((bis[0] - p[0]) * (q[0] - p[0]) + (bis[1] - p[1]) * (q[1] - p[1])) / (l * l || 1), 0, 1);
        const ab = Math.hypot(p[0] + (q[0] - p[0]) * t - bis[0], p[1] + (q[1] - p[1]) * t - bis[1]);
        if (ab < 1 && dist.has(k) && (!best || dist.get(k) + l * t < best.d)) best = { d: dist.get(k) + l * t, k };
      }
      if (!best) return null;
      const pts = [bis];
      for (let k = best.k; k; k = vor.get(k)) pts.unshift(netz.get(k).p);
      return new Weg(pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05));
    }
    const projektion = (w, x, z) => { // Meter entlang des Wegs, die (x, z) am nächsten liegen
      let best = 0, bd = Infinity;
      for (let s = 0; s <= w.len; s += 1) { const [px, pz] = w.at(s), d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = s; } }
      return best;
    };

    function baue() {
      wm = new Vehicle(scene, 'wohnmobil', ...WARTE, 0, 0x2a6a9a);
      blase = speechBubble(wm.mesh, 'Wohnmobil-Gäste');
      blase.sprite.position.y = 4.4;
      saeule = new THREE.Group(); // Stromsäule
      box(saeule, 0.24, 1.0, 0.24, mat(0x3a6a4a), 0, 0.5, 0); box(saeule, 0.28, 0.06, 0.28, mat(0x26302a), 0, 1.03, 0);
      for (const y of [0.55, 0.78]) cyl(saeule, 0.05, 0.05, 0.04, mat(0x2a6ac8), 0, y, 0.13).rotation.x = Math.PI / 2;
      rahmen = new THREE.Group(); // weiße Schnur, wo das Wohnmobil stehen soll
      scene.add(saeule, rahmen);
      a.wmOrt = ort(a, ...WARTE, 5, () => (st?.p === 'warte' ? 'E: Begrüßen und vorausgehen' : st?.p === 'strom' && st.kabel ? 'E: Strom anschließen' : ''), () => (st.p === 'warte' ? los() : strom()));
      a.saeuleOrt = ort(a, 0, 0, 1.8, () => (st?.p === 'strom' && !st.kabel ? 'E: Stromkabel nehmen' : ''), () => { st.kabel = true; carry.toast('🔌 Kabel in der Hand – jetzt zur Seite des Wohnmobils'); });
    }
    const sag = (t, s = 5) => { blase.say(t); st.sag = s; };
    function los() {
      st.p = 'folgt';
      sag('Super, ich fahr dir nach!');
      job.funk(`Stellplatz ${st.z.name} isch frei. Gang vorus, aber nit z schnell!`);
    }
    function strom() {
      const z = st.z, p0 = saeule.position, [sx, sz] = toWorld(wm.x, wm.z, wm.heading, -1.17, -1.8);
      kabel?.removeFromParent();
      kabel = new THREE.Group();
      const y0 = p0.y + 0.6, y1 = H(sx, sz) + 0.9, m = [(p0.x + sx) / 2, Math.min(y0, y1) - 0.45, (p0.z + sz) / 2];
      beam(kabel, [p0.x, y0, p0.z], m, 0.035, 0.035, mat(0xe07a1a)); beam(kabel, m, [sx, y1, sz], 0.035, 0.035, mat(0xe07a1a));
      scene.add(kabel);
      const gut = st.gut && st.hecke < 3, tipp = st.gut && !st.hecke ? 2 : gut ? 1 : 0;
      sag(tipp === 2 ? 'Perfekt! Danke, stimmt so!' : gut ? 'Danke, passt!' : 'Na ja … steht halt.', 8);
      rahmen.visible = false;
      job.fertig({ gut, lohn: L.einweisen, tipp, text: gut ? `Das Wohnmobil steht auf ${z.name}` : `Das Wohnmobil steht auf ${z.name} – aber wie …` });
    }

    // Rückwärts einwinken (campingjob.js hält die Figur an, solange job.spiel gesetzt ist)
    const ZIEL = () => -st.z.hl + 3.35 + 0.45; // Mitte des Wohnmobils, Heck knapp vor der hinteren Hecke
    const lokal = () => { const { cx, cz, h } = st.z, dx = wm.x - cx, dz = wm.z - cz; return { x: Math.cos(h) * dx - Math.sin(h) * dz, z: Math.sin(h) * dx + Math.cos(h) * dz, w: wrap(wm.heading - h) }; };
    const winken = {
      hint: () => 'W/S: zurück/vor · A/D: Heck nach links/rechts · Leertaste: Halt, steht!',
      start() {
        const { cx, cz, h, hl } = st.z, [px, pz] = toWorld(cx, cz, h, 0, -hl - 1.3), [ox, oz] = toWorld(cx, cz, h, 0, -hl - 5.6), [bx, bz] = toWorld(cx, cz, h, 0, 2);
        player.pos.set(px, 0, pz);
        player.facing = h;
        cam.free = { pos: [ox, H(cx, cz) + 7.6, oz], look: [bx, H(cx, cz) + 0.6, bz] };
        cam.yaw = h + Math.PI;
      },
      update(dt, input) {
        const vor = input.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']), quer = input.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);
        st.v += (vor * 1.25 - st.v) * Math.min(1, dt * 2.6);        // der Fahrer reagiert mit etwas Verzug
        st.lenk += (quer * 0.55 - st.lenk) * Math.min(1, dt * 3.2);
        wm.heading += (st.v * Math.tan(st.lenk) / 3.9) * dt;
        wm.x += Math.sin(wm.heading) * st.v * dt; wm.z += Math.cos(wm.heading) * st.v * dt;
        wm.steer = st.lenk; wm.speed = st.v;
        const m = player.mesh, t = performance.now() / 1000; // Zeichen geben
        m.position.set(player.pos.x, H(player.pos.x, player.pos.z), player.pos.z); m.rotation.set(0, player.facing, 0);
        m.legL.rotation.x = m.legR.rotation.x = 0;
        m.armL.rotation.x = -1.6 + (vor ? Math.sin(t * 7) * 0.7 : 0); m.armR.rotation.x = -1.6 + (vor ? Math.sin(t * 7) * 0.7 : 0);
        m.armL.rotation.z = quer > 0 ? 1.2 : 0.15; m.armR.rotation.z = quer < 0 ? -1.2 : -0.15;
        const q = lokal(), { hl, hw } = st.z;
        st.klemmt -= dt;
        for (const s of [-1, 1]) { // hintere Ecken gegen die Hecken
          const c = Math.cos(q.w), n = Math.sin(q.w), ex = q.x + s * 1.17 * c - 3.35 * n, ez = q.z - s * 1.17 * n - 3.35 * c;
          if (st.klemmt > 0 || !((Math.abs(ex) > hw + 0.1 && ez < hl - 0.2) || ez < -hl - 0.1)) continue;
          st.hecke++; st.klemmt = 1.6; st.v = 0.9;
          wm.x += Math.sin(wm.heading) * 0.35; wm.z += Math.cos(wm.heading) * 0.35;
          sag(pick(['Halt! D Hecke!', 'Oh nein, das kratzt!', 'Stopp, stopp, stopp!']), 2.5);
          ctx.quests.toast('🌿 Rums – die Hecke! Kurz vor (S) und neu ansetzen', 3);
          break;
        }
        const drin = q.z < hl - 3.35 + 1.2;
        if (drin && input.hit('Space')) {
          st.gut = Math.abs(q.x) < 0.6 && Math.abs(q.w) < 0.13 && Math.abs(q.z - ZIEL()) < 1.0;
          st.v = 0; wm.speed = wm.steer = 0;
          m.armL.rotation.z = m.armR.rotation.z = 0;
          job.setSpiel(null);
          st.p = 'strom';
          sag(st.gut ? 'Eins a eingeparkt!' : 'Steht … irgendwie.', 4);
          ctx.quests.toast(st.gut ? '✋ Halt – steht wie eine Eins! Jetzt noch der Strom' : '✋ Halt – ein bisschen schief, aber es steht. Jetzt noch der Strom', 4);
          const [kx, kz] = toWorld(wm.x, wm.z, wm.heading, -2.6, -1.2);
          Object.assign(a.wmOrt, { x: kx, z: kz, r: 2.2 });
        }
      },
    };

    Object.assign(a, {
      stand: () => st,
      wm: () => wm,
      start() {
        if (!wm) baue();
        plaetze ??= NAMEN.map(platz).filter(Boolean);
        const z = pick(plaetze.filter((p) => p !== letzter)), g = pick(GAESTE);
        letzter = z;
        const weg = route(WARTE, z.weg);
        st = { p: 'warte', z, weg, s: 0, v: 0, lenk: 0, hecke: 0, klemmt: 0, kabel: false, sag: 0, warte: 0, gast: g };
        kabel?.removeFromParent();
        const [x1, z1] = weg.at(2);
        Object.assign(wm, { x: WARTE[0], z: WARTE[1], heading: Math.atan2(x1 - WARTE[0], z1 - WARTE[1]), speed: 0, steer: 0 });
        wm.mesh.visible = true;
        Object.assign(a.wmOrt, { x: WARTE[0], z: WARTE[1], r: 5 });
        const [sx, sz] = toWorld(z.cx, z.cz, z.h, -z.hw + 0.45, -z.hl + 1.2);
        stelle(saeule, sx, sz, z.h); saeule.visible = true;
        Object.assign(a.saeuleOrt, { x: sx, z: sz });
        rahmen.clear();
        const c = ZIEL(), ecken = [[-1.45, c - 3.6], [1.45, c - 3.6], [1.45, c + 3.6], [-1.45, c + 3.6]].map(([x, y]) => { const [wx, wz] = toWorld(z.cx, z.cz, z.h, x, y); return [wx, H(wx, wz) + 0.07, wz]; });
        ecken.forEach((p, i) => { beam(rahmen, p, ecken[(i + 1) % 4], 0.09, 0.03, mat(0xf6f6f0)).castShadow = false; });
        rahmen.visible = true;
      },
      update(dt) {
        if (st.p === 'warte' && nah(wm.x, wm.z, 14) && !st.gruss) { st.gruss = true; sag(st.gast, 6); }
        if (st.p === 'folgt') {
          const w = st.weg, d = Math.hypot(player.pos.x - wm.x, player.pos.z - wm.z), voraus = projektion(w, player.pos.x, player.pos.z);
          const mit = d < 30 && (voraus > st.s + 4 || voraus > w.len - 3);
          st.warte = mit ? 0 : st.warte + dt;
          if (st.warte > 7) { st.warte = -8; honk('hupe', klemm(20 / (d + 8), 0, 1)); sag(pick(['Hallo? Wo geht’s lang?', 'Nicht so schnell!', 'Hup, hup! Wo bisch?']), 4); }
          st.v += ((mit ? (d > 10 ? 6 : 4) : 0) - st.v) * Math.min(1, dt * 2);
          st.s = Math.min(w.len, st.s + st.v * dt);
          const [x, z] = w.at(st.s), [vx, vz] = w.at(st.s + 3), [rx, rz] = w.at(st.s - 2);
          wm.speed = st.v;
          wm.heading += wrap(Math.atan2(vx - rx, vz - rz) - wm.heading) * Math.min(1, dt * 3);
          wm.x = x; wm.z = z;
          if (st.s >= w.len - 0.6) { // ausholen, um rückwärts hineinzufahren
            const q = st.z, [ax, az] = toWorld(q.cx, q.cz, q.h, (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9), q.hl + 4.6);
            Object.assign(st, { p: 'schwenk', t: 0, von: [wm.x, wm.z, wm.heading], nach: [ax, az, q.h + (Math.random() - 0.5) * 0.5], v: 0 });
          }
        } else if (st.p === 'schwenk') {
          st.t = Math.min(1, st.t + dt / 2.6);
          const k = st.t * st.t * (3 - 2 * st.t), { von, nach } = st;
          wm.x = von[0] + (nach[0] - von[0]) * k; wm.z = von[1] + (nach[1] - von[1]) * k;
          wm.heading = von[2] + wrap(nach[2] - von[2]) * k;
          wm.speed = 1.5;
          if (st.t === 1) {
            if (player.car || !nah(st.z.cx, st.z.cz, 18)) { wm.speed = 0; if (!st.ruf) { st.ruf = true; sag('Kannst du mich einwinken?', 6); } } // erst aussteigen und herkommen
            else { st.p = 'winken'; job.setSpiel(winken); }
          }
        }
      },
      immer(dt) { // auch nach der Arbeit: steht auf seinem Platz, man läuft nicht hindurch
        if (!wm?.mesh.visible) return;
        if (st.sag > 0 && (st.sag -= dt) <= 0) blase.sprite.visible = false;
        wm.sync(dt, world);
        if (job.arbeit !== a) wm.speed = 0;
        const q = !job.spiel && !player.car && wm.pushOut(player.pos.x, player.pos.z, 0.4);
        if (q) { player.pos.x += q[0]; player.pos.z += q[1]; }
      },
      ziel() {
        if (st.p === 'strom') return st.kabel ? [a.wmOrt.x, a.wmOrt.z, 'Steckdose am Wohnmobil'] : [a.saeuleOrt.x, a.saeuleOrt.z, 'Stromsäule'];
        return st.p === 'warte' ? [wm.x, wm.z, 'Wohnmobil an der Einfahrt'] : [st.z.cx, st.z.cz, `Stellplatz ${st.z.name}`];
      },
      hud() {
        if (st.p === 'winken') {
          const q = lokal(), rest = q.z - ZIEL(), rechts = -q.x, grad = Math.round(Math.abs(q.w) * 57.3);
          return `🚐 Noch ${Math.max(0, rest).toFixed(1).replace('.', ',')} m · ${Math.abs(rechts) < 0.25 ? 'mittig ✔' : `${Math.abs(rechts).toFixed(1).replace('.', ',')} m zu weit ${rechts > 0 ? 'rechts' : 'links'}`} · ${grad < 4 ? 'gerade ✔' : `${grad}° schief`}${st.hecke ? ` · 🌿 ${st.hecke}` : ''}`;
        }
        if (st.p === 'warte') return '🚐 Das Wohnmobil wartet oben an der Einfahrt, hinter der Rezeption';
        if (st.p === 'strom') return st.kabel ? '🔌 Kabel am Wohnmobil anschließen' : '🔌 Kabel an der Stromsäule holen';
        return st.p === 'schwenk' && st.ruf ? '🚐 Es wartet auf dem Weg – geh zum Stellplatz und wink es ein' : `🚐 Zum Stellplatz ${st.z.name} lotsen${st.warte > 2 ? ' – es kommt nicht hinterher, warte kurz!' : ''}`;
      },
      ende(abbruch) { if (abbruch && wm) { wm.mesh.visible = false; if (st) st.p = 'aus'; saeule.visible = rahmen.visible = false; kabel?.removeFromParent(); } },
    });
    return a;
  })();

  // ============================== Rasen mähen ==============================
  const maehen = (() => {
    const LU = 18, LV = 13, PPM = 16, ZELLE = 0.5, NU = LU / ZELLE, NV = LV / ZELLE, HERING = 1.95, FERTIG = 0.9;
    const a = { id: 'maehen', name: 'Rasen mähen', von: 9, bis: 20, art: 'lang',
      text: 'Auf der Zeltwiese steht das Gras zu hoch. Nimm den Aufsitzmäher – aber pass auf die Heringe auf!' };
    let st = null, netz = null, tex = null, halme = null, zelte = null, g2d = null;
    const o = new THREE.Object3D(), NULL = new THREE.Matrix4().makeScale(0, 0, 0);

    function baue() {
      const c = document.createElement('canvas');
      c.width = LU * PPM; c.height = LV * PPM;
      g2d = c.getContext('2d');
      tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      netz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, LU, LV), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      netz.receiveShadow = true;
      const halm = new THREE.ConeGeometry(0.09, 0.36, 3).translate(0, 0.16, 0);
      halme = new THREE.InstancedMesh(halm, new THREE.MeshLambertMaterial({ color: 0xffffff }), 850);
      halme.frustumCulled = false;
      zelte = new THREE.Group();
      scene.add(netz, halme, zelte);
    }
    function zelt(u, v, farbe) {
      const g = new THREE.Group(), [x, z] = W(u, v);
      const k = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: farbe }));
      k.scale.set(1.15, 1.15, 1.35); k.castShadow = true;
      g.add(k);
      box(g, 0.6, 0.75, 0.05, mat(0x2a2a2a), 0, 0.38, 1.24);
      for (let i = 0; i < 6; i++) { // Abspannleinen mit Heringen
        const w = 0.5 + (i * Math.PI) / 3, c = Math.cos(w), s = Math.sin(w);
        beam(g, [c * 0.95, 0.75, s * 1.1], [c * 1.8, 0.04, s * 1.8], 0.02, 0.02, mat(0xf2e24a)).castShadow = false;
        box(g, 0.05, 0.16, 0.05, mat(0xd8402a), c * 1.8, 0.07, s * 1.8);
      }
      stelle(g, x, z, WH + Math.random() * 2);
      zelte.add(g);
      return { u, v, g, wackel: 0 };
    }
    // Spielwiese der Runde: 1 = steht hoch, 0 = gemäht, 2 = zählt nicht (an den Zelten)
    function neu() {
      if (!netz) baue();
      const u0 = pick([0, 6, 13]), v0 = pick([2, 4]);
      zelte.clear();
      st = { p: 'hin', u0, v0, feld: new Uint8Array(NU * NV), zahl: 0, weg: 0, t: 0, schaden: 0, pause: 0, kratz: 0, zelte: [] };
      const plaetze = misch([[4.5, 4], [9, 9], [13.5, 4.5], [4, 9], [14, 8.8]]).slice(0, 2);
      for (const [u, v] of plaetze) st.zelte.push(zelt(u0 + u + Math.random() - 0.5, v0 + v + Math.random() - 0.5, pick([0x2f7a3a, 0x3a5fa0, 0xd0802a, 0xb83a2a, 0x2a8a8a])));
      const p = netz.geometry.attributes.position, uv = netz.geometry.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i) * LU, v = uv.getY(i) * LV, [x, z] = W(u0 + u, v0 + v);
        p.setXYZ(i, x, H(x, z) + 0.05, z);
      }
      p.needsUpdate = true;
      netz.geometry.computeVertexNormals();
      netz.geometry.computeBoundingSphere();
      g2d.fillStyle = '#5b7a2e'; g2d.fillRect(0, 0, LU * PPM, LV * PPM);
      for (let i = 0; i < 2600; i++) { g2d.fillStyle = pick(['#4f6d28', '#688a35', '#7d9440', '#56742b']); g2d.fillRect(Math.random() * LU * PPM, Math.random() * LV * PPM, 2, 4); }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const u = u0 + (i + 0.5) * ZELLE, v = v0 + (j + 0.5) * ZELLE, zu = st.zelte.some((q) => Math.hypot(q.u - u, q.v - v) < HERING + 0.75);
        st.feld[j * NU + i] = zu ? 2 : 1;
        if (!zu) st.zahl++;
      }
      st.halm = [];
      const farbe = new THREE.Color();
      for (let i = 0; i < halme.count; i++) {
        const u = Math.random() * LU, v = Math.random() * LV, [x, z] = W(u0 + u, v0 + v), s = 0.7 + Math.random() * 0.8;
        const drin = st.zelte.some((q) => Math.hypot(q.u - u0 - u, q.v - v0 - v) < 1.3);
        o.position.set(x, H(x, z), z); o.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5); o.scale.set(s, drin ? 0 : s, s);
        o.updateMatrix();
        halme.setMatrixAt(i, o.matrix);
        halme.setColorAt(i, farbe.setHex(i % 23 === 0 ? 0xf6f2dc : i % 31 === 0 ? 0xf0d040 : pick([0x5f8a30, 0x7ba03c, 0x4f7a2a, 0x8aa648]))); // Gänseblümchen, Löwenzahn
        const k = Math.floor(v / ZELLE) * NU + Math.floor(u / ZELLE);
        (st.halm[k] ||= []).push(i);
      }
      halme.instanceMatrix.needsUpdate = halme.instanceColor.needsUpdate = true;
      netz.visible = halme.visible = zelte.visible = true;
      tex.needsUpdate = true;
    }
    function maehe(v) { // Schnitt unter dem Mähwerk, 1,5 m breit
      const dx = v.x - WO[0], dz = v.z - WO[1], u = dx * WU[0] + dz * WU[1] - st.u0, w = dx * WV[0] + dz * WV[1] - st.v0;
      if (u < -1 || w < -1 || u > LU + 1 || w > LV + 1) return;
      const fu = v.fx * WU[0] + v.fz * WU[1], fv = v.fx * WV[0] + v.fz * WV[1]; // Fahrtrichtung in Feldkoordinaten
      let neuGemaeht = false;
      for (let i = Math.max(0, Math.floor((u - 1.1) / ZELLE)); i <= Math.min(NU - 1, (u + 1.1) / ZELLE); i++) for (let j = Math.max(0, Math.floor((w - 1.1) / ZELLE)); j <= Math.min(NV - 1, (w + 1.1) / ZELLE); j++) {
        const eu = (i + 0.5) * ZELLE - u, ev = (j + 0.5) * ZELLE - w, vorn = eu * fu + ev * fv, quer = eu * fv - ev * fu;
        if (Math.abs(vorn) > 0.55 || Math.abs(quer) > 0.82) continue;
        const k = j * NU + i;
        if (st.feld[k] === 1) { st.feld[k] = 0; st.weg++; neuGemaeht = true; }
        for (const n of st.halm[k] || []) halme.setMatrixAt(n, NULL);
        if (st.halm[k]) { st.halm[k] = null; halme.instanceMatrix.needsUpdate = true; }
      }
      // Streifen: hell in die eine, dunkler in die andere Richtung
      g2d.save();
      g2d.translate(u * PPM, (LV - w) * PPM);
      g2d.rotate(Math.atan2(-fv, fu));
      g2d.fillStyle = (Math.abs(fu) > Math.abs(fv) ? fu : fv) > 0 ? '#a2d65c' : '#74ad42';
      g2d.fillRect(-0.3 * PPM, -0.8 * PPM, 0.6 * PPM, 1.6 * PPM);
      g2d.restore();
      tex.needsUpdate = true;
      return neuGemaeht;
    }
    Object.assign(a, {
      stand: () => st,
      start() { neu(); },
      update(dt) {
        const v = player.car?.kind === 'maeher' ? player.car : null;
        if (!v) return;
        if (st.p === 'hin') { st.p = 'maeht'; carry.toast('🚜 Mähwerk läuft: Fahr die hohe Wiese sauber ab, Bahn neben Bahn'); }
        if (st.p !== 'maeht') return;
        st.t += dt; st.pause -= dt;
        if (Math.abs(v.speed) > 0.3) maehe(v);
        for (const q of st.zelte) {
          const [x, z] = W(q.u, q.v), dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz) || 1, eng = HERING + 0.45;
          q.wackel = Math.max(0, q.wackel - dt); q.g.rotation.z = Math.sin(q.wackel * 18) * 0.08 * q.wackel;
          if (d > eng) continue;
          v.x += (dx / d) * (eng - d); v.z += (dz / d) * (eng - d); v.speed *= -0.4;
          if (st.pause > 0) continue;
          st.pause = 2.5; st.schaden++; q.wackel = 1.2;
          ctx.quests.toast(pick(['He! Mii Hering! (−1 €)', 'Zelt: „Aufhöre! Mir schlofe no!“ (−1 €)', 'Rrratsch – das war eine Zeltleine (−1 €)']), 4);
        }
        if (st.weg / st.zahl < FERTIG) return;
        st.p = 'fertig';
        const gut = st.schaden <= 2;
        job.fertig({ gut, lohn: Math.max(1, L.maehen - st.schaden), tipp: st.schaden ? 0 : 1.5, text: st.schaden ? `Wiese gemäht, ${st.schaden}× Hering erwischt` : 'Die Wiese ist gemäht und alle Zelte stehen noch' });
      },
      ziel() { return player.car?.kind === 'maeher' ? [...W(st.u0 + LU / 2, st.v0 + LV / 2), 'Zeltwiese'] : [job.maeher.x, job.maeher.z, 'Aufsitzmäher']; },
      hud() { return st.p === 'hin' ? '🚜 Steig auf den Aufsitzmäher an der Zeltwiese (E)' : `🚜 Gemäht: ${balken(st.weg / st.zahl / FERTIG)} ${Math.min(100, Math.floor((100 * st.weg) / st.zahl / FERTIG))} %${st.schaden ? ` · Heringe erwischt: ${st.schaden}` : ''}`; },
      ende(abbruch) { if (abbruch && netz) netz.visible = halme.visible = zelte.visible = false; },
    });
    return a;
  })();

  // ============================== Kiosk ==============================
  const kiosk = (() => {
    const WARE = { e: ['🍦', 'Eis'], p: ['🍟', 'Pommes'], s: ['🥤', 'Apfelschorle'] }, KARTE = { e: 2, p: 3.5, s: 2.5 };
    const GAESTE = 8, GEDULD = 34, TAKT = 7, GAR = 4.5, SCHWARZ = 12, PLATZ = 4, TZ = 2.35;
    const a = { id: 'kiosk', name: 'Kiosk-Schicht', von: 10, bis: 20, art: 'lang', text: 'Am Kiosk stehen sie Schlange: Eis, Pommes, Apfelschorle. Stell dich hinter die Theke.' };
    let bau = null, zu = null, pool = [], st = null, pommes = null, ablage = null;
    const reihe = (i) => K(-3.6 - i * 1.35, 3.25);

    function baue() {
      bau = new THREE.Group();
      const [x, z] = K(-3, 0);
      bau.position.set(x, H(x, z), z); bau.rotation.y = front.h; // lokal: x entlang der Hauswand, z zum Becken
      box(bau, 4.6, 0.95, 0.5, mat(0xf0ead8), 0, 0.475, TZ); box(bau, 4.8, 0.06, 0.66, mat(0x9a6a3e), 0, 0.98, TZ);
      for (let i = 0; i < 9; i++) box(bau, 0.26, 0.6, 0.02, mat(i % 2 ? 0x2d5a2a : 0xf4f4ee), -2.08 + i * 0.52, 0.5, TZ + 0.26);
      box(bau, 0.8, 0.26, 0.4, mat(0xe8f2f8), -1.9, 1.14, TZ);                                       // Eiswanne mit Kugeln
      [0xf4e2b0, 0x6a3a20, 0xe88aa0].forEach((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(c)); m.position.set(-2.12 + i * 0.22, 1.28, TZ); bau.add(m); });
      cyl(bau, 0.12, 0.12, 0.4, mat(0xd8a83a), 0.7, 1.2, TZ, 10); box(bau, 0.04, 0.04, 0.14, mat(0x888888), 0.7, 1.12, TZ - 0.15); // Schorle-Spender
      box(bau, 0.6, 0.34, 0.45, mat(0xb8bcc0), 2.0, 1.17, TZ); box(bau, 0.5, 0.02, 0.35, mat(0xc89a2a), 2.0, 1.345, TZ);           // Fritteuse
      pommes = new THREE.Group();
      pommes.m = new THREE.MeshLambertMaterial({ color: 0xf0dc90 });
      for (let i = 0; i < 12; i++) { const p = box(pommes, 0.03, 0.03, 0.18, pommes.m, 1.84 + (i % 4) * 0.1, 1.37 + (i % 3) * 0.02, TZ - 0.1 + Math.floor(i / 4) * 0.1); p.rotation.y = i; }
      bau.add(pommes);
      ablage = Array.from({ length: PLATZ }, (_, i) => schild(bau, '🍦', 1.35, 0.55));
      ablage.forEach((s, i) => s.position.set(-0.95 + i * 0.34, 1.3, TZ - 0.1));
      scene.add(bau);
      zu = schalter(world, rechteck(...K(-3, TZ), front.h, 2.35, 0.3), 1.0);
      const hinter = (lx, r, hint, act, alt) => carry.spot({ x: K(lx, 1.45)[0], z: K(lx, 1.45)[1], r, when: () => an(a), hint, act, alt });
      const voll = () => st.tablett.length >= PLATZ, VOLL = `Tablett voll (${PLATZ} Sachen) – erst ausgeben`;
      const leer = () => (st.tablett.length ? ' · R: Tablett leeren' : ''), weg = () => { if (st.tablett.length) { st.tablett.length = 0; st.abfall++; zeig(); } };
      hinter(-4.9, 0.85, () => (st.p !== 'offen' ? '' : (voll() ? VOLL : 'E: Eis machen') + leer()), () => nimm('e'), weg);
      hinter(-2.3, 0.75, () => (st.p !== 'offen' ? '' : (voll() ? VOLL : 'E: Apfelschorle zapfen') + leer()), () => nimm('s'), weg);
      hinter(-1.0, 0.85, () => (st.p !== 'offen' ? '' : st.fett == null ? 'E: Pommes in die Fritteuse' : st.fett < GAR ? 'Pommes brauchen noch …' : st.fett > SCHWARZ ? 'E: Verbrannte Pommes wegwerfen' : voll() ? VOLL : 'E: Pommes herausholen'), fritte, weg);
      hinter(-3.6, 0.8, () => (st.p !== 'offen' ? 'E: Kiosk aufmachen' : st.gaeste[0]?.da ? (passt(st.gaeste[0]) ? 'E: Ausgeben' : `Bestellt: ${text(st.gaeste[0].will)}`) + leer() : ''), () => (st.p !== 'offen' ? auf() : gib()), weg);
      a.theke = K(-3.6, 1.45);
      const alt = camping.kiosk.canDrink; // während der Schicht wird hinter der Theke nicht getrunken
      camping.kiosk.canDrink = (pl) => job.arbeit !== a && alt(pl);
    }
    const text = (will) => will.map((w) => `${WARE[w][0]} ${WARE[w][1]}`).join(' · ');
    const zeig = () => ablage.forEach((s, i) => s.zeige(st.tablett[i] && WARE[st.tablett[i]][0]));
    function nimm(w) {
      if (st.p !== 'offen') return;
      if (st.tablett.length >= PLATZ) return carry.toast('Mehr passt nicht aufs Tablett.');
      st.tablett.push(w); zeig();
    }
    function fritte() {
      if (st.p !== 'offen') return;
      if (st.fett == null) { st.fett = 0; return; }
      if (st.fett < GAR) return;
      if (st.fett > SCHWARZ) { st.fett = null; st.abfall++; carry.toast('🖤 Kohlrabenschwarz – ab in den Müll'); return; }
      if (st.tablett.length >= PLATZ) return carry.toast('Mehr passt nicht aufs Tablett.');
      st.fett = null; nimm('p');
    }
    const passt = (g) => { const t = [...st.tablett]; return g.will.every((w) => { const i = t.indexOf(w); if (i < 0) return false; t.splice(i, 1); return true; }); };
    function gib() {
      const g = st.gaeste[0];
      if (!g?.da) return;
      if (!passt(g)) return carry.toast(`Da fehlt noch was: ${text(g.will)}`);
      for (const w of g.will) { st.tablett.splice(st.tablett.indexOf(w), 1); st.umsatz += KARTE[w]; }
      const r = g.geduld / GEDULD, tipp = r > 0.6 ? 0.5 : 0;
      st.tipp += tipp; st.bedient++;
      zeig();
      ctx.quests.toast(`${g.kind ? 'Kind' : 'Badegast'}: „${pick(g.kind ? ['Merci! Mhhh!', 'Juhu!', 'Des isch jo riesig!'] : ['Merci vielmol!', 'Stimmt so!', 'Genau des het’s bruucht.'])}“${tipp ? ' (+0,50 €)' : ''}`, 2.5);
      gehe(g);
    }
    function gehe(g) { g.fertig = true; g.schild.zeige(null); g.balken.visible = false; st.gaeste.splice(st.gaeste.indexOf(g), 1); st.geher.push(g); g.ziel = K(-11, 4.6); }
    function auf() {
      st.p = 'offen';
      ctx.quests.toast('🍟 Kiosk isch offe! Vorne an der Schlange zuerst bedienen', 4);
    }
    function komm() {
      const kind = Math.random() < 0.4;
      let g = pool.find((q) => !q.m.visible && q.kind === kind);
      if (!g) {
        const m = buildBather(Math.random, kind ? 0.64 : 1), halter = new THREE.Group();
        halter.add(m);
        g = { m: halter, fig: m, kind, schild: schild(halter, '🍦', kind ? 1.75 : 2.6), balken: new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x7fe07f, fog: false })) };
        g.balken.position.y = kind ? 1.4 : 2.25; g.balken.renderOrder = 6;
        halter.add(g.balken);
        scene.add(halter);
        pool.push(g);
      }
      const n = kind ? 1 + (Math.random() < 0.35 ? 1 : 0) : 1 + Math.floor(Math.random() * 2.6), will = [];
      for (let i = 0; i < n; i++) will.push(pick(kind ? ['e', 'e', 'p', 's'] : ['e', 'p', 'p', 's', 's']));
      const [x, z] = K(-11, 4.6);
      Object.assign(g, { will: will.sort(), geduld: GEDULD, da: false, fertig: false, x, z, ph: 0 });
      g.schild.zeige(null); g.balken.visible = false; g.m.visible = true;
      st.gaeste.push(g); st.kam++;
    }
    function lauf(g, x, z, dt) {
      const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { const s = Math.min(d, 2.4 * dt); g.x += (dx / d) * s; g.z += (dz / d) * s; g.m.rotation.y = Math.atan2(dx, dz); g.ph += dt * 8; }
      animateWalk(g.fig, g.ph, d > 0.05 ? 0.55 : 0);
      g.m.position.set(g.x, H(g.x, g.z), g.z);
      return d <= 0.05;
    }
    Object.assign(a, {
      stand: () => st,
      start() {
        if (!bau) baue();
        st = { p: 'hin', gaeste: [], geher: [], tablett: [], kam: 0, bedient: 0, sauer: 0, t: 1, fett: null, tipp: 0, umsatz: 0, abfall: 0 };
        bau.visible = true; zu(true); zeig();
      },
      update(dt) {
        const s = pommes.visible = st.fett != null;
        if (s) { st.fett += dt; pommes.m.color.setHex(st.fett < GAR ? 0xf0e4b0 : st.fett < SCHWARZ ? 0xe0a020 : 0x2a1c10); if (st.fett > GAR && !st.piep) { st.piep = true; honk('piepser', 0.12); } } else st.piep = false;
        if (st.p !== 'offen') return;
        if (st.kam < GAESTE && (st.t -= dt) <= 0) { if (st.gaeste.length < 5) komm(); st.t = TAKT * (0.75 + Math.random() * 0.5); }
        if (!st.gaeste.length && st.kam < GAESTE) st.t = Math.min(st.t, 1);
        [...st.gaeste].forEach((g, i) => {
          const [x, z] = reihe(i), da = lauf(g, x, z, dt);
          if (da) g.m.rotation.y = i ? front.h + Math.PI / 2 : front.h + Math.PI; // die Schlange schaut nach vorn, der Erste zur Theke
          if (i === 0 && da) g.da = true;
          g.schild.zeige(da || g.da ? g.will.map((w) => WARE[w][0]).join('') : null); g.balken.visible = da;
          if (!da) return;
          g.geduld -= dt * (i ? 0.45 : 1); // hinten in der Schlange ist man geduldiger
          const r = Math.max(0, g.geduld / GEDULD);
          g.balken.scale.set(0.08 + 0.8 * r, 0.09, 1);
          g.balken.material.color.setHex(r > 0.6 ? 0x7fe07f : r > 0.25 ? 0xffd400 : 0xff6b4a);
          if (g.geduld <= 0) { st.sauer++; ctx.quests.toast(`${g.kind ? 'Kind' : 'Badegast'}: „${pick(['So lang wart i nit!', 'No gang i halt wieder bade.', 'Bis do isch s Eis gschmolze!'])}“ 😠`, 3); gehe(g); }
        });
        for (const g of [...st.geher]) if (lauf(g, ...g.ziel, dt)) { g.m.visible = false; st.geher.splice(st.geher.indexOf(g), 1); }
        if (st.kam >= GAESTE && !st.gaeste.length && !st.geher.length) {
          const gut = st.bedient >= 5;
          st.p = 'zu';
          job.fertig({ gut, lohn: st.bedient ? L.kiosk : 0, tipp: Math.min(4, st.tipp), text: `Kiosk: ${st.bedient} von ${GAESTE} bedient, Umsatz ${st.umsatz.toFixed(2).replace('.', ',')} €` });
        }
      },
      ziel() { return st.p === 'hin' ? [...a.theke, 'Kiosk-Theke'] : null; },
      hud() {
        if (st.p === 'hin') return '🍟 Stell dich hinter die Theke am Kiosk (Beckenseite der Rezeption)';
        const f = st.fett == null ? 'leer' : st.fett < GAR ? balken(st.fett / GAR, 5) : st.fett < SCHWARZ ? 'fertig ❗' : 'verbrannt 🖤';
        return `🍟 Gast ${Math.min(st.bedient + st.sauer + 1, GAESTE)} / ${GAESTE} · Tablett: ${st.tablett.map((w) => WARE[w][0]).join('') || 'leer'} · Fritteuse: ${f}${st.sauer ? ` · 😠 ${st.sauer}` : ''}`;
      },
      ende() { if (!bau) return; bau.visible = false; zu(false); for (const g of pool) g.m.visible = false; },
    });
    return a;
  })();

  // ============================== Aufsicht am Freibad ==============================
  const aufsicht = (() => {
    const ZEIT = 13, FLOTT = 7, N = 6;
    const a = { id: 'aufsicht', name: 'Freibad-Aufsicht', von: 10, bis: 18.5, art: 'lang', text: 'Im Freibad ist viel los, übernimm bitte die Aufsicht. Pfeife nehmen und die Augen offen halten!' };
    const ART = {
      weit: { ruf: 'He, z wiit usse! Zruck!', hint: 'E: Pfeifen – zurück zum Rand!', danke: 'Kind: „Jo, jo, i chumm jo scho …“' },
      rennt: { ruf: 'Nit renne am Becke!', hint: 'E: Pfeifen – nicht rennen!', danke: 'Kind: „’tschuldigung!“' },
      springt: { ruf: 'Do wird nit gsprunge!', hint: 'E: Pfeifen – nicht in die Leute springen!', danke: 'Kind: „Manno! Numme eimol!“' },
      krampf: { ruf: 'Heb di fescht!', hint: 'E: Rettungsring werfen', danke: 'Badegast: „Danke! I ha e Krampf im Bei gha.“' },
      winkt: { ruf: '', hint: 'E: Pfeifen', danke: 'Kind: „Was isch? I ha doch bloß gwunke!“' },
    };
    let kind = null, gross = null, ring = null, spot = null, st = null, bl = null;
    const START = B(-hv - 1.0, -hu - 1.6);
    function baue() {
      const mach = (gr) => { const m = buildBather(Math.random, gr), h = new THREE.Group(); h.add(m); h.fig = m; h.schild = schild(h, '❗', gr < 1 ? 1.8 : 2.7); scene.add(h); h.visible = false; return h; };
      kind = mach(0.64); gross = mach(1);
      ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 20).rotateX(Math.PI / 2), mat(0xe8502a));
      ring.visible = false;
      scene.add(ring);
      bl = speechBubble(player.mesh, 'Du');
      ort(a, ...START, 2.4, () => (st?.p === 'hin' ? 'E: Aufsicht übernehmen' : ''), () => { st.p = 'wacht'; st.pause = 2; honk('trillerpfeife', 0.5); ctx.quests.toast('👀 Behalte das Becken im Auge und lauf hin, wenn jemand Unsinn macht', 5); });
      spot = ort(a, 0, 0, 7.5, () => (st?.fall && !st.fall.ok && st.fall.t > 0.4 ? ART[st.fall.art].hint : ''), handeln);
    }
    function handeln() {
      const f = st.fall, A = ART[f.art];
      if (!f || f.ok) return;
      f.ok = true; f.nach = 0;
      if (f.art !== 'krampf') honk('trillerpfeife', 0.8);
      if (A.ruf) { bl.say(A.ruf); st.sag = 2.5; }
      f.m.schild.zeige(null);
      ctx.quests.toast(A.danke, 3.5);
      if (f.art === 'winkt') { st.falsch++; return; }
      st.gut++;
      if (f.t < FLOTT) st.flott++;
    }
    function fall() {
      const art = st.folge[st.i], m = art === 'krampf' ? gross : kind, s = Math.random() < 0.5 ? -1 : 1;
      const f = st.fall = { art, m, t: 0, ok: false, s, lx: 0, lz: 0 };
      if (art === 'weit') { f.lx = s * (hv - 1.2 - Math.random() * 2); f.lz = -hu + 1.5; }
      else if (art === 'rennt') { f.lx = s * (hv + 1.0); f.lz = -hu + 1; }
      else if (art === 'springt') { f.lx = s * hv * (0.2 + Math.random() * 0.5); f.lz = -hu - 0.45; }
      else { f.lx = s * (1 + Math.random() * (hv - 3)); f.lz = (Math.random() - 0.6) * hu; }
      m.visible = true; m.schild.zeige(null);
      m.fig.rotation.set(0, 0, 0); m.fig.position.set(0, 0, 0); animateWalk(m.fig, 0, 0); m.fig.armL.rotation.z = m.fig.armR.rotation.z = 0;
    }
    function zeichne(f, dt) {
      const m = f.m, p = m.fig, t = f.t, kindY = P.waterY - 0.62;
      let y = kindY, h = 0;
      if (f.art === 'weit') {
        if (f.ok) f.lz = Math.max(-hu + 1.2, f.lz - 1.6 * dt); else f.lz = Math.min(hu - 5, f.lz + 1.0 * dt);
        y = P.waterY - 0.82 + Math.sin(t * 5) * 0.05; h = f.ok ? Math.PI : 0;
        p.armL.rotation.x = -1.4 + Math.sin(t * 6); p.armR.rotation.x = -1.4 - Math.sin(t * 6);
      } else if (f.art === 'rennt') {
        const v = f.ok ? 1.0 : 3.6;
        f.lz += v * dt * (f.rueck ? -1 : 1);
        if (f.lz > hu - 4) f.rueck = true; if (f.lz < -hu - 1.5) f.rueck = false;
        y = H(...B(f.lx, f.lz)); h = f.rueck ? Math.PI : 0;
        animateWalk(p, t * (f.ok ? 6 : 15), f.ok ? 0.4 : 1.0);
      } else if (f.art === 'springt') {
        y = H(...B(f.lx, f.lz)) + (f.ok ? 0 : Math.abs(Math.sin(t * 4)) * 0.12); h = f.ok ? Math.PI : 0;
        p.armL.rotation.x = p.armR.rotation.x = f.ok ? 0 : -2.6 + Math.sin(t * 8) * 0.3;
      } else if (f.art === 'krampf') {
        y = P.waterY - 1.5 - (f.ok ? 0 : 0.2 + Math.sin(t * 3) * 0.16);
        p.armL.rotation.x = -2.8 + Math.sin(t * 9) * 0.4; p.armR.rotation.x = -2.8 - Math.sin(t * 9) * 0.4;
        if (f.ok) p.armL.rotation.x = p.armR.rotation.x = -1.4;
      } else { p.armL.rotation.x = -2.9 + Math.sin(t * 7) * 0.3; p.armR.rotation.x = -2.9 - Math.sin(t * 7) * 0.3; h = Math.PI; }
      const [x, z] = B(f.lx, f.lz);
      m.position.set(x, y, z); m.rotation.y = P.h + h;
      Object.assign(spot, { x, z });
      if (f.art === 'krampf' && f.ok) {
        const k = Math.min(1, f.nach / 0.7), hx = st.wurf[0], hz = st.wurf[1];
        ring.visible = true;
        ring.position.set(hx + (x - hx) * k, P.waterY + 0.05 + Math.sin(k * Math.PI) * 1.8 + (1 - k) * 0.8, hz + (z - hz) * k);
      }
      if (!f.ok && ['weit', 'krampf'].includes(f.art) && Math.random() < dt * 10) camping.emit(x, P.waterY + 0.05, z, 3);
    }
    Object.assign(a, {
      stand: () => st,
      start() {
        if (!kind) baue();
        const folge = misch(['weit', 'rennt', 'springt', 'krampf', pick(['weit', 'springt', 'rennt', 'krampf']), 'winkt']);
        st = { p: 'hin', folge, i: 0, fall: null, pause: 2, gut: 0, flott: 0, falsch: 0, verpasst: 0, sag: 0, wurf: [0, 0] };
      },
      update(dt) {
        if (st.sag > 0 && (st.sag -= dt) <= 0) bl.sprite.visible = false;
        if (st.p !== 'wacht') return;
        const f = st.fall;
        if (!f) {
          if ((st.pause -= dt) > 0) return;
          if (st.i < N) return fall();
          st.p = 'aus';
          const soll = st.gut + st.verpasst, gut = st.verpasst + st.falsch <= 2;
          return job.fertig({ gut, lohn: st.gut ? L.aufsicht : 0, tipp: st.flott >= soll - 1 && !st.falsch ? 1.5 : st.flott >= 3 ? 0.5 : 0, text: `Aufsicht: ${st.gut} von ${soll} Mal eingegriffen${st.falsch ? `, ${st.falsch}× umsonst gepfiffen` : ''}` });
        }
        f.t += dt;
        if (!f.ok) st.wurf = [player.pos.x, player.pos.z];
        zeichne(f, dt);
        if (f.ok) { f.nach += dt; if (f.nach > 2.6) naechster(); return; }
        if (f.t > 4 && f.art !== 'winkt') f.m.schild.zeige('❗');
        if (f.art === 'winkt' ? f.t > 7 : f.t > ZEIT) {
          if (f.art !== 'winkt') {
            st.verpasst++;
            if (f.art === 'springt') camping.emit(...[B(f.lx, f.lz + 1.6)].flatMap(([x, z]) => [x, P.waterY, z]), 40, 3, 4.5);
            ctx.quests.toast({ weit: 'Ein Vater holt das Kind zurück: „Hesch du kei Auge im Kopf?“', rennt: 'Platsch – ausgerutscht. Es heult, aber es ist nichts passiert.', springt: 'Arschbombe! Alle sind nass, und einer schimpft.', krampf: 'Zwei Badegäste ziehen den Schwimmer an den Rand: „Schlofsch du?“' }[f.art] + ' 😬', 5);
          }
          naechster();
        }
      },
      ziel() { return st.p === 'hin' ? [...START, 'Freibad-Aufsicht'] : null; },
      hud() { return st.p === 'hin' ? '🏊 Übernimm die Aufsicht am Beckenrand (E)' : `🏊 Aufsicht ${Math.min(st.i + 1, N)} / ${N} · eingegriffen ${st.gut}${st.verpasst ? ` · verpasst ${st.verpasst}` : ''}${st.falsch ? ` · umsonst gepfiffen ${st.falsch}` : ''} · nah herangehen und E`; },
      ende() { if (!kind) return; kind.visible = gross.visible = ring.visible = bl.sprite.visible = false; },
    });
    function naechster() { st.fall.m.visible = false; ring.visible = false; st.fall = null; st.i++; st.pause = 1.5 + Math.random() * 2; }
    return a;
  })();

  // ============================== Becken auf- und zumachen ==============================
  const becken = (() => {
    const a = { id: 'becken', name: 'Freibad auf- oder zumachen', art: 'zeit', geht: (h) => (h >= 8 && h < 9.75) || (h >= 18 && h < 20),
      get text() { return job.stunde() < 13 ? 'Das Freibad macht auf: Überdachung aufkurbeln, Wasser prüfen, Liegen aufstellen.' : 'Das Freibad macht zu: Überdachung zukurbeln und die Handtücher einsammeln.'; } };
    const KURBEL = B(hv - 0.6, hu + 2.5), PROBE = B(-hv - 0.9, -1), STAPEL = B(-hv - 2.4, -hu - 2.2), k = camping.kids;
    const MARKEN = [0.0, 0.42, 0.84, 1.26].map((w) => [k.cx + Math.cos(w) * 6.4, k.cz + Math.sin(w) * 6.4, -w - Math.PI / 2]);
    let st = null, kasten = null, rad = null, liegen = null, inHand = null, tuecher = null, marken = null, tuchOrte = null, zone = null;
    const liege = () => { const g = new THREE.Group(), d = mat(0x2e2e2e); box(g, 0.7, 0.08, 1.9, d, 0, 0.38, 0); box(g, 0.7, 0.08, 0.7, d, 0, 0.55, -0.98).rotation.x = -0.45; for (const x of [-0.3, 0.3]) for (const z of [-0.8, 0.8]) box(g, 0.04, 0.36, 0.04, d, x, 0.18, z); return g; };
    { // Kurbelkasten am Ende der Schienen (steht immer da)
      kasten = new THREE.Group();
      box(kasten, 0.42, 0.9, 0.34, mat(0x9ea4aa), 0, 0.45, 0); box(kasten, 0.46, 0.05, 0.38, mat(0x4a5058), 0, 0.92, 0);
      rad = new THREE.Group(); rad.position.set(0, 0.68, -0.22);
      box(rad, 0.05, 0.34, 0.04, mat(0xc8302a), 0, 0.14, 0); box(rad, 0.05, 0.05, 0.18, mat(0x222222), 0, 0.3, -0.09);
      kasten.add(rad);
      stelle(kasten, ...B(hv - 0.6, hu + 1.7), P.h + Math.PI);
      scene.add(kasten);
    }
    function baue() {
      liegen = MARKEN.map(() => { const g = liege(); scene.add(g); return g; });
      inHand = liege(); inHand.visible = false; inHand.scale.setScalar(0.8); inHand.position.set(0, 0.75, 0.55); inHand.rotation.set(0, Math.PI / 2, 0);
      player.mesh.add(inHand);
      marken = MARKEN.map(([x, z]) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd400 })); m.position.set(x, H(x, z) + 0.08, z); scene.add(m); return m; });
      tuecher = [0xe8502a, 0x2a7ac8, 0xf1c40f, 0x8e44ad, 0x2aa060].map((c) => { const g = new THREE.Group(); box(g, 0.75, 0.03, 1.3, mat(c), 0, 0.03, 0); box(g, 0.76, 0.035, 0.12, mat(0xf4f4f0), 0, 0.03, 0.45); scene.add(g); return g; });
      ort(a, ...KURBEL, 1.6, () => (st?.p === 'kurbel' ? `E: Überdachung ${st.auf ? 'auf' : 'zu'}kurbeln` : ''), () => job.setSpiel(kurbeln));
      ort(a, ...PROBE, 1.8, () => (st?.p !== 'probe' ? '' : st.wert == null ? 'E: Wasserprobe nehmen' : 'E: Passt so · R: Chlor zugeben · V: Frischwasser zulassen'),
        () => { if (st.wert == null) { st.wert = pick([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.9, 1.1]); return; } urteil('gut'); }, () => urteil('wenig'), () => urteil('viel'));
      ort(a, ...STAPEL, 1.8, () => (st?.p === 'liegen' && !st.traegt ? 'E: Liege nehmen' : ''), () => { st.traegt = true; inHand.visible = true; });
      MARKEN.forEach(([x, z], i) => ort(a, x, z, 1.5, () => (st?.p === 'liegen' && st.traegt && !st.steht[i] ? 'E: Liege aufstellen' : ''), () => {
        st.traegt = inHand.visible = false; st.steht[i] = true; marken[i].visible = false;
        const l = liegen[i]; l.visible = true; stelle(l, x, z, MARKEN[i][2]);
        if (st.steht.filter(Boolean).length === 4) ab();
      }));
      tuchOrte = tuecher.map((g, i) => ort(a, 0, 0, 1.5, () => (st?.p === 'tuecher' && g.visible ? 'E: Handtuch einsammeln' : ''), () => { g.visible = false; if (tuecher.every((q) => !q.visible)) ab(); }));
    }
    function urteil(was) {
      if (st.wert == null) return;
      const soll = st.wert < 0.3 ? 'wenig' : st.wert > 0.6 ? 'viel' : 'gut';
      if (was === soll) ctx.quests.toast({ gut: '🧪 Genau richtig – das Wasser ist in Ordnung', wenig: '🧪 Richtig, da fehlt Chlor. Zugegeben!', viel: '🧪 Richtig, das ist zu viel. Frischwasser läuft', }[was], 4);
      else { st.fehler++; ctx.quests.toast(`🧪 Oje: ${soll === 'gut' ? 'Der Wert hat gepasst' : soll === 'wenig' ? 'Es war zu wenig Chlor drin' : 'Es war zu viel Chlor drin'} – gut sind 0,3 bis 0,6 mg/l`, 5); }
      st.p = 'liegen';
      liegenRichten();
    }
    function liegenRichten() {
      st.steht = [false, false, false, false];
      liegen.forEach((l, i) => { l.visible = true; const [x, z] = STAPEL; l.position.set(x, H(x, z) + i * 0.2 - 0.15, z); l.rotation.set(0, P.h + Math.PI / 2, 0); });
      for (const m of marken) m.visible = true;
    }
    function ab() {
      const gut = st.klemmt <= 3 && !(st.fehler && st.klemmt);
      job.fertig({ gut, lohn: L.becken, tipp: !st.fehler && !st.klemmt ? 1 : 0, text: st.auf ? 'Das Freibad ist offen' : 'Das Freibad ist zu und aufgeräumt' });
      st.p = 'aus';
    }
    // gleichmäßig kurbeln: Leertaste halten beschleunigt; im grünen Bereich läuft die Überdachung, darüber verkantet sie
    const kurbeln = {
      hint: () => 'Leertaste: Kurbeln (halten) · E: Loslassen',
      start() { const [x, z] = KURBEL, h = P.h + Math.PI, [cx, cz] = B(hv + 4.5, hu + 7.5), [bx, bz] = B(-1, -1); player.pos.set(x, 0, z); player.facing = h; st.tempo = 0; st.stop = 0; cam.yaw = P.h; cam.free = { pos: [cx, P.waterY + 5, cz], look: [bx, P.waterY + 0.5, bz] }; },
      use() { job.setSpiel(null); },
      update(dt, input) {
        const m = player.mesh, [x, z] = KURBEL;
        st.stop -= dt;
        const zieht = st.stop <= 0 && input.down('Space', 'KeyW');
        st.tempo = klemm(st.tempo + (zieht ? 0.62 : -0.5) * dt, 0, 1);
        if (st.tempo >= 0.92) { st.tempo = 0.1; st.stop = 1.6; st.klemmt++; honk('raetsche', 0.4); ctx.quests.toast('⚙️ Zu schnell – die Überdachung ist verkantet! Kurz warten', 3); }
        const v = st.tempo > 0.45 && st.tempo < 0.78 ? 0.075 : st.tempo > 0.2 ? 0.022 : 0; // je Sekunde
        st.weg = Math.min(1, st.weg + v * dt);
        camping.setDach(st.auf ? 1 - st.weg : st.weg);
        rad.rotation.z += st.tempo * 9 * dt;
        m.position.set(x, H(x, z), z); m.rotation.set(0, player.facing, 0); m.legL.rotation.x = m.legR.rotation.x = 0;
        m.armR.rotation.x = -1.15 + Math.sin(rad.rotation.z) * 0.35; m.armL.rotation.x = -0.9;
        if (st.weg < 1) return;
        job.dachFertig(st.auf);
        job.setSpiel(null);
        ctx.quests.toast(st.auf ? '☀️ Die Überdachung ist eingefahren – freier Himmel überm Becken' : '🌙 Die Überdachung ist zu, das Wasser bleibt warm', 4);
        if (st.auf) st.p = 'probe';
        else { st.p = 'tuecher'; tuecher.forEach((g, i) => { const [tx, tz] = misch([B(-hv - 1.4, -hu + 1 + i * 2.6), B(hv + 1.2, -hu + 1 + i * 2.5), B(-hv + 2 + i * 2.2, -hu - 2.2), [k.cx + Math.cos(i * 1.2 + 0.2) * 5.6, k.cz + Math.sin(i * 0.35 + 0.1) * 5.6]])[0]; stelle(g, tx, tz, i); g.visible = true; Object.assign(tuchOrte[i], { x: tx, z: tz }); }); }
      },
    };
    Object.assign(a, {
      stand: () => st,
      start() {
        if (!liegen) baue();
        const auf = job.stunde() < 13;
        st = { p: 'kurbel', auf, weg: 0, tempo: 0, stop: 0, klemmt: 0, wert: null, fehler: 0, traegt: false, steht: [] };
        for (const l of [...liegen, ...tuecher, ...marken]) l.visible = false;
        camping.setDach(auf ? 1 : 0);
      },
      update() {},
      get dachSelbst() { return st?.p === 'kurbel'; },
      ziel() {
        if (st.p === 'kurbel') return [...KURBEL, 'Kurbel der Überdachung'];
        if (st.p === 'probe') return [...PROBE, 'Wasserprobe'];
        if (st.p === 'liegen') { const i = st.steht.findIndex((s) => !s); return st.traegt ? [MARKEN[i][0], MARKEN[i][1], 'Platz für eine Liege'] : [...STAPEL, 'Liegenstapel']; }
        const i = tuecher.findIndex((g) => g.visible);
        return i < 0 ? null : [tuchOrte[i].x, tuchOrte[i].z, 'Handtuch'];
      },
      hud() {
        if (job.spiel) { const t = Math.round(st.tempo * 20); return `⚙️ ${st.auf ? 'Aufkurbeln' : 'Zukurbeln'} ${Math.round(st.weg * 100)} % · Tempo ${[...Array(20)].map((_, i) => (i === t ? '●' : i >= 9 && i < 16 ? '▬' : i >= 18 ? '✖' : '·')).join('')}${st.stop > 0 ? ' · verkantet!' : ''} – Punkt im Balken halten`; }
        if (st.p === 'kurbel') return `⚙️ Die Kurbel steht hinter der Überdachung am Beckenende`;
        if (st.p === 'probe') return st.wert == null ? '🧪 Am Beckenrand eine Wasserprobe nehmen' : `🧪 Chlor: ${st.wert.toFixed(1).replace('.', ',')} mg/l (gut sind 0,3 bis 0,6) – passt das?`;
        if (st.p === 'liegen') return `🪑 Liegen ans Kinderbecken stellen: ${st.steht.filter(Boolean).length} / 4`;
        return `🧺 Handtücher einsammeln: ${tuecher.filter((g) => !g.visible).length} / 5`;
      },
      ende(abbruch) { if (!liegen) return; inHand.visible = false; for (const m of marken) m.visible = false; if (abbruch) for (const l of [...liegen, ...tuecher]) l.visible = false; },
      raeume() { if (liegen && job.arbeit !== a) for (const l of liegen) l.visible = false; }, // nachts stehen die Liegen im Schopf
    });
    return a;
  })();

  // ============================== Mülltonnen ==============================
  const tonnen = (() => {
    const a = { id: 'tonnen', name: 'Tonnen rausstellen', von: 8, bis: 20, art: 'kurz', text: 'Die Müllabfuhr kommt. Stell die richtigen Tonnen vorne an die Römerstraße!' };
    const ARTEN = { rest: ['Restmüll', 'graue', 0x4a4e52, 0x35383b], papier: ['Altpapier', 'blaue', 0x4a4e52, 0x2a5aa8], gelb: ['Verpackungen', 'gelbe', 0x4a4e52, 0xf0c41a] };
    // Tonnenplatz am Innenrand der Wirtschaftsschleife neben der Einfahrt; Abholplatz an der Römerstraße südlich vom Tor
    const PLATZ = [[-357.0, 478.6], [-357.7, 479.9], [-358.4, 481.2], [-359.1, 482.5], [-359.8, 483.8], [-360.5, 485.1]], TOR = [-364.7, 445.3];
    const VORN = [0, 1, 2, 3].map((i) => [TOR[0] - 0.39 * (6 + i * 1.1) + 4.2, TOR[1] + 0.92 * (6 + i * 1.1) + 1.8]);
    const hP = Math.atan2(0.88, 0.47), hV = Math.atan2(-0.92, -0.39);
    let st = null;
    const alle = ['rest', 'papier', 'gelb', 'papier', 'rest', 'gelb'].map((art, i) => {
      const g = new THREE.Group(), kipp = new THREE.Group(), [, , korpus, deckel] = ARTEN[art];
      g.add(kipp);
      box(kipp, 0.56, 0.92, 0.6, mat(korpus), 0, 0.54, 0); const d = box(kipp, 0.62, 0.08, 0.7, mat(deckel), 0, 1.05, 0.02); d.rotation.x = 0.06;
      box(kipp, 0.5, 0.05, 0.06, mat(0x222222), 0, 0.98, -0.38);
      for (const s of [-1, 1]) cyl(kipp, 0.11, 0.11, 0.06, mat(0x1b1b1b), s * 0.3, 0.11, -0.28, 10).rotation.z = Math.PI / 2;
      scene.add(g);
      const t = { art, g, kipp, i, home: PLATZ[i] };
      stelle(g, ...PLATZ[i], hP);
      t.ort = ort(a, ...PLATZ[i], 1.5, () => (st && !st.zieht && !t.vorn ? `E: ${ARTEN[art][1][0].toUpperCase() + ARTEN[art][1].slice(1)} Tonne nehmen (${ARTEN[art][0]})` : ''), () => { st.zieht = t; });
      return t;
    });
    ort(a, ...VORN[1], 4.2, () => (st?.zieht ? 'E: Tonne abstellen' : ''), () => {
      const t = st.zieht;
      st.zieht = null; t.kipp.rotation.x = 0;
      if (!st.heute.includes(t.art)) { st.falsch++; stelle(t.g, ...t.home, hP); ctx.quests.toast(`🗑️ Halt, ${ARTEN[t.art][0]} wird heute nicht geholt! Die Tonne wandert zurück`, 5); return; }
      t.vorn = true;
      stelle(t.g, ...VORN[st.da++], hV);
      if (st.da === 4) job.fertig({ gut: st.falsch < 2, lohn: L.tonnen, tipp: 0, text: st.falsch ? `Tonnen stehen vorne (${st.falsch}× die falsche erwischt)` : 'Alle Tonnen stehen vorne' });
    });
    Object.assign(a, {
      stand: () => st,
      start() {
        st = { heute: misch(Object.keys(ARTEN)).slice(0, 2), da: 0, falsch: 0, zieht: null };
        for (const t of alle) { t.vorn = false; t.kipp.rotation.x = 0; stelle(t.g, ...t.home, hP); }
      },
      update() {
        const t = st.zieht;
        if (!t) return;
        if (player.car) { st.zieht = null; t.kipp.rotation.x = 0; stelle(t.g, ...t.home, hP); return; }
        const m = player.mesh, h = player.facing, x = player.pos.x - Math.sin(h) * 0.95, z = player.pos.z - Math.cos(h) * 0.95;
        stelle(t.g, x, z, h + Math.PI); t.kipp.rotation.x = -0.5; // gekippt hinterherziehen
        t.g.position.y += 0.05;
        m.armR.rotation.x = 0.55;
      },
      ziel() { if (st.zieht) return [...VORN[1], 'Römerstraße']; const t = alle.find((q) => !q.vorn && st.heute.includes(q.art)); return t && [t.g.position.x, t.g.position.z, 'Tonnenplatz']; },
      hud() { return `🗑️ Heute: ${st.heute.map((k) => `${ARTEN[k][0]} (${ARTEN[k][1]} Tonne)`).join(' und ')} · an der Straße ${st.da} / 4`; },
      ende() { if (st?.zieht) { st.zieht.kipp.rotation.x = 0; stelle(st.zieht.g, ...st.zieht.home, hP); st.zieht = null; } },
    });
    return a;
  })();

  // ============================== Fundsache ==============================
  const fund = (() => {
    const a = { id: 'fund', name: 'Verlorenes suchen', von: 8, bis: 20, art: 'kurz', text: 'An der Rezeption steht ein Kind und weint, es hat etwas verloren. Hilf ihm suchen!' };
    const DINGE = [
      ['Stoffhase', 'mii Haas', (g) => { cyl(g, 0.09, 0.11, 0.22, mat(0xe8d8c8), 0, 0.12, 0, 8); box(g, 0.14, 0.13, 0.12, mat(0xe8d8c8), 0, 0.29, 0); for (const s of [-1, 1]) box(g, 0.04, 0.17, 0.03, mat(0xe0b8b0), s * 0.04, 0.42, 0); }],
      ['Ball', 'mii Ball', (g) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat(0xe8302a)); b.position.y = 0.16; g.add(b); const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 18), mat(0xf4f4f0)); r.position.y = 0.16; g.add(r); }],
      ['Taucherbrille', 'mii Taucherbrille', (g) => { box(g, 0.24, 0.12, 0.08, mat(0x1a8ac8), 0, 0.07, 0); cyl(g, 0.02, 0.02, 0.36, mat(0xf0c41a), 0.16, 0.18, 0, 6); }],
      ['Sandeimer', 'mii Eimer', (g) => { cyl(g, 0.13, 0.1, 0.22, mat(0xf0c41a), 0, 0.12, 0, 12); box(g, 0.05, 0.02, 0.26, mat(0xd8302a), 0.2, 0.02, 0); }],
    ];
    // Gegenden zum Suchen: Mitte, Radius, Name
    const ZONEN = [[-284, 507, 13, 'am Spielplatz'], [-288, 556, 14, 'auf der Wiese hinter dem Freibad'], [-318, 424, 14, 'auf der Zeltwiese'], [-345, 520, 13, 'hinter der Rezeption'], [-262, 482, 13, 'auf der Wiese beim Spielplatz']];
    const KINDER = ['Emma', 'Lian', 'Noah', 'Lea'], WO = K(0.1, 2.3);
    let st = null, kind = null, bl = null, ding = null, spot = null, glanz = null;
    function baue() {
      kind = new THREE.Group(); kind.fig = buildPerson(Math.random, 0xf39c12); kind.fig.scale.setScalar(0.62); kind.add(kind.fig);
      bl = speechBubble(kind, ''); bl.sprite.position.y = 2.0;
      ding = new THREE.Group();
      glanz = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 5 : 30, w = (i * Math.PI) / 4; g.lineTo(32 + Math.sin(w) * r, 32 - Math.cos(w) * r); } g.fill(); }), transparent: true, depthWrite: false }));
      glanz.position.y = 0.55;
      scene.add(kind, ding);
      ort(a, ...WO, 2.0, () => (st?.p === 'hin' ? 'E: Kind trösten' : st?.p === 'zurueck' ? `E: ${st.d[0]} zurückgeben` : ''), () => {
        if (st.p === 'hin') { st.p = 'suche'; bl.say(`I ha ${st.d[1]} verlore! I glaub, ${st.z[3]} …`); st.sag = 6; return; }
        st.p = 'aus'; bl.say('Juhuuu! Merci, merci, merci!'); st.sag = 6; st.froh = 5;
        const flott = st.t < 50;
        job.fertig({ gut: st.t < 120, lohn: L.fund, tipp: flott ? 1.5 : 0.5, text: `${st.d[0]} gefunden${flott ? ' – flott!' : ''}` });
      });
      spot = ort(a, 0, 0, 1.5, () => (st?.p === 'suche' ? `E: ${st.d[0]} aufheben` : ''), () => { st.p = 'zurueck'; ding.visible = false; carry.toast(`🔎 ${st.d[0]} gefunden! Schnell zurück zum Kind`); });
    }
    Object.assign(a, {
      stand: () => st,
      start() {
        if (!kind) baue();
        const d = pick(DINGE), z = pick(ZONEN.filter((q) => q !== st?.z));
        st = { p: 'hin', d, z, t: 0, sag: 0, puls: 0, froh: 0, name: pick(KINDER) };
        ding.clear(); d[2](ding); ding.add(glanz); ding.visible = true;
        let x, y, n = 0;
        do { const w = Math.random() * 6.28, r = z[2] * Math.sqrt(0.1 + Math.random() * 0.9); x = z[0] + Math.cos(w) * r; y = z[1] + Math.sin(w) * r; } while (++n < 60 && (!frei(x, y, 0.9) || world.nearestRoad(x, y, 2.4)));
        st.ort = [x, y];
        stelle(ding, x, y, Math.random() * 6);
        Object.assign(spot, { x, z: y });
        stelle(kind, ...WO, front.h); kind.visible = true;
      },
      update(dt) {
        if (st.p === 'hin') { if (nah(...WO, 9) && !st.gruss) { st.gruss = true; bl.say(`Wuäääh! Hesch du ${st.d[1]} gseh?`); st.sag = 5; } return; }
        st.t += dt;
        const d = Math.hypot(player.pos.x - st.ort[0], player.pos.z - st.ort[1]);
        st.d2 = d;
        glanz.visible = d < 11 && Math.sin(st.t * 3) > 0.2; const s = 0.35 * Math.max(0, Math.sin(st.t * 3)); glanz.scale.set(s, s, 1);
      },
      immer(dt) {
        if (!kind?.visible) return;
        if (st.sag > 0 && (st.sag -= dt) <= 0) bl.sprite.visible = false;
        const p = kind.fig, t = performance.now() / 1000;
        if (st.froh > 0) { st.froh -= dt; p.position.y = Math.abs(Math.sin(t * 7)) * 0.3; p.armL.rotation.x = p.armR.rotation.x = -2.8; if (st.froh <= 0) kind.visible = false; } else { p.position.y = 0; p.armL.rotation.x = p.armR.rotation.x = st.p === 'hin' ? -2.1 + Math.sin(t * 6) * 0.08 : 0; }
      },
      ziel() { return st.p === 'suche' ? [st.z[0], st.z[1], `Suchen: ${st.z[3]}`] : [...WO, 'Kind an der Rezeption']; },
      hud() {
        if (st.p === 'hin') return '😢 An der Rezeption weint ein Kind';
        if (st.p === 'zurueck') return `🔎 ${st.d[0]} zum Kind an der Rezeption bringen`;
        const d = st.d2 ?? 99;
        return `🔎 ${st.d[0]} suchen, ${st.z[3]}: ${d > 35 ? '🧊 eiskalt' : d > 18 ? '❄️ kalt' : d > 9 ? '🌤️ warm' : d > 4 ? '🔥 heiß!' : '🔥🔥 kochend heiß!'}`;
      },
      ende(abbruch) { if (!kind) return; ding.visible = false; if (abbruch) kind.visible = false; },
    });
    return a;
  })();

  // ============================== Lagerfeuer ==============================
  const feuer = (() => {
    const [fx, fz] = camping.camp.firepits[0], fy = H(fx, fz), SOLL = 3;
    const a = { id: 'feuer', name: 'Lagerfeuer anzünden', art: 'zeit', geht: (h) => h >= 18 && h < 20, text: 'Oben auf der Wiese am Aussichtspunkt soll heute ein Lagerfeuer brennen. Holz liegt daneben!' };
    const STAPEL = [fx + 5.2, fz - 3.6];
    let st = null, holz = null, arm = null;
    const grp = job.feuerplatz = new THREE.Group(); // Baumstämme zum Sitzen und Holzstapel, im Sommer da
    const SITZ = [0.4, 1.35, 2.5, 3.6, 5.2].map((w) => [fx + Math.cos(w) * 2.7, fz + Math.sin(w) * 2.7, w]);
    for (const [x, z, w] of SITZ) { const s = cyl(grp, 0.2, 0.22, 1.7, mat(0x7a5a3a), x, H(x, z) + 0.2, z, 9); s.rotation.set(Math.PI / 2, 0, w, 'YXZ'); s.rotation.y = -w; s.rotation.z = 0; }
    for (let i = 0; i < 11; i++) { const s = cyl(grp, 0.09, 0.09, 0.9, mat(i % 2 ? 0x8a6238 : 0xa87a4a), STAPEL[0] - 0.4 + (i % 4) * 0.2 + (i > 7 ? 0.2 : i > 3 ? 0.1 : 0), H(...STAPEL) + 0.09 + Math.floor(i / 4) * 0.17, STAPEL[1], 7); s.rotation.x = Math.PI / 2; }
    scene.add(grp);
    // Flammen, Schein, Gäste
    const brand = new THREE.Group();
    brand.position.set(fx, fy + 0.15, fz);
    const add = (c, o2) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o2, blending: THREE.AdditiveBlending, depthWrite: false });
    const flammen = [[0xff5a10, 0.55, 0.62, 1.5, 0], [0xff9a28, 0.6, 0.42, 1.9, 0.12], [0xffc850, 0.6, 0.26, 1.2, 0.2], [0xff7a18, 0.5, 0.36, 1.1, 0.34]].map(([c, o2, r, h, d], i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 1, true).translate(0, h / 2, 0), add(c, o2)); m.position.set(Math.cos(i * 2.2) * d, 0.05, Math.sin(i * 2.2) * d); brand.add(m); return m;
    });
    const punkt = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: punkt, color: 0xff7a30, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    schein.position.y = 0.9; schein.scale.set(7, 5.5, 1);
    const boden = new THREE.Mesh(new THREE.CircleGeometry(5.5, 28, 0, Math.PI * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: punkt, color: 0xff6a20, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    { const p = boden.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(fx + p.getX(i), fz + p.getZ(i)) - fy - 0.02); }
    brand.add(schein, boden);
    const rauch = Array.from({ length: 5 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: punkt, color: 0x909090, transparent: true, opacity: 0, depthWrite: false })); s.age = i / 5; brand.add(s); return s; });
    brand.visible = false;
    scene.add(brand);
    const gaeste = [];
    const SAGEN = ['Des isch doch s Schönscht am Camping.', 'Wer het d Gitarre debii?', 'Lueg, dört unte sieht mer de Rhii!', 'S Stockbrot muess goldgääl sii, nit schwarz!', 'Morn goht’s wieder heim. Schad!', 'In de Stadt sieht mer nie so vill Stern.'];
    function setzeGaeste() {
      if (gaeste.length) return;
      SITZ.forEach(([x, z, w], i) => {
        const p = buildPerson(); p.legL.rotation.x = p.legR.rotation.x = -1.4; p.armL.rotation.x = p.armR.rotation.x = -0.7;
        p.position.set(x, H(x, z) - 0.42, z); p.rotation.y = Math.atan2(fx - x, fz - z);
        scene.add(p);
        gaeste.push({ p, bl: speechBubble(p, ['Heike', 'Jan', 'Beat', 'Claire', 'Uwe'][i]) });
      });
    }
    let brennt = 0, redet = 5, rede = null;
    a.brenne = (dt, soll) => { // jeden Frame aus campingjob.js; soll: brennt (abends, vom Platz oder von einem selbst angezündet)
      const klein = job.arbeit === a && st?.p === 'pusten' ? st.glut * 0.5 : 0;
      brennt += klemm((soll ? 1 : klein) - brennt, -dt, dt * 0.6);
      brand.visible = brennt > 0.02;
      const da = soll && brennt > 0.6;
      if (da) setzeGaeste();
      for (const g of gaeste) { g.p.visible = da; if (!da) g.bl.sprite.visible = false; }
      if (!brand.visible) return;
      const t = performance.now() / 1000;
      flammen.forEach((m, i) => { m.scale.set(brennt * (0.9 + 0.12 * Math.sin(t * 9 + i * 2)), brennt * (0.85 + 0.25 * Math.sin(t * 11 + i * 1.7)), brennt); m.rotation.y = t * (i % 2 ? 1 : -1); });
      schein.material.opacity = brennt * (0.32 + 0.05 * Math.sin(t * 7)); boden.material.opacity = brennt * 0.38 * (0.35 + 0.65 * job.nacht());
      for (const s of rauch) { s.age = (s.age + dt / 4) % 1; s.position.set(s.age * 0.8, 1 + s.age * 3.4, 0); s.scale.setScalar(0.5 + s.age * 1.6); s.material.opacity = 0.16 * brennt * Math.min(1, s.age * 6) * (1 - s.age); }
      if (da && nah(fx, fz, 11) && (redet -= dt) <= 0) { if (rede) { rede.bl.sprite.visible = false; rede = null; redet = 4 + Math.random() * 5; } else { rede = pick(gaeste); rede.bl.say(pick(SAGEN)); redet = 5; } }
    };
    a.gluehtGut = () => brennt > 0.6;
    function baue() {
      holz = new THREE.Group();
      for (let i = 0; i < 3; i++) cyl(holz, 0.08, 0.08, 0.8, mat(0x8a6238), (i - 1) * 0.15, (i % 2) * 0.12, 0, 7).rotation.z = Math.PI / 2;
      holz.position.set(0, 1.0, 0.42); holz.visible = false;
      player.mesh.add(holz);
      arm = Array.from({ length: 9 }, (_, i) => { const w = i * 0.7, b = beam(scene, [fx + Math.cos(w) * 0.55, fy + 0.1, fz + Math.sin(w) * 0.55], [fx, fy + 0.95, fz], 0.1, 0.1, mat(i % 2 ? 0x8a6238 : 0x6e4a2a)); b.visible = false; return b; });
      ort(a, ...STAPEL, 1.8, () => (st?.p === 'holz' && !st.traegt ? 'E: Holz nehmen' : ''), () => { st.traegt = holz.visible = true; });
      ort(a, fx, fz, 2.5, () => (!st ? '' : st.p === 'holz' ? (st.traegt ? 'E: Holz aufschichten' : '') : st.p === 'zuend' ? 'E: Anzünden' : st.p === 'pusten' ? 'E: Pusten' : ''), () => {
        if (st.p === 'holz' && st.traegt) { st.traegt = holz.visible = false; for (let i = 0; i < 3; i++) arm[st.n * 3 + i].visible = true; if (++st.n === SOLL) st.p = 'zuend'; }
        else if (st.p === 'zuend') { st.p = 'pusten'; carry.toast('🔥 Es glimmt! Pusten, wenn der Punkt im hellen Bereich ist'); }
        else if (st.p === 'pusten' && st.sperre <= 0) {
          st.sperre = 0.35;
          const trifft = Math.abs(st.pendel) < 0.34;
          st.glut = klemm(st.glut + (trifft ? 0.2 : -0.1), 0.1, 1);
          if (!trifft) { st.daneben++; carry.toast('💨 Zu früh – fast ausgeblasen'); }
          if (st.glut >= 1) {
            st.p = 'aus';
            job.feuerAn();
            job.fertig({ gut: st.daneben < 5, lohn: L.feuer, tipp: st.daneben < 3 ? 2 : 1, text: 'Das Lagerfeuer brennt, die ersten Gäste rücken schon näher' });
          }
        }
      });
    }
    Object.assign(a, {
      stand: () => st,
      start() {
        if (!holz) baue();
        st = { p: 'holz', n: 0, traegt: false, glut: 0.2, t: 0, pendel: 1, sperre: 0, daneben: 0 };
        for (const b of arm) b.visible = false;
      },
      update(dt) {
        if (st.p !== 'pusten') return;
        st.t += dt * (2.0 + st.glut * 0.9); st.sperre -= dt;
        st.pendel = Math.sin(st.t);
        st.glut = Math.max(0.1, st.glut - dt * 0.015);
      },
      ziel() { return st.p === 'holz' && !st.traegt ? [...STAPEL, 'Holzstapel'] : [fx, fz, 'Feuerstelle']; },
      hud() {
        if (st.p === 'holz') return `🪵 Holz aufschichten: ${st.n} / ${SOLL}${nah(fx, fz, 40) ? '' : ' – die Feuerstelle ist oben am Aussichtspunkt'}`;
        if (st.p === 'zuend') return '🔥 Der Holzstoß steht – jetzt anzünden (E)';
        const t = Math.round((st.pendel + 1) * 9.5);
        return `🔥 Glut ${balken((st.glut - 0.1) / 0.9)} · ${[...Array(20)].map((_, i) => (i === t ? '●' : i >= 6 && i <= 13 ? '▬' : '·')).join('')} – pusten, wenn der Punkt im Balken ist`;
      },
      ende(abbruch) { if (!holz) return; holz.visible = false; if (abbruch) for (const b of arm) b.visible = false; },
      loesche() { if (arm && job.arbeit !== a) for (const b of arm) b.visible = false; },
      ort: [fx, fz],
    });
    return a;
  })();

  return [einweisen, maehen, kiosk, aufsicht, becken, tonnen, fund, feuer];
}
