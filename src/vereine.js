// Vereine: Jede Aufgabe gehört zu einem Dorfverein (verein in src/quests/*.js, ohne Angabe „dorf“) und bringt dort
// Vereinspunkte (punkte, sonst 10; je Wiederholung repeat.punkte, sonst 3). Mit dem ersten Punkt ist man Mitglied, dann
// geht es über fünf Ränge bis ganz nach oben. Die oberste Schwelle liegt über allem, was das einmalige Abhaken bringt –
// dorthin kommt nur, wer wiederkehrende Dienste (Aufgaben mit repeat) übernimmt.
// Dienst des Tages: Je Spieltag (zeit.js, alle 3 echten Stunden, für alle gleich) hat jeder Verein unter seinen
// wiederholbaren Aufgaben der Jahreszeit einen Dienst mit doppeltem Lohn und doppelten Punkten, reihum (ist eine
// Ganzjahresarbeit die einzige, nur jeden zweiten Tag).
// Wer oben ankommt, bekommt im Dorfpass (Taste J) eine Urkunde.
// Schnittstelle (window.game.vereine, quests.vereine, ctx.vereine):
// - punkte(id, n, grund?): Punkte gutschreiben, auch ohne Aufgabe (mit grund als Meldung)
// - stand(id): { punkte, rang, stufe, naechster } – rang: Name ('' = kein Mitglied), stufe: 0 … 5,
//   naechster: { name, ab, fehlt } oder null (ganz oben)
// - dienstDesTages(id): Aufgaben-Id oder null
// - Ereignis quests.on('vereinsrang', ({ id, rang, stufe })) bei Beitritt und Aufstieg
// Spielstand (quests.js): state.vereine[id] = { p: Punkte, r: höchste erreichte Stufe, at: Zeitpunkt der Urkunde }
import { spieltag, TAG_MS } from './zeit.js';

