// Aufgabe 50 (nur im Winter, Kolpingsfamilie): Beim Bunten Fasnachtsabend in der Halle (braeuche/fasnachtsabend.js)
// alle vier Programmpunkte einmal ganz sehen und mitmachen – Gugge, die zwei Bohnesäck, BNN und Finale, egal in
// welcher Reihenfolge und an welchem Abend. Einlass ab 19:30 Uhr Spielzeit, Beginn 20:11 Uhr, das Programm läuft in
// Runden bis 23:30 Uhr. Mitmachen heißt: sitzen (E an einem freien Platz), klatschen (E) und „Berguff!“ rufen (R); bei
// der Gugge zählt auch, auf der Bühne die Gast-Pauke zu spielen. Belohnung: Räppli im Haar (Kleidung), Gugge-Tusch als Hupe.
import { BOARD_HALLE, HALLE_TUER, bald } from './_fasnacht.js';
import { ZEIT } from '../braeuche/_fasnacht-texte.js';
import { ziffern } from '../uhrzeit.js';

const PUNKTE = { gugge: 'Gugge', saeck: 'Die zwei Bohnesäck', bnn: 'BNN', finale: 'Finale' };

export default {
  id: 'fasnachtsabend', nr: 50, jahreszeit: 'winter', verein: 'kolping', title: 'Bunter Fasnachtsabend', board: BOARD_HALLE,
  text: `Die Kolpingsfamilie lädt zum Bunten Fasnachtsabend in die Halle: Einlass ab ${ziffern(ZEIT.einlass)} Uhr, Beginn um ${ziffern(ZEIT.beginn)} Uhr, `
    + `dann läuft das Programm in Runden bis ${ziffern(ZEIT.abendEnde)} Uhr – die Gugge, die zwei Bohnesäck, die BNN (Bamlacher Neuschti Noochrichte) und das Finale. `
    + 'Setz dich an einen freien Platz und mach mit: klatschen, wenn es etwas zu klatschen gibt, und „Berguff!“ rufen, wenn von der Bühne „Gääch!“ kommt. '
    + 'Wenn die Gugge spielt, darfst du auch auf die Bühne an die Gast-Pauke. Tagsüber ist der Saal offen, aber leer.',
  goal: 'Alle vier Programmpunkte des Bunten Abends ganz sehen und mitmachen',
  steps: [`Zum Bunten Abend in die Halle kommen (Einlass ${ziffern(ZEIT.einlass)} Uhr, Beginn ${ziffern(ZEIT.beginn)} Uhr)`,
    'Im Saal an einem freien Platz hinsetzen (E)',
    'Jeden Programmpunkt von Anfang an sehen und mitmachen: klatschen (E), „Berguff!“ rufen (R)'],
  reward: { ansehen: 15, title: 'Stimmungskanone', text: 'Räppli im Haar und Gugge-Tusch im Dorfpass (J)' },
  repeat: { text: 'noch einen Abend lang das ganze Programm mitmachen', punkte: 5, dorfziel: false },
  setup({ quests, braeuche, feste }, q) {
    const abend = braeuche.get('fasnachtsabend');
    quests.on('fasnachtsabend-punkt', ({ id }) => {
      if (!q.active) return;
      const g = (q.data.g ||= {});
      if (g[id]) return q.toast(`🎭 ${PUNKTE[id]}: schon abgehakt – es fehlt noch ${Object.keys(PUNKTE).filter((k) => !g[k]).map((k) => PUNKTE[k]).join(', ')}`);
      g[id] = 1;
      q.save();
      const n = Object.keys(g).length;
      if (n >= 4) return q.complete();
      q.toast(`✔ ${PUNKTE[id]} gesehen und mitgemacht (${n} / 4) – es fehlt noch ${Object.keys(PUNKTE).filter((k) => !g[k]).map((k) => PUNKTE[k]).join(', ')}`);
    });
    let check = 0;
    return (dt) => {
      if ((check -= dt) > 0) return;
      check = 0.5;
      if (!abend.phase || abend.phase === 'aus') { q.advance(0); return q.target(...HALLE_TUER, `Halle (Bunter Abend ${bald(feste, 'fasnachtsabend')})`); }
      if (!abend.sitzt && !abend.spielt) { q.advance(1); return q.target(...HALLE_TUER, 'Halle'); }
      q.advance(2);
      q.target(null);
    };
  },
};
