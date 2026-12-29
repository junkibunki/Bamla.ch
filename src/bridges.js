// Brücken. Das DGM ist ein Geländemodell ohne Bauwerke: An der Alten Weinstraße fällt es unter der
// Eisenbahnbrücke auf das Straßenniveau ab (Gleis und Zug würden absacken), an der Bamlacher und Blansinger
// Straße ist der Überbau als Buckel im Raster geblieben (die Straße würde über die Schienen hüpfen).
// Ebenso an den Unterführungen (OSM tunnel=yes an Straßen, z. B. „Im Grund“ unter K 6347 und A 5):
// Die obere Straße sackt in die Mulde, oder ein Buckel versperrt den Durchgang.
// Deshalb: Deckshöhe als gerade Linie zwischen den Widerlagern, Gelände unter der Brücke auf die
// Fahrbahnlinie absenken, Überbau/Widerlager/Geländer als Mesh.
// Eisenbahnbrücken kommen aus bridge=yes an den Gleisen, Straßenbrücken aus dem, was eine Unterführung kreuzt.
// Damit es sauber aussieht, gilt für jede Brücke:
// – Der Überbau reicht über den abgesenkten Streifen und die Böschung des Geländemeshs dahinter hinaus,
//   sonst taucht die Fahrbahn bzw. das Gleis am Brückenende in die Mulde.
// – Unter der Brücke ist das Gelände so breit abgesenkt, dass die Böschung des 4-m-Geländemeshs erst neben
//   der unteren Fahrbahn bzw. hinter den Widerlagern beginnt.
// – Die lichte Höhe reicht für Figuren und Autos: Wo das DGM zu wenig Luft lässt, wird der Überbau schlanker
//   und nötigenfalls der Boden der Durchfahrt abgesenkt, mit Rampen entlang der anschließenden Wege.
// – Wo gar nichts unter der Brücke liegt (DGM-Buckel, Kartenrand), gibt es kein Bauwerk.
// Besondere Bauwerke (viadukt-bb.js, rheinsteg.js) tragen ihre Spannweiten selbst ein (own: eigenes Mesh, blocks:
// Pfeiler, stop: Geländer quer am Ende); Wege mit covered (bahnhof-bb.js) bekommen nur die gerade Deckslinie.
import * as THREE from 'three';

const HALF_W = 2.5;      // halbe Überbaubreite eines Gleises
const ROAD_EDGE = 1.5;   // Straßenbrücke: Kappe neben der Fahrbahn
const MOTORWAY_EDGE = 3; // Autobahn: Bankett (autobahn.js) + Kappe neben dem Standstreifen
const DECK_D = 0.9;      // Dicke des Überbaus, wo genug Luft ist
const DECK_MIN = 0.5;    // schlanker Überbau über niedrigen Durchfahrten
const ROAD_HALF = 5;     // abgesenkter Streifen beiderseits der Straßenachse (vor und hinter der Brücke)
const SIDE = 1;          // unter Eisenbahnbrücken: so weit neben der Fahrbahn noch eben
const CLEAR = 2;         // Unterführung: lichter Abstand Fahrbahnrand – Widerlager
const MESH = 4;          // Rasterweite des Geländemeshs (terrain.js): so weit reicht eine Böschung
const FOOT = ['footway', 'path', 'steps', 'cycleway', 'track'];
const headroom = (r) => (FOOT.includes(r.type) ? 2.5 : 2.8);  // lichte Höhe unter dem Überbau (Figuren sind 2,1 m groß)
const grade = (r) => (FOOT.includes(r.type) ? 0.2 : 0.18);    // steilste Rampe zur Durchfahrt
const depthFor = (air) => Math.max(DECK_MIN, Math.min(DECK_D, air));
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;

