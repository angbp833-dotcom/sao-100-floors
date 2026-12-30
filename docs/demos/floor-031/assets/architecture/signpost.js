/**
 * Signposts where roads part, and the words on milestones and boundary stones. ai_assisted: true
 * All words share one small picture and one material ('lettering'), so all signs of the floor cost one draw call.
 * Draw functions take a builder from building-kit.js. Units: metres.
 */
import * as THREE from 'three';
import { SERIF } from './building-kit.js';

// The names are those of the map (map.html). Painted on wood, or cut into stone and blackened by the weather.
const WOOD = ['秘銀礦谷', '雲海瞭望台', '伐木營地', '商隊停車場']; const STONE = ['灰石鎮', '界'];
const ROW = 96; const WIDE = 512; const HIGH = 1024;   // pixels: a row per board; the stones stand below them

/** The material of the words; see `extra` of createTownMaterials(). */
export function letteringMaterial() {
  const canvas = document.createElement('canvas'); canvas.width = WIDE; canvas.height = HIGH; const c = canvas.getContext('2d');
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 80px ${SERIF}`;
  c.fillStyle = '#fff4d6'; WOOD.forEach((word, i) => c.fillText(word, WIDE / 2, (i + 0.54) * ROW, WIDE - 16));
  c.fillStyle = '#1d1a17'; STONE.forEach((word, i) => [...word].forEach((sign, k, all) => c.fillText(sign, 64 + i * 128, 512 + (k + 0.5 + (3 - all.length) / 2) * 104)));
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
}
/** A sheet that shows the part x, y, w, h (pixels) of the picture. */
function words([x, y, w, h], wide, high) {
  const g = new THREE.PlaneGeometry(wide, high); const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / WIDE, 1 - (y + (1 - uv.getY(i)) * h) / HIGH);
  return g;
}

/** A board that ends in a point: from the post at x = 0 toward +x, or toward -x with `side` -1. It can be read from both sides. */
function board(kit, word, y, side, turn) {
  const long = 1.75; const half = 0.17; const thick = 0.07; const back = -0.22;
  const shape = new THREE.Shape([[back, -half], [long - 0.2, -half], [long, 0], [long - 0.2, half], [back, half]].map(([x, h]) => new THREE.Vector2(x * side, h)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, 0.1); const { uv } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1, uv.getY(i) / 1.1);
  const at = [0, y, 0]; const way = [0, turn, 0]; kit.push('plank', g, at, way);
  if (!kit.detail) return;
  const row = [0, WOOD.indexOf(word) * ROW, WIDE, ROW]; const w = 1.5; const h = (w * ROW) / WIDE; const mid = side * 0.78;
  kit.push('lettering', words(row, w, h).translate(mid, 0, 0.1 + thick + 0.004), at, way);
  kit.push('lettering', words(row, w, h).rotateY(Math.PI).translate(mid, 0, 0.096), at, way);
}
/** `boards`: [name, side, turn] from the top down. The post stands at x, z. */
export function signpost(kit, x, z, boards) {
  kit.box('timber', [0.18, 3, 0.18], [x, 1.4, z]);
  kit.within(new THREE.Matrix4().makeTranslation(x, 0, z), () => boards.forEach(([word, side, turn], i) => board(kit, word, 2.62 - i * 0.44, side, turn)));
}

/** The words on the front of a stone: from the top down, as on old milestones. */
export function carving(kit, word, y, z, lean) {
  if (kit.detail) kit.push('lettering', words([STONE.indexOf(word) * 128, 512, 128, 312], 0.3, 0.73), [-0.02, y, z], [0, 0, lean]);
}
