/* forms.js — 학생 서류(결석신고서·교외체험학습 신청서·대리 인솔 위임장·결과보고서) 공용 규칙과 학교 서식 그리기. */
/* 학생 웹앱(student.html)과 교사 출석부 웹앱(index.html [서류함])이 함께 쓴다. 서식 모양은 school-forms.js(SCHOOL_FORMS). */
/* 이 파일은 아무 데도 보내지 않는다. 학생 자료는 칸 값으로만 다루고, 그림은 data:image(png/jpeg)만 받아 그린다. */
(function (root) {
  'use strict';

  const KIND = { absence: '결석신고서', 'field-apply': '교외체험학습 신청서', 'field-report': '교외체험학습 결과보고서', 'field-proxy': '대리 인솔 위임장' };
  const ATT = ['결석', '지각', '조퇴', '결과'];
  const AKIND = ['질병', '미인정', '기타', '출석인정'];
  const ASUB = ['경조사', '법정감염병', '생리통', '기타'];
  const LEARN = ['가족행사 참여', '주제가 있는 체험학습', '가정학습', '기타 체험활동'];
  /* 학생이 고르는 학습 형태(교사 결정 2026-12-04: 가정학습은 지금 안 받음 → 학생 화면에 안 보임, 인쇄 서식에는 원본대로 '가정학습( )'이 남음) */
  const LEARN_PICK = LEARN.filter((x) => x !== '가정학습');
  const FACE = '본인임을 확인할 수 있게 얼굴이 정면으로 또렷이 나와야 해요(모자·마스크·선글라스·멀리서 찍은 사진 안 됨). 보호자도 함께 나오게 찍어 주세요.';

  /* ── 날짜(칸 값은 'YYYY-MM-DD') ────────────────────────── */
  const pad = (n) => String(n).padStart(2, '0');
  const DAYS = '일월화수목금토';
  function dateOf(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoOf(new Date());
  const addDays = (iso, n) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
  const isWeekend = (iso) => { const d = dateOf(iso); return !!d && (d.getDay() === 0 || d.getDay() === 6); };
  function weekdays(from, to) {
    const a = dateOf(from), b = dateOf(to);
    if (!a || !b || b < a) return [];
    const out = [];
    for (const d = a; d <= b && out.length < 62; d.setDate(d.getDate() + 1)) if (d.getDay() % 6) out.push(isoOf(d));
    return out;
  }
  /* away: 학생이 결석한 날(ISO) — 서류 날짜는 학교에 온 날이어야 해서 건너뛴다(교사 요청 2026-12-17). 너무 멀리 가지 않게 60일까지 */
  const skipOf = (away) => new Set([].concat(away || []).filter((x) => typeof x === 'string'));
  const nextSchoolDay = (iso, away) => { const no = skipOf(away); let d = addDays(iso, 1); for (let i = 0; i < 60 && (isWeekend(d) || no.has(d)); i++) d = addDays(d, 1); return d; };
  const prevSchoolDay = (iso, away) => { const no = skipOf(away); let d = addDays(iso, -1); for (let i = 0; i < 60 && (isWeekend(d) || no.has(d)); i++) d = addDays(d, -1); return d; };
  const dayName = (iso) => DAYS[dateOf(iso).getDay()];
  const md = (iso) => { const d = dateOf(iso); return d ? `${d.getMonth() + 1}월 ${d.getDate()}일` : ''; };
  const short = (iso) => { const d = dateOf(iso); return d ? `${d.getMonth() + 1}/${d.getDate()}` : ''; };
  const range = (from, to) => (!from ? '' : !to || to === from ? short(from) : `${short(from)}~${short(to)}`);
  /* 결석신고서·결과보고서 날짜 = 끝난 다음 등교일(토·일 건너뜀), 학생이 학교에 온 날(교사 결정 2026-11-13). 학생은 못 바꾸고,
     공휴일·재량휴업일은 모르니 선생님이 인쇄 전에 바꾼다(f.dateFix, 선생님 화면 메모리만). 이미 낸 서류도 인쇄할 때 이 날짜.
     f.away = 선생님 출석부에 그 학생이 결석으로 적힌 날(선생님 화면이 인쇄 때 넣음, 저장 안 함) — 그날은 건너뛴다(교사 요청 2026-12-17) */
  function schoolDate(kind, f) {
    f = f || {};
    if (kind === 'absence') { const end = (f.att || '결석') === '결석' ? f.to : f.from; return dateOf(end) ? nextSchoolDay(end, f.away) : ''; }
    if (kind === 'field-report') { const end = f.unit === 'half' ? f.halfDate : f.to; return dateOf(end) ? nextSchoolDay(end, f.away) : ''; }
    /* 교외체험학습 신청서(·대리 인솔 위임장) 날짜 = 시작 전 마지막 등교일(교사 결정 2026-12-07: 최소 하루 전에 낸 것으로, 학교에 온 날) */
    if (kind === 'field-apply' || kind === 'field-proxy') { const start = f.unit === 'half' ? f.halfDate : f.from; return dateOf(start) ? prevSchoolDay(start, f.away) : ''; }
    return f.date || '';
  }
  const printDate = (kind, f) => (dateOf(f.dateFix) ? f.dateFix : schoolDate(kind, f) || f.date || '');
  function fixDate(kind, f) { if ((kind === 'absence' || kind === 'field-report' || kind === 'field-apply') && f) { const d = schoolDate(kind, f); if (d) f.date = d; } return f; }
  /* 결석신고서 제출 날짜: 결석이 끝난 다음 날 이후, 학교 나온 날(주말 아님) */
  function submitDateProblem(to, date) {
    if (!dateOf(date)) return '제출 날짜를 골라 주세요.';
    if (dateOf(to) && date <= to) return '제출 날짜는 결석한 다음 날 이후여야 해요(학교에 나온 날).';
    if (isWeekend(date)) return '제출 날짜가 주말이에요. 학교에 나온 날을 골라 주세요.';
    return '';
  }

  /* ── 학생 확인 ─────────────────────────────────────────── */
  const normName = (s) => String(s || '').replace(/\s+/g, '');
  const classParts = (cls) => { const m = /^(\d)-(\d{1,2})$/.exec(String(cls || '')); return m ? { g: +m[1], c: +m[2] } : null; };
  const hakbunOf = (cls, no) => { const p = classParts(cls); return p ? `${p.g}${p.c}${pad(+no)}` : ''; };
  /* 학번 4자리(1307) 또는 5자리(10307) → 반·번호. 반 QR의 반과 다르면 null */
  function parseHakbun(s, cls) {
    const t = String(s || '').replace(/\D/g, '');
    const p = classParts(cls);
    if (!p) return null;
    let g, c, no;
    if (t.length === 5) [g, c, no] = [+t[0], +t.slice(1, 3), +t.slice(3)];
    else if (t.length === 4) [g, c, no] = [+t[0], +t[1], +t.slice(2)];
    else return null;
    if (g !== p.g || c !== p.c || !no) return null;
    return { no: String(no) };
  }
  /* 반 비밀값 + 번호 + 이름 → 16자리(다리는 이 값만 명단으로 가진다) */
  async function stuHash(k, no, name) {
    const data = new TextEncoder().encode(`${k}|${String(+no)}|${normName(name)}`);
    const buf = await (root.crypto || globalThis.crypto).subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  }
  const telOk = (s) => /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(String(s || '').trim());
  const imgOk = (s) => typeof s === 'string' && s.length < 4e6 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);

  /* ── 서식 안의 칸(경로) ─────────────────────────────────── */
  /* 경로: 맨 위 문단 'p3', 표 't0', 표 칸 문단 't0.r2c1.p0', 칸 안 표 't8.r0c0.t5.r0c0.p0', 글상자 안 문단 'x6.p0' */
  const FORMS = () => root.SCHOOL_FORMS || {};
  function walk(blocks, prefix, fn) {
    (blocks || []).forEach((b, i) => {
      if (b.t === 'tbl') { const tp = `${prefix}t${i}`; fn(b, tp); b.cells.forEach((c) => walk(c.body, `${tp}.r${c.r}c${c.c}.`, fn)); }
      else if (b.t === 'box') { const xp = `${prefix}x${i}`; fn(b, xp); walk(b.body, `${xp}.`, fn); }
      else fn(b, `${prefix}p${i}`);
    });
  }
  function paths(kind) { const m = {}; walk((FORMS()[kind] || {}).blocks, '', (b, p) => { if (b.t === 'p') m[p] = b.text; }); return m; }
  const origCache = {};
  const orig = (kind, path) => (origCache[kind] || (origCache[kind] = paths(kind)))[path];
  /* 증빙서류 칸: 결석 종류마다 서식 칸(□ 진료확인서 …)에서 이름을 읽는다 */
  const PROOF_CELL = { 질병: 't0.r8c1', 인정결석: 't0.r8c2', 인정: 't0.r8c6', 기타: 't0.r8c10' };
  function proofGroup(f) {
    if (f.kind === '질병') return '질병';
    if (f.kind === '기타') return '기타';
    if (f.kind === '출석인정') return (f.att || '결석') === '결석' ? '인정결석' : '인정';
    return '';
  }
  const proofLabel = (t) => String(t).replace(/^[□▢]\s*/, '').replace(/\(\s*\)\s*$/, '').trim();
  function proofsFor(f) {
    const cell = PROOF_CELL[proofGroup(f)];
    if (!cell) return [];
    return Object.entries(paths('absence')).filter(([p, t]) => p.startsWith(`${cell}.`) && /^[□▢]/.test(t)).map(([, t]) => proofLabel(t));
  }
  const needsGuardianNote = (f) => (f.proofs || []).some((p) => p.startsWith('보호자확인서'));

  /* ── 검사(제출 전) ─────────────────────────────────────── */
  const blank = (v) => !String(v ?? '').trim();
  function problems(doc) {
    const f = doc.f || {}, out = [];
    const need = (k, msg) => { if (blank(k.split('.').reduce((o, x) => (o || {})[x], f))) out.push({ k, msg }); };
    const sig = (k, who) => { if (!imgOk((f.sig || {})[k])) out.push({ k: `sig.${k}`, msg: `${who} 서명을 해 주세요.` }); };
    const days = (from, to) => {
      if (!dateOf(from)) out.push({ k: 'from', msg: '시작 날짜를 골라 주세요.' });
      else if (!dateOf(to)) out.push({ k: 'to', msg: '끝 날짜를 골라 주세요.' });
      else if (to < from) out.push({ k: 'to', msg: '끝 날짜가 시작보다 앞이에요.' });
      else if (!weekdays(from, to).length) out.push({ k: 'from', msg: '기간에 평일이 없어요.' });
    };
    const period = () => {
      if (f.unit === 'half') {
        if (!dateOf(f.halfDate)) out.push({ k: 'halfDate', msg: '반일 체험 날짜를 골라 주세요.' });
        if (!(+f.p1 >= 1 && +f.p2 >= +f.p1 && +f.p2 <= 9)) out.push({ k: 'p1', msg: '몇 교시부터 몇 교시까지인지 적어 주세요.' });
      } else days(f.from, f.to);
    };
    const people = () => {
      need('gName', '보호자 이름을 적어 주세요.'); need('gRel', '보호자 관계를 적어 주세요.');
      if (!telOk(f.gTel)) out.push({ k: 'gTel', msg: '보호자 연락처를 010-0000-0000처럼 적어 주세요.' });
    };
    if (doc.kind === 'absence') {
      if (!ATT.includes(f.att)) out.push({ k: 'att', msg: '결석·지각·조퇴·결과 중 하나를 골라 주세요.' });
      if (!AKIND.includes(f.kind)) out.push({ k: 'kind', msg: '결석 종류를 골라 주세요.' });
      if (f.kind === '출석인정' && !ASUB.includes(f.sub)) out.push({ k: 'sub', msg: '출석인정 세부(경조사·법정감염병·생리통·기타)를 골라 주세요.' });
      if ((f.att || '결석') === '결석') days(f.from, f.to); else if (!dateOf(f.from)) out.push({ k: 'from', msg: '날짜를 골라 주세요.' });
      if (String(f.reason || '').trim().length < 10) out.push({ k: 'reason', msg: '결석 사유를 구체적으로(10자 이상) 써 주세요.' });
      if (proofGroup(f) && !(f.proofs || []).length) out.push({ k: 'proofs', msg: '낼 증빙서류를 골라 주세요.' });
      if ((f.proofs || []).includes('기타') && blank(f.proofEtc)) out.push({ k: 'proofEtc', msg: '기타 증빙서류 이름을 적어 주세요.' });
      if (needsGuardianNote(f) && String(f.guardianNote || '').trim().length < 10) out.push({ k: 'guardianNote', msg: '보호자 확인서를 보호자가 구체적으로(10자 이상) 써 주세요.' });
      if (!dateOf(f.cDate) || !/^\d{1,2}:\d{2}$/.test(f.cTime || '')) out.push({ k: 'cDate', msg: '보호자 연락 날짜·시각을 적어 주세요.' });
      need('parentName', '보호자 이름을 적어 주세요.');
      sig('stu', '학생'); sig('par', '보호자');
    }
    if (doc.kind === 'field-apply') {
      period();
      if (!f.checked) out.push({ k: 'checked', msg: '세부 규정·불허 기간을 확인했는지 체크해 주세요.' });
      if (!LEARN_PICK.includes(f.form)) out.push({ k: 'form', msg: f.form === '가정학습' ? '가정학습은 지금 받지 않아요. 다른 학습 형태를 골라 주세요.' : '학습 형태를 골라 주세요.' });
      need('purpose', '목적을 적어 주세요.'); need('dest', '목적지를 적어 주세요.');
      people();
      if (f.proxy) {
        need('lName', '인솔자 이름을 적어 주세요.'); need('lRel', '인솔자 관계를 적어 주세요.');
        if (!telOk(f.lTel)) out.push({ k: 'lTel', msg: '인솔자 연락처를 010-0000-0000처럼 적어 주세요.' });
        const px = f.px || {};
        if (String(px.reason || '').trim().length < 10) out.push({ k: 'px.reason', msg: '대리 인솔 위임장: 대리 인솔 사유를 구체적으로(10자 이상) 써 주세요.' });
        need('px.lAddr', '대리 인솔 위임장: 인솔자 주소를 적어 주세요.');
        if (!px.agree) out.push({ k: 'px.agree', msg: '대리 인솔 위임장: 인솔자 개인정보 수집·이용 동의가 필요해요.' });
        if (!imgOk(px.sigLead)) out.push({ k: 'px.sigLead', msg: '대리 인솔 위임장: 대리 인솔자 서명을 받아 주세요.' });
      }
      need('plan', '체험학습 계획을 적어 주세요.');
      if (!f.agree) out.push({ k: 'agree', msg: '확인 사항에 동의해 주세요.' });
      if (!dateOf(f.date)) out.push({ k: 'date', msg: '신청 날짜를 골라 주세요.' });
      sig('stu', '학생'); sig('par', '보호자');
    }
    if (doc.kind === 'field-report') {
      period();
      if (!LEARN_PICK.includes(f.form)) out.push({ k: 'form', msg: f.form === '가정학습' ? '가정학습은 지금 받지 않아요. 다른 학습 형태를 골라 주세요.' : '학습 형태를 골라 주세요.' });
      need('purpose', '목적을 적어 주세요.'); need('dest', '목적지를 적어 주세요.');
      people();
      need('place', '어디에서 했는지(장소) 적어 주세요.');
      const want = f.unit === 'half' ? (dateOf(f.halfDate) ? [f.halfDate] : []) : weekdays(f.from, f.to);
      const got = Object.fromEntries([].concat(f.days || []).map((d) => [d.date, d]));
      for (const d of want) {
        const e = got[d] || {};
        if (String(e.text || '').trim().length < 10) out.push({ k: `day.${d}`, msg: `${md(d)} 체험 내용을 구체적으로(10자 이상) 써 주세요.` });
        if (!imgOk(e.photo)) out.push({ k: `photo.${d}`, msg: `${md(d)} 사진을 한 장 올려 주세요.` });
      }
      if (String(f.feel || '').trim().length < 10) out.push({ k: 'feel', msg: '소감을 10자 이상 써 주세요.' });
      sig('stu', '학생'); sig('par', '보호자');
    }
    return out;
  }

  /* 교사 목록·출결 연결용 요약(이름·사유 없음) */
  function meta(doc) {
    const f = doc.f || {};
    const half = f.unit === 'half' && doc.kind !== 'absence';
    const from = half ? f.halfDate : f.from;
    const to = half ? f.halfDate : (doc.kind === 'absence' && (f.att || '결석') !== '결석') ? f.from : f.to;
    return { from: from || '', to: to || from || '', att: doc.kind === 'absence' ? f.att || '결석' : '결석', n: doc.kind === 'field-report' ? [].concat(f.days || []).filter((d) => imgOk(d.photo)).length : 0, proxy: doc.kind === 'field-apply' && !!f.proxy };
  }
  function summary(doc) {
    const f = doc.f || {}, m = meta(doc);
    if (doc.kind === 'absence') return `${range(m.from, m.to)} ${f.kind || ''}${m.att}`.trim();
    return `${range(m.from, m.to)} ${f.form || '교외체험학습'}${m.proxy ? ' · 대리 인솔' : ''}${doc.kind === 'field-report' ? ` · 사진 ${m.n}장` : ''}`;
  }

  /* ── 학교 서식에 값 채우기 ───────────────────────────────── */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const textHtml = (s) => esc(s).replace(/\t/g, '    ').replace(/\r?\n/g, '<br>');
  /* 서식 글: 숫자·영문·기호는 한글보다 폭이 좁아 자간도 그만큼(.hn) */
  /* 한글 '고정폭 빈칸'(서식의 　)은 글자 크기의 반 — 크롬은 전각 빈칸(1em)으로 그려 '☑ 질병결석' 사이가 벌어짐(2026-11-10) → 반 폭 칸에 담는다(글은 그대로) */
  const formText = (s) => String(s ?? '').split(/([!-~]+)/).map((x, i) => (i % 2 ? `<span class="hn">${esc(x)}</span>` : textHtml(x).replace(/　/g, '<span class="fw">　</span>'))).join('');
  /* 넣은 값: 한글은 서식 글과 같은 자간, 숫자·영문만 .hn(예전엔 값 전체가 숫자 자간이라 한글 이름이 넓게 벌어짐, 2026-11-10) */
  const V = (s) => `<span class="v">${formText(s)}</span>`;
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const ON = '<span class="v">☑</span>';
  /* 원래 글의 □/▢ 중 label 앞의 것만 ☑(체크 표시 — 까맣게 채운 칸 아님, 교사 요청 2026-10-29) */
  function ticks(text, labels) {
    let h = esc(text);
    for (const l of labels) h = h.replace(new RegExp(`[▢□](\\s?${reEsc(esc(l))})`), `${ON}$1`);
    return h;
  }
  const sigImg = (s) => (imgOk(s) ? `<img class="sf-sig" alt="서명" src="${s}">` : '');
  /* '(인)'처럼 표시가 짧은 줄은 서명 자리도 좁아 서명을 비율대로 줄인다(hwpx-fill.js와 같은 15mm, 교사 제보 2026-11-11) */
  const signCls = (mark) => `sf-sign${String(mark).length <= 3 ? ' sm' : ''}`;
  /* 서명 줄. src(원래 서식 글, 예: '학  생               (인)')가 있으면 빈칸 자리에 이름을 넣어 글 폭을 그대로 둔다(손으로 쓴 것처럼) */
  function signLine(before, name, mark, s, src) {
    const at = src ? src.lastIndexOf(mark) : -1;
    /* 한글에서 한 줄인 서명 줄은 인쇄에서도 한 줄(nowrap) — 인쇄 때 앞 빈칸에서 줄이 넘어가 이름이 왼쪽으로 밀림(2026-11-10).
       fit(넘치면 자르고 글자를 줄임)은 안 쓴다: 서명 그림이 칸 밖으로 나오면 오른쪽이 잘리고 글자가 작아짐(교사 제보 2026-11-11) */
    if (at > 0 && !name) return { html: `${esc(src.slice(0, at))}<span class="${signCls(mark)}">${esc(mark)}${sigImg(s)}</span>`, nowrap: true };
    if (at > 0) {
      const head = src.slice(0, at), label = head.replace(/\s+$/, ''), gap = head.length - label.length;
      const w = [...String(name)].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 1 : 2), 0);
      const rest = Math.max(2, gap - w), l = rest >> 1;
      return { html: `${esc(label)}${' '.repeat(l)}${V(name)}${' '.repeat(rest - l)}<span class="${signCls(mark)}">${esc(mark)}${sigImg(s)}</span>`, nowrap: true };
    }
    return { html: `${esc(before)}${name ? ` ${V(name)} ` : ''}<span class="${signCls(mark)}">${esc(mark)}${sigImg(s)}</span>`, nowrap: true };
  }
  /* 원본 글의 빈칸 자리에 값을 넣어 글 폭을 그대로 둔다(원본과 같은 자리에 오게, 교사 요청 2026-11-02). vals[k]: k번째 빈칸 덩이에 넣을 값, 비면 빈칸 그대로 */
  const textWidth = (s) => [...String(s)].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 1 : 2), 0);
  function gapFill(src, vals) {
    let k = 0;
    const parts = String(src ?? '').split(/( +)/);
    return parts.map((x, i) => {
      if (i % 2 === 0) return esc(x);
      const v = vals[k++];
      if (v === undefined || v === null || v === '') return x;
      const rest = Math.max(0, x.length - textWidth(v));
      /* 괄호·쌍점 안과 긴 빈칸은 가운데, 그 밖은 단위 글자(년·월·일·학년) 바로 앞에 */
      const mid = /[(:]$/.test(parts[i - 1]) || /^[):]/.test(parts[i + 1] || '') || rest >= 6;
      const l = mid ? rest >> 1 : rest;
      return `${' '.repeat(l)}${V(v)}${' '.repeat(rest - l)}`;
    }).join('');
  }
  /* 날짜 줄: 원본 ' 년     월     일' 또는 '년     월     일' */
  function dateLine(iso, src) {
    const d = dateOf(iso);
    if (!d) return undefined;
    const Y = d.getFullYear(), M = d.getMonth() + 1, D = d.getDate();
    if (!src) return { html: `${V(Y)}년 ${V(M)}월 ${V(D)}일`, fit: true };
    return { html: src.startsWith(' ') ? gapFill(src, [Y, M, D]) : V(Y) + gapFill(src, [M, D]), fit: true };
  }
  const left = (s) => ({ html: V(s), align: 'left' });
  /* 연락처: 줄바꿈 없이 한 줄, 칸보다 길면 글자만 줄임(교사 요청 2026-10-29) */
  const tel = (s, extra = '') => ({ html: `${V(s)}${extra}`, fit: true });
  const ymdLong = (iso) => { const d = dateOf(iso); return d ? `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` : ''; };
  function gcn(cls, no) { const p = classParts(cls) || { g: '', c: '' }; return { g: p.g, c: p.c, no: no || '' }; }
  /* 칸의 빈 줄(쓰는 자리)을 내용 줄 수만큼 뺀다 */
  function dropBlanks(O, kind, cell, from, count) {
    let i = from;
    for (let n = 0; n < count; i++) { const t = orig(kind, `${cell}.p${i}`); if (t === undefined) break; if (!t.trim()) { O[`${cell}.p${i}`] = { skip: true }; n++; } }
  }

  /* ── 결과보고서 별지(교사 요청 2026-10-29): 1쪽 학습내용·소감 칸에 다 안 들어가면 원본 서식의 별지 쪽에 이어 쓴다 ──
     줄 수는 글자 폭으로 어림한다. 크롬에서 잰 10pt 글자 폭(em): 한글 1, 빈칸 0.5, 숫자 0.5, 영문·기호 약 0.43 → 영문·숫자·기호는 0.6으로 넉넉히.
     줄을 나누는 자리는 빈칸 뒤와 한글·한자 사이만(크롬이 나누는 자리의 일부) — 그래서 크롬이 그린 줄 수는 어림보다 늘 같거나 적다.
     W: 한 줄 폭(em) — 1쪽 칸 538px, 별지 줄 칸 625px을 10pt(13.3px)로 나눈 값(40.4, 47)보다 조금 좁게.
     CAP: 칸이 커지지 않고 들어가는 10pt 줄 수 — 학습내용 칸 181px, 소감 칸 89px ÷ 한 줄 14.7px */
  const RW = { p1: 39, more: 46 };
  const RCAP = { day: 12, feel: 6 };
  const HANCHAR = /[\u1100-\u11ff\u3130-\u318f\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7a3\uf900-\ufaff]/; /* 한글 자모·음절, 한자 */
  const chW = (s, i) => { const c = s.charCodeAt(i); return c === 32 ? [0.5, 1] : c > 32 && c < 127 ? [0.6, 1] : c >= 0xd800 && c < 0xdc00 ? [1.3, 2] : [1, 1]; };
  /* 글 → 줄마다 [시작, 끝) 글자 위치(줄 끝 빈칸은 뺌). 줄바꿈은 그대로 새 줄 */
  function wrapAt(s, W) {
    const out = [];
    let seg = 0;
    for (const part of s.split('\n')) {
      const end = seg + part.length;
      let a = seg;
      if (a === end) out.push([a, a]);
      while (a < end) {
        let i = a, w = 0, opp = -1;
        while (i < end) {
          if (i > a && (s[i - 1] === ' ' ? s[i] !== ' ' : HANCHAR.test(s[i - 1]) && HANCHAR.test(s[i]))) opp = i;
          const [cw, n] = chW(s, i);
          if (s[i] !== ' ' && w + cw > W) break;
          w += cw; i += n;
        }
        const b = i >= end ? end : opp > a ? opp : Math.max(i, a + chW(s, a)[1]);
        let e = b;
        while (e > a && s[e - 1] === ' ') e--;
        out.push([a, e]);
        a = b;
        while (a < end && s[a] === ' ') a++;
      }
      seg = end + 1;
    }
    return out;
  }
  const cleanText = (t) => String(t || '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/\s+$/, '');
  const lead = (it) => `${it.head} ${it.pre || ''}${it.text}`;
  const CONT = '<span class="ln sf-cont" style="text-align:right">(별지에 이어서)</span>';
  /* 1쪽에 넣을 것과 별지로 넘길 것: 날짜는 통째로 들어가는 만큼 1쪽에, 남는 날짜는 별지에(1쪽에 3줄 이상 남으면 그 날짜를 나눠 1쪽을 채움).
     소감도 6줄이 넘으면 5줄까지 1쪽, 나머지는 별지에. 별지가 생기면 1쪽 칸 끝 한 줄에 '(별지에 이어서)' */
  function reportFlow(doc) {
    doc = withFe(doc);
    const f = doc.f || {}, can = !!FORMS()['field-report-more'];
    const items = [].concat(f.days || []).filter((d) => dateOf(d.date)).sort((x, y) => x.date.localeCompare(y.date))
      .map((d) => ({ head: `${md(d.date)}(${dayName(d.date)})`, text: cleanText(d.text) }));
    const nl = (it) => wrapAt(lead(it), RW.p1).length;
    const all = items.reduce((n, it) => n + nl(it), 0);
    const r = { days: items, dayLines: all, daysCont: false, feel: cleanText(f.feel), feelLines: 0, feelCont: false, more: [] };
    if (can && all > RCAP.day) {
      let room = RCAP.day - 1, i = 0;
      r.days = [];
      while (i < items.length && nl(items[i]) <= room) { room -= nl(items[i]); r.days.push(items[i++]); }
      if (i < items.length && (!r.days.length || room >= 3)) {
        const it = items[i++], cut = Math.max(0, wrapAt(lead(it), RW.p1)[room - 1][1] - it.head.length - 1);
        r.days.push({ ...it, text: it.text.slice(0, cut).replace(/\s+$/, '') });
        r.more.push({ head: it.head, pre: '(이어서) ', text: it.text.slice(cut).replace(/^\s+/, '') });
        room = 0;
      }
      r.more.push(...items.slice(i));
      r.dayLines = RCAP.day - room;
      r.daysCont = true;
    }
    const fl = r.feel ? wrapAt(r.feel, RW.p1) : [];
    r.feelLines = fl.length;
    if (can && fl.length > RCAP.feel) {
      const cut = fl[RCAP.feel - 2][1];
      r.more.push({ head: '소감', pre: '(이어서) ', text: r.feel.slice(cut).replace(/^\s+/, '') });
      r.feel = r.feel.slice(0, cut).replace(/\s+$/, '');
      r.feelLines = RCAP.feel;
      r.feelCont = true;
    }
    return r;
  }
  /* 별지 쪽들: 줄 칸마다 한 줄(날짜 굵게 + 내용, 1쪽과 같은 휴먼고딕 10pt). 줄 칸이 모자라면 별지를 한 쪽 더 */
  function fillMore(doc) {
    doc = withFe(doc);
    const T = FORMS()['field-report-more'], flow = reportFlow(doc);
    if (!T || !flow.more.length) return [];
    const tb = T.blocks[1];
    const slots = tb.cells.filter((c) => c.r > 0 && c.cs === tb.cols.length).sort((x, y) => x.r - y.r).map((c) => `t1.r${c.r}c${c.c}.p0`);
    const font = `${fontCss('휴먼고딕')};font-weight:400;${spacingCss('휴먼고딕', 0, 100)}`; /* 마지막 줄 칸은 원본이 굵은 글씨라 보통 굵기로 */
    const rows = [];
    for (const it of flow.more) {
      const s = lead(it), H = it.head.length;
      for (const [a, b] of wrapAt(s, RW.more)) {
        const bold = s.slice(a, Math.min(b, H)), rest = s.slice(Math.max(a, H), b);
        rows.push(`<span style="${font}">${bold ? `<b>${esc(bold)}</b>` : ''}${rest ? V(rest) : ''}</span>`);
      }
    }
    const n = gcn(doc.cls, doc.no), pages = Math.ceil(rows.length / slots.length), out = [];
    for (let k = 0; k < pages; k++) {
      const O = { 't1.r0c1.p0': { html: gapFill(orig('field-report-more', 't1.r0c1.p0'), [n.g, n.c, n.no]), fit: true }, 't1.r0c3.p0': { html: V(doc.name), fit: true } };
      rows.slice(k * slots.length, (k + 1) * slots.length).forEach((h, j) => { O[slots[j]] = { html: h, align: 'left', size: 10, fit: true, plain: true }; });
      if (pages > 1) O.p2 = { html: `별지 ${V(k + 1)}/${V(pages)}`, align: 'right' };
      out.push(O);
    }
    return out;
  }

  /* 결석신고서 아래 '담임 확인서'에 들어갈 값: 결석 종류·보호자 연락 날짜·시각·누가·방법.
     선생님이 서류 보기에서 고친 값(f.tc)이 학생 값보다 먼저(교사 요청 2026-12-04, 선생님 화면 메모리만 — 학생 서류는 안 바뀜) */
  const TC_KEYS = ['kind', 'cDate', 'cTime', 'cWho', 'cHow'];
  function teacherCheck(f = {}) {
    const tc = f.tc || {}, out = {};
    for (const k of TC_KEYS) out[k] = tc[k] != null ? String(tc[k]) : (f[k] == null ? '' : String(f[k]));
    return out;
  }
  /* 교외체험학습 내용(학습 형태·목적·목적지·계획·대리 인솔 사유·장소·날짜별 내용·소감): 선생님이 서류 보기에서 고친 값(f.fe)이
     학생 값보다 먼저(교사 요청 2026-12-07, 선생님 화면 메모리만 — 학생 서류는 안 바뀜). 날짜별 내용은 학생이 낸 날짜 순번(fe.days[순번]) */
  const FE_KEYS = ['form', 'purpose', 'dest', 'plan', 'place', 'feel'];
  function fieldEdit(f = {}) {
    const fe = f.fe;
    if (!fe || typeof fe !== 'object') return f;
    const out = { ...f };
    delete out.fe;
    for (const k of FE_KEYS) if (fe[k] != null) out[k] = String(fe[k]);
    if (fe.reason != null) out.px = { ...(f.px || {}), reason: String(fe.reason) };
    if (fe.days && typeof fe.days === 'object') out.days = [].concat(f.days || []).map((d, i) => (d && fe.days[i] != null ? { ...d, text: String(fe.days[i]) } : d));
    return out;
  }
  const withFe = (doc) => (doc && doc.f && doc.f.fe ? { ...doc, f: fieldEdit(doc.f) } : doc);
  function fillAbsence(doc) {
    const f = doc.f || {}, O = {}, K = 'absence';
    const att = f.att || '결석', n = gcn(doc.cls, doc.no);
    O['t0.r2c1.p0'] = { html: V(doc.name) };
    O['t0.r2c4.p0'] = { html: gapFill(orig(K, 't0.r2c4.p0'), [n.g, , , n.c, , , n.no]) };
    O['t0.r3c1.p0'] = left(f.reason);
    if (dateOf(f.from)) {
      const to = att === '결석' && dateOf(f.to) ? f.to : f.from;
      O['t0.r4c1.p0'] = att === '결석'
        ? { html: V(dateOf(f.from).getFullYear()) + gapFill(orig(K, 't0.r4c1.p0'), [dateOf(f.from).getMonth() + 1, dateOf(f.from).getDate(), dayName(f.from), , dateOf(to).getMonth() + 1, dateOf(to).getDate(), dayName(to), , weekdays(f.from, to).length]) }
        : { html: `${V(ymdLong(f.from))} ${V(dayName(f.from))}요일 · ${V(att)}${f.when ? ` (${V(f.when)})` : ''}` };
    }
    /* 결석 종류 칸과 담임 확인서의 같은 줄 */
    const kindHtml = (text, kind = f.kind) => {
      let h = text;
      if (kind === '질병') h = att === '결석' ? ticks(h, ['질병결석']) : ticks(h, ['질병결석']).replace('질병결석', `질병${esc(att)}`);
      else if (kind === '기타') h = att === '결석' ? ticks(h, ['기타결석']) : ticks(h, ['기타결석']).replace('기타결석', `기타${esc(att)}`);
      else if (kind === '출석인정') h = ticks(h, [att === '결석' ? '출석인정결석' : '출석인정 (지각']);
      else h = esc(h);
      if (kind === '미인정') h += `  ${ON}${V(`미인정${att}`)}`;
      return { html: h, fit: true };
    };
    O['t0.r5c1.p0'] = kindHtml(orig(K, 't0.r5c1.p0'));
    if (f.kind === '출석인정' && att !== '결석') O['t0.r6c6.p1'] = { html: ticks(orig(K, 't0.r6c6.p1'), [att]) };
    if (f.kind === '출석인정' && ASUB.includes(f.sub)) {
      const cell = att === '결석' ? 't0.r7c2' : 't0.r7c6';
      for (let i = 0; i < 4; i++) {
        const t = orig(K, `${cell}.p${i}`) || '';
        if (t.replace('￭', '').trim().startsWith(f.sub)) O[`${cell}.p${i}`] = { html: `${ON}<span class="v" style="text-decoration:underline">${esc(t.replace('￭', '').trim())}</span>` };
      }
    }
    const cell = PROOF_CELL[proofGroup(f)];
    if (cell) {
      for (const [p, t] of Object.entries(paths(K))) {
        if (!p.startsWith(`${cell}.`) || !/^[□▢]/.test(t)) continue;
        const lab = proofLabel(t);
        if (!(f.proofs || []).includes(lab)) continue;
        O[p] = lab === '기타' ? { html: `${ON} 기타( ${V(f.proofEtc || '')} )` } : { html: `${ON}${esc(t.slice(1))}` };
      }
    }
    O.p3 = dateLine(printDate(K, f), orig(K, 'p3'));
    O.p4 = signLine('학생  성명:', doc.name, '(서명 또는 인)', (f.sig || {}).stu, orig(K, 'p4'));
    O.p5 = signLine('보호자(법정대리인) 성명:', f.parentName, '(서명 또는 인)', (f.sig || {}).par, orig(K, 'p5'));
    if (!blank(f.guardianNote)) O['t8.r0c0.t5.r0c0.p0'] = left(f.guardianNote);
    /* 담임 확인서: 선생님이 서류 보기에서 고친 값(f.tc, 교사 요청 2026-12-04)이 있으면 그것, 없으면 학생이 낸 값 */
    const t = teacherCheck(f);
    O['t9.r0c0.p4'] = kindHtml(orig(K, 't9.r0c0.p4'), t.kind);
    if (dateOf(t.cDate)) {
      const [hh, mm] = String(t.cTime || '').split(':');
      O['t9.r0c0.p6'] = { html: ticks(orig(K, 't9.r0c0.p6'), ['보호자 연락 일시']) };
      const cd = dateOf(t.cDate);
      O['t9.r0c0.p7'] = { html: gapFill(orig(K, 't9.r0c0.p7'), [cd.getFullYear(), cd.getMonth() + 1, cd.getDate(), dayName(t.cDate), , hh || '', mm || '', t.cWho || '보호자']).replace(t.cHow === '문자' ? '▢ 문자' : '▢ 전화', t.cHow === '문자' ? `${ON} 문자` : `${ON} 전화`) };
    }
    return O;
  }
  /* 신청서·보고서 공통 위쪽(성명·학년반·기간·학습형태·목적·보호자·인솔자) */
  function fillFieldTop(doc, O, R) {
    const f = doc.f || {}, n = gcn(doc.cls, doc.no);
    O['t0.r3c1.p0'] = { html: V(doc.name) };
    O['t0.r3c6.p0'] = { html: gapFill(orig(doc.kind, 't0.r3c6.p0'), [n.g, n.c, n.no]) };
    if (f.unit === 'half') {
      if (dateOf(f.halfDate)) {
        const d = dateOf(f.halfDate);
        const hours = +f.p2 >= +f.p1 ? +f.p2 - +f.p1 + 1 : '';
        O[R.halfTotal] = { html: gapFill(orig(doc.kind, R.halfTotal), [, f.dayTotal || '']) };
        /* 원본의 연도 자리('2026년' 또는 '20  년')에 실제 연도 */
        /* 결과보고서 '인정 기간(담임교사)'도 신청한 대로(교사 요청 2026-12-17) */
        for (const key of [R.half, R.halfOk].filter(Boolean)) O[key] = { html: V(d.getFullYear()) + gapFill(orig(doc.kind, key).replace(/^20\d*\s*년/, '년'), [d.getMonth() + 1, d.getDate(), , f.p1 || '', f.p2 || '', hours]) };
      }
    } else if (dateOf(f.from) && dateOf(f.to)) {
      const a = dateOf(f.from), b = dateOf(f.to), src = orig(doc.kind, R.day).replace(/202( *)년/, (m, sp) => `${a.getFullYear()}년${' '.repeat(Math.max(0, sp.length - 1))}`);
      O[R.day] = { html: gapFill(src, [, a.getMonth() + 1, a.getDate(), , b.getMonth() + 1, b.getDate(), , weekdays(f.from, f.to).length]) };
      if (R.dayOk) O[R.dayOk] = O[R.day];
    }
    if (LEARN.includes(f.form)) {
      let h = esc(orig(doc.kind, R.form));
      /* 고른 학습형태 괄호 안에 동그라미(교사 요청 2026-10-29) — 괄호 안 빈칸 폭은 원본 그대로 */
      h = h.replace(new RegExp(`(${reEsc(f.form)})\\((\\s*)\\)`), (m, a, sp) => { const k = Math.max(0, sp.length - 2), l = k >> 1; return `${a}(${' '.repeat(l)}<span class="v">○</span>${' '.repeat(k - l)})`; });
      O[R.form] = { html: h };
    }
    O[R.purpose] = { html: V(f.purpose) };
    O[R.dest] = { html: V(f.dest) };
    O[R.gName] = { html: V(f.gName) }; O[R.gRel] = { html: V(f.gRel) }; O[R.gTel] = tel(f.gTel);
    const lead = doc.kind === 'field-apply' && !f.proxy ? { n: f.gName, r: f.gRel, t: f.gTel } : { n: f.lName, r: f.lRel, t: f.lTel };
    O[R.lName] = { html: V(lead.n) }; O[R.lRel] = { html: V(lead.r) }; O[R.lTel] = tel(lead.t);
  }
  function fillApply(doc) {
    const f = doc.f || {}, O = {};
    fillFieldTop(doc, O, { day: 't0.r4c4.p0', halfTotal: 't0.r5c4.p1', half: 't0.r5c8.p0', form: 't0.r7c1.p0', purpose: 't0.r8c1.p0', dest: 't0.r8c12.p0', gName: 't0.r9c1.p0', gRel: 't0.r9c5.p0', gTel: 't0.r9c12.p0', lName: 't0.r10c1.p0', lRel: 't0.r10c5.p0', lTel: 't0.r10c12.p0' });
    if (f.checked) O['t0.r6c12.p0'] = { html: `( <span class="v sf-circ">O</span> ,  X )` };
    O['t0.r11c1.p0'] = left(f.plan);
    if (f.agree) O['t0.r13c1.p0'] = { html: ticks(orig('field-apply', 't0.r13c1.p0'), ['동의']) };
    O.p2 = dateLine(printDate('field-apply', f), orig('field-apply', 'p2'));
    O.p3 = signLine('학  생', doc.name, '(인)', (f.sig || {}).stu, orig('field-apply', 'p3'));
    O.p4 = signLine('보호자', f.gName, '(인)', (f.sig || {}).par, orig('field-apply', 'p4'));
    return O;
  }
  function fillProxy(doc) {
    const f = doc.f || {}, px = f.px || {}, O = {}, n = gcn(doc.cls, doc.no);
    O['t0.r1c1.p0'] = { html: gapFill(orig('field-proxy', 't0.r1c1.p0'), [n.g, n.c, n.no]) };
    O['t0.r1c3.p0'] = { html: V(doc.name) };
    O['t0.r1c5.p0'] = tel(px.stuTel);
    O['t0.r2c1.p0'] = { html: ` (${V(f.gRel)})`, align: 'left' };
    O['t0.r2c3.p0'] = { html: V(f.gName) };
    O['t0.r2c5.p0'] = tel(f.gTel);
    const half = f.unit === 'half';
    const a = half ? f.halfDate : f.from, b = half ? f.halfDate : f.to;
    if (dateOf(a) && dateOf(b)) {
      const hours = half && +f.p2 >= +f.p1 ? +f.p2 - +f.p1 + 1 : '';
      const da = dateOf(a), db = dateOf(b);
      O['t0.r3c1.p0'] = { html: `${V(da.getFullYear())}년  ${V(da.getMonth() + 1)}월  ${V(da.getDate())}일 ${V(px.t1 || '')}  ~  ${V(db.getMonth() + 1)}월  ${V(db.getDate())}일 ${V(px.t2 || '')}, ( ${V(half ? 0 : weekdays(a, b).length)} )일 ( ${V(hours)} )시간` };
    }
    O['t0.r4c1.p0'] = { html: V(f.dest) };
    O['t0.r4c4.p0'] = { html: V(px.stay || '없음(당일)') };
    O['t0.r5c1.p0'] = left(px.reason);
    O['t0.r6c2.p0'] = { html: V(f.lName) };
    O['t0.r7c2.p0'] = { ...tel(f.lTel, f.lRel ? ` (관계: ${V(f.lRel)})` : ''), align: 'center' };
    O['t0.r8c2.p0'] = { html: V(px.lAddr) };
    if (px.agree) O['t0.r9c5.p0'] = { html: `( <span class="v sf-circ">○</span> , × )` };
    O['t0.r10c0.p2'] = dateLine(printDate('field-apply', f), orig('field-proxy', 't0.r10c0.p2'));
    O['t0.r10c0.p3'] = signLine('학  생', doc.name, '(인)', (f.sig || {}).stu, orig('field-proxy', 't0.r10c0.p3'));
    O['t0.r10c0.p4'] = signLine('보호자', f.gName, '(인)', (f.sig || {}).par, orig('field-proxy', 't0.r10c0.p4'));
    O['t3.r0c0.p4'] = dateLine(printDate('field-apply', f), orig('field-proxy', 't3.r0c0.p4'));
    O['t3.r0c0.p5'] = signLine('대리 인솔자 :', f.lName, '(인)', px.sigLead, orig('field-proxy', 't3.r0c0.p5'));
    return O;
  }
  function fillReport(doc) {
    const f = doc.f || {}, O = {}, K = 'field-report';
    fillFieldTop(doc, O, { day: 't0.r4c4.p0', dayOk: 't0.r5c4.p0', halfTotal: 't0.r6c4.p1', half: 't0.r6c8.p0', halfOk: 't0.r7c8.p0', form: 't0.r8c1.p0', purpose: 't0.r9c1.p0', dest: 't0.r9c12.p0', gName: 't0.r10c1.p0', gRel: 't0.r10c5.p0', gTel: 't0.r10c12.p0', lName: 't0.r11c1.p0', lRel: 't0.r11c5.p0', lTel: 't0.r11c12.p0' });
    O['t2.r0c1.p0'] = { html: `▸ ${V(f.place)}`, align: 'left' };
    /* 칸에 들어갈 만큼만(글자를 줄이지 않게), 남는 것은 별지(fillMore) */
    const flow = reportFlow(doc);
    if (flow.days.length) {
      O['t4.r0c1.p0'] = { html: flow.days.map((d) => `<b>${esc(d.head)}</b> ${V(d.text)}`).join('<br>') + (flow.daysCont ? CONT : ''), align: 'left', size: 10 };
      dropBlanks(O, K, 't4.r0c1', 1, Math.min(8, flow.dayLines));
    }
    if (!blank(flow.feel)) { O['t4.r1c1.p0'] = { html: V(flow.feel) + (flow.feelCont ? CONT : ''), align: 'left', size: 10 }; dropBlanks(O, K, 't4.r1c1', 1, Math.min(4, flow.feelLines)); }
    O.p8 = dateLine(printDate(K, f), orig(K, 'p8'));
    O.p9 = signLine('학  생', doc.name, '(인)', (f.sig || {}).stu, orig('field-report', 'p9'));
    O.p10 = signLine('보호자', f.gName, '(인)', (f.sig || {}).par, orig('field-report', 'p10'));
    return O;
  }
  const FILL = { absence: fillAbsence, 'field-apply': fillApply, 'field-report': fillReport, 'field-proxy': fillProxy };
  function fill(kind, doc) { return (FILL[kind] || (() => ({})))(withFe(doc)); }

  /* ── 학교 설정(교사 결정 2026-10-28: 공통 서식 + 학교 이름·결재 칸) ──
     form: 'common'(공통 서식: 제목 + 설정한 결재 칸) / 'gg'(강경고 서식 그대로). name: 'OO학교장 귀하'의 학교 이름 */
  /* 기본 결재 칸 = 원본 서식(교사 요청 2026-11-02 '교감 선생님 전결'): 담임·담당·부장·교감, 맨 끝 칸에 작은 '전결'. 예전 기본값을 그대로 둔 설정은 새 기본으로 */
  const APPR = ['담임', '담당', '부장', '교감'];
  const APPR_OLD = ['담임', '부장', '교감', '교장'];
  const HEAD_ROWS = { absence: 2, 'field-apply': 3, 'field-report': 3 };
  function school(o) {
    const x = o || {};
    let appr = (Array.isArray(x.appr) ? x.appr : APPR).map((a) => String(a || '').replace(/\s+/g, ' ').trim().slice(0, 8)).filter(Boolean).slice(0, 7);
    if (!appr.length) appr = APPR.slice();
    let jeon = x.jeon;
    if (typeof jeon !== 'boolean') {
      if (appr.join() === APPR_OLD.join()) appr = APPR.slice();
      jeon = appr[appr.length - 1] === '교감';
    }
    return { form: x.form === 'gg' ? 'gg' : 'common', name: String(x.name || '').trim().slice(0, 30), appr, jeon };
  }
  let SCH = school();
  const TO_SCHOOL = /^\s*\S*학교장\s*귀하\s*$/;

  /* ── 그리기(길잡이 HwpxEditor의 표 그리기 방식: 칸을 CSS grid로) ── */
  /* 한글 서식 글꼴 → 이 기기 글꼴(한글이 깔린 PC는 원래 글꼴 그대로, 없으면 비슷한 글꼴) */
  const FONT = {
    '휴먼고딕': "'휴먼고딕', 'HYGothic-Medium', 'Malgun Gothic', '맑은 고딕', sans-serif",
    /* HY울릉도M은 한글 프로그램이 켜져 있을 때만 크롬이 쓸 수 있다(2026-11-10) → 없으면 윈도에 깔린 굵은 HY견고딕(가는 맑은 고딕 말고) */
    'HY울릉도M': "'HY울릉도M', 'HYwulM', 'HY견고딕', 'HYGothic-Extra', 'HYGothic-Medium', 'Malgun Gothic', sans-serif",
    /* 굴림체는 크롬이 인쇄할 때만 글자 속 비트맵 폭(14.7px 글자를 16px 폭)으로 찍어 서명 줄이 8% 넓어진다(2026-11-10 PDF로 잼).
       한글 모양이 같은 굴림은 화면·인쇄 폭이 같아 굴림으로 그린다(영문·숫자 폭만 조금 다름) */
    '굴림체': "'Gulim', '굴림', 'GulimChe', '굴림체', 'Malgun Gothic', sans-serif",
    '굴림': "'Gulim', '굴림', 'Malgun Gothic', sans-serif",
    '함초롬바탕': "'함초롬바탕', 'HCR Batang', 'Batang', '바탕', serif",
    '함초롬돋움': "'함초롬돋움', 'HCR Dotum', 'Dotum', '돋움', 'Malgun Gothic', sans-serif",
    '맑은 고딕': "'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', sans-serif",
  };
  const fontCss = (f) => (f && FONT[f] ? `font-family:${FONT[f]}` : '');
  /* 한컴 글자 놓기(한글 2018로 시험 문서를 그려 잰 규칙): 글자마다 (제 폭 × 장평) × (1 + 자간%), 빈칸은 늘 글자 크기의 반.
     크롬은 글꼴의 제 폭 + letter-spacing이라 그 차이만큼 준다. FM: 이 PC 글꼴의 [한글 폭, 빈칸 폭](em) */
  const FM = { '함초롬바탕': [0.97, 0.3], '함초롬돋움': [0.97, 0.3], '휴먼고딕': [1, 0.5], 'HY울릉도M': [1, 0.333], '굴림체': [1, 0.5], '굴림': [1, 0.333], '맑은 고딕': [1, 0.352] };
  /* 가짜 굵게: 굴림체처럼 굵은 글꼴이 없으면 크롬은 굵게 할 때 글자 폭을 늘리는데, 그 폭이 화면과 인쇄에서 다르고(인쇄 약 12%)
     인쇄(PDF)에서는 굵기까지 빠진다. 한글은 폭을 늘리지 않는다(서명 줄 '보호자(법정대리인) 성명:'이 넓어 왼쪽으로 밀림, 2026-11-10)
     → 그런 글꼴은 보통 굵기로 놓고 글자 테두리(--sb)로 굵게 보이게 한다. 화면·인쇄 폭이 같아진다 */
  const FAKE = {};
  let MDOC = null;
  const measureW = (font, bold, s, px) => {
    const box = MDOC.createElement('span');
    box.style.cssText = `position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font-size:${px}px;line-height:1;letter-spacing:0;word-spacing:0;font-family:${FONT[font]};font-weight:${bold ? 700 : 400}`;
    box.textContent = s;
    MDOC.body.appendChild(box);
    const w = box.getBoundingClientRect().width / px / s.length;
    box.remove();
    return w;
  };
  const MH = '가나다라마바사아자차'.repeat(4), MS = ' '.repeat(40);
  /* 굵게 했을 때 한글 폭이 늘면 가짜 굵게(진짜 굵은 글꼴 — 맑은 고딕·함초롬 — 은 한글 폭이 그대로). 글꼴마다 한 번 */
  function fakeBold(font) {
    if (!MDOC || !FONT[font]) return false;
    if (FAKE[font] === undefined) { try { FAKE[font] = measureW(font, 1, MH, 15) - measureW(font, 0, MH, 15) > 0.005; } catch { FAKE[font] = false; } }
    return FAKE[font];
  }
  const weightCss = (font, bold) => `font-weight:${bold && !fakeBold(font) ? 700 : 400}`;
  /* 이 기기에서 실제로 쓰이는 글꼴의 폭을 한 번 잰다(한글 글꼴이 없는 PC·폰도 맞게). 못 재면 위 값 그대로 */
  let measured = false;
  function measureFonts(d) {
    if (measured || !d || !d.body) return;
    measured = true;
    try {
      MDOC = d;
      for (const f of Object.keys(FONT)) {
        const hw = measureW(f, 0, MH, 16), sw = measureW(f, 0, MS, 16);
        if (hw > 0.5 && hw < 1.5 && sw > 0.1 && sw < 1) FM[f] = [hw, sw];
      }
    } catch { MDOC = null; /* 재지 못하면 기본값 */ }
  }
  function spacingCss(font, sp, rt, bold) {
    const [hw, sw] = FM[font] || [1, 0.5];
    const k = ((+rt || 100) / 100) * (1 + (+sp || 0) / 100);
    const lh = hw * (k - 1), ln = 0.5 * (k - 1), ws = 0.5 * k - sw - lh; /* 한글 · 숫자·영문(폭 약 0.5) · 빈칸 */
    const sb = bold && fakeBold(font) ? 0.03 : 0; /* 가짜 굵게 대신 글자 테두리(em) */
    return `letter-spacing:${lh.toFixed(3)}em;--sn:${ln.toFixed(3)}em;word-spacing:${ws.toFixed(3)}em;--sb:${sb}em`;
  }
  /* 글자 모양 한 묶음(크기·굵기·글꼴·자간·색·글자 테두리) → style. 서식 글자 색은 원본대로(교사 결정 2026-11-03 — 파란 글씨 그대로), 값은 검정 */
  function runStyle(r, base) {
    const st = [];
    if (!base || r.size !== base.size) st.push(`font-size:calc(var(--fs, 1) * ${(r.size * 1.333).toFixed(1)}px)`);
    if (!base || !!r.bold !== !!base.bold || r.font !== base.font) st.push(weightCss(r.font || (base && base.font), r.bold));
    if (r.font && (!base || r.font !== base.font)) st.push(fontCss(r.font));
    if (!base || (r.color || '#000000') !== (base.color || '#000000')) st.push(`color:${r.color || '#000000'}`);
    if (!base || r.font !== base.font || r.sp !== base.sp || r.rt !== base.rt || !!r.bold !== !!base.bold) st.push(spacingCss(r.font, r.sp, r.rt, r.bold));
    if (r.bdr) st.push(`border:${Math.max(0.7, +r.bdr).toFixed(2)}px solid #000;padding:0 1px`);
    if (r.ul) st.push('text-decoration:underline;text-underline-offset:.15em');
    return st.filter(Boolean).join(';');
  }
  /* 채운 글(서식 글 + 넣은 값)을 원래 글자 모양 묶음대로 다시 입힌다: 서식 글자는 제 모양, 넣은 값은 그 자리 글자 모양을 잇는다
     ([한글로 받기]의 글자 맞대기와 같은 규칙). 예전엔 문단 전체가 첫 글자 모양이라 '☑ 진료확인서'가 □ 크기(13pt)로 커짐(2026-11-10) */
  function restyle(html, b) {
    const runs = b.runs, text = b.text, at = [];
    runs.forEach((r, i) => { for (let j = 0; j < r.text.length; j++) at.push(i); });
    const runAt = (p) => (at.length ? at[Math.min(p, at.length - 1)] : 0);
    const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
    let pos = 0, out = '', buf = '', cur = -1;
    const wrap = (i, inner) => { const st = runStyle(runs[i], b); return st ? `<span style="${st}">${inner}</span>` : inner; };
    const flush = () => { if (buf) out += wrap(cur, formText(buf)); buf = ''; };
    for (let i = 0; i < html.length;) {
      if (html[i] === '<') {
        if (html.startsWith('<span class="v"', i)) { /* 넣은 값: 짝 맞는 </span>까지 */
          let depth = 0, j = i;
          for (; j < html.length; j++) {
            if (html.startsWith('<span', j)) depth++;
            else if (html.startsWith('</span>', j) && --depth === 0) { j += 7; break; }
          }
          flush();
          out += wrap(runAt(pos), html.slice(i, j));
          i = j;
          continue;
        }
        const j = html.indexOf('>', i) + 1 || html.length;
        flush();
        out += html.slice(i, j);
        i = j;
        continue;
      }
      let ch = html[i], n = 1;
      if (ch === '&') { const m = /^&[a-z#0-9]+;/i.exec(html.slice(i, i + 8)); if (m) { ch = ENT[m[0]] ?? m[0]; n = m[0].length; } }
      let k =text[pos] === ch ? pos : text.indexOf(ch, pos);
      if (k < 0 || k - pos > 12) k = -1;
      const r = runAt(k < 0 ? pos : k);
      if (r !== cur) { flush(); cur = r; }
      buf += ch;
      if (k >= 0) pos = k + 1;
      i += n;
    }
    flush();
    return out;
  }
  /* 한글과 같은 자리에서 줄을 나눈다: 줄마다 한 덩이, 마지막 줄 말고는 양쪽 맞춤으로 폭을 꽉 채움 */
  function linesHtml(b) {
    const runs = b.runs || [{ ...b, text: b.text }];
    const cuts = [0, ...b.brk, b.text.length];
    const lines = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      let pos = 0, html = '';
      const from = cuts[k], to = cuts[k + 1];
      for (const r of runs) {
        const a = Math.max(from, pos), z = Math.min(to, pos + r.text.length);
        if (a < z) {
          let t = r.text.slice(a - pos, z - pos);
          if (k + 2 < cuts.length && z === to) t = t.replace(/\s+$/, '');
          html += b.runs ? `<span style="${runStyle(r, b)}">${formText(t)}</span>` : formText(t);
        }
        pos += r.text.length;
      }
      lines.push(`<span class="ln${k + 2 < cuts.length && (b.align === 'justify' || b.align === 'distribute') ? ' jl' : ''}">${html || '&nbsp;'}</span>`);
    }
    return lines.join('');
  }
  function pHtml(b, path, O, cellW = 0) {
    let v = O[path];
    if (v === undefined && SCH.form === 'common' && TO_SCHOOL.test(b.text)) v = { html: esc(`${SCH.name || '학교'}장 귀하`) };
    if (v && v.skip) return '';
    /* 한글은 줄 끝 빈칸을 가운데·오른쪽 맞춤과 폭 재기에 넣지 않는다(결과보고서 제목 '학교장 허가 ', 결석신고서 자르는 점선 줄, 2026-11-10) */
    if (v === undefined && b.one && /\s$/.test(b.text)) {
      const cut = b.text.length - b.text.replace(/\s+$/, '').length;
      let left = cut;
      const runs = b.runs && b.runs.slice().reverse().map((r) => { const n = Math.min(left, r.text.length); left -= n; return { ...r, text: r.text.slice(0, r.text.length - n) }; }).reverse().filter((r) => r.text);
      b = { ...b, text: b.text.slice(0, b.text.length - cut), runs: runs && runs.length ? runs : undefined };
    }
    let align = b.align === 'distribute' ? 'justify' : b.align, size = b.size, inner;
    const last = b.align === 'distribute' && v === undefined ? ';text-align-last:justify' : '';
    /* 자르는 점선 줄(----): 굴림 '-'는 인쇄에서 폭이 달라져 줄이 짧아짐 → 한글 '-' 폭(0.625em)대로 점선 그림(글은 숨은 채 그대로, 2026-11-10) */
    if (v === undefined && !b.runs && /^-{8,}$/.test(b.text)) inner = `<span class="dl" style="width:${(b.text.length * 0.625).toFixed(3)}em"><span>${b.text}</span></span>`;
    else if (v === undefined) inner = b.brk ? linesHtml(b) : b.runs ? b.runs.map((r) => `<span style="${runStyle(r, b)}">${formText(r.text)}</span>`).join('') : formText(b.text);
    else if (typeof v === 'string') inner = V(v);
    else {
      if (v.align) align = v.align; if (v.size) size = v.size; inner = v.html !== undefined ? v.html : V(v.text);
      if (b.runs && v.html !== undefined && !v.size && !v.plain) inner = restyle(inner, b);
    }
    const st = [`text-align:${align}${last}`, `font-size:calc(var(--fs, 1) * ${(size * 1.333).toFixed(1)}px)`, weightCss(b.font || '휴먼고딕', b.bold)];
    if (b.font) st.push(fontCss(b.font));
    if (v === undefined && b.color && b.color !== '#000000') st.push(`color:${b.color}`);
    st.push(spacingCss(b.font || '휴먼고딕', b.sp, b.rt, b.bold));
    /* 한글 줄 배치: 글자는 줄 맨 위, 줄 간격(%)만큼 아래를 띄움(칸 끝 줄의 띄움은 셈하지 않음 — CSS .hp). 줄 간격이 없는 옛 서식(결석신고서)은 그대로 */
    if (b.ls) st.push(`line-height:${(b.ls / 100).toFixed(2)}`, `--h:${((b.ls - 100) / 200).toFixed(3)}em`);
    const ind = +b.ind || 0, left = +b.left || 0;
    if (left || ind < 0) st.push(`padding-left:${(left - Math.min(0, ind)).toFixed(1)}px`);
    if (b.right) st.push(`padding-right:${(+b.right).toFixed(1)}px`);
    if (ind) st.push(`text-indent:${ind.toFixed(1)}px`);
    if (b.mt) st.push(`--mt:${(+b.mt).toFixed(1)}px`);
    if (b.mb) st.push(`--mb:${(+b.mb).toFixed(1)}px`);
    const fit = (v && v.fit) || (v === undefined && b.one) ? ' fit' : v && v.nowrap ? ' nw' : '';
    return `<div class="hp${b.serif ? ' serif' : ''}${fit}" style="${st.join(';')}">${inner || '&nbsp;'}</div>`;
  }
  function blocksHtml(blocks, prefix, O, from = 0) {
    return (blocks || []).map((b, j) => { const i = j + from; return b.t === 'tbl' ? tblHtml(b, `${prefix}t${i}`, O) : b.t === 'box' ? boxHtml(b, `${prefix}x${i}`, O) : pHtml(b, `${prefix}p${i}`, O); }).join('');
  }
  /* 글상자(※ 유의 사항 등): 원래 크기·안쪽 여백·선 그대로 */
  function boxHtml(b, xp, O) {
    const st = [`width:${(+b.w).toFixed(1)}px`, `min-height:${(+b.h).toFixed(1)}px`, `padding:${b.pad.map((x) => `${(+x).toFixed(1)}px`).join(' ')}`,
      `justify-content:${b.va === 'center' ? 'center' : b.va === 'bottom' ? 'flex-end' : 'flex-start'}`];
    if (b.line) st.push(`border:${(+b.line).toFixed(2)}px solid #000`);
    if (b.fill) st.push(`background:${b.fill}`);
    if (b.align === 'center') st.push('margin-left:auto;margin-right:auto');
    else if (b.align === 'right') st.push('margin-left:auto');
    if (b.mt) st.push(`margin-top:${(+b.mt).toFixed(1)}px`);
    if (b.mb) st.push(`margin-bottom:${(+b.mb).toFixed(1)}px`);
    return `<div class="hbox" style="${st.join(';')}">${blocksHtml(b.body, `${xp}.`, O)}</div>`;
  }
  /* skip: 공통 서식에서 위쪽 제목·결재 줄을 빼고 그린다(그 자리는 headHtml) */
  function tblHtml(t, tp, O, skip = 0) {
    const cols = t.cols.map((w) => `${(+w).toFixed(1)}px`).join(' ');
    const rows = t.rows.slice(skip).map((h) => `minmax(${Math.max(14, +h).toFixed(1)}px,auto)`).join(' ');
    /* 테두리: 크롬은 CSS 선 굵기를 정수 px로 뭉개고 칸마다 따로 그리면 안쪽 선이 두 겹이 된다(0.12mm와 0.4mm가 같은 굵기) →
       칸 경계 위에 SVG 선을 얹어 서식의 실제 굵기(mm → px)·종류 그대로 그린다. 옛 서식(bd 없음)은 가는 선·굵은 선 */
    const edge = (x) => (!x || !x.w || x.s === 'none' ? null : { w: +x.w, s: x.s });
    const edgeOld = (n) => (n ? { w: n >= 2 ? 2 : 1, s: 'solid' } : null);
    const LINE = { l: [0, 0, 0, '100%'], r: ['100%', 0, '100%', '100%'], t: [0, 0, '100%', 0], b: [0, '100%', '100%', '100%'] };
    const cells = t.cells.filter((c) => c.r >= skip).map((c) => {
      const area = `grid-column:${c.c + 1}/span ${c.cs};grid-row:${c.r - skip + 1}/span ${c.rs}`;
      const st = [area, `justify-content:${c.va === 'top' ? 'flex-start' : c.va === 'bottom' ? 'flex-end' : 'center'}`];
      if (c.pad) st.push(`padding:${c.pad.map((x) => `${(+x).toFixed(1)}px`).join(' ')}`);
      if (c.fill) st.push(`background:${c.fill}`);
      const lines = 'lrtb'.split('').map((k) => {
        const e = c.bd ? edge(c.bd[k]) : edgeOld(c.b[k]);
        if (!e) return '';
        const [x1, y1, x2, y2] = LINE[k];
        const dash = e.s === 'dashed' ? ' stroke-dasharray="3 2"' : e.s === 'dotted' ? ' stroke-dasharray="1 1.5"' : '';
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="--w:${e.w.toFixed(2)}px"${dash}/>`;
      }).join('');
      return `<div class="htc" style="${st.join(';')}">${blocksHtml(c.body, `${tp}.r${c.r}c${c.c}.`, O)}</div>${lines ? `<svg class="hb" aria-hidden="true" style="${area}">${lines}</svg>` : ''}`;
    }).join('');
    let mg = t.mt !== undefined ? `;--tmt:${(+t.mt).toFixed(1)}px;--tmb:${(+t.mb).toFixed(1)}px;--tob:${(+t.ob || 0).toFixed(1)}px` : '';
    /* 문단 안 표의 가로 자리: 앞 글 폭만큼(ml) 또는 문단 정렬(가운데·오른쪽) — 보호자 확인서 점선 칸 등(2026-11-10) */
    if (t.ml) mg += `;margin-left:${(+t.ml).toFixed(1)}px`;
    else if (t.align === 'center') mg += ';margin-left:auto;margin-right:auto';
    else if (t.align === 'right') mg += ';margin-left:auto';
    return `<div class="htbl" style="grid-template-columns:${cols};grid-template-rows:${rows}${mg}">${cells}</div>`;
  }
  /* 공통 서식 위쪽 결재 칸: 원본과 같은 선·글꼴·높이로, 칸 이름·수·전결만 설정대로(hwpx-fill.js applyAppr와 같은 모양) */
  const headNames = (t0) => t0.cells.filter((c) => c.r === 0 && c.c >= 7).sort((a, b) => a.c - b.c);
  const sameHead = (t0) => { const n = headNames(t0).map((c) => c.body[0].text.replace(/\s+/g, '')); return SCH.jeon && n.length === SCH.appr.length && n.every((x, i) => x === SCH.appr[i].replace(/\s+/g, '')); };
  function headHtml(tpl, R) {
    const t0 = tpl.blocks[0], cellAt = (r, c) => t0.cells.find((x) => x.r === r && x.c === c);
    const title = cellAt(0, 0), label = t0.cells.find((x) => x.r === 0 && x.c === title.cs), names = headNames(t0);
    const colW = (from, n) => t0.cols.slice(from, from + n).reduce((a, w) => a + +w, 0);
    const NAMES = SCH.appr, N = NAMES.length, X0 = colW(0, 7), W = (colW(0, t0.cols.length) - X0) / N;
    const half = R === 3 && SCH.jeon;
    const cols = [colW(0, title.cs), colW(title.cs, label.cs)];
    for (let i = 0; i < N; i++) { if (half && i === N - 1) cols.push(W / 2, W / 2); else cols.push(W); }
    const rows = t0.rows.slice(0, R);
    const nm = (i) => { const p = names[i < N - 1 ? 0 : names.length - 1]; return { ...p, c: 2 + i, cs: half && i === N - 1 ? 2 : 1, r: 0, rs: 1, body: [{ ...p.body[0], text: NAMES[i], runs: undefined, brk: undefined, one: 1, align: 'center', left: 0, mb: 0 }] }; };
    const sign = names[0].c, last = names[names.length - 1];
    const signMid = cellAt(1, sign);
    const cells = [{ ...title, c: 0, cs: 1 }, { ...label, c: 1, cs: 1 }];
    for (let i = 0; i < N; i++) {
      cells.push(nm(i));
      if (i < N - 1) { cells.push({ ...signMid, r: 1, c: 2 + i, rs: R - 1, cs: 1 }); continue; }
      if (half) { for (const x of t0.cells.filter((y) => y.r >= 1 && y.r < R && y.c >= last.c)) cells.push({ ...x, c: 2 + i + (x.c - last.c), cs: 1 }); continue; }
      const lastSign = cellAt(1, last.c) || signMid;
      const bd = { ...signMid.bd, r: last.bd.r, b: signMid.bd.b };
      cells.push({ ...(R === 2 ? lastSign : signMid), r: 1, c: 2 + i, rs: R - 1, cs: 1, bd, body: SCH.jeon ? lastSign.body : [{ ...lastSign.body[0], text: '', runs: undefined, one: undefined }] });
    }
    cells.sort((a, b) => a.r - b.r || a.c - b.c);
    return `<div class="sf-head" data-appr="${esc(NAMES.join('|'))}">${tblHtml({ ...t0, cols, rows, cells, mb: 0, ob: 0 }, 'h', {})}</div>`;
  }
  const A4H = 1122.5;
  function pageHtml(kind, O) {
    const tpl = FORMS()[kind];
    if (!tpl) return `<div class="sf-page"><p>서식(${esc(kind)})이 없어요.</p></div>`;
    const pg = tpl.page;
    const R = SCH.form === 'common' ? HEAD_ROWS[kind] || 0 : 0;
    const skip = R && !sameHead(tpl.blocks[0]) ? R : 0;
    const body = skip ? headHtml(tpl, R) + tblHtml({ ...tpl.blocks[0], mt: 0 }, 't0', O, skip) + blocksHtml(tpl.blocks.slice(1), '', O, 1) : blocksHtml(tpl.blocks, '', O);
    /* A4보다 긴 서식(결석신고서 원본은 210×300mm): 한글이 A4에 그대로 찍듯 위 여백은 두고 아래 여백만 줄인다.
       예전엔 A4 높이에 넣으려고 글자를 94%로 줄여 아래로 갈수록 줄이 어긋남(교사 제보 2026-11-10) */
    const mb = Math.max(0, pg.mb - Math.max(0, pg.h - A4H));
    return `<div class="sf-page" data-form="${esc(kind)}" data-h="${(Math.min(pg.h, A4H) - pg.mt - mb - 4).toFixed(1)}" style="padding:${pg.mt}px ${pg.mr}px ${mb.toFixed(2)}px ${pg.ml}px"><div class="sf-in">${body}</div></div>`;
  }
  function photoPages(doc) {
    const f = doc.f || {};
    const list = [].concat(f.days || []).filter((d) => imgOk(d.photo) && dateOf(d.date)).sort((x, y) => x.date.localeCompare(y.date));
    const out = [];
    for (let i = 0; i < list.length; i += 2) {
      out.push(`<div class="sf-page sf-photos" data-form="photos">
        <div class="sf-ph-head">교외체험학습 사진 증빙 (${i / 2 + 1}/${Math.ceil(list.length / 2)}) · ${esc(hakbunOf(doc.cls, doc.no))} ${esc(doc.name)}</div>
        ${list.slice(i, i + 2).map((d) => `<figure><img class="sf-photo" alt="${esc(md(d.date))} 사진" src="${d.photo}"></figure>`).join('')}
      </div>`);
    }
    return out.join('');
  }
  /* 제출 한 건 → 인쇄할 쪽들(신청서+위임장, 보고서+별지+사진) */
  function pagesHtml(doc, opts) {
    SCH = school(opts && opts.school);
    const out = [pageHtml(doc.kind, fill(doc.kind, doc))];
    if (doc.kind === 'field-apply' && doc.f && doc.f.proxy) out.push(pageHtml('field-proxy', fill('field-proxy', doc)));
    if (doc.kind === 'field-report') out.push(...fillMore(doc).map((O) => pageHtml('field-report-more', O)), photoPages(doc));
    return out.join('');
  }

  const CSS = `
.sf-pages { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 10px 0 24px; }
.sf-scale { zoom: var(--sf-z, 1); }
.sf-page { box-sizing: border-box; width: 793.7px; min-height: 1122.5px; background: #fff; color: #000; box-shadow: 0 1px 6px rgb(0 0 0 / .18); font-family: "휴먼고딕", "Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; line-height: 1.45; }
.sf-page .serif { font-family: "Batang", "바탕", "AppleMyungjo", serif; }
.sf-page .sf-in { display: flex; flex-direction: column; }
.sf-page .sf-in > :last-child { margin-bottom: 0 !important; }
.sf-page .hp { white-space: pre-wrap; overflow-wrap: anywhere; margin: calc(var(--mt, 0px) - var(--h, 0em)) 0 calc(var(--mb, 0px) + var(--h, 0em)); }
.sf-page .htc > .hp:last-child, .sf-page .hbox > .hp:last-child { margin-bottom: calc(0px - var(--h, 0em)); }
.sf-page .htbl { margin: var(--tmt, 0px) 0 var(--tmb, 0px); }
.sf-page .htc > .htbl:last-child { margin-bottom: var(--tob, 0px); }
.sf-page .hp.fit { white-space: pre; overflow-wrap: normal; overflow-x: clip; }
.sf-page .hp.nw { white-space: pre; overflow-wrap: normal; }
.sf-page .htbl { display: grid; }
.sf-page .htc { display: flex; flex-direction: column; padding: 2px 4px; min-width: 0; }
.sf-page .hb { display: block; width: 100%; height: 100%; contain: size; z-index: 1; overflow: visible; pointer-events: none; }
.sf-page .hb line { stroke: #000; stroke-width: max(var(--w), .7px); stroke-linecap: square; }
.sf-page .v { color: #000; font-weight: inherit; }
.sf-page .hp, .sf-page .hp * { -webkit-text-stroke: var(--sb, 0) currentColor; }
.sf-page .dl { display: inline-block; max-width: 100%; height: .5em; vertical-align: middle; background: repeating-linear-gradient(90deg, #000 0 .47em, transparent .47em .625em) 0 50% / 100% .055em no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sf-page .dl > span { font-size: 0; }
.sf-page .fw { display: inline-block; width: .5em; overflow: clip; text-indent: 0; letter-spacing: 0; }
.sf-page .hn { letter-spacing: var(--sn, inherit); }
.sf-page .ln { display: block; }
.sf-page .ln + .ln { text-indent: 0; }
.sf-page .ln.jl { text-align: justify; text-align-last: justify; }
.sf-page .hbox { box-sizing: border-box; display: flex; flex-direction: column; max-width: 100%; }
.sf-page .sf-circ { display: inline-block; min-width: 1.3em; border: 1px solid #000; border-radius: 50%; text-align: center; line-height: 1.2; }
.sf-page .sf-sign { position: relative; display: inline-block; text-align: center; }
.sf-page .sf-sig { position: absolute; left: 50%; top: 50%; width: 5.6em; height: 2.5em; object-fit: contain; transform: translate(calc(-50% - var(--sx, 0px)), -55%); pointer-events: none; }
.sf-page .sf-sign.sm .sf-sig { width: 3.55em; }
.sf-photos { padding: 56px 64px; display: flex; flex-direction: column; gap: 18px; }
.sf-ph-head { font-size: 15px; font-weight: 700; border-bottom: 2px solid #111; padding-bottom: 6px; }
.sf-photos figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.sf-photos .sf-photo { max-width: 100%; max-height: 460px; object-fit: contain; border: 1px solid #ccc; }
@media print {
  html, body { background: #fff !important; }
  @page { size: A4; margin: 0; }
  .sf-pages { display: block; padding: 0; gap: 0; }
  .sf-scale { zoom: 1 !important; }
  .sf-page { box-shadow: none; margin: 0; min-height: 0; break-after: page; page-break-after: always; }
  .sf-page:last-child { break-after: auto; page-break-after: auto; }
  .sf-page .v { color: #000; }
  .sf-page .sf-circ { border-color: #000; }
  .sf-page .hb line { stroke-width: var(--w); }
}`;
  function ensureStyle(doc = root.document) {
    if (!doc || doc.getElementById('sf-style')) return;
    const st = doc.createElement('style');
    st.id = 'sf-style';
    st.textContent = CSS;
    doc.head.appendChild(st);
  }
  /* host 안에 쪽들을 그리고 화면 폭에 맞춘다 */
  function mount(host, doc, opts) {
    ensureStyle(host.ownerDocument);
    measureFonts(host.ownerDocument);
    host.innerHTML =`<div class="sf-scale"><div class="sf-pages">${pagesHtml(doc, opts)}</div></div>`;
    const sc = host.querySelector('.sf-scale');
    const fit = () => sc.style.setProperty('--sf-z', String(Math.min(1, Math.max(0.3, (host.clientWidth - 8) / 794))));
    /* 한 쪽에 들어가게: 이 기기 글꼴이 한글 서식 글꼴보다 넓으면 글자만 조금씩 줄인다(표 칸 폭은 그대로, 최소 70%). A4 높이 기준 */
    sc.style.setProperty('--sf-z', '1');
    host.querySelectorAll('.sf-page .hp.fit').forEach((el) => {
      const room = el.clientWidth + 1; /* 넘치면(scrollWidth가 더 크면) 줄임 */
      const base = parseFloat(getComputedStyle(el).fontSize) || 14;
      for (let k = 1; k >= 0.6 && el.scrollWidth > room; k = Math.round((k - 0.05) * 100) / 100) el.style.fontSize = `${(base * (k - 0.05)).toFixed(1)}px`;
    });
    host.querySelectorAll('.sf-page[data-h]').forEach((pg) => {
      const inner = pg.querySelector('.sf-in'), room = +pg.dataset.h;
      for (let fs = 1; fs >= 0.73 && inner.offsetHeight > room; fs = Math.round((fs - 0.03) * 100) / 100) pg.style.setProperty('--fs', String(fs - 0.03));
    });
    /* 서명이 오른쪽으로 넘치면 왼쪽으로 당긴다: 표 칸 안이면 칸 선 안쪽까지, 맨 위 문단은 오른쪽 여백을 2mm만 넘게(교사 제보 2026-11-11 '오른쪽이 잘려요') */
    host.querySelectorAll('img.sf-sig').forEach((im) => {
      const cell = im.closest('.htc'), box = cell || im.closest('.sf-in');
      if (!box) return;
      const over = im.getBoundingClientRect().right - (box.getBoundingClientRect().right + (cell ? -3 : 8));
      if (over > 0) im.style.setProperty('--sx', `${over.toFixed(1)}px`);
    });
    fit();
    /* 서명은 빈 테두리를 덜고 굵게(이미 낸 서류의 서명도) */
    host.querySelectorAll('img.sf-sig').forEach((im) => { thickSig(im.getAttribute('src'), 20, 9).then((s) => { if (im.isConnected) im.src = s; }, () => {}); });
    return { fit, pages: host.querySelectorAll('.sf-page').length };
  }

  /* 서명 그림 다듬기(교사 요청 2026-11-02 '사인할 때 글씨가 좀 두껍게'): 글씨 둘레의 빈 곳을 덜고, 서식에 놓일 크기(mmW×mmH) 기준으로 인쇄물에서 선이 SIG_ADD_MM만큼 굵어지게 한다 */
  const SIG_ADD_MM = 0.35;
  async function thickSig(src, mmW, mmH) {
    if (!imgOk(src) || !/^data:image\/png/.test(src)) return src;
    const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => no(new Error('서명 그림을 읽지 못했어요.')); x.src = src; });
    const w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) return src;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0);
    const px = cx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 32) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return src;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    /* 마구 작게 쓴 서명이 너무 커지지 않게 글씨 폭을 서명 칸의 40% 이상으로 셈 */
    const mmPerPx = Math.min(mmW / Math.max(bw, w * 0.4), mmH / Math.max(bh, h * 0.4));
    const r = Math.max(0.6, (SIG_ADD_MM / 2) / mmPerPx), pad = Math.ceil(r) + 1;
    const out = document.createElement('canvas');
    out.width = bw + pad * 2; out.height = bh + pad * 2;
    const ox = out.getContext('2d');
    ox.drawImage(im, pad - x0, pad - y0);
    const STEPS = 16;
    for (let i = 0; i < STEPS; i++) { const a = (i / STEPS) * Math.PI * 2; ox.drawImage(im, pad - x0 + Math.cos(a) * r, pad - y0 + Math.sin(a) * r); }
    ox.globalCompositeOperation = 'source-in';
    ox.fillStyle = '#000';
    ox.fillRect(0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  }

  /* ── 폰에서 쓰는 도구: 손가락 서명, 사진 줄이기 ───────────── */
  function sigPad(canvas, onChange) {
    const ctx = canvas.getContext('2d');
    let drawing = false, dirty = false, last = null;
    const size = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1);
      if (!r.width) return;
      const keep = dirty ? canvas.toDataURL('image/png') : '';
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
      if (keep) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = keep; }
    };
    const pt = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => { drawing = true; last = pt(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* 일부 브라우저 */ } ctx.beginPath(); ctx.arc(last[0], last[1], 1.8, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill(); dirty = true; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = pt(e);
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      last = p; dirty = true;
    });
    const end = () => { if (!drawing) return; drawing = false; if (onChange) onChange(api.value()); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', end);
    const api = {
      value: () => (dirty ? canvas.toDataURL('image/png') : ''),
      clear: () => { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; if (onChange) onChange(''); },
      load: (src) => {
        if (!imgOk(src)) return;
        const im = new Image();
        im.onload = () => { const r = canvas.getBoundingClientRect(); ctx.drawImage(im, 0, 0, r.width, r.height); dirty = true; };
        im.src = src;
      },
      size,
    };
    size();
    return api;
  }
  /* 사진: 폰에서 긴 변 1280px, JPEG로 줄여 올린다(얼굴 확인용으로 충분, 용량은 보통 100~250KB) */
  async function shrinkPhoto(file, max = 1280, q = 0.72) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
      src = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('사진을 읽지 못했어요.')); im.src = URL.createObjectURL(file); });
    }
    const w = src.width, h = src.height, z = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * z)); cv.height = Math.max(1, Math.round(h * z));
    const cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(src, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', q);
  }

  root.StudentForms = {
    KIND, ATT, AKIND, ASUB, LEARN, LEARN_PICK, FACE,
    dateOf, isoOf, today, addDays, isWeekend, weekdays, nextSchoolDay, prevSchoolDay, dayName, md, range, submitDateProblem, schoolDate, printDate, fixDate,
    normName, classParts, hakbunOf, parseHakbun, stuHash, telOk, imgOk,
    proofGroup, proofsFor, needsGuardianNote, problems, meta, summary, teacherCheck, fieldEdit,
    paths, fill, fillMore, reportFlow, wrapAt, pagesHtml, mount, ensureStyle, sigPad, thickSig, shrinkPhoto, esc, school, APPR,
  };
})(typeof window !== 'undefined' ? window : globalThis);