// Aneinanderstoßende, gerade Brückenstücke zu einer Spannweite zusammenfassen.
function mergeSpans(rails) {
  let segs = rails.filter((r) => r.bridge && !r.tunnel).map((r) => [r.pts[0], r.pts[r.pts.length - 1]]);
  const dir = ([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const straight = (s, t) => { const u = dir(s), v = dir(t); return Math.abs(u[0] * v[0] + u[1] * v[1]) > 0.98; };
  for (let found = true; found;) {
    found = false;
    for (let i = 0; i < segs.length && !found; i++)
      for (let j = i + 1; j < segs.length && !found; j++) {
        const [a, b] = segs[i], [c, d] = segs[j];
        const joined = near(b, c) ? [a, d] : near(b, d) ? [a, c] : near(a, c) ? [d, b] : near(a, d) ? [c, b] : null;
        if (joined && straight(segs[i], joined) && straight(segs[j], joined)) {
          segs[i] = joined;
          segs.splice(j, 1);
          found = true;
        }
      }
  }
  return segs;
}

// Schnitt Segment p→q mit c→e: [t auf p→q, u auf c→e] oder null.
function cross(p, q, c, e) {
  const rx = q[0] - p[0], rz = q[1] - p[1], sx = e[0] - c[0], sz = e[1] - c[1];
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - p[0]) * sz - (c[1] - p[1]) * sx) / den, u = ((c[0] - p[0]) * rz - (c[1] - p[1]) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null;
}

// Spannweiten mit Deckshöhe: Von jedem Ende so weit nach außen, bis das Gelände nicht mehr ansteigt
// (dort liegt der Damm bzw. die Trasse wieder auf), dazwischen geradlinig.
// Gleise (bridge=yes): a–b ist das OSM-Brückenstück. Über Unterführungen: a–b ist die lichte Öffnung
// über der Unterführung; die Mulde im DGM ist dort oft unruhig, daher bis 6 m über Dellen hinwegsuchen,
// und mindestens minExt weit, damit der abgesenkte Streifen ganz unter Deck und Widerlagern liegt.
export function findBridges(rails, roads, terrain, widthOf) {
  // Das Geländemesh (und heightAt, das ihm folgt) steigt erst eine Meshweite – schräg zum Raster bis zur
  // Diagonale – hinter dem abgesenkten Streifen wieder auf Dammhöhe: so weit muss der Überbau darüber hinausragen.
  const margin = MESH * Math.SQRT2 + 0.4;
  const span = (a, ux, uz, L, patience, ext0 = 0, ext1 = ext0) => {
    const H = (s) => terrain.heightAt(a[0] + ux * s, a[1] + uz * s);
    const outward = patience
      ? (s0, sign, minExt) => {
        let best = s0, hb = H(s0);
        for (let s = s0 + sign; Math.abs(s - s0) <= 25 && Math.abs(s - best) <= patience; s += sign)
          if (H(s) > hb + 0.06) { best = s; hb = H(s); }
        if (Math.abs(best - s0) < minExt) { best = s0 + sign * minExt; hb = H(best); }
        return { ext: Math.abs(best - s0), h: hb };
      }
      : (s0, sign, minExt) => {
        let s = s0;
        while (Math.abs(s - s0) < 25 && H(s + sign * 2) - H(s) > 0.06) s += sign;
        if (Math.abs(s - s0) < minExt) s = s0 + sign * minExt;
        return { ext: Math.abs(s - s0), h: H(s) };
      };
    const A = outward(0, -1, ext0), B = outward(L, 1, ext1);
    return { a, ux, uz, L, s0: -A.ext, s1: L + B.ext, h0: A.h, h1: B.h };
  };
  // Eisenbahnbrücken: was darunter kreuzt, bestimmt die Öffnung (o0–o1 zwischen den Widerlagern, mindestens das
  // OSM-Brückenstück) und wie weit der Überbau reichen muss (über den abgesenkten Streifen hinaus).
  const spans = mergeSpans(rails).map(([a, b]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const crossings = [];
    let e0 = 0, e1 = 0, o0 = 1, o1 = L - 1;
    for (const r of roads) {
      if (r.bored) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const p = r.pts[i - 1], q = r.pts[i], hit = cross(p, q, a, b);
        if (!hit) continue;
        const rl = Math.hypot(q[0] - p[0], q[1] - p[1]), vx = (q[0] - p[0]) / rl, vz = (q[1] - p[1]) / rl;
        const sin = Math.abs(vx * uz - vz * ux), k = Math.max(sin, 0.3), s = hit[1] * L;
        const half = widthOf(r) / 2 + SIDE + MESH, reach = half / k, open = (widthOf(r) / 2 + 1) / k;
        crossings.push({ way: r, i, x: p[0] + (q[0] - p[0]) * hit[0], z: p[1] + (q[1] - p[1]) * hit[0], vx, vz, sin, s, half });
        e0 = Math.max(e0, reach + margin - s); e1 = Math.max(e1, s + reach + margin - L);
        o0 = Math.min(o0, s - open); o1 = Math.max(o1, s + open);
      }
    }
    return { ...span(a, ux, uz, L, 0, e0, e1), rail: true, half: HALF_W, r0: Math.min(-0.5, o0 - 1.5), r1: Math.max(L + 0.5, o1 + 1.5), o0, o1, crossings };
  });
  const onRailBridge = (x, z) => spans.some((sp) => {
    if (!sp.rail) return false;
    const [s, d] = local(sp, x, z);
    return s >= sp.s0 && s <= sp.s1 && Math.abs(d) < sp.half + 1;
  });

  // Unterführungen: jede Straße und jedes Gleis, das ein tunnel=yes-Stück kreuzt, liegt dort auf einer Brücke.
  const uppers = [...roads.filter((r) => !r.tunnel), ...rails.filter((r) => !r.tunnel)];
  for (const low of roads) {
    if (!low.tunnel || low.bored) continue; // bored: Röhre unter dem Damm (fusstunnel.js), keine Brücke
    for (let i = 1; i < low.pts.length; i++) {
      const p = low.pts[i - 1], q = low.pts[i], ll = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const vx = (q[0] - p[0]) / ll, vz = (q[1] - p[1]) / ll;
      for (const way of uppers) {
        const rail = rails.includes(way);
        for (let j = 1; j < way.pts.length; j++) {
          const c = way.pts[j - 1], e = way.pts[j], hit = cross(p, q, c, e);
          // Wege, die am Portal nur anschließen, kreuzen nicht; Treffer genau auf einem Knoten nur einmal zählen
          if (!hit || hit[0] < 0.02 || hit[0] > 0.98 || hit[1] === 1) continue;
          const x = p[0] + (q[0] - p[0]) * hit[0], z = p[1] + (q[1] - p[1]) * hit[0];
          if (rail && onRailBridge(x, z)) continue; // schon als Eisenbahnbrücke erfasst
          const el = Math.hypot(e[0] - c[0], e[1] - c[1]), ux = (e[0] - c[0]) / el, uz = (e[1] - c[1]) / el;
          const sin = Math.max(0.3, Math.abs(vx * uz - vz * ux));
          // Öffnung: Fahrbahn + lichter Abstand + 1 m je Widerlager; abgesenkt wird eine Meshweite mehr,
          // damit die Böschung hinter den Widerlagern liegt und nicht in die Durchfahrt ragt
          const clear = widthOf(low) / 2 + CLEAR, half = clear + MESH;
          const L = Math.min(30, (2 * clear + 2) / sin);
          const sp = span([x - (ux * L) / 2, z - (uz * L) / 2], ux, uz, L, 6, half / sin - L / 2 + margin);
          spans.push({ ...sp, rail, ways: [way], half: rail ? HALF_W : widthOf(way) / 2 + (way.type === 'motorway' ? MOTORWAY_EDGE : ROAD_EDGE),
            r0: sp.s0, r1: sp.s1, o0: 1, o1: L - 1, under: { p, q, half, key: `${p}|${q}`, way: low, i, covered: low.covered } });
        }
      }
    }
  }

  return spans.map((sp, _, all) => {
    sp.left = sp.right = sp.half;
    // Nachbargleis bzw. Nachbarfahrbahn auf eigener Brücke: Überbauten treffen sich dazwischen, dort kein Geländer.
    for (const o of all) {
      if (o === sp || Math.abs(sp.ux * o.ux + sp.uz * o.uz) < 0.95) continue;
      const mx = o.a[0] + o.ux * o.L / 2 - sp.a[0], mz = o.a[1] + o.uz * o.L / 2 - sp.a[1];
      const along = mx * sp.ux + mz * sp.uz, side = mx * -sp.uz + mz * sp.ux;
      if (Math.abs(along - sp.L / 2) > (sp.L + o.L) / 2 || Math.abs(side) > sp.half + o.half + 1) continue;
      const edge = (Math.abs(side) * sp.half) / (sp.half + o.half);
      if (side > 0) { sp.left = Math.min(sp.left, edge); sp.joinL = true; }
      else { sp.right = Math.min(sp.right, edge); sp.joinR = true; }
      (sp.beside ||= []).push(o);
    }
    return sp;
  });
}