// raenge: [ab Punkten, Name] – Namen höchstens 20 Zeichen (Namensschild im Multiplayer), im Spiel eindeutig
export const VEREINE = {
  feuerwehr: { name: 'Freiwillige Feuerwehr', zusatz: 'Abteilung Bamlach', icon: '🚒', farbe: '#d8261c', gruss: 'Willkumme bi de Füürwehr! Helm uff un los',
    raenge: [[1, 'Anwärter:in'], [20, 'Feuerwehrmann:frau'], [45, 'Löschmeister:in'], [80, 'Brandmeister:in'], [130, 'Kommandant:in']] },
  musik: { name: 'Musikverein', zusatz: 'Bad Bellingen', icon: '🎺', farbe: '#2f6fc0', gruss: 'Schön, dass de mitspielsch im Musikverein',
    raenge: [[1, 'Notenwart:in'], [20, 'Jungmusiker:in'], [45, 'Flügelhornist:in'], [80, 'Solotrompeter:in'], [130, 'Dirigent:in']] },
  kolping: { name: 'Kolpingsfamilie', zusatz: 'Bamlach', icon: '🤝', farbe: '#e8762c', gruss: 'Du ghörsch jetz zue de Kolpingsfamilie',
    raenge: [[1, 'Kolpinghelfer:in'], [20, 'Kolpinggesell:in'], [50, 'Bühnenmeister:in'], [90, 'Kolpingmeister:in'], [140, 'Kolping-Vorsitz']] },
  narren: { name: 'Narrenzunft', zusatz: 'Bohnewaggis, Bogdemolli, Schiibefüür', icon: '🎭', farbe: '#b03ad0', gruss: 'Gääch berguff! Jetz bisch e Narr wie mir',
    raenge: [[1, 'Narresome'], [25, 'Hästräger:in'], [50, 'Zunftgesell:in'], [90, 'Zunftrat:rätin'], [140, 'Zunftmeister:in']] },
  sport: { name: 'Sportvereine', zusatz: 'SpVgg, Tennis, Golf, Turnverein', icon: '⚽', farbe: '#2e9e4a', gruss: 'Hopp, hopp! Jetz bisch im Sportverein',
    raenge: [[1, 'Bankdrücker:in'], [25, 'Kreisligist:in'], [55, 'Stammspieler:in'], [100, 'Spielmacher:in'], [160, 'Vereinslegende']] },
  winzer: { name: 'Rebleute', zusatz: 'Winzer:innen am Rebberg', icon: '🍇', farbe: '#8a2a56', gruss: 'Bi de Reblüt cha mr dich bruuche',
    raenge: [[1, 'Erntehelfer:in'], [25, 'Rebmann:frau'], [55, 'Kellermeister:in'], [95, 'Winzermeister:in'], [150, 'Weinkönig:in']] },
  kirche: { name: 'Pfarrgemeinde', zusatz: 'St. Peter und Paul', icon: '⛪', farbe: '#c9a227', gruss: 'Grüeß Gott un willkumme in de Pfarrgmeind',
    raenge: [[1, 'Kirchenbänkler:in'], [20, 'Ministrant:in'], [40, 'Lektor:in'], [70, 'Mesner:in'], [110, 'Pfarrgemeinderät:in']] },
  kur: { name: 'Kur- und Bäderbetrieb', zusatz: 'Bad Bellingen', icon: '♨️', farbe: '#1f9fae', gruss: 'Willkumme im Bad! S Wasser isch warm',
    raenge: [[1, 'Badegast'], [30, 'Dauergast'], [70, 'Saunameister:in'], [115, 'Bademeister:in'], [180, 'Kurdirektor:in']] },
  dorf: { name: 'Dorfgemeinschaft', zusatz: 'Bamlach und Rheinweiler', icon: '🏡', farbe: '#7a8f2a', gruss: 'Jetz ghörsch dezue im Dorf',
    raenge: [[1, 'Helfende Hand'], [40, 'Vereinsmeier:in'], [100, 'Dorfkenner:in'], [180, 'Festorganisator:in'], [320, 'Dorfälteste:r']] },
};
const BONUS = [0, 3, 5, 8, 15]; // Ansehen je Rang
export const RANGTITEL = Object.values(VEREINE).flatMap((v) => v.raenge.map(([, n]) => n));
export const vereinVon = (d) => (VEREINE[d.verein] ? d.verein : 'dorf');

const vorn = (n) => `${n > 0 ? '+' : ''}${n}`;

export class Vereine {
  constructor(quests) {
    this.q = quests;
    this.st = quests.state;
    this.tag = spieltag();
    this.offen = new Set(); // im Dorfpass aufgeklappte Vereine
    if (!this.st.vereine) this.nachtragen();
  }

  // Spielstand aus der Zeit vor den Vereinen: Punkte für schon Erledigtes, eine Meldung beim Start (melde)
  nachtragen() {
    const st = this.st, n = {};
    for (const d of this.q.defs) {
      if (!this.q.isDone(d.id)) continue;
      n[vereinVon(d)] = (n[vereinVon(d)] || 0) + (d.punkte ?? 10) + (d.repeat ? (st.auftraege[d.id]?.n || 0) * (d.repeat.punkte ?? 3) : 0);
    }
    st.vereine = {};
    let bonus = 0;
    for (const [id, p] of Object.entries(n)) {
      const r = this.stufe(id, p);
      st.vereine[id] = { p, r, ...(r === VEREINE[id].raenge.length && { at: Date.now() }) };
      for (let i = 0; i < r; i++) bonus += BONUS[i];
    }
    st.ansehen += bonus;
    const k = Object.keys(n).length;
    if (k) this.hinweis = `🎖️ Neu: Vereine! Für deine Aufgaben bisch jetz in ${k} ${k === 1 ? 'Verein' : 'Vereine'} debii${bonus ? ` (+${bonus} Ansehen)` : ''} – lueg im Dorfpass (J)`;
    this.q.save();
  }
  melde() { if (this.hinweis) this.q.toast(this.hinweis, 8); this.hinweis = null; }

  stufe(id, p) { return VEREINE[id].raenge.filter(([ab]) => p >= ab).length; }

