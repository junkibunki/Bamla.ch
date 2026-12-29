// Aufgabe 51 (nur im Winter): beim Hemdglunkiumzug der Narrenzunft Bogdemolli in Bad Bellingen mitlaufen, Häuser wecken
// und bei der Rathausbesetzung dabei sein. Umzug, Lärm und Übergabe: braeuche/hemdglunki.js.
import { ZIEL_HAEUSER } from '../braeuche/hemdglunki.js';

export default {
  id: 'hemdglunki', nr: 51, jahreszeit: 'winter', title: 'Hemdglunki',
  verein: 'narren',
  board: { id: 'narrenbrunnen', name: 'Aushang am Narrenbrunnen', x: 351.8, z: -1455.2, heading: -1.25, style: 'brett' },
  text: 'Schmutzige Dunschdig! Die Narrenzunft Bogdemolli zieht im Nachthemd vom Narrenbrunnen zum Rathaus. Ab 18:30 Uhr '
    + '(Spielzeit) gibt es am Brunnen Nachthemd, Zipfelmütze und Lärmgerät, um 18:45 Uhr geht es los. Mach Lärm im Takt der '
    + 'Trommeln, bis in den Häusern die Lichter angehen, und hol mit den Narren den Bürgermeister aus dem Bett: Er soll den '
    + 'Rathausschlüssel herausgeben! Wer spät dran ist, stößt einfach unterwegs oder am Rathaus dazu (bis etwa 19:40 Uhr).',
  goal: 'Mit den Hemdglunki das Rathaus besetzen',
  steps: ['Zum Narrenbrunnen (Umzug 18:30–20:00 Uhr) und bei der Zunft das Nachthemd holen (E)',
    `Im Takt der Trommeln Lärm machen (R) und ${ZIEL_HAEUSER} Häuser wecken`,
    'Vor dem Rathaus im Takt Lärm machen (R), bis der Bürgermeister aufwacht', 'Bei der Schlüsselübergabe dabei sein'],
  reward: { ansehen: 15, title: 'Hemdglunki' },
  repeat: { text: 'Ein Platz im Umzug', punkte: 5, dorfziel: false },
  setup({ quests, braeuche }, q) {
    const zug = braeuche.get('hemdglunki');
    quests.on('hemdglunki', ({ was, mitgemacht }) => { if (q.active && was === 'uebergabe' && mitgemacht) q.complete(); });
    return () => {
      const { stand } = zug;
      if (!stand || stand === 'heim' || (stand === 'feiern' && !zug.geraet)) { q.advance(0); return q.target(zug.TREFF.x, zug.TREFF.z, 'Narrenbrunnen'); }
      if (!zug.geraet) { q.advance(0); return q.target(zug.meister.x, zug.meister.z, 'Zunftmeister:in'); }
      if (stand === 'uebergabe' || stand === 'feiern') { q.advance(3); return q.target(zug.TUER.x, zug.TUER.z, 'Rathaus'); }
      if (stand === 'rathaus' || zug.geweckt >= ZIEL_HAEUSER) { q.advance(2); return q.target(zug.TUER.x + 5, zug.TUER.z, 'Rathaus'); }
      q.advance(1);
      const h = stand === 'marsch' && zug.naechstesHaus(40);
      if (h) q.target(h.x + h.nx * 2.5, h.z + h.nz * 2.5, 'Schlafendes Haus'); else q.target(zug.kopf.x, zug.kopf.z, 'Umzug');
    };
  },
};
