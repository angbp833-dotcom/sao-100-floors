/**
 * Zhou Yi's first quest: 演武場的落敗者 (floors/floor-031/quests/quest-trial-rival.md). Stages, flags, price and rewards are those of its state machine:
 *   available (S0) -> investigate (S1) -> truth (S2) -> mentored (S3A) or exposed (S3B); the endings exclude each other. ai_assisted: true
 * No DOM and no three.js. The ambush of the second ending is in ambush.js, the bout of the first one in duel.js. Test: floors/floor-031/tools/rival-quest.test.mjs.
 * Not here: the nine beasts of act 1 (no models of them yet, so the two only practise), Cheng Yanqiu as a second way in, items, Zhou Yi as a partner for practice afterwards.
 * The lines are drafts: the floor keeper has the last word.
 */
import { readingTime } from './arrival.js';

const FLAGS = { mentored: 'flag_f031_sq_rival_mentored', exposed: 'flag_f031_sq_rival_exposed' };
export const rivalFlags = (stage) => (Object.hasOwn(FLAGS, stage) ? [FLAGS[stage]] : []);
export const LOAN = 1000;        // Col, what the player lends him
/** One id for both: whoever has had the one never gets the other. */
export const RIVAL_REWARDS = { mentored: { id: 'trial-rival', col: 4000, exp: 21000 }, exposed: { id: 'trial-rival', col: 5800, exp: 19500 } };
const STAGES = ['available', 'investigate', 'truth', 'mentored', 'exposed']; const CLUES = ['talk', 'craft', 'drop'];
export const BLOWS = 3; export const FAKES = 2;   // sword skills until he gives himself away; feigned mistakes until he believes them

export const RIVAL_NOTES = {
  available: ['尚未接取', '贏了試劍會之後，到中央演武場的兵器架旁找周翊。'],
  investigate: ['進行中', '周翊請你到東門外的林子口陪他練劍。他好像在記什麼，想辦法查清楚。'],
  truth: ['待抉擇', '周翊欠了黑市的錢，才替他們記下你的出招。你可以當場說破，借他 1,000 Col，再教他劍術；也可以先不說破，給他假的情報，引出背後的人。'],
  mentored: ['已完成：真心指導', '周翊撕掉了筆記，不再替黑市做事。他欠的錢還了一部分，但是情報站還在。你得到精鋼護腕。'],
  exposed: ['已完成：反向突襲', '黑市的情報站沒有了，但是周翊被當成叛徒，連夜離開了灰石鎮。你得到高階回復結晶。'],
};
const ZHOU = '周翊：';
export const RIVAL_LINES = {
  ask: ['周翊一直在練同一招，手指用力到發白。', `${ZHOU}「決賽輸給你，我很服氣。你可以教我嗎？」`, `${ZHOU}「東門外的林子口比較安靜。我先過去等你。」`],
  begin: [`${ZHOU}「你來了。今天附近沒有野獸，可以專心練劍。」`, `${ZHOU}「你用劍技打過來，我來擋。用力一點沒關係。」`],
  weak: `${ZHOU}「這樣太輕了。請用劍技。」`,
  blows: ['他擋住了，往後退了半步，小聲數著：「一、二……」', '他又退了半步。他不是在躲，是在數你收招要多久。', '你故意露出破綻，看他的眼睛。他很快看了一眼那棵被雷劈過的樹。'],
  rest: `${ZHOU}「休息一下吧。」他把木劍和筆記放在樹樁上。`,
  habit: `${ZHOU}「你說這本筆記嗎？我怕忘記，才寫下來的。」`,
  craft: ['劍柄上綁著一條暗灰色的布，和黑市密探用的一樣。', '筆記上寫滿了數字，全是你收招的秒數。他在替黑市記你的習慣。'],
  drop: ['樹根底下藏著一個小銅盒，上面壓著一塊灰石。', '盒子裡有一張紙條，寫著你收招要幾秒。他在替黑市記你的習慣。'],
  linmo: ['林默：「周翊？他妹妹病得很重，買藥要很多錢。」', '林默：「他去黑市借了錢，還不出來。最近好像有人逼他做事。」'],
  bar: ['白小滿：「周翊的妹妹生病了，藥很貴。」', '白小滿：「他在黑市的賭場欠了錢，現在那些人要他幫忙打聽消息。」'],
  decide: `${ZHOU}「你一直看著我……怎麼了？」`,
  poor: `你想幫他還錢，可是身上不到 1,000 Col。`,
  wait: `${ZHOU}「好，那我再練一下。」`,
  teach: ['你告訴他，你知道他在記什麼。你沒有罵他。', `${ZHOU}「對不起……我妹妹病了，我又欠黑市的錢。他們要我記下你的出招來還。」`, '你借他 1,000 Col，又教他收招的時候怎麼站穩。', `${ZHOU}「回演武場再比一場，好嗎？這次我不記了，只是比劍。」`],
  ready: `${ZHOU}「準備好了嗎？這次我會全力打。」`,
  mentored: [`${ZHOU}「原來重心要這樣移。我懂了！」`, '他當著你的面，把筆記撕掉了。', `${ZHOU}「我不會再替他們做事了。這副護腕送給你，謝謝你願意教我。」`],
  bait: `${ZHOU}「好，再來一次。你儘管出招。」`,
  fakes: ['你收招的時候，故意站不穩。周翊馬上低頭寫了下來。', '你又做了一次。他相信了。'],
  planted: ['周翊把紙條放進樹根的盒子，壓上灰石，先回鎮上了。', '等一下會有人來拿。先找個地方躲起來。'],
  exposed: ['你從兩個人身上找到名單和鑰匙。這個情報站，以後不會再開了。', '黑市認定是周翊出賣了他們。當天晚上，他帶著妹妹離開了灰石鎮。'],
};
const LIN_MO = {
  available: '林默：「決賽輸給你的周翊，這幾天一直在抄筆記。你要不要去看看他？」',
  mentored: '林默：「你幫了阿翊很多，謝謝你。演武場又熱鬧起來了。」',
  exposed: '林默：「阿翊最後還是走錯了路……不過你做得對，黑市在這裡沒有眼線了。」',
};

