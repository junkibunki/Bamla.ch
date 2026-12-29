// Aufgabe 57 (Herbst, Rebleute): die eigene Straußi im Hof vor dem Rebhäusle in vier Stufen ausbauen
// (braeuche/rebstueck.js: Besen und Schankerlaubnis, Tische und Bänke, Lichterkette, Holzofen). Zählt auch nebenbei.
import { REBSTUECK, STUFEN } from '../braeuche/rebstueck.js';

export default {
  id: 'eigene-straussi', nr: 57, jahreszeit: 'herbst', verein: 'winzer', punkte: 20, title: 'Eigene Straußi',
  board: 'rebberg',
  text: `Wer eigenen Wein hat, darf ihn selbst ausschenken: Vier Monate im Jahr hängt der Besen raus. An der Tür deines Rebhäusle baust du die Straußi Stück für Stück aus – ${STUFEN.map((s) => `${s.name} (${s.preis} €)`).join(', ')}. Jede Stufe bringt mehr Gäste, und der Wein bringt im Glas viel mehr als in der Kiste für den Storchen.`,
  goal: 'Die eigene Straußi am Rebhäusle voll ausbauen',
  steps: [...STUFEN.map((s) => `${s.name} kaufen (${s.preis} €, R an der Tür des Rebhäusle)`)],
  reward: { ansehen: 30, title: 'Straußwirt:in' },
  setup(ctx, q) {
    const r = ctx.braeuche?.get('rebstueck');
    if (!r) return undefined;
    return () => {
      const s = r.stand();
      if (s.stufe >= STUFEN.length) { q.complete(); return; }
      q.advance(s.stufe);
      q.target(...(s.pacht ? REBSTUECK.tuer : REBSTUECK.schild), s.pacht ? 'Dein Rebhäusle' : 'Erst das Rebstück pachten');
    };
  },
};
