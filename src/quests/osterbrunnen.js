// Aufgabe 52 (nur im Frühling): Den Dorfbrunnen zu Ostern schmücken (braeuche/osterbrunnen.js, dorfbrunnen.js).
// Rundgang: Eier aus drei Nestern und den Strohhasen auf dem Hofgut im St. Alban holen, am Maltisch vor dem Kindergarten
// ausblasen (E, nicht zu hastig, sonst knackst es) und von den Kindern bemalen lassen, in der Gärtnerei Buchsgirlanden
// und Frühlingsblumen holen, dann rund um den Brunnen in fünf Stufen schmücken (E am Trog, am Stock und am Steg).
// Die Reihenfolge der Stationen ist frei, das Ziel zeigt auf die nächste fehlende.
// Wiederholung „Brunnenpflege“: frische Blumen holen, welke ersetzen, fünf heruntergewehte Eier wieder aufhängen.
import { BRUNNEN, B } from '../dorfbrunnen.js';
import { STUFEN, ALLES, HOF, TISCH, GAERTNER, LOSE } from '../braeuche/osterbrunnen.js';
import { spieltag } from '../zeit.js';

const { W, L } = BRUNNEN, [bx, bz] = B(1.05, 4.75);
const EIER = 6, MALEN = 9; // auszublasende Eier, Sekunden zum Bemalen
const WEST = B(-0.55, 1.6), NORD = B(0.95, -0.95), OST = B(W + 0.55, 1.35), MITTE = B(W / 2, L / 2);
const PUSTEN = ['Pfff …', 'Pffffff!', 'Uff, des goht uf d Backe.', 'Pfff … s Eigäl chunnt!', 'No eins …', 'Pfffffffff!'];

