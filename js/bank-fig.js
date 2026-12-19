/* 그림이 들어가는 문제. 기존 개념에 그림 문제를 섞어 넣고(확률), 그래프 개념 2개를 추가합니다.
   fig.js, bank.js, bank-elem.js 다음에 불러옵니다. */
(function (root) {
  'use strict';
  const B = root.MathBank, F = root.MathFig;
  const { mc, mcNum, sh, sf, tf, lin, josa } = B.helpers;
  const pt = (x, y) => `$(${x},\\ ${y})$`;
  const seg = (s) => `\\overline{\\mathrm{${s}}}`;
  const withFig = (item, fig) => { item.fig = fig; return item; };
  /** 기존 생성기에 그림 문제를 prob 확률로 섞음 */
  const V = (id, lv, prob, fn) => { const k = B.INDEX[id], old = k[lv]; k[lv] = (r) => (r.f() < prob ? fn(r) : old(r)); };
  const kpi = (v) => (v === 1 ? '\\pi' : `${v}\\pi`);
  const piFmt = (unit) => (v) => `$${kpi(v)}$ ${unit}`;
  const TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]];
  const SECT = [[6, 30], [6, 60], [6, 120], [9, 40], [9, 80], [9, 120], [12, 30], [12, 45], [12, 60], [12, 150], [10, 36], [10, 72], [8, 45], [8, 90], [8, 135], [4, 90], [4, 45]];
  const not90 = (r, lo, hi) => { let a; do { a = r.int(lo, hi); } while (Math.abs(a - 90) < 4); return a; };

  /* =============================== 중학 =============================== */
  V('m12-1', 'easy', 0.6, (r) => {
    const a = not90(r, 40, 140), left = r.f() < 0.5;
    return withFig(sh('그림과 같이 두 직선이 한 점에서 만날 때, $\\angle x$의 크기는 몇 도인가?', left ? a : 180 - a, left ? `맞꼭지각의 크기는 서로 같으므로 $\\angle x = ${a}^\\circ$` : `이웃한 두 각의 크기의 합은 $180^\\circ$이므로 $\\angle x = ${180 - a}^\\circ$`, '°'), F.cross(a, `${a}°`, left ? 'left' : 'top'));
  });
  V('m12-1', 'hard', 0.7, (r) => {
    const a = not90(r, 50, 130), k = r.pick(['ur', 'll', 'lr', 'ul']), shown = k === 'ur' || k === 'll' ? a : 180 - a;
    const why = { ur: '동위각의 크기는 같으므로', ll: '엇각의 크기는 같으므로', lr: `동측내각의 크기의 합은 $180^\\circ$이므로 $180^\\circ - ${shown}^\\circ$에서`, ul: `$${shown}^\\circ$인 각과 이웃한 각이 $\\angle x$의 동위각이므로 $180^\\circ - ${shown}^\\circ$에서` }[k];
    return withFig(sh('그림에서 $l \\parallel m$일 때, $\\angle x$의 크기는 몇 도인가?', a, `${why} $\\angle x = ${a}^\\circ$`, '°'), F.parallel(a, k, `${shown}°`));
  });
  V('m12-4', 'easy', 0.5, (r) => {
    let a, c; do { a = r.int(35, 70); c = r.int(40, 75); } while (180 - a - c < 35);
    return withFig(sh('그림의 삼각형에서 $\\angle x$의 크기는 몇 도인가?', a + c, `삼각형의 한 외각의 크기는 그와 이웃하지 않는 두 내각의 크기의 합과 같으므로 $${a}^\\circ + ${c}^\\circ = ${a + c}^\\circ$`, '°'), F.tri(a, 180 - a - c, { lab: { A: `${a}°`, C: `${c}°` }, ext: 'x' }));
  });
  V('m12-5', 'easy', 1, (r) => {
    const [rad, th] = r.pick(SECT), k = (rad * th) / 180, S = (rad * rad * th) / 360;
    return withFig(mcNum(r, '그림과 같은 부채꼴의 호의 길이는?', k, [2 * k, k / 2, S, k + 1, k * 3], piFmt('cm'), `$2\\pi \\times ${rad} \\times \\dfrac{${th}}{360} = ${kpi(k)}$ (cm)`), F.sector(th, `${rad} cm`, `${th}°`));
  });
  V('m12-5', 'hard', 1, (r) => {
    const [rad, th] = r.pick(SECT), k = (rad * th) / 180, S = (rad * rad * th) / 360;
    return withFig(mcNum(r, '그림과 같은 부채꼴의 넓이는?', S, [k, 2 * S, S / 2, S + k, rad * rad], piFmt('cm²'), `$\\pi \\times ${rad}^2 \\times \\dfrac{${th}}{360} = ${kpi(S)}$ (cm²)`), F.sector(th, `${rad} cm`, `${th}°`));
  });
  V('m12-7', 'easy', 1, (r) => {
    const rad = r.int(2, 6), h = r.int(3, 10), Vv = rad * rad * h;
    return withFig(mcNum(r, '그림과 같은 원기둥의 부피는?', Vv, [2 * rad * h, rad * h, 2 * Vv, Vv / 3, rad * rad + h], piFmt('cm³'), `$\\pi \\times ${rad}^2 \\times ${h} = ${Vv}\\pi$ (cm³)`), F.cylinder(`${rad} cm`, `${h} cm`));
  });
  V('m12-7', 'hard', 0.5, (r) => {
    const rad = r.pick([3, 6]), h = r.int(4, 10), Vv = (rad * rad * h) / 3;
    return withFig(mcNum(r, '그림과 같은 원뿔의 부피는?', Vv, [3 * Vv, 2 * Vv, rad * h, Vv / 2], piFmt('cm³'), `$\\dfrac{1}{3} \\times \\pi \\times ${rad}^2 \\times ${h} = ${Vv}\\pi$ (cm³)`), F.cone(`${rad} cm`, `${h} cm`));
  });
  V('m12-9', 'easy', 0.5, (r) => {
    const s = r.pick([40, 50]), fr = [0, 0, 0, 0, 0].map(() => r.int(2, 9)), mx = r.int(0, 4); fr[mx] = 10 + r.int(0, 2);
    return withFig(sh('그림은 어느 반 학생들의 수학 점수를 조사하여 나타낸 히스토그램이다. 도수가 가장 큰 계급의 도수를 구하시오.', fr[mx], `막대가 가장 높은 계급은 ${s + mx * 10}점 이상 ${s + mx * 10 + 10}점 미만이고 도수는 $${fr[mx]}$`, '명'), F.hist([0, 1, 2, 3, 4, 5].map((i) => s + i * 10), fr, '(점)', '(명)'));
  });
  V('m12-9', 'hard', 0.5, (r) => {
    const s = r.pick([40, 50]), fr = [0, 0, 0, 0, 0].map(() => r.int(2, 11)), fig = F.hist([0, 1, 2, 3, 4, 5].map((i) => s + i * 10), fr, '(점)', '(명)'), tot = fr.reduce((a, b) => a + b, 0);
    if (r.f() < 0.5) return withFig(sh('그림은 어느 반 학생들의 수학 점수를 조사하여 나타낸 히스토그램이다. 이 반의 전체 학생 수를 구하시오.', tot, `$${fr.join(' + ')} = ${tot}$`, '명'), fig);
    const k = r.int(2, 3), sum = fr.slice(k).reduce((a, b) => a + b, 0);
    return withFig(sh(`그림은 어느 반 학생들의 수학 점수를 조사하여 나타낸 히스토그램이다. 점수가 ${s + k * 10}점 이상인 학생은 모두 몇 명인가?`, sum, `$${fr.slice(k).join(' + ')} = ${sum}$`, '명'), fig);
  });
  V('m11-8', 'easy', 0.5, (r) => {
    let a, b; do { a = r.nz(-4, 4); b = r.nz(-4, 4); } while (a === b || a === -b);
    return withFig(mc(r, '좌표평면 위의 점 A의 좌표는?', pt(a, b), [pt(b, a), pt(-a, b), pt(a, -b), pt(-a, -b), pt(b, -a), pt(-b, a)], `점 A에서 $x$축, $y$축에 내린 수선이 만나는 수가 각각 $${a}$, $${b}$이므로 $(${a},\\ ${b})$`), F.coord({ R: 5, points: [{ x: a, y: b, n: 'A' }] }));
  });
  V('m11-8', 'hard', 1, (r) => {
    let x1, x2, p, h; do { x1 = r.int(-5, -1); x2 = r.int(1, 5); p = r.int(-4, 4); h = r.nz(-5, 5); } while (((x2 - x1) * Math.abs(h)) % 2 !== 0 || Math.abs(h) < 2);
    const S = ((x2 - x1) * Math.abs(h)) / 2, dy = h > 0 ? 21 : -12;
    return withFig(sh('좌표평면 위의 세 점 A, B, C를 꼭짓점으로 하는 삼각형 ABC의 넓이를 구하시오.', S, `A$(${x1},\\ 0)$, B$(${x2},\\ 0)$, C$(${p},\\ ${h})$이므로 밑변 AB의 길이는 $${x2 - x1}$, 높이는 $${Math.abs(h)}$이고 넓이는 $\\dfrac{1}{2} \\times ${x2 - x1} \\times ${Math.abs(h)} = ${S}$`),
      F.coord({ R: 5, poly: [[x1, 0], [x2, 0], [p, h]], points: [{ x: x1, y: 0, n: 'A', dx: -8, dy }, { x: x2, y: 0, n: 'B', dx: 8, dy }, { x: p, y: h, n: 'C', dx: 10, dy: h > 0 ? -9 : 10 }] }));
  });
  V('m21-7', 'easy', 0.5, (r) => {
    let dy, dx, x1, y1; do { [dy, dx] = r.pick([[1, 1], [2, 1], [1, 2], [-1, 1], [-2, 1], [-1, 2], [3, 2], [-3, 2], [3, 1], [-3, 1], [2, 3], [-2, 3]]); x1 = r.int(-4, 1); y1 = r.int(-4, 4); } while (Math.abs(x1 + dx) > 4 || Math.abs(y1 + dy) > 4);
    return withFig(sh('그림은 어떤 일차함수의 그래프이다. 이 그래프의 기울기를 구하시오. (그래프는 표시된 두 점을 지난다.)', sf(dy, dx), `두 점 $(${x1},\\ ${y1})$, $(${x1 + dx},\\ ${y1 + dy})$의 좌표에서 $x$의 값이 $${dx}$만큼 증가할 때 $y$의 값은 $${dy}$만큼 ${dy > 0 ? '증가' : '변화'}하므로 기울기는 $${tf(dy, dx)}$`),
      F.coord({ R: 5, line: { m: dy / dx, b: y1 - (dy / dx) * x1 }, points: [{ x: x1, y: y1 }, { x: x1 + dx, y: y1 + dy }] }));
  });
  V('m21-7', 'hard', 0.5, (r) => {
    let m, b; do { m = r.pick([1, 2, -1, -2, 3, -3]); b = r.nz(-3, 3); } while (Math.abs(m + b) > 4 || m === b);
    const e = (M, Bc) => `$y = ${lin(M, Bc)}$`;
    return withFig(mc(r, '그림의 직선을 그래프로 하는 일차함수의 식은? (직선은 표시된 두 점을 지난다.)', e(m, b), [e(-m, b), e(m, -b), e(-m, -b), e(b, m), e(m, b + 1), e(m + 1, b)], `$y$절편은 $${b}$이고, $x$의 값이 1만큼 증가할 때 $y$의 값이 $${m}$만큼 변하므로 기울기는 $${m}$`),
      F.coord({ R: 5, line: { m, b }, points: [{ x: 0, y: b }, { x: 1, y: m + b }] }));
  });
  const vform = (a, p, q) => `${a === 1 ? '' : a === -1 ? '-' : a}(x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 ${q > 0 ? '+' : '-'} ${Math.abs(q)}`;
  V('m31-7', 'hard', 0.5, (r) => {
    let a, p, q; do { a = r.pick([1, -1, 2, -2]); p = r.nz(-3, 3); q = r.nz(-3, 3); } while (Math.abs(a + q) > 4 || (a > 0 && q > 2) || (a < 0 && q < -2));
    const e = (A, P, Q) => `$y = ${vform(A, P, Q)}$`;
    return withFig(mc(r, '그림의 포물선을 그래프로 하는 이차함수의 식은? (포물선은 표시된 꼭짓점과 다른 한 점을 지난다.)', e(a, p, q), [e(a, -p, q), e(-a, p, q), e(a, p, -q), e(-a, -p, q), e(a, -p, -q), e(a * 2 > 2 || a * 2 < -2 ? a / 2 : a * 2, p, q)], `꼭짓점이 $(${p},\\ ${q})$이므로 $y = a(x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 ${q > 0 ? '+' : '-'} ${Math.abs(q)}$ 꼴이고, 점 $(${p + 1},\\ ${a + q})$의 좌표를 대입하면 $a = ${a}$`),
      F.coord({ R: 5, parab: { a, p, q }, points: [{ x: p, y: q }, { x: p + 1, y: a + q }] }));
  });
  V('m22-1', 'easy', 0.7, (r) => { const a = 2 * r.int(15, 55), b = (180 - a) / 2; return withFig(sh('그림과 같이 두 변의 길이가 같은 이등변삼각형에서 $\\angle x$의 크기는 몇 도인가?', b, `두 밑각의 크기는 같으므로 $(180^\\circ - ${a}^\\circ) \\div 2 = ${b}^\\circ$`, '°'), F.tri(b, b, { lab: { C: `${a}°`, A: 'x' }, eq: true })); });
  V('m22-1', 'hard', 0.5, (r) => { const b = r.int(35, 75); return withFig(sh('그림과 같이 두 변의 길이가 같은 이등변삼각형에서 $\\angle x$의 크기는 몇 도인가?', 180 - 2 * b, `두 밑각의 크기가 모두 $${b}^\\circ$이므로 $180^\\circ - 2 \\times ${b}^\\circ = ${180 - 2 * b}^\\circ$`, '°'), F.tri(b, b, { lab: { A: `${b}°`, C: 'x' }, eq: true })); });
  V('m22-3', 'easy', 0.7, (r) => { const a = not90(r, 55, 125); return withFig(sh('그림의 평행사변형 ABCD에서 $\\angle x$의 크기는 몇 도인가?', 180 - a, `평행사변형에서 이웃하는 두 내각의 크기의 합은 $180^\\circ$이므로 $${180 - a}^\\circ$`, '°'), F.pgram(a, `${a}°`, 'x', { names: true })); });
  V('m22-5', 'easy', 1, (r) => {
    let a, b; do { a = r.int(2, 6); b = r.int(2, 8); } while (a === b); const m = r.int(1, 4);
    return withFig(sh(`그림의 △ABC에서 $${seg('DE')} \\parallel ${seg('BC')}$일 때, $x$의 값을 구하시오.`, b * m, `$${seg('AD')} : ${seg('DB')} = ${seg('AE')} : ${seg('EC')}$이므로 $${a} : ${b} = ${a * m} : x$, $x = ${b * m}$`), F.triDE({ AD: a, DB: b, AE: a * m, EC: 'x', t: a / (a + b) }));
  });
  V('m22-6', 'easy', 1, (r) => { const [a, b, c] = r.pick(TRI); return withFig(sh('그림의 직각삼각형에서 $x$의 값을 구하시오.', c, `$x^2 = ${a}^2 + ${b}^2 = ${a * a + b * b}$이므로 $x = ${c}$`), F.rightTri(a, b, { a, b, c: 'x' })); });
  V('m22-6', 'hard', 0.5, (r) => { const [a, b, c] = r.pick(TRI); return withFig(sh('그림의 직각삼각형에서 $x$의 값을 구하시오.', b, `$x^2 = ${c}^2 - ${a}^2 = ${c * c - a * a}$이므로 $x = ${b}$`), F.rightTri(a, b, { a, b: 'x', c })); });
  V('m32-1', 'easy', 1, (r) => {
    const t = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]), [a, b, c] = r.f() < 0.5 ? t : [t[1], t[0], t[2]], which = r.int(0, 2);
    const all = [[a, c], [b, c], [a, b], [b, a], [c, a], [c, b]].map(([n, d]) => `$\\dfrac{${n}}{${d}}$`), nm = ['\\sin A', '\\cos A', '\\tan A'][which];
    return withFig(mc(r, `그림의 직각삼각형 ABC에서 $${nm}$의 값은?`, all[which], all.filter((_, i) => i !== which), `$${nm} = ${['\\dfrac{\\overline{\\mathrm{BC}}}{\\overline{\\mathrm{AB}}}', '\\dfrac{\\overline{\\mathrm{CA}}}{\\overline{\\mathrm{AB}}}', '\\dfrac{\\overline{\\mathrm{BC}}}{\\overline{\\mathrm{CA}}}'][which]}$`), F.rightTri(a, b, { a, b, c }, { A: 'A', B: 'B', C: 'C' }));
  });
  V('m32-3', 'easy', 1, (r) => { const [d, h, rad] = r.pick(TRI); return withFig(sh('그림과 같이 원의 중심 O에서 현까지의 거리가 주어졌을 때, 현의 길이 $x$의 값을 구하시오.', 2 * h, `현의 길이의 절반은 $\\sqrt{${rad}^2 - ${d}^2} = ${h}$이므로 $x = ${2 * h}$`), F.chord(rad, d, 'x')); });
  V('m32-3', 'hard', 0.5, (r) => { const [rad, b, c] = r.pick(TRI); return withFig(sh('그림에서 직선 PA는 원 O의 접선이고 점 A는 접점이다. $x$의 값을 구하시오.', b, `$\\angle \\mathrm{PAO} = 90^\\circ$이므로 $x = \\sqrt{${c}^2 - ${rad}^2} = ${b}$`), F.tangent(rad, c, 'x')); });
  V('m32-4', 'easy', 1, (r) => {
    if (r.f() < 0.5) { const a = 2 * r.int(25, 75); return withFig(sh('그림의 원 O에서 $\\angle x$의 크기는 몇 도인가?', a / 2, `원주각의 크기는 중심각의 크기의 $\\dfrac{1}{2}$이므로 $${a / 2}^\\circ$`, '°'), F.inscribed(`${a}°`, 'x')); }
    const b = r.int(25, 75); return withFig(sh('그림의 원 O에서 $\\angle x$의 크기는 몇 도인가?', 2 * b, `중심각의 크기는 원주각의 크기의 2배이므로 $${2 * b}^\\circ$`, '°'), F.inscribed('x', `${b}°`));
  });
  V('m32-4', 'hard', 0.4, (r) => { const a = not90(r, 60, 125); return withFig(sh('그림과 같이 사각형 ABCD가 원에 내접할 때, $\\angle x$의 크기는 몇 도인가?', 180 - a, `원에 내접하는 사각형의 대각의 크기의 합은 $180^\\circ$이므로 $${180 - a}^\\circ$`, '°'), F.cyclic(`${a}°`, 'x')); });
  const five = (r) => r.shuffle([10, 20, 30, 40, 50, 60, 70, 80, 90]).slice(0, 5).sort((a, b) => a - b);
  V('m32-6', 'easy', 0.5, (r) => { const v = five(r), k = r.pick([[2, '중앙값'], [4, '최댓값'], [0, '최솟값']]); return withFig(sh(`그림은 어느 반 학생들의 점수를 나타낸 상자그림이다. ${k[1]}을 구하시오.`, v[k[0]], `상자그림에서 ${k[1]}은 $${v[k[0]]}$`, '점'), F.box(v, 0, 100, 10)); });
  V('m32-6', 'hard', 0.6, (r) => { const v = five(r); return r.f() < 0.5 ? withFig(sh('그림은 어느 반 학생들의 점수를 나타낸 상자그림이다. 범위(최댓값과 최솟값의 차)를 구하시오.', v[4] - v[0], `$${v[4]} - ${v[0]} = ${v[4] - v[0]}$`, '점'), F.box(v, 0, 100, 10)) : withFig(sh('그림은 어느 반 학생들의 점수를 나타낸 상자그림이다. 사분위수 범위(제3사분위수와 제1사분위수의 차)를 구하시오.', v[3] - v[1], `상자의 양 끝이 제1사분위수 $${v[1]}$, 제3사분위수 $${v[3]}$이므로 $${v[3]} - ${v[1]} = ${v[3] - v[1]}$`, '점'), F.box(v, 0, 100, 10)); });

  /* =============================== 초등 =============================== */
  V('e12-4', 'easy', 1, (r) => { const h = r.int(1, 12), t = (x) => `${x}시`; return withFig(mc(r, '시계가 나타내는 시각은 몇 시인가요?', t(h), [t(h % 12 + 1), t((h + 10) % 12 + 1), `${h}시 30분`, h === 12 ? '6시' : '12시'], `긴바늘이 12를 가리키고 짧은바늘이 ${h}${josa(h, '을', '를')} 가리키므로 ${h}시`), F.clock(h, 0)); });
  V('e12-4', 'hard', 1, (r) => { const h = r.int(1, 11), t = (x) => `${x}시 30분`; return withFig(mc(r, '시계가 나타내는 시각은 몇 시 몇 분인가요?', t(h), [t(h + 1), `${h}시`, `${h + 1}시`, `${h}시 6분`, h === 6 ? '6시 6분' : '6시 30분'], `긴바늘이 6을 가리키면 30분이고, 짧은바늘이 ${h}${josa(h, '과', '와')} ${h + 1} 사이에 있으므로 ${h}시 30분`), F.clock(h, 30)); });
  V('e22-4', 'easy', 0.6, (r) => {
    const h = r.int(1, 12), m = r.pick([5, 10, 15, 20, 25, 35, 40, 45, 50, 55]), t = (x, y) => `${x}시 ${y}분`;
    return withFig(mc(r, '시계가 나타내는 시각은 몇 시 몇 분인가요?', t(h, m), [t(h, m / 5), t(h % 12 + 1, m), t(h, (m + 5) % 60 || 5), t((h + 10) % 12 + 1, m), t(m / 5, (h * 5) % 60 || 30)], `긴바늘이 ${m / 5}${josa(m / 5, '을', '를')} 가리키면 ${m}분이고, 짧은바늘은 ${h}${josa(h, '과', '와')} ${h % 12 + 1} 사이에 있으므로 ${h}시 ${m}분`), F.clock(h, m));
  });
  V('e31-5', 'easy', 1, (r) => {
    const d = r.int(3, 8), n = r.int(1, d - 1), fr = (a, b) => `$\\dfrac{${a}}{${b}}$`;
    const w = [fr(d, n), fr(n, d + 1), fr(d - n, d), fr(1, d), fr(n, d - n), fr(n + 1, d)].filter((x) => x !== fr(n, d));
    return withFig(mc(r, '색칠한 부분은 전체의 얼마인지 분수로 나타내면?', fr(n, d), w, `전체를 똑같이 ${d}${[3, 6].includes(d) ? '으로' : '로'} 나눈 것 중의 ${n}이므로 $\\dfrac{${n}}{${d}}$`), r.f() < 0.5 ? F.fracBar(n, d) : F.fracCircle(n, d));
  });
  V('e31-6', 'easy', 1, (r) => { const a = r.int(3, 15); return withFig(sh('그림과 같은 정사각형의 네 변의 길이의 합은 몇 cm인가요?', 4 * a, `$${a} \\times 4 = ${4 * a}$ (cm)`, 'cm'), F.rect(a, a, `${a} cm`, `${a} cm`)); });
  V('e31-6', 'hard', 0.6, (r) => { const a = r.int(6, 15), b = r.int(2, a - 2); return withFig(sh('그림과 같은 직사각형의 네 변의 길이의 합은 몇 cm인가요?', 2 * (a + b), `$(${a} + ${b}) \\times 2 = ${2 * (a + b)}$ (cm)`, 'cm'), F.rect(a, b, `${a} cm`, `${b} cm`)); });
  V('e32-3', 'easy', 1, (r) => { const a = r.int(2, 15); return r.f() < 0.5 ? withFig(sh('그림과 같이 반지름이 주어진 원의 지름은 몇 cm인가요?', 2 * a, `지름은 반지름의 2배이므로 $${2 * a}$ cm`, 'cm'), F.circleR(`${a} cm`, false)) : withFig(sh('그림과 같이 지름이 주어진 원의 반지름은 몇 cm인가요?', a, `반지름은 지름의 반이므로 $${a}$ cm`, 'cm'), F.circleR(`${2 * a} cm`, true)); });
  V('e41-2', 'hard', 0.6, (r) => { let a, b; do { a = r.int(7, 15) * 5; b = r.int(7, 15) * 5; } while (180 - a - b < 30); return withFig(sh('그림의 삼각형에서 ㉠의 각도는 몇 도인가요?', 180 - a - b, `삼각형의 세 각의 크기의 합은 $180^\\circ$이므로 $180^\\circ - ${a}^\\circ - ${b}^\\circ = ${180 - a - b}^\\circ$`, '°'), F.tri(a, b, { lab: { A: `${a}°`, B: `${b}°`, C: '㉠' } })); });
  V('e42-2', 'hard', 0.5, (r) => { const a = 2 * r.int(15, 55), b = (180 - a) / 2; return withFig(sh('그림은 두 변의 길이가 같은 이등변삼각형입니다. ㉠의 각도는 몇 도인가요?', b, `이등변삼각형은 두 각의 크기가 같으므로 $(180^\\circ - ${a}^\\circ) \\div 2 = ${b}^\\circ$`, '°'), F.tri(b, b, { lab: { C: `${a}°`, A: '㉠' }, eq: true })); });
  V('e42-4', 'easy', 0.7, (r) => { let a; do { a = r.int(11, 25) * 5; } while (a === 90); return withFig(sh('그림의 평행사변형에서 ㉠의 각도는 몇 도인가요?', 180 - a, `평행사변형에서 이웃한 두 각의 크기의 합은 $180^\\circ$이므로 $${180 - a}^\\circ$`, '°'), F.pgram(a, `${a}°`, '㉠')); });
  V('e51-6', 'easy', 1, (r) => { const a = r.int(5, 15), b = r.int(3, a - 1); return withFig(sh('그림과 같은 직사각형의 넓이는 몇 cm²인가요?', a * b, `$${a} \\times ${b} = ${a * b}$ (cm²)`, 'cm²'), F.rect(a, b, `${a} cm`, `${b} cm`)); });
  V('e51-6', 'hard', 0.7, (r) => {
    if (r.f() < 0.5) { const a = r.int(4, 16), h = 2 * r.int(2, 8); return withFig(sh('그림과 같은 삼각형의 넓이는 몇 cm²인가요?', (a * h) / 2, `$${a} \\times ${h} \\div 2 = ${(a * h) / 2}$ (cm²)`, 'cm²'), F.triBH(`${a} cm`, `${h} cm`)); }
    const a = r.int(5, 15), h = r.int(3, 12); return withFig(sh('그림과 같은 평행사변형의 넓이는 몇 cm²인가요?', a * h, `(밑변) × (높이)이므로 $${a} \\times ${h} = ${a * h}$ (cm²)`, 'cm²'), F.pgram(65, null, null, { base: `${a} cm`, height: `${h} cm` }));
  });
  V('e52-5', 'hard', 1, (r) => { const [a, b, c] = [r.int(3, 12), r.int(3, 12), r.int(3, 12)]; return withFig(sh('그림과 같은 직육면체의 모든 모서리의 길이의 합은 몇 cm인가요?', 4 * (a + b + c), `길이가 같은 모서리가 4개씩 있으므로 $(${a} + ${b} + ${c}) \\times 4 = ${4 * (a + b + c)}$ (cm)`, 'cm'), F.cuboid(`${a} cm`, `${b} cm`, `${c} cm`)); });
  V('e61-5', 'easy', 1, (r) => { const [a, b, c] = [r.int(2, 9), r.int(2, 9), r.int(2, 9)]; return withFig(sh('그림과 같은 직육면체의 부피는 몇 cm³인가요?', a * b * c, `$${a} \\times ${b} \\times ${c} = ${a * b * c}$ (cm³)`, 'cm³'), F.cuboid(`${a} cm`, `${b} cm`, `${c} cm`)); });
  V('e61-5', 'hard', 0.5, (r) => { const [a, b, c] = [r.int(2, 9), r.int(2, 9), r.int(2, 9)]; return withFig(sh('그림과 같은 직육면체의 겉넓이는 몇 cm²인가요?', 2 * (a * b + b * c + c * a), `$(${a * b} + ${b * c} + ${c * a}) \\times 2 = ${2 * (a * b + b * c + c * a)}$ (cm²)`, 'cm²'), F.cuboid(`${a} cm`, `${b} cm`, `${c} cm`)); });
  V('e62-4', 'easy', 1, (r) => { const d = r.int(2, 12) * 2; return withFig(sh('그림과 같은 원의 원주는 몇 cm인가요? (원주율: 3.14)', String((d * 314) / 100), `$${d} \\times 3.14 = ${(d * 314) / 100}$ (cm)`, 'cm'), F.circleR(`${d} cm`, true)); });
  V('e62-4', 'hard', 1, (r) => { const rad = r.int(2, 10); return withFig(sh('그림과 같은 원의 넓이는 몇 cm²인가요? (원주율: 3.14)', String((rad * rad * 314) / 100), `$${rad} \\times ${rad} \\times 3.14 = ${(rad * rad * 314) / 100}$ (cm²)`, 'cm²'), F.circleR(`${rad} cm`, false)); });

  /* ---------- 새 개념: 막대그래프, 꺾은선그래프 ---------- */
  const SETS = [['좋아하는 과일', ['사과', '포도', '딸기', '귤']], ['좋아하는 운동', ['축구', '야구', '농구', '수영']], ['좋아하는 계절', ['봄', '여름', '가을', '겨울']]];
  const uniq = (r, n, lo, hi) => { const s = new Set(); while (s.size < n) s.add(r.int(lo, hi)); return [...s]; };
  const add = (courseId, k) => { const c = B.COURSES.find((x) => x.id === courseId); c.concepts.push(k); B.INDEX[k.id] = Object.assign(k, { course: c }); };
  const hasB = (w) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 !== 0; // 받침 여부
  const ul = (w) => `${w}${hasB(w) ? '을' : '를'}`;
  add('e41', {
    id: 'e41-5', name: '막대그래프', prereq: [],
    easy(r) { const [t, ls] = r.pick(SETS), v = uniq(r, 4, 2, 13), i = r.int(0, 3); return withFig(sh(`어느 반 학생들의 ${ul(t)} 조사하여 나타낸 막대그래프입니다. ${ul(ls[i])} 고른 학생은 몇 명인가요?`, v[i], `${ls[i]}의 막대가 가리키는 눈금은 $${v[i]}$`, '명'), F.bar(ls, v, '(명)', 2)); },
    hard(r) {
      const [t, ls] = r.pick(SETS), v = uniq(r, 4, 2, 13), fig = F.bar(ls, v, '(명)', 2), q0 = `어느 반 학생들의 ${ul(t)} 조사하여 나타낸 막대그래프입니다.`, mx = Math.max(...v), mn = Math.min(...v), tot = v.reduce((a, b) => a + b, 0);
      return r.f() < 0.5 ? withFig(sh(`${q0} 가장 많은 학생이 고른 것과 가장 적은 학생이 고른 것의 학생 수의 차는 몇 명인가요?`, mx - mn, `$${mx} - ${mn} = ${mx - mn}$`, '명'), fig) : withFig(sh(`${q0} 조사한 학생은 모두 몇 명인가요?`, tot, `$${v.join(' + ')} = ${tot}$`, '명'), fig);
    },
  });
  const DAYS = ['월', '화', '수', '목', '금'];
  const Q_LINE = '어느 도시의 낮 최고 기온을 요일별로 조사하여 나타낸 꺾은선그래프입니다.';
  add('e42', {
    id: 'e42-6', name: '꺾은선그래프', prereq: [],
    easy(r) { const v = DAYS.map(() => 2 * r.int(2, 10)), i = r.int(0, 4); return withFig(sh(`${Q_LINE} ${DAYS[i]}요일의 기온은 몇 °C인가요?`, v[i], `${DAYS[i]}요일의 점이 가리키는 눈금은 $${v[i]}$`, '°C'), F.lineChart(DAYS, v, '(°C)', 4)); },
    hard(r) {
      const v = DAYS.map(() => 2 * r.int(2, 10)), fig = F.lineChart(DAYS, v, '(°C)', 4), mx = Math.max(...v), mn = Math.min(...v);
      if (r.f() < 0.5 && mx !== mn) return withFig(sh(`${Q_LINE} 기온이 가장 높은 날과 가장 낮은 날의 기온의 차는 몇 °C인가요?`, mx - mn, `$${mx} - ${mn} = ${mx - mn}$`, '°C'), fig);
      const i = r.int(1, 4), d = Math.abs(v[i] - v[i - 1]); return withFig(sh(`${Q_LINE} ${DAYS[i - 1]}요일과 ${DAYS[i]}요일의 기온의 차는 몇 °C인가요?`, d, `$${Math.max(v[i], v[i - 1])} - ${Math.min(v[i], v[i - 1])} = ${d}$`, '°C'), fig);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
