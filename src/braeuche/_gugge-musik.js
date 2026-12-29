// Guggenmusik für die Bamlacher Fasnacht (Web Audio, alles synthetisch): schräg-fröhliche Blasmusik mit Pauke,
// Trommeln und Becken, wie sie die Gugge im Umzug und auf der Bühne der Halle spielt. Die Melodie ist eine eigene
// („Bohne-Marsch“, kein fremdes Stück): Teil A zum Mitpfeifen, Teil B mit Rufen, dazu Sousaphon-Bass, Nachschlag der
// Posaunen und ein Tusch. Schräg wird es durch leicht verstimmte Stimmen und ein bisschen Gewackel im Takt.
// Wie die Kapelle im Musikpavillon (musikpavillon.js) wird nur kurz vorausgeplant: Jeder Ton ist ein eigener Knoten,
// der sich nach dem Ausklingen selbst abhängt (knoten zählt mit: gestartet / beendet).
import { audio } from '../hupe.js';

export const knoten = { an: 0, aus: 0 }; // für Tests: laufende Knoten = an − aus

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
export const BPM = 126, ACHTEL = 60 / BPM / 2, TAKT = ACHTEL * 8;
// Melodie in C notiert ([Ton, Achtel], 0 = Pause), gespielt in B (−2); Akkorde je Takt
const A = [
  [[67, 1], [67, 1], [69, 1], [67, 1], [64, 2], [67, 2]], [[72, 2], [72, 1], [71, 1], [69, 2], [67, 2]],
  [[69, 1], [69, 1], [71, 1], [69, 1], [65, 2], [69, 2]], [[74, 2], [74, 1], [72, 1], [71, 2], [0, 2]],
  [[67, 1], [67, 1], [69, 1], [67, 1], [64, 2], [67, 2]], [[72, 2], [76, 2], [74, 1], [72, 1], [69, 2]],
  [[69, 1], [72, 1], [77, 2], [76, 1], [74, 1], [71, 2]], [[72, 3], [72, 1], [72, 2], [0, 2]],
];
const AC = ['C', 'C', 'F', 'G', 'C', 'C', 'F', 'C'];
const B = [
  [[76, 1], [76, 1], [76, 2], [72, 1], [72, 1], [72, 2]], [[69, 1], [69, 1], [69, 1], [72, 1], [77, 4]],
  [[74, 1], [74, 1], [74, 2], [71, 1], [71, 1], [71, 2]], [[67, 1], [69, 1], [71, 1], [74, 1], [79, 4]],
  [[76, 1], [76, 1], [76, 2], [72, 1], [72, 1], [72, 2]], [[69, 1], [72, 1], [77, 1], [81, 1], [79, 2], [77, 2]],
  [[76, 1], [74, 1], [72, 1], [71, 1], [69, 1], [71, 1], [74, 2]], [[72, 2], [67, 2], [72, 2], [0, 2]],
];
const BC = ['Am', 'F', 'G', 'G', 'Am', 'F', 'G', 'C'];
const AKKORD = { C: [48, [0, 4, 7]], F: [53, [0, 4, 7]], G: [55, [0, 4, 10]], Am: [57, [0, 3, 7]] };
const TR = -2;

