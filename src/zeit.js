// Spielzeit: ein ganzer Tag mit Nacht dauert TAG_MS (3 echte Stunden) und hängt an der echten Uhr, damit alle
// Mitspieler:innen dieselbe Tageszeit sehen (kein Server nötig). Die Uhr läuft nicht gleichmäßig, weil abends die
// meisten Feste sind: Sonnenaufgang bis -untergang dauert in jeder Jahreszeit 115 echte Minuten, der Abend
// (Untergang bis Mitternacht) 50, die tiefe Nacht (Mitternacht bis Aufgang) 15; innerhalb eines Abschnitts läuft
// sie gleichmäßig. Mitternacht ist für alle Jahreszeiten derselbe echte Augenblick (dann wechselt auch spieltag()).
// Auf- und Untergang je Jahreszeit stehen in SONNENLAUF (grob 47,7° N mit Sommerzeit); eine Spielstunde davor und
// danach dämmert es. Licht, Himmel, Sonne, Mond und Sterne dazu macht jahreszeit.js, die Lichter nachtlicht.js.
//
// Schnittstelle für alle Module:
// - zeit.stunde: Spielzeit 0 … 24, wie sie gerade zu sehen ist (mit Wünschen)
// - zeit.nacht: 0 = heller Tag … 1 = tiefe Nacht (ab einer Stunde nach Sonnenuntergang)
// - zeit.horizont: Spielstunden seit Aufgang bzw. bis Untergang (> 0 am Tag), nachts negativ
// - zeit.auf, zeit.unter: Sonnenauf- und -untergang der Jahreszeit (Spielstunden)
// - zeit.text(raster = 1): Uhrzeit als '17:30', auf `raster` Minuten abgerundet; zeit.symbol(): ☀️ / 🌅 / 🌙
// - zeit.dauerBis(stunde): echte Millisekunden, bis die Spieluhr das nächste Mal diese Stunde zeigt (kennt den
//   ungleichmäßigen Lauf); zeit.dauer(von, bis): echte Millisekunden zwischen zwei Spielstunden
// - zeit.wunsch(key, stunde, gewicht): zieht die sichtbare Tageszeit für diese:n Spieler:in weich auf `stunde`
//   (kürzester Weg um die Uhr); gewicht 0 … 1 blendet ein, gewicht 0 oder stunde null nimmt den Wunsch zurück.
//   Mehrere Wünsche: der mit dem größten Gewicht gewinnt. Feste benutzen das nicht (sie hängen an der Uhr, feste.js).
// - zeit.innen: main.js meldet jeden Frame, ob die Kamera in einem Innenraum ist (dort bleibt es nachts hell)
// - spieltag(): laufende Nummer des Spieltags (wechselt alle TAG_MS, für alle gleich) – z. B. für den Dienst des Tages
// - zeit.update(jahreszeit): einmal je Frame (main.js, vor den Bräuchen)
//
// Zum Testen: ?zeit=22.5 in der Adresse hält die Uhr auf 22:30 fest; in der Konsole zeit.fest(22.5) bzw.
// game.zeit.fest(22.5), zeit.fest(null) lässt sie wieder laufen. zeit.tempo = 60 lässt die Uhr 60-mal so schnell
// laufen (ein Tag in 3 Minuten, nur bei einem selbst), zeit.ab(13.5) stellt die Uhr auf 13:30 und lässt sie von dort
// weiterlaufen (auch der Spieltag zählt dann mit).
export const TAG_MS = 3 * 60 * 60 * 1000;
let lief = 0; // Millisekunden, die der Zeitraffer der echten Uhr voraus ist
export const spieltag = (now = Date.now() + lief) => Math.floor(now / TAG_MS); // lief: Zeitraffer (zeit.tempo), sonst 0

export const SONNENLAUF = { fruehling: [6.75, 19.25], sommer: [5.5, 21.5], herbst: [6.75, 19.25], winter: [8, 17] };
export const DAEMMERUNG = 1;            // Spielstunden nach Untergang / vor Aufgang, bis es ganz dunkel bzw. hell ist
const NACHT_MIN = 15, TAG_MIN = 115;    // echte Minuten: Mitternacht bis Aufgang, Aufgang bis Untergang; der Rest ist Abend
const GANZ = TAG_MS / 60000, ABEND_MIN = GANZ - NACHT_MIN - TAG_MIN;
const TEMPO = 4, WEICH = 2.5;           // Wünsche: höchstens so viele Spielstunden je Sekunde, so schnell nachführen

const mod24 = (h) => ((h % 24) + 24) % 24;
const kurz = (d) => mod24(d + 12) - 12; // kürzester Weg um die Uhr, −12 … 12
const lauf = (key) => SONNENLAUF[key] ?? SONNENLAUF.sommer;

// echte Minute im Spieltag (0 … 180) → Spielstunde und zurück
function stundeBei(m, key) {
  const [auf, unter] = lauf(key);
  if (m < NACHT_MIN) return (auf * m) / NACHT_MIN;
  if (m < NACHT_MIN + TAG_MIN) return auf + ((unter - auf) * (m - NACHT_MIN)) / TAG_MIN;
  return unter + ((24 - unter) * (m - NACHT_MIN - TAG_MIN)) / ABEND_MIN;
}
function minuteBei(h, key) {
  const [auf, unter] = lauf(key);
  h = mod24(h);
  if (h < auf) return (h / auf) * NACHT_MIN;
  if (h < unter) return NACHT_MIN + ((h - auf) / (unter - auf)) * TAG_MIN;
  return NACHT_MIN + TAG_MIN + ((h - unter) / (24 - unter)) * ABEND_MIN;
}

