// Aufgabe 49 (nur im Winter, Narrenzunft): Beim Umzug der Bohnewaggis mitlaufen (braeuche/fasnacht.js). Der Zug stellt
// sich ab 13:30 Uhr Spielzeit auf dem Brückleweg vor der Halle auf und zieht um 14:11 Uhr los – durch die Ortsmitte
// zur Kirche und zurück. Am Leiterwägeli am Ende des Zugs zieht man die Larve an (auch unterwegs), dann zählt jede:r
// Zuschauer:in, die man mit Räppli einseift (R), und jede Orange für ein Kind (E). Was man an einem Spieltag nicht
// schafft, bleibt für den nächsten Umzug stehen. Belohnung: Waggis-Larve als Kleidung, Rätsche als Hupe.
import { BOARD_HALLE, bald } from './_fasnacht.js';
import { TREFF } from '../braeuche/fasnacht.js';
import { ZEIT } from '../braeuche/_fasnacht-texte.js';
import { ziffern } from '../uhrzeit.js';

const RAEPPLI = 12, ORANGEN = 5;

export default {
  id: 'bohnewaggis', nr: 49, jahreszeit: 'winter', verein: 'narren', title: 'Bohnewaggis', board: BOARD_HALLE,
  text: `Gääch berguff! Die Bohnewaggis ziehen mit der Gugge durchs Dorf. Aufstellung ab ${ziffern(ZEIT.aufstellung)} Uhr auf dem Brückleweg vor der Halle, `
    + `Abmarsch um ${ziffern(ZEIT.abmarsch)} Uhr: am Storchen und am Rathaus vorbei zur Kirche und wieder zurück. Am Leiterwägeli am Ende des Zugs `
    + `bekommst du Larve, Räpplisack und Orangen – auch wenn der Zug schon unterwegs ist. Seif ${RAEPPLI} Zuschauer:innen mit Räppli ein und `
    + `schenk ${ORANGEN} Kindern eine Orange.`,
  goal: `Als Waggis im Umzug ${RAEPPLI} Zuschauer:innen einseifen und ${ORANGEN} Orangen verschenken`,
  steps: [`Zum Umzug kommen: Aufstellung ab ${ziffern(ZEIT.aufstellung)} Uhr an der Halle, Abmarsch ${ziffern(ZEIT.abmarsch)} Uhr`,
    'Am Leiterwägeli am Ende des Zugs als Waggis verkleiden (E)',
    `Im Zug ${RAEPPLI} Zuschauer:innen mit Räppli einseifen (R) und ${ORANGEN} Kindern eine Orange schenken (E)`],
  reward: { ansehen: 15, title: 'Bohnewaggis', text: 'Waggis-Larve und Fasnachts-Rätsche im Dorfpass (J)' },
  repeat: { text: 'beim nächsten Umzug wieder mitlaufen', punkte: 5, dorfziel: false },
  setup({ quests, braeuche, feste }, q) {
    const fas = braeuche.get('fasnacht');
    const fertig = () => { if ((q.data.r || 0) >= RAEPPLI && (q.data.o || 0) >= ORANGEN) q.complete(); };
    const stand = () => q.toast(`🎭 ${Math.min(RAEPPLI, q.data.r || 0)} / ${RAEPPLI} eingeseift · 🍊 ${Math.min(ORANGEN, q.data.o || 0)} / ${ORANGEN} verschenkt`);
    quests.on('raeppli', ({ n }) => { if (!q.active) return; q.data.r = (q.data.r || 0) + n; q.save(); stand(); fertig(); });
    quests.on('orange', () => { if (!q.active) return; q.data.o = (q.data.o || 0) + 1; q.save(); stand(); fertig(); });
    let check = 0;
    return (dt) => {
      if ((check -= dt) > 0) return;
      check = 0.4;
      if (!fas.da) { q.advance(0); return q.target(TREFF.x, TREFF.z, `Halle (Umzug ${bald(feste, 'bohnewaggis')})`); }
      if (!fas.alsWaggis) { q.advance(1); return q.target(...fas.wagen(), 'Leiterwägeli'); }
      q.advance(2);
      q.target(...fas.kopf(), 'Umzug');
    };
  },
};
