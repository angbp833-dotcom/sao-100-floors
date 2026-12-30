// Zhou Yi's first quest: its state machine, its price and prizes as in quest-trial-rival.md, and the ambush at the split cedar.
//   node --test floors/floor-031/tools/rival-quest.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { AMBUSH, AMBUSH_LINES, before, CEDAR, createAmbush, HIDE, TRUNK, WAYS } from '../../../docs/demos/floor-031/quests/ambush.js';
import { BLOWS, createRivalQuest, FAKES, LOAN, RIVAL_NOTES, RIVAL_REWARDS, rivalFlags } from '../../../docs/demos/floor-031/quests/rival-quest.js';
import { createIronQuest } from '../../../docs/demos/floor-031/quests/iron-quest.js';
import { goalsOf } from '../../../docs/demos/floor-031/quests/goals.js';
import { createDuel, lineOf, OPPONENTS } from '../../../docs/demos/floor-031/quests/duel.js';
import { createGround, unpackGround } from '../../../docs/demos/floor-031/walk-ground.js';

const doc = readFileSync(new URL('../quests/quest-trial-rival.md', import.meta.url), 'utf8');
/** Plays on until nobody speaks; returns every event. */
const hear = (quest, events) => { const all = [...events]; for (let i = 0; i < 20 && quest.speaking; i++) all.push(...quest.next()); return all; };
const kinds = (events) => events.map(({ type }) => type).filter((type) => type !== 'say');
const act = (quest, step) => { assert.ok(quest.label(step), `${step} is not to be done now`); return hear(quest, quest.use(step)); };
function toTruth(quest, clue = 'cloth') { act(quest, 'rival'); act(quest, 'partner'); for (let i = 0; i < BLOWS; i++) hear(quest, quest.struck(true)); act(quest, clue); return quest; }
const answer = (quest, n) => { quest.use('partner'); assert.ok(quest.asking); return hear(quest, quest.choose(n)); };