const deckAt = (sp, s) => sp.h0 + ((sp.h1 - sp.h0) * (s - sp.s0)) / (sp.s1 - sp.s0);

// Deckslinie der Brücken, die `pick` auswählt, sonst das Gelände.
function deckHeight(bridges, terrain, x, z, pick) {
  const h = terrain.heightAt(x, z);
  for (const sp of bridges) {
    if (!pick(sp)) continue;
    const [s, d] = local(sp, x, z);
    if (s >= sp.s0 && s <= sp.s1 && d < sp.left + 0.5 && -d < sp.right + 0.5) return Math.max(h, deckAt(sp, s));
  }
  return h;
}

// Höhe der Gleisoberkante: auf der Brücke die Deckslinie, sonst das Gelände.
export const railHeight = (bridges, terrain, x, z) => deckHeight(bridges, terrain, x, z, (sp) => sp.rail);

// Höhe einer Straße (OSM-Weg `way`): auf einer Brücke, die sie trägt, die Deckslinie, sonst das Gelände.
export const wayHeight = (bridges, terrain, x, z, way) => deckHeight(bridges, terrain, x, z, (sp) => sp.ways?.includes(way));

const STEP = 1;           // so hoch kann man auf das Deck steigen; wer tiefer ist, bleibt unter der Brücke
// Was unter dem Überbau massiv ist (längs, von–bis): die Widerlager beiderseits der Öffnung oder eigene Pfeiler
const blocks = (sp) => sp.blocks || [[sp.s0 - 1, sp.o0], [sp.o1, sp.s1 + 1]];
export const BED = 0.12;      // Gleisbett über der Deckslinie (wie die Schienenbänder)