// Ablauf: teile z. B. ['vor', 'A', 'B', 'A', 'schluss']. Ergebnis: Ereignisse { t, k, n?, d?, v? } nach Zeit,
// Schläge für die Pauke/das Becken zum Mitspielen (schlaege: { t, k: 'E' | 'R' }) und die Länge in Sekunden.
// „vor“: zwei Takte nur Schlagwerk (Einzählen), „marsch“: vier Takte Schlagwerk (Einmarsch), „schluss“: Schlussakkord
export function stueck(teile, seed = 1) {
  let s = seed * 7919 + 13;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ev = [], schlaege = [];
  let t = 0;
  const schlagwerk = (b0, fill, laut = 1) => {
    for (const q of [0, 4]) { ev.push({ t: b0 + q * ACHTEL, k: 'bd', v: laut, mit: true }); schlaege.push({ t: b0 + q * ACHTEL, k: 'E' }); }
    for (const q of [2, 6]) ev.push({ t: b0 + q * ACHTEL, k: 'sn', v: 0.8 * laut });
    for (const q of [1, 3, 5, 7]) ev.push({ t: b0 + q * ACHTEL + (r() - 0.5) * 0.012, k: 'sn', v: 0.3 * laut });
    if (fill) { for (const q of [6, 6.5, 7, 7.5]) ev.push({ t: b0 + q * ACHTEL, k: 'sn', v: 0.7 * laut }); ev.push({ t: b0 + 3 * ACHTEL, k: 'bd', v: 0.8 * laut, mit: true }); schlaege.push({ t: b0 + 3 * ACHTEL, k: 'E' }); }
  };
  for (const teil of teile) {
    if (teil === 'vor' || teil === 'marsch') {
      for (let b = 0; b < (teil === 'vor' ? 2 : 4); b++) { schlagwerk(t, b % 2 === 1, 0.9); if (b % 2 === 0) { ev.push({ t, k: 'cym', mit: true }); schlaege.push({ t, k: 'R' }); } t += TAKT; }
      continue;
    }
    if (teil === 'schluss') {
      for (const n of [48, 55, 60, 64, 67, 72]) ev.push({ t, d: TAKT * 0.9, k: n < 56 ? 'bass' : 'mel', n: n + TR + (n < 56 ? -12 : 0) });
      ev.push({ t, k: 'bd', v: 1.2, mit: true }, { t, k: 'cym', mit: true }, { t: t + 4 * ACHTEL, k: 'bd', v: 1.2, mit: true }, { t: t + 4 * ACHTEL, k: 'cym', mit: true });
      schlaege.push({ t, k: 'E' }, { t, k: 'R' }, { t: t + 4 * ACHTEL, k: 'E' }, { t: t + 4 * ACHTEL, k: 'R' });
      t += TAKT * 1.25;
      continue;
    }
    const mel = teil === 'A' ? A : B, ch = teil === 'A' ? AC : BC;
    mel.forEach((bar, bi) => {
      const b0 = t + bi * TAKT, [root, tones] = AKKORD[ch[bi]];
      let q = 0;
      for (const [n, len] of bar) {
        if (n) {
          ev.push({ t: b0 + q * ACHTEL + (r() - 0.5) * 0.02, d: len * ACHTEL * 0.9, k: 'mel', n: n + TR });
          if (len >= 2) ev.push({ t: b0 + q * ACHTEL + r() * 0.02, d: len * ACHTEL * 0.85, k: 'harm', n: n + TR - (tones[1] === 3 ? 3 : 4) - (r() < 0.25 ? 1 : 0) + (r() < 0.2 ? 1 : 0) });
        }
        q += len;
      }
      ev.push({ t: b0, d: ACHTEL * 1.7, k: 'bass', n: root + TR - 12 }, { t: b0 + 4 * ACHTEL, d: ACHTEL * 1.7, k: 'bass', n: root + TR - 12 + (root > 52 ? -5 : 7) });
      for (const off of [2, 6]) for (const o of tones) ev.push({ t: b0 + off * ACHTEL, d: ACHTEL * 0.8, k: 'chord', n: root + TR + 12 + o });
      schlagwerk(b0, bi % 4 === 3);
      if (bi % 4 === 0) { ev.push({ t: b0, k: 'cym', mit: true }); schlaege.push({ t: b0, k: 'R' }); }
      if (teil === 'B' && bi % 2 === 1) { ev.push({ t: b0 + 4 * ACHTEL, k: 'cym', mit: true }); schlaege.push({ t: b0 + 4 * ACHTEL, k: 'R' }); }
    });
    t += mel.length * TAKT;
  }
  ev.sort((a, b) => a.t - b.t);
  schlaege.sort((a, b) => a.t - b.t);
  return { ev, schlaege, length: t };
}

// Tusch: dreimal derselbe Akkord, der letzte lang, mit Wirbel und Becken
export function tusch() {
  const ev = [];
  [0, 0.42, 0.84].forEach((t, i) => {
    for (const n of [58, 62, 65, 70, 74]) ev.push({ t, d: i < 2 ? 0.3 : 1.5, k: n < 60 ? 'bass' : 'mel', n: n - (n < 60 ? 12 : 0) });
    ev.push({ t, k: 'bd', v: 1.2 }, { t, k: 'cym' });
  });
  for (let q = 0; q < 14; q++) ev.push({ t: 0.84 + q * 0.07, k: 'sn', v: 0.5 });
  return { ev, schlaege: [], length: 2.6 };
}

