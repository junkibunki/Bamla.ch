// Aufgabe 58 (das ganze Jahr): als Schlosser:in bei Kienzler Metalltechnik ein Werkstück bauen – zuschneiden, schweißen,
// entgraten –, mit dem Pritschenwagen zur Kundschaft fahren und montieren. Danach als Auftrag wiederholbar: Lohn nach
// Güte, Laufbahn Azubi → Gesell:in → Meister:in. Werkstatt, Arbeitsschritte, Montageorte und Lohn: braeuche/schlosser.js.
import lehrling from './kienzler-lehrling.js';
import { ZEIT, SCHRITTE, TITEL, GESELL_AB, MEISTER_AB, GUT } from '../braeuche/schlosser.js';

export default {
  id: 'schlosser', nr: 58, jahreszeit: 'immer', title: 'Schlosser:in bei Kienzler',
  verein: 'dorf', punkte: 15,
  nurAngenommen: true, // Auftrag, Werkstück und Ladung gibt es erst mit dem Annehmen
  board: lehrling.board, // derselbe Zettel an der Hallenecke wie „Lehrling bei Kienzler“
  text: `Kienzler Metalltechnik sucht Leute, die anpacken: Am Auftragsbrett in der Ladezone unter Tor 1 hängt, was das Dorf braucht – Anlehnbügel, Handläufe, Geländer. Profile an der Bandsäge aufs Maß schneiden, am Schweißtisch die Naht mit ruhiger Hand ziehen, an der Werkbank entgraten, dann mit dem Pritschenwagen zur Kundschaft und montieren. Gearbeitet wird von ${ZEIT[0]} bis ${ZEIT[1]} Uhr; bezahlt wird nach Güte. Nach ${GESELL_AB} guten Stücken (ab ${GUT} %) gibt es den Gesellenbrief, nach ${MEISTER_AB} das Meisterstück.`,
  goal: 'Ein Werkstück bauen, ausliefern und montieren',
  steps: SCHRITTE,
  reward: { ansehen: 15, title: 'Schlosser:in', text: 'Lohn nach Güte' },
  titel: TITEL, // weitere Titel der Laufbahn: Name → Freischalt-Id (quests.js)
  // den Lohn zahlt braeuche/schlosser.js selbst und meldet ausgelieferte Stücke fürs Dorfziel
  repeat: { text: '3 bis 26 € Lohn je nach Güte und Stufe', punkte: 4, dienstLohn: 0, dorfziel: false },
  setup(ctx, q) {
    const s = ctx.braeuche?.get('schlosser');
    if (!s) return undefined;
    s.verbinde(q);
    return () => s.aufgabe(q);
  },
};
