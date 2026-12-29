// Aufgabe 47 (nur im Winter): Am Fasnachtsfeuer westlich vom Grillplatz eine glühende Scheibe über den Hang und den
// Rhein bis nach Frankreich schlagen (scheibenfeuer.js), solange das Feuer brennt (18:10 bis 24:00 Uhr Spielzeit). Frankreich beginnt in der Mitte des Restrheins, gut 600 m weit.
import { FEUER, STAPEL, BOCK } from '../scheibenfeuer.js';

export default {
  id: 'scheibenschlagen', nr: 47, jahreszeit: 'winter', title: 'Schiibe uff Frankriich',
  verein: 'narren',
  // Zettel am Ende des Feldwegs, wo man vom Grillplatz her ans Feuer kommt
  board: { id: 'scheibenfeuer', name: 'Zettel am Fasnachtsfeuer', x: -484.5, z: 167.5, heading: Math.PI / 2, style: 'zettel' }, // neben dem Weg, außerhalb der Kreise ums Feuer
  text: 'Schiibi, schiibo! Am Fasnachtsfeuer über der Rheinebene werden glühende Scheiben ins Tal geschlagen – jeden '
    + 'Abend von 18:10 Uhr, wenn der Fackelumzug den Holzstoß anzündet, bis Mitternacht. '
    + 'Bis uff Frankriich het\'s no keini und keine gschafft – über 600 Meter, den ganzen Hang hinunter und über den Rhein. '
    + 'Scheibe in die Glut, an den Bock, mit voller Kraft und dem richtigen Winkel schlagen. Ostwind hilft!',
  goal: 'Eine glühende Scheibe bis nach Frankreich schlagen',
  steps: ['Warten, bis das Fasnachtsfeuer brennt (18:10 bis 24:00 Uhr)', 'Haselstecken mit Scheibe am Stapel nehmen (E)', 'Die Scheibe im Feuer zum Glühen bringen (E)',
    'Am Scheibenbock schlagen (E, W/S: Winkel, Leertaste halten und loslassen)', 'Die Scheibe fliegt …'],
  reward: { ansehen: 20, title: 'Scheibenschläger:in' },
  repeat: { text: 'Ruhm und Ehre in der Zunft', punkte: 5, dorfziel: false },
  setup({ quests, scheibenfeuer: sf }, q) {
    quests.on('scheibe', ({ frankreich }) => {
      if (!q.active) return;
      if (frankreich) q.complete();
      else q.toast('Knapp daneben ist auch vorbei – am Stapel gibt\'s die nächste Scheibe.');
    });
    return () => {
      if (sf.flying) return q.advance(4);
      if (!sf.brennt) { q.advance(0); q.target(...FEUER, 'Schibefüür-Platz'); }
      else if (!sf.holding) { q.advance(1); q.target(...STAPEL, 'Scheibenstapel'); }
      else if (sf.glow < 0.35 || sf.mode === 'heat') { q.advance(2); q.target(...FEUER, 'Fasnachtsfeuer'); }
      else { q.advance(3); q.target(...BOCK, 'Scheibenbock'); }
    };
  },
};
