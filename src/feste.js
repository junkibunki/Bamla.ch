// Festkalender: Feste und Bräuche finden zu festen Spielzeiten statt (zeit.js, ein Spieltag = 3 echte Stunden, für
// alle Mitspieler:innen gleich). Tagsüber steht z. B. der Holzstoß des Fasnachtsfeuers schon da, brennt aber erst
// am Abend; der Ausrufer (braeuche/ausrufer.js) läuft durchs Dorf und kündigt an, was als Nächstes kommt.
//
// Ein Brauch meldet sein Fest beim Einrichten an: ctx.feste.melde({
//   id, name, ruf?,                 // 'fackelumzug', 'Fackelumzug'; ruf: wie der Ausrufer das Fest nennt („De Fackelumzug“)
//   jahreszeit,                     // 'winter' | ['winter', 'fruehling'] | ohne Angabe: das ganze Jahr
//   von, bis,                       // Spielstunden 0 … 24, z. B. 17.5 und 18.5; bis < von geht über Mitternacht
//   ort: { x, z, name, ruf? },      // Treffpunkt (Minimap); name: kurz, Hochdeutsch (Meldungen, Dorfpass), ruf: wie der
//                                   // Ausrufer den Ort nennt (Alemannisch, ohne Angabe name)
//   ansage,                         // was der Ausrufer ruft, Alemannisch, mit Uhrzeit in Worten
// })
// und fragt dann jeden Frame oder per Ereignis:
// - laeuft(id): gerade im Zeitfenster (und in der Jahreszeit)
// - phase(id): 0 … 1 durchs Zeitfenster, −1 außerhalb
// - stundenBis(id): Spielstunden bis zum nächsten Beginn (0, solange es läuft)
// - minutenBis(id): echte Minuten bis zum nächsten Beginn (für „in öbbe 10 Minute“)
// - on(id, 'start' | 'ende', fn): beim Beginn bzw. Ende; wer mitten im Fenster ins Spiel kommt, bekommt 'start' sofort
// - heute(): alle Feste der Jahreszeit nach Beginn sortiert; naechstes(): das laufende oder nächste
// Die Zeitfenster großzügig wählen: Wer ein Fest verpasst, wartet bis zu 3 echte Stunden auf das nächste.
import { zeit, TAG_MS } from './zeit.js';

const mod24 = (h) => ((h % 24) + 24) % 24;

export class Feste {
  constructor(ctx) {
    this.ctx = ctx;
    this.alle = new Map();
    this.fns = new Map();
    this.an = new Set(); // Feste, die gerade laufen
    this.season = ctx.jahreszeit?.key ?? 'sommer';
  }

  melde(f) {
    this.alle.set(f.id, f);
    return f;
  }

  inSeason(f) { return !f.jahreszeit || [].concat(f.jahreszeit).includes(this.season); }

  laeuft(id) {
    const f = this.alle.get(id);
    return !!f && this.inSeason(f) && mod24(zeit.stunde - f.von) < mod24(f.bis - f.von);
  }

  phase(id) {
    const f = this.alle.get(id);
    return this.laeuft(id) ? mod24(zeit.stunde - f.von) / mod24(f.bis - f.von) : -1;
  }

  stundenBis(id) {
    const f = this.alle.get(id);
    return !f || this.laeuft(id) ? 0 : mod24(f.von - zeit.stunde);
  }

  // echte Minuten bis zum Beginn; zeit.dauerBis kennt den ungleichmäßigen Lauf der Uhr (nachts schneller)
  minutenBis(id) {
    const f = this.alle.get(id);
    if (!f || this.laeuft(id)) return 0;
    return (zeit.dauerBis ? zeit.dauerBis(f.von) : (this.stundenBis(id) / 24) * TAG_MS) / 60000;
  }

  heute() { return [...this.alle.values()].filter((f) => this.inSeason(f)).sort((a, b) => a.von - b.von); }

  naechstes() {
    const h = this.heute();
    return h.find((f) => this.laeuft(f.id)) ?? h.sort((a, b) => this.stundenBis(a.id) - this.stundenBis(b.id))[0] ?? null;
  }

  on(id, was, fn) {
    const k = `${id}:${was}`;
    if (!this.fns.has(k)) this.fns.set(k, []);
    this.fns.get(k).push(fn);
  }

  setSeason(key) { this.season = key; } // update meldet danach Ende und Beginn der betroffenen Feste

  update() {
    for (const f of this.alle.values()) {
      const jetzt = this.laeuft(f.id), vorher = this.an.has(f.id);
      if (jetzt === vorher) continue;
      if (jetzt) this.an.add(f.id); else this.an.delete(f.id);
      for (const fn of this.fns.get(`${f.id}:${jetzt ? 'start' : 'ende'}`) || []) fn(f);
    }
  }
}
