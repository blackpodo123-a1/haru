// 하루 수첩 위젯 (Scriptable용)
// 1) App Store에서 Scriptable(무료)을 설치하고, 새 스크립트를 만들어 이 내용을 통째로 붙여넣으세요.
// 2) Scriptable 앱 안에서 이 스크립트를 한 번 실행해 하루 수첩 이메일·비밀번호로 로그인하세요.
//    로그인 정보는 이 아이폰의 키체인에만 저장돼요.
// 3) 홈 화면을 길게 눌러 위젯 추가 → Scriptable → 크기 고르기 → 위젯을 눌러 Script에서 이 스크립트를 고르세요.
// 4) 위젯 편집의 Parameter 칸에 글자를 넣으면 모양이 바뀌어요. 띄어쓰기로 여러 개 같이 써도 돼요.
//    색: 밝게, 어둡게, 노랑, 하늘, 분홍, 초록, 보라 (비우면 폰 설정 따라)
//    모양: 달력 (한 달 달력. 큰 위젯에서 날마다 일정 제목까지 보여요)
//    날씨: 지금 있는 곳 날씨가 나와요(위치를 못 쓰면 서울). 빼고 싶으면 Parameter에 날씨끄기
//    위젯을 누르면 Safari로 하루 수첩이 열려요. (아이폰은 홈 화면 앱을 바로 여는 주소를 허락하지 않아요)
//    Safari에서 처음 한 번은 로그인해야 해요. 기록은 서버에서 같이 보여요.

const SUPABASE_URL = 'https://ytqnsqozqwwzouffchrx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_eQLS3XyfRYuhuAbbzDdAdA_ibpdgcMf';
const APP_URL = 'https://blackpodo123-a1.github.io/haru/';

const K = { email: 'haru.email', refresh: 'haru.refresh', access: 'haru.access', exp: 'haru.exp', cache: 'haru.cache' };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const HL = { 'hl-1': '#F2C81F', 'hl-2': '#3FC79A', 'hl-3': '#F27BA0', 'hl-4': '#5AA6F0', 'hl-5': '#9D86F2', 'hl-6': '#F59E4C', 'hl-7': '#8CC63F', 'hl-8': '#C49A6C' };

const PARAM = String((typeof args !== 'undefined' && args && args.widgetParameter) || '').toLowerCase();
const has = (...w) => w.some(x => PARAM.includes(x));
const CAL = has('달력', '캘린더', 'calendar');
const OPEN_URL = APP_URL;
const WX_ON = !has('날씨끄기', '날씨 끄기', 'noweather');
let WX = null;
const T = {
  light:  { bg: '#FCFCFA', ink: '#1E2040', ink2: '#585B78', ink3: '#9597AD', line: '#E4E4EC', accent: '#3A3ED6', onAccent: '#FFFFFF', red: '#D2384F' },
  dark:   { bg: '#14151D', ink: '#ECECF5', ink2: '#A9ABC4', ink3: '#6E7089', line: '#2B2C3B', accent: '#9497FF', onAccent: '#14151D', red: '#FF7A8A' },
  yellow: { bg: '#FFE97A', ink: '#2A2410', ink2: '#5A4F22', ink3: '#8C7C3A', line: '#E8CF55', accent: '#2A2410', onAccent: '#FFE97A', red: '#C8283F' },
  sky:    { bg: '#CFE4F9', ink: '#17223D', ink2: '#3D4E6E', ink3: '#6B7FA3', line: '#B3CFEC', accent: '#3A3ED6', onAccent: '#FFFFFF', red: '#C8283F' },
  pink:   { bg: '#FAD6E1', ink: '#3A1B29', ink2: '#6B3D51', ink3: '#9C6B80', line: '#EDBACB', accent: '#B8335F', onAccent: '#FFFFFF', red: '#B8283F' },
  green:  { bg: '#D1EFDA', ink: '#12301E', ink2: '#3A6249', ink3: '#6A947A', line: '#B2DDBF', accent: '#1F7A4A', onAccent: '#FFFFFF', red: '#C8283F' },
  purple: { bg: '#E2DAFF', ink: '#21184A', ink2: '#4A3F7A', ink3: '#7D72AE', line: '#CCC0F5', accent: '#5B47D6', onAccent: '#FFFFFF', red: '#C8283F' },
};
const THEME = has('어둡', '검정', 'dark') ? 'dark' : has('밝', '흰', 'white', 'light') ? 'light' : has('노랑', 'yellow') ? 'yellow'
  : has('하늘', '파랑', 'blue', 'sky') ? 'sky' : has('분홍', '핑크', 'pink') ? 'pink' : has('초록', 'green') ? 'green' : has('보라', 'purple') ? 'purple' : null;