// Brückenkoordinaten eines Punkts: s längs, d quer (links positiv).
function local(sp, x, z) {
  const dx = x - sp.a[0], dz = z - sp.a[1];
  return [dx * sp.ux + dz * sp.uz, -dx * sp.uz + dz * sp.ux];
}

// Begehbare Höhe: auf dem Deck, wenn man von oben kommt (prevY = bisherige Fußhöhe), sonst das Gelände.
export function groundHeight(bridges, terrain, x, z, prevY) {
  let h = terrain.heightAt(x, z);
  for (const sp of bridges) {
    const [s, d] = local(sp, x, z);
    if (s < sp.s0 || s > sp.s1 || d > sp.left + 0.2 || -d > sp.right + 0.2) continue;
    const deck = deckAt(sp, s) + BED;
    if (prevY >= deck - STEP) h = Math.max(h, deck);
  }
  return h;
}

// Kollision eines Kreises in Fußhöhe y: oben hält das Geländer (bzw. jede Kante mit Absturz),
// unten stehen die Widerlager im Weg. Gibt die Korrektur [dx, dz] zurück oder null.
export function bridgePush(bridges, terrain, x, z, r, y) {
  let px = 0, pz = 0;
  for (const sp of bridges) {
    const [s, d] = local(sp, x + px, z + pz);
    if (s < sp.s0 - 2 - r || s > sp.s1 + 2 + r || d > sp.left + 3 || -d > sp.right + 3) continue;
    const deck = deckAt(sp, s) + BED;
    let ds = 0, dd = 0;
    if (y >= deck - STEP) {
      if (s < sp.s0 || s > sp.s1) continue;
      for (const [side, edge] of [[1, sp.left], [-1, sp.right]]) {
        const over = side * d - (edge - 0.3 - r);
        if (over <= 0 || side * d > edge + 1) continue;
        // nur halten, wo es daneben abwärts geht (und kein Nachbardeck anschließt)
        const ox = sp.a[0] + sp.ux * s - sp.uz * side * (edge + 0.5), oz = sp.a[1] + sp.uz * s + sp.ux * side * (edge + 0.5);
        if (groundHeight(bridges, terrain, ox, oz, deck) < deck - STEP) dd -= side * over;
      }
      // Stege, die in der Luft enden (rheinsteg.js): Geländer quer am Ende
      if (sp.stop?.[0] && s < sp.s0 + 0.3 + r) ds = sp.s0 + 0.3 + r - s;
      if (sp.stop?.[1] && s > sp.s1 - 0.3 - r) ds = sp.s1 - 0.3 - r - s;
    } else {
      // Widerlager als Quader in Brückenkoordinaten, kürzester Weg hinaus
      for (const [from, to] of blocks(sp)) {
        const lo = -sp.right - 0.2 - r, hi = sp.left + 0.2 + r;
        if (s <= from - r || s >= to + r || d <= lo || d >= hi) continue;
        const out = [[from - r - s, 0], [to + r - s, 0], [0, lo - d], [0, hi - d]];
        [ds, dd] = out.reduce((m, o) => (Math.hypot(...o) < Math.hypot(...m) ? o : m));
      }
    }
    if (!ds && !dd) continue;
    px += sp.ux * ds - sp.uz * dd;
    pz += sp.uz * ds + sp.ux * dd;
  }
  return px || pz ? [px, pz] : null;
}

