// Aufgabe 48 (nur im Winter): Mit der Fackel von der Halle Bamlach zum Schibefüür-Platz ziehen und dort den Holzstoß
// anzünden (braeuche/fackelumzug.js). Der Zug geht jeden Winterabend um 17:30 Uhr Spielzeit los; die Fackel gibt es
// auch noch, wenn er schon unterwegs ist. Wer zu weit weg ist, muss wieder aufschließen.
import { FEUER } from '../scheibenfeuer.js';
import { P } from '../kindergarten-site.js';
import { spieltag } from '../zeit.js';

const NAH = 18, WEG = 32;     // Meter zur nächsten Figur im Zug: dabei / Anschluss verloren
const FRIST = 10, MIT = 10;   // Sekunden: so lange darf man zurückfallen, so lange muss man dabei gewesen sein
const [bx, bz] = P(43.2, 3.0);

export default {
  id: 'fackelumzug', nr: 48, jahreszeit: 'winter', title: 'Fackelumzug',
  verein: 'feuerwehr',
  board: { id: 'fackelumzug', name: 'Aushang der Feuerwehr', x: bx, z: bz, heading: -0.457, style: 'zettel' },
  text: 'Fackelumzug zum Schibefüür! Jeden Abend um 17:30 Uhr zieht das Dorf mit Fackeln von der Halle zum Schibefüür-Platz '
    + 'hinterm Grillplatz, Treffpunkt ab 17:00 Uhr. Fackeln verteilt die Feuerwehr – auch an alle, die zu spät kommen, der Zug '
    + 'ist schnell eingeholt. Um 18:10 Uhr wird der Holzstoß gemeinsam angezündet. Es laden ein: die Feuerwehr und die IG Schibefüür.',
  goal: 'Mit dem Fackelumzug zum Schibefüür laufen und den Holzstoß anzünden',
  steps: ['Ab 17:00 Uhr vor der Halle Bamlach eine Fackel holen (E)', 'Mit dem Zug gehen (Abmarsch 17:30 Uhr)',
    'Anschluss verloren – zum Zug aufschließen', 'Am Schibefüür-Platz den Holzstoß anzünden (E, um 18:10 Uhr)'],
  reward: { ansehen: 15, title: 'Fackelträger:in', text: 'Heißer Punsch aufs Haus' },
  repeat: { text: 'Punsch und ein warmes Herz', punkte: 5, dorfziel: false },
  setup({ quests, carry, player, braeuche, scheibenfeuer: sf }, q) {
    const zug = braeuche.get('fackelumzug');
    let fern = 0, sichern = 0, zuletzt = 0;
    const dabei = () => (q.data.tag === spieltag() ? q.data.mit ?? 0 : 0);
    quests.on('fackelfeuer', () => {
      if (!q.active) return;
      if (dabei() < MIT) return q.toast('Schön warm! Für die Aufgabe musst du aber mit dem Zug mitlaufen – morgen Abend wieder.');
      carry.add('punsch', '☕ „Do, e heiße Punsch uffs Huus!“ (G: trinken)');
      q.complete();
    });
    return () => {
      const dt = Math.min(1, Math.max(0, zug.t - zuletzt)); // Sekunden der Spieluhr: auf langsamen Geräten zählt sonst zu wenig
      zuletzt = zug.t;
      const { x, z } = player.pos;
      if (!carry.has('fackel')) {
        q.advance(0);
        q.target(...zug.KISTE, 'Fackeln an der Halle');
        return;
      }
      const d = zug.abstand(x, z);
      if (q.data.tag !== spieltag()) { q.data.tag = spieltag(); q.data.mit = 0; }
      if ((zug.zieht || sf.feuer > 0 || sf.zuendbar) && d < NAH && !player.car) {
        q.data.mit += dt;
        if ((sichern += dt) > 5) { sichern = 0; q.save(); }
      }
      if (sf.feuer > 0 || sf.zuendbar) { q.advance(3); q.target(...FEUER, 'Holzstoß'); return; }
      if (!zug.zieht) { fern = 0; q.advance(zug.t > 400 ? 3 : 1); q.target(...(zug.t > 400 ? FEUER : zug.KISTE), zug.t > 400 ? 'Holzstoß' : 'Treffpunkt'); return; }
      fern = d > WEG ? fern + dt : d < NAH ? 0 : fern;
      if (q.step === 2 ? d > NAH : fern > FRIST) { q.advance(2); q.target(...zug.schluss(), 'Ende des Zugs'); }
      else { q.advance(1); if (d > NAH) q.target(...zug.schluss(), 'Ende des Zugs'); else q.target(null); }
    };
  },
};
