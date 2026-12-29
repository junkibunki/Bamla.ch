// Aufgabe 54 (nur im Frühling): Beim offiziellen Rheinauenlauf in Rheinweiler ins Ziel kommen. Strecke, Fest,
// Ausdauer und Zeitnahme: braeuche/rheinauenlauf.js. Die Zeit zählt für die Bestenliste, auch im Training.
import { START } from '../braeuche/rheinauenlauf.js';

export default {
  id: 'rheinauenlauf', nr: 54, jahreszeit: 'fruehling', title: 'Rheinauenlauf',
  verein: 'sport',
  // Aushang am Wegrand, ein paar Schritte vor dem Zielbogen
  board: { id: 'rheinauenlauf', name: 'Aushang vom TV Rheinweiler', x: -1253.5, z: 492.5, heading: -2.62, style: 'brett' },
  text: 'Der Turnverein Rheinweiler lädt zum Rheinauenlauf: zweieinhalb Kilometer durch die Rheinaue, unterm Schloss los '
    + 'und wieder zurück. Am Vormittag (10:00 bis 12:30 Uhr Spielzeit) starten die Wellen. Teil dir die Kraft gut ein – '
    + 'wer nur spurtet, dem geht unterwegs die Puste aus. Üben darf man jederzeit bei Tageslicht.',
  goal: 'Beim offiziellen Lauf ins Ziel kommen',
  steps: ['Am Vormittag zum Startbogen unterm Schloss (Lauf 10:00–12:30 Uhr)', 'Am Startbogen starten (E)',
    'Kontrollpunkte der Reihe nach ablaufen und ins Ziel'],
  reward: { ansehen: 15, title: 'Rheinauenläufer:in' },
  repeat: { text: 'Startnummer und Ruhm', punkte: 5, dorfziel: false },
  setup({ quests, feste, braeuche }, q) {
    const brauch = braeuche.get('rheinauenlauf');
    quests.on('rheinauenlauf', ({ offiziell }) => {
      if (!q.active) return;
      if (offiziell) q.complete();
      else q.toast('Gute Trainingszeit! Für die Aufgabe zählt der offizielle Lauf am Vormittag.');
    });
    return () => {
      if (brauch.lauf?.offiziell) { q.advance(2); q.target(null); return; }
      q.advance(feste.laeuft('rheinauenlauf') ? 1 : 0);
      q.target(START.x, START.z, 'Startbogen');
    };
  },
};