  punkte(id, n, grund) {
    if (!VEREINE[id] || !Number.isFinite(n) || !n) return;
    const { icon, name, gruss, raenge } = VEREINE[id], q = this.q;
    const v = (this.st.vereine[id] ||= { p: 0, r: 0 });
    v.p = Math.max(0, v.p + n);
    if (grund) q.toast(`${icon} ${grund} (${vorn(n)} Vereinspunkte: ${name})`);
    const r = this.stufe(id, v.p), vorher = v.r;
    let plus = 0;
    while (v.r < r) { // höchste Stufe bleibt gemerkt, der Bonus kommt je Rang nur einmal
      const neu = raenge[v.r][1], alt = raenge[v.r - 1]?.[1], bonus = BONUS[v.r];
      v.r++;
      if (alt && this.st.title === alt) this.st.title = neu; // wer den Rang als Titel trägt, trägt den neuen
      if (v.r === raenge.length) v.at = Date.now();
      if (bonus) { plus += bonus; q.addAnsehen(bonus); }
      q.emit('vereinsrang', { id, rang: neu, stufe: v.r });
    }
    if (v.r > vorher) { // eine Meldung, auch wenn es gleich zwei Ränge hinaufgeht
      const neu = raenge[v.r - 1][1], dazu = plus ? ` (+${plus} Ansehen, Titel im Dorfpass)` : '';
      q.toast(vorher ? `${icon} Aufgstiege! ${name}: Du bist jetzt „${neu}“${dazu}` : `${icon} ${gruss}! Du bist jetzt dabei: ${name}, Rang „${neu}“${dazu}`, 7);
      if (v.r === raenge.length) q.toast(`🎖️ Höher goht’s nit! Deine Urkunde vom Verein hängt im Dorfpass (J)`, 8);
    }
    q.save();
    if (q.open === 'pass') q.renderPass();
  }

  stand(id) {
    const v = this.st.vereine[id], raenge = VEREINE[id]?.raenge;
    if (!raenge) return null;
    const punkte = v?.p || 0, stufe = v?.r || 0, n = raenge[stufe];
    return { punkte, stufe, rang: raenge[stufe - 1]?.[1] ?? '', naechster: n ? { name: n[1], ab: n[0], fehlt: Math.max(0, n[0] - punkte) } : null };
  }
  // Titel zur Auswahl: je Verein der höchste erreichte Rang
  titel() { return Object.keys(VEREINE).map((id) => this.stand(id).rang).filter(Boolean); }

  // ---------- Dienst des Tages ----------
  dienstDesTages(id) {
    if (!VEREINE[id]) return null;
    const k = this.q.defs.filter((d) => d.repeat && vereinVon(d) === id && this.q.inSeason(d));
    if (!k.length) return null;
    const n = spieltag() + Object.keys(VEREINE).indexOf(id), d = k[n % k.length];
    // eine Ganzjahresarbeit (jahreszeit: 'immer') allein wäre jeden Tag Dienst: dann nur jeden zweiten Spieltag
    return k.length === 1 && d.jahreszeit === 'immer' && n % 2 ? null : d.id;
  }
  istDienst(d) { return !!d.repeat && this.dienstDesTages(vereinVon(d)) === d.id; }
  // Punkte und Zusatzlohn für einen Abschluss; lauf: laufende Aufgabe/Runde (dienst: beim Annehmen war es der Dienst
  // des Tages – das gilt weiter, auch wenn der Tag unterwegs wechselt)
  verdienst(d, lauf, wiederholt) {
    const dienst = !!lauf?.dienst || this.istDienst(d), p = wiederholt ? d.repeat.punkte ?? 3 : d.punkte ?? 10;
    return { dienst, punkte: p * (dienst ? 2 : 1), lohn: dienst && wiederholt ? d.repeat.dienstLohn ?? d.repeat.lohn ?? 0 : 0 };
  }

