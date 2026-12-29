// Spielzeit in alemannischen Worten, für Ausrufer (braeuche/ausrufer.js), Ansagen und Sprüche.
// Viertel und Halbe wie im Markgräflerland: 17:30 „halber sechsi“, 7:15 „viertel ab sibni“, 7:45 „viertel vor achti“;
// Schnapszahlen der Fasnacht bleiben genau: 14:11 „am elf ab zwei“, 20:11 „am elf ab achti“ (elf Minuten nach).
const STUND = ['zwölfi', 'eis', 'zwei', 'drü', 'vieri', 'fümfi', 'sechsi', 'sibni', 'achti', 'nüüni', 'zehni', 'elfi'];
const ZAHL = ['', 'eis', 'zwei', 'drü', 'vier', 'fümf', 'sechs', 'sibe', 'acht', 'nüün', 'zeh', 'elf', 'zwölf', 'drizeh', 'vierzeh', 'viertel',
  'sechzeh', 'sibzeh', 'achtzeh', 'nüünzeh', 'zwanzg', 'einezwanzg', 'zweiezwanzg', 'drüezwanzg', 'vierezwanzg'];

const minuten = (stunde) => ((Math.round(stunde * 60) % 1440) + 1440) % 1440;
const wort = (h) => STUND[((h % 12) + 12) % 12];

// Spielstunde (z. B. 17.5) in Worte; { genau: false } rundet auf fünf Minuten (für „S isch grad …“)
export function uhrzeit(stunde, { genau = true } = {}) {
  let min = minuten(stunde);
  if (!genau) min = (Math.round(min / 5) * 5) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  if (m === 0) return h === 0 ? 'Mitternacht' : wort(h);
  if (m === 30) return `halber ${wort(h + 1)}`;
  if (m < 25) return `${ZAHL[m]} ab ${wort(h)}`;
  if (m < 30) return `${ZAHL[30 - m]} vor halber ${wort(h + 1)}`;
  if (m <= 35) return `${ZAHL[m - 30]} ab halber ${wort(h + 1)}`;
  return `${ZAHL[60 - m]} vor ${wort(h + 1)}`;
}

// „am halber sechsi“, „am elf ab zwei“, „um Mitternacht“
export const umZeit = (stunde) => (minuten(stunde) === 0 ? 'um Mitternacht' : `am ${uhrzeit(stunde)}`);

// Tageszeit dazu: „z’Morge“, „am Nomittag“ … (14:11 und 2:11 klingen sonst gleich)
export function tageszeit(stunde) {
  const h = minuten(stunde) / 60;
  return h < 5 ? 'z\'Nacht' : h < 11 ? 'am Morge' : h < 14 ? 'z\'Mittag' : h < 17.5 ? 'am Nomittag' : h < 22 ? 'am Obe' : 'z\'Nacht';
}

// Spielstunde als „17:30“ (zeit.text() kennt nur die aktuelle Zeit)
export function ziffern(stunde) {
  const m = minuten(stunde);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
