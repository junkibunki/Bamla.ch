// Aufgabe 59 (Sommer): eine Schicht als Platzwart:in auf dem Campingplatz „Lug ins Land“ (braeuche/campingjob.js). Die
// Rezeption verteilt von 8 bis 20 Uhr Spielzeit je Schicht drei Arbeiten: Wohnmobile einweisen, Rasen mähen, Kiosk,
// Freibad, Tonnen, Fundsachen, Lagerfeuer. Geschafft ist die Schicht, wenn mehr als die Hälfte gut erledigt ist. Danach
// ist jede weitere Schicht ein Auftrag: Wer an der Rezeption anfängt, nimmt ihn von selbst an. Lohn und Trinkgeld zahlt
// die Schicht selbst aus.
import * as THREE from 'three';
import { OUTFITS } from '../person.js';
import { HORNS, audio } from '../hupe.js';
import { OUTFIT_FROM, HORN_FROM } from '../belohnungen.js';

// Poloshirt des Platzes: tannengrün, heller Kragen, Aufdruck vorn und hinten, Trillerpfeife am Band
let logo = null;
function druck() {
  if (logo) return logo;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#2d5a2a'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#f0c41a'; g.beginPath(); g.arc(162, 62, 22, 0, 7); g.fill();                              // Sonne
  g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(66, 96); g.lineTo(118, 24); g.lineTo(170, 96); g.fill();  // Zelt
  g.fillStyle = '#2d5a2a'; g.beginPath(); g.moveTo(104, 96); g.lineTo(118, 56); g.lineTo(132, 96); g.fill();
  g.fillStyle = '#f4ecd8'; g.textAlign = 'center'; g.font = 'bold 30px sans-serif'; g.fillText('Lug ins Land', 128, 128); g.font = '20px sans-serif'; g.fillText('PLATZWART:IN', 128, 152);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (logo = new THREE.MeshLambertMaterial({ map: t }));
}
OUTFITS.platzwart = { name: 'Platzwart-Polo', shirt: 0x2d5a2a, build(g) {
  const teil = (geo, m, x, y, z) => { const b = new THREE.Mesh(geo, typeof m === 'number' ? new THREE.MeshLambertMaterial({ color: m }) : m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  teil(new THREE.BoxGeometry(0.42, 0.07, 0.38), 0xf4ecd8, 0, 1.62, 0);                                    // Kragen
  teil(new THREE.PlaneGeometry(0.2, 0.125), druck(), 0.19, 1.36, 0.178);                                   // Brust
  teil(new THREE.PlaneGeometry(0.5, 0.31), druck(), 0, 1.35, -0.178).rotation.y = Math.PI;                  // Rücken
  for (const s of [-1, 1]) teil(new THREE.BoxGeometry(0.02, 0.34, 0.012), 0xf0c41a, s * 0.07, 1.45, 0.185).rotation.z = -s * 0.38; // Band
  const pf = teil(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 10), 0xd8dde2, 0, 1.27, 0.2); pf.rotation.z = Math.PI / 2;          // Pfeife
  teil(new THREE.BoxGeometry(0.03, 0.022, 0.06), 0xd8dde2, 0, 1.285, 0.225);
} };
OUTFIT_FROM.platzwart = { quest: 'platzwart' };

// Trillerpfeife: hoher Ton mit schnellem Triller (die Kugel in der Pfeife)
HORNS.trillerpfeife = { name: 'Trillerpfeife', play(t, v) {
  const ac = audio(), aus = ac.createGain();
  aus.gain.value = 0.4;
  aus.connect(ac.destination);
  for (const [ab, dauer] of [[0, 0.16], [0.24, 0.55]]) {
    const e = ac.createGain(), o = ac.createOscillator(), tr = ac.createOscillator(), hub = ac.createGain();
    e.gain.setValueAtTime(0, t + ab); e.gain.linearRampToValueAtTime(0.16 * v, t + ab + 0.02);
    e.gain.setValueAtTime(0.16 * v, t + ab + dauer - 0.05); e.gain.linearRampToValueAtTime(0, t + ab + dauer);
    o.type = 'triangle'; o.frequency.value = 2650; tr.frequency.value = 34; hub.gain.value = 230;
    tr.connect(hub).connect(o.frequency); o.connect(e).connect(aus);
    for (const q of [o, tr]) { q.start(t + ab); q.stop(t + ab + dauer + 0.02); }
  }
} };
HORN_FROM.trillerpfeife = { quest: 'platzwart' };

const def = {
  id: 'platzwart', nr: 59, jahreszeit: 'sommer', verein: 'dorf', title: 'Platzwart:in', board: 'camping-rezeption',
  nurAngenommen: true, // die Schicht bringt Gäste, hohes Gras und Kundschaft in die Welt; wer anfängt, nimmt sie an
  text: 'Hochsaison auf dem Campingplatz, und uns fehlen Hände! Wer hilft eine Schicht lang als Platzwart:in? Je nach Tageszeit gibt es Wohnmobile einzuweisen, die Zeltwiese zu mähen, Kiosk und Freibad zu versorgen, Tonnen rauszustellen oder das Lagerfeuer anzuzünden – drei Arbeiten pro Schicht. Die Rezeption gleich hier nebenan ist von 8 bis 20 Uhr besetzt.',
  goal: 'Eine Schicht als Platzwart:in schaffen (8 bis 20 Uhr)',
  steps: ['Zwischen 8 und 20 Uhr an der Rezeption die Schicht anfangen (E)', 'Die drei Arbeiten erledigen, die per Funk kommen (mindestens zwei davon gut)'],
  reward: { ansehen: 15, title: 'Platzwart:in', text: 'Platzwart-Polo und Trillerpfeife im Dorfpass · nach drei Schichten ein eigener Dauerstellplatz' },
  repeat: { text: 'etwa 11–20 € Lohn und Trinkgeld', punkte: 4, dorfziel: false, dienstLohn: 10 },
  setup(ctx, q) {
    const { quests } = ctx, c = ctx.braeuche?.get('campingjob');
    if (!c?.on) return undefined;
    c.on('start', () => {
      if (!q.accepted) quests.accept(def); // Schicht anfangen = Aufgabe bzw. Auftrag annehmen
      q.advance(1);
    });
    c.on('ende', (res) => {
      if (!q.accepted) return;
      if (res.geschafft) q.complete();
      else q.advance(0);
    });
    return () => {
      if (!c.lauf()) q.advance(0);
      const z = c.ziel();
      if (z) q.target(...z); else q.target(null);
    };
  },
};
export default def;