const col = k => THEME ? new Color(T[THEME][k]) : Color.dynamic(new Color(T.light[k]), new Color(T.dark[k]));
const C = { bg: col('bg'), ink: col('ink'), ink2: col('ink2'), ink3: col('ink3'), line: col('line'), accent: col('accent'), onAccent: col('onAccent'), red: col('red') };

const HOLIDAYS = {
  '2026-01-01':'신정','2026-02-16':'설 연휴','2026-02-17':'설날','2026-02-18':'설 연휴','2026-03-01':'삼일절','2026-03-02':'대체공휴일',
  '2026-05-01':'노동절','2026-05-05':'어린이날','2026-05-24':'부처님오신날','2026-05-25':'대체공휴일','2026-06-03':'지방선거일','2026-06-06':'현충일',
  '2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일','2026-09-24':'추석 연휴','2026-09-25':'추석','2026-09-26':'추석 연휴',
  '2026-10-03':'개천절','2026-10-05':'대체공휴일','2026-10-09':'한글날','2026-12-25':'성탄절',
  '2027-01-01':'신정','2027-02-06':'설 연휴','2027-02-07':'설날','2027-02-08':'설 연휴','2027-02-09':'대체공휴일','2027-03-01':'삼일절',
  '2027-05-01':'노동절','2027-05-03':'대체공휴일','2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-06-06':'현충일',
  '2027-07-17':'제헌절','2027-07-19':'대체공휴일','2027-08-15':'광복절','2027-08-16':'대체공휴일','2027-09-14':'추석 연휴','2027-09-15':'추석',
  '2027-09-16':'추석 연휴','2027-10-03':'개천절','2027-10-04':'대체공휴일','2027-10-09':'한글날','2027-10-11':'대체공휴일','2027-12-25':'성탄절','2027-12-27':'대체공휴일'
};

// 위젯 크기(포인트). Apple 안내 표의 값. 표에 없는 폰은 가장 가까운 폭으로 비례 계산.
const SIZES = [
  [440, 956, 170, 364, 382], [430, 932, 170, 364, 382], [428, 926, 170, 364, 382], [414, 896, 169, 360, 379], [414, 736, 159, 348, 357],
  [402, 874, 158, 338, 354], [393, 852, 158, 338, 354], [390, 844, 158, 338, 354], [375, 812, 155, 329, 345], [375, 667, 148, 321, 324], [320, 568, 141, 292, 311]
];
function famKind(f) {
  f = String(f || '').toLowerCase();
  if (f.startsWith('accessory')) return 'lock';
  if (f === 'small' || f === 'medium' || f === 'large') return f;
  if (f.includes('extra') || f.includes('xl')) return 'xl';
  return 'medium';
}
function widgetBox(kind) {
  let sw = 390, sh = 844;
  try { const z = Device.screenSize(); sw = Math.min(z.width, z.height) || 390; sh = Math.max(z.width, z.height) || 844; } catch (e) {}
  let row = SIZES.find(r => r[0] === sw && r[1] === sh), k = 1;
  if (!row) { row = SIZES.reduce((a, r) => Math.abs(r[0] - sw) < Math.abs(a[0] - sw) ? r : a, SIZES[0]); k = sw / row[0]; }
  const sm = row[2] * k, mw = row[3] * k, lh = row[4] * k;
  if (kind === 'small') return { w: sm, h: sm };
  if (kind === 'large') return { w: mw, h: lh };
  if (kind === 'xl') return { w: mw, h: (2 * lh - sm) * 0.96 }; // 큰 위젯 4칸 → 6칸 높이로 어림, 넉넉히 줄여 잡음
  return { w: mw, h: sm };
}

const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const kget = k => Keychain.contains(k) ? Keychain.get(k) : null;

