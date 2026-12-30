/**
 * The ambush at the split cedar (quest-trial-rival.md, ending B): two men of the market come for the note, kneel down at the roots, and the player falls on them from behind. ai_assisted: true
 * Walk up to them (whoever runs is heard), strike one; the other draws a knife: turn it aside or dodge, then strike him.
 * No DOM and no three.js. The page owns the player's place. Test: floors/floor-031/tools/rival-quest.test.mjs. Metres, seconds; yaw 0 looks toward +z.
 */
export const CEDAR = { x: 128, z: -5 };
export const FRONT = (Math.PI * 2) / 3;           // the side of the cedar where the box is: to the south-east
/** `far` metres from the cedar, on that side; `off`: radians beside it. */
export const before = (far, off = 0) => ({ x: CEDAR.x + Math.sin(FRONT + off) * far, z: CEDAR.z + Math.cos(FRONT + off) * far });
export const HIDE = before(8.8); export const TRUNK = before(7.55);   // behind the fallen trunk, where no branch hangs before the camera
/** Their ways to the roots: from the wood in the north, round to the box, so that they turn their backs on the trunk. */
export const WAYS = [[[132, -25], [130.4, -12.5], Object.values(before(2.1, 0.42))], [[133.4, -26.6], [131.6, -12.5], Object.values(before(2.1, -0.42))]];
export const AMBUSH = { walk: 2.1, kneel: 14, still: 2.2, near: 3.5, heard: 5.5, reach: 2.3, half: 1.1, draw: 1.1, lunge: 0.45, stab: 2.6, open: { parried: 2.6, missed: 1.6 }, close: 1.7, pace: 2.6, flee: 5.5 };

export const AMBUSH_LINES = {
  hide: '你躲在倒下的樹幹後面。先別動，等他們蹲下來。',
  kneel: '他們蹲下來拿紙條了。用走的，從後面靠近，再出手。',
  draws: '另一個人拔出短刀！等他刺過來，再彈反或閃開。',
  blocked: '他用短刀擋住了。先彈反，或閃開他這一刀。',
  parried: '他站不穩了，快出手！', missed: '他刺空了，快出手！',
  seen: '他們發現你了，轉身就跑。灰石還在，等一下應該會再來。',
  heard: '他們聽見你的腳步聲，跑掉了。下次用走的，別跑。',
  hurt: '你被短刀劃傷，讓他們跑了。看到他舉刀，就彈反或閃開。',
  gone: '他們拿了紙條就走了。你要的是抓到人，再等一次吧。',
};

export function createAmbush() {
  const men = WAYS.map((way) => ({ x: way[0][0], z: way[0][1], yaw: 0, way: way.slice(1), mode: 'come', left: 0, pace: 0 }));
  let phase = 'come'; let clock = 0; let events = []; let result = null;   // result: null | 'caught' | 'seen' | 'heard' | 'hurt' | 'gone'
  const say = (type, more = {}) => events.push({ type, ...more });
  const finish = (how) => { if (result) return; result = how; phase = 'over'; say('end', { how }); if (how !== 'caught') for (const man of men) if (man.mode !== 'down') { man.mode = 'flee'; man.way = [[130.8, -12.5], [132, -25]]; } };
  const gap = (man, me) => Math.hypot(me.x - man.x, me.z - man.z);
  function walk(man, dt, speed) {
    man.pace = 0; if (!man.way.length) return true;
    const [[x, z]] = man.way; const dx = x - man.x; const dz = z - man.z; const d = Math.hypot(dx, dz); const far = Math.min(d, speed * dt);
    if (d > 1e-3) { man.x += (dx / d) * far; man.z += (dz / d) * far; man.yaw = Math.atan2(dx, dz); man.pace = speed; } if (d - far < 0.05) man.way.shift(); return !man.way.length;
  }
  return {
    men, get phase() { return phase; }, get result() { return result; },
    /** The player strikes: what comes of it. `me`: { x, z, heading }. */
    strike(me) {
      events = []; if (result) return events;
      const hit = men.filter((man) => man.mode !== 'down' && gap(man, me) < AMBUSH.reach && Math.abs(Math.atan2(Math.sin(Math.atan2(man.x - me.x, man.z - me.z) - me.heading), Math.cos(Math.atan2(man.x - me.x, man.z - me.z) - me.heading))) < AMBUSH.half).sort((a, b) => gap(a, me) - gap(b, me))[0];
      if (!hit) return events;
      if (hit.mode === 'draw' || hit.mode === 'lunge') { say('blocked'); return events; }
      hit.mode = 'down'; hit.pace = 0; const other = men.find((man) => man.mode !== 'down');
      if (!other) { say('felled'); finish('caught'); } else { say('felled'); other.mode = 'draw'; other.way = []; other.left = AMBUSH.draw + 0.5; phase = 'fight'; say('draws'); }
      return events;
    },
    /** `me`: { x, z, running, parry, dodge }. */
    tick(dt, me) {
      events = [];
      if (phase === 'over') { for (const man of men) if (man.mode === 'flee') walk(man, dt, AMBUSH.flee); return events; }
      if (phase === 'come') {
        if (Math.hypot(me.x - HIDE.x, me.z - HIDE.z) > AMBUSH.still || men.some((man) => gap(man, me) < AMBUSH.near)) { finish('seen'); return events; }
        const there = men.map((man) => walk(man, dt, AMBUSH.walk)); if (there.every(Boolean)) { phase = 'kneel'; clock = AMBUSH.kneel; say('kneel'); }
        for (const [i, man] of men.entries()) if (there[i]) { man.mode = 'kneel'; man.yaw = Math.atan2(CEDAR.x - man.x, CEDAR.z - man.z); }
      } else if (phase === 'kneel') {
        if (me.running && men.some((man) => gap(man, me) < AMBUSH.heard)) finish('heard'); else if (men.some((man) => { const off = Math.atan2(me.x - man.x, me.z - man.z) - man.yaw; return gap(man, me) < 7 && Math.cos(off) > 0.5; })) finish('seen'); else if ((clock -= dt) <= 0) finish('gone');
      } else {
        const man = men.find(({ mode }) => mode !== 'down'); const far = gap(man, me); man.left -= dt; man.pace = 0; const dx = (me.x - man.x) / (far || 1); const dz = (me.z - man.z) / (far || 1);
        if (man.mode === 'draw') {
          man.yaw = Math.atan2(dx, dz); if (far > AMBUSH.close) { man.x += dx * AMBUSH.pace * dt; man.z += dz * AMBUSH.pace * dt; man.pace = AMBUSH.pace; }
          if (far > 13) finish('gone'); else if (man.left <= 0) { if (far > AMBUSH.stab) man.left = 0.3; else { man.mode = 'lunge'; man.left = AMBUSH.lunge; say('lunge'); } }
        } else if (man.mode === 'lunge') {
          if (man.left > 0) return events;
          if (me.parry && far < AMBUSH.stab) { man.mode = 'open'; man.left = AMBUSH.open.parried; say('parried'); } else if (me.dodge || far >= AMBUSH.stab) { man.mode = 'open'; man.left = AMBUSH.open.missed; say('missed'); } else finish('hurt');
        } else if (man.mode === 'open' && man.left <= 0) { man.mode = 'draw'; man.left = AMBUSH.draw; say('draws'); }
      }
      return events;
    },
  };
}