// Gelände unter den Brücken auf eine gerade Linie absenken (nie anheben).
// Unterführung: entlang des tunnel=yes-Stücks (etwas über die Portale hinaus) zwischen den Geländehöhen
// davor und dahinter, einmal je Stück, auch wenn mehrere Fahrbahnen darüber führen.
// Eisenbahnbrücke: entlang jeder kreuzenden Straße, unter dem Überbau so breit, dass die Böschung neben der
// Fahrbahn bleibt.
// Lässt die Linie unter einem Überbau (über seine ganze Breite, auch am bergseitigen Rand) zu wenig lichte Höhe,
// wird er schlanker (sp.depth) und der Boden dort bis auf die nötige Höhe abgesenkt; davor und dahinter steigen
// Rampen entlang der anschließenden Wege zurück ins Gelände.
export function carveUnderBridges(terrain, bridges, roads, widthOf) {
  const nodes = new Map(); // Wegenden: "x,z" → [{ r, end }]
  for (const r of roads) for (const end of [0, 1]) {
    const k = String(r.pts[end ? r.pts.length - 1 : 0]);
    if (!nodes.has(k)) nodes.set(k, []);
    nodes.get(k).push({ r, end });
  }
  const groups = new Map();
  for (const sp of bridges) if (sp.under) groups.set(sp.under.key, [...(groups.get(sp.under.key) || []), sp]);
  for (const list of groups.values()) {
    const { p, q, half, way, i, covered } = list[0].under, l = Math.hypot(q[0] - p[0], q[1] - p[1]), vx = (q[0] - p[0]) / l, vz = (q[1] - p[1]) / l;
    const w = l / 2 + 4, px = (p[0] + q[0]) / 2, pz = (p[1] + q[1]) / 2;
    const hA = terrain.heightAt(px - vx * w, pz - vz * w), hB = terrain.heightAt(px + vx * w, pz + vz * w);
    const line = (s) => hA + ((hB - hA) * (s + w)) / (2 * w), head = headroom(way), g = grade(way);
    // Unterführung mit eigenem Bauwerk unter dem Gelände (covered, bahnhof-bb.js): nur Dellen und Buckel auf die Linie bringen
    if (covered) { lower(terrain, px, pz, vx, vz, w, line, () => half); continue; }
    // je Überbau: wo er über dem Weg liegt (s ± r) und wie tief der Boden dort höchstens liegen darf
    const decks = list.map((sp) => {
      const s = (sp.a[0] + sp.ux * sp.L / 2 - px) * vx + (sp.a[1] + sp.uz * sp.L / 2 - pz) * vz, deck = deckAt(sp, sp.L / 2);
      const r = (sp.left + sp.right) / 2 / Math.max(0.3, Math.abs(vx * sp.uz - vz * sp.ux)) + 1;
      sp.depth = depthFor(deck - Math.max(line(s - r), line(s + r)) - head);
      return { s, r, floor: deck - sp.depth - head };
    });
    const F = (s) => Math.min(line(s), ...decks.map((d) => d.floor + g * Math.max(0, Math.abs(s - d.s) - d.r)));
    lower(terrain, px, pz, vx, vz, w, F, () => half);
    for (const dir of [-1, 1]) if (F(dir * w) < line(dir * w) - 0.05) ramp(terrain, nodes, way, i, [px, pz], dir, w, F(dir * w), widthOf);
  }
  for (const sp of bridges) {
    if (sp.under || !sp.crossings) continue;
    for (const c of sp.crossings) {
      const under = (sp.left + sp.right) / 2 / Math.max(c.sin, 0.2), w = Math.min(30, under + ROAD_HALF + 4);
      const hA = terrain.heightAt(c.x - c.vx * w, c.z - c.vz * w), hB = terrain.heightAt(c.x + c.vx * w, c.z + c.vz * w);
      const line = (s) => hA + ((hB - hA) * (s + w)) / (2 * w), head = headroom(c.way), g = grade(c.way), deck = deckAt(sp, c.s);
      sp.depth = Math.min(sp.depth ?? DECK_D, depthFor(deck - Math.max(line(-under - 1), line(under + 1)) - head));
      const F = (s) => Math.min(line(s), deck - sp.depth - head + g * Math.max(0, Math.abs(s) - under - 1));
      lower(terrain, c.x, c.z, c.vx, c.vz, w, F, (s) => (Math.abs(s) <= under + MESH ? c.half : Math.max(ROAD_HALF, widthOf(c.way) / 2 + 2)));
      for (const dir of [-1, 1]) if (F(dir * w) < line(dir * w) - 0.05) ramp(terrain, nodes, c.way, c.i, [c.x, c.z], dir, w, F(dir * w), widthOf);
    }
  }
  // Überbauten, die nebeneinander liegen (Gleis an Gleis), sind gleich dick – sonst zeigt die Untersicht eine Stufe
  for (let pass = 0; pass < 3; pass++)
    for (const sp of bridges) for (const o of sp.beside || []) if (sp.depth != null && o.depth != null) sp.depth = o.depth = Math.min(sp.depth, o.depth);
}