// ---------- auth ----------
async function authCall(grant, body) {
  const r = new Request(SUPABASE_URL + '/auth/v1/token?grant_type=' + grant);
  r.method = 'POST';
  r.headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  r.body = JSON.stringify(body);
  const j = await r.loadJSON();
  const st = r.response ? r.response.statusCode : 0;
  if (st >= 300 || !j.access_token) {
    const e = new Error((j && (j.error_description || j.msg || j.message)) || ('로그인 실패 ' + st));
    e.status = st; throw e;
  }
  Keychain.set(K.refresh, j.refresh_token);
  Keychain.set(K.access, j.access_token);
  Keychain.set(K.exp, String(Date.now() + (j.expires_in || 3600) * 1000 - 120000));
  return j.access_token;
}
async function token() {
  const acc = kget(K.access), exp = Number(kget(K.exp) || 0);
  if (acc && Date.now() < exp) return acc;
  const rt = kget(K.refresh);
  if (!rt) return null;
  return await authCall('refresh_token', { refresh_token: rt });
}
async function loginFlow() {
  const a = new Alert();
  a.title = '하루 수첩 로그인';
  a.message = '하루 수첩에서 쓰는 이메일과 비밀번호를 넣어 주세요. 이 아이폰 키체인에만 저장돼요.';
  a.addTextField('이메일', kget(K.email) || '');
  a.addSecureTextField('비밀번호', '');
  a.addAction('로그인');
  a.addCancelAction('취소');
  if (await a.presentAlert() === -1) return false;
  const email = a.textFieldValue(0).trim(), pw = a.textFieldValue(1);
  try {
    await authCall('password', { email, password: pw });
    Keychain.set(K.email, email);
    return true;
  } catch (e) {
    const b = new Alert(); b.title = '로그인하지 못했어요';
    b.message = /invalid/i.test(e.message) ? '이메일이나 비밀번호가 맞지 않아요.' : e.message;
    b.addAction('확인'); await b.presentAlert();
    return false;
  }
}
function logout() { Object.values(K).forEach(k => { if (Keychain.contains(k)) Keychain.remove(k); }); }

// ---------- data ----------
async function rest(path, tok) {
  const r = new Request(SUPABASE_URL + '/rest/v1/' + path);
  r.headers = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + tok };
  const j = await r.loadJSON();
  const st = r.response ? r.response.statusCode : 0;
  if (st >= 300) { const e = new Error('데이터 ' + st); e.status = st; throw e; }
  return j;
}
async function load() {
  const now = new Date(), t = ymd(now);
  const tm = new Date(now.getTime() + 86400000), tomorrow = ymd(tm);
  let tok = await token();
  if (!tok) return { needLogin: true };
  const q1 = 'docs?select=kind,key,data&deleted=eq.false&or=(kind.eq.settings,and(kind.eq.day,key.eq.' + t + '),data->>date.eq.' + t + ',and(data->>date.lt.' + t + ',data->>endDate.gte.' + t + '),data->>deadline.eq.' + t + ',data->>deadline.eq.' + tomorrow + ')';
  const q2 = 'docs?select=key,data&deleted=eq.false&kind=eq.item&data->>kind=eq.todo&data->>done=eq.false&data->>date=lt.' + t;
  let docs, late;
  try { docs = await rest(q1, tok); late = await rest(q2, tok); }
  catch (e) {
    if (e.status === 401) { Keychain.remove(K.access); tok = await token(); docs = await rest(q1, tok); late = await rest(q2, tok); }
    else throw e;
  }
  const out = { date: t, tomorrow, docs, late: (late || []).map(r => r.data).filter(d => d && d.priority !== 'low').length, at: Date.now() };
  Keychain.set(K.cache, JSON.stringify(out));
  return out;
}

