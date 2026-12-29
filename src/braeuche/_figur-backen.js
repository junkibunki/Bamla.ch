// Figuren für Umzüge (Hemdglunki, Fackelumzug): Eine Klötzchen-Figur aus person.js mit allem, was sie trägt (Mütze,
// Schal, Nachthemd, Reflexstreifen …), sind schnell 12 bis 20 Meshes. backen() fasst sie zu fünf zusammen – Rumpf mit
// Kopf, zwei Beine, zwei Arme – mit Farben je Ecke und einem Material für alle. Die Gelenke bleiben beweglich
// (animateWalk aus person.js geht weiter), Kopf und Haare sind danach keine eigenen Objekte mehr.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BUNT = new THREE.MeshLambertMaterial({ vertexColors: true });

// alles Sichtbare unter `wurzel` (ohne die Teilbäume in `ausser`) als ein Mesh, Lage relativ zu wurzel
export function backen(wurzel, ausser = []) {
  const geos = [], c = new THREE.Color();
  wurzel.updateMatrixWorld(true);
  const inv = wurzel.matrixWorld.clone().invert(), M = new THREE.Matrix4();
  (function sammeln(o) {
    if (ausser.includes(o) || !o.visible) return;
    if (o.isMesh) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
      c.copy(o.material.color);
      const f = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < f.length; i += 3) c.toArray(f, i);
      g.setAttribute('color', new THREE.BufferAttribute(f, 3));
      geos.push(g);
    }
    o.children.forEach(sammeln);
  })(wurzel);
  return new THREE.Mesh(mergeGeometries(geos), BUNT);
}

// Figur aus buildPerson → Gruppe mit legL, legR, armL, armR (Gruppen wie bisher) und einem Rumpf-Mesh
export function figurBacken(p) {
  const g = new THREE.Group(), glieder = ['legL', 'legR', 'armL', 'armR'];
  const rumpf = backen(p, glieder.map((k) => p[k]));
  rumpf.castShadow = true;
  g.add(rumpf);
  for (const k of glieder) {
    const a = p[k], n = g[k] = new THREE.Group();
    n.add(backen(a));
    n.position.copy(a.position);
    g.add(n);
  }
  g.scale.copy(p.scale);
  return g;
}
