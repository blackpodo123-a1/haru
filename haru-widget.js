// 하루 수첩 위젯 (Scriptable용)
// 1) App Store에서 Scriptable(무료)을 설치하고, 새 스크립트를 만들어 이 내용을 통째로 붙여넣으세요.
// 2) Scriptable 앱 안에서 이 스크립트를 한 번 실행해 하루 수첩 이메일·비밀번호로 로그인하세요.
//    로그인 정보는 이 아이폰의 키체인에만 저장돼요.
// 3) 홈 화면을 길게 눌러 위젯 추가 → Scriptable → 크기 고르기 → 위젯을 눌러 Script에서 이 스크립트를 고르세요.

const SUPABASE_URL = 'https://ytqnsqozqwwzouffchrx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_eQLS3XyfRYuhuAbbzDdAdA_ibpdgcMf';
const APP_URL = 'https://blackpodo123-a1.github.io/haru/';

const K = { email: 'haru.email', refresh: 'haru.refresh', access: 'haru.access', exp: 'haru.exp', cache: 'haru.cache' };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const HL = { 'hl-1': '#F2C81F', 'hl-2': '#3FC79A', 'hl-3': '#F27BA0', 'hl-4': '#5AA6F0', 'hl-5': '#9D86F2', 'hl-6': '#F59E4C', 'hl-7': '#8CC63F', 'hl-8': '#C49A6C' };

const C = {
  bg: Color.dynamic(new Color('#FCFCFA'), new Color('#14151D')),
  ink: Color.dynamic(new Color('#1E2040'), new Color('#ECECF5')),
  ink2: Color.dynamic(new Color('#585B78'), new Color('#A9ABC4')),
  ink3: Color.dynamic(new Color('#9597AD'), new Color('#6E7089')),
  accent: Color.dynamic(new Color('#3A3ED6'), new Color('#9497FF')),
  red: Color.dynamic(new Color('#D2384F'), new Color('#FF7A8A')),
};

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
  const q1 = 'docs?select=kind,key,data&deleted=eq.false&or=(kind.eq.settings,and(kind.eq.day,key.eq.' + t + '),data->>date.eq.' + t + ',data->>deadline.eq.' + t + ',data->>deadline.eq.' + tomorrow + ')';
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

function summarize(d) {
  const settings = ((d.docs || []).find(x => x.kind === 'settings') || {}).data || {};
  const cats = {}; (settings.cats || []).forEach(c => { cats[c.id] = HL[c.color] || null; });
  const items = (d.docs || []).filter(x => x.kind === 'item' && x.data).map(x => x.data);
  const day = ((d.docs || []).find(x => x.kind === 'day' && x.key === d.date) || {}).data || {};
  const events = items.filter(i => i.kind === 'event' && i.date === d.date).sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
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
function build(d, family) {
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const small = family === 'small', large = family === 'large' || family === 'extraLarge', lock = String(family || '').startsWith('accessory');
  if (!lock) w.setPadding(small ? 14 : 16, small ? 14 : 18, small ? 12 : 14, small ? 14 : 18);

  if (d.needLogin || d.error) {
    const t = w.addText(d.needLogin ? 'Scriptable 앱에서 이 스크립트를 한 번 실행해 로그인해 주세요' : '불러오지 못했어요\n' + d.error);
    t.font = Font.systemFont(13); t.textColor = C.ink2;
    return w;
  }
  const sum = summarize(d);
  const now = new Date(d.date + 'T00:00:00');
  const ls = lines(sum, family);

  if (lock) {
    const h = w.addText((now.getMonth() + 1) + '/' + now.getDate() + ' ' + WD[now.getDay()] + ' · 할 일 ' + sum.todos.length);
    h.font = Font.semiboldSystemFont(12);
    ls.slice(0, 2).forEach(l => { const t = w.addText((l.left ? l.left + ' ' : '') + l.text); t.font = Font.systemFont(12); t.lineLimit = 1; });
    return w;
  }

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
  w.addSpacer(small ? 8 : 10);

  const max = small ? 3 : large ? 12 : 4;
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
async function getData() {
  try { return await load(); }
  catch (e) {
    const c = kget(K.cache);
    if (c) { const d = JSON.parse(c); if (d.date === ymd(new Date())) return d; }
    return { error: e.message };
  }
}

if (config.runsInWidget) {
  Script.setWidget(build(await getData(), config.widgetFamily));
} else {
  const loggedIn = !!kget(K.refresh);
  const a = new Alert();
  a.title = '하루 수첩 위젯';
  a.message = loggedIn ? (kget(K.email) || '') + '로 로그인돼 있어요.' : '먼저 로그인해 주세요.';
  if (!loggedIn) a.addAction('로그인');
  a.addAction('미리보기');
  if (loggedIn) a.addDestructiveAction('로그아웃');
  a.addCancelAction('닫기');
  const i = await a.presentAlert();
  if (!loggedIn && i === 0) { if (await loginFlow()) await build(await getData(), 'medium').presentMedium(); }
  else if (i === (loggedIn ? 0 : 1)) await build(await getData(), 'medium').presentMedium();
  else if (loggedIn && i === 1) logout();
}
Script.complete();
