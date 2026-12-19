/* 도형·그래프 그림 (SVG 문자열 생성). 화면과 인쇄(PDF) 모두 같은 그림을 씁니다. */
(function (root) {
  'use strict';
  const INK = '#1d2733', ACC = '#23594c', SOFT = '#dcebe5', FILL = '#9cc5b6', GRID = '#d6d0c2';
  const f = (n) => Math.round(n * 10) / 10;
  const RAD = Math.PI / 180;
  const svg = (w, h, body) => `<svg class="figsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" font-family="'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif" font-size="13" fill="${INK}">${body}</svg>`;
  const ln = (a, b, o = '') => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" ${o}/>`;
  const dash = (a, b) => ln(a, b, 'stroke-dasharray="4 3" stroke-width="1.1"');
  const pg = (pts, fill = 'none') => `<polygon points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const tx = (x, y, t, o = '') => {
    if (t == null || t === '') return '';
    const it = /^[a-zA-Z]$/.test(String(t)) && !/^[A-Z]$/.test(String(t)) ? ' font-style="italic" font-family="Georgia,serif" font-size="15"' : '';
    return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central"${it} ${o}>${t}</text>`;
  };
  const dot = (p, r = 2.6) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${INK}"/>`;
  /** 수학 좌표(y 위쪽)를 그림 상자에 맞춤 */
  function fit(pts, W, H, pad) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min((W - 2 * pad) / ((x1 - x0) || 1), (H - 2 * pad) / ((y1 - y0) || 1));
    const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
    return pts.map((p) => [ox + (p[0] - x0) * s, H - oy - (p[1] - y0) * s]);
  }
  /** 꼭짓점 V에서 VA, VB 사이 각 표시 */
  function arc(V, A, B, label, r = 17) {
    const a1 = Math.atan2(A[1] - V[1], A[0] - V[0]), a2 = Math.atan2(B[1] - V[1], B[0] - V[0]);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
    const s = [V[0] + r * Math.cos(a1), V[1] + r * Math.sin(a1)], e = [V[0] + r * Math.cos(a2), V[1] + r * Math.sin(a2)];
    const mid = a1 + d / 2, L = r + 13 + (Math.abs(d) < 0.7 ? 9 : 0) + (String(label || '').length > 3 ? 4 : 0);
    return `<path d="M${f(s[0])} ${f(s[1])} A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${f(e[0])} ${f(e[1])}" fill="none" stroke="${ACC}" stroke-width="1.3"/>${tx(V[0] + L * Math.cos(mid), V[1] + L * Math.sin(mid), label)}`;
  }
  function rightMark(V, A, B, s = 9) {
    const u = (P) => { const dx = P[0] - V[0], dy = P[1] - V[1], l = Math.hypot(dx, dy) || 1; return [dx / l * s, dy / l * s]; };
    const a = u(A), b = u(B);
    return `<path d="M${f(V[0] + a[0])} ${f(V[1] + a[1])} L${f(V[0] + a[0] + b[0])} ${f(V[1] + a[1] + b[1])} L${f(V[0] + b[0])} ${f(V[1] + b[1])}" fill="none" stroke="${INK}" stroke-width="1"/>`;
  }
  /** 선분 AB 옆에 글자 (ref의 반대쪽) */
  function segLabel(A, B, t, ref, off = 13) {
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (ref && (ref[0] - mx) * nx + (ref[1] - my) * ny > 0) { nx = -nx; ny = -ny; }
    const o = off + (String(t).length > 3 ? 6 : 0);
    return tx(mx + nx * o, my + ny * o, t);
  }
  /** 꼭짓점 이름 (도형 바깥쪽) */
  function vname(Pt, t, ref, off = 13) { if (!t) return ''; const dx = Pt[0] - ref[0], dy = Pt[1] - ref[1], l = Math.hypot(dx, dy) || 1; return tx(Pt[0] + dx / l * off, Pt[1] + dy / l * off, t); }
  const cen = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const tick = (A, B) => { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const l = Math.hypot(nx, ny) || 1; nx = nx / l * 5; ny = ny / l * 5; return ln([mx - nx, my - ny], [mx + nx, my + ny], 'stroke-width="1.2"'); };

  /* ---------- 삼각형 ---------- */
  /** 세 각(도)으로 삼각형. lab: 각 표시 글자 {A,B,C}, names: 꼭짓점 이름, ext: B에서의 외각 글자, eq: 등변 표시 */
  function tri(angA, angB, o = {}) {
    const lab = o.lab || {}, nm = o.names || {};
    const AC = Math.sin(angB * RAD) / Math.sin((angA + angB) * RAD);
    const raw = [[0, 0], [1, 0], [AC * Math.cos(angA * RAD), AC * Math.sin(angA * RAD)]];
    if (o.ext) raw.push([1.45, 0]);
    const W = 250, H = 170, p = fit(raw, W, H, 34), [A, B, C] = p, g = cen([A, B, C]);
    let s = pg([A, B, C], '#fff');
    if (o.ext) { s += ln(B, p[3]); s += arc(B, p[3], C, o.ext); }
    if (o.eq) s += tick(A, C) + tick(B, C);
    if (lab.A) s += arc(A, B, C, lab.A); if (lab.B) s += arc(B, C, A, lab.B); if (lab.C) s += arc(C, A, B, lab.C);
    s += vname(A, nm.A, g) + vname(B, nm.B, g) + vname(C, nm.C, g);
    return svg(W, H, s);
  }
  /** 직각삼각형: 직각이 왼쪽 아래(C). 밑변 a(CB), 높이 b(CA), 빗변 c. 글자만 표시(비율은 대략) */
  function rightTri(a, b, lab = {}, nm = {}) {
    const ratio = Math.max(0.5, Math.min(1.9, b / a));
    const W = 240, H = 170, p = fit([[0, 0], [1, 0], [0, ratio]], W, H, 36), [Cc, B, A] = p, g = cen(p);
    return svg(W, H, pg(p, '#fff') + rightMark(Cc, B, A) + segLabel(Cc, B, lab.a, g) + segLabel(Cc, A, lab.b, g) + segLabel(A, B, lab.c, g) + vname(Cc, nm.C, g) + vname(B, nm.B, g) + vname(A, nm.A, g) + (lab.angA ? arc(A, Cc, B, lab.angA, 20) : '') + (lab.angB ? arc(B, A, Cc, lab.angB, 20) : ''));
  }
  /** 밑변과 높이가 표시된 삼각형 */
  function triBH(lb, lh) {
    const W = 240, H = 160, p = fit([[0, 0], [1.5, 0], [0.95, 0.95]], W, H, 32), [A, B, C] = p, F = [C[0], A[1]];
    return svg(W, H, pg(p, SOFT) + dash(C, F) + rightMark(F, A, C, 8) + segLabel(A, B, lb, C) + tx(C[0] - 7 - String(lh).length * 3.6, (C[1] + F[1]) / 2 + 8, lh));
  }
  /** DE ∥ BC 인 삼각형 */
  function triDE(l) {
    const t = Math.max(0.35, Math.min(0.65, l.t || 0.5));
    const W = 250, H = 180, p = fit([[0.55, 1], [0, 0], [1.25, 0]], W, H, 30), [A, B, C] = p;
    const D = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], E = [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t], g = cen(p);
    return svg(W, H, pg(p, '#fff') + ln(D, E) + segLabel(A, D, l.AD, g) + segLabel(D, B, l.DB, g) + segLabel(A, E, l.AE, g) + segLabel(E, C, l.EC, g)
      + vname(A, 'A', g) + vname(B, 'B', g) + vname(C, 'C', g) + tx(D[0] - 11, D[1] - 3, 'D') + tx(E[0] + 11, E[1] - 3, 'E'));
  }

  /* ---------- 사각형 ---------- */
  function rect(a, b, la, lb) {
    const ratio = Math.max(0.45, Math.min(1.6, b / a));
    const W = 270, H = 160, p = fit([[0, 0], [1, 0], [1, ratio], [0, ratio]], W, H, 48);
    return svg(W, H, pg(p, SOFT) + [0, 1, 2, 3].map((i) => rightMark(p[i], p[(i + 1) % 4], p[(i + 3) % 4], 7)).join('') + tx((p[0][0] + p[1][0]) / 2, p[0][1] + 15, la) + tx(p[1][0] + 10 + String(lb).length * 3.6, (p[1][1] + p[2][1]) / 2, lb));
  }
  function pgram(ang, la, lb, o = {}) {
    const a = Math.max(48, Math.min(132, ang)) * RAD, h = 0.62, sx = h / Math.tan(a);
    const W = 250, H = 150, p = fit([[0, 0], [1.2, 0], [1.2 + sx, h], [sx, h]], W, H, 34), [A, B, C, D] = p, g = cen(p);
    let s = pg(p, '#fff') + (la ? arc(A, B, D, la) : '') + (lb ? arc(B, C, A, lb) : '');
    if (o.base) s += tx((A[0] + B[0]) / 2, A[1] + 15, o.base);
    if (o.height) { const F = [D[0], A[1]]; s += dash(D, F) + rightMark(F, A[0] < F[0] ? A : B, D, 7) + tx(D[0] + 8 + String(o.height).length * 3.6, (D[1] + F[1]) / 2, o.height); }
    if (o.names) s += ['A', 'B', 'C', 'D'].map((n, i) => vname(p[i], n, g)).join('');
    return svg(W, H, s);
  }

  /* ---------- 직선과 각 ---------- */
  /** 평행선 l, m과 한 직선. at: 위쪽 교점의 표시 위치('ur','ul','lr','ll'), 아래 교점은 항상 오른쪽 위에 x */
  function parallel(ang, at, la, lx = 'x') {
    const a = Math.max(48, Math.min(132, ang)) * RAD, W = 250, H = 180, y1 = 58, y2 = 128, cx = 125;
    const dx = Math.cos(a), dy = -Math.sin(a); // 화면 좌표에서 위쪽 방향
    const P = [cx + dx * ((y1 - 93) / dy), y1], Q = [cx + dx * ((y2 - 93) / dy), y2];
    const up = (V) => [V[0] + dx * 40, V[1] + dy * 40], dn = (V) => [V[0] - dx * 40, V[1] - dy * 40], rt = (V) => [V[0] + 40, V[1]], lf = (V) => [V[0] - 40, V[1]];
    const T0 = [cx + dx * ((14 - 93) / dy), 14], T1 = [cx + dx * ((170 - 93) / dy), 170];
    const pos = { ur: [rt, up], ul: [up, lf], ll: [lf, dn], lr: [dn, rt] }[at];
    return svg(W, H, ln([18, y1], [232, y1]) + ln([18, y2], [232, y2]) + ln(T0, T1) + tx(240, y1, 'l') + tx(240, y2, 'm')
      + arc(P, pos[0](P), pos[1](P), la, 15) + arc(Q, rt(Q), up(Q), lx, 15));
  }
  /** 한 점에서 만나는 두 직선. 오른쪽 각에 la, where('left'|'top')에 x */
  function cross(ang, la, where) {
    const a = Math.max(40, Math.min(140, ang)) * RAD, W = 230, H = 160, O = [115, 80], dx = Math.cos(a) * 95, dy = -Math.sin(a) * 95;
    const R = [O[0] + 95, O[1]], L = [O[0] - 95, O[1]], U = [O[0] + dx * 0.8, O[1] + dy * 0.8], Dn = [O[0] - dx * 0.8, O[1] - dy * 0.8];
    return svg(W, H, ln(L, R) + ln(U, Dn) + arc(O, R, U, la, 18) + (where === 'left' ? arc(O, L, Dn, 'x', 18) : arc(O, U, L, 'x', 18)));
  }

  /* ---------- 원 ---------- */
  const circ = (O, r, fill = 'none') => `<circle cx="${O[0]}" cy="${O[1]}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
  const onC = (O, r, deg) => [O[0] + r * Math.cos(deg * RAD), O[1] - r * Math.sin(deg * RAD)];
  function circleR(label, isDiameter) {
    const O = [90, 85], r = 62, A = onC(O, r, 0), B = onC(O, r, 180);
    return svg(180, 170, circ(O, r, SOFT) + dot(O) + (isDiameter ? ln(B, A) + tx(O[0], O[1] - 12, label) : ln(O, A) + tx(O[0] + r / 2, O[1] - 12, label)) + tx(O[0] - 2, O[1] + 13, isDiameter ? '' : ''));
  }
  function sector(th, lr, lth) {
    const t = Math.max(30, Math.min(150, th)), O = t > 90 ? [120, 140] : [40, 140], r = 100, A = onC(O, r, 0), B = onC(O, r, t);
    return svg(t > 90 ? 240 : 170, 160, `<path d="M${O[0]} ${O[1]} L${f(A[0])} ${f(A[1])} A${r} ${r} 0 0 0 ${f(B[0])} ${f(B[1])} Z" fill="${SOFT}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + arc(O, A, B, lth, 20) + tx((O[0] + A[0]) / 2, O[1] + 13, lr));
  }
  /** 현과 중심 사이의 거리 */
  function chord(lr, ld, lc) {
    const O = [100, 82], r = 66, d = 34, h = Math.sqrt(r * r - d * d), M = [O[0], O[1] + d], A = [O[0] - h, O[1] + d], B = [O[0] + h, O[1] + d];
    return svg(200, 170, circ(O, r) + ln(A, B) + dash(O, M) + ln(O, B, 'stroke-width="1.2"') + rightMark(M, O, B, 7) + dot(O) + tx(O[0] - 10, O[1] - 6, 'O') + tx(M[0] - 14, (O[1] + M[1]) / 2, ld) + segLabel(O, B, lr, M, 12) + tx(O[0], A[1] + 14, lc));
  }
  /** 중심각과 원주각 */
  function inscribed(lc, li) {
    const O = [100, 88], r = 68, A = onC(O, r, 215), B = onC(O, r, 325), Pt = onC(O, r, 85);
    return svg(200, 175, circ(O, r) + ln(O, A) + ln(O, B) + ln(Pt, A) + ln(Pt, B) + dot(O) + tx(O[0], O[1] - 11, 'O') + arc(O, A, B, lc, 14) + arc(Pt, A, B, li, 22)
      + vname(A, 'A', O) + vname(B, 'B', O) + vname(Pt, 'P', O));
  }
  function cyclic(lA, lC) {
    const O = [100, 86], r = 66, p = [onC(O, r, 110), onC(O, r, 200), onC(O, r, 300), onC(O, r, 20)];
    return svg(200, 172, circ(O, r) + pg(p) + arc(p[0], p[1], p[3], lA, 15) + arc(p[2], p[3], p[1], lC, 15) + ['A', 'B', 'C', 'D'].map((n, i) => vname(p[i], n, O)).join(''));
  }
  function tangent(lr, lpo, lpa) {
    const O = [72, 100], r = 52, Pt = [228, 100], th = Math.acos(r / (Pt[0] - O[0])), A = [O[0] + r * Math.cos(th), O[1] - r * Math.sin(th)];
    return svg(250, 165, circ(O, r) + ln(O, Pt) + ln(O, A) + ln(Pt, A) + rightMark(A, O, Pt, 7) + dot(O) + tx(O[0] - 10, O[1] + 4, 'O') + tx(Pt[0] + 10, Pt[1], 'P') + vname(A, 'A', O, 12)
      + segLabel(O, A, lr, Pt, 11) + tx((O[0] + Pt[0]) / 2 + 10, O[1] + 14, lpo) + segLabel(A, Pt, lpa, O, 12));
  }

  /* ---------- 입체도형 ---------- */
  function cuboid(la, lb, lc) {
    const x = 26, y = 62, w = 118, h = 74, ox = 46, oy = -32, F = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], Bk = F.map((p) => [p[0] + ox, p[1] + oy]);
    return svg(240, 165, pg([F[0], F[1], Bk[1], Bk[0]], SOFT) + pg([F[1], F[2], Bk[2], Bk[1]], '#cfe2da') + pg(F, '#fff') + dash(F[3], Bk[3]) + dash(Bk[3], Bk[0]) + dash(Bk[3], Bk[2])
      + tx(x + w / 2, y + h + 14, la) + tx(x + w + ox / 2 + 16, y + h + oy / 2 + 10, lb) + tx(x + w + ox + 10 + String(lc).length * 3.6, y + oy + h / 2, lc));
  }
  function cylinder(lr, lh) {
    const cx = 84, rx = 54, ry = 15, yt = 44, yb = 138;
    return svg(210, 165, `<path d="M${cx - rx} ${yt} L${cx - rx} ${yb} A${rx} ${ry} 0 0 0 ${cx + rx} ${yb} L${cx + rx} ${yt}" fill="${SOFT}" stroke="${INK}" stroke-width="1.5"/><ellipse cx="${cx}" cy="${yt}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="1.5"/><path d="M${cx - rx} ${yb} A${rx} ${ry} 0 0 1 ${cx + rx} ${yb}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="4 3"/>`
      + ln([cx, yt], [cx + rx, yt], 'stroke-width="1.2"') + dot([cx, yt], 2.2) + tx(cx + rx / 2, yt - ry - 10, lr) + tx(cx + rx + 12 + String(lh).length * 3.6, (yt + yb) / 2, lh));
  }
  function cone(lr, lh) {
    const cx = 84, rx = 54, ry = 15, yt = 16, yb = 124;
    return svg(210, 165, `<path d="M${cx - rx} ${yb} L${cx} ${yt} L${cx + rx} ${yb} A${rx} ${ry} 0 0 1 ${cx - rx} ${yb}" fill="${SOFT}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${cx - rx} ${yb} A${rx} ${ry} 0 0 1 ${cx + rx} ${yb}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="4 3"/>`
      + dash([cx, yt], [cx, yb]) + dash([cx, yb], [cx + rx, yb]) + rightMark([cx, yb], [cx, yt], [cx + rx, yb], 7) + tx(cx + rx / 2, yb + ry + 13, lr) + tx(cx - 8 - String(lh).length * 3.6, (yt + yb) / 2 + 26, lh));
  }

  /* ---------- 좌표평면 ---------- */
  /** o: {R, points:[{x,y,n}], poly:[[x,y]], line:{m,b}, parab:{a,p,q}} */
  function coord(o) {
    const R = o.R || 5, c = o.cell || 17, S = (2 * R + 2) * c, O = S / 2, X = (x) => O + x * c, Y = (y) => O - y * c;
    let s = `<defs><clipPath id="cp${S}"><rect x="${c / 2}" y="${c / 2}" width="${S - c}" height="${S - c}"/></clipPath></defs>`;
    for (let i = -R; i <= R; i++) s += `<line x1="${X(i)}" y1="${Y(-R)}" x2="${X(i)}" y2="${Y(R)}" stroke="${GRID}" stroke-width="0.8"/><line x1="${X(-R)}" y1="${Y(i)}" x2="${X(R)}" y2="${Y(i)}" stroke="${GRID}" stroke-width="0.8"/>`;
    s += `<path d="M${c * 0.4} ${O} L${S - c * 0.4} ${O} M${S - c * 0.4 - 5} ${O - 4} L${S - c * 0.4} ${O} L${S - c * 0.4 - 5} ${O + 4} M${O} ${S - c * 0.4} L${O} ${c * 0.4} M${O - 4} ${c * 0.4 + 5} L${O} ${c * 0.4} L${O + 4} ${c * 0.4 + 5}" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
    s += tx(S - c * 0.35, O + 12, 'x') + tx(O + 11, c * 0.45, 'y') + tx(O + 7, O + 11, 'O', 'font-size="11"');
    for (let i = -R; i <= R; i++) { if (i === 0 || (R > 5 && i % 2)) continue; s += (i === 1 ? '' : tx(X(i), O + 10, String(i).replace('-', '−'), 'font-size="9.5" fill="#6b7480"')) + tx(O - 9, Y(i), String(i).replace('-', '−'), 'font-size="9.5" fill="#6b7480"'); }
    let g = '';
    if (o.poly) g += `<polygon points="${o.poly.map((p) => `${X(p[0])},${Y(p[1])}`).join(' ')}" fill="${SOFT}" fill-opacity="0.8" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
    if (o.line) g += `<line x1="${X(-R - 1)}" y1="${Y(o.line.m * (-R - 1) + o.line.b)}" x2="${X(R + 1)}" y2="${Y(o.line.m * (R + 1) + o.line.b)}" stroke="${ACC}" stroke-width="2"/>`;
    if (o.parab) { const pts = []; for (let x = -R - 1; x <= R + 1; x += 0.1) pts.push(`${f(X(x))},${f(Y(o.parab.a * (x - o.parab.p) ** 2 + o.parab.q))}`); g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${ACC}" stroke-width="2"/>`; }
    s += `<g clip-path="url(#cp${S})">${g}</g>`;
    (o.points || []).forEach((p) => { s += dot([X(p.x), Y(p.y)], 3.2) + (p.n ? tx(X(p.x) + (p.dx == null ? 10 : p.dx), Y(p.y) + (p.dy == null ? -10 : p.dy), p.n, 'font-weight="700"') : ''); });
    return svg(S, S, s);
  }

  /* ---------- 통계 그래프 ---------- */
  function axes(W, H, x0, y0, top, step, max, unit) {
    let s = '';
    for (let v = 0; v <= max; v += step) { const y = y0 - (v / max) * (y0 - top); s += `<line x1="${x0}" y1="${f(y)}" x2="${W - 12}" y2="${f(y)}" stroke="${v ? GRID : INK}" stroke-width="${v ? 0.8 : 1.4}"/>` + tx(x0 - 13, y, v, 'font-size="11"'); }
    return s + ln([x0, y0], [x0, top - 8], 'stroke-width="1.4"') + tx(x0 - 8, top - 16, unit, 'font-size="11"');
  }
  function bar(labels, vals, unit, step) {
    const W = 270, H = 190, x0 = 40, y0 = 158, top = 30, max = (Math.ceil(Math.max(...vals) / step) + 1) * step, bw = (W - 12 - x0) / labels.length;
    return svg(W, H, axes(W, H, x0, y0, top, step, max, unit) + labels.map((l, i) => { const h = (vals[i] / max) * (y0 - top), x = x0 + bw * i + bw * 0.22; return `<rect x="${f(x)}" y="${f(y0 - h)}" width="${f(bw * 0.56)}" height="${f(h)}" fill="${FILL}" stroke="${INK}" stroke-width="1.2"/>` + tx(x + bw * 0.28, y0 + 14, l, 'font-size="12"'); }).join(''));
  }
  function lineChart(labels, vals, unit, step) {
    const W = 270, H = 190, x0 = 40, y0 = 158, top = 30, max = (Math.ceil(Math.max(...vals) / step) + 1) * step, bw = (W - 12 - x0) / labels.length;
    const pts = vals.map((v, i) => [x0 + bw * (i + 0.5), y0 - (v / max) * (y0 - top)]);
    return svg(W, H, axes(W, H, x0, y0, top, step, max, unit) + pts.map((p) => `<line x1="${f(p[0])}" y1="${y0}" x2="${f(p[0])}" y2="${top}" stroke="${GRID}" stroke-width="0.8"/>`).join('')
      + `<polyline points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')}" fill="none" stroke="${ACC}" stroke-width="2"/>` + pts.map((p, i) => dot(p, 3.2) + tx(p[0], y0 + 14, labels[i], 'font-size="12"')).join(''));
  }
  function hist(edges, freqs, xunit, yunit) {
    const W = 280, H = 195, x0 = 40, y0 = 158, top = 30, max = Math.max(...freqs) + 2 - (Math.max(...freqs) % 2), bw = (W - 40 - x0) / freqs.length;
    return svg(W, H, axes(W, H, x0, y0, top, 2, max, yunit) + freqs.map((v, i) => { const h = (v / max) * (y0 - top); return `<rect x="${f(x0 + 12 + bw * i)}" y="${f(y0 - h)}" width="${f(bw)}" height="${f(h)}" fill="${FILL}" stroke="${INK}" stroke-width="1.2"/>`; }).join('')
      + edges.map((e, i) => tx(x0 + 12 + bw * i, y0 + 13, e, 'font-size="11"')).join('') + tx(W - 12, y0 + 13, xunit, 'font-size="11"'));
  }
  function box(v, lo, hi, step) {
    const W = 280, H = 110, x0 = 22, x1 = W - 22, X = (t) => x0 + ((t - lo) / (hi - lo)) * (x1 - x0), y = 40, bh = 30, ay = 84;
    let s = ln([x0 - 8, ay], [x1 + 8, ay], 'stroke-width="1.3"');
    for (let t = lo; t <= hi; t += step) s += ln([X(t), ay - 4], [X(t), ay + 4], 'stroke-width="1.1"') + tx(X(t), ay + 15, t, 'font-size="11"');
    s += ln([X(v[0]), y], [X(v[1]), y]) + ln([X(v[3]), y], [X(v[4]), y]) + ln([X(v[0]), y - 8], [X(v[0]), y + 8]) + ln([X(v[4]), y - 8], [X(v[4]), y + 8])
      + `<rect x="${f(X(v[1]))}" y="${y - bh / 2}" width="${f(X(v[3]) - X(v[1]))}" height="${bh}" fill="${SOFT}" stroke="${INK}" stroke-width="1.5"/>` + ln([X(v[2]), y - bh / 2], [X(v[2]), y + bh / 2], `stroke="${ACC}" stroke-width="2.2"`);
    v.forEach((t) => { s += `<line x1="${f(X(t))}" y1="${y + bh / 2 + 3}" x2="${f(X(t))}" y2="${ay - 5}" stroke="${GRID}" stroke-width="0.9" stroke-dasharray="2 2"/>`; });
    return svg(W, H, s);
  }

  /* ---------- 초등 ---------- */
  function clock(h, m) {
    const O = [80, 80], r = 66; let s = circ(O, r, '#fff') + circ(O, r - 4, 'none').replace('stroke-width="1.5"', 'stroke-width="0.6"');
    for (let i = 0; i < 60; i++) { const a = i * 6 * RAD, big = i % 5 === 0, r1 = r - (big ? 9 : 5); s += `<line x1="${f(O[0] + r1 * Math.sin(a))}" y1="${f(O[1] - r1 * Math.cos(a))}" x2="${f(O[0] + (r - 2) * Math.sin(a))}" y2="${f(O[1] - (r - 2) * Math.cos(a))}" stroke="${INK}" stroke-width="${big ? 1.4 : 0.6}"/>`; }
    for (let i = 1; i <= 12; i++) { const a = i * 30 * RAD; s += tx(O[0] + (r - 19) * Math.sin(a), O[1] - (r - 19) * Math.cos(a), i, 'font-size="13" font-weight="700"'); }
    const ha = ((h % 12) + m / 60) * 30 * RAD, ma = m * 6 * RAD;
    s += `<line x1="${O[0]}" y1="${O[1]}" x2="${f(O[0] + 30 * Math.sin(ha))}" y2="${f(O[1] - 30 * Math.cos(ha))}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="${O[0]}" y1="${O[1]}" x2="${f(O[0] + 47 * Math.sin(ma))}" y2="${f(O[1] - 47 * Math.cos(ma))}" stroke="${ACC}" stroke-width="2.4" stroke-linecap="round"/>` + dot(O, 3.5);
    return svg(160, 160, s);
  }
  function fracBar(n, d) {
    const w = 208 / d; let s = '';
    for (let i = 0; i < d; i++) s += `<rect x="${f(6 + i * w)}" y="8" width="${f(w)}" height="38" fill="${i < n ? FILL : '#fff'}" stroke="${INK}" stroke-width="1.4"/>`;
    return svg(220, 54, s);
  }
  function fracCircle(n, d) {
    const O = [70, 70], r = 58; let s = '';
    for (let i = 0; i < d; i++) { const a = onC(O, r, 90 - (360 / d) * i), b = onC(O, r, 90 - (360 / d) * (i + 1)); s += `<path d="M${O[0]} ${O[1]} L${f(a[0])} ${f(a[1])} A${r} ${r} 0 0 1 ${f(b[0])} ${f(b[1])} Z" fill="${i < n ? FILL : '#fff'}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`; }
    return svg(140, 140, s);
  }

  root.MathFig = { tri, rightTri, triBH, triDE, rect, pgram, parallel, cross, circleR, sector, chord, inscribed, cyclic, tangent, cuboid, cylinder, cone, coord, bar, lineChart, hist, box, clock, fracBar, fracCircle };
})(typeof window !== 'undefined' ? window : globalThis);
