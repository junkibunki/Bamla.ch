// Aufgabe 60 (ganzes Jahr, Dorfgemeinschaft): eine Schicht in der Gärtnerei Hugenschmidt arbeiten (braeuche/gaertner.js).
// Zwischen 8 und 18 Uhr Spielzeit bei der Meisterin oder dem Meister neben der Schiebetür des Verkaufshauses melden, dann
// drei Arbeiten der Jahreszeit machen. Danach ist jede weitere Schicht ein Auftrag, den man mit dem Schichtbeginn von selbst
// annimmt. Lohn und Trinkgeld zahlt die Schicht nach jeder Arbeit aus (Tabelle in braeuche/gaertner.js).
import * as THREE from 'three';
import { OUTFITS } from '../person.js';
import { HORNS, audio } from '../hupe.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';
import { MEISTER, VON, BIS } from '../braeuche/gaertner.js';

// Strohhut mit grünem Band, grüne Latzhose mit Tasche, darin eine Pflanzschaufel
OUTFITS.strohhut = { name: 'Strohhut und Gärtnerschürze', noHair: true, build(g) {
  const teil = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); m.material.userData.noSeason = true; m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  teil(new THREE.CylinderGeometry(0.4, 0.43, 0.03, 18), 0xe0bf72, 0, 2.05, 0);
  teil(new THREE.CylinderGeometry(0.2, 0.25, 0.17, 14), 0xe6c87e, 0, 2.14, 0);
  teil(new THREE.CylinderGeometry(0.252, 0.258, 0.05, 14), 0x2f7a3c, 0, 2.085, 0);
  teil(new THREE.BoxGeometry(0.58, 0.8, 0.02), 0x3f8a4a, 0, 0.98, 0.19);
  teil(new THREE.BoxGeometry(0.4, 0.32, 0.02), 0x3f8a4a, 0, 1.48, 0.19);
  for (const x of [-0.15, 0.15]) teil(new THREE.BoxGeometry(0.05, 0.05, 0.38), 0x2f6b3a, x, 1.635, 0);
  teil(new THREE.BoxGeometry(0.62, 0.05, 0.37), 0x2f6b3a, 0, 1.3, 0);
  teil(new THREE.BoxGeometry(0.34, 0.2, 0.02), 0x2f6b3a, 0, 1.0, 0.205);
  teil(new THREE.BoxGeometry(0.03, 0.14, 0.02), 0x8a5a34, 0.08, 1.15, 0.21);
  teil(new THREE.IcosahedronGeometry(0.04), 0xf0c030, -0.1, 1.54, 0.21).scale.set(1, 1, 0.4); // Blüte am Latz
} };
OUTFIT_FROM.strohhut = { quest: 'gaertner' };
HORNS.giesskanne = { name: 'Gießkannen-Blubbern', play(t, v) { // aufsteigende Wasserblasen
  const ac = audio(), laut = ac.createGain();
  laut.gain.value = 0.4;
  laut.connect(ac.destination);
  for (let i = 0; i < 9; i++) {
    const o = ac.createOscillator(), g = ac.createGain(), ti = t + i * 0.085 + (i % 3) * 0.012, f = 260 + ((i * 5) % 7) * 70;
    o.frequency.setValueAtTime(f, ti); o.frequency.exponentialRampToValueAtTime(f * 2.1, ti + 0.07);
    g.gain.setValueAtTime(0, ti); g.gain.linearRampToValueAtTime(0.5 * v, ti + 0.012); g.gain.exponentialRampToValueAtTime(0.001, ti + 0.085);
    o.connect(g).connect(laut); o.start(ti); o.stop(ti + 0.1);
  }
} };
HORN_FROM.giesskanne = { quest: 'gaertner' };

const def = {
  id: 'gaertner', nr: 60, jahreszeit: 'immer', verein: 'dorf', title: 'Gärtner:in',
  nurAngenommen: true,
  board: 'gaertnerei-verkauf', // Zettel am Verkaufshaus (gaertnerei-lieferung.js)
  text: `Die Gärtnerei Hugenschmidt sucht das ganze Jahr Leute mit grünem Daumen! Im Frühling wird pikiert und verkauft, im Sommer gegossen, im Herbst gerecht und gebunden, im Winter gehen Kränze und Christbäume weg. Melde dich zwischen ${VON} und ${BIS} Uhr neben der Schiebetür zur Schicht: drei Arbeiten, Lohn gleich auf die Hand.`,
  goal: `Eine Schicht in der Gärtnerei arbeiten (${VON} bis ${BIS} Uhr)`,
  steps: [`Zwischen ${VON} und ${BIS} Uhr neben der Schiebetür zur Schicht melden (E)`, 'Erste Arbeit', 'Zweite Arbeit', 'Letzte Arbeit'],
  reward: { ansehen: 15, title: 'Gärtner:in', text: 'Lohn schon ausgezahlt' },
  repeat: { text: '6–15 € Lohn und Trinkgeld', punkte: 3, dienstLohn: 12, dorfziel: false },
  setup(ctx, q) {
    const { quests } = ctx, b = ctx.braeuche?.get('gaertner');
    if (!b) return undefined;
    b.on('start', () => { if (!q.accepted) quests.accept(def); }); // Schichtbeginn = Auftrag annehmen
    b.on('ende', (res) => { if (res.gut && q.accepted) q.complete(); });
    return () => {
      q.advance(b.laeuft ? b.nr + 1 : 0);
      const z = b.laeuft ? b.ziel() : [...MEISTER, 'Gärtnerei Hugenschmidt'];
      if (z) q.target(...z);
    };
  },
};
export default def;
