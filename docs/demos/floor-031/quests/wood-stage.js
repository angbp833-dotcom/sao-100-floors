/**
 * Whom one sees at the split cedar during Zhou Yi's first quest (rival-quest.js, ambush.js): Zhou Yi with his training sword, the two men of the market, his notebook and the grey stone.
 * Made when the quest needs them. ai_assisted: true. Units: metres in the world.
 */
import * as THREE from 'three';
import { BOX, STUMP, ZHOU_WOOD } from '../assets/landscape/cedar-drop.js';
import { kneelPose, strideOf, walkPose } from './moves.js';
import { createWalker } from './walker.js';

const BACK = 0.55; const REACTS = 0.95;   // metres he goes back after a blow; seconds until he stands ready again
const ease = (from, to, rate) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, rate);

export async function createWoodStage(makeSword) {
  const [rig, ...bodies] = await Promise.all([createWalker('traveller'), createWalker('ranger', { coat: 0x2b2d33 }), createWalker('ranger', { coat: 0x37302b })]);
  const group = new THREE.Group(); group.name = 'floor31_wood';
  const sword = makeSword(); sword.rotation.x = Math.PI / 2; const things = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: 0xcfc3a4, roughness: 0.95 }); const cover = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.85 }); const stoneOf = new THREE.MeshStandardMaterial({ color: 0x8b8d8c, roughness: 1, flatShading: true });
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.27), cover); book.position.set(STUMP.x - 0.08, 0.525, STUMP.z + 0.06); book.rotation.y = 0.5; const page = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.25), paper); page.position.y = 0.016; book.add(page); things.add(book);
  const rest = makeSword(); rest.position.set(STUMP.x + 0.16, 0.9, STUMP.z + 0.44); rest.rotation.set(-2.72, 0.3, 0); things.add(rest);
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.115, 1).scale(1.15, 0.62, 0.95), stoneOf); stone.position.set(BOX.x, 0.28, BOX.z);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.35, metalness: 0.8 }); const knives = bodies.map((body) => { const knife = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.27, 0.036), steel); knife.position.y = 0.15; const hold = new THREE.Group(); hold.rotation.x = Math.PI / 2; hold.add(knife); hold.visible = false; body.rightHandSocket.add(hold); return hold; });
  rig.rightHandSocket.add(sword); group.add(rig.group, things, stone, ...bodies.map((body) => body.group));
  const state = { yaw: 0.6, reacts: 0, from: 0, time: 0 }; const steps = bodies.map(() => ({ phase: 0, k: 0, fall: 0, stab: 0 }));
  return {
    group,
    /** A blow of the player: he turns it aside and steps back, away from (x, z). */
    blow({ x, z }) { state.reacts = REACTS; state.from = Math.atan2(ZHOU_WOOD.x - x, ZHOU_WOOD.z - z); },
    get ready() { return state.reacts <= 0; },
    /** `quest`: createRivalQuest(); `ambush`: createAmbush() or null; `me`: the player; `height(x, z)`: of the ground. */
    update(dt, { quest, ambush, me, height }) {
      state.time += dt; const here = quest.zhou === 'wood'; rig.group.visible = here; things.visible = here && quest.rests; stone.visible = quest.marked; sword.visible = !things.visible;
      if (here) {
        const near = Math.hypot(me.x - ZHOU_WOOD.x, me.z - ZHOU_WOOD.z) < 7; const t = Math.max(0, state.reacts); if (state.reacts > 0) state.reacts -= dt; const k = t ? Math.sin(Math.min(1, (REACTS - t) / 0.3) * Math.PI / 2) * Math.min(1, t / 0.35) : 0;
        state.yaw = ease(state.yaw, near ? Math.atan2(me.x - ZHOU_WOOD.x, me.z - ZHOU_WOOD.z) : 0.6, dt * 6); const [x, z] = [ZHOU_WOOD.x + Math.sin(state.from) * BACK * k, ZHOU_WOOD.z + Math.cos(state.from) * BACK * k];
        rig.group.position.set(x, height(x, z), z); rig.group.rotation.y = state.yaw; const beat = (state.time % 1.7) / 1.7; const drills = !near && !quest.rests;
        rig.updatePose({ speed: 0, walkPhase: 0, time: state.time, combatReady: !quest.rests, attackType: t > 0.4 ? 'parry' : drills && beat < 0.4 ? 'attack' : 'none', attackProg: t > 0.4 ? 0 : beat / 0.4 });
      }
      bodies.forEach((body, i) => {
        const man = ambush?.men[i]; body.group.visible = !!man; if (!man) { Object.assign(steps[i], { k: 0, fall: 0, stab: 0 }); return; }
        const s = steps[i]; s.phase += man.pace * dt * strideOf(man.pace); const to = (key, goal, rate) => { s[key] += (goal - s[key]) * Math.min(1, dt * rate); };
        to('k', man.mode === 'kneel' ? 1 : 0, 5); to('fall', man.mode === 'down' ? 1 : 0, 7); to('stab', man.mode === 'lunge' ? 1 : man.mode === 'draw' ? 0.35 : 0, man.mode === 'lunge' ? 16 : 7); knives[i].visible = ['draw', 'lunge', 'open'].includes(man.mode);
        body.group.position.set(man.x, height(man.x, man.z) + s.fall * 0.14, man.z); body.group.rotation.set(-s.fall * 1.5, man.yaw, 0, 'YXZ');
        walkPose(body, { pace: man.pace, phase: s.phase, time: state.time, run: Math.min(1, man.pace / 6) }); kneelPose(body, s.k); body.bones.rightArm.rotation.x -= 0.9 * s.k;
        if (s.stab > 0.01) { body.bones.rightArm.rotation.x = -0.5 - s.stab * 1.05; body.bones.rightForeArm.rotation.x = -1.1 * (1 - s.stab); body.bones.spine.rotation.x += 0.12 + s.stab * 0.16; } if (man.mode === 'open') { body.bones.spine.rotation.x += 0.42; body.bones.head.rotation.x += 0.25; }
      });
    },
  };
}