// ws: 한 주 시작 (0 일요일, 1 월요일) - 앱 설정을 따른다
function monthGrid(now, ws) {
  ws = ws ? 1 : 0;
  const first = new Date(now.getFullYear(), now.getMonth(), 1), lead = (first.getDay() - ws + 7) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - lead);
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((lead + dim) / 7);
  const days = [];
  for (let i = 0; i < weeks * 7; i++) days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  return { days, weeks, month: now.getMonth(), year: now.getFullYear() };
}
async function loadMonth() {
  const now = new Date();
  // 주 시작 설정을 아직 모르니 앞뒤로 일주일씩 넉넉히 가져온다
  const a = ymd(new Date(now.getFullYear(), now.getMonth(), -7)), b = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 7));
  let tok = await token();
  if (!tok) return { needLogin: true };
  const q = 'docs?select=kind,key,data&deleted=eq.false&or=(kind.eq.settings,and(kind.eq.day,key.gte.' + a + ',key.lte.' + b + '),and(kind.eq.item,data->>date.gte.' + a + ',data->>date.lte.' + b + '),and(kind.eq.item,data->>date.lt.' + a + ',data->>endDate.gte.' + a + '))';
  let docs;
  try { docs = await rest(q, tok); }
  catch (e) { if (e.status === 401) { Keychain.remove(K.access); tok = await token(); docs = await rest(q, tok); } else throw e; }
  const out = { cal: true, date: ymd(now), docs, at: Date.now() };
  Keychain.set(K.cache + '.cal', JSON.stringify(out));
  return out;
}

function summarize(d) {
  const settings = ((d.docs || []).find(x => x.kind === 'settings') || {}).data || {};
  const cats = {}; (settings.cats || []).forEach(c => { cats[c.id] = HL[c.color] || null; });
  const items = (d.docs || []).filter(x => x.kind === 'item' && x.data).map(x => x.data);
  const day = ((d.docs || []).find(x => x.kind === 'day' && x.key === d.date) || {}).data || {};
  const multi = i => typeof i.endDate === 'string' && i.endDate > i.date;
  const events = items.filter(i => i.kind === 'event' && (i.date === d.date || (multi(i) && i.date <= d.date && d.date <= i.endDate))).map(i => multi(i) ? Object.assign({}, i, { time: null }) : i).sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
  const rank = { high: 0, normal: 1, low: 2 };
  const todos = items.filter(i => i.kind === 'todo' && i.date === d.date && !i.done).sort((a, b) => (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1) || (a.order || 0) - (b.order || 0));
  const doneCount = items.filter(i => i.kind === 'todo' && i.date === d.date && i.done).length;
  const deadlines = items.filter(i => i.kind === 'todo' && !i.done && i.date !== d.date && (i.deadline === d.date || i.deadline === d.tomorrow));
  const wd = new Date(d.date + 'T00:00:00').getDay();
  const hs = (settings.habits || []).filter(h => !h.archived && (h.name || '').trim() && !(h.freq && h.freq.type === 'weekly') && (!h.days || !h.days.length || h.days.includes(wd)) && (!h.since || h.since <= d.date));
  const log = day.habits || {};
  const hOff = hs.filter(h => log[h.id] === 'rest' || log[h.id] === 'moved').length;
  const hDone = hs.filter(h => log[h.id] === 'done').length;
  return { events, todos, doneCount, deadlines, cats, habits: hs.length ? { done: hDone, total: hs.length - hOff } : null, late: d.late || 0 };
}

