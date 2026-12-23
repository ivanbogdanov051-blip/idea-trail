// Bone layout shared by the animated body and the physics ragdoll. Character faces +Z, limbs hang along -Y.
import * as THREE from 'three';
export const BONES = [
  // name, parent, offset from parent, [collider kind, sizes, centre], mass, bend limit
  ['pelvis', -1, [0, 0.93, 0], ['box', [0.15, 0.1, 0.1], [0, 0.02, 0]], 14, 0],
  ['chest', 0, [0, 0.14, 0], ['box', [0.17, 0.17, 0.11], [0, 0.2, 0]], 20, 0.55],
  ['head', 1, [0, 0.42, 0], ['ball', [0.15], [0, 0.14, 0]], 5, 0.6],
  ['armL', 1, [0.225, 0.33, 0], ['cap', [0.09, 0.06], [0, -0.13, 0]], 3, 2.2],
  ['foreL', 3, [0, -0.27, 0], ['cap', [0.1, 0.055], [0, -0.15, 0]], 2.4, 0],
  ['armR', 1, [-0.225, 0.33, 0], ['cap', [0.09, 0.06], [0, -0.13, 0]], 3, 2.2],
  ['foreR', 5, [0, -0.27, 0], ['cap', [0.1, 0.055], [0, -0.15, 0]], 2.4, 0],
  ['legL', 0, [0.1, -0.05, 0], ['cap', [0.14, 0.08], [0, -0.21, 0]], 7, 1.5],
  ['shinL', 7, [0, -0.42, 0], ['cap', [0.14, 0.07], [0, -0.2, 0]], 4.5, 0],
  ['legR', 0, [-0.1, -0.05, 0], ['cap', [0.14, 0.08], [0, -0.21, 0]], 7, 1.5],
  ['shinR', 9, [0, -0.42, 0], ['cap', [0.14, 0.07], [0, -0.2, 0]], 4.5, 0],
  ['footL', 8, [0, -0.4, 0.02]], ['footR', 10, [0, -0.4, 0.02]],
  ['handL', 4, [0, -0.27, 0]], ['handR', 6, [0, -0.27, 0]],
];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export class Skeleton {
  constructor() {
    this.root = new THREE.Group();
    this.bones = BONES.map(([name, , o]) => { const b = new THREE.Bone(); b.name = name; b.position.set(...o); return b; });
    BONES.forEach(([, p], i) => (p < 0 ? this.root : this.bones[p]).add(this.bones[i]));
    this.root.updateMatrixWorld(true);
  }
}
