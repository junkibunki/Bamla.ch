// Bräuche und Feste (IDEEN.md): Fackelumzug, Fasnacht, Osterbrunnen, Lichterfest, Rheinauenlauf, Straußi …
//
// Jeder Brauch ist eine eigene Datei in src/braeuche/ (wird automatisch gefunden, wie die Aufgaben in src/quests/)
// mit `export default function (ctx) { … return { update?, setSeason?, … } }`:
// - ctx ist window.game (main.js): scene, world, player, carry, quests, sport, multiplayer, jahreszeit, cam, camera,
//   input, pedestrians, vehicles … und braeuche selbst. Was main.js erst später anlegt (fuhrpark, quests.ansehen,
//   quests.belohnungen), ist beim Aufruf noch nicht da – erst zur Laufzeit darauf zugreifen (ctx.fuhrpark).
// - update(dt, input, player): jeden Frame (input ruht, solange Editor, Aushang oder Karte offen sind)
// - setSeason(key): beim Start und bei jedem Wechsel der Jahreszeit ('fruehling' | 'sommer' | 'herbst' | 'winter'),
//   damit der Brauch seine Welt ein- und ausblendet
// - alles Weitere im Rückgabewert ist die Schnittstelle für die zugehörige Aufgabe: ctx.braeuche.get('<dateiname>')
// Was ein Brauch sonst braucht, gibt es schon, ohne main.js anzufassen:
// - E/R/V an einem Ort: ctx.carry.spot({ x, z, r, when?, hint, act?, alt?, voucher? }) (carry.js)
// - eigenes Spiel mit ruhender Figur (wie Golf, Tennis, Scheibenschlagen): ein Objekt { busy, noJump?, hint(player),
//   use(player), update(dt, input, player) } in ctx.sport.games hängen (sport.js)
// - Kleidung und Hupen: OUTFITS (person.js) bzw. HORNS (hupe.js) um einen Eintrag ergänzen und in OUTFIT_FROM /
//   HORN_FROM (belohnungen.js) eintragen, womit man sie bekommt – der Server lässt jede Id aus a–z, 0–9, - durch
// - Feste hängen an der Spielzeit: ctx.feste.melde({ id, name, jahreszeit, von, bis, ort, ansage }) und dann
//   ctx.feste.laeuft(id) / phase(id) / on(id, 'start' | 'ende', fn) (feste.js). Der Ausrufer kündigt sie im Dorf an.
//   Kein Brauch stellt die Tageszeit selbst um.
// - Ereignisse: ctx.quests.on / emit, Meldungen: ctx.quests.toast
import { Feste } from './feste.js';

const mods = import.meta.glob('./braeuche/*.js', { eager: true });

export class Braeuche {
  constructor(ctx) {
    this.ctx = ctx;
    this.alle = new Map();
    ctx.braeuche = this; // schon beim Einrichten erreichbar
    this.feste = ctx.feste = new Feste(ctx); // Festkalender nach Spielzeit
    for (const [pfad, m] of Object.entries(mods).sort(([a], [b]) => a.localeCompare(b))) {
      if (typeof m.default !== 'function') continue;
      const id = pfad.match(/([^/]+)\.js$/)[1];
      try { this.alle.set(id, m.default(ctx) || {}); } catch (e) { console.error(`Brauch ${id}:`, e); } // ein kaputter Brauch hält das Spiel nicht auf
    }
    this.setSeason(ctx.jahreszeit?.key ?? 'sommer');
  }

  get(id) { return this.alle.get(id); }

  setSeason(key) {
    this.season = key;
    this.feste.setSeason(key);
    for (const b of this.alle.values()) b.setSeason?.(key);
  }

  update(dt, input, player) {
    this.feste.update();
    for (const b of this.alle.values()) b.update?.(dt, input, player);
  }
}