function lower(T, px, pz, vx, vz, w, line, half) {
  const R = w + half(0) + ROAD_HALF;
  const c0 = Math.max(0, Math.floor((px - R - T.minX) / T.step)), c1 = Math.min(T.cols - 1, Math.ceil((px + R - T.minX) / T.step));
  const r0 = Math.max(0, Math.floor((pz - R - T.minZ) / T.step)), r1 = Math.min(T.rows - 1, Math.ceil((pz + R - T.minZ) / T.step));
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const dx = T.minX + c * T.step - px, dz = T.minZ + r * T.step - pz;
      const q = dx * vx + dz * vz, n = -dx * vz + dz * vx;
      if (Math.abs(q) > w || Math.abs(n) > half(q)) continue;
      const k = r * T.cols + c;
      T.h[k] = Math.min(T.h[k], line(q));
    }
}

// Rampe: Vom Ende des abgesenkten Streifens (w ab Punkt c auf Segment i von `way`, Richtung dir) den Wegen folgen und
// das Gelände auf höchstens `from` + Steigung absenken, bis die Rampe das Gelände erreicht.
function ramp(T, nodes, way, i, c, dir, w, from, widthOf) {
  const g = grade(way), reach = widthOf(way) / 2 + 1.5;
  let r = way, k = dir > 0 ? i : i - 1, step = dir, at = c, dist = 0, above = 0;
  const stamp = (x, z, y) => {
    const c0 = Math.max(0, Math.ceil((x - reach - T.minX) / T.step)), c1 = Math.min(T.cols - 1, Math.floor((x + reach - T.minX) / T.step));
    const r0 = Math.max(0, Math.ceil((z - reach - T.minZ) / T.step)), r1 = Math.min(T.rows - 1, Math.floor((z + reach - T.minZ) / T.step));
    for (let rr = r0; rr <= r1; rr++)
      for (let cc = c0; cc <= c1; cc++) {
        if (Math.hypot(T.minX + cc * T.step - x, T.minZ + rr * T.step - z) > reach) continue;
        const n = rr * T.cols + cc;
        T.h[n] = Math.min(T.h[n], y);
      }
  };
  for (let guard = 0; guard < 40; guard++) {
    for (; k >= 0 && k < r.pts.length; k += step) {
      const b = r.pts[k], len = Math.hypot(b[0] - at[0], b[1] - at[1]);
      for (let t = 1; t <= len + 1e-6; t += 1) {
        const x = at[0] + ((b[0] - at[0]) * t) / len, z = at[1] + ((b[1] - at[1]) * t) / len, d = dist + t;
        if (d <= w) continue;
        const y = from + g * (d - w);
        above = y >= T.heightAt(x, z) ? above + 1 : 0;
        if (above >= 3 || d > w + 90) return;
        stamp(x, z, y);
      }
      dist += len;
      at = b;
    }
    // Wegende: mit dem Weg weiter, der am geradesten anschließt
    const prev = r.pts[k - 2 * step] || c, ux = at[0] - prev[0], uz = at[1] - prev[1], ul = Math.hypot(ux, uz) || 1;
    let best = null, bc = 0.2;
    for (const o of nodes.get(String(at)) || []) {
      if (o.r === r || o.r.bored || o.r.pts.length < 2) continue;
      const nx = o.r.pts[o.end ? o.r.pts.length - 2 : 1], vx = nx[0] - at[0], vz = nx[1] - at[1], cos = (ux * vx + uz * vz) / (ul * (Math.hypot(vx, vz) || 1));
      if (cos > bc) { bc = cos; best = o; }
    }
    if (!best) return;
    r = best.r; step = best.end ? -1 : 1; k = best.end ? r.pts.length - 2 : 1;
  }
}

