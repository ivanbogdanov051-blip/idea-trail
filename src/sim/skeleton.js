// Bone layout shared by the animated body and the physics ragdoll. Character faces +Z, limbs hang along -Y.
import * as THREE from 'three';
// People are tall and made of rectangles, so the ragdoll colliders are boxes as well.
export const BONES = [
  // name, parent, offset from parent, [collider kind, half sizes, centre], mass, bend limit
  ['pelvis', -1, [0, 1.15, 0], ['box', [0.17, 0.1, 0.1], [0, 0.03, 0]], 14, 0],
  ['chest', 0, [0, 0.15, 0], ['box', [0.21, 0.24, 0.115], [0, 0.26, 0]], 20, 0.55],
  ['head', 1, [0, 0.54, 0], ['box', [0.13, 0.16, 0.13], [0, 0.17, 0]], 5, 0.6],
  ['armL', 1, [0.28, 0.46, 0], ['box', [0.06, 0.17, 0.065], [0, -0.15, 0]], 3, 2.2],
  ['foreL', 3, [0, -0.34, 0], ['box', [0.055, 0.21, 0.06], [0, -0.21, 0]], 2.4, 0],
  ['armR', 1, [-0.28, 0.46, 0], ['box', [0.06, 0.17, 0.065], [0, -0.15, 0]], 3, 2.2],
  ['foreR', 5, [0, -0.34, 0], ['box', [0.055, 0.21, 0.06], [0, -0.21, 0]], 2.4, 0],
  ['legL', 0, [0.1, -0.04, 0], ['box', [0.075, 0.23, 0.08], [0, -0.25, 0]], 7, 1.5],
  ['shinL', 7, [0, -0.52, 0], ['box', [0.068, 0.27, 0.08], [0, -0.28, 0]], 4.5, 0],
  ['legR', 0, [-0.1, -0.04, 0], ['box', [0.075, 0.23, 0.08], [0, -0.25, 0]], 7, 1.5],
  ['shinR', 9, [0, -0.52, 0], ['box', [0.068, 0.27, 0.08], [0, -0.28, 0]], 4.5, 0],
  ['footL', 8, [0, -0.5, 0.02]], ['footR', 10, [0, -0.5, 0.02]],
  ['handL', 4, [0, -0.34, 0]], ['handR', 6, [0, -0.34, 0]],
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
