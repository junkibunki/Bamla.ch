// Aufgabe 55 (Herbst, Rebleute): eine Schicht in Männlins Straußi an der Kirchstraße aushelfen (braeuche/straussi.js,
// straussi-bedienung.js). Offen ist nach Spielzeit von 16 bis 23 Uhr: am Rundbogentor den Besen raushängen, Neuen
// Süßen einschenken, Zwiebelwaie aus dem Ofen holen und an die Tische bringen, bevor den Gästen die Geduld ausgeht.
// Geschafft ist die Schicht, wenn mindestens die Hälfte der Gäste bedient wurde. Danach ist jede weitere Schicht ein
// Auftrag: Wer den Besen raushängt, nimmt ihn von selbst an. Lohn 8 €, das Trinkgeld gibt es obendrauf.
import * as THREE from 'three';
import { OUTFITS } from '../person.js';
import { OUTFIT_FROM } from '../belohnungen.js';
import { STRAUSSI } from '../braeuche/straussi.js';

const LOHN = 8;

// Winzerschürze: dunkelgrüne Latzschürze mit Nackenband, Tasche und gestickter Traube
OUTFITS.winzerschuerze = { name: 'Winzerschürze', build(g) {
  const teil = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  teil(new THREE.BoxGeometry(0.56, 0.86, 0.02), 0x2f5a3a, 0, 0.98, 0.19);          // Schürze bis übers Knie
  teil(new THREE.BoxGeometry(0.36, 0.3, 0.02), 0x2f5a3a, 0, 1.5, 0.19);            // Latz
  for (const x of [-0.16, 0.16]) teil(new THREE.BoxGeometry(0.04, 0.16, 0.02), 0x24462d, x, 1.68, 0.17).rotation.z = -x * 2; // Nackenband
  teil(new THREE.BoxGeometry(0.62, 0.05, 0.37), 0x24462d, 0, 1.36, 0);             // Bindeband
  teil(new THREE.BoxGeometry(0.3, 0.18, 0.015), 0x24462d, 0, 0.95, 0.205);         // Tasche
  for (let r = 0; r < 3; r++) for (let i = 0; i <= 2 - r; i++) teil(new THREE.SphereGeometry(0.022, 6, 5), 0xd9cf6a, (i - (2 - r) / 2) * 0.04, 1.55 - r * 0.037, 0.205);
  teil(new THREE.BoxGeometry(0.05, 0.03, 0.01), 0x7fae4a, 0.03, 1.6, 0.205);       // Rebblatt
} };
OUTFIT_FROM.winzerschuerze = { quest: 'straussi' };

const def = {
  id: 'straussi', nr: 55, jahreszeit: 'herbst', verein: 'winzer', title: 'Straußi',
  board: { id: 'straussi', name: 'Zettel an Männlins Straußi', x: -56.6, z: 93.3, heading: 0, style: 'zettel' },
  text: '„D Strüßi isch offe!“ Zum Neuen Süßen und zur Zwiebelwaie kommen mehr Leute, als wir bedienen können. Wer hilft eine Schicht lang aus? Ab 16 Uhr am Rundbogentor den Besen raushängen, am Schanktisch einschenken, die Waie aus dem Ofen holen und flott an die Tische bringen – Lohn und Trinkgeld gehören dir.',
  goal: 'Eine Schicht in Männlins Straußi bedienen (16 bis 23 Uhr)',
  steps: ['Zwischen 16 und 23 Uhr am Rundbogentor den Besen raushängen (E)', 'Gäste bedienen: einschenken und Waie holen (E), am Tisch servieren (E)'],
  reward: { ansehen: 15, title: 'Aushilfswirt:in', text: 'Winzerschürze im Dorfpass' },
  repeat: { lohn: LOHN, text: `${LOHN} € Lohn und dein Trinkgeld`, dorfziel: false },
  setup(ctx, q) {
    const { carry, quests } = ctx, b = ctx.braeuche?.get('straussi');
    if (!b) return undefined;
    b.on('start', () => {
      if (quests.canRepeat(def)) quests.accept(def); // Besen raushängen = Auftrag annehmen
      q.advance(1);
    });
    b.on('ende', (res) => {
      if (res.trinkgeld) carry.earn(res.trinkgeld, 'Trinkgeld aus der Straußi');
      if (!q.active || q.done && !q.runde) return;
      if (res.bedient * 2 < res.gaeste) {
        quests.toast('Wirtin: „Des isch nix gsi – d halbi Lüt sin wieder heim. Probier’s nomol!“', 6);
        q.advance(0);
        return;
      }
      if (!q.runde) carry.earn(LOHN, 'Lohn für die Schicht');
      q.complete();
    });
    return () => {
      if (b.bedienung.laeuft) q.target(null);
      else { q.advance(0); q.target(...STRAUSSI.tor, 'Männlins Straußi'); }
    };
  },
};
export default def;
