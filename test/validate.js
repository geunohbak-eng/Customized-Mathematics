/* 문제은행 검증: node test/validate.js
   모든 생성기를 여러 번 돌려 형식 오류(보기 중복, 정답 누락, 깨진 수식 등)를 찾습니다. */
require('../js/fig.js');
require('../js/bank.js');
require('../js/bank-elem.js');
require('../js/bank-fig.js');
require('../js/prereq.js');
const katex = (() => { try { return require('../vendor/katex/katex.min.js'); } catch (e) { return null; } })();
const { COURSES, makeRng, isCorrect, parseNum } = globalThis.MathBank;
const RUNS = Number(process.argv[2] || 400);
let errors = 0, total = 0;
const bad = (id, lv, msg, item) => { errors++; if (errors <= 30) console.log(`✗ ${id} ${lv}: ${msg}\n   ${JSON.stringify(item).slice(0, 300)}`); };
const texOk = (s) => {
  if (!katex) return true;
  const parts = s.split('$');
  if (parts.length % 2 === 0) return false;
  for (let i = 1; i < parts.length; i += 2) { try { katex.renderToString(parts[i], { throwOnError: true }); } catch (e) { return false; } }
  return true;
};
for (const c of COURSES) for (const k of c.concepts) for (const lv of ['easy', 'hard']) {
  const variety = new Set();
  for (let s = 1; s <= RUNS; s++) {
    total++;
    let it;
    try { it = k[lv](makeRng(s * 7919 + k.id.length)); } catch (e) { bad(k.id, lv, 'exception ' + e.message, {}); continue; }
    const all = [it.q, it.sol, it.fig || '', ...(it.choices || [])].join(' ');
    if (/NaN|undefined|Infinity|null/.test(all)) bad(k.id, lv, 'bad token', it);
    if (!texOk(it.q) || !texOk(it.sol) || (it.choices || []).some((x) => !texOk(x))) bad(k.id, lv, 'tex error', it);
    if (it.type === 'mc') {
      if (it.choices.length < 3 || it.choices.length > 5) bad(k.id, lv, 'choice count ' + it.choices.length, it);
      if (new Set(it.choices).size !== it.choices.length) bad(k.id, lv, 'duplicate choices', it);
      if (it.answer < 0 || it.answer >= it.choices.length) bad(k.id, lv, 'answer index', it);
      if (!isCorrect(it, it.answer)) bad(k.id, lv, 'self-check', it);
    } else {
      if (!parseNum(it.answer)) bad(k.id, lv, 'unparseable answer ' + it.answer, it);
      if (!isCorrect(it, it.answer)) bad(k.id, lv, 'self-check', it);
    }
    variety.add(it.q);
  }
  if (process.argv.includes('--sample')) { const it = k[lv](makeRng(12345)); console.log(`[${k.id} ${lv}] ${it.q}\n   → ${it.type === 'mc' ? it.choices.map((x, i) => (i === it.answer ? `【${x}】` : x)).join(' | ') : it.answer + it.unit}\n   풀이: ${it.sol}`); }
  else console.log(`${k.id.padEnd(7)} ${lv.padEnd(5)} ${String(variety.size).padStart(4)}종  ${k.name}`);
}
// 선수 개념 연결 검사: 없는 개념, 누락, 순환, 위 단계를 가리키는 연결
const { INDEX, PREREQ } = globalThis.MathBank;
for (const id of Object.keys(INDEX)) { if (!(id in PREREQ)) { errors++; console.log('✗ prereq 누락', id); } for (const p of INDEX[id].prereq) if (INDEX[p].order >= INDEX[id].order) { errors++; console.log('✗ prereq 순서', id, p); } }
for (const id of Object.keys(PREREQ)) for (const p of PREREQ[id]) if (!INDEX[p]) { errors++; console.log('✗ 없는 개념', id, p); }
console.log(`\n${total}문항 생성, 오류 ${errors}건`);
process.exit(errors ? 1 : 0);