/**
 * `won()`: is the trial over? `purse()`: the player's Col. `saved`: what save() has returned.
 * Every call that does something returns events: { type: 'say', text } | { type: 'ask', text, options: [{ text, note }] } | { type: 'answered' } | { type: 'pay', col } | { type: 'prize', ending } |
 * { type: 'moved' } Zhou Yi is somewhere else now | { type: 'spar' } the bout in the arena, then sparred(win) | { type: 'hide' } the ambush, then caught() when both are down.
 */
export function createRivalQuest({ won = () => true, purse = () => 0, saved = null } = {}) {
  const count = (n, most) => (Number.isInteger(n) ? Math.max(0, Math.min(most, n)) : 0);
  let stage = STAGES.includes(saved?.stage) ? saved.stage : 'available';
  let blows = stage === 'investigate' ? count(saved.blows, BLOWS) : stage === 'available' ? 0 : BLOWS;
  let clue = !['available', 'investigate'].includes(stage) && CLUES.includes(saved.clue) ? saved.clue : null;
  let plan = stage === 'truth' && ['teach', 'bait'].includes(saved.plan) ? saved.plan : null;
  let fakes = plan === 'bait' ? count(saved.fakes, FAKES) : 0;
  let greeted = blows > 0; let thanked = false;
  let events = []; let talk = null; let asking = null;
  const emit = (type, more = {}) => events.push({ type, ...more }); const take = (act) => { events = []; act?.(); return events; };
  function line() { const text = talk.lines[talk.at]; emit('say', { text }); talk.left = readingTime(text) + 0.3; }
  function speak(lines, then = null) { talk = { lines: [lines].flat(), at: 0, left: 0, then }; line(); }
  function goOn() { talk.at += 1; if (talk.at < talk.lines.length) { line(); return; } const { then } = talk; talk = null; then?.(); }
  const moved = () => emit('moved');

  const looking = () => stage === 'investigate' && blows >= BLOWS;   // he has given himself away: what is behind it?
  const learn = (how, words) => () => { stage = 'truth'; clue = how; speak(words); };
  function decide() {
    asking = [
      { text: '我知道你在記什麼。', note: purse() < LOAN ? '要借他 1,000 Col，你的錢不夠' : '當場說破，借他 1,000 Col，再教他劍術', act() { if (purse() < LOAN) { speak(RIVAL_LINES.poor); return; } plan = 'teach'; emit('pay', { col: LOAN }); speak(RIVAL_LINES.teach, moved); } },
      { text: '好，再練一次。', note: '先不說破，給他假的情報', act() { plan = 'bait'; speak(RIVAL_LINES.bait); } },
      { text: '我再想一想。', note: '', act: () => speak(RIVAL_LINES.wait) },
    ];
    emit('ask', { text: RIVAL_LINES.decide, options: asking.map(({ text, note }) => ({ text, note })) });
  }
  const TALK = '與周翊交談';
  const steps = {
    rival: { label: () => (!won() ? null : stage === 'available' ? TALK : plan === 'teach' ? '和周翊比一場' : null),
      use() { if (plan === 'teach') { emit('say', { text: RIVAL_LINES.ready }); emit('spar'); return; } stage = 'investigate'; speak(RIVAL_LINES.ask, moved); } },
    partner: { label: () => (stage === 'investigate' || (stage === 'truth' && (!plan || (plan === 'bait' && fakes < FAKES))) ? TALK : null),
      use() { if (stage === 'truth' && !plan) return decide(); if (plan) return speak(RIVAL_LINES.bait); if (looking()) return speak(RIVAL_LINES.habit); greeted = true; return speak(RIVAL_LINES.begin); } },
    cloth: { label: () => (looking() ? '看看他的木劍和筆記' : null), use: learn('craft', RIVAL_LINES.craft) },
    drop: { label: () => (looking() ? '看看樹根底下' : null), use: learn('drop', RIVAL_LINES.drop) },
    linmo: { label: () => (looking() ? '打聽周翊的事' : null), use: learn('talk', RIVAL_LINES.linmo) },
    bar: { label: () => (looking() ? '向白小滿打聽周翊' : null), use: learn('talk', RIVAL_LINES.bar) },
    hide: { label: () => (plan === 'bait' && fakes >= FAKES ? '躲到樹幹後面' : null), use: () => emit('hide') },
  };
  const end = (ending) => { stage = ending; plan = null; fakes = 0; emit('prize', { ending }); speak(RIVAL_LINES[ending], ending === 'exposed' ? null : moved); };

  return {
    get stage() { return stage; }, get plan() { return plan; }, save: () => ({ stage, blows, clue, plan, fakes }),
    /** Has he something to say to the player? */
    get offered() { return won() && stage === 'available'; },
    /** Only what there is to do now: Bai Xiaoman and Lin Mo have other things to say as well. */
    has: (step) => Object.hasOwn(steps, step) && steps[step].label() !== null,
    label(step) { const zh = asking || !Object.hasOwn(steps, step) ? null : steps[step].label(); return zh && { key: `rival-${step}`, zh }; },
    use: (step) => take(() => { if (!asking && steps[step].label()) steps[step].use(); }),
    get speaking() { return !!talk && (talk.lines.length > 1 || !!talk.then); }, get asking() { return !!asking; },
    next: () => take(() => { if (talk) goOn(); }),
    choose: (n) => take(() => { const one = asking?.[n]; if (!one) return; asking = null; emit('answered'); one.act(); }),
    /** The player walked off: a question closes; what has been said has been said. */
    walkOff: () => take(() => { if (!asking) return; asking = null; emit('answered'); }),
    tick: (dt) => take(() => { if (talk && (talk.left -= dt) <= 0) goOn(); }),
    /** Does he wait for a blow? */
    get waits() { return !asking && ((stage === 'investigate' && greeted && blows < BLOWS) || (plan === 'bait' && fakes < FAKES)); },
    /** The player has struck at him in the wood; `skill`: with a sword skill. */
    struck: (skill) => take(() => {
      if (stage === 'investigate' && blows < BLOWS) { if (!skill) { speak(RIVAL_LINES.weak); return; } const words = RIVAL_LINES.blows[blows]; blows += 1; speak(blows < BLOWS ? words : [words, RIVAL_LINES.rest]); } else if (plan === 'bait' && fakes < FAKES) { if (!skill) { speak(RIVAL_LINES.weak); return; } const words = RIVAL_LINES.fakes[fakes]; fakes += 1; if (fakes < FAKES) speak(words); else speak([words, ...RIVAL_LINES.planted], moved); }
    }),
    sparred: (win) => take(() => { if (plan !== 'teach') return; if (win) end('mentored'); }),
    caught: () => take(() => { if (plan === 'bait' && fakes >= FAKES) end('exposed'); }),
    /** Where Zhou Yi is: 'arena', 'wood', null = nowhere, undefined = where his next quest has him (iron-quest.js). */
    get zhou() { return stage === 'mentored' ? undefined : stage === 'exposed' ? null : stage === 'available' || plan === 'teach' ? 'arena' : plan === 'bait' && fakes >= FAKES ? null : 'wood'; },
    /** Does he rest, with his things on the stump? */ get rests() { return stage === 'truth' ? !plan : looking(); },
    /** Does the grey stone lie on the box? */ get marked() { return looking() || (stage === 'truth' && (!plan || (plan === 'bait' && fakes >= FAKES))); },
    get goal() {
      if (stage === 'investigate') return looking() ? '查清楚周翊在做什麼：看看樹樁上的東西、雷劈過的樹，或問林默、白小滿。' : greeted ? `在周翊面前用劍技（${blows}/${BLOWS}）。` : '到東門外的林子口，和周翊練劍。';
      if (stage !== 'truth') return ''; if (plan === 'teach') return '回中央演武場，和周翊比一場。';
      return !plan ? '去找周翊，決定要不要說破。' : fakes < FAKES ? `在周翊面前用劍技，假裝收招站不穩（${fakes}/${FAKES}）。` : '躲到倒下的樹幹後面，等人來拿紙條。';
    },
    get target() {
      if (stage !== 'investigate' && stage !== 'truth') return null;
      return { room: null, step: looking() ? 'cloth' : plan === 'teach' ? 'rival' : plan === 'bait' && fakes >= FAKES ? 'hide' : 'partner' };
    },
    /** Lin Mo's words about him, once each time the page is open, or null. */
    linMo() { if (thanked || !won() || !Object.hasOwn(LIN_MO, stage)) return null; thanked = stage !== 'available'; return LIN_MO[stage]; },
  };
}
