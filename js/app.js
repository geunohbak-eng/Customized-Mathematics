/* 화면 흐름: 홈(학기 선택) → 진단 테스트 → 결과(수준·약한 개념·교재) → 맞춤 문제지(PDF) */
(function () {
  'use strict';
  const { COURSES, INDEX, makeRng, generate, isCorrect } = window.MathBank;
  const { LEVELS, levelOf, recommend } = window.MathBooks;
  const app = document.getElementById('app');
  const CIRC = ['①', '②', '③', '④', '⑤'];
  const STORE = 'mathdx.history.v1';
  const PKEY = 'mathdx.profiles.v1';
  const state = { view: 'home', test: null, result: null, sheet: null, school: 'elem', delArmed: false };

  /* ---------- 공통 ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** $...$ 구간을 KaTeX로 렌더링 */
  function tex(s) {
    return String(s).split('$').map((p, i) => {
      if (i % 2 === 0) return p;
      try { return window.katex.renderToString(p, { throwOnError: false }); } catch (e) { return esc(p); }
    }).join('');
  }
  const today = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
  const newSeed = () => (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  /* ---------- 프로필 (이 기기에만 저장) ---------- */
  let mem = { list: [], current: null }; // localStorage를 못 쓰는 환경에서는 메모리에만 유지
  const memHist = {};
  function loadProfiles() { try { const p = JSON.parse(localStorage.getItem(PKEY)); if (p && Array.isArray(p.list)) mem = p; } catch (e) { /* 무시 */ } return mem; }
  function saveProfiles() { try { localStorage.setItem(PKEY, JSON.stringify(mem)); } catch (e) { /* 무시 */ } }
  const me = () => mem.list.find((p) => p.id === mem.current) || null;
  const hkey = () => `${STORE}.${mem.current}`;
  function addProfile(name) {
    name = name.trim().slice(0, 12); if (!name) return '이름을 입력하세요.';
    if (mem.list.some((p) => p.name === name)) return '같은 이름의 프로필이 있습니다.';
    const id = `p${Date.now().toString(36)}`; const first = mem.list.length === 0;
    mem.list.push({ id, name, school: state.school }); mem.current = id; saveProfiles();
    if (first) { try { const old = localStorage.getItem(STORE); if (old) { localStorage.setItem(hkey(), old); localStorage.removeItem(STORE); } } catch (e) { /* 무시 */ } }
    return '';
  }
  function removeProfile() {
    const p = me(); if (!p) return;
    try { localStorage.removeItem(hkey()); localStorage.removeItem(mkey()); } catch (e) { /* 무시 */ }
    delete memHist[p.id]; delete memMastery[p.id];
    mem.list = mem.list.filter((x) => x.id !== p.id); mem.current = mem.list[0] ? mem.list[0].id : null; saveProfiles();
  }
  /* 개념별 최근 상태 (프로필마다). 추적 진단에서 이미 확인된 개념을 건너뛰는 데 사용 */
  const memMastery = {};
  const mkey = () => `mathdx.mastery.v1.${mem.current}`;
  function loadMastery() { if (!mem.current) return {}; try { return JSON.parse(localStorage.getItem(mkey())) || memMastery[mem.current] || {}; } catch (e) { return memMastery[mem.current] || {}; } }
  function recordMastery(pairs) { if (!mem.current) return; const M = loadMastery(); pairs.forEach(([id, st]) => { M[id] = { s: st, d: today() }; }); memMastery[mem.current] = M; try { localStorage.setItem(mkey(), JSON.stringify(M)); } catch (e) { /* 무시 */ } }
  function loadHistory() { if (!mem.current) return []; try { return JSON.parse(localStorage.getItem(hkey())) || memHist[mem.current] || []; } catch (e) { return memHist[mem.current] || []; } }
  function saveHistory(list) { if (!mem.current) return; memHist[mem.current] = list.slice(0, 30); try { localStorage.setItem(hkey(), JSON.stringify(list.slice(0, 30))); } catch (e) { /* 저장 불가 환경은 무시 */ } }
  function go(view) { state.view = view; render(); window.scrollTo(0, 0); }

  /* ---------- 테스트 만들기 / 채점 ---------- */
  function buildTest(courseId, seed) {
    const course = COURSES.find((c) => c.id === courseId), r = makeRng(seed), avoid = new Set(), items = [];
    course.concepts.forEach((k) => { items.push(generate(k, 'easy', r, avoid)); items.push(generate(k, 'hard', r, avoid)); });
    return { course, seed, items, resp: {} };
  }
  function grade(test) {
    const { course, items, resp } = test;
    const marks = items.map((it, i) => isCorrect(it, resp[i]));
    const concepts = course.concepts.map((k, ci) => {
      const e = marks[ci * 2], h = marks[ci * 2 + 1];
      const status = e && h ? 'good' : !e && !h ? 'weak' : 'mid';
      return { k, e, h, status };
    });
    const right = marks.filter(Boolean).length, pct = Math.round((right / items.length) * 100);
    const easyPct = Math.round((concepts.filter((c) => c.e).length / concepts.length) * 100);
    const hardPct = Math.round((concepts.filter((c) => c.h).length / concepts.length) * 100);
    return { test, marks, concepts, right, pct, easyPct, hardPct, level: levelOf(pct), traced: {}, traceRound: 0 };
  }

  /* ---------- 홈 ---------- */
  function viewHome() {
    const hist = loadHistory(), p = me();
    const list = COURSES.filter((c) => c.school === state.school);
    return `
    <section class="hero">
      <h1>어디가 약한지, <em>개념 단위</em>로 찾아냅니다</h1>
      <p>학기를 고르면 개념마다 기본 1문제 · 응용 1문제로 진단합니다. 결과에 맞춰 수준과 교재를 알려 주고, 약한 개념만 모은 문제지를 PDF로 만듭니다.</p>
    </section>
    <section class="panel profiles">
      <h2>누가 풀까요?</h2>
      <div class="pf-row">
        ${mem.list.map((x) => `<button class="pf ${x.id === mem.current ? 'on' : ''}" data-profile="${x.id}">${esc(x.name)}</button>`).join('')}
        <form id="pfForm" class="pf-form"><input id="pfName" type="text" maxlength="12" placeholder="${mem.list.length ? '이름 추가' : '이름을 입력하세요'}" autocomplete="off"><button class="btn ghost" type="submit">＋ 프로필 추가</button></form>
      </div>
      <div class="pf-foot"><span id="pfWarn" class="warn"></span>
        ${p ? `<span class="muted">${esc(p.name)}의 기록은 이 기기에만 저장됩니다.</span> <button class="link" id="delProfile">${state.delArmed ? `정말 삭제할까요? '${esc(p.name)}'의 기록이 모두 지워집니다 (다시 누르면 삭제)` : '이 프로필 삭제'}</button>` : '<span class="muted">프로필을 만들면 사람마다 진단 기록이 따로 저장됩니다.</span>'}</div>
    </section>
    <div class="tabs" role="tablist">
      <button class="tab ${state.school === 'elem' ? 'on' : ''}" data-school="elem" role="tab">초등</button>
      <button class="tab ${state.school === 'mid' ? 'on' : ''}" data-school="mid" role="tab">중학</button>
    </div>
    <section class="grid">
      ${list.map((c) => `
        <button class="course" data-course="${c.id}">
          <span class="course-name">${c.name}</span>
          <span class="course-title">${c.title}</span>
          <span class="course-area">${c.area}</span>
          <span class="course-meta">개념 ${c.concepts.length}개 · ${c.concepts.length * 2}문항 · 약 ${Math.round(c.concepts.length * 2 * 1.5)}분</span>
        </button>`).join('')}
    </section>
    ${p && hist.length ? `
    <section class="panel">
      <h2>${esc(p.name)}의 지난 진단</h2>
      <ul class="hist">
        ${hist.map((h, i) => { const c = COURSES.find((x) => x.id === h.courseId); const lv = levelOf(h.pct); return `
          <li><button class="hist-row" data-hist="${i}">
            <span class="hist-date">${esc(h.date)}</span><b>${c ? c.name : h.courseId}</b>
            <span class="badge ${lv.color}">${lv.name}</span><span class="hist-pct">${h.pct}점</span><span class="hist-go">결과 보기 →</span>
          </button></li>`; }).join('')}
      </ul>
      <button class="link" id="clearHist">기록 지우기</button>
    </section>` : ''}`;
  }

  /* ---------- 문항 표시 ---------- */
  function itemHtml(it, i, opt) {
    const resp = opt.resp ? opt.resp[i] : undefined;
    let body;
    if (it.type === 'mc') {
      body = `<div class="choices">${it.choices.map((c, j) => `
        <label class="choice ${String(resp) === String(j) ? 'on' : ''}">
          ${opt.paper ? '' : `<input type="radio" name="q${i}" value="${j}" ${String(resp) === String(j) ? 'checked' : ''}>`}
          <span class="circ">${CIRC[j]}</span><span>${tex(c)}</span>
        </label>`).join('')}</div>`;
    } else if (opt.paper) {
      body = `<div class="blank">답: <span class="line"></span> ${esc(it.unit)}</div>`;
    } else {
      body = `<div class="short"><span>답</span><input type="text" inputmode="text" autocomplete="off" data-q="${i}" value="${resp != null ? esc(resp) : ''}" placeholder="숫자 (분수는 3/4)"><span class="unit">${esc(it.unit)}</span></div>
              <div class="blank print-only">답: <span class="line"></span> ${esc(it.unit)}</div>`;
    }
    return `<article class="q" id="q${i}"><div class="q-num">${i + 1}</div><div class="q-body"><div class="q-text">${tex(it.q)}</div>${it.fig ? `<div class="fig">${it.fig}</div>` : ''}${body}</div></article>`;
  }

  /* ---------- 테스트 ---------- */
  function viewTest() {
    const t = state.test, n = t.items.length;
    return `
    <section class="bar no-print">
      <div><b>${t.trace ? `이전 단계 추적 테스트 ${t.round}단계` : `${t.course.name} 개념 진단`}</b><span class="muted"> · ${n}문항</span></div>
      <div class="bar-right"><span id="prog" class="muted"></span>
        <button class="btn ghost" id="printTest">종이로 풀기 (인쇄)</button>
        <button class="btn" id="submit">채점하기</button></div>
    </section>
    <div class="paper test-paper">
      <div class="paper-head"><h1>${t.trace ? t.course.title : `${t.course.title} 개념 진단 테스트`}</h1>
        <div class="paper-meta"><span>${today()}</span><span>이름: ${me() ? `<b>${esc(me().name)}</b>` : '<i class="line w"></i>'}</span><span>${n}문항</span></div></div>
      ${t.trace ? '<p class="guide no-print"><b>틀린 개념과 이어진 아래 단계 개념만 모았습니다.</b> 여기서 막히는 개념이 진짜 출발점입니다.</p>' : ''}
      <p class="guide no-print">모르는 문제는 비워 두세요. 찍어서 맞히면 진단이 부정확해집니다. 단답형에서 분수는 <code>3/4</code>, 음수는 <code>-2</code>처럼 입력합니다.</p>
      <div class="qs">${t.items.map((it, i) => itemHtml(it, i, { resp: t.resp })).join('')}</div>
    </div>
    <div class="bottom no-print"><span id="warn" class="warn"></span><button class="btn big" id="submit2">채점하기</button></div>`;
  }
  function updateProgress() {
    const t = state.test; if (!t) return;
    const done = t.items.filter((_, i) => t.resp[i] != null && t.resp[i] !== '').length;
    const el = document.getElementById('prog'); if (el) el.textContent = `${done} / ${t.items.length} 풀이`;
    return done;
  }
  /* ---------- 추적 진단: 틀린 개념의 아래 단계 개념을 따라 내려가며 확인 ---------- */
  const MAX_ROUND = 3, ROUND_CAP = 10;
  const failed = (st) => st === 'weak' || st === 'mid';
  /** 이번 결과에서 알고 있는 상태. good/mid/weak, known(예전 진단에서 양호), null(미확인) */
  function statusOf(R, id, M) {
    const c = R.concepts.find((x) => x.k.id === id); if (c) return c.status;
    if (R.traced[id]) return R.traced[id];
    M = M || loadMastery(); return M[id] && M[id].s === 'good' ? 'known' : null;
  }
  /** 다음에 확인할 아래 단계 개념들 (취약 개념의 것부터, 아래 학년부터) */
  function nextTrace(R) {
    const M = loadMastery(), pri = new Map();
    const src = [...R.concepts.map((c) => [c.k.id, c.status]), ...Object.entries(R.traced)].filter(([, st]) => failed(st));
    src.forEach(([id, st]) => INDEX[id].prereq.forEach((p) => { if (statusOf(R, p, M)) return; const w = st === 'weak' ? 0 : 1; if (!pri.has(p) || pri.get(p) > w) pri.set(p, w); }));
    return [...pri.keys()].sort((a, b) => pri.get(a) - pri.get(b) || INDEX[a].order - INDEX[b].order).slice(0, ROUND_CAP).sort((a, b) => INDEX[a].order - INDEX[b].order);
  }
  function startTrace() {
    const R = state.result, ids = nextTrace(R); if (!ids.length) return;
    const round = R.traceRound + 1, seed = newSeed(), r = makeRng(seed), avoid = new Set(), items = [];
    const concepts = ids.map((id) => INDEX[id]);
    concepts.forEach((k) => { items.push(generate(k, 'easy', r, avoid)); items.push(generate(k, 'hard', r, avoid)); });
    state.test = { trace: true, round, seed, items, resp: {}, course: { id: 'trace', name: `추적 ${round}단계`, title: `이전 단계 추적 테스트 (${round}단계)`, school: R.test.course.school, concepts } };
    confirmArmed = false; go('test');
  }
  function finishTrace(t) {
    const R = state.result, g = grade(t);
    g.concepts.forEach((c) => { R.traced[c.k.id] = c.status; });
    R.traceRound = t.round;
    recordMastery(g.concepts.map((c) => [c.k.id, c.status]));
    const hist = loadHistory(), h = hist.find((x) => x.seed === R.test.seed && x.courseId === R.test.course.id);
    if (h) { h.traced = R.traced; h.traceRound = R.traceRound; saveHistory(hist); }
    state.test = R.test; go('result');
    const el = document.getElementById('trace'); if (el) el.scrollIntoView({ block: 'start' });
  }
  /** 가장 아래에서 막힌 개념들 = 여기부터 다시 시작 */
  function roots(R) {
    const M = loadMastery(), out = [];
    [...R.concepts.map((c) => [c.k.id, c.status]), ...Object.entries(R.traced)].forEach(([id, st]) => {
      if (!failed(st)) return;
      if (INDEX[id].prereq.some((p) => failed(statusOf(R, p, M)))) return;
      out.push({ id, st, open: INDEX[id].prereq.some((p) => !statusOf(R, p, M)) });
    });
    return out.sort((a, b) => INDEX[a.id].order - INDEX[b.id].order);
  }
  const SYM = { good: ['○', '양호', 'good'], known: ['○', '이전 진단에서 확인', 'good'], mid: ['△', '보완 필요', 'mid'], weak: ['✕', '취약', 'weak'] };
  function treeHtml(R, id, M, depth, seen) {
    const kids = INDEX[id].prereq; if (!kids.length || depth > 4) return '';
    return `<ul class="tree">${kids.map((p) => {
      const st = statusOf(R, p, M), k = INDEX[p], sy = st ? SYM[st] : ['?', '미확인', 'none'];
      const again = seen.has(p); seen.add(p);
      return `<li><span class="node ${sy[2]}"><i>${sy[0]}</i> <em>${k.course.name}</em> ${esc(k.name)} <small>${sy[1]}</small></span>${failed(st) && !again ? treeHtml(R, p, M, depth + 1, seen) : ''}</li>`;
    }).join('')}</ul>`;
  }

  let confirmArmed = false;
  function trySubmit() {
    const t = state.test, left = t.items.length - updateProgress();
    if (left > 0 && !confirmArmed) {
      confirmArmed = true;
      document.getElementById('warn').textContent = `안 푼 문제가 ${left}개 있습니다. 한 번 더 누르면 모르는 문제로 처리하고 채점합니다.`;
      return;
    }
    confirmArmed = false;
    if (t.trace) return finishTrace(t);
    state.result = grade(t);
    recordMastery(state.result.concepts.map((c) => [c.k.id, c.status]));
    const hist = loadHistory();
    hist.unshift({ courseId: t.course.id, seed: t.seed, resp: t.resp, pct: state.result.pct, date: today(), traced: {}, traceRound: 0 });
    saveHistory(hist);
    go('result');
  }

  /* ---------- 결과 ---------- */
  const ST = { good: ['양호', 'good'], mid: ['보완 필요', 'mid'], weak: ['취약', 'weak'] };
  function viewResult() {
    const R = state.result, t = R.test, lv = R.level, rec = recommend(lv, t.course.school);
    const weak = R.concepts.filter((c) => c.status !== 'good'), M = loadMastery(), rts = roots(R), todo = nextTrace(R);
    const q = (b) => encodeURIComponent(`${b.name} ${t.course.school === 'elem' ? '초등' : '중학'} 수학 ${t.course.name.replace(/^[초중]/, '')}`);
    return `
    <section class="bar no-print">
      <div><b>${t.course.name} 진단 결과</b></div>
      <div class="bar-right"><button class="btn ghost" id="retry">같은 학기 다시 보기</button><button class="btn ghost" id="printResult">결과 인쇄</button></div>
    </section>

    <section class="summary">
      <div class="score"><span class="score-num">${R.pct}</span><span class="score-unit">점</span>
        <div class="muted">${t.items.length}문항 중 ${R.right}문항 정답</div></div>
      <div class="level">
        <div class="level-top"><span class="badge big ${lv.color}">${lv.name} 수준</span>
          <div class="steps">${LEVELS.map((l) => `<span class="${l.id === lv.id ? 'on ' + l.color : ''}">${l.name}</span>`).join('')}</div></div>
        <p>${lv.desc}</p>
        <div class="rates"><div><span>기본 문제 정답률</span><b>${R.easyPct}%</b><i style="--v:${R.easyPct}%"></i></div>
          <div><span>응용 문제 정답률</span><b>${R.hardPct}%</b><i style="--v:${R.hardPct}%"></i></div></div>
      </div>
    </section>

    <section class="panel">
      <h2>개념별 결과</h2>
      <table class="ctable">
        <thead><tr><th>개념</th><th>기본</th><th>응용</th><th>상태</th></tr></thead>
        <tbody>${R.concepts.map((c) => `<tr class="${c.status}">
          <td>${esc(c.k.name)}</td><td class="mk">${c.e ? '○' : '✕'}</td><td class="mk">${c.h ? '○' : '✕'}</td>
          <td><span class="tag ${ST[c.status][1]}">${ST[c.status][0]}</span></td></tr>`).join('')}</tbody>
      </table>
    </section>

    <section class="panel" id="trace">
      <h2>약한 개념과 원인 추적 ${weak.length ? `<span class="count">${weak.length}개</span>` : ''}</h2>
      ${!weak.length ? '<p class="muted">모든 개념을 맞혔습니다. 아래에서 개념을 골라 심화 연습용 문제지를 만들 수 있습니다.</p>' : `
      ${rts.length ? `<div class="roots"><b>여기부터 다시 시작하세요</b><div class="root-list">${rts.slice(0, 6).map((x) => `<span class="root ${x.st}"><em>${INDEX[x.id].course.name}</em> ${esc(INDEX[x.id].name)}${x.open ? ' <small>(아래 단계 미확인)</small>' : ''}</span>`).join('')}</div>
        <p class="fine">${R.traceRound ? '추적 테스트에서 아래 단계가 모두 확인된 개념 중 가장 아래에서 막힌 곳입니다.' : '아직 아래 단계를 확인하지 않았습니다. 추적 테스트를 하면 이전 학년의 빈틈까지 찾아냅니다.'}</p></div>` : ''}
      ${todo.length && R.traceRound < MAX_ROUND ? `<div class="trace-cta no-print"><div><b>${R.traceRound ? '아직 확인하지 않은 아래 단계가 있습니다' : '이전 학년에 빈틈이 있는지 확인하기'}</b>
        <div class="muted">${todo.map((id) => `${INDEX[id].course.name} ${esc(INDEX[id].name)}`).slice(0, 4).join(', ')}${todo.length > 4 ? ` 외 ${todo.length - 4}개` : ''} · ${todo.length * 2}문항</div></div>
        <button class="btn big" id="startTrace">${R.traceRound ? `${R.traceRound + 1}단계 추적 테스트` : '추적 테스트 시작'}</button></div>`
        : R.traceRound ? '<p class="done no-print">추적을 마쳤습니다. 아래 문제지는 가장 아래 단계 개념부터 순서대로 구성됩니다.</p>' : ''}
      <ul class="weak-list">${weak.map((c) => `
        <li><div><span class="tag ${ST[c.status][1]}">${ST[c.status][0]}</span> <b>${esc(c.k.name)}</b>
          <span class="muted">${c.status === 'weak' ? '기본부터 다시' : c.e ? '기본은 되지만 응용에서 막힘' : '기본 문제에서 실수'}</span></div>
          ${treeHtml(R, c.k.id, M, 1, new Set())}</li>`).join('')}</ul>
      <p class="fine legend">○ 양호 &nbsp; △ 보완 필요 &nbsp; ✕ 취약 &nbsp; ? 아직 확인하지 않음</p>`}
    </section>

    <section class="panel no-print" id="builder">
      <h2>맞춤 문제지 만들기</h2>
      <p class="muted">약한 개념이 미리 선택되어 있습니다. 취약한 개념은 기본 문제 위주로, 보완이 필요한 개념은 응용 문제 위주로 구성되고, 아래 단계 개념부터 순서대로 배열됩니다.</p>
      <div class="pick">${R.concepts.map((c) => `<label class="pick-item ${c.status}"><input type="checkbox" name="pick" value="${c.k.id}" ${c.status !== 'good' ? 'checked' : ''}> ${esc(c.k.name)} <span class="tag ${ST[c.status][1]}">${ST[c.status][0]}</span></label>`).join('')}</div>
      <div class="opts">
        <label>개념당 문항 수 <select id="perConcept"><option>4</option><option selected>6</option><option>8</option><option>10</option></select></label>
        <label><input type="checkbox" id="withPre" checked> 이전 단계의 약한 개념부터 포함</label>
        <label><input type="checkbox" id="withSol" checked> 정답과 풀이 포함</label>
        <button class="btn big" id="makeSheet">문제지 만들기</button>
      </div>
      <span id="pickWarn" class="warn"></span>
    </section>

    <section class="panel">
      <h2>추천 교재 <span class="badge ${lv.color}">${lv.name} 수준</span></h2>
      <p>${rec.plan}</p>
      <ul class="books">${rec.books.map((b) => `<li><div class="book-type">${b.type}</div><div class="book-main"><b>${esc(b.name)}</b> <span class="muted">${esc(b.pub)}</span><div class="muted">${esc(b.note)}</div></div>
        <a class="link no-print" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q(b)}">검색</a></li>`).join('')}</ul>
      <p class="fine">구입할 때 표지의 '2022 개정 교육과정' 표기와 학년·학기를 확인하세요. 한 번에 여러 권보다 한 권을 끝까지 푸는 편이 효과적입니다.</p>
    </section>

    <section class="panel">
      <h2>문항별 채점</h2>
      <div class="review">${t.items.map((it, i) => {
        const ok = R.marks[i], r = t.resp[i];
        const mine = r == null || r === '' ? '무응답' : it.type === 'mc' ? `${CIRC[r]} ${tex(it.choices[r])}` : esc(r);
        const ans = it.type === 'mc' ? `${CIRC[it.answer]} ${tex(it.choices[it.answer])}` : `${esc(it.answer)} ${esc(it.unit)}`;
        return `<details class="rv ${ok ? 'ok' : 'no'}" ${ok ? '' : ''}><summary><span class="mk">${ok ? '○' : '✕'}</span> ${i + 1}번 · ${esc(INDEX[it.cid].name)} <span class="muted">(${it.level === 'easy' ? '기본' : '응용'})</span></summary>
          <div class="rv-body"><div class="q-text">${tex(it.q)}</div>${it.fig ? `<div class="fig">${it.fig}</div>` : ''}
          <div class="rv-ans"><span>내 답: ${mine}</span><span>정답: <b>${ans}</b></span></div><div class="sol">${tex(it.sol)}</div></div></details>`; }).join('')}</div>
    </section>`;
  }

  /* ---------- 문제지 ---------- */
  function buildSheet(ids, per, withPre, withSol, seed) {
    const R = state.result, r = makeRng(seed), avoid = new Set(), M = loadMastery();
    const plan = new Map(); // id -> { n, mode, note }
    ids.forEach((id) => { const st = statusOf(R, id, M) || 'good'; plan.set(id, { n: per, st, note: st === 'weak' ? '기본 다지기' : st === 'mid' ? '응용 연습' : '실력 확인' }); });
    if (withPre) {
      const walk = (id, depth) => INDEX[id].prereq.forEach((p) => {
        if (plan.has(p)) return;
        const st = statusOf(R, p, M), k = INDEX[p];
        if (failed(st)) { plan.set(p, { n: per, st, note: `아래 단계 · ${k.course.name} · ${st === 'weak' ? '기본 다지기' : '응용 연습'}` }); walk(p, depth + 1); }
        else if (!st && depth === 0) plan.set(p, { n: Math.max(2, Math.round(per / 2)), st: 'check', note: `아래 단계 점검 · ${k.course.name}` });
      });
      ids.forEach((id) => { if (failed(statusOf(R, id, M))) walk(id, 0); });
    }
    const sections = [...plan.keys()].sort((a, b) => INDEX[a].order - INDEX[b].order).map((id) => {
      const k = INDEX[id], pl = plan.get(id), nEasy = pl.st === 'check' ? pl.n : Math.round(pl.n * (pl.st === 'weak' ? 0.67 : pl.st === 'mid' ? 0.34 : 0.5));
      return { title: k.name, note: pl.note, items: Array.from({ length: pl.n }, (_, i) => generate(k, i < nEasy ? 'easy' : 'hard', r, avoid)) };
    });
    return { ids, per, withPre, withSol, seed, sections };
  }
  function viewSheet() {
    const S = state.sheet, t = state.result.test; let n = 0;
    const total = S.sections.reduce((a, s) => a + s.items.length, 0);
    const flat = [];
    const body = S.sections.map((s) => `
      <section class="sec"><h3>${esc(s.title)} <span>${esc(s.note)}</span></h3>
        ${s.items.map((it) => { flat.push(it); return itemHtml(it, n++, { paper: true }); }).join('')}</section>`).join('');
    return `
    <section class="bar no-print">
      <div><b>맞춤 문제지</b><span class="muted"> · ${total}문항</span></div>
      <div class="bar-right"><button class="btn ghost" id="backResult">← 결과로</button><button class="btn ghost" id="reroll">다른 숫자로 다시 만들기</button><button class="btn" id="printSheet">PDF로 저장 / 인쇄</button></div>
    </section>
    <p class="guide no-print">인쇄 창에서 대상을 <b>'PDF로 저장'</b>으로 고르면 PDF 파일이 만들어집니다. (용지 A4, 여백 기본값)</p>
    <div class="paper sheet">
      <div class="paper-head"><h1>${t.course.name} 맞춤 문제지</h1>
        <div class="paper-meta"><span>${today()}</span><span>이름: ${me() ? `<b>${esc(me().name)}</b>` : '<i class="line w"></i>'}</span><span>점수: <i class="line"></i> / ${total}</span></div></div>
      <div class="qs">${body}</div>
      ${S.withSol ? `<div class="answers"><h2>정답과 풀이</h2><ol>${flat.map((it) => `<li><b>${it.type === 'mc' ? `${CIRC[it.answer]}` : `${esc(it.answer)}${esc(it.unit)}`}</b> <span class="sol">${tex(it.sol)}</span></li>`).join('')}</ol></div>` : ''}
    </div>`;
  }

  /* ---------- 렌더 / 이벤트 ---------- */
  function render() {
    document.body.dataset.view = state.view;
    const who = document.getElementById('who'); if (who) who.textContent = me() ? me().name : '';
    app.innerHTML = state.view === 'home' ? viewHome() : state.view === 'test' ? viewTest() : state.view === 'result' ? viewResult() : viewSheet();
    if (state.view === 'test') updateProgress();
  }
  function startTest(courseId) {
    if (!me()) { const w = document.getElementById('pfWarn'); if (w) w.textContent = '먼저 프로필을 만들어 주세요.'; const i = document.getElementById('pfName'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } return; }
    startTestNow(courseId);
  }
  function startTestNow(courseId) { state.test = buildTest(courseId, newSeed()); confirmArmed = false; go('test'); }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a'); if (!el) return;
    if (el.id === 'goHome') { e.preventDefault(); go('home'); return; }
    if (el.id !== 'delProfile' && state.delArmed) state.delArmed = false;
    if (el.dataset.course) return startTest(el.dataset.course);
    if (el.dataset.profile) { mem.current = el.dataset.profile; saveProfiles(); if (me().school) state.school = me().school; render(); return; }
    if (el.dataset.school) { state.school = el.dataset.school; if (me()) { me().school = state.school; saveProfiles(); } render(); return; }
    if (el.id === 'delProfile') { if (!state.delArmed) { state.delArmed = true; render(); } else { state.delArmed = false; removeProfile(); render(); } return; }
    if (el.dataset.hist != null) {
      const h = loadHistory()[Number(el.dataset.hist)]; if (!h) return;
      const t = buildTest(h.courseId, h.seed); t.resp = h.resp || {}; state.test = t; state.result = grade(t); state.result.traced = h.traced || {}; state.result.traceRound = h.traceRound || 0; return go('result');
    }
    switch (el.id) {
      case 'clearHist': saveHistory([]); render(); break;
      case 'submit': case 'submit2': trySubmit(); break;
      case 'printTest': case 'printResult': case 'printSheet': window.print(); break;
      case 'retry': startTestNow(state.result.test.course.id); break;
      case 'backResult': go('result'); break;
      case 'startTrace': startTrace(); break;
      case 'reroll': { const S = state.sheet; state.sheet = buildSheet(S.ids, S.per, S.withPre, S.withSol, newSeed()); render(); break; }
      case 'makeSheet': {
        const ids = [...document.querySelectorAll('input[name=pick]:checked')].map((x) => x.value);
        if (!ids.length) { document.getElementById('pickWarn').textContent = '개념을 하나 이상 선택하세요.'; break; }
        state.sheet = buildSheet(ids, Number(document.getElementById('perConcept').value), document.getElementById('withPre').checked, document.getElementById('withSol').checked, newSeed());
        go('sheet'); break;
      }
      default:
    }
  });
  document.addEventListener('change', (e) => {
    const t = state.test; if (state.view !== 'test' || !t) return;
    if (e.target.type === 'radio') {
      const i = Number(e.target.name.slice(1)); t.resp[i] = Number(e.target.value);
      e.target.closest('.choices').querySelectorAll('.choice').forEach((c) => c.classList.toggle('on', c.contains(e.target)));
      updateProgress();
    }
  });
  document.addEventListener('input', (e) => {
    const t = state.test; if (state.view !== 'test' || !t || e.target.dataset.q == null) return;
    t.resp[Number(e.target.dataset.q)] = e.target.value.trim(); updateProgress();
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'pfForm') return; e.preventDefault();
    const err = addProfile(document.getElementById('pfName').value);
    if (err) { document.getElementById('pfWarn').textContent = err; return; }
    render();
  });
  loadProfiles();
  if (me() && me().school) state.school = me().school;
  window.__mathdx = state; // 디버깅용
  render();
})();