// > 0: Stunden seit Aufgang bzw. bis Untergang, < 0: Stunden seit Untergang bzw. bis Aufgang
function horizont(h, key) {
  const [auf, unter] = lauf(key);
  return h >= auf && h <= unter ? Math.min(h - auf, unter - h) : -Math.min(mod24(auf - h), mod24(h - unter));
}
const nachtBei = (hz) => { const k = Math.min(1, Math.max(0, (0.25 - hz) / (0.25 + DAEMMERUNG))); return k * k * (3 - 2 * k); };

const wuensche = new Map();
let festH = null, versatz = 0, zuletzt = 0, hud = null, hudText = '';
{
  const q = typeof location !== 'undefined' ? parseFloat(new URLSearchParams(location.search).get('zeit')) : NaN;
  if (Number.isFinite(q)) festH = mod24(q);
}

export const zeit = {
  stunde: 12, nacht: 0, horizont: 6, auf: 5.5, unter: 21.5,
  echt: 12,       // Spieluhr ohne Wünsche
  jahreszeit: 'sommer',
  innen: false,
  tempo: 1,
  wuensche,

  wunsch(key, stunde, gewicht = 1) {
    if (stunde == null || !(gewicht > 0)) wuensche.delete(key);
    else wuensche.set(key, { stunde: mod24(stunde), gewicht: Math.min(1, gewicht) });
  },

  // Uhr festhalten (Spielstunde) oder mit null wieder laufen lassen
  fest(stunde) {
    festH = stunde == null || !Number.isFinite(+stunde) ? null : mod24(+stunde);
    this.update(this.jahreszeit);
    this.sofort();
    return this.text();
  },
  get festgehalten() { return festH; },

  // Uhr auf eine Spielstunde stellen und von dort weiterlaufen lassen (nur bei einem selbst, zum Ausprobieren)
  ab(stunde) {
    festH = null;
    this.update(this.jahreszeit);
    lief += this.dauer(this.echt, mod24(+stunde));
    this.update(this.jahreszeit);
    this.sofort();
    return this.text();
  },

  // Wünsche ohne Übergang gelten lassen (Tests, jahreszeit.setNacht)
  sofort() {
    versatz = this.ziel();
    this.setze();
  },

  ziel() {
    let best = null;
    for (const w of wuensche.values()) if (!best || w.gewicht > best.gewicht) best = w;
    return best ? best.gewicht * kurz(best.stunde - this.echt) : 0;
  },

  setze() {
    this.stunde = mod24(this.echt + versatz);
    this.horizont = horizont(this.stunde, this.jahreszeit);
    this.nacht = nachtBei(this.horizont);
  },

  update(key = this.jahreszeit) {
    const jetzt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = Math.min(0.5, Math.max(0, (jetzt - zuletzt) / 1000));
    zuletzt = jetzt;
    this.jahreszeit = SONNENLAUF[key] ? key : 'sommer';
    [this.auf, this.unter] = lauf(this.jahreszeit);
    if (this.tempo !== 1) lief += dt * 1000 * (this.tempo - 1); // Zeitraffer zum Ausprobieren
    this.echt = festH ?? stundeBei(((Date.now() + lief) % TAG_MS) / 60000, this.jahreszeit);
    const d = this.ziel() - versatz;
    versatz = Math.abs(d) < 0.003 ? versatz + d : versatz + Math.max(-TEMPO * dt, Math.min(TEMPO * dt, d * Math.min(1, dt * WEICH)));
    this.setze();
    this.zeigen();
  },

  // echte Millisekunden von Spielstunde `von` bis zum nächsten `bis`
  dauer(von, bis, key = this.jahreszeit) {
    const m = minuteBei(bis, key) - minuteBei(von, key);
    return ((m % GANZ) + GANZ) % GANZ * 60000;
  },
  dauerBis(stunde) { return this.dauer(this.echt, stunde) / (this.tempo || 1); },

  text(raster = 1) {
    const m = Math.floor((this.stunde * 60 + 1e-6) / raster) * raster % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  },
  symbol() { return this.nacht > 0.6 ? '🌙' : this.horizont < 0.5 ? '🌅' : '☀️'; },

  // dezente Uhr im HUD (style.css: #uhr), in 5-Minuten-Schritten
  zeigen() {
    if (typeof document === 'undefined') return;
    const t = `${this.symbol()} ${this.text(5)}`;
    if (t === hudText) return;
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'uhr';
      hud.title = 'Uhrzeit in Bamlach – ein Tag dauert 3 Stunden';
      document.body.append(hud);
    }
    hud.textContent = hudText = t;
  },
};

// schon beim Laden stimmen (Module lesen zeit.stunde beim Einrichten); die Uhr im HUD kommt mit dem ersten update
zeit.echt = festH ?? stundeBei((Date.now() % TAG_MS) / 60000, 'sommer');
zeit.setze();
