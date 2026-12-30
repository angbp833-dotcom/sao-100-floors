/**
 * The split cedar in the wood before the east gate, where the market leaves its notes (quest-trial-rival.md): a dead trunk struck by lightning with a small brass box
 * between its roots, a stump to rest on, and a fallen trunk to hide behind. ai_assisted: true. Units: metres; y = 0 is the grass, the cedar is the origin.
 */
import * as THREE from 'three';
import { before, CEDAR, FRONT, HIDE, TRUNK } from '../../quests/ambush.js';
import { log, stake } from './outskirts.js';
import { move } from '../architecture/stonework.js';

export { CEDAR };
export const STUMP = { x: 123.4, y: 0, z: -8 };
/** The box between the roots. */
export const BOX = before(0.86);
export const ZHOU_WOOD = { x: 121, y: 0, z: -6 };
/** Steps of the quest outdoors, see quests/rival-quest.js; the one in the arena is with the other of Zhou Yi (slum-ruin.js). */
export const WOOD_STEPS = [{ step: 'partner', ...ZHOU_WOOD, reach: 2.4 }, { step: 'cloth', ...STUMP }, { step: 'drop', y: 0, ...before(1.8) }, { step: 'hide', x: HIDE.x, y: 0, z: HIDE.z }];

export function cedarDrop(kit) {
  const many = kit.detail; const sides = many ? 11 : 7;
  kit.within(move(0, 0, 0, FRONT), () => trunk(kit, many, sides));
  // the stump
  kit.push('timber', stake(0.34, 0.42, 0.55, sides), [STUMP.x - CEDAR.x, 0.23, STUMP.z - CEDAR.z]); kit.push('plank', new THREE.CircleGeometry(0.34, sides).rotateX(-Math.PI / 2), [STUMP.x - CEDAR.x, 0.512, STUMP.z - CEDAR.z]);
  // the fallen trunk, across the view from the hiding place
  kit.within(move(TRUNK.x - CEDAR.x, 0, TRUNK.z - CEDAR.z, FRONT - Math.PI / 2 + 0.1), () => { log(kit, 0.52, 5.4, [0, 0.42, 0]); if (many) for (const [s, h] of [[-1.7, 0.7], [0.4, 0.5], [1.5, 0.8]]) kit.beam([0, 0.8, s], [0.1, 0.85 + h, s + 0.2], 0.06); });
}
/** +z = the side of the box. */
function trunk(kit, many, sides) {
  // the trunk, and where the lightning went down: one half still stands, the other leans away from it
  kit.push('timber', stake(0.46, 0.62, 2.6, sides), [0, 1.2, 0]);
  kit.push('timber', stake(0.1, 0.36, 4.6, sides), [-0.16, 4.6, 0.02], [0.02, 0, 0.06]); kit.push('timber', stake(0.05, 0.27, 3.1, sides), [0.62, 3.75, -0.08], [-0.05, 0, -0.36]);
  kit.push('soot', stake(0.1, 0.24, 2.3, many ? 7 : 5), [0.14, 2.95, 0.12], [0, 0, -0.12]); kit.beam([0.22, 0.3, 0.55], [0.16, 2.5, 0.44], 0.11, 0.05, 'soot');
  for (const [y, a, long] of [[3.6, 2.6, 1.3], [4.7, 0.9, 1], [5.5, 4.2, 0.8], [2.3, 4.9, 0.9]]) { const x = -0.13 - (y - 4.6) * 0.06; kit.beam([x, y, 0], [x + Math.sin(a) * long, y + long * 0.22, Math.cos(a) * long], 0.07); if (many) kit.beam([x + Math.sin(a) * long * 0.6, y + long * 0.13, Math.cos(a) * long * 0.6], [x + Math.sin(a + 0.7) * long, y + long * 0.42, Math.cos(a + 0.7) * long], 0.035); }
  // roots, with a hollow between the two in front
  for (const a of [0.55, -0.75, 1.7, 2.9, 3.9, 4.8]) { const long = 1.1 + kit.rng() * 0.5; const at = (k) => [Math.sin(a) * k, 0, Math.cos(a) * k]; const [x0, , z0] = at(0.36); const [x1, , z1] = at(long * 0.7); const [x2, , z2] = at(long + 0.35); kit.beam([x0, 0.5, z0], [x1, 0.16, z1], 0.24, 0.26); kit.beam([x1, 0.16, z1], [x2, -0.06, z2], 0.17, 0.17); }
  kit.push('soot', new THREE.CircleGeometry(0.3, 10), [-0.06, 0.2, 0.63], [-0.25, 0, 0]);
  kit.within(move(-0.06, 0.03, 0.86), () => { kit.box('brass', [0.3, 0.15, 0.2], [0, 0.075, 0]); kit.box('brass', [0.33, 0.035, 0.23], [0, 0.165, 0]); if (many) for (const x of [-0.1, 0.1]) kit.box('iron', [0.03, 0.17, 0.24], [x, 0.09, 0]); });
}