// ---------- drawing ----------
function addLine(parent, opt) {
  const row = parent.addStack();
  row.layoutHorizontally(); row.centerAlignContent(); row.spacing = 6;
  if (opt.left != null) {
    const l = row.addText(opt.left);
    l.font = Font.mediumMonospacedSystemFont ? Font.mediumMonospacedSystemFont(opt.size - 1) : Font.systemFont(opt.size - 1);
    l.textColor = opt.leftColor || C.ink3; l.lineLimit = 1;
  }
  if (opt.bar) { const b = row.addStack(); b.size = new Size(3, opt.size + 2); b.cornerRadius = 1.5; b.backgroundColor = new Color(opt.bar); }
  const t = row.addText(opt.text);
  t.font = opt.bold ? Font.semiboldSystemFont(opt.size) : Font.systemFont(opt.size);
  t.textColor = opt.color || C.ink; t.lineLimit = 1;
  row.addSpacer();
}
function lines(sum, family) {
  const out = [];
  for (const e of sum.events) out.push({ left: e.time || '종일', text: e.title, bar: sum.cats[e.cat] || null, bold: true });
  for (const t of sum.todos) out.push({ left: t.priority === 'high' ? '●' : '○', leftColor: t.priority === 'high' ? C.red : C.ink3, text: t.title, bar: sum.cats[t.cat] || null });
  for (const t of sum.deadlines) out.push({ left: '마감', leftColor: C.red, text: t.title });
  return out;
}
// 잠금 화면: 지금부터 남은 일정을 먼저, 없으면 할 일
function upcoming(sum, now) {
  const isToday = now.toDateString() === new Date().toDateString();
  const hm = pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
  const allDay = sum.events.filter(e => !e.time);
  const timed = sum.events.filter(e => e.time && (!isToday || (e.endTime || e.time) >= hm));
  return timed.concat(allDay);
}
function buildLock(w, sum, now, family) {
  const ev = upcoming(sum, now);
  const left = sum.todos.length;
  if (family === 'accessoryInline') {
    const e = ev[0];
    w.addText((WX ? WX.icon + WX.now + '° ' : '') + (e ? (e.time ? e.time + ' ' : '') + e.title : left ? '할 일 ' + left + '개 남음' : '오늘 일정 없음'));
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
    const top = s.addStack(); top.addSpacer();
    const n = top.addText(String(left)); n.font = Font.boldRoundedSystemFont ? Font.boldRoundedSystemFont(22) : Font.boldSystemFont(22); top.addSpacer();
    const bot = s.addStack(); bot.addSpacer();
    const l = bot.addText('할 일'); l.font = Font.systemFont(10); bot.addSpacer();
    return w;
  }
  // 직사각형
  w.setPadding(0, 0, 0, 0);
  const h = w.addText((now.getMonth() + 1) + '/' + now.getDate() + ' ' + WD[now.getDay()] + (WX ? ' ' + WX.icon + WX.now + '°' : '') + (left ? ' · 할 일 ' + left : ''));
  h.font = Font.semiboldSystemFont(13); h.lineLimit = 1;
  const rows = ev.map(e => (e.time || '종일') + ' ' + e.title).concat(sum.todos.map(t => (t.priority === 'high' ? '● ' : '○ ') + t.title));
  if (!rows.length) { const t = w.addText(sum.doneCount ? '오늘 할 일 다 끝냈어요' : '오늘 일정 없음'); t.font = Font.systemFont(12); }
  rows.slice(0, 2).forEach(r => { const t = w.addText(r); t.font = Font.systemFont(12); t.lineLimit = 1; });
  return w;
}