test('Flags, loan and rewards are those of the document', () => {
  for (const [ending, words] of [['mentored', 'EXP 21,000、Col 4,000'], ['exposed', 'EXP 19,500、Col 5,800']]) { const { col, exp } = RIVAL_REWARDS[ending]; assert.ok(doc.includes(words)); assert.equal(`EXP ${exp.toLocaleString('en')}、Col ${col.toLocaleString('en')}`, words); assert.ok(doc.includes(rivalFlags(ending)[0])); }
  assert.ok(doc.includes(`Col ${LOAN.toLocaleString('en')}`)); assert.deepEqual(rivalFlags('truth'), []); assert.deepEqual(rivalFlags('toString'), []); assert.equal(RIVAL_REWARDS.mentored.id, RIVAL_REWARDS.exposed.id, 'nobody gets both');
});
test('Nothing before the trial is won', () => { let won = false; const quest = createRivalQuest({ won: () => won }); assert.equal(quest.offered, false); assert.equal(quest.label('rival'), null); assert.deepEqual(quest.use('rival'), []); assert.equal(quest.linMo(), null); won = true; assert.ok(quest.offered && quest.label('rival') && quest.linMo()); });
test('Each of the three ways finds out, and only one is needed', () => {
  for (const step of ['cloth', 'drop', 'linmo', 'bar']) { const quest = createRivalQuest(); act(quest, 'rival'); assert.equal(quest.zhou, 'wood'); assert.equal(quest.has(step), false, 'nothing to find out before he gives himself away'); act(quest, 'partner'); assert.ok(quest.waits); hear(quest, quest.struck(false)); assert.equal(quest.save().blows, 0, 'a plain cut does not count'); for (let i = 0; i < BLOWS; i++) hear(quest, quest.struck(true)); assert.equal(quest.waits, false); act(quest, step); assert.equal(quest.stage, 'truth'); for (const other of ['cloth', 'drop', 'linmo', 'bar']) assert.equal(quest.has(other), false); }
});
test('Ending A: lend him the money, beat him with the training sword; whoever loses may try again', () => {
  let col = 3000; const quest = toTruth(createRivalQuest({ purse: () => col })); const events = answer(quest, 0); assert.deepEqual(events.filter(({ type }) => type === 'pay'), [{ type: 'pay', col: LOAN }]); assert.equal(quest.zhou, 'arena'); assert.equal(quest.label('hide'), null);
  assert.deepEqual(kinds(quest.use('rival')), ['spar']); assert.deepEqual(quest.sparred(false), []); assert.equal(quest.stage, 'truth'); assert.deepEqual(kinds(quest.use('rival')), ['spar']); assert.deepEqual(kinds(hear(quest, quest.sparred(true))), ['prize', 'moved']);
  assert.equal(quest.stage, 'mentored'); assert.equal(quest.zhou, undefined); assert.deepEqual(quest.sparred(true), []); assert.deepEqual(quest.caught(), []);
  col = 999; const poor = toTruth(createRivalQuest({ purse: () => col })); assert.deepEqual(kinds(answer(poor, 0)), ['answered']); assert.equal(poor.plan, null, 'without the money nothing is decided');
});
test('Ending B: feigned mistakes, the ambush, and Zhou Yi is gone for good', () => {
  const quest = toTruth(createRivalQuest()); answer(quest, 1); assert.equal(quest.label('hide'), null); for (let i = 0; i < FAKES; i++) hear(quest, quest.struck(true)); assert.equal(quest.zhou, null); assert.deepEqual(quest.sparred(true), []); assert.deepEqual(kinds(quest.use('hide')), ['hide']); assert.deepEqual(kinds(hear(quest, quest.caught())), ['prize']);
  assert.equal(quest.stage, 'exposed'); assert.equal(quest.zhou, null); assert.deepEqual(quest.caught(), []); assert.equal(quest.target, null); for (const step of ['rival', 'partner', 'hide']) assert.equal(quest.label(step), null);
});
test('A question closes when one walks off, and can be put again', () => { const quest = toTruth(createRivalQuest()); quest.use('partner'); assert.deepEqual(kinds(quest.walkOff()), ['answered']); assert.equal(quest.asking, false); assert.equal(quest.plan, null); answer(quest, 2); assert.equal(quest.plan, null); assert.ok(quest.label('partner')); });
test('At every step there is a goal that can be done, also after a reload', () => {
  const same = (quest) => { const again = createRivalQuest({ purse: () => 3000, saved: JSON.parse(JSON.stringify(quest.save())) }); assert.deepEqual([again.stage, again.plan, again.zhou, again.target, again.save()], [quest.stage, quest.plan, quest.zhou, quest.target, quest.save()]); if (quest.target) assert.ok(again.label(quest.target.step), `${quest.target.step} leads nowhere`); assert.equal(RIVAL_NOTES[quest.stage].length, 2); };
  for (const choice of [0, 1]) { const quest = createRivalQuest({ purse: () => 3000 }); same(quest); act(quest, 'rival'); same(quest); act(quest, 'partner'); for (let i = 0; i < BLOWS; i++) { hear(quest, quest.struck(true)); same(quest); } act(quest, 'drop'); same(quest); answer(quest, choice); same(quest); for (let i = 0; choice && i < FAKES; i++) { hear(quest, quest.struck(true)); same(quest); } if (choice) quest.caught(); else quest.sparred(true); same(quest); }
  for (const bad of [3, [], { stage: 'x' }, { stage: 'toString' }, { stage: 'investigate', blows: 'many' }, { stage: 'truth', plan: 'x', fakes: 99 }, { stage: 'available', plan: 'bait' }]) { const quest = createRivalQuest({ saved: bad }); assert.ok(Number.isInteger(quest.save().blows)); assert.equal(typeof quest.goal, 'string'); }
});
test('The ironworks quest waits for ending A', () => {
  for (const [choice, opens] of [[0, true], [1, false]]) { const quest = createRivalQuest({ purse: () => 3000 }); const iron = createIronQuest({ mentored: () => quest.stage === 'mentored' }); const marks = () => goalsOf({ guide: { mode: 'host' }, met: true, outcome: 'honorable', round: 'final', night: { offers: [], target: null, goal: '' }, rival: quest, iron, drain: { offered: false, target: null }, spots: [] }).map(({ id, sign }) => id + sign);
    assert.equal(iron.label('zhou'), null); assert.deepEqual(marks(), ['rival!']); toTruth(quest); assert.deepEqual(marks(), ['rival?']); answer(quest, choice); if (choice) { for (let i = 0; i < FAKES; i++) hear(quest, quest.struck(true)); quest.caught(); } else quest.sparred(true); assert.equal(!!iron.label('zhou'), opens); assert.deepEqual(marks(), opens ? ['iron!'] : []); }
});
test('The bout is an honest one: no sand, and Lin Mo does not speak in it', () => {
  assert.equal(OPPONENTS.partner.sand, false); const duel = createDuel(() => 0.5, OPPONENTS.partner); for (let i = 0; i < 400; i++) duel.tick(0.02, { x: 0, z: -1 }); assert.equal(duel.sandReady, false); assert.equal(duel.sand(), false); for (const key of ['begin', 'first', 'sweep', 'won', 'lostHp', 'lostOut', 'lostTime']) assert.ok(!lineOf(key, 'spar').includes('林默'), key);
});