// Betonüberbau mit Gesims und Stahlgeländer, Widerlager an beiden Enden bis zum Gelände.
// Geländer: an Eisenbahnbrücken über der Öffnung, an Straßenbrücken über die ganze Spannweite
// (neben den Widerlagern fällt die Böschung zur Unterführung ab).
export function buildBridges(scene, bridges, terrain) {
  const concrete = new THREE.MeshLambertMaterial({ color: 0xb3afa6 });
  const wall = new THREE.MeshLambertMaterial({ color: 0x9d988f });
  const steel = new THREE.MeshLambertMaterial({ color: 0x4a4f55 });
  for (const sp of bridges) {
    if (sp.own || sp.under?.covered) continue; // eigenes Bauwerk (viadukt-bb.js, Unterführung am Bahnhof)
    const at = (s, d) => terrain.heightAt(sp.a[0] + sp.ux * s - sp.uz * d, sp.a[1] + sp.uz * s + sp.ux * d);
    // Liegt nichts unter der Brücke (Buckel im DGM, Straße jenseits des Kartenrands), bleibt es beim Damm
    let air = 0;
    for (let s = sp.o0; s <= sp.o1; s += 1) for (const d of [-sp.right, 0, sp.left]) air = Math.max(air, deckAt(sp, s) - at(s, d));
    if (air < 1.5) continue;
    const g = new THREE.Group();
    const sm = sp.L / 2, w = sp.left + sp.right, mid = (sp.left - sp.right) / 2; // Querversatz: links = +x lokal
    const depth = sp.depth ?? DECK_D, d0 = sp.o0 - 1.5, d1 = sp.o1 + 1.5;
    g.position.set(sp.a[0] + sp.ux * sm, deckAt(sp, sm), sp.a[1] + sp.uz * sm);
    g.rotation.order = 'YXZ';
    g.rotation.y = Math.atan2(sp.ux, sp.uz);
    g.rotation.x = -Math.atan((sp.h1 - sp.h0) / (sp.s1 - sp.s0));
    const box = (bw, bh, bd, m, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
      return mesh;
    };
    // Lokale x-Achse zeigt bei rotation.y = atan2(ux, uz) nach (uz, -ux), also rechts → Vorzeichen drehen.
    box(w, depth, d1 - d0, concrete, -mid, 0.05 - depth / 2, (d0 + d1) / 2 - sm);
    const rl = sp.r1 - sp.r0, rm = (sp.r0 + sp.r1) / 2 - sm;
    for (const [side, edge, join] of [[1, sp.left, sp.joinL], [-1, sp.right, sp.joinR]]) {
      if (join) continue; // Nachbardeck auf dieser Seite
      const x = -side * (edge - 0.15);
      box(0.3, 0.45, rl, concrete, x, 0.27, rm);                       // Gesims
      box(0.06, 0.06, rl, steel, x, 1.15, rm);                          // Handlauf
      box(0.04, 0.04, rl, steel, x, 0.8, rm);                           // Knieleiste
      for (let z = sp.r0 + 0.1; z <= sp.r1 - 0.05; z += 2) box(0.06, 0.7, 0.06, steel, x, 0.85, z - sm);
    }
    // Widerlager: vom Dammende bis an die Öffnung, unten bis unter das tiefste Gelände
    for (const [from, to] of blocks(sp)) {
      let low = Infinity;
      for (let s = from; s <= to; s += 1) for (const d of [-sp.right, 0, sp.left]) low = Math.min(low, at(s, d));
      const top = 0, bottom = low - 0.5 - deckAt(sp, (from + to) / 2); // lokal: y = 0 ist die (geneigte) Deckslinie; 5 cm unter der Oberkante des Überbaus, sonst flimmern die beiden Flächen
      box(w + 0.4, top - bottom, to - from, wall, -mid, (top + bottom) / 2, (from + to) / 2 - sm);
    }
    scene.add(g);
  }
}