function buildCalendar(d, family) {
  const w = new ListWidget();
  w.backgroundColor = C.bg; w.url = OPEN_URL;
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  const kind = famKind(family), box = widgetBox(kind);
  const large = kind === 'large' || kind === 'xl', small = kind === 'small';
  const P = small ? [10, 10, 8, 10] : large ? [12, 14, 10, 14] : [10, 14, 8, 14];
  w.setPadding(P[0], P[1], P[2], P[3]);
  if (d.needLogin || d.error) {
    const t = w.addText(d.needLogin ? 'Scriptable 앱에서 이 스크립트를 한 번 실행해 로그인해 주세요' : '불러오지 못했어요\n' + d.error);
    t.font = Font.systemFont(13); t.textColor = C.ink2; return w;
  }
  const settings = ((d.docs || []).find(x => x.kind === 'settings') || {}).data || {};
  const ws = settings.weekStart === 'mon' ? 1 : 0;
  const now = new Date(d.date + 'T00:00:00'), g = monthGrid(now, ws), today = d.date;
  const cats = {}; (settings.cats || []).forEach(c => { cats[c.id] = HL[c.color] || null; });
  const vac = {}; (d.docs || []).forEach(x => { if (x.kind === 'day' && x.data && x.data.vac) vac[x.key] = true; });
  const byDate = {};
  (d.docs || []).forEach(x => {
    const i = x.kind === 'item' && x.data; if (!i || !i.date || (i.kind === 'todo' && i.done)) return;
    if (i.kind === 'event' && typeof i.endDate === 'string' && i.endDate > i.date) {
      // 여러 날 일정: 기간 안의 날마다 넣는다
      const p = i.date.split('-').map(Number);
      for (let k = 0; k < 92; k++) { const dd = ymd(new Date(p[0], p[1] - 1, p[2] + k)); if (dd > i.endDate) break; (byDate[dd] = byDate[dd] || []).push(Object.assign({}, i, { time: null })); }
    } else (byDate[i.date] = byDate[i.date] || []).push(i);
  });
  Object.values(byDate).forEach(l => l.sort((a, b) => (a.kind === 'event' ? 0 : 1) - (b.kind === 'event' ? 0 : 1) || ((a.time || '') < (b.time || '') ? -1 : 1)));

  const head = w.addStack(); head.layoutHorizontally(); head.centerAlignContent();
  const hSize = large ? 17 : small ? 12 : 13, headH = Math.ceil(hSize * 1.3), headGap = large ? 6 : 3;
  head.size = new Size(0, headH);
  const ht = head.addText((g.month + 1) + '월'); ht.font = Font.boldSystemFont(hSize); ht.textColor = C.ink;
  head.addSpacer(6);
  const hy = head.addText(String(g.year)); hy.font = Font.systemFont(small ? 9 : large ? 12 : 10); hy.textColor = C.ink3;
  head.addSpacer();
  if (WX) { const wt = head.addText(WX.icon + ' ' + WX.now + '°' + (small ? '' : '  ' + WX.hi + '°/' + WX.lo + '°')); wt.font = Font.mediumSystemFont(small ? 9 : large ? 12 : 10); wt.textColor = C.ink2; wt.lineLimit = 1; }
  w.addSpacer(headGap);

  // 위젯 높이에서 거꾸로 칸 높이를 계산해서 아래가 잘리지 않게 한다
  const gap = small ? 1 : 2, wdH = small ? 10 : large ? 13 : 11;
  const avail = box.h - P[0] - P[2] - headH - headGap - wdH - 2 - 6;
  const cellH = Math.max(9, Math.floor((avail - gap * (g.weeks - 1)) / g.weeks));
  const cellW = Math.max(14, Math.floor((box.w - P[1] - P[3] - gap * 6) / 7));
  const tFont = large && cellH >= 72 ? 9 : 8, tLine = tFont + 3;
  const numH = Math.min(small ? 12 : 16, cellH);
  const titles = large ? Math.max(0, Math.floor((cellH - numH - 4 - 9) / tLine)) : 0;

  const wr = w.addStack(); wr.layoutHorizontally(); wr.spacing = gap; wr.size = new Size(0, wdH);
  (ws ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]).forEach(i => { const x = WD[i]; const c = wr.addStack(); c.size = new Size(cellW, wdH); c.centerAlignContent();
    const t = c.addText(x); t.font = Font.mediumSystemFont(small ? 7 : 9); t.textColor = i === 0 ? C.red : C.ink3; });
  w.addSpacer(2);

  for (let r = 0; r < g.weeks; r++) {
    if (r) w.addSpacer(gap);
    const row = w.addStack(); row.layoutHorizontally(); row.spacing = gap; row.size = new Size(0, cellH);
    for (let c = 0; c < 7; c++) {
      const day = g.days[r * 7 + c], key = ymd(day), out = day.getMonth() !== g.month;
      const items = byDate[key] || [];
      const cell = row.addStack(); cell.size = new Size(cellW, cellH); cell.layoutVertically(); cell.spacing = 1;
      if (large) { cell.setPadding(2, 2, 1, 1); }
      const red = c === 0 || HOLIDAYS[key] || vac[key];
      const nr = cell.addStack(); nr.layoutHorizontally(); nr.centerAlignContent();
      if (!large) nr.addSpacer();
      const ns = nr.addStack(); ns.centerAlignContent();
      const isToday = key === today;
      if (isToday) { ns.backgroundColor = C.accent; ns.cornerRadius = numH / 2; ns.size = new Size(small ? 13 : 17, numH); }
      const nt = ns.addText(String(day.getDate()));
      nt.font = isToday ? Font.boldSystemFont(small ? 8 : 10) : Font.mediumSystemFont(small ? 8 : 10);
      nt.textColor = isToday ? C.onAccent : red ? C.red : C.ink;
      if (out) nt.textOpacity = 0.35;
      if (!large) nr.addSpacer();
      if (large) {
        items.slice(0, titles).forEach(i => {
          const lr = cell.addStack(); lr.layoutHorizontally(); lr.centerAlignContent(); lr.spacing = 2;
          const bar = lr.addStack(); bar.size = new Size(2, tFont); bar.cornerRadius = 1;
          bar.backgroundColor = cats[i.cat] ? new Color(cats[i.cat]) : (i.kind === 'event' ? C.accent : C.ink3);
          const tt = lr.addText(i.title); tt.font = i.kind === 'event' ? Font.mediumSystemFont(tFont) : Font.systemFont(tFont);
          tt.textColor = C.ink; tt.lineLimit = 1; if (out) tt.textOpacity = 0.4;
        });
        if (items.length > titles) { const m = cell.addText('+' + (items.length - titles)); m.font = Font.systemFont(7); m.textColor = C.ink3; }
      } else if (items.length && cellH - numH >= 4) {
        const dr = cell.addStack(); dr.layoutHorizontally(); dr.addSpacer();
        const dot = dr.addStack(); dot.size = new Size(small ? 3 : 4, small ? 3 : 4); dot.cornerRadius = 2;
        dot.backgroundColor = items.some(i => i.kind === 'event') ? C.accent : C.ink3;
        if (out) dot.backgroundColor = C.line;
        dr.addSpacer();
      }
      cell.addSpacer();
    }
  }
  w.addSpacer();
  return w;
}

