// Aufgabe 53 (Sommer): Beim Lichterfest im Kurpark Bad Bellingen mithelfen – Lichterbecher aufstellen, anzünden oder
// Schwimmlichter aussetzen – und ein Feuerwerk aus dem Park anschauen. Welt und Ablauf: braeuche/lichterfest.js.
import { BOARD_KURPARK } from './_bad-bellingen.js';
import { MITTE } from '../braeuche/lichterfest.js';
import { zeit } from '../zeit.js';

const ZIEL = 150; // Lichter: drei bis vier Stellen aufstellen, oder später ein paar mehr neu anzünden

export default {
  id: 'lichterfest', nr: 53, title: 'Lichterfest', board: BOARD_KURPARK,
  verein: 'musik',
  text: 'Heute Abend ist Lichterfest im Kurpark! Ab 19 Uhr (Spielzeit) werden Hunderte Lichterbecher aufgestellt: an den Wegen, um den '
    + 'Weiher und auf der Wiese. Hol dir an der Lichter-Ausgabe eine Kiste und hilf mit. In der Dämmerung, ab etwa 21:15 Uhr, werden sie '
    + 'angezündet, und auf dem Weiher schwimmen Lichter. Um 22:30 und noch einmal um 23:30 Uhr ist Feuerwerk. Auch wer später kommt, kann '
    + 'helfen: Der Wind bläst immer wieder Lichter aus.',
  goal: `${ZIEL} Lichter aufstellen oder anzünden und ein Feuerwerk aus dem Kurpark anschauen`,
  steps: ['Abends zum Lichterfest in den Kurpark (19:00–24:00 Uhr)', 'An der Lichter-Ausgabe helfen: Kiste Becher oder Stabfeuerzeug holen (E)',
    'Lichter aufstellen, anzünden oder aufs Wasser setzen (E)', 'Das Feuerwerk aus dem Kurpark anschauen (22:30 und 23:30 Uhr)'],
  reward: { ansehen: 20, title: 'Lichtermeister:in', text: 'Lampion am Stecken im Dorfpass (J)' },
  repeat: { text: 'der Park leuchtet jeden Sommerabend neu', punkte: 5, dorfziel: false },
  setup({ quests, feste, braeuche, carry, player }, q) {
    const fest = braeuche.get('lichterfest');
    const fertig = () => { if ((q.data.n || 0) >= ZIEL && q.data.feuerwerk) q.complete(); };
    quests.on('lichterfest', ({ n }) => {
      if (!q.active) return;
      const vor = q.data.n || 0;
      q.data.n = vor + n;
      q.save();
      if (vor < ZIEL) q.toast(q.data.n >= ZIEL ? `🕯️ ${q.data.n} Lichter – der Park leuchtet dank dir!` : `🕯️ ${q.data.n} von ${ZIEL} Lichtern`);
      fertig();
    });
    quests.on('lichterfest-feuerwerk', () => {
      if (!q.active) return;
      q.data.feuerwerk = true;
      q.save();
      if ((q.data.n || 0) < ZIEL) q.toast('🎆 Was für ein Feuerwerk! Jetzt noch bei den Lichtern helfen.');
      fertig();
    });
    let warten = 0;
    return (dt) => {
      if ((warten -= dt) > 0) return;
      warten = 0.4;
      const n = q.data.n || 0;
      if (!feste.laeuft('lichterfest')) { q.advance(0); q.target(MITTE.x - 12, MITTE.z + 19, 'Lichterfest im Kurpark (19:00 Uhr)'); return; }
      if (n >= ZIEL) {
        q.advance(3);
        const an = fest.feuerwerk.laeuft, naechstes = zeit.stunde < 22.5 ? '22:30' : zeit.stunde < 23.5 ? '23:30' : 'morgen um 22:30';
        q.target(191, -1512, an ? 'Feuerwerk!' : `Festwiese (Feuerwerk ${naechstes} Uhr)`);
        return;
      }
      const z = fest.ziel(player);
      const [ax, az] = fest.ausgabe.reduce((a, b) => (Math.hypot(b[0] - player.pos.x, b[1] - player.pos.z) < Math.hypot(a[0] - player.pos.x, a[1] - player.pos.z) ? b : a));
      // ohne Kiste und Feuerzeug zuerst zur Ausgabe, auch wenn am Weiher noch Schwimmlichter warten
      if (z && (z.art !== 'schwimm' || carry.has('stabfeuerzeug') || Math.hypot(z.x - player.pos.x, z.z - player.pos.z) < 25)) { q.advance(2); q.target(z.x, z.z, `${z.name} (${n}/${ZIEL} Lichter)`); }
      else { q.advance(1); q.target(ax, az, `Lichter-Ausgabe (${n}/${ZIEL} Lichter)`); }
    };
  },
};
