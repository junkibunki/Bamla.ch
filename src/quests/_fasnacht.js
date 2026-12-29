// Gemeinsames für die Aufgaben 49 und 50 der Bamlacher Fasnacht (kein Aufgaben-Modul: ohne default-Export).
// Aushang: Zettel am Vorplatz der Halle, rechts neben der Treppe zum Eingang (Blick zum Brückleweg).
import { P, A } from '../kindergarten-site.js';

const [x, z] = P(37.9, 3.3);
export const BOARD_HALLE = { id: 'halle', name: 'Aushang an der Halle', x, z, heading: -A, style: 'zettel' };
export const HALLE_TUER = P(34.2, 1.2); // Podest vor der Glastür

// „in 12 Min.“ bis zum Beginn eines Fests (echte Minuten, feste.js)
export function bald(feste, id) {
  const m = Math.round(feste.minutenBis(id));
  return m < 1 ? 'gleich' : m < 60 ? `in ${m} Min.` : `in ${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`;
}