function build(d, family) {
  if (CAL && !String(family || '').startsWith('accessory')) return buildCalendar(d, family);
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = OPEN_URL;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const kind = famKind(family), small = kind === 'small', large = kind === 'large' || kind === 'xl', lock = kind === 'lock';
  if (!lock) w.setPadding(small ? 14 : 16, small ? 14 : 18, small ? 12 : 14, small ? 14 : 18);

  if (d.needLogin || d.error) {
    const t = w.addText(d.needLogin ? 'Scriptable 앱에서 이 스크립트를 한 번 실행해 로그인해 주세요' : '불러오지 못했어요\n' + d.error);
    t.font = Font.systemFont(13); t.textColor = C.ink2;
    return w;
  }
  const sum = summarize(d);
  const now = new Date(d.date + 'T00:00:00');
  const ls = lines(sum, family);

  if (lock) return buildLock(w, sum, now, String(family || ''));

  const head = w.addStack(); head.layoutHorizontally(); head.centerAlignContent(); head.spacing = 8;
  const big = head.addText(String(now.getDate()));
  big.font = Font.boldSystemFont(small ? 30 : 34); big.textColor = C.ink;
  const col = head.addStack(); col.layoutVertically(); col.spacing = 1;
  const wdT = col.addText((now.getMonth() + 1) + '월 ' + WD[now.getDay()] + '요일');
  wdT.font = Font.semiboldSystemFont(small ? 11 : 13); wdT.textColor = C.accent;
  const bits = [];
  if (sum.todos.length || sum.doneCount) bits.push('할 일 ' + sum.todos.length);
  if (sum.habits) bits.push('습관 ' + sum.habits.done + '/' + sum.habits.total);
  if (sum.late) bits.push('밀림 ' + sum.late);
  const sub = col.addText(bits.join(' · ') || '여유로운 하루');
  sub.font = Font.systemFont(small ? 10 : 12); sub.textColor = sum.late ? C.red : C.ink2; sub.lineLimit = 1;
  head.addSpacer();
  addWeather(head, small ? 12 : 15, small);
  w.addSpacer(small ? 8 : 10);

  const max = small ? 3 : large ? Math.max(4, Math.floor((widgetBox(kind).h - 30 - 58 - 18) / 21)) : 4;
  if (!ls.length) {
    const t = w.addText(sum.doneCount ? '오늘 할 일을 다 끝냈어요 🎉' : '오늘은 잡힌 일정이 없어요');
    t.font = Font.systemFont(small ? 12 : 13); t.textColor = C.ink2;
  } else {
    const box = w.addStack(); box.layoutVertically(); box.spacing = small ? 4 : 5;
    ls.slice(0, max).forEach(l => addLine(box, Object.assign({ size: small ? 12 : 13 }, l)));
    if (ls.length > max) { const m = box.addText('+' + (ls.length - max) + '개 더'); m.font = Font.systemFont(11); m.textColor = C.ink3; }
  }
  w.addSpacer();
  return w;
}