  // Neuer Spieltag: neue Dienste
  update() {
    const t = spieltag();
    if (t === this.tag) return;
    this.tag = t;
    const q = this.q;
    if (Object.keys(this.st.vereine).length) q.toast('🌅 E neue Tag! Die Vereine haben neue Dienste des Tages: doppelte Punkte und doppelter Lohn (J)', 6);
    if (q.open === 'pass') q.renderPass(); else if (q.open) q.renderBoard(q.open);
  }

  // ---------- Aushang und Dorfpass ----------
  // Zeile oben auf der Karte am Aushang
  karte(d, el) {
    const id = vereinVon(d), v = VEREINE[id], z = el('div', 'qverein', `${v.icon} ${v.name}`);
    if (this.istDienst(d)) z.append(el('b', 'qdienst', '⭐ Dienst des Tages ×2'));
    return z;
  }

  // Ein Block je Verein: Kopf mit Rang, Balken und Dienst des Tages, aufgeklappt Ränge, Urkunde und Stempel
  renderPass(p, el, stempel, brett) {
    const q = this.q, rest = Math.max(1, Math.ceil((TAG_MS - (Date.now() % TAG_MS)) / 60000)), h = Math.floor(rest / 60);
    p.append(el('div', 'qlevel', `Vereine: ⭐ Dienst des Tages bringt doppelte Punkte und doppelten Lohn – neue Dienste in ${h ? h + ' h ' : ''}${rest % 60} min`));
    for (const [id, v] of Object.entries(VEREINE)) {
      const defs = q.defs.filter((d) => vereinVon(d) === id), s = this.stand(id), offen = this.offen.has(id);
      const dienst = defs.find((d) => d.id === this.dienstDesTages(id));
      const box = el('div', 'qv' + (offen ? ' offen' : '') + (s.naechster ? '' : ' voll'));
      box.style.setProperty('--vf', v.farbe);
      const kopf = el('button', 'qvkopf');
      kopf.setAttribute('aria-expanded', offen);
      kopf.addEventListener('click', () => { if (!this.offen.delete(id)) this.offen.add(id); q.renderPass(); });
      const mitte = el('div', 'qvmitte'), zeile = el('div', 'qvzeile'), bar = el('div', 'qbar'), fill = el('i');
      zeile.append(el('b', null, v.name), el('span', null, `✔ ${defs.filter((d) => q.isDone(d.id)).length} / ${defs.length}`));
      const von = v.raenge[s.stufe - 1]?.[0] ?? 0, n = s.naechster;
      fill.style.width = `${n ? Math.max(0, Math.min(100, (100 * (s.punkte - von)) / (n.ab - von))) : 100}%`;
      bar.append(fill);
      const gefunden = dienst && q.state.quests[dienst.id];
      mitte.append(zeile, el('div', 'qvrang', !s.stufe ? 'noch nicht dabei' : `${s.rang} · ${s.punkte}${n ? ` / ${n.ab}` : ''} Punkte`), bar);
      if (dienst) mitte.append(el('div', 'qvdienst', `⭐ ${gefunden ? dienst.title : `Neu: ${brett(dienst)}`}`));
      kopf.append(el('i', 'qvicon', v.icon), mitte, el('span', 'qvpfeil', offen ? '▾' : '▸'));
      box.append(kopf);
      if (offen) {
        const innen = el('div', 'qvinnen');
        if (!n) {
          const u = el('div', 'qurkunde');
          u.append(el('small', null, 'Urkunde'), el('b', null, q.ctx?.multiplayer?.name || 'Du'), el('span', null, `${s.rang} · ${v.name}`),
            el('small', null, `Mit Dank für treue Dienste, ${new Date(this.st.vereine[id].at || Date.now()).toLocaleDateString('de-DE')}`));
          innen.append(u);
        }
        innen.append(el('div', 'qsmall', v.zusatz));
        const leiter = el('div', 'qvraenge');
        v.raenge.forEach(([ab, name], i) => leiter.append(el('span', i < s.stufe ? 'da' : '', `${name} (${ab})`)));
        const grid = el('div', 'qstamps');
        for (const d of defs) grid.append(stempel(d, d === dienst));
        innen.append(leiter, grid);
        box.append(innen);
      }
      p.append(box);
    }
  }
}