export default {
  id: 'osterbrunnen', nr: 52, jahreszeit: 'fruehling', title: 'Osterbrunnen', verein: 'dorf',
  nurAngenommen: true, // Eier, Farben und Schmuck gibt es nur mit der Aufgabe
  board: { id: 'dorfbrunnen', name: 'Zettel am Dorfbrunnen', x: bx, z: bz, heading: BRUNNEN.h, style: 'zettel' },
  text: 'Bald ist Ostern, und unser Dorfbrunnen steht noch ganz nackt da! Wer hilft schmücken? Eier und den Strohhasen gibt es '
    + 'auf dem Hofgut im St. Alban, bemalt werden die Eier vor dem Kindergarten, Buchsgirlanden und Blumen spendiert die Gärtnerei Hugenschmidt.',
  goal: 'Den Dorfbrunnen österlich schmücken',
  steps: ['Auf dem Hofgut im St. Alban die Eier aus drei Nestern sammeln (E)', 'Bei der Bäuerin den Strohhasen abholen (E)',
    'Die Eier am Maltisch vor dem Kindergarten ausblasen (E, schön langsam)', 'Warten, bis die Kinder fertig gemalt haben, und die Eier mitnehmen (E)',
    'In der Gärtnerei Buchsgirlanden und Frühlingsblumen holen (E)', 'Den Brunnen ringsum schmücken (E am Trog, am Brunnenstock, am Steg)',
    'Brunnenpflege: frische Frühlingsblumen in der Gärtnerei holen (E)', 'Brunnenpflege: welke Blumen ersetzen und die fünf heruntergewehten Eier aufhängen (E)'],
  reward: { ansehen: 20, title: 'Brunnenschmücker:in', text: 'Der Brunnen bleibt geschmückt – das ganze Jahr' },
  repeat: { lohn: 6, text: 'Brunnenpflege: 6 € aus der Dorfkasse', punkte: 4, dorfziel: false },
  setup({ carry, quests, braeuche, player }, q) {
    const w = braeuche.get('osterbrunnen');
    if (!w) return;
    const sag = (wer, text) => quests.ansehen?.say(wer, text, false, 5);
    const fruehling = () => quests.season === 'fruehling';
    const erst = () => q.accepted && !q.runde && fruehling(), pflege = () => q.runde > 0 && fruehling();
    const nester = () => q.data.nester ?? 0;
    const spot = (when, o) => carry.spot({ when, ...o });
    const jetzt = () => performance.now() / 1000; // echte Sekunden (dt ist bei wenig Bildern je Sekunde gedeckelt)
    let puste = 0, zuletzt = -9, malStart = null, gemeldet = false;
    const malt = () => (malStart === null ? 0 : jetzt() - malStart);

    // ---------- Hofgut im St. Alban ----------
    HOF.nester.forEach(([x, z], i) => spot(erst, {
      x, z, r: 1.7,
      hint: () => (nester() & (1 << i) ? '' : 'E: Eier aus dem Nest nehmen'),
      act: () => {
        q.data.nester = nester() | (1 << i);
        const n = [0, 1, 2].filter((j) => nester() & (1 << j)).length;
        if (n === 3) { carry.add('huehnereier', '🥚 Korb voll: zwölf frische Eier'); sag(w.bauer, 'So, jetz hesch gnueg Eier! Chumm, dr Strohhas wartet au scho.'); }
        else { q.toast(`🥚 ${n * 4} von 12 Eiern im Korb`); if (n === 1) sag(w.bauer, 'Nimm numme! D Hüehner hän hüt fliißig gleit.'); }
        q.save();
      },
    }));
    spot(erst, {
      x: HOF.frau[0], z: HOF.frau[1], r: 2.2,
      hint: () => (nester() === 7 && !q.data.hase ? 'E: Strohhasen abholen' : ''),
      act: () => { q.data.hase = true; carry.add('strohhase', '🐇 Strohhase eingepackt'); sag(w.bauer, 'Des isch dr Hoppeli. Vo Hand bunde – loss en nit ins Wasser gheie!'); q.save(); },
    });

    // ---------- Maltisch am Kindergarten ----------
    spot(erst, {
      x: TISCH[0], z: TISCH[1], r: 2.4,
      hint: () => {
        const d = q.data;
        if (d.eier) return '';
        if ((d.blasen ?? 0) >= EIER) return malt() >= MALEN ? 'E: Korb mit den bemalten Eiern nehmen' : '';
        return carry.has('huehnereier') ? `E: Ei ausblasen (${d.blasen ?? 0} / ${EIER})` : '';
      },
      act: () => {
        const d = q.data;
        if ((d.blasen ?? 0) >= EIER) {
          if (malt() < MALEN) return;
          d.eier = true; carry.add('ostereier', '🥚 Ein Korb voll bemalter Ostereier');
          sag(w.kinder[1], 'S blaue mit de Pünktli isch vo mir! Hängsch des ganz obe ane?');
          return q.save();
        }
        const t = jetzt();
        if (t - zuletzt < 0.7) { zuletzt = t; return q.toast('💥 Knacks! Nicht so hastig – zum Glück sind genug Eier da.'); }
        zuletzt = t; puste = 0.5;
        d.blasen = (d.blasen ?? 0) + 1;
        if (d.blasen < EIER) q.toast(PUSTEN[d.blasen - 1]);
        else { carry.take('huehnereier'); q.toast('🎨 Alle Eier ausgeblasen – jetzt malen die Kinder.'); sag(w.kinder[0], 'Juhu, mir dürfe mole! Ich nimm s Rot!'); }
        q.save();
      },
    });

    // ---------- Gärtnerei ----------
    const braucht = () => (q.runde ? (!q.data.blumen ? 'blumen' : '') : !q.data.gruen ? 'gruen' : !q.data.blumen ? 'blumen' : '');
    spot(() => erst() || pflege(), {
      x: GAERTNER.stand[0], z: GAERTNER.stand[1], r: 2.4,
      hint: () => ({ gruen: 'E: Buchsgirlanden nehmen', blumen: 'E: Frühlingsblumen nehmen' })[braucht()] ?? '',
      act: () => {
        const b = braucht();
        q.data[b] = true;
        if (b === 'gruen') { carry.add('buchsgirlanden'); sag(w.gaertner, 'Frisch gschnitte un bunde! D Blueme derzue stöhn au parat.'); }
        else { carry.add('osterblumen'); sag(w.gaertner, q.runde ? 'Isch scho wieder alles welk? Do hesch neui – un gieße nit vergesse!' : 'Tulipane, Primeli, Oschterglocke – für dr Brunne numme s Bescht!'); }
        q.save();
      },
    });

    // ---------- Schmücken in Stufen ----------
    const hat = (s) => !!((q.data.stufen ?? 0) & STUFEN[s]);
    const setz = (s, text) => {
      q.data.stufen = (q.data.stufen ?? 0) | STUFEN[s];
      if (hat('girlande') && hat('krone')) carry.take('buchsgirlanden');
      player.mesh.armL.rotation.x = player.mesh.armR.rotation.x = -2; // kurz hinauflangen
      q.toast(text);
      q.save();
      if (q.data.stufen !== ALLES) return;
      q.data.gepflegt = spieltag();
      quests.toast('🐣 Der Dorfbrunnen ist geschmückt!', 6);
      q.complete();
    };
    spot(erst, {
      x: WEST[0], z: WEST[1], r: 1.9,
      hint: () => (carry.has('buchsgirlanden') && !hat('girlande') ? 'E: Girlande um den Trog hängen'
        : carry.has('osterblumen') && !hat('blumen') ? 'E: Blumen auf den Rand stellen' : ''),
      act: () => {
        if (carry.has('buchsgirlanden') && !hat('girlande')) return setz('girlande', '🌿 Die Girlande hängt rund um den Trog.');
        carry.take('osterblumen'); setz('blumen', '🌷 Tulpen, Primeln und Osterglocken stehen auf dem Rand.');
      },
    });
    spot(erst, {
      x: NORD[0], z: NORD[1], r: 1.7,
      hint: () => (carry.has('buchsgirlanden') && !hat('krone') ? 'E: Osterkrone auf den Brunnenstock setzen'
        : carry.has('ostereier') && !hat('eier') ? (hat('krone') && hat('girlande') ? 'E: Eierketten aufhängen' : 'Für die Eierketten fehlen noch Girlande und Krone') : ''),
      act: () => {
        if (carry.has('buchsgirlanden') && !hat('krone')) return setz('krone', '👑 Die Buchskrone sitzt auf dem Brunnenstock.');
        if (!carry.has('ostereier') || hat('eier') || !hat('krone') || !hat('girlande')) return;
        carry.take('ostereier'); setz('eier', '🥚 Überall baumeln bunte Eier!');
      },
    });
    spot(erst, {
      x: OST[0], z: OST[1], r: 1.7,
      hint: () => (carry.has('strohhase') && !hat('hase') ? 'E: Strohhasen auf den Steg setzen' : ''),
      act: () => { carry.take('strohhase'); setz('hase', '🐇 Der Strohhase sitzt im Nest auf dem Steg.'); },
    });

    // ---------- Brunnenpflege (Wiederholung) ----------
    const fertig = () => {
      if (!q.data.gesetzt || q.data.lose !== 31) return q.save();
      quests.state.quests.osterbrunnen.data.gepflegt = spieltag();
      q.complete();
    };
    spot(pflege, {
      x: WEST[0], z: WEST[1], r: 1.9,
      hint: () => (carry.has('osterblumen') && !q.data.gesetzt ? 'E: Welke Blumen ersetzen' : ''),
      act: () => { carry.take('osterblumen'); q.data.gesetzt = true; q.toast('🌷 Der Brunnen blüht wieder.'); fertig(); },
    });
    LOSE.forEach(([x, z], i) => spot(pflege, {
      x, z, r: 1.2,
      hint: () => ((q.data.lose ?? 0) & (1 << i) ? '' : 'E: Heruntergewehtes Ei wieder aufhängen'),
      act: () => {
        q.data.lose = (q.data.lose ?? 0) | (1 << i);
        q.toast(`🥚 ${LOSE.filter((_, j) => q.data.lose & (1 << j)).length} von ${LOSE.length} Eiern hängen wieder`);
        fertig();
      },
    }));

    return (dt) => {
      const d = q.data;
      if (q.runde) {
        const holen = !d.blumen;
        q.advance(holen ? 6 : 7);
        return holen ? q.target(...GAERTNER.stand, 'Gärtnerei Hugenschmidt') : q.target(...MITTE, 'Dorfbrunnen');
      }
      w.nester.forEach((m, i) => { m.visible = !(nester() & (1 << i)); });
      // Kinder malen, sobald alle Eier ausgeblasen sind (nach dem Neuladen von vorn, es sind nur ein paar Sekunden)
      if ((puste -= dt) > 0) player.mesh.armL.rotation.x = player.mesh.armR.rotation.x = -1.9;
      const bl = d.blasen ?? 0;
      if (bl >= EIER && !d.eier) { malStart ??= jetzt(); if (!gemeldet && malt() >= MALEN) { gemeldet = true; sag(w.kinder[2], 'Fertig! Lueg, meins het sogar e Tupfe-Muschter!'); } }
      w.malen(d.eier ? 0 : bl, bl >= EIER ? Math.min(EIER, Math.floor((malt() / MALEN) * EIER)) : 0);

      const step = nester() !== 7 ? 0 : !d.hase ? 1 : bl < EIER ? 2 : !d.eier ? 3 : !d.gruen || !d.blumen ? 4 : 5;
      q.advance(step);
      if (step === 0) { const [x, z] = HOF.nester.find((_, i) => !(nester() & (1 << i))); q.target(x, z, 'Hofgut im St. Alban'); }
      else if (step === 1) q.target(...HOF.frau, 'Bäuerin');
      else if (step < 4) q.target(...TISCH, 'Kindergarten');
      else if (step === 4) q.target(...GAERTNER.stand, 'Gärtnerei Hugenschmidt');
      else {
        const f = !hat('girlande') ? WEST : !hat('krone') || !hat('eier') ? NORD : !hat('hase') ? OST : WEST;
        q.target(...f, 'Dorfbrunnen');
      }
    };
  },
};