// ---------- run ----------
// ---------- 날씨 (Open-Meteo, 무료·키 없음) ----------
const WXK = { loc: 'haru.loc', wx: 'haru.wx' };
const SEOUL = { lat: 37.5665, lon: 126.978 };
function wxIcon(code, day) {
  if (code === 0) return day ? '☀️' : '🌙';
  if (code <= 2) return day ? '🌤️' : '☁️';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 57) return '🌦️';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return '🌧️';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '🌨️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}
async function where() {
  try {
    Location.setAccuracyToThreeKilometers();
    const p = await Promise.race([Location.current(), new Promise((_, rej) => Timer.schedule(4000, false, () => rej(new Error('timeout'))))]);
    const loc = { lat: +p.latitude.toFixed(2), lon: +p.longitude.toFixed(2) };
    Keychain.set(WXK.loc, JSON.stringify(loc));
    return loc;
  } catch (e) {
    try { const c = kget(WXK.loc); if (c) return JSON.parse(c); } catch (er) {}
    return SEOUL;
  }
}
async function getWeather() {
  if (!WX_ON) return null;
  let old = null; try { old = JSON.parse(kget(WXK.wx) || 'null'); } catch (e) {}
  if (old && Date.now() - old.t < 30 * 60 * 1000) return old;
  try {
    const loc = await where();
    const r = new Request('https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat + '&longitude=' + loc.lon +
      '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1');
    r.timeoutInterval = 8;
    const j = await r.loadJSON();
    if (!j.current) throw new Error('no data');
    const w = { t: Date.now(), now: Math.round(j.current.temperature_2m), icon: wxIcon(j.current.weather_code, j.current.is_day !== 0),
      hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), pop: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[0] : null };
    Keychain.set(WXK.wx, JSON.stringify(w));
    return w;
  } catch (e) { return old && Date.now() - old.t < 6 * 3600 * 1000 ? old : null; }
}
function addWeather(stack, size, compact) {
  if (!WX) return;
  const box = stack.addStack(); box.layoutVertically();
  const r1 = box.addStack(); r1.addSpacer();
  const t = r1.addText(WX.icon + ' ' + WX.now + '°'); t.font = Font.semiboldSystemFont(size); t.textColor = C.ink; t.lineLimit = 1;
  if (compact) return;
  const r2 = box.addStack(); r2.addSpacer();
  const s2 = r2.addText(WX.hi + '° / ' + WX.lo + '°' + (WX.pop != null && WX.pop >= 30 ? ' · 비 ' + WX.pop + '%' : ''));
  s2.font = Font.systemFont(Math.max(9, size - 4)); s2.textColor = WX.pop >= 60 ? C.accent : C.ink3; s2.lineLimit = 1;
}

async function getData() {
  try { return CAL ? await loadMonth() : await load(); }
  catch (e) {
    const c = kget(K.cache + (CAL ? '.cal' : ''));
    if (c) { const d = JSON.parse(c); if (d.date === ymd(new Date())) return d; }
    return { error: e.message };
  }
}

try { WX = await getWeather(); } catch (e) { WX = null; }
if (config.runsInWidget) {
  Script.setWidget(build(await getData(), config.widgetFamily));
} else {
  const loggedIn = !!kget(K.refresh);
  const a = new Alert();
  a.title = '하루 수첩 위젯';
  a.message = loggedIn ? (kget(K.email) || '') + '로 로그인돼 있어요.' : '먼저 로그인해 주세요.';
  if (!loggedIn) a.addAction('로그인');
  a.addAction('미리보기');
  if (loggedIn) a.addAction('달력 미리보기');
  if (loggedIn) a.addDestructiveAction('로그아웃');
  a.addCancelAction('닫기');
  const i = await a.presentAlert();
  if (!loggedIn && i === 0) { if (await loginFlow()) await build(await getData(), 'medium').presentMedium(); }
  else if (i === (loggedIn ? 0 : 1)) await build(await getData(), 'medium').presentMedium();
  else if (loggedIn && i === 1) { let d; try { d = await loadMonth(); } catch (e) { d = { error: e.message }; } await buildCalendar(d, 'large').presentLarge(); }
  else if (loggedIn && i === 2) logout();
}
Script.complete();
