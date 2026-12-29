// Aufgabe 56 (Herbst, Rebleute): ein eigenes Rebstück pachten, herbsten und den ersten eigenen Wein im Keller haben
// (braeuche/rebstueck.js – dort stehen der ganze Kreislauf und die Preise). Zählt auch nebenbei; die Arbeit im
// Winter, Frühling und Sommer gehört nicht zur Aufgabe, macht die Lese aber größer und den Wein besser.
import { REBSTUECK, PACHT, KELTERN } from '../braeuche/rebstueck.js';
import { STRAUSSI } from '../braeuche/straussi.js';

export default {
  id: 'rebstueck', nr: 56, jahreszeit: 'herbst', verein: 'winzer', punkte: 15, title: 'Eigenes Rebstück',
  board: 'rebberg',
  text: `Rebstück zu verpachten: 3,7 Ar Gutedel mit altem Rebhäusle, gleich hinter dem Rebgärtle Richtung Alte Weinstraße, ${PACHT} €. Wer pachtet, herbstet selbst, lässt bei Männlins in der Kirchstraße keltern (${KELTERN} € je Kiste) und hat seinen eigenen Wein im Keller. Wer im Winter schneidet, im Frühling bindet und im Sommer das Laub ausbricht, erntet mehr und besser.`,
  goal: 'Den ersten eigenen Wein im Keller am Rebhäusle haben',
  steps: [`Am Schild beim Rebhäusle das Rebstück pachten (${PACHT} €)`, 'Bei Tageslicht die eigenen Trauben lesen (E)', 'Die Kisten zur Trotte bei Männlins Straußi tragen und keltern lassen (E)'],
  reward: { ansehen: 20, title: 'Rebbesitzer:in', text: 'eigener Wein zum Verkaufen und Ausschenken' },
  setup(ctx, q) {
    const r = ctx.braeuche?.get('rebstueck');
    if (!r) return undefined;
    return () => {
      const s = r.stand();
      if (s.gesamt > 0) { q.complete(); return; }
      if (!s.pacht) { q.advance(0); q.target(...REBSTUECK.schild, 'Rebstück zu verpachten'); }
      else if (s.kisten && !s.leseOffen) { q.advance(2); q.target(...STRAUSSI.trotte, 'Trotte bei Männlins'); }
      else { q.advance(1); q.target(...REBSTUECK.schild, 'Dein Rebstück'); }
    };
  },
};
