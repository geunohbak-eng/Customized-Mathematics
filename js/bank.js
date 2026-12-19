/* 문제은행: 개념별 문제 생성기 (정답은 계산으로 만들어지므로 숫자가 바뀌어도 항상 맞습니다)
   브라우저와 Node(test/validate.js) 양쪽에서 동작합니다. */
(function (root) {
  'use strict';

  /* ---------- 난수 ---------- */
  function makeRng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const r = {
      f,
      int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(f() * arr.length)],
      nz: (lo, hi) => { let v; do { v = r.int(lo, hi); } while (v === 0); return v; },
      sign: () => (f() < 0.5 ? -1 : 1),
      shuffle: (arr) => {
        const b = arr.slice();
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
        return b;
      },
    };
    return r;
  }

  /* ---------- 수식 도우미 ---------- */
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const red = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  /** 분수 TeX */
  const tf = (n, d) => { [n, d] = red(n, d); if (d === 1) return `${n}`; return `${n < 0 ? '-' : ''}\\dfrac{${Math.abs(n)}}{${d}}`; };
  /** 분수 정답 문자열 (3/4) */
  const sf = (n, d) => { [n, d] = red(n, d); return d === 1 ? `${n}` : `${n}/${d}`; };
  const par = (n) => (n < 0 ? `(${n})` : `${n}`);
  const won = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  /** 다항식: [[계수,'x^2'],[계수,'x'],[계수,'']] */
  function poly(terms) {
    let s = '';
    for (const [c, v] of terms) {
      if (c === 0) continue;
      const abs = Math.abs(c);
      const body = v ? (abs === 1 ? v : `${abs}${v}`) : `${abs}`;
      if (!s) s = (c < 0 ? '-' : '') + body;
      else s += (c < 0 ? ' - ' : ' + ') + body;
    }
    return s || '0';
  }
  const lin = (a, b, v = 'x') => poly([[a, v], [b, '']]);
  const quad = (a, b, c) => poly([[a, 'x^2'], [b, 'x'], [c, '']]);
  const fac = (a) => `(x ${a > 0 ? '+' : '-'} ${Math.abs(a)})`;
  const pw = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
  const rt = (k, m) => (k === 1 ? `\\sqrt{${m}}` : `${k}\\sqrt{${m}}`);
  const pt = (x, y) => `$(${x},\\ ${y})$`;
  const seg = (s) => `\\overline{\\mathrm{${s}}}`;
  /** 숫자 읽기의 받침에 맞춰 조사 선택 */
  const josa = (n, withB, without) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(n) % 10) ? withB : without);
  const HAN = { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십', 12: '십이' };

  /* ---------- 문항 만들기 ---------- */
  function mc(r, q, correct, wrongs, sol, opt) {
    let choices;
    if (opt && opt.fixed) choices = opt.fixed.slice();
    else {
      const seen = new Set([correct]); const w = [];
      for (const x of wrongs) { if (x == null || seen.has(x)) continue; seen.add(x); w.push(x); }
      choices = r.shuffle([correct, ...r.shuffle(w).slice(0, 4)]);
    }
    return { type: 'mc', q, choices, answer: choices.indexOf(correct), sol: sol || '' };
  }
  /** 숫자 보기 객관식. cands: 그럴듯한 오답 후보 */
  function mcNum(r, q, ans, cands, fmt, sol) {
    const seen = new Set([ans]); const w = [];
    const push = (v) => { if (Number.isInteger(v) && v > 0 && !seen.has(v)) { seen.add(v); w.push(v); } };
    cands.forEach(push);
    const picked = r.shuffle(w).slice(0, 4);
    let k = 1;
    while (picked.length < 4) { for (const v of [ans + k, ans - k]) { if (picked.length < 4 && Number.isInteger(v) && v > 0 && !seen.has(v)) { seen.add(v); picked.push(v); } } k++; }
    return mc(r, q, fmt(ans), picked.map(fmt), sol);
  }
  const sh = (q, ans, sol, unit) => ({ type: 'short', q, answer: String(ans), sol: sol || '', unit: unit || '' });

  /* ---------- 단답형 채점 ---------- */
  function parseNum(s) {
    if (s == null) return null;
    s = String(s).replace(/[−–—]/g, '-').replace(/[^0-9./\-]/g, '');
    const m = /^(-?)(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/.exec(s);
    if (!m) return null;
    const toFrac = (t) => { const i = t.indexOf('.'); if (i < 0) return [parseInt(t, 10), 1]; const dec = t.length - i - 1; return [parseInt(t.replace('.', ''), 10), Math.pow(10, dec)]; };
    let [n, d] = toFrac(m[2]);
    if (m[3]) { const [n2, d2] = toFrac(m[3]); if (n2 === 0) return null; n = n * d2; d = d * n2; }
    if (m[1]) n = -n;
    return red(n, d);
  }
  function isCorrect(item, resp) {
    if (resp == null || resp === '') return false;
    if (item.type === 'mc') return Number(resp) === item.answer;
    const a = parseNum(item.answer), b = parseNum(resp);
    return !!a && !!b && a[0] === b[0] && a[1] === b[1];
  }

  const TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
  const triple = (r, maxScale = 2) => { const [a, b, c] = r.pick(TRI); const k = a === 3 ? r.int(1, maxScale + 1) : r.int(1, maxScale > 1 && c < 20 ? 2 : 1); const t = [a * k, b * k, c * k]; return r.f() < 0.5 ? t : [t[1], t[0], t[2]]; };

  /* =====================================================================
     중1-1
  ===================================================================== */
  const pf = (a, b, c) => [[2, a], [3, b], [5, c]].filter((x) => x[1] > 0).map(([p, e]) => pw(`${p}`, e)).join(' \\times ');
  const m11 = [
    {
      id: 'm11-1', name: '소인수분해', prereq: [],
      easy(r) {
        const a = r.int(1, 3), b = r.int(1, 2), c = r.int(0, 1), n = 2 ** a * 3 ** b * 5 ** c;
        const ok = pf(a, b, c);
        return mc(r, `다음 중 $${n}$의 소인수분해로 옳은 것은?`, `$${ok}$`,
          [pf(a + 1, b, c), pf(a, b + 1, c), pf(a + 1, b + 1, c), pf(a, b, c + 1), pf(a + 2, b, c)].map((s) => `$${s}$`),
          `$${n} = ${ok}$`);
      },
      hard(r) {
        const a = r.int(1, 3), b = r.int(1, 3), c = r.int(0, 1), n = 2 ** a * 3 ** b * 5 ** c;
        const ex = [a, b, c].filter((e) => e > 0);
        return sh(`$${n}$의 약수의 개수를 구하시오.`, ex.reduce((s, e) => s * (e + 1), 1),
          `$${n} = ${pf(a, b, c)}$이므로 약수의 개수는 $${ex.map((e) => `(${e}+1)`).join(' \\times ')} = ${ex.reduce((s, e) => s * (e + 1), 1)}$`, '개');
      },
    },
    {
      id: 'm11-2', name: '최대공약수와 최소공배수', prereq: ['m11-1'],
      easy(r) {
        const g = r.pick([2, 3, 4, 5, 6, 8, 12]), [a, b] = r.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 7], [2, 7]]);
        return sh(`두 수 $${g * a}$, $${g * b}$의 최대공약수를 구하시오.`, g, `$${g * a} = ${g} \\times ${a}$, $${g * b} = ${g} \\times ${b}$이고 두 수 $${a}$, $${b}$의 공약수는 $1$뿐이므로 최대공약수는 $${g}$`);
      },
      hard(r) {
        const g = r.pick([2, 3, 4, 6]), [a, b] = r.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7]]);
        const A = g * a, B = g * b, L = g * a * b;
        return sh(`가로의 길이가 $${A}$ cm, 세로의 길이가 $${B}$ cm인 직사각형 모양의 종이를 겹치지 않게 빈틈없이 이어 붙여 가장 작은 정사각형을 만들려고 한다. 이 정사각형의 한 변의 길이는 몇 cm인가?`, L,
          `한 변의 길이는 두 수 $${A}$, $${B}$의 최소공배수이므로 $${L}$ cm`, 'cm');
      },
    },
    {
      id: 'm11-3', name: '정수와 유리수', prereq: [],
      easy(r) {
        const a = r.int(2, 9), b = r.int(1, 9);
        return sh(`$|-${a}| - |+${b}|$의 값을 구하시오.`, a - b, `$|-${a}| = ${a}$, $|+${b}| = ${b}$이므로 $${a} - ${b} = ${a - b}$`);
      },
      hard(r) {
        if (r.f() < 0.5) { const n = r.int(2, 9); return sh(`절댓값이 $${n}$ 이하인 정수의 개수를 구하시오.`, 2 * n + 1, `$-${n}$부터 $${n}$까지의 정수이므로 $2 \\times ${n} + 1 = ${2 * n + 1}$`, '개'); }
        const a = r.int(2, 7), b = r.int(2, 7);
        return sh(`$-${a}$보다 크고 $${b}$보다 작은 정수의 개수를 구하시오.`, a + b - 1, `$${-a + 1}$부터 $${b - 1}$까지의 정수이므로 $${a + b - 1}$개`, '개');
      },
    },
    {
      id: 'm11-4', name: '정수와 유리수의 계산', prereq: ['m11-3'],
      easy(r) {
        const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9);
        return sh(`다음을 계산하시오.<br>$(-${a}) + (+${b}) - (-${c})$`, -a + b + c, `$-${a} + ${b} + ${c} = ${-a + b + c}$`);
      },
      hard(r) {
        const k = r.pick([2, 3]), e = r.pick([2, 3]), p = (-k) ** e, a = r.int(2, 4), c = r.int(2, 6), m = r.int(1, 5), b = c * m;
        return sh(`다음을 계산하시오.<br>$(-${k})^${e} \\times ${a} - ${b} \\div (-${c})$`, p * a + m,
          `$(-${k})^${e} = ${p}$이므로 $${par(p)} \\times ${a} - ${b} \\div (-${c}) = ${p * a} + ${m} = ${p * a + m}$`);
      },
    },
    {
      id: 'm11-5', name: '문자와 식', prereq: ['m11-4'],
      easy(r) {
        const k = r.int(-5, -1), a = r.int(2, 6), b = r.nz(-9, 9);
        return sh(`$x = ${k}$일 때, $${lin(a, b)}$의 값을 구하시오.`, a * k + b, `$${a} \\times (${k}) ${b > 0 ? '+' : '-'} ${Math.abs(b)} = ${a * k + b}$`);
      },
      hard(r) {
        let a, b, p, q, s, t, A;
        do { a = r.int(2, 4); b = r.int(2, 4); p = r.int(1, 4); q = r.nz(-5, 5); s = r.int(1, 4); t = r.nz(-5, 5); A = a * p - b * s; } while (A === 0);
        const B = a * q - b * t;
        return mc(r, `다음 식을 간단히 하면?<br>$${a}(${lin(p, q)}) - ${b}(${lin(s, t)})$`, `$${lin(A, B)}$`,
          [lin(a * p + b * s, a * q + b * t), lin(A, a * q + b * t), lin(a * p + b * s, B), lin(-A, B), lin(A, a * q - t), lin(A, -B)].map((x) => `$${x}$`),
          `$${lin(a * p, a * q)} ${poly([[-b * s, 'x'], [-b * t, '']]).replace(/^-/, '- ').replace(/^(\d)/, '+ $1')} = ${lin(A, B)}$`);
      },
    },
    {
      id: 'm11-6', name: '일차방정식의 풀이', prereq: ['m11-5', 'm11-4'],
      easy(r) {
        const x = r.nz(-6, 6), a = r.sign() * r.int(2, 6), b = r.nz(-9, 9);
        return sh(`일차방정식 $${lin(a, b)} = ${a * x + b}$의 해를 구하시오.`, x, `$${a}x = ${a * x}$이므로 $x = ${x}$`);
      },
      hard(r) {
        const x = r.nz(-6, 6), a = r.int(2, 5), b = r.nz(-4, 4); let c; do { c = r.nz(-3, 3); } while (c === a);
        const d = a * (x - b) - c * x;
        return sh(`일차방정식 $${a}(${lin(1, -b)}) = ${lin(c, d)}$의 해를 구하시오.`, x, `괄호를 풀면 $${lin(a, -a * b)} = ${lin(c, d)}$, $${a - c}x = ${d + a * b}$이므로 $x = ${x}$`);
      },
    },
    {
      id: 'm11-7', name: '일차방정식의 활용', prereq: ['m11-6'],
      easy(r) {
        const m = r.int(5, 30);
        return sh(`연속하는 세 정수의 합이 $${3 * m}$일 때, 세 정수 중 가장 큰 수를 구하시오.`, m + 1, `가운데 수를 $x$라 하면 $3x = ${3 * m}$, $x = ${m}$이므로 가장 큰 수는 $${m + 1}$`);
      },
      hard(r) {
        const [v1, v2] = r.pick([[3, 6], [4, 6], [2, 3], [4, 12], [3, 4], [6, 12], [5, 10]]), d = lcm(v1, v2) * r.int(1, 2), t = d / v1 + d / v2;
        return sh(`두 지점 A, B 사이를 왕복하는데 갈 때는 시속 $${v1}$ km로, 올 때는 시속 $${v2}$ km로 걸어서 모두 $${t}$시간이 걸렸다. 두 지점 A, B 사이의 거리는 몇 km인가?`, d,
          `거리를 $x$ km라 하면 $\\dfrac{x}{${v1}} + \\dfrac{x}{${v2}} = ${t}$이므로 $x = ${d}$`, 'km');
      },
    },
    {
      id: 'm11-8', name: '좌표평면과 그래프', prereq: ['m11-3'],
      easy(r) {
        const a = r.nz(-7, 7), b = r.nz(-7, 7);
        const fixed = ['제1사분면', '제2사분면', '제3사분면', '제4사분면', '어느 사분면에도 속하지 않는다'];
        const ans = a > 0 ? (b > 0 ? 0 : 3) : (b > 0 ? 1 : 2);
        return mc(r, `점 ${pt(a, b)}${josa(b, '은', '는')} 제몇 사분면 위의 점인가?`, fixed[ans], [], `$x$좌표는 ${a > 0 ? '양수' : '음수'}, $y$좌표는 ${b > 0 ? '양수' : '음수'}이므로 ${fixed[ans]}`, { fixed });
      },
      hard(r) {
        let x1, x2, p, h;
        do { x1 = r.int(-5, -1); x2 = r.int(1, 6); p = r.int(-4, 4); h = r.nz(-6, 6); } while (((x2 - x1) * Math.abs(h)) % 2 !== 0);
        const S = ((x2 - x1) * Math.abs(h)) / 2;
        return sh(`세 점 A${pt(x1, 0)}, B${pt(x2, 0)}, C${pt(p, h)}${josa(h, '을', '를')} 꼭짓점으로 하는 삼각형 ABC의 넓이를 구하시오.`, S,
          `밑변 AB의 길이는 $${x2 - x1}$, 높이는 $${Math.abs(h)}$이므로 넓이는 $\\dfrac{1}{2} \\times ${x2 - x1} \\times ${Math.abs(h)} = ${S}$`);
      },
    },
    {
      id: 'm11-9', name: '정비례와 반비례', prereq: ['m11-8'],
      easy(r) {
        const k = r.sign() * r.int(2, 5), a = r.int(2, 5), c = r.int(6, 9);
        return sh(`$y$가 $x$에 정비례하고 $x = ${a}$일 때 $y = ${k * a}$이다. $x = ${c}$일 때 $y$의 값을 구하시오.`, k * c, `$y = ${k}x$이므로 $y = ${k} \\times ${c} = ${k * c}$`);
      },
      hard(r) {
        const k = r.pick([12, 18, 24, 30, 36, -12, -24, -36]); const ds = []; for (let i = 2; i <= Math.abs(k) / 2; i++) if (Math.abs(k) % i === 0) ds.push(i);
        const [a, c] = r.shuffle(ds);
        return sh(`$y$가 $x$에 반비례하고 $x = ${a}$일 때 $y = ${k / a}$이다. $x = ${c}$일 때 $y$의 값을 구하시오.`, k / c, `$y = \\dfrac{${k}}{x}$이므로 $y = \\dfrac{${k}}{${c}} = ${k / c}$`);
      },
    },
  ];

  /* =====================================================================
     중1-2
  ===================================================================== */
  const kpi = (v) => (v === 1 ? '\\pi' : `${v}\\pi`);
  const piFmt = (unit) => (v) => `$${kpi(v)}$ ${unit}`;
  const SECT = [[6, 30], [6, 60], [6, 120], [9, 40], [9, 80], [9, 120], [12, 30], [12, 45], [12, 60], [12, 150], [10, 36], [10, 72], [8, 45], [8, 90], [8, 135], [4, 90], [4, 45]];
  const m12 = [
    {
      id: 'm12-1', name: '기본 도형과 각', prereq: [],
      easy(r) {
        let a; do { a = r.int(25, 155); } while (a === 90);
        return sh(`서로 다른 두 직선이 한 점에서 만날 때 생기는 네 각 중 한 각의 크기가 $${a}^\\circ$이다. 이 각과 이웃한 각의 크기는 몇 도인가?`, 180 - a, `이웃한 두 각의 크기의 합은 $180^\\circ$이므로 $180^\\circ - ${a}^\\circ = ${180 - a}^\\circ$`, '°');
      },
      hard(r) {
        let x, a, c, b, d;
        do { x = r.int(8, 30); a = r.int(2, 3); c = a + r.int(1, 2); b = r.int(20, 70); d = (a - c) * x + b; } while (a * x + b >= 170);
        return sh(`평행한 두 직선이 다른 한 직선과 만날 때 생기는 동위각의 크기가 각각 $(${lin(a, b)})^\\circ$, $(${lin(c, d)})^\\circ$이다. $x$의 값을 구하시오.`, x,
          `평행선에서 동위각의 크기는 같으므로 $${lin(a, b)} = ${lin(c, d)}$, $x = ${x}$`);
      },
    },
    {
      id: 'm12-2', name: '위치 관계', prereq: ['m12-1'],
      easy(r) {
        const v = r.pick([
          ['공간에서 서로 만나지도 않고 평행하지도 않은 두 직선의 위치 관계는?', '꼬인 위치에 있다', ['수직이다', '일치한다', '평행하다', '한 점에서 만난다'], '만나지도 않고 평행하지도 않은 두 직선은 꼬인 위치에 있다.'],
          ['한 평면 위에 있는 서로 다른 두 직선의 위치 관계가 될 수 없는 것은?', '꼬인 위치에 있다', ['한 점에서 만난다', '평행하다', '수직으로 만난다'], '꼬인 위치는 공간에서만 가능하다.'],
          ['공간에서 직선과 평면의 위치 관계가 될 수 없는 것은?', '꼬인 위치에 있다', ['직선이 평면에 포함된다', '한 점에서 만난다', '평행하다'], '꼬인 위치는 두 직선 사이의 위치 관계이다.'],
        ]);
        return mc(r, v[0], v[1], v[2], v[3]);
      },
      hard(r) {
        const v = r.pick([
          ['직육면체에서 한 모서리와 꼬인 위치에 있는 모서리의 개수를 구하시오.', 4, '전체 12개 중 자기 자신 1개, 만나는 모서리 4개, 평행한 모서리 3개를 빼면 4개'],
          ['직육면체에서 한 모서리와 평행한 모서리의 개수를 구하시오.', 3, '같은 방향의 모서리는 4개이므로 자신을 빼면 3개'],
          ['직육면체에서 한 모서리와 한 점에서 만나는 모서리의 개수를 구하시오.', 4, '모서리의 양 끝 꼭짓점에서 각각 2개씩 만나므로 4개'],
          ['삼각기둥에서 밑면의 한 모서리와 꼬인 위치에 있는 모서리의 개수를 구하시오.', 3, '전체 9개 중 자신 1개, 만나는 모서리 4개, 평행한 모서리 1개를 빼면 3개'],
          ['삼각기둥에서 옆면의 모서리(두 밑면을 잇는 모서리) 하나와 꼬인 위치에 있는 모서리의 개수를 구하시오.', 2, '전체 9개 중 자신 1개, 만나는 모서리 4개, 평행한 모서리 2개를 빼면 2개'],
          ['직육면체에서 한 면과 평행한 모서리의 개수를 구하시오.', 4, '마주 보는 면을 이루는 모서리 4개'],
        ]);
        return sh(v[0], v[1], v[2], '개');
      },
    },
    {
      id: 'm12-3', name: '작도와 합동', prereq: [],
      easy(r) {
        const a = r.int(3, 9), b = r.int(3, 9);
        if (r.f() < 0.5) return sh(`삼각형의 세 변의 길이가 $${a}$, $${b}$, $x$일 때, $x$의 값이 될 수 있는 자연수 중 가장 큰 수를 구하시오.`, a + b - 1, `$x < ${a} + ${b} = ${a + b}$이므로 가장 큰 자연수는 $${a + b - 1}$`);
        const n = 2 * Math.min(a, b) - 1;
        return sh(`삼각형의 세 변의 길이가 $${a}$, $${b}$, $x$일 때, $x$의 값이 될 수 있는 자연수의 개수를 구하시오.`, n, `$${Math.abs(a - b)} < x < ${a + b}$이므로 자연수 $x$는 $${n}$개`, '개');
      },
      hard(r) {
        const v = r.pick([
          ['다음 중 △ABC가 하나로 정해지지 않는 경우는?', '세 각의 크기가 주어질 때', ['세 변의 길이가 주어질 때', '두 변의 길이와 그 끼인각의 크기가 주어질 때', '한 변의 길이와 그 양 끝 각의 크기가 주어질 때'], '세 각의 크기만으로는 크기가 다른 삼각형을 무수히 많이 그릴 수 있다.'],
          ['다음 중 두 삼각형이 합동이 되는 조건이 아닌 것은?', '세 쌍의 대응각의 크기가 각각 같을 때', ['세 쌍의 대응변의 길이가 각각 같을 때', '두 쌍의 대응변의 길이가 각각 같고 그 끼인각의 크기가 같을 때', '한 쌍의 대응변의 길이가 같고 그 양 끝 각의 크기가 각각 같을 때'], '세 각의 크기가 같으면 모양만 같고 크기는 다를 수 있다.'],
          [`$${seg('AB')} = ${seg('DE')}$, $\\angle \\mathrm{A} = \\angle \\mathrm{D}$일 때, △ABC ≡ △DEF가 되기 위해 더 필요한 조건이 아닌 것은?`, `$${seg('BC')} = ${seg('EF')}$`, [`$${seg('AC')} = ${seg('DF')}$`, '$\\angle \\mathrm{B} = \\angle \\mathrm{E}$', '$\\angle \\mathrm{C} = \\angle \\mathrm{F}$'], '끼인각이 아닌 각과 두 변이 같은 경우에는 합동이라고 할 수 없다.'],
        ]);
        return mc(r, v[0], v[1], v[2], v[3]);
      },
    },
    {
      id: 'm12-4', name: '다각형의 성질', prereq: ['m12-1'],
      easy(r) {
        const n = r.pick([5, 6, 7, 8, 9, 10, 12]);
        if (r.f() < 0.5) return sh(`${HAN[n]}각형의 내각의 크기의 합은 몇 도인가?`, 180 * (n - 2), `$180^\\circ \\times (${n} - 2) = ${180 * (n - 2)}^\\circ$`, '°');
        return sh(`${HAN[n]}각형의 대각선의 개수를 구하시오.`, (n * (n - 3)) / 2, `$\\dfrac{${n} \\times (${n} - 3)}{2} = ${(n * (n - 3)) / 2}$`, '개');
      },
      hard(r) {
        const n = r.pick([5, 6, 8, 9, 10, 12]), e = 360 / n;
        if (r.f() < 0.5) return sh(`한 외각의 크기가 $${e}^\\circ$인 정다각형의 대각선의 개수를 구하시오.`, (n * (n - 3)) / 2, `$360^\\circ \\div ${e}^\\circ = ${n}$이므로 정${HAN[n]}각형이고, 대각선은 $\\dfrac{${n} \\times ${n - 3}}{2} = ${(n * (n - 3)) / 2}$개`, '개');
        return sh(`한 내각의 크기가 $${180 - e}^\\circ$인 정다각형의 변의 개수를 구하시오.`, n, `한 외각의 크기가 $${e}^\\circ$이므로 $360^\\circ \\div ${e}^\\circ = ${n}$`, '개');
      },
    },
    {
      id: 'm12-5', name: '원과 부채꼴', prereq: [],
      easy(r) {
        const [rad, th] = r.pick(SECT), k = (rad * th) / 180, S = (rad * rad * th) / 360;
        return mcNum(r, `반지름의 길이가 $${rad}$ cm, 중심각의 크기가 $${th}^\\circ$인 부채꼴의 호의 길이는?`, k, [2 * k, k / 2, S, k + 1, k * 3], piFmt('cm'),
          `$2\\pi \\times ${rad} \\times \\dfrac{${th}}{360} = ${kpi(k)}$ (cm)`);
      },
      hard(r) {
        const [rad, th] = r.pick(SECT), k = (rad * th) / 180, S = (rad * rad * th) / 360;
        return mcNum(r, `반지름의 길이가 $${rad}$ cm, 중심각의 크기가 $${th}^\\circ$인 부채꼴의 넓이는?`, S, [k, 2 * S, S / 2, S + k, rad * rad], piFmt('cm²'),
          `$\\pi \\times ${rad}^2 \\times \\dfrac{${th}}{360} = ${kpi(S)}$ (cm²)`);
      },
    },
    {
      id: 'm12-6', name: '다면체', prereq: [],
      easy(r) {
        const n = r.int(3, 8), kind = r.int(0, 2), what = r.int(0, 2);
        const T = [['각기둥', n + 2, 3 * n, 2 * n], ['각뿔', n + 1, 2 * n, n + 1], ['각뿔대', n + 2, 3 * n, 2 * n]][kind];
        const W = ['면', '모서리', '꼭짓점'][what];
        return sh(`${HAN[n]}${T[0]}의 ${W}의 개수를 구하시오.`, T[what + 1], `$n$${T[0]}의 면, 모서리, 꼭짓점의 개수는 각각 ${kind === 1 ? '$n+1$, $2n$, $n+1$' : '$n+2$, $3n$, $2n$'}이므로 $${T[what + 1]}$개`, '개');
      },
      hard(r) {
        const n = r.int(4, 9), v = r.int(0, 2);
        if (v === 0) return sh(`모서리의 개수가 $${2 * n}$인 각뿔의 면의 개수를 구하시오.`, n + 1, `$n$각뿔의 모서리는 $2n$개이므로 $n = ${n}$, 면은 $n + 1 = ${n + 1}$개`, '개');
        if (v === 1) return sh(`꼭짓점의 개수가 $${2 * n}$인 각기둥의 모서리의 개수를 구하시오.`, 3 * n, `$n$각기둥의 꼭짓점은 $2n$개이므로 $n = ${n}$, 모서리는 $3n = ${3 * n}$개`, '개');
        return sh(`면의 개수가 $${n + 2}$인 각뿔대의 꼭짓점의 개수를 구하시오.`, 2 * n, `$n$각뿔대의 면은 $n + 2$개이므로 $n = ${n}$, 꼭짓점은 $2n = ${2 * n}$개`, '개');
      },
    },
    {
      id: 'm12-7', name: '입체도형의 겉넓이와 부피', prereq: ['m12-5', 'm12-6'],
      easy(r) {
        const rad = r.int(2, 6), h = r.int(3, 10), V = rad * rad * h;
        return mcNum(r, `밑면의 반지름의 길이가 $${rad}$ cm, 높이가 $${h}$ cm인 원기둥의 부피는?`, V, [2 * rad * h, rad * h, 2 * V, V / 3, rad * rad + h], piFmt('cm³'), `$\\pi \\times ${rad}^2 \\times ${h} = ${kpi(V)}$ (cm³)`);
      },
      hard(r) {
        const v = r.int(0, 3);
        if (v === 0) { const rad = r.pick([3, 6]), h = r.int(4, 10), V = (rad * rad * h) / 3; return mcNum(r, `밑면의 반지름의 길이가 $${rad}$ cm, 높이가 $${h}$ cm인 원뿔의 부피는?`, V, [3 * V, 2 * V, rad * h, V / 2], piFmt('cm³'), `$\\dfrac{1}{3} \\times \\pi \\times ${rad}^2 \\times ${h} = ${kpi(V)}$ (cm³)`); }
        if (v === 1) { const rad = r.int(2, 7), S = 4 * rad * rad; return mcNum(r, `반지름의 길이가 $${rad}$ cm인 구의 겉넓이는?`, S, [rad * rad, 2 * rad * rad, 3 * rad * rad, 2 * S], piFmt('cm²'), `$4\\pi \\times ${rad}^2 = ${kpi(S)}$ (cm²)`); }
        if (v === 2) { const rad = r.pick([3, 6]), V = (4 * rad ** 3) / 3; return mcNum(r, `반지름의 길이가 $${rad}$ cm인 구의 부피는?`, V, [4 * rad * rad, rad ** 3, 4 * rad ** 3, V / 2], piFmt('cm³'), `$\\dfrac{4}{3}\\pi \\times ${rad}^3 = ${kpi(V)}$ (cm³)`); }
        const rad = r.int(2, 5), h = r.int(3, 9), S = 2 * rad * (rad + h);
        return mcNum(r, `밑면의 반지름의 길이가 $${rad}$ cm, 높이가 $${h}$ cm인 원기둥의 겉넓이는?`, S, [2 * rad * h, rad * rad * h, rad * rad + 2 * rad * h, 2 * rad * rad + rad * h], piFmt('cm²'),
          `밑넓이 $${rad * rad}\\pi$가 2개, 옆넓이 $2\\pi \\times ${rad} \\times ${h} = ${2 * rad * h}\\pi$이므로 $${S}\\pi$ (cm²)`);
      },
    },
    {
      id: 'm12-8', name: '대푯값', prereq: [],
      easy(r) {
        const n = r.pick([5, 7]); const d = []; while (d.length < n) d.push(r.int(1, 20));
        const s = d.slice().sort((x, y) => x - y);
        return sh(`다음 자료의 중앙값을 구하시오.<br>$${d.join(',\\ \\ ')}$`, s[(n - 1) / 2], `작은 값부터 나열하면 $${s.join(',\\ ')}$이므로 중앙값은 $${s[(n - 1) / 2]}$`);
      },
      hard(r) {
        let m, v, x;
        do { m = r.int(6, 15); v = [0, 0, 0, 0].map(() => m + r.int(-4, 4)); x = 5 * m - v.reduce((a, b) => a + b, 0); } while (x <= 0);
        return sh(`다음 자료의 평균이 $${m}$일 때, $x$의 값을 구하시오.<br>$${v[0]},\\ \\ ${v[1]},\\ \\ x,\\ \\ ${v[2]},\\ \\ ${v[3]}$`, x, `자료의 합이 $${m} \\times 5 = ${5 * m}$이므로 $x = ${5 * m} - ${v.reduce((a, b) => a + b, 0)} = ${x}$`);
      },
    },
    {
      id: 'm12-9', name: '도수분포와 상대도수', prereq: ['m12-8'],
      easy(r) {
        const N = r.pick([20, 25, 40, 50]), f = r.int(2, N / 2), rel = Math.round((f / N) * 1000) / 1000;
        return sh(`전체 도수가 $${N}$인 자료에서 어떤 계급의 도수가 $${f}$일 때, 이 계급의 상대도수를 구하시오.`, rel, `$\\dfrac{${f}}{${N}} = ${rel}$`);
      },
      hard(r) {
        const N = r.pick([20, 25, 40, 50]), f = r.int(2, N / 2), rel = Math.round((f / N) * 1000) / 1000;
        if (r.f() < 0.5) return sh(`전체 도수가 $${N}$인 자료에서 상대도수가 $${rel}$인 계급의 도수를 구하시오.`, f, `$${N} \\times ${rel} = ${f}$`);
        return sh(`어떤 계급의 도수가 $${f}$이고 상대도수가 $${rel}$일 때, 전체 도수를 구하시오.`, N, `$${f} \\div ${rel} = ${N}$`);
      },
    },
  ];

  /* =====================================================================
     중2-1
  ===================================================================== */
  const cop = (r, d) => { let n; do { n = r.int(1, d - 1); } while (gcd(n, d) !== 1); return n; };
  const ineqFlip = { '>': '<', '<': '>', '\\geq': '\\leq', '\\leq': '\\geq' };
  const m21 = [
    {
      id: 'm21-1', name: '유리수와 순환소수', prereq: ['m11-1'],
      easy(r) {
        const F = r.pick([8, 16, 20, 25, 40, 50, 80, 125]);
        const N = r.shuffle([6, 12, 14, 15, 18, 22, 24, 30, 35, 36, 45, 55]).slice(0, 4);
        const fr = (d) => `$\\dfrac{${cop(r, d)}}{${d}}$`;
        return mc(r, '다음 분수 중 유한소수로 나타낼 수 있는 것은?', fr(F), N.map(fr), `기약분수의 분모 $${F}$의 소인수가 $2$ 또는 $5$뿐이므로 유한소수로 나타낼 수 있다.`);
      },
      hard(r) {
        if (r.f() < 0.5) { let n; do { n = r.int(12, 98); } while (n % 11 === 0); const a = Math.floor(n / 10), b = n % 10; return sh(`다음 순환소수를 기약분수로 나타내시오.<br>$0.\\dot{${a}}\\dot{${b}}$`, sf(n, 99), `$0.\\dot{${a}}\\dot{${b}} = \\dfrac{${n}}{99} = ${tf(n, 99)}$`); }
        let a, b; do { a = r.int(1, 9); b = r.int(1, 9); } while (a === b);
        const num = 10 * a + b - a;
        return sh(`다음 순환소수를 기약분수로 나타내시오.<br>$0.${a}\\dot{${b}}$`, sf(num, 90), `$0.${a}\\dot{${b}} = \\dfrac{${10 * a + b} - ${a}}{90} = \\dfrac{${num}}{90} = ${tf(num, 90)}$`);
      },
    },
    {
      id: 'm21-2', name: '지수법칙', prereq: [],
      easy(r) {
        const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, a + b - 2), k = a + b - c;
        const t = (e) => (e >= 1 ? `$${pw('x', e)}$` : null);
        return mc(r, `다음 식을 간단히 하면?<br>$x^{${a}} \\times x^{${b}} \\div x^{${c}}$`, t(k), [t(a + b + c), t(a * b - c), t(k + 1), t(k - 1), t(a * b), t(k + 2), t(k + 3)], `$x^{${a} + ${b} - ${c}} = ${pw('x', k)}$`);
      },
      hard(r) {
        const a = r.int(2, 4), b = r.int(1, 3), c = r.int(2, 3), d = r.int(1, a * c - 1);
        const t = (ex, ey) => (ex >= 1 && ey >= 1 ? `$${pw('x', ex)}${pw('y', ey)}$` : null);
        return mc(r, `다음 식을 간단히 하면?<br>$(${pw('x', a)}${pw('y', b)})^{${c}} \\div ${pw('x', d)}$`, t(a * c - d, b * c),
          [t(a * c + d, b * c), t(a * c - d, b + c), t(a + c - d, b + c), t(a * c - d, b), t(a * c - d + 1, b * c), t(a * c, b * c), t(a * c - d, b * c + 1), t(a + c, b * c)],
          `$${pw('x', a * c)}${pw('y', b * c)} \\div ${pw('x', d)} = ${pw('x', a * c - d)}${pw('y', b * c)}$`);
      },
    },
    {
      id: 'm21-3', name: '단항식과 다항식의 계산', prereq: ['m21-2', 'm11-5'],
      easy(r) {
        let a, c; do { a = r.int(1, 6); c = r.int(1, 6); } while (a === c);
        const b = r.nz(-6, 6), d = r.nz(-6, 6), p = (A, B) => `$${poly([[A, 'x'], [B, 'y']])}$`;
        return mc(r, `다음 식을 간단히 하면?<br>$(${poly([[a, 'x'], [b, 'y']])}) - (${poly([[c, 'x'], [d, 'y']])})$`, p(a - c, b - d),
          [p(a + c, b + d), p(a - c, b + d), p(a + c, b - d), p(c - a, d - b), p(a - c, d - b)], `$${poly([[a, 'x'], [b, 'y'], [-c, 'x'], [-d, 'y']])} = ${poly([[a - c, 'x'], [b - d, 'y']])}$`);
      },
      hard(r) {
        const C = r.sign() * r.int(2, 5), m = r.int(1, 5), n = r.nz(-5, 5), p = (t) => `$${poly(t)}$`;
        return mc(r, `다음 식을 간단히 하면?<br>$(${poly([[C * m, 'x^2y'], [C * n, 'xy^2']])}) \\div ${C < 0 ? `(${C}xy)` : `${C}xy`}$`, p([[m, 'x'], [n, 'y']]),
          [p([[m, 'x^2'], [n, 'y^2']]), p([[m, 'x'], [-n, 'y']]), p([[-m, 'x'], [n, 'y']]), p([[-m, 'x'], [-n, 'y']]), p([[n, 'x'], [m, 'y']]), p([[C * m, 'x'], [C * n, 'y']])],
          `각 항을 $${C}xy$로 나누면 $${poly([[m, 'x'], [n, 'y']])}$`);
      },
    },
    {
      id: 'm21-4', name: '일차부등식', prereq: ['m11-6'],
      easy(r) {
        const a = r.int(-5, -2), k = r.nz(-5, 5), b = r.nz(-9, 9), op = r.pick(['>', '<', '\\geq', '\\leq']), fl = ineqFlip[op];
        const s = (o, v) => `$x ${o} ${v}$`;
        return mc(r, `일차부등식 $${lin(a, b)} ${op} ${a * k + b}$의 해는?`, s(fl, k), [s(op, k), s(fl, -k), s(op, -k), s(fl, k + 1), s(op, k - 1)],
          `$${a}x ${op} ${a * k}$에서 양변을 음수 $${a}$로 나누면 부등호의 방향이 바뀌므로 $x ${fl} ${k}$`);
      },
      hard(r) {
        const p = r.pick([700, 800, 900, 1200, 1500]), q = r.pick([500, 1000, 1500, 2000]), B = r.pick([10000, 15000, 20000]), n = Math.floor((B - q) / p);
        return sh(`한 개에 ${won(p)}원인 빵을 사서 ${won(q)}원짜리 상자에 담으려고 한다. 전체 금액이 ${won(B)}원 이하가 되게 하려면 빵을 최대 몇 개까지 살 수 있는가?`, n,
          `빵을 $x$개 산다고 하면 $${p}x + ${q} \\leq ${B}$, $x \\leq ${tf(B - q, p)}$이므로 최대 $${n}$개`, '개');
      },
    },
    {
      id: 'm21-5', name: '연립일차방정식', prereq: ['m11-6'],
      easy(r) {
        const x = r.int(-5, 7), y = r.int(-5, 7);
        return sh(`연립방정식 $\\begin{cases} x + y = ${x + y} \\\\ x - y = ${x - y} \\end{cases}$의 해에서 $x$의 값을 구하시오.`, x, `두 식을 더하면 $2x = ${2 * x}$이므로 $x = ${x}$ (이때 $y = ${y}$)`);
      },
      hard(r) {
        let x, y, a, b, c, d;
        do { x = r.nz(-4, 5); y = r.nz(-4, 5); a = r.int(2, 5); b = r.nz(-3, 3); c = r.int(1, 4); d = r.nz(-5, 5); } while (a * d - b * c === 0);
        return sh(`연립방정식 $\\begin{cases} ${poly([[a, 'x'], [b, 'y']])} = ${a * x + b * y} \\\\ ${poly([[c, 'x'], [d, 'y']])} = ${c * x + d * y} \\end{cases}$의 해가 $x = p$, $y = q$일 때, $p + q$의 값을 구하시오.`, x + y,
          `연립방정식을 풀면 $x = ${x}$, $y = ${y}$이므로 $p + q = ${x + y}$`);
      },
    },
    {
      id: 'm21-6', name: '연립방정식의 활용', prereq: ['m21-5', 'm11-7'],
      easy(r) {
        const A = r.pick([3000, 4000, 5000]), C = r.pick([1000, 1500, 2000]), a = r.int(2, 8), k = r.int(2, 8);
        return sh(`어느 전시회의 입장료는 어른이 ${won(A)}원, 어린이가 ${won(C)}원이다. 어른과 어린이를 합하여 ${a + k}명이 입장하고 입장료로 모두 ${won(A * a + C * k)}원을 냈을 때, 입장한 어른은 몇 명인가?`, a,
          `어른을 $x$명, 어린이를 $y$명이라 하면 $x + y = ${a + k}$, $${A}x + ${C}y = ${A * a + C * k}$에서 $x = ${a}$, $y = ${k}$`, '명');
      },
      hard(r) {
        const t = r.int(1, 7), u = r.int(t + 1, 9);
        return sh(`두 자리 자연수가 있다. 각 자리의 숫자의 합은 $${t + u}$이고, 십의 자리의 숫자와 일의 자리의 숫자를 바꾼 수는 처음 수보다 $${9 * (u - t)}$만큼 크다. 처음 수를 구하시오.`, 10 * t + u,
          `십의 자리 숫자를 $x$, 일의 자리 숫자를 $y$라 하면 $x + y = ${t + u}$, $10y + x = 10x + y + ${9 * (u - t)}$에서 $x = ${t}$, $y = ${u}$`);
      },
    },
    {
      id: 'm21-7', name: '일차함수와 그래프', prereq: ['m11-9', 'm11-8'],
      easy(r) {
        let x1, x2; do { x1 = r.int(-5, 5); x2 = r.int(-5, 5); } while (x1 === x2);
        let y1, y2; do { y1 = r.int(-6, 6); y2 = r.int(-6, 6); } while (y1 === y2);
        return sh(`두 점 ${pt(x1, y1)}, ${pt(x2, y2)}${josa(y2, '을', '를')} 지나는 직선의 기울기를 구하시오.`, sf(y2 - y1, x2 - x1), `$\\dfrac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = ${tf(y2 - y1, x2 - x1)}$`);
      },
      hard(r) {
        const m = r.nz(-4, 4), b = r.nz(-7, 7), x1 = r.nz(-3, 3); let x2; do { x2 = r.nz(-4, 4); } while (x2 === x1);
        return sh(`두 점 ${pt(x1, m * x1 + b)}, ${pt(x2, m * x2 + b)}${josa(m * x2 + b, '을', '를')} 지나는 일차함수의 그래프의 $y$절편을 구하시오.`, b,
          `기울기는 $${m}$이므로 $y = ${lin(m, 0)} + b$에 $x = ${x1}$, $y = ${m * x1 + b}$의 값을 대입하면 $b = ${b}$`);
      },
    },
    {
      id: 'm21-8', name: '일차함수와 일차방정식', prereq: ['m21-7', 'm21-5'],
      easy(r) {
        const a = r.nz(-6, 6), b = r.sign() * r.int(2, 6), c = r.nz(-9, 9);
        return sh(`일차방정식 $${poly([[a, 'x'], [b, 'y'], [c, '']])} = 0$의 그래프의 기울기를 구하시오.`, sf(-a, b), `$y$에 대하여 풀면 $y = ${tf(-a, b)}x ${-c / b < 0 ? '-' : '+'} ${tf(Math.abs(c), Math.abs(b))}$이므로 기울기는 $${tf(-a, b)}$`);
      },
      hard(r) {
        const p = r.nz(-4, 4), q = r.int(-5, 5), m1 = r.nz(-3, 3); let m2; do { m2 = r.nz(-3, 3); } while (m2 === m1);
        return mc(r, `두 일차함수 $y = ${lin(m1, q - m1 * p)}$, $y = ${lin(m2, q - m2 * p)}$의 그래프의 교점의 좌표는?`, pt(p, q),
          [pt(q, p), pt(-p, q), pt(p, -q), pt(-p, -q), pt(p, q + 1), pt(p + 1, q), pt(p - 1, q)],
          `$${lin(m1, q - m1 * p)} = ${lin(m2, q - m2 * p)}$에서 $x = ${p}$, 이때 $y = ${q}$`);
      },
    },
  ];

  /* =====================================================================
     중2-2
  ===================================================================== */
  const m22 = [
    {
      id: 'm22-1', name: '이등변삼각형의 성질', prereq: ['m12-3'],
      easy(r) { const a = 2 * r.int(10, 70); return sh(`꼭지각의 크기가 $${a}^\\circ$인 이등변삼각형의 한 밑각의 크기는 몇 도인가?`, (180 - a) / 2, `$(180^\\circ - ${a}^\\circ) \\div 2 = ${(180 - a) / 2}^\\circ$`, '°'); },
      hard(r) { const e = r.int(100, 160); return sh(`이등변삼각형에서 한 밑각의 외각의 크기가 $${e}^\\circ$일 때, 꼭지각의 크기는 몇 도인가?`, 2 * e - 180, `밑각의 크기는 $${180 - e}^\\circ$이므로 꼭지각은 $180^\\circ - 2 \\times ${180 - e}^\\circ = ${2 * e - 180}^\\circ$`, '°'); },
    },
    {
      id: 'm22-2', name: '삼각형의 외심과 내심', prereq: ['m22-1'],
      easy(r) {
        if (r.f() < 0.5) { const a = r.int(30, 80); return sh(`점 O가 △ABC의 외심이고 $\\angle \\mathrm{A} = ${a}^\\circ$일 때, $\\angle \\mathrm{BOC}$의 크기는 몇 도인가? (단, △ABC는 예각삼각형)`, 2 * a, `$\\angle \\mathrm{BOC} = 2\\angle \\mathrm{A} = ${2 * a}^\\circ$`, '°'); }
        const c = 2 * r.int(3, 13); return sh(`빗변의 길이가 $${c}$ cm인 직각삼각형의 외접원의 반지름의 길이는 몇 cm인가?`, c / 2, `직각삼각형의 외심은 빗변의 중점이므로 반지름의 길이는 $${c} \\div 2 = ${c / 2}$ (cm)`, 'cm');
      },
      hard(r) {
        const a = 2 * r.int(15, 55);
        if (r.f() < 0.5) return sh(`점 I가 △ABC의 내심이고 $\\angle \\mathrm{A} = ${a}^\\circ$일 때, $\\angle \\mathrm{BIC}$의 크기는 몇 도인가?`, 90 + a / 2, `$\\angle \\mathrm{BIC} = 90^\\circ + \\dfrac{1}{2}\\angle \\mathrm{A} = ${90 + a / 2}^\\circ$`, '°');
        return sh(`점 I가 △ABC의 내심이고 $\\angle \\mathrm{BIC} = ${90 + a / 2}^\\circ$일 때, $\\angle \\mathrm{A}$의 크기는 몇 도인가?`, a, `$90^\\circ + \\dfrac{1}{2}\\angle \\mathrm{A} = ${90 + a / 2}^\\circ$이므로 $\\angle \\mathrm{A} = ${a}^\\circ$`, '°');
      },
    },
    {
      id: 'm22-3', name: '사각형의 성질', prereq: ['m12-1', 'm12-3'],
      easy(r) {
        if (r.f() < 0.5) { let a; do { a = r.int(50, 130); } while (a === 90); return sh(`평행사변형 ABCD에서 $\\angle \\mathrm{A} = ${a}^\\circ$일 때, $\\angle \\mathrm{B}$의 크기는 몇 도인가?`, 180 - a, `이웃하는 두 내각의 크기의 합은 $180^\\circ$이므로 $${180 - a}^\\circ$`, '°'); }
        const [m, n] = r.pick([[1, 2], [2, 3], [1, 3], [4, 5], [1, 4], [2, 7], [1, 5]]);
        return sh(`평행사변형 ABCD에서 $\\angle \\mathrm{A} : \\angle \\mathrm{B} = ${m} : ${n}$일 때, $\\angle \\mathrm{A}$의 크기는 몇 도인가?`, (180 * m) / (m + n), `$\\angle \\mathrm{A} + \\angle \\mathrm{B} = 180^\\circ$이므로 $\\angle \\mathrm{A} = 180^\\circ \\times \\dfrac{${m}}{${m + n}} = ${(180 * m) / (m + n)}^\\circ$`, '°');
      },
      hard(r) {
        const rect = ['두 대각선의 길이가 같다', '한 내각이 직각이다'], rhom = ['두 대각선이 서로 수직이다', '이웃하는 두 변의 길이가 같다'], gen = ['두 쌍의 대변이 각각 평행하다', '두 대각선이 서로를 이등분한다', '두 쌍의 대각의 크기가 각각 같다'];
        if (r.f() < 0.5) { const c = r.pick(rect); return mc(r, '다음 중 평행사변형이 직사각형이 되는 조건은?', c, [...rhom, ...gen], '평행사변형에서 한 내각이 직각이거나 두 대각선의 길이가 같으면 직사각형이다.'); }
        const c = r.pick(rhom); return mc(r, '다음 중 평행사변형이 마름모가 되는 조건은?', c, [...rect, ...gen], '평행사변형에서 이웃하는 두 변의 길이가 같거나 두 대각선이 수직이면 마름모이다.');
      },
    },
    {
      id: 'm22-4', name: '도형의 닮음', prereq: ['m12-3'],
      easy(r) {
        const [a, b] = r.pick([[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [1, 2], [1, 3]]), k = r.int(2, 5);
        return sh(`△ABC와 △DEF의 닮음비가 $${a} : ${b}$이고 $${seg('AB')} = ${a * k}$ cm일 때, 대응변 $${seg('DE')}$의 길이는 몇 cm인가?`, b * k, `$${a} : ${b} = ${a * k} : ${seg('DE')}$이므로 $${seg('DE')} = ${b * k}$ (cm)`, 'cm');
      },
      hard(r) {
        const [a, b] = r.pick([[2, 3], [3, 4], [3, 5], [2, 5], [1, 2], [1, 3]]), k = r.int(1, 3);
        if (r.f() < 0.5) return sh(`닮음비가 $${a} : ${b}$인 두 닮은 평면도형에서 작은 도형의 넓이가 $${a * a * k}$ cm²일 때, 큰 도형의 넓이는 몇 cm²인가?`, b * b * k, `넓이의 비는 $${a}^2 : ${b}^2 = ${a * a} : ${b * b}$이므로 $${b * b * k}$ cm²`, 'cm²');
        return sh(`닮음비가 $${a} : ${b}$인 두 닮은 입체도형에서 작은 도형의 부피가 $${a ** 3 * k}$ cm³일 때, 큰 도형의 부피는 몇 cm³인가?`, b ** 3 * k, `부피의 비는 $${a}^3 : ${b}^3 = ${a ** 3} : ${b ** 3}$이므로 $${b ** 3 * k}$ cm³`, 'cm³');
      },
    },
    {
      id: 'm22-5', name: '평행선과 선분의 비 · 무게중심', prereq: ['m22-4'],
      easy(r) {
        let a, b; do { a = r.int(2, 6); b = r.int(2, 8); } while (a === b);
        const m = r.int(1, 4);
        return sh(`△ABC에서 변 AB, AC 위의 점 D, E에 대하여 $${seg('DE')} \\parallel ${seg('BC')}$이다. $${seg('AD')} = ${a}$, $${seg('DB')} = ${b}$, $${seg('AE')} = ${a * m}$일 때, $${seg('EC')}$의 길이를 구하시오.`, b * m,
          `$${seg('AD')} : ${seg('DB')} = ${seg('AE')} : ${seg('EC')}$이므로 $${a} : ${b} = ${a * m} : ${seg('EC')}$, $${seg('EC')} = ${b * m}$`);
      },
      hard(r) {
        const k = r.int(2, 9), v = r.int(0, 2);
        if (v === 0) return sh(`점 G가 △ABC의 무게중심이고 중선 AD의 길이가 $${3 * k}$ cm일 때, $${seg('AG')}$의 길이는 몇 cm인가?`, 2 * k, `$${seg('AG')} : ${seg('GD')} = 2 : 1$이므로 $${seg('AG')} = ${3 * k} \\times \\dfrac{2}{3} = ${2 * k}$ (cm)`, 'cm');
        if (v === 1) return sh(`점 G가 △ABC의 무게중심이고 △ABC의 넓이가 $${6 * k}$ cm²일 때, △GBC의 넓이는 몇 cm²인가?`, 2 * k, `△GBC의 넓이는 △ABC의 넓이의 $\\dfrac{1}{3}$이므로 $${2 * k}$ cm²`, 'cm²');
        return sh(`점 G가 △ABC의 무게중심이고, 중선 AD에 대하여 $${seg('GD')} = ${k}$ cm일 때, $${seg('AD')}$의 길이는 몇 cm인가?`, 3 * k, `$${seg('AG')} = 2${seg('GD')} = ${2 * k}$이므로 $${seg('AD')} = ${3 * k}$ (cm)`, 'cm');
      },
    },
    {
      id: 'm22-6', name: '피타고라스 정리', prereq: [],
      easy(r) { const [a, b, c] = triple(r); return sh(`직각을 낀 두 변의 길이가 각각 $${a}$ cm, $${b}$ cm인 직각삼각형의 빗변의 길이는 몇 cm인가?`, c, `$${a}^2 + ${b}^2 = ${a * a + b * b} = ${c}^2$이므로 $${c}$ cm`, 'cm'); },
      hard(r) {
        const [a, b, c] = triple(r);
        if (r.f() < 0.5) return sh(`빗변의 길이가 $${c}$ cm이고 다른 한 변의 길이가 $${a}$ cm인 직각삼각형의 넓이는 몇 cm²인가?`, (a * b) / 2, `나머지 한 변의 길이는 $\\sqrt{${c}^2 - ${a}^2}$에서 $${b}$ cm이므로 넓이는 $\\dfrac{1}{2} \\times ${a} \\times ${b} = ${(a * b) / 2}$ (cm²)`, 'cm²');
        return sh(`가로의 길이가 $${a}$ cm이고 대각선의 길이가 $${c}$ cm인 직사각형의 둘레의 길이는 몇 cm인가?`, 2 * (a + b), `세로의 길이는 $${b}$ cm이므로 둘레는 $2 \\times (${a} + ${b}) = ${2 * (a + b)}$ (cm)`, 'cm');
      },
    },
    {
      id: 'm22-7', name: '경우의 수', prereq: [],
      easy(r) {
        if (r.f() < 0.6) { const s = r.int(3, 11); return sh(`서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 눈의 수의 합이 $${s}$인 경우의 수를 구하시오.`, 6 - Math.abs(7 - s), `두 눈의 수의 합이 $${s}$인 순서쌍을 모두 세면 $${6 - Math.abs(7 - s)}$가지`, '가지'); }
        const d = r.int(1, 5); return sh(`서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 눈의 수의 차가 $${d}$인 경우의 수를 구하시오.`, 2 * (6 - d), `차가 $${d}$인 순서쌍은 $2 \\times ${6 - d} = ${2 * (6 - d)}$가지`, '가지');
      },
      hard(r) {
        const v = r.int(0, 4), fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
        if (v === 0) { const n = r.int(4, 5); return sh(`${n}명의 학생을 한 줄로 세울 때, 특정한 두 학생이 서로 이웃하도록 세우는 경우의 수를 구하시오.`, 2 * fact(n - 1), `이웃하는 두 학생을 한 묶음으로 보면 $${n - 1}! \\times 2 = ${2 * fact(n - 1)}$`, '가지'); }
        if (v === 1) { const n = r.int(5, 9); return sh(`${n}명의 학생 중에서 회장 1명과 부회장 1명을 뽑는 경우의 수를 구하시오.`, n * (n - 1), `$${n} \\times ${n - 1} = ${n * (n - 1)}$`, '가지'); }
        if (v === 2) { const n = r.int(5, 9); return sh(`${n}명의 학생 중에서 대표 2명을 뽑는 경우의 수를 구하시오.`, (n * (n - 1)) / 2, `$\\dfrac{${n} \\times ${n - 1}}{2} = ${(n * (n - 1)) / 2}$`, '가지'); }
        if (v === 3) { const n = r.int(3, 5); return sh(`$0$부터 $${n}$까지의 숫자가 각각 하나씩 적힌 ${n + 1}장의 카드 중에서 2장을 뽑아 만들 수 있는 두 자리 자연수의 개수를 구하시오.`, n * n, `십의 자리에는 $0$을 제외한 $${n}$가지, 일의 자리에는 남은 $${n}$가지이므로 $${n * n}$개`, '개'); }
        const n = r.int(4, 5); return sh(`${n}명의 학생을 한 줄로 세우는 경우의 수를 구하시오.`, fact(n), `$${Array.from({ length: n }, (_, i) => n - i).join(' \\times ')} = ${fact(n)}$`, '가지');
      },
    },
    {
      id: 'm22-8', name: '확률', prereq: ['m22-7'],
      easy(r) { let a, b; do { a = r.int(2, 6); b = r.int(2, 6); } while (a === b); return sh(`빨간 공 ${a}개와 파란 공 ${b}개가 들어 있는 주머니에서 공 한 개를 꺼낼 때, 빨간 공이 나올 확률을 구하시오.`, sf(a, a + b), `$\\dfrac{${a}}{${a + b}}${gcd(a, a + b) > 1 ? ` = ${tf(a, a + b)}` : ''}$`); },
      hard(r) {
        const v = r.int(0, 2);
        if (v === 0) { const a = r.int(2, 5), b = r.int(2, 5), n = a + b; return sh(`빨간 공 ${a}개와 파란 공 ${b}개가 들어 있는 주머니에서 공을 한 개씩 두 번 꺼낼 때, 두 번 모두 빨간 공이 나올 확률을 구하시오. (단, 꺼낸 공은 다시 넣지 않는다.)`, sf(a * (a - 1), n * (n - 1)), `$\\dfrac{${a}}{${n}} \\times \\dfrac{${a - 1}}{${n - 1}} = ${tf(a * (a - 1), n * (n - 1))}$`); }
        if (v === 1) { const n = r.int(2, 4); return sh(`서로 다른 동전 ${n}개를 동시에 던질 때, 적어도 한 개는 앞면이 나올 확률을 구하시오.`, sf(2 ** n - 1, 2 ** n), `모두 뒷면이 나올 확률이 $\\dfrac{1}{${2 ** n}}$이므로 $1 - \\dfrac{1}{${2 ** n}} = ${tf(2 ** n - 1, 2 ** n)}$`); }
        const s = r.int(9, 11), cnt = { 9: 10, 10: 6, 11: 3 }[s]; return sh(`서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 눈의 수의 합이 $${s}$ 이상일 확률을 구하시오.`, sf(cnt, 36), `합이 $${s}$ 이상인 경우는 $${cnt}$가지이므로 $\\dfrac{${cnt}}{36} = ${tf(cnt, 36)}$`);
      },
    },
  ];

  /* =====================================================================
     중3-1
  ===================================================================== */
  const vform = (a, p, q) => `${a === 1 ? '' : a === -1 ? '-' : a}(x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 ${q > 0 ? '+' : '-'} ${Math.abs(q)}`;
  const m31 = [
    {
      id: 'm31-1', name: '제곱근과 실수', prereq: ['m21-1'],
      easy(r) { const k = r.int(2, 9); return mc(r, `$(-${k})^2$의 제곱근은?`, `$\\pm ${k}$`, [`$${k}$`, `$-${k}$`, `$\\pm ${k * k}$`, `$${k * k}$`, `$-${k * k}$`], `$(-${k})^2 = ${k * k}$이고 $${k * k}$의 제곱근은 $\\pm ${k}$`); },
      hard(r) {
        if (r.f() < 0.5) { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9); return sh(`다음을 계산하시오.<br>$\\sqrt{${a}^2} - \\sqrt{(-${b})^2} + (\\sqrt{${c}})^2$`, a - b + c, `$${a} - ${b} + ${c} = ${a - b + c}$`); }
        let n; do { n = r.int(5, 99); } while (Number.isInteger(Math.sqrt(n)));
        const f = Math.floor(Math.sqrt(n));
        return sh(`$\\sqrt{${n}}$보다 작은 자연수의 개수를 구하시오.`, f, `$${f}^2 = ${f * f} < ${n} < ${(f + 1) ** 2} = ${f + 1}^2$이므로 $${f} < \\sqrt{${n}} < ${f + 1}$, 따라서 $${f}$개`, '개');
      },
    },
    {
      id: 'm31-2', name: '근호를 포함한 식의 계산', prereq: ['m31-1'],
      easy(r) {
        const k = r.int(2, 6), m = r.pick([2, 3, 5, 6, 7]), t = (a) => (a >= 1 ? `$${rt(a, m)}$` : null);
        return mc(r, `다음 수를 $a\\sqrt{b}$ 꼴로 나타내면? (단, $b$는 가장 작은 자연수)<br>$\\sqrt{${k * k * m}}$`, t(k), [t(k * k), t(k + 1), t(k - 1), t(2 * k), t(k + 2)], `$\\sqrt{${k}^2 \\times ${m}} = ${rt(k, m)}$`);
      },
      hard(r) {
        const m = r.pick([2, 3, 5, 6, 7]), a = r.int(1, 5), c = r.int(1, 4), b = c * m, t = (x) => (x >= 1 ? `$${rt(x, m)}$` : null);
        return mc(r, `다음 식을 간단히 하면?<br>$${rt(a, m)} + \\dfrac{${b}}{\\sqrt{${m}}}$`, t(a + c), [t(a + b), t(a + c + 1), t(a + c - 1), t(a + b + 1), t(a + c + 2), t(a * c + 5)],
          `$\\dfrac{${b}}{\\sqrt{${m}}} = \\dfrac{${b}\\sqrt{${m}}}{${m}} = ${rt(c, m)}$이므로 $${rt(a, m)} + ${rt(c, m)} = ${rt(a + c, m)}$`);
      },
    },
    {
      id: 'm31-3', name: '다항식의 곱셈', prereq: ['m21-3'],
      easy(r) {
        const a = r.nz(-7, 7), b = r.nz(-7, 7), q = (B, C) => `$${quad(1, B, C)}$`;
        return mc(r, `다음 식을 전개하면?<br>$${fac(a)}${fac(b)}$`, q(a + b, a * b), [q(a + b, -a * b), q(a * b, a + b), q(-(a + b), a * b), q(a - b, -a * b), q(a + b, a * b + 1), q(a + b + 1, a * b), q(b - a, a * b)], `$x^2 + (${a} ${b > 0 ? '+' : '-'} ${Math.abs(b)})x + ${par(a)} \\times ${par(b)} = ${quad(1, a + b, a * b)}$`);
      },
      hard(r) {
        if (r.f() < 0.5) { let x, y; do { x = r.nz(-5, 6); y = r.nz(-5, 6); } while (x + y === 0); const s = x + y, p = x * y; return sh(`$x + y = ${s}$, $xy = ${p}$일 때, $x^2 + y^2$의 값을 구하시오.`, s * s - 2 * p, `$x^2 + y^2 = (x + y)^2 - 2xy = ${s * s} - ${par(2 * p)} = ${s * s - 2 * p}$`); }
        const a = r.int(2, 3), b = r.nz(-4, 4), d = r.int(1, 5); let c; do { c = r.int(1, 3); } while (c === a);
        const q = (A, B, C) => `$${quad(A, B, C)}$`, A = a * a - c * c;
        return mc(r, `다음 식을 전개하여 간단히 하면?<br>$(${lin(a, b)})^2 - (${lin(c, d)})(${lin(c, -d)})$`, q(A, 2 * a * b, b * b + d * d),
          [q(A, 2 * a * b, b * b - d * d), q(A, a * b, b * b + d * d), q(a * a + c * c, 2 * a * b, b * b + d * d), q(A, -2 * a * b, b * b + d * d), q(A, 2 * a * b, b * b), q(A, 0, b * b + d * d)],
          `$(${quad(a * a, 2 * a * b, b * b)}) - (${quad(c * c, 0, -d * d)}) = ${quad(A, 2 * a * b, b * b + d * d)}$`);
      },
    },
    {
      id: 'm31-4', name: '인수분해', prereq: ['m31-3'],
      easy(r) {
        let a, b; do { a = r.nz(-7, 7); b = r.nz(-7, 7); } while (a === b || a === -b);
        const key = (p, q) => [p, q].sort((x, y) => x - y).join(','), seen = new Set([key(a, b)]), w = [];
        for (const [p, q] of [[-a, -b], [-a, b], [a, -b], [a * b, 1], [a + 1, b - 1], [a - 1, b + 1], [-a * b, -1]]) {
          if (p === 0 || q === 0 || seen.has(key(p, q))) continue;
          if (p + q === a + b && p * q === a * b) continue;
          seen.add(key(p, q)); w.push(`$${fac(p)}${fac(q)}$`);
        }
        return mc(r, `다음 식을 인수분해하면?<br>$${quad(1, a + b, a * b)}$`, `$${fac(a)}${fac(b)}$`, w, `합이 $${a + b}$, 곱이 $${a * b}$인 두 수는 $${a}$, $${b}$이므로 $${fac(a)}${fac(b)}$`);
      },
      hard(r) {
        let p, b, d; do { p = r.pick([2, 3]); b = r.nz(-5, 5); d = r.nz(-5, 5); } while (gcd(p, b) !== 1 || b === d);
        const f = (B, D) => `$(${lin(p, B)})${fac(D)}$`, B0 = p * d + b, C0 = b * d, w = [];
        for (const [B, D] of [[d, b], [-b, -d], [-b, d], [b, -d], [-d, -b], [d, -b]]) { if (p * D + B === B0 && B * D === C0) continue; w.push(f(B, D)); }
        return mc(r, `다음 식을 인수분해하면?<br>$${quad(p, B0, C0)}$`, f(b, d), w, `$(${lin(p, b)})${fac(d)}$의 전개식이 $${quad(p, B0, C0)}$`);
      },
    },
    {
      id: 'm31-5', name: '이차방정식의 풀이', prereq: ['m31-4', 'm31-2'],
      easy(r) {
        let p, q; do { p = r.int(-6, 7); q = r.int(-6, 7); } while (p === q);
        return sh(`이차방정식 $${quad(1, -(p + q), p * q)} = 0$의 두 근 중 큰 근을 구하시오.`, Math.max(p, q), `$${p === 0 ? 'x' : fac(-p)}${q === 0 ? 'x' : fac(-q)} = 0$이므로 $x = ${Math.min(p, q)}$ 또는 $x = ${Math.max(p, q)}$`);
      },
      hard(r) {
        const h = r.nz(-4, 4), k = r.pick([2, 3, 5, 6, 7]), s = (H, K) => `$x = ${H} \\pm ${K}$`;
        return mc(r, `이차방정식 $${quad(1, -2 * h, h * h - k)} = 0$의 해는?`, s(h, `\\sqrt{${k}}`),
          [s(-h, `\\sqrt{${k}}`), s(2 * h, `\\sqrt{${k}}`), s(h, `2\\sqrt{${k}}`), s(-h, `2\\sqrt{${k}}`), s(h, `\\sqrt{${2 * k}}`), s(-2 * h, `\\sqrt{${k}}`)],
          `$(x ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2 = ${k}$이므로 $x = ${h} \\pm \\sqrt{${k}}$`);
      },
    },
    {
      id: 'm31-6', name: '이차방정식의 활용', prereq: ['m31-5'],
      easy(r) { const n = r.int(3, 15); return sh(`연속하는 두 자연수의 곱이 $${n * (n + 1)}$일 때, 두 수 중 작은 수를 구하시오.`, n, `작은 수를 $x$라 하면 $x(x + 1) = ${n * (n + 1)}$, $(x - ${n})(x + ${n + 1}) = 0$이고 $x$는 자연수이므로 $x = ${n}$`); },
      hard(r) { const w = r.int(3, 10), d = r.int(1, 6); return sh(`가로의 길이가 세로의 길이보다 $${d}$ cm 더 긴 직사각형의 넓이가 $${w * (w + d)}$ cm²일 때, 세로의 길이는 몇 cm인가?`, w, `세로를 $x$ cm라 하면 $x(x + ${d}) = ${w * (w + d)}$, $(x - ${w})(x + ${w + d}) = 0$이고 $x > 0$이므로 $x = ${w}$`, 'cm'); },
    },
    {
      id: 'm31-7', name: '이차함수의 그래프', prereq: ['m21-7'],
      easy(r) {
        const a = r.nz(-3, 3), p = r.nz(-5, 5), q = r.nz(-6, 6);
        return mc(r, `이차함수 $y = ${vform(a, p, q)}$의 그래프의 꼭짓점의 좌표는?`, pt(p, q), [pt(-p, q), pt(p, -q), pt(-p, -q), pt(q, p), pt(-q, p), pt(q, -p)], `$y = a(x - p)^2 + q$의 꼭짓점은 $(p,\\ q)$이므로 $(${p},\\ ${q})$`);
      },
      hard(r) {
        const a = r.pick([1, 2, -1, -2, 3]), p = r.nz(-4, 4), q = r.int(-6, 6), c = a * p * p + q;
        return mc(r, `이차함수 $y = ${quad(a, -2 * a * p, c)}$의 그래프의 꼭짓점의 좌표는?`, pt(p, q), [pt(-p, q), pt(p, c), pt(-p, c), pt(p, -q), pt(p, q + 1), pt(-p, -q), pt(2 * p, q)],
          `$y = ${vform(a, p, q || 0).replace(/ [+-] 0$/, '')}$로 고치면 꼭짓점은 $(${p},\\ ${q})$`);
      },
    },
    {
      id: 'm31-8', name: '이차함수의 식 구하기', prereq: ['m31-7'],
      easy(r) { const m = r.sign() * r.int(2, 3), a = r.nz(-4, 4); return sh(`이차함수 $y = ax^2$의 그래프가 점 ${pt(m, a * m * m)}${josa(a * m * m, '을', '를')} 지날 때, 상수 $a$의 값을 구하시오.`, a, `$${a * m * m} = a \\times (${m})^2$이므로 $a = ${a}$`); },
      hard(r) {
        const p = r.nz(-4, 4), q = r.int(-5, 5), a = r.nz(-3, 3), dx = r.sign() * r.int(1, 2);
        return sh(`꼭짓점의 좌표가 ${pt(p, q)}이고 점 ${pt(p + dx, a * dx * dx + q)}${josa(a * dx * dx + q, '을', '를')} 지나는 포물선을 그래프로 하는 이차함수의 식에서 $x^2$의 계수를 구하시오.`, a,
          `$y = a(x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 ${q === 0 ? '' : (q > 0 ? '+ ' : '- ') + Math.abs(q)}$에 $x = ${p + dx}$, $y = ${a * dx * dx + q}$의 값을 대입하면 $a = ${a}$`);
      },
    },
  ];

  /* =====================================================================
     중3-2
  ===================================================================== */
  const TRIG = [
    ['\\sin 30^\\circ + \\cos 60^\\circ', '1'], ['\\tan 45^\\circ \\times \\sin 60^\\circ', '\\dfrac{\\sqrt{3}}{2}'], ['\\sin 60^\\circ \\times \\cos 30^\\circ', '\\dfrac{3}{4}'],
    ['\\tan 60^\\circ \\times \\tan 30^\\circ', '1'], ['\\sin 45^\\circ \\times \\cos 45^\\circ', '\\dfrac{1}{2}'], ['\\cos 30^\\circ \\times \\tan 30^\\circ', '\\dfrac{1}{2}'],
    ['\\sin 30^\\circ \\times \\tan 60^\\circ', '\\dfrac{\\sqrt{3}}{2}'], ['\\cos 60^\\circ \\times \\sin 30^\\circ', '\\dfrac{1}{4}'], ['\\tan 45^\\circ + \\cos 60^\\circ', '\\dfrac{3}{2}'],
  ];
  const TRIGV = ['1', '\\dfrac{1}{2}', '\\dfrac{\\sqrt{3}}{2}', '\\dfrac{3}{4}', '\\dfrac{1}{4}', '\\sqrt{3}', '\\dfrac{\\sqrt{2}}{2}', '\\dfrac{3}{2}'];
  const VAR = [[[-2, -1, 0, 1, 2], 2], [[-3, -1, 0, 1, 3], 4], [[-4, -2, 0, 2, 4], 8], [[-3, -2, 0, 1, 4], 6], [[-4, -1, 0, 2, 3], 6], [[-6, -2, 0, 2, 6], 16], [[-5, 0, 0, 0, 5], 10], [[-1, -1, -1, -1, 4], 4]];
  const POS = ['키와 발 길이', '여름철 최고 기온과 아이스크림 판매량', '자동차의 주행 거리와 연료 사용량', '도시의 인구수와 쓰레기 배출량'];
  const NEG = ['산의 높이와 그 지점의 기온', '물건의 가격과 판매량', '겨울철 기온과 난방비'];
  const NON = ['키와 수학 성적', '시력과 몸무게', '머리카락 길이와 달리기 기록', '신발 크기와 국어 성적'];
  const m32 = [
    {
      id: 'm32-1', name: '삼각비', prereq: ['m22-6', 'm22-4'],
      easy(r) {
        const t = r.pick(TRI), [a, b, c] = r.f() < 0.5 ? t : [t[1], t[0], t[2]], which = r.int(0, 2);
        const all = [[a, c], [b, c], [a, b], [b, a], [c, a], [c, b]].map(([n, d]) => `$\\dfrac{${n}}{${d}}$`);
        const nm = ['\\sin A', '\\cos A', '\\tan A'][which];
        return mc(r, `$\\angle \\mathrm{C} = 90^\\circ$인 직각삼각형 ABC에서 $${seg('AB')} = ${c}$, $${seg('BC')} = ${a}$, $${seg('CA')} = ${b}$일 때, $${nm}$의 값은?`, all[which], all.filter((_, i) => i !== which),
          `$${nm} = ${['\\dfrac{\\overline{\\mathrm{BC}}}{\\overline{\\mathrm{AB}}}', '\\dfrac{\\overline{\\mathrm{CA}}}{\\overline{\\mathrm{AB}}}', '\\dfrac{\\overline{\\mathrm{BC}}}{\\overline{\\mathrm{CA}}}'][which]}$`);
      },
      hard(r) { const [e, v] = r.pick(TRIG); return mc(r, `$${e}$의 값은?`, `$${v}$`, TRIGV.map((x) => `$${x}$`), '$30^\\circ$, $45^\\circ$, $60^\\circ$의 삼각비의 값을 대입하여 계산한다.'); },
    },
    {
      id: 'm32-2', name: '삼각비의 활용', prereq: ['m32-1'],
      easy(r) {
        const c = 2 * r.int(3, 12);
        if (r.f() < 0.5) return sh(`$\\angle \\mathrm{B} = 90^\\circ$인 직각삼각형 ABC에서 $${seg('AC')} = ${c}$, $\\angle \\mathrm{A} = 30^\\circ$일 때, $${seg('BC')}$의 길이를 구하시오.`, c / 2, `$${seg('BC')} = ${c} \\times \\sin 30^\\circ = ${c / 2}$`);
        return sh(`$\\angle \\mathrm{B} = 90^\\circ$인 직각삼각형 ABC에서 $${seg('AC')} = ${c}$, $\\angle \\mathrm{A} = 60^\\circ$일 때, $${seg('AB')}$의 길이를 구하시오.`, c / 2, `$${seg('AB')} = ${c} \\times \\cos 60^\\circ = ${c / 2}$`);
      },
      hard(r) {
        const a = r.pick([4, 6, 8, 10, 12]), b = r.pick([4, 6, 8, 10]), th = r.pick([30, 60, 45, 120, 150, 135]), k = (a * b) / 4;
        const f = (n, m) => `$${m === 1 ? n : rt(n, m)}$`, m = { 30: 1, 150: 1, 60: 3, 120: 3, 45: 2, 135: 2 }[th];
        const sv = { 1: '\\dfrac{1}{2}', 2: '\\dfrac{\\sqrt{2}}{2}', 3: '\\dfrac{\\sqrt{3}}{2}' }[m];
        return mc(r, `두 변의 길이가 $${a}$, $${b}$이고 그 끼인각의 크기가 $${th}^\\circ$인 삼각형의 넓이는?`, f(k, m), [f(k, 1), f(k, 2), f(k, 3), f(2 * k, 1), f(2 * k, 2), f(2 * k, 3)],
          `$\\dfrac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${th > 90 ? `(180^\\circ - ${th}^\\circ)` : `${th}^\\circ`} = ${a * b / 2} \\times ${sv} = ${m === 1 ? k : rt(k, m)}$`);
      },
    },
    {
      id: 'm32-3', name: '원과 직선', prereq: ['m22-6', 'm12-5'],
      easy(r) { const [d, h, rad] = triple(r); return sh(`반지름의 길이가 $${rad}$ cm인 원에서 원의 중심으로부터 $${d}$ cm 떨어진 현의 길이는 몇 cm인가?`, 2 * h, `현의 길이의 절반은 $\\sqrt{${rad}^2 - ${d}^2} = ${h}$이므로 현의 길이는 $${2 * h}$ cm`, 'cm'); },
      hard(r) {
        if (r.f() < 0.5) { const [rad, b, c] = triple(r); return sh(`원 O 밖의 한 점 P에서 원 O에 그은 접선의 접점을 A라 하자. 원 O의 반지름의 길이가 $${rad}$ cm이고 $${seg('PO')} = ${c}$ cm일 때, $${seg('PA')}$의 길이는 몇 cm인가?`, b, `$\\angle \\mathrm{PAO} = 90^\\circ$이므로 $${seg('PA')} = \\sqrt{${c}^2 - ${rad}^2} = ${b}$ (cm)`, 'cm'); }
        const t = r.int(30, 110); return sh(`원 O 밖의 한 점 P에서 원 O에 그은 두 접선의 접점을 A, B라 하자. $\\angle \\mathrm{APB} = ${t}^\\circ$일 때, $\\angle \\mathrm{AOB}$의 크기는 몇 도인가?`, 180 - t, `사각형 PAOB에서 $\\angle \\mathrm{PAO} = \\angle \\mathrm{PBO} = 90^\\circ$이므로 $\\angle \\mathrm{AOB} = 180^\\circ - ${t}^\\circ = ${180 - t}^\\circ$`, '°');
      },
    },
    {
      id: 'm32-4', name: '원주각', prereq: ['m12-5', 'm22-2'],
      easy(r) {
        if (r.f() < 0.5) { const a = 2 * r.int(20, 80); return sh(`한 호에 대한 중심각의 크기가 $${a}^\\circ$일 때, 그 호에 대한 원주각의 크기는 몇 도인가?`, a / 2, `원주각의 크기는 중심각의 크기의 $\\dfrac{1}{2}$이므로 $${a / 2}^\\circ$`, '°'); }
        const b = r.int(20, 85); return sh(`한 호에 대한 원주각의 크기가 $${b}^\\circ$일 때, 그 호에 대한 중심각의 크기는 몇 도인가?`, 2 * b, `중심각의 크기는 원주각의 크기의 2배이므로 $${2 * b}^\\circ$`, '°');
      },
      hard(r) {
        const v = r.int(0, 2);
        if (v === 0) { let a; do { a = r.int(60, 130); } while (a === 90); return sh(`원에 내접하는 사각형 ABCD에서 $\\angle \\mathrm{A} = ${a}^\\circ$일 때, $\\angle \\mathrm{C}$의 크기는 몇 도인가?`, 180 - a, `원에 내접하는 사각형의 대각의 크기의 합은 $180^\\circ$이므로 $${180 - a}^\\circ$`, '°'); }
        if (v === 1) { const a = r.int(20, 70); return sh(`선분 AB가 원의 지름이고 점 C가 원 위의 점일 때, $\\angle \\mathrm{CAB} = ${a}^\\circ$이면 $\\angle \\mathrm{ABC}$의 크기는 몇 도인가?`, 90 - a, `반원에 대한 원주각 $\\angle \\mathrm{ACB} = 90^\\circ$이므로 $90^\\circ - ${a}^\\circ = ${90 - a}^\\circ$`, '°'); }
        const a = r.int(30, 80); return sh(`원 위의 점 A에서 그은 접선과 현 AB가 이루는 각의 크기가 $${a}^\\circ$일 때, 그 각의 내부에 있는 호 AB에 대한 원주각의 크기는 몇 도인가?`, a, `접선과 현이 이루는 각의 크기는 그 각의 내부에 있는 호에 대한 원주각의 크기와 같으므로 $${a}^\\circ$`, '°');
      },
    },
    {
      id: 'm32-5', name: '산포도 (분산과 표준편차)', prereq: ['m12-8'],
      easy(r) {
        const d = [0, 0, 0, 0].map(() => r.int(-5, 5)), x = -d.reduce((a, b) => a + b, 0);
        return sh(`어떤 자료의 편차가 차례로 $${d[0]},\\ \\ ${d[1]},\\ \\ x,\\ \\ ${d[2]},\\ \\ ${d[3]}$일 때, $x$의 값을 구하시오.`, x, `편차의 합은 항상 $0$이므로 $x = ${x}$`);
      },
      hard(r) {
        const [dev, v] = r.pick(VAR), m = r.int(6, 20), data = r.shuffle(dev.map((d) => m + d)), sq = Number.isInteger(Math.sqrt(v));
        const ss = dev.map((d) => d * d).join(' + ');
        if (sq && r.f() < 0.6) return sh(`다음 자료의 표준편차를 구하시오.<br>$${data.join(',\\ \\ ')}$`, Math.sqrt(v), `평균이 $${m}$이므로 분산은 $\\dfrac{${ss}}{5} = ${v}$, 표준편차는 $\\sqrt{${v}} = ${Math.sqrt(v)}$`);
        return sh(`다음 자료의 분산을 구하시오.<br>$${data.join(',\\ \\ ')}$`, v, `평균이 $${m}$이므로 분산은 $\\dfrac{${ss}}{5} = ${v}$`);
      },
    },
    {
      id: 'm32-6', name: '상자그림과 상관관계', prereq: ['m12-8'],
      easy(r) {
        if (r.f() < 0.5) return mc(r, '상자그림에서 직접 알 수 없는 것은?', '평균', ['최솟값', '최댓값', '중앙값', '제1사분위수'], '상자그림은 최솟값, 제1사분위수, 중앙값, 제3사분위수, 최댓값을 나타낸다.');
        return mc(r, '상자그림에서 상자 부분(제1사분위수부터 제3사분위수까지)에는 전체 자료의 약 몇 %가 포함되는가?', '약 50 %', ['약 25 %', '약 75 %', '약 100 %'], '제1사분위수와 제3사분위수 사이에는 전체 자료의 약 절반이 들어 있다.');
      },
      hard(r) {
        const v = r.int(0, 2), P = r.shuffle(POS), N = r.shuffle(NEG), Z = r.shuffle(NON);
        if (v === 0) return mc(r, '다음 중 두 변량 사이에 대체로 양의 상관관계가 있는 것은?', P[0], [N[0], N[1], Z[0], Z[1]], '한 변량이 커질 때 다른 변량도 대체로 커지는 관계를 찾는다.');
        if (v === 1) return mc(r, '다음 중 두 변량 사이에 대체로 음의 상관관계가 있는 것은?', N[0], [P[0], P[1], Z[0], Z[1]], '한 변량이 커질 때 다른 변량은 대체로 작아지는 관계를 찾는다.');
        return mc(r, '다음 중 두 변량 사이에 상관관계가 없다고 볼 수 있는 것은?', Z[0], [P[0], P[1], N[0], N[1]], '한 변량의 변화가 다른 변량의 변화와 관련이 없는 것을 찾는다.');
      },
    },
  ];

  const COURSES = [
    { school: 'mid', id: 'm11', name: '중1-1', title: '중학교 1학년 1학기', area: '수와 연산 · 문자와 식 · 좌표평면과 그래프', concepts: m11 },
    { school: 'mid', id: 'm12', name: '중1-2', title: '중학교 1학년 2학기', area: '기본 도형 · 평면도형 · 입체도형 · 통계', concepts: m12 },
    { school: 'mid', id: 'm21', name: '중2-1', title: '중학교 2학년 1학기', area: '유리수와 순환소수 · 식의 계산 · 부등식 · 연립방정식 · 일차함수', concepts: m21 },
    { school: 'mid', id: 'm22', name: '중2-2', title: '중학교 2학년 2학기', area: '삼각형과 사각형 · 닮음 · 피타고라스 정리 · 확률', concepts: m22 },
    { school: 'mid', id: 'm31', name: '중3-1', title: '중학교 3학년 1학기', area: '실수 · 인수분해 · 이차방정식 · 이차함수', concepts: m31 },
    { school: 'mid', id: 'm32', name: '중3-2', title: '중학교 3학년 2학기', area: '삼각비 · 원의 성질 · 통계', concepts: m32 },
  ];
  const INDEX = {};
  const index = (list) => list.forEach((c) => c.concepts.forEach((k) => { INDEX[k.id] = Object.assign(k, { course: c }); }));
  index(COURSES);
  /** 다른 파일에서 과정을 추가할 때 사용 (앞쪽에 삽입) */
  const register = (list) => { COURSES.unshift(...list); index(list); };
  const helpers = { mc, mcNum, sh, gcd, lcm, red, tf, sf, josa, won, HAN, poly, lin, par };

  const key = (it) => it.q + '|' + (it.choices ? it.choices.slice().sort().join('|') : '');
  /** 같은 문제가 반복되지 않게 생성 */
  function generate(concept, level, r, avoid) {
    let item;
    for (let i = 0; i < 12; i++) { item = concept[level](r); if (!avoid || !avoid.has(key(item))) break; }
    if (avoid) avoid.add(key(item));
    item.cid = concept.id; item.level = level;
    return item;
  }

  root.MathBank = { COURSES, INDEX, makeRng, generate, isCorrect, parseNum, register, helpers };
})(typeof window !== 'undefined' ? window : globalThis);