// ---------- the ambush ----------
const still = { x: HIDE.x, z: HIDE.z, heading: 0, running: false, parry: false, dodge: false };
const wait = (ambush, until, me = still) => { const seen = []; for (let t = 0; t < 40 && !until(); t += 0.05) seen.push(...ambush.tick(0.05, me)); return seen; };
const behind = (man) => { const me = { ...still, x: man.x - Math.sin(man.yaw) * 1.6, z: man.z - Math.cos(man.yaw) * 1.6 }; me.heading = Math.atan2(man.x - me.x, man.z - me.z); return me; };
const kneeling = () => { const ambush = createAmbush(); wait(ambush, () => ambush.phase !== 'come'); assert.equal(ambush.phase, 'kneel'); return ambush; };
test('Whoever keeps still sees them kneel down with their backs to the trunk', () => { const ambush = kneeling(); for (const man of ambush.men) { assert.ok(Math.hypot(man.x - CEDAR.x, man.z - CEDAR.z) < 2.6); assert.ok(Math.cos(Math.atan2(HIDE.x - man.x, HIDE.z - man.z) - man.yaw) < 0, 'he would see the player come'); } });
test('Seen, heard, too late: they run, nothing is lost', () => {
  const early = createAmbush(); wait(early, () => early.result, { ...still, x: HIDE.x + 4 }); assert.equal(early.result, 'seen'); const loud = kneeling(); loud.tick(0.05, { ...behind(loud.men[0]), running: true }); assert.equal(loud.result, 'heard'); const late = kneeling(); wait(late, () => late.result); assert.equal(late.result, 'gone'); const front = kneeling(); front.tick(0.05, { ...still, ...before(-1.2) }); assert.equal(front.result, 'seen');
  for (const how of ['seen', 'heard', 'hurt', 'gone', 'kneel', 'draws', 'blocked', 'parried', 'missed', 'hide']) assert.ok(AMBUSH_LINES[how]);
});
test('One falls at once; the other has to be parried or dodged first', () => {
  for (const [how, met] of [['parry', 'parried'], ['dodge', 'missed'], [null, 'hurt']]) {
    const ambush = kneeling(); const me = behind(ambush.men[0]); assert.deepEqual(ambush.strike(me).map(({ type }) => type), ['felled', 'draws']); const other = ambush.men.find(({ mode }) => mode !== 'down'); const at = () => ({ ...me, heading: Math.atan2(other.x - me.x, other.z - me.z) }); wait(ambush, () => Math.hypot(other.x - me.x, other.z - me.z) < AMBUSH.reach, me);
    assert.deepEqual(ambush.strike(at()).map(({ type }) => type), ['blocked']); wait(ambush, () => other.mode === 'lunge', me); const events = wait(ambush, () => other.mode !== 'lunge' || ambush.result, { ...me, ...(how && { [how]: true }) });
    if (!how) { assert.equal(ambush.result, 'hurt'); continue; } assert.equal(events.at(-1).type, met); assert.equal(ambush.strike(at()).at(-1).how, 'caught'); assert.equal(ambush.result, 'caught');
  }
  const wide = kneeling(); const away = behind(wide.men[0]); assert.deepEqual(wide.strike({ ...away, heading: away.heading + Math.PI }), [], 'a blow into the air');
});
test('The places can be walked to, on the real walking map', () => {
  const file = readFileSync(new URL('../../../docs/demos/floor-031/walk-ground.bin', import.meta.url)); const raw = file[0] === 0x1f ? gunzipSync(file) : file; const ground = createGround(unpackGround(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
  const free = (x, z, reach) => { const at = ground.near(x, z, 0, reach); return at && Math.hypot(at.x - x, at.z - z) <= reach && Math.abs(at.y) < 0.4; };
  assert.ok(free(HIDE.x, HIDE.z, 0.3)); assert.ok(free(121, -6, 0.3)); assert.ok(free(before(1.8).x, before(1.8).z, 0.6)); assert.ok(free(123.4, -6.8, 0.6)); assert.ok(!ground.fits(CEDAR.x, CEDAR.z, 0), 'the cedar is not solid: rebuild walk-ground.bin'); assert.ok(!ground.fits(TRUNK.x, TRUNK.z, 0), 'the trunk is not solid');
  for (const way of WAYS) for (let i = 1; i < way.length; i++) { const [[a, b], [c, d]] = [way[i - 1], way[i]]; for (let k = 0; k <= 1; k += 0.02) assert.ok(free(a + (c - a) * k, b + (d - b) * k, 0.4), `they walk through something at ${a + (c - a) * k}, ${b + (d - b) * k}`); }
});