export class Gugge {
  constructor() { this.out = null; this.stk = null; this.i = 0; this.last = null; this.stumm = false; }

  ctx() {
    const ac = (this.ac = audio());
    if (!this.out) {
      this.out = ac.createGain();
      this.out.gain.value = 0;
      this.out.connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ac;
  }

  // Quelle starten; hängt sich nach dem Ausklingen selbst ab
  lauf(src, ende, t, bis) {
    knoten.an++;
    src.onended = () => { src.onended = null; knoten.aus++; ende.disconnect(); };
    src.start(t);
    src.stop(bis);
  }

  voice(type, f, t, dur, vol, cutoff, schraeg = 0) {
    const ac = this.ac, o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = (Math.random() - 0.5) * schraeg; // Cent: jede Stimme ein bisschen daneben
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(cutoff * 0.5, t); lp.frequency.linearRampToValueAtTime(cutoff, t + 0.04); lp.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.025); g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.04, dur - 0.05)); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    o.connect(lp).connect(g).connect(this.out);
    this.lauf(o, g, t, t + dur + 0.08);
  }

  hit(t, dur, vol, type, freq, q = 0.8) {
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out);
    this.lauf(s, g, t, t + dur + 0.03);
  }

  play(e, t) {
    const f = e.n ? midi(e.n) : 0;
    switch (e.k) {
      case 'mel': this.voice('sawtooth', f, t, e.d, 0.13, 2600, 45); this.voice('sawtooth', f, t + 0.012, e.d, 0.1, 2200, 70); break; // zwei Trompeten, nicht ganz einig
      case 'harm': this.voice('square', f, t, e.d, 0.06, 1500, 60); break;
      case 'chord': this.voice('sawtooth', f, t, e.d, 0.04, 1000, 50); break;
      case 'bass': this.voice('triangle', f, t, e.d, 0.34, 500, 20); this.voice('sawtooth', f, t, e.d, 0.07, 300, 20); break;
      case 'bd': {
        const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
        g.gain.setValueAtTime(0.55 * (e.v ?? 1), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        o.connect(g).connect(this.out);
        this.lauf(o, g, t, t + 0.36);
        break;
      }
      case 'sn': this.hit(t, 0.11, 0.16 * (e.v ?? 1), 'highpass', 1700); break;
      case 'cym': this.hit(t, 1.1, 0.09, 'highpass', 6000); break;
      case 'klatsch': for (let k = 0; k < (e.n2 ?? 60); k++) { const a = t + Math.random() * e.d; this.hit(a, 0.05, 0.1 * (1 - (a - t) / e.d) * (0.5 + Math.random() * 0.5), 'bandpass', 900 + Math.random() * 1400, 1.2); } break;
    }
  }

  // Stück auflegen (stueck() oder tusch()); wiederholen: von vorne, wenn es zu Ende ist
  spiel(stk) { this.stk = stk; this.i = 0; this.last = null; }

  // T: Zeit im Stück (s), vol: 0 … 1. mit = true: Pauke und Becken spielt die Spieler:in selbst (schlag)
  update(T, vol, mit = false) {
    if (!this.stk || (vol <= 0 && !this.out)) return;
    const ac = this.ctx(), ev = this.stk.ev;
    this.out.gain.setTargetAtTime(vol * 0.5, ac.currentTime, 0.2);
    if (this.last != null && T < this.last - 0.5) this.i = 0; // von vorne
    this.last = T;
    while (this.i < ev.length && ev[this.i].t < T + 0.22) {
      const e = ev[this.i++];
      if (vol > 0 && e.t >= T - 0.06 && !(mit && e.mit)) this.play(e, ac.currentTime + Math.max(0, e.t - T) + 0.04);
    }
  }

  // sofort: Paukenschlag oder Becken der Spieler:in, Klatschen, Tusch
  schlag(k, v = 1) { const ac = this.ctx(); this.out.gain.setTargetAtTime(Math.max(this.out.gain.value, 0.4), ac.currentTime, 0.02); this.play({ k, v }, ac.currentTime + 0.01); }
  klatsch(dauer, n) { if (!this.out) return; this.play({ k: 'klatsch', d: dauer, n2: n }, this.ac.currentTime + 0.02); }

  stop() { this.stk = null; this.i = 0; this.last = null; if (this.out) this.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.25); }
}
