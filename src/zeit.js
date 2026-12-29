// Spielzeit: ein ganzer Tag mit Nacht dauert TAG_MS echte Zeit und hängt an der echten Uhr, damit alle
// Mitspieler:innen dieselbe Tageszeit sehen (kein Server nötig).
// Schnittstelle für alle Module:
// - zeit.stunde: Spielzeit 0 … 24, wie sie gerade zu sehen ist (mit Wünschen)
// - zeit.nacht: 0 = heller Tag … 1 = tiefe Nacht
// - zeit.text(): Uhrzeit als '17:30'
// - zeit.wunsch(key, stunde, gewicht): ein Ereignis (Fackelumzug, Lichterfest, Fasnachtsfeuer) zieht die Tageszeit
//   für diese:n Spieler:in auf `stunde`; gewicht 0 … 1 blendet weich ein (z. B. mit der Nähe zum Ort), gewicht 0
//   oder stunde null nimmt den Wunsch zurück. Mehrere Wünsche: der mit dem größten Gewicht gewinnt.
// - spieltag(): laufende Nummer des Spieltags (wechselt alle TAG_MS, für alle gleich) – z. B. für den Dienst des Tages
export const TAG_MS = 3 * 60 * 60 * 1000;
export const spieltag = (now = Date.now()) => Math.floor(now / TAG_MS);

const wuensche = new Map();

export const zeit = {
  stunde: 12,
  nacht: 0,
  wunsch(key, stunde, gewicht = 1) {
    if (stunde == null || gewicht <= 0) wuensche.delete(key);
    else wuensche.set(key, { stunde, gewicht: Math.min(1, gewicht) });
  },
  wuensche,
  text() {
    const m = Math.floor(this.stunde * 60 + 0.5) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  },
};
