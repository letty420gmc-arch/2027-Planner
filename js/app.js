// Views, actions and the small renderer that ties them together.
const $ = (q, r = document) => r.querySelector(q), e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', week: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4m7-4v4"/>',
  goals: '<path d="m3 20 6-9 4 5 2-2 6 6zM9 11V4l5 2-5 2"/>', habits: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.4 2.4 4.7-5"/>', workout: '<path d="M8 12h8M6.5 7.5v9m11-9v9M3.5 10v4m17-4v4"/>',
  focus: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10m-2-7h4m-2 0v3.5"/>', journal: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8h6M9 12h6M5 17h14"/>', settings: '<path d="M4 8h9m5 0h2M4 16h2m5 0h9"/><circle cx="15.5" cy="8" r="2.3"/><circle cx="8.5" cy="16" r="2.3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', undo: '<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>', edit: '<path d="m4 20 1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m14.5 5-7 7 7 7"/>', right: '<path d="m9.5 5 7 7-7 7"/>', check: '<path d="m6.5 12.5 3.6 3.6 7.4-8"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8.5 6v12m7-12v12" stroke-width="3"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const NAV = [['today', 'Today'], ['week', 'Week'], ['goals', 'Goals'], ['habits', 'Habits'], ['workout', 'Workout'], ['focus', 'Focus'], ['journal', 'Journal'], ['settings', 'Settings']];
const PILLS = [['scoop', 'Scoop'], ['softgel', 'Softgel'], ['goldcaps', 'Gold capsules'], ['whitecaps', 'White capsules'], ['capsule', 'Two-tone capsule'], ['tablet', 'Tablet']];
const MUSCLES = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'core', 'back', 'glutes', 'quads', 'hamstrings', 'calves'];
const HUES = { navy: 'Navy', wine: 'Wine', moss: 'Moss', plum: 'Plum', clay: 'Clay' }, MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
const PROMPTS = ['What went well today?', 'What do you want to remember about today?', 'What felt heavy, and what helped?', 'Who made today better?', 'What would you do again tomorrow?', 'What did you learn?', 'What are you looking forward to?'];
const cap = s => s[0].toUpperCase() + s.slice(1), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const U = { view: 'today', day: D.today(), known: D.today(), tab: 'week', cur: D.today(), hab: D.today(), side: 'front', jday: D.today(), jq: '', rest: 0, listening: false };
let S = Store.load(); const fresh = !S; if (!S) S = Store.s = sample();
const T = () => D.today();
const clock = t => { if (!t) return ''; if (S.set.h24) return t; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const adds = () => S.set.unit === 'ml' ? [100, 250, 500] : [4, 16, 24];

/* ---------- shared pieces ---------- */
const tick = (on, act, id, label, dis) => `<button class="tick${on ? ' on' : ''}" data-a="${act}" data-id="${e(id)}" aria-pressed="${!!on}" aria-label="${e(label)}" ${dis ? 'disabled' : ''}>${ic('check')}</button>`;
const btn = (a, label, cls = 'chip', data = '') => `<button class="${cls}" data-a="${a}" ${data}>${label}</button>`;
const icon = (a, i, label, data = '') => `<button class="icon" data-a="${a}" aria-label="${e(label)}" title="${e(label)}" ${data}>${ic(i)}</button>`;
const bar = (v, max, label) => `<div class="bar" role="progressbar" aria-label="${e(label)}" aria-valuemin="0" aria-valuemax="${+max}" aria-valuenow="${+v}"><i style="width:${Math.min(100, max ? v / max * 100 : 0).toFixed(1)}%"></i></div>`;
const body = (muscles, side) => `<div class="figure" role="img" aria-label="Body, ${side} view. Working: ${e(muscles.join(', ') || 'nothing today')}"><img src="assets/body-${side}.webp" alt="">${MUSCLES.map(m => `<img class="glow${muscles.includes(m) ? ' on' : ''}" src="assets/body-${side}-${m}.webp" alt="">`).join('')}</div>`;
function ring() {
  const t = S.timer, m = t ? t.mins : S.focus.mins, left = t ? (t.end ? t.end - Date.now() : t.left) : m * 6e4, run = t && t.end, f = Math.max(0, Math.min(1, left / (m * 6e4)));
  return `<button class="ring" data-a="focus" aria-label="${run ? 'Pause' : 'Start'} focus timer, ${m} minutes"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="53"/><circle class="arc" cx="60" cy="60" r="53" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${(1 - f).toFixed(4)}"/></svg><span><b>${ic(run ? 'pause' : 'play')}<em>${t ? mmss(left) : m}</em></b><small>${run ? 'Focusing' : t ? 'Paused' : 'Focus'}</small></span></button>`;
}
const lens = () => `<div class="chips">${[25, 50, 90].map(m => btn('mins', m, 'chip' + ((S.timer?.mins ?? S.focus.mins) === m ? ' on' : ''), `data-n="${m}" aria-label="${m} minutes" aria-pressed="${(S.timer?.mins ?? S.focus.mins) === m}"`)).join('')}</div>`;
function cover(b) {
  const p = b.pages ? Math.min(1, b.page / b.pages) : 0, rays = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.2832 + .12, r = i % 2 ? 37 : 46; return `<path d="M${(50 + 20 * Math.cos(a)).toFixed(1)} ${(50 + 20 * Math.sin(a)).toFixed(1)}L${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}"/>`; }).join('') + '<circle cx="50" cy="50" r="14"/>';
  return `<div class="book ${HUES[b.hue] ? b.hue : 'navy'}${p >= 1 ? ' done' : ''}" aria-hidden="true"><div class="face"><b>${e(b.title)}</b><i>${e(b.author)}</i><div class="sun"><svg viewBox="0 0 100 100">${rays}</svg><svg class="lit" viewBox="0 0 100 100" style="clip-path:inset(${((1 - p) * 100).toFixed(1)}% -20% -20% -20%)">${rays}</svg></div></div></div>`;
}
const taskRow = (t, d, full) => { const on = t.done[d]; return `<li class="row${on ? ' off' : ''}">${tick(on, 'task', t.id, (on ? 'Mark not done: ' : 'Mark done: ') + t.title)}<button class="name" data-a="editTask" data-id="${e(t.id)}" data-d="${d}">${e(t.title)}</button><span class="when">${t.time ? clock(t.time) : t.rep && full ? 'Repeats' : ''}</span></li>`; };
const head = (title, right = '') => `<header class="top"><h1>${title}</h1><div class="tools">${right}</div></header>`;

/* ---------- Today ---------- */
const V = {};
V.today = () => {
  const d = U.day, t = T(), is = d === t, fut = d > t, h = new Date().getHours(), tasks = Q.tasks(S, d), done = tasks.filter(x => x.done[d]).length;
  const hi = is ? `Good ${h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}${S.name ? ', ' + e(S.name) : ''}` : D.fmt(d, { weekday: 'long' });
  let now = !is, rows = '';
  const line = `<li class="now"><span>Now</span><i></i><span>${clock(D.now())}</span></li>`;
  for (const x of tasks) { if (!now && (!x.time || x.time > D.now())) { rows += line; now = true; } rows += taskRow(x, d); }
  if (!now && tasks.length) rows += line;
  const late = is ? S.tasks.filter(x => !x.rep && x.date < t && x.date >= D.add(t, -14) && !x.done[x.date]).length : 0;
  const w = Q.workout(S, d), wl = S.wlog[d], wd = wl?.end, wa = wl && !wl.end, total = Q.water(S, d), goal = S.set.goal, fill = goal ? Math.min(1, total / goal) : 0;
  const b = S.books.find(x => x.id === S.book), taken = S.supps.filter(x => S.suppLog[d]?.[x.id]).length, hd = S.habits.filter(x => S.habitLog[d]?.[x.id]).length, ss = Q.supp(S);
  const from = d < t || d > D.add(t, 13) ? d : t;
  return `<div class="today">
  <section class="hello"><p class="date">${D.fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}${is ? '' : btn('goDay', 'Back to today', 'link', `data-d="${t}"`)}</p><h1>${hi}</h1>
    <form id="quick" class="quick"><label class="sr" for="say">Type your day in one sentence</label><input id="say" autocomplete="off" placeholder="${U.listening ? 'Listening…' : 'Type your day in one sentence'}" maxlength="600">${window.SpeechRecognition || window.webkitSpeechRecognition ? `<button type="button" class="icon${U.listening ? ' live' : ''}" data-a="mic" aria-label="${U.listening ? 'Stop listening' : 'Speak your day'}">${ic('mic')}</button>` : ''}<button class="white">Add</button></form></section>
  <aside class="side">
    <section class="card supp"><header><h2>Supplements</h2><span>${S.supps.length ? `${taken} of ${S.supps.length}${ss ? `<span class="dim"> · ${plural(ss, 'day')}</span>` : ''}` : ''}</span></header>
      <div class="pills">${S.supps.map(x => { const on = S.suppLog[d]?.[x.id]; return `<button class="pill${on ? ' on' : ''}" data-a="supp" data-id="${e(x.id)}" aria-pressed="${!!on}" ${fut ? 'disabled' : ''}><img src="assets/pill-${PILLS.some(p => p[0] === x.icon) ? x.icon : 'capsule'}.webp" alt=""><span><b>${e(x.name)}</b><small>${on ? 'Taken' : clock(x.time) || 'Any time'}</small></span></button>`; }).join('')}</div>
      ${S.supps.length ? '' : '<p class="empty">Nothing to take yet.</p>'}<div class="more">${icon('supps', 'edit', 'Edit supplements')}</div></section>
    <section class="card read">${b ? `${btn('editBook', cover(b), 'bookbtn', 'aria-label="Edit this book"')}<div><header><h2>Reading</h2><span>${plural(Q.read(S), 'day')}</span></header><p class="big">${e(b.title)}</p><p>Page ${b.page} of ${b.pages}</p>${bar(b.page, b.pages, 'Reading progress')}<div class="chips">${b.page >= b.pages ? btn('nextBook', 'Next book') : fut ? '' : btn('read', '+10', 'chip', 'data-n="10" aria-label="Add 10 pages"') + btn('read', '+20', 'chip', 'data-n="20" aria-label="Add 20 pages"')}${icon('books', 'journal', 'Your books')}</div></div>` : `<div><header><h2>Reading</h2></header><p class="empty">Pick a book and its cover lights up as you read.</p>${btn('nextBook', 'Add a book')}</div>`}</section>
  </aside>
  <div class="deck">
    <section class="card tasks"><header><h2>${is ? 'Today' : D.fmt(d, { weekday: 'long' })}</h2><span>${tasks.length ? `${done} of ${tasks.length} done` : ''}</span></header>${tasks.length ? `<ul>${rows}</ul>` : `<p class="empty">Nothing planned. Type your day above, or add one thing.</p>`}<div class="more">${late ? btn('late', `Bring ${late} unfinished to today`, 'link') : ''}${icon('addTask', 'plus', 'Add a task', `data-d="${d}"`)}</div></section>
    <section class="card gym"><div class="stage">${body(w?.muscles || [], 'front')}</div><div class="info"><h2>Workout</h2><p class="big">${w ? e(w.name) : 'Rest day'}</p><p>${w ? wd ? `${Object.keys(wl.sets).length} of ${Q.sets(w)} sets done` : plural(Q.sets(w), 'set') : 'Recover well'}</p>${w ? is ? btn('start', wd ? 'Done' : wa ? 'Resume' : 'Start', 'mint' + (wd ? ' soft' : '')) : '' : btn('go', 'Change plan', 'chip', 'data-v="workout"')}</div></section>
    <section class="card water"><div class="stage">${glass(fill)}</div><div class="info"><h2>Water</h2><p class="big num">${total}</p><p>of ${goal} ${S.set.unit}</p><div class="chips">${fut ? '' : adds().map(n => btn('water', '+' + n, 'chip', `data-n="${n}" aria-label="Add ${n} ${S.set.unit}"`)).join('') + icon('unwater', 'undo', 'Undo last drink') + icon('editWater', 'edit', 'Edit water')}</div></div></section>
    <section class="card habs"><header><h2>Habits</h2><span>${S.habits.length ? `${hd} of ${S.habits.length}` : ''}</span></header>${S.habits.length ? `<ul>${S.habits.map(x => { const on = S.habitLog[d]?.[x.id], n = Q.habit(S, x.id); return `<li class="row${on ? ' off' : ''}">${tick(on, 'habit', x.id, x.name, fut)}<button class="name" data-a="editHabit" data-id="${e(x.id)}">${e(x.name)}</button><span class="when" title="Day streak">${n || ''}</span></li>`; }).join('')}</ul>` : '<p class="empty">Small things, every day.</p>'}<div class="more">${icon('addHabit', 'plus', 'Add a habit')}</div></section>
    <section class="card foc">${ring()}${lens()}</section>
  </div>
  <section class="card strip" aria-label="Next two weeks">${Array.from({ length: 14 }, (_, i) => { const x = D.add(from, i), l = Q.tasks(S, x), wk = D.fmt(x, { weekday: 'short' }); return `<button data-a="goDay" data-d="${x}" class="${x === d ? 'on' : ''}" ${x === d ? 'aria-current="date"' : ''} aria-label="${D.fmt(x, { weekday: 'long', month: 'long', day: 'numeric' })}, ${plural(l.length, 'task')}"><span>${x === t ? 'Today' : x.slice(8) === '01' ? wk + ', ' + D.fmt(x, { month: 'short' }) : wk}</span><b>${+x.slice(8)}</b><i>${l.slice(0, 4).map(k => `<u class="${k.done[x] ? 'd' : x === t ? 't' : ''}"></u>`).join('')}</i></button>`; }).join('')}</section></div>`;
};
const glass = f => `<svg class="glass" viewBox="0 0 120 250" aria-hidden="true"><defs><linearGradient id="lq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset=".12" stop-color="#4aa6f2"/><stop offset="1" stop-color="#1c62c9"/></linearGradient><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".13" stop-color="#fff" stop-opacity=".05"/><stop offset=".85" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".26"/></linearGradient><clipPath id="gc"><path d="M9 14 19 226q1 6 7 6h68q6 0 7-6L111 14z"/></clipPath></defs><path d="M4 8 15 232q1 12 12 12h66q11 0 12-12L116 8z" fill="#cfe6f51a"/><g clip-path="url(#gc)"><g class="liq" style="transform:translateY(${(222 - f * 196).toFixed(1)}px)"><rect y="4" width="120" height="250" fill="url(#lq)"/><ellipse cx="60" cy="5" rx="50" ry="5" fill="#a9dcff"/><path class="wave" d="M-120 6q15-5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0v12h-240z" fill="#8fd0ff" opacity=".45"/></g></g><path d="M4 8 15 232q1 12 12 12h66q11 0 12-12L116 8z" fill="url(#gl)" stroke="#e6f4ff" stroke-opacity=".75" stroke-width="1.8"/><ellipse cx="60" cy="8" rx="56" ry="4" fill="none" stroke="#f1f9ff" stroke-opacity=".8" stroke-width="1.6"/><path d="M94 34h11M93 82h9M92 130h8M90 178h8" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/><path d="M16 30l8 180" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/></svg>`;

/* ---------- Week and month ---------- */
const start = d => D.add(d, -((D.dow(d) - S.set.ws + 7) % 7));
V.week = () => {
  const mo = U.tab === 'month', t = T(), seg = `<div class="seg" role="group" aria-label="Calendar view">${['week', 'month'].map(x => btn('tab', cap(x), U.tab === x ? 'on' : '', `data-v="${x}" aria-pressed="${U.tab === x}"`)).join('')}</div>`;
  if (!mo) {
    const s = start(U.cur), z = D.add(s, 6), ttl = D.fmt(s, { month: 'long', day: 'numeric' }) + ' to ' + D.fmt(z, s.slice(5, 7) === z.slice(5, 7) ? { day: 'numeric' } : { month: 'long', day: 'numeric' });
    return head(ttl, seg + icon('shift', 'left', 'Previous week', 'data-n="-7"') + btn('shift', 'This week', 'chip', 'data-n="0"') + icon('shift', 'right', 'Next week', 'data-n="7"')) + `<div class="card week">${Array.from({ length: 7 }, (_, i) => { const d = D.add(s, i), l = Q.tasks(S, d), w = Q.workout(S, d); return `<section class="col${d === t ? ' on' : ''}" data-drop="${d}"><button class="dayhead" data-a="goDay" data-d="${d}" aria-label="Open ${D.fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}"><span>${D.fmt(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b></button><ul>${l.map(x => `<li class="ev${x.done[d] ? ' off' : ''}" draggable="${!x.rep}" data-id="${e(x.id)}">${tick(x.done[d], 'task', x.id, x.title).replace('data-a="task"', `data-a="task" data-d="${d}"`)}<button class="name" data-a="editTask" data-id="${e(x.id)}" data-d="${d}">${x.time ? `<small>${clock(x.time)}</small>` : ''}${e(x.title)}</button></li>`).join('')}</ul>${icon('addTask', 'plus', 'Add a task on ' + D.fmt(d, { weekday: 'long' }), `data-d="${d}"`)}<p class="wk">${w ? e(w.name) : 'Rest'}</p></section>`; }).join('')}</div><p class="hint">Drag a task to another day to move it.</p>`;
  }
  const y = +U.cur.slice(0, 4), m = U.cur.slice(0, 7), s = start(m + '-01'), n = Math.ceil((D.diff(s, m + '-01') + new Date(y, +m.slice(5), 0).getDate()) / 7) * 7;
  return head(D.fmt(U.cur, { month: 'long', year: 'numeric' }), seg + icon('shiftM', 'left', 'Previous month', 'data-n="-1"') + btn('shift', 'This month', 'chip', 'data-n="0"') + icon('shiftM', 'right', 'Next month', 'data-n="1"')) +
    `<div class="card month"><div class="months">${Array.from({ length: 12 }, (_, i) => { const k = `${y}-${String(i + 1).padStart(2, '0')}`; return btn('setM', D.fmt(k + '-01', { month: 'short' }), k === m ? 'on' : '', `data-d="${k}-01" aria-pressed="${k === m}"`); }).join('')}</div><div class="grid dow">${Array.from({ length: 7 }, (_, i) => `<span>${D.fmt(D.add(s, i), { weekday: 'short' })}</span>`).join('')}</div><div class="grid days">${Array.from({ length: n }, (_, i) => { const d = D.add(s, i), l = Q.tasks(S, d); return `<button data-a="goDay" data-d="${d}" class="${d === t ? 'on' : ''}${d.slice(0, 7) !== m ? ' out' : ''}" aria-label="${D.fmt(d, { month: 'long', day: 'numeric' })}, ${plural(l.length, 'task')}"><b>${+d.slice(8)}</b>${l.slice(0, 3).map(x => `<span class="${x.done[d] ? 'off' : ''}">${e(x.title)}</span>`).join('')}${l.length > 3 ? `<small>${l.length - 3} more</small>` : ''}<i>${l.slice(0, 4).map(() => '<u></u>').join('')}</i></button>`; }).join('')}</div></div>`;
};

/* ---------- Goals ---------- */
const RIDGE = [[0, 88], [9, 80], [17, 83], [27, 66], [35, 70], [46, 51], [54, 55], [66, 35], [73, 39], [85, 17], [90, 20], [97, 5], [100, 8]];
const climb = x => { x = 4 + x * .93; for (let i = 1; i < RIDGE.length; i++) if (x <= RIDGE[i][0]) { const [a, b] = [RIDGE[i - 1], RIDGE[i]]; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; } return [97, 5]; };
V.goals = () => {
  const l = S.goals.map(g => ({ ...g, p: g.target ? Math.max(0, Math.min(1, g.cur / g.target)) : 0 })), o = [...l].sort((a, b) => a.p - b.p);
  return head('Goals', btn('addGoal', 'Add goal', 'white')) + (l.length ? `<section class="card climb" aria-label="How far up the mountain each goal is"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${RIDGE.map(p => p.join(' ')).join('L')}L100 100H0z" fill="#0c1a1dcc"/><path d="M${RIDGE.map(p => p.join(' ')).join('L')}" fill="none" stroke="#46e8b2" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>${o.map((g, i) => { const [x, y] = climb(g.p * 100); return `<span data-p="${Math.round(g.p * 100)}%" class="flag${x > 78 ? ' l' : ''}${i % 2 ? ' lo' : ''}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%"><b>${e(g.title)}</b></span>`; }).join('')}</section><div class="goals">${l.map(g => { const left = g.due ? D.diff(T(), g.due) : null; return `<section class="card goal${g.p >= 1 ? ' won' : ''}"><header><h2>${e(g.title)}</h2>${icon('editGoal', 'edit', 'Edit ' + g.title, `data-id="${e(g.id)}"`)}</header><p class="big num">${Math.round(g.p * 100)}%</p><p>${(+g.cur).toLocaleString('en-US')} of ${(+g.target).toLocaleString('en-US')} ${e(g.unit)}</p>${bar(g.cur, g.target, g.title)}<footer><span>${g.p >= 1 ? 'Reached' : left === null ? '' : left < 0 ? plural(-left, 'day') + ' past due' : plural(left, 'day') + ' left'}</span>${btn('goalStep', '+' + goalStep(g).toLocaleString('en-US'), 'chip', `data-id="${e(g.id)}" aria-label="Add ${goalStep(g)} ${e(g.unit)} to ${e(g.title)}"`)}</footer></section>`; }).join('')}</div>` : `<section class="card blank"><p class="big">Pick a summit for the year</p><p>Give it a number to reach. Each goal climbs the mountain as you log progress.</p>${btn('addGoal', 'Add your first goal', 'mint')}</section>`);
};
const goalStep = g => { const r = g.target / 20; if (r <= 1) return 1; const k = 10 ** Math.floor(Math.log10(r)), n = r / k; return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * k; };

/* ---------- Habits ---------- */
V.habits = () => {
  const nar = innerWidth < 900, t = T(), m = U.hab.slice(0, 7), n = nar ? 7 : new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), s = nar ? D.add(U.hab, -6) : m + '-01', days = Array.from({ length: n }, (_, i) => D.add(s, i));
  return head(nar ? `${D.fmt(s, { month: 'short', day: 'numeric' })} to ${D.fmt(U.hab, { month: 'short', day: 'numeric' })}` : 'Habits in ' + D.fmt(U.hab, { month: 'long' }), icon('shiftH', 'left', 'Earlier', 'data-n="-1"') + btn('shiftH', 'Today', 'chip', 'data-n="0"') + icon('shiftH', 'right', 'Later', 'data-n="1"') + btn('addHabit', 'Add habit', 'white')) +
    (S.habits.length ? `<section class="card hgrid" style="--n:${n}"><div class="hrow hh"><span></span>${days.map(d => `<span class="${d === t ? 'on' : ''}">${nar ? D.fmt(d, { weekday: 'narrow' }) : ''}<b>${+d.slice(8)}</b></span>`).join('')}<span>Streak</span></div>${S.habits.map(h => { const past = days.filter(d => d <= t), k = past.filter(d => S.habitLog[d]?.[h.id]).length; return `<div class="hrow"><button class="name" data-a="editHabit" data-id="${e(h.id)}">${e(h.name)}<small>${past.length ? Math.round(k / past.length * 100) + '% of days' : ''}</small></button>${days.map(d => { const on = S.habitLog[d]?.[h.id]; return `<button class="cell${on ? ' on' : ''}${d === t ? ' t' : ''}" data-a="habit" data-id="${e(h.id)}" data-d="${d}" aria-pressed="${!!on}" aria-label="${e(h.name)}, ${D.fmt(d, { month: 'short', day: 'numeric' })}" ${d > t ? 'disabled' : ''}></button>`; }).join('')}<span class="st">${Q.habit(S, h.id)}</span></div>`; }).join('')}</section>` : `<section class="card blank"><p class="big">Start with one small habit</p><p>Tick it each day and the streak grows.</p>${btn('addHabit', 'Add your first habit', 'mint')}</section>`);
};

/* ---------- Workout ---------- */
V.workout = () => {
  const t = T(), w = Q.workout(S, t), l = S.wlog[t], live = l && !l.end, order = Array.from({ length: 7 }, (_, i) => (i + S.set.ws) % 7);
  return head(w ? e(w.name) : 'Rest day', (w ? live ? btn('finish', 'Finish workout', 'mint') : btn('start', l ? 'Reopen' : 'Start', 'mint') : '') + btn('addWorkout', 'New workout', 'white')) + `<div class="gympage">
  <section class="card model"><div class="stage">${body(w?.muscles || [], U.side)}</div><div class="seg" role="group" aria-label="Side of the body">${['front', 'back'].map(x => btn('side', cap(x), U.side === x ? 'on' : '', `data-v="${x}" aria-pressed="${U.side === x}"`)).join('')}</div></section>
  <section class="card list"><header><h2>${w ? plural(Q.sets(w), 'set') : 'Nothing scheduled'}</h2><span id="rest">${live ? restText(l) : l?.end ? `Finished in ${plural(Math.max(1, Math.round((l.end - l.start) / 6e4)), 'minute')}` : ''}</span></header>${w ? `<ul>${w.ex.map((x, i) => `<li class="ex"><div><b>${e(x.name)}</b><small>${x.reps} reps${x.weight ? `, ${x.weight} lb` : ''}</small></div><div class="sets">${Array.from({ length: x.sets }, (_, k) => { const on = l?.sets[i + '-' + k]; return `<button class="set${on ? ' on' : ''}" data-a="set" data-k="${i}-${k}" aria-pressed="${!!on}" aria-label="${e(x.name)}, set ${k + 1}" ${live ? '' : 'disabled'}>${on ? ic('check') : k + 1}</button>`; }).join('')}</div></li>`).join('')}</ul>${live ? '' : l ? '' : '<p class="empty">Press Start, then tap each set as you finish it.</p>'}<div class="more">${btn('editWorkout', 'Edit workout', 'link', `data-id="${e(w.id)}"`)}</div>` : '<p class="empty">Rest is part of the plan. Give today a workout below if you feel like moving.</p>'}</section>
  <section class="card plan"><header><h2>Your week</h2></header>${order.map(i => `<label class="${i === D.dow(t) ? 'on' : ''}"><span>${D.fmt(D.add('2027-01-03', i), { weekday: 'long' })}</span><select id="plan${i}" data-c="plan" data-i="${i}">${[['', 'Rest'], ...S.workouts.map(x => [x.id, x.name])].map(([v, n]) => `<option value="${e(v)}" ${S.plan[i] === v ? 'selected' : ''}>${e(n)}</option>`).join('')}</select></label>`).join('')}<div class="lib">${S.workouts.map(x => btn('editWorkout', e(x.name), 'chip', `data-id="${e(x.id)}"`)).join('')}</div></section></div>`;
};
const restText = l => U.rest > Date.now() ? `Rest ${mmss(U.rest - Date.now())}` : `${Math.floor((Date.now() - l.start) / 6e4)} min in`;

/* ---------- Focus ---------- */
V.focus = () => {
  const t = T(), wk = Array.from({ length: 7 }, (_, i) => D.add(t, i - 6)), v = wk.map(d => Q.mins(S, d)), mx = Math.max(60, ...v), l = S.flog[t] || [];
  return head('Focus', S.timer ? btn('stopFocus', 'End session', 'white') : '') + `<div class="focpage"><section class="card foc xl">${ring()}${lens()}<label class="pick"><span>Working on</span><select id="ftask" data-c="ftask"><option value="">Anything</option>${[...new Set([...Q.tasks(S, t).filter(x => !x.done[t]).map(x => x.title), S.focus.task].filter(Boolean))].map(x => `<option ${x === S.focus.task ? 'selected' : ''}>${e(x)}</option>`).join('')}</select></label></section>
  <section class="card"><header><h2>Last seven days</h2><span>${v.reduce((a, b) => a + b, 0)} minutes</span></header><div class="cols">${wk.map((d, i) => `<div class="${d === t ? 'on' : ''}"><span>${v[i] || ''}</span><i style="height:${(v[i] / mx * 100).toFixed(1)}%"></i><b>${D.fmt(d, { weekday: 'short' })}</b></div>`).join('')}</div></section>
  <section class="card"><header><h2>Today</h2><span>${plural(l.length, 'session')}</span></header>${l.length ? `<ul>${l.map(x => `<li class="row"><span class="name">${e(x.t || 'Focus session')}</span><span class="when">${x.m} min</span></li>`).join('')}</ul>` : '<p class="empty">Finished sessions land here.</p>'}</section></div>`;
};

/* ---------- Journal ---------- */
V.journal = () => {
  const d = U.jday, j = S.journal[d] || {}, q = U.jq.toLowerCase(), l = Object.keys(S.journal).filter(k => S.journal[k].text || S.journal[k].mood).filter(k => !q || (S.journal[k].text || '').toLowerCase().includes(q)).sort().reverse();
  return head(D.fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }), icon('shiftJ', 'left', 'Previous day', 'data-n="-1"') + btn('shiftJ', 'Today', 'chip', 'data-n="0"') + `<button class="icon" data-a="shiftJ" data-n="1" aria-label="Next day" ${d >= T() ? 'disabled' : ''}>${ic('right')}</button>`) + `<div class="jpage"><section class="card write" data-k="${d}"><div class="moods" role="group" aria-label="How was the day?">${MOODS.map((m, i) => btn('mood', m, 'chip' + (j.mood === i + 1 ? ' on' : ''), `data-n="${i + 1}" aria-pressed="${j.mood === i + 1}"`)).join('')}</div><label class="sr" for="jtext">Journal entry</label><textarea id="jtext" data-i="journal" placeholder="${PROMPTS[D.of(d).getDate() % 7]}">${e(j.text)}</textarea></section>
  <section class="card past"><label class="sr" for="jq">Search entries</label><input id="jq" data-i="jq" type="search" placeholder="Search entries" value="${e(U.jq)}"><ul>${l.map(k => `<li><button data-a="goJ" data-d="${k}" class="${k === d ? 'on' : ''}"><b>${D.fmt(k, { month: 'short', day: 'numeric', year: 'numeric' })}<span>${S.journal[k].mood ? MOODS[S.journal[k].mood - 1] : ''}</span></b><p>${e((S.journal[k].text || '').slice(0, 110))}</p></button></li>`).join('')}</ul>${l.length ? '' : `<p class="empty">${q ? 'No entry has that word.' : 'Your entries will collect here.'}</p>`}</section></div>`;
};

/* ---------- Settings ---------- */
const sw = (k, label, on) => `<label class="set-row"><span>${label}</span><input type="checkbox" class="switch" id="set-${k}" data-c="set" data-k="${k}" ${on ? 'checked' : ''}></label>`;
V.settings = () => head('Settings') + `<div class="setpage"><section class="card"><h2>You and your day</h2><label class="set-row"><span>Your name</span><input id="set-name" data-c="name" value="${e(S.name)}" maxlength="40" autocomplete="given-name"></label><label class="set-row"><span>Water goal</span><input id="set-goal" data-c="goal" type="number" min="1" max="20000" value="${S.set.goal}"></label><label class="set-row"><span>Water unit</span><select id="set-unit" data-c="unit"><option value="oz" ${S.set.unit === 'oz' ? 'selected' : ''}>Ounces</option><option value="ml" ${S.set.unit === 'ml' ? 'selected' : ''}>Millilitres</option></select></label><label class="set-row"><span>Week starts on</span><select id="set-ws" data-c="ws"><option value="0" ${S.set.ws ? '' : 'selected'}>Sunday</option><option value="1" ${S.set.ws ? 'selected' : ''}>Monday</option></select></label>${sw('h24', '24-hour clock', S.set.h24)}${sw('sky', 'Moving aurora', S.set.sky)}${sw('sound', 'Chime when focus ends', S.set.sound)}</section>
  <section class="card"><h2>Your data</h2><p>Everything you type stays in this browser, on this device. Clearing your browsing data erases it, so save a backup now and then.</p><div class="chips tall">${btn('backup', 'Save a backup', 'mint')}<label class="chip file">Restore a backup<input type="file" id="restore" accept=".json,application/json" data-c="restore"></label></div><h2>Start over</h2><p>Clears every task, log and entry. Your name and settings stay.</p><div class="chips tall">${btn('wipe', 'Clear everything', 'chip')}${btn('example', 'Load the example day', 'chip')}</div></section></div>`;

/* ---------- renderer: patches the page so animations, focus and typing survive ---------- */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.k !== b.dataset?.k) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const busy = a === document.activeElement;
  if (a.nodeName === 'INPUT') { if (a.type === 'checkbox') a.checked = b.checked; else if (!busy && a.type !== 'file' && a.id !== 'say') a.value = b.value; return; }
  if (a.nodeName === 'TEXTAREA') { if (!busy) a.value = b.value; return; }
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => x[i] ? morph(x[i], n) : a.append(n)); x.slice(y.length).forEach(n => n.remove());
  if (a.nodeName === 'SELECT') a.value = b.value;
}
function draw() {
  const v = $('#view'), n = document.createElement('main'); n.id = 'view'; n.tabIndex = -1; n.className = 'v-' + U.view + (v.classList.contains('in') ? ' in' : ''); n.innerHTML = V[U.view]();
  if (v.dataset.v !== U.view) { v.className = n.className; v.innerHTML = n.innerHTML; v.dataset.v = U.view; v.scrollTop = 0; } else { n.dataset.v = U.view; morph(v, n); }
  $('#nav').innerHTML = NAV.map(([k, l]) => `<a href="#${k === 'settings' ? 'options' : k}" class="${k === U.view ? 'on' : ''}" ${k === U.view ? 'aria-current="page"' : ''}>${ic(k)}<span>${l}</span></a>`).join('');
}
const commit = () => { Store.s = S; Store.save(); draw(); if (!Store.ok) toast('This browser is not letting the planner save. Use Save a backup in Settings.'); };
let tt; function toast(msg, undo) { const el = $('#toast'); el.innerHTML = `<span>${e(msg)}</span>${undo ? btn('undo', 'Undo', 'link') : ''}`; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), undo ? 8000 : 5000); }
const change = (msg, fn) => { Store.mark(); fn(); commit(); if (msg) toast(msg, true); };
const flip = (log, d, id) => { const o = log[d] ||= {}; if (o[id]) delete o[id]; else o[id] = 1; };

/* ---------- dialogs ---------- */
let dlgDone, dlgDel;
function form({ title, fields, ok = 'Save', note = '', del, done, cancel = 'Cancel', extra = '' }) {
  const dl = $('#dlg'); dlgDone = done; dlgDel = del?.run;
  dl.innerHTML = `<form method="dialog" novalidate><h2>${e(title)}</h2>${note ? `<p>${e(note)}</p>` : ''}${fields.map(f => f.html || `<label class="fld${f.half ? ' half' : ''}"><span>${e(f.label)}</span>${f.opts ? `<select name="${f.n}">${f.opts.map(([v, l]) => `<option value="${e(v)}" ${v === f.v ? 'selected' : ''}>${e(l)}</option>`).join('')}</select>` : f.area ? `<textarea name="${f.n}" rows="6" placeholder="${e(f.ph)}">${e(f.v)}</textarea>` : `<input name="${f.n}" type="${f.type || 'text'}" value="${e(f.v)}" placeholder="${e(f.ph)}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.req ? 'required' : ''} maxlength="160" autocomplete="off">`}</label>`).join('')}${extra}<p class="err" role="alert"></p><footer>${del ? btn('dlgDel', del.label, 'link', 'type="button"') : ''}<span></span>${cancel ? btn('dlgNo', cancel, 'chip', 'type="button"') : ''}<button class="mint">${ok}</button></footer></form>`;
  dl.showModal(); dl.querySelector('input:not([type=date]),select,textarea')?.focus();
}
$('#dlg').addEventListener('submit', ev => {
  ev.preventDefault(); const f = ev.target, bad = [...f.elements].find(x => x.willValidate && !x.checkValidity());
  if (bad) { $('.err', f).textContent = bad.value ? 'Check the highlighted field.' : 'Fill in the highlighted field to save.'; bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
  const fd = new FormData(f), v = Object.fromEntries(fd); v.all = k => fd.getAll(k); const r = dlgDone(v); if (r) $('.err', f).textContent = r; else $('#dlg').close();
});
const taskForm = (t, d) => form({
  title: t ? 'Edit task' : 'Add a task', fields: [{ n: 'title', label: 'Task', v: t?.title, req: 1 }, { n: 'date', label: 'Day', type: 'date', v: t && !t.rep ? t.date : t?.date || d, req: 1, half: 1 }, { n: 'time', label: 'Time', type: 'time', v: t?.time, half: 1 }, { n: 'rep', label: 'Repeats', v: t?.rep || '', opts: [['', 'Never'], ['day', 'Every day'], ['wk', 'Weekdays'], ['week', 'Every week'], ['month', 'Every month']] }],
  del: t && { label: t.rep ? 'Remove this day only' : 'Delete task', run: () => change(t.rep ? 'Removed from this day.' : 'Task deleted.', () => { if (t.rep) S.tasks.find(x => x.id === t.id).skip[d] = 1; else S.tasks = S.tasks.filter(x => x.id !== t.id); }) },
  extra: t?.rep ? btn('delAll', 'Delete every repeat', 'link', `type="button" data-id="${e(t.id)}"`) : '',
  done: v => { if (!v.title.trim()) return 'Give the task a name.'; change(t ? 'Task saved.' : 'Task added.', () => { if (t) { const x = S.tasks.find(y => y.id === t.id); if (x.date !== v.date && !x.rep && x.done[x.date]) x.done = { [v.date]: 1 }; Object.assign(x, { title: v.title.trim(), date: v.date, time: v.time, rep: v.rep }); } else S.tasks.push({ id: uid(), title: v.title.trim(), date: v.date, time: v.time, rep: v.rep, done: {}, skip: {} }); }); }
});
const bookForm = b => form({
  title: b ? 'Edit book' : 'Add a book', fields: [{ n: 'title', label: 'Title', v: b?.title, req: 1 }, { n: 'author', label: 'Author', v: b?.author }, { n: 'page', label: 'On page', type: 'number', min: 0, v: b?.page ?? 0, req: 1, half: 1 }, { n: 'pages', label: 'Total pages', type: 'number', min: 1, v: b?.pages, req: 1, half: 1 }, { n: 'hue', label: 'Cover', v: b?.hue || 'navy', opts: Object.entries(HUES) }],
  del: b && { label: 'Remove book', run: () => change('Book removed.', () => { S.books = S.books.filter(x => x.id !== b.id); if (S.book === b.id) S.book = S.books.find(x => x.page < x.pages)?.id || ''; }) },
  done: v => { const p = +v.page, n = +v.pages; if (p > n) return 'The page you are on is past the last page.'; change('Book saved.', () => { let x = b && S.books.find(y => y.id === b.id); if (x && p > x.page) S.readLog[T()] = (S.readLog[T()] || 0) + p - x.page; if (!x) { x = { id: uid() }; S.books.push(x); S.book = x.id; } Object.assign(x, { title: v.title.trim(), author: v.author.trim(), page: p, pages: n, hue: v.hue }); }); }
});
const habitForm = h => form({ title: h ? 'Edit habit' : 'Add a habit', fields: [{ n: 'name', label: 'Habit', v: h?.name, ph: 'Stretch for ten minutes', req: 1 }], del: h && { label: 'Delete habit', run: () => change('Habit deleted.', () => { S.habits = S.habits.filter(x => x.id !== h.id); }) }, done: v => { if (!v.name.trim()) return 'Give the habit a name.'; change('Habit saved.', () => { if (h) S.habits.find(x => x.id === h.id).name = v.name.trim(); else S.habits.push({ id: uid(), name: v.name.trim() }); }); } });
const suppForm = x => form({ title: x ? 'Edit supplement' : 'Add a supplement', fields: [{ n: 'name', label: 'Name', v: x?.name, req: 1 }, { n: 'time', label: 'Time', type: 'time', v: x?.time, half: 1 }, { n: 'icon', label: 'Looks like', v: x?.icon || 'capsule', opts: PILLS, half: 1 }], del: x && { label: 'Remove', run: () => change('Supplement removed.', () => { S.supps = S.supps.filter(y => y.id !== x.id); }) }, done: v => { change('Supplement saved.', () => { const o = { name: v.name.trim(), time: v.time, icon: v.icon }; if (x) Object.assign(S.supps.find(y => y.id === x.id), o); else S.supps.push({ id: uid(), ...o }); }); } });
const goalForm = g => form({ title: g ? 'Edit goal' : 'Add a goal', fields: [{ n: 'title', label: 'Goal', v: g?.title, ph: 'Read 24 books', req: 1 }, { n: 'cur', label: 'So far', type: 'number', min: 0, v: g?.cur ?? 0, req: 1, half: 1 }, { n: 'target', label: 'Reach', type: 'number', min: 1, v: g?.target, req: 1, half: 1 }, { n: 'unit', label: 'Counted in', v: g?.unit, ph: 'books', half: 1 }, { n: 'due', label: 'By', type: 'date', v: g?.due ?? '2027-12-31', half: 1 }], del: g && { label: 'Delete goal', run: () => change('Goal deleted.', () => { S.goals = S.goals.filter(x => x.id !== g.id); }) }, done: v => { change('Goal saved.', () => { const o = { title: v.title.trim(), cur: +v.cur, target: +v.target, unit: v.unit.trim(), due: v.due }; if (g) Object.assign(S.goals.find(x => x.id === g.id), o); else S.goals.push({ id: uid(), ...o }); }); } });
const workoutForm = w => form({
  title: w ? 'Edit workout' : 'New workout', fields: [{ n: 'name', label: 'Name', v: w?.name, req: 1 }, { html: `<fieldset class="fld"><legend>Muscles that light up</legend><div class="chips">${MUSCLES.map(m => `<label class="chip opt"><input type="checkbox" name="m" value="${m}" ${w?.muscles.includes(m) ? 'checked' : ''}>${cap(m)}</label>`).join('')}</div></fieldset>` }, { n: 'ex', label: 'One exercise per line: name, sets x reps, weight', area: 1, v: w?.ex.map(x => `${x.name} ${x.sets}x${x.reps}${x.weight ? ' ' + x.weight : ''}`).join('\n'), ph: 'Bench press 4x8 135' }],
  del: w && { label: 'Delete workout', run: () => change('Workout deleted.', () => { S.workouts = S.workouts.filter(x => x.id !== w.id); for (const k in S.plan) if (S.plan[k] === w.id) S.plan[k] = ''; }) },
  done: v => {
    const ex = []; for (const r of v.ex.split('\n').map(x => x.trim()).filter(Boolean)) { const m = r.match(/^(.+?)[,\s]+(\d+)\s*[x×]\s*(\d+)(?:[,\s@]+(\d+(?:\.\d+)?)\s*(?:lbs?|kg)?)?$/i); if (!m) return `Add sets and reps to “${r}”, like “${r.slice(0, 30)} 3x10”.`; ex.push({ name: m[1], sets: Math.max(1, Math.min(12, +m[2])), reps: +m[3], weight: +(m[4] || 0) }); }
    if (!ex.length) return 'Add at least one exercise.';
    change('Workout saved.', () => { const o = { name: v.name.trim(), muscles: v.all('m'), ex }; if (w) Object.assign(S.workouts.find(x => x.id === w.id), o); else S.workouts.push({ id: uid(), ...o }); if (w && S.wlog[T()]?.w === w.id) { const l = S.wlog[T()]; for (const k in l.sets) { const [i, n] = k.split('-').map(Number); if (!ex[i] || n >= ex[i].sets) delete l.sets[k]; } } });
  }
});
const pickList = (title, rows, add) => form({ title, fields: [{ html: `<ul class="picks">${rows || '<li class="empty">Nothing here yet.</li>'}</ul>${add}` }], ok: 'Done', cancel: '', done: () => { } });

/* ---------- actions ---------- */
const go = v => { location.hash = v === 'settings' ? 'options' : v; };
const need = d => { if (d > T()) { toast('That day has not happened yet.'); return true; } };
let actx; const chime = () => { if (!S.set.sound || !actx) return; [523, 659, 784].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .22; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.2); }); };
const logFocus = (m, at) => { const d = D.iso(new Date(at)); (S.flog[d] ||= []).push({ m, t: S.focus.task }); };
const A = {
  undo() { Store.undo(); S = Store.s; draw(); $('#toast').classList.remove('on'); },
  go: d => go(d.v), goDay(d) { U.day = d.d; if (U.view !== 'today') go('today'); else draw(); },
  task(x) { const t = S.tasks.find(y => y.id === x.id); if (t) { flip({ k: t.done }, 'k', x.d || U.day); commit(); } },
  editTask(x) { const t = S.tasks.find(y => y.id === x.id); if (t) taskForm(t, x.d); }, addTask: x => taskForm(null, x.d),
  delAll(x) { $('#dlg').close(); change('Repeating task deleted.', () => { S.tasks = S.tasks.filter(t => t.id !== x.id); }); },
  late() { change('Moved to today.', () => { const t = T(); S.tasks.forEach(x => { if (!x.rep && x.date < t && x.date >= D.add(t, -14) && !x.done[x.date]) x.date = t; }); }); },
  supp(x) { flip(S.suppLog, U.day, x.id); commit(); if (S.supps.every(y => S.suppLog[U.day]?.[y.id]) && U.day === T()) toast(`All taken. ${plural(Q.supp(S), 'day')} in a row.`); },
  supps: () => pickList('Supplements', S.supps.map(x => `<li><img src="assets/pill-${x.icon}.webp" alt=""><span>${e(x.name)}</span>${btn('editSupp', 'Edit', 'chip', `type="button" data-id="${e(x.id)}"`)}</li>`).join(''), btn('addSupp', 'Add a supplement', 'chip', 'type="button"')),
  editSupp(x) { $('#dlg').close(); suppForm(S.supps.find(y => y.id === x.id)); }, addSupp() { $('#dlg').close(); suppForm(); },
  read(x) { const b = S.books.find(y => y.id === S.book), n = Math.min(+x.n, b.pages - b.page); change(b.page + n >= b.pages ? `Finished ${b.title}.` : `${n} pages logged.`, () => { b.page += n; S.readLog[U.day] = (S.readLog[U.day] || 0) + n; }); },
  editBook: () => bookForm(S.books.find(y => y.id === S.book)), nextBook: () => bookForm(),
  books: () => pickList('Your books', S.books.map(b => `<li><span>${e(b.title)}<small>${b.page >= b.pages ? 'Finished' : `Page ${b.page} of ${b.pages}`}</small></span>${btn('useBook', b.id === S.book ? 'Reading now' : 'Read this', 'chip' + (b.id === S.book ? ' on' : ''), `type="button" data-id="${e(b.id)}"`)}</li>`).join(''), btn('addBook', 'Add a book', 'chip', 'type="button"')),
  useBook(x) { S.book = x.id; $('#dlg').close(); commit(); }, addBook() { $('#dlg').close(); bookForm(); },
  water(x) { (S.water[U.day] ||= []).push(+x.n); commit(); }, unwater() { if (S.water[U.day]?.length) { S.water[U.day].pop(); commit(); } else toast('No drinks to undo.'); },
  editWater() { const d = U.day; form({ title: 'Water', fields: [{ n: 'n', label: `Drunk so far (${S.set.unit})`, type: 'number', min: 0, v: Q.water(S, d), req: 1, half: 1 }, { n: 'g', label: `Daily goal (${S.set.unit})`, type: 'number', min: 1, v: S.set.goal, req: 1, half: 1 }], done: v => change('Water updated.', () => { S.water[d] = +v.n ? [+v.n] : []; S.set.goal = +v.g; }) }); },
  habit(x) { const d = x.d || U.day; if (need(d)) return; flip(S.habitLog, d, x.id); commit(); }, addHabit: () => habitForm(), editHabit: x => habitForm(S.habits.find(h => h.id === x.id)),
  focus() {
    try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch { }
    const t = S.timer; if (!t) S.timer = { mins: S.focus.mins, end: Date.now() + S.focus.mins * 6e4 }; else if (t.end) S.timer = { mins: t.mins, left: Math.max(0, t.end - Date.now()) }; else S.timer = { mins: t.mins, end: Date.now() + t.left }; commit();
  },
  mins(x) { if (S.timer) return toast('End the current session to change its length.'); S.focus.mins = +x.n; commit(); },
  stopFocus() { const t = S.timer; if (!t) return; const m = Math.round(t.mins - (t.end ? t.end - Date.now() : t.left) / 6e4); change(m ? `${plural(m, 'minute')} logged.` : 'Session ended.', () => { if (m) logFocus(m, Date.now()); S.timer = null; }); },
  tab(x) { U.tab = x.v; draw(); }, shift(x) { U.cur = +x.n ? D.add(U.cur, +x.n) : T(); draw(); }, shiftM(x) { const d = D.of(U.cur.slice(0, 7) + '-01'); d.setMonth(d.getMonth() + +x.n); U.cur = D.iso(d); draw(); }, setM(x) { U.cur = x.d; draw(); },
  shiftH(x) { if (!+x.n) U.hab = T(); else if (innerWidth < 900) U.hab = D.add(U.hab, x.n * 7); else { const d = D.of(U.hab.slice(0, 7) + '-01'); d.setMonth(d.getMonth() + +x.n); U.hab = D.iso(d); } if (U.hab > T() && innerWidth < 900) U.hab = T(); draw(); },
  addGoal: () => goalForm(), editGoal: x => goalForm(S.goals.find(g => g.id === x.id)), goalStep(x) { const g = S.goals.find(y => y.id === x.id), n = goalStep(g); change(`Added ${n} ${g.unit}.`, () => { g.cur = Math.round((g.cur + n) * 100) / 100; }); },
  start() { const t = T(), w = Q.workout(S, t), l = S.wlog[t]; if (!l) S.wlog[t] = { w: w.id, start: Date.now(), sets: {} }; else if (l.end && U.view === 'workout') delete l.end; Store.save(); if (U.view === 'workout') draw(); else go('workout'); },
  set(x) { const l = S.wlog[T()]; if (l.sets[x.k]) delete l.sets[x.k]; else { l.sets[x.k] = 1; U.rest = Date.now() + 9e4; } commit(); },
  finish() { U.rest = 0; change('Workout finished.', () => { S.wlog[T()].end = Date.now(); }); }, side(x) { U.side = x.v; draw(); }, addWorkout: () => workoutForm(), editWorkout(x) { workoutForm(S.workouts.find(w => w.id === x.id)); },
  mood(x) { const j = S.journal[U.jday] ||= {}; j.mood = j.mood === +x.n ? 0 : +x.n; commit(); }, shiftJ(x) { U.jday = +x.n ? D.add(U.jday, +x.n) : T(); if (U.jday > T()) U.jday = T(); draw(); }, goJ(x) { U.jday = x.d; draw(); },
  dlgNo: () => $('#dlg').close(), dlgDel() { const f = dlgDel; $('#dlg').close(); f(); },
  async backup() {
    const data = JSON.stringify(S, null, 1), filename = `planner-backup-${T()}.json`;
    try {
      const dl = window.claude?.use && await window.claude.use('downloads');
      if (dl) await dl.save({ filename, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      toast('Backup ready.');
    } catch { toast('The backup was not saved. Try again.'); }
  },
  wipe: () => form({ title: 'Clear everything?', note: 'Every task, log and entry goes. You can undo right after.', fields: [], ok: 'Clear everything', done: () => { change('Everything cleared.', () => { const s = blank(S.name); s.set = S.set; s.set.goal = S.set.goal; S = s; }); } }),
  example: () => form({ title: 'Load the example day?', note: 'It replaces what is in the planner now. You can undo right after.', fields: [], ok: 'Load example', done: () => { change('Example loaded.', () => { const k = S.set; S = sample(S.name); S.set = { ...k, unit: 'oz', goal: 64 }; }); } }),
  mic() {
    if (U.rec) { U.rec.stop(); return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, r = U.rec = new R(); r.lang = navigator.language || 'en-US'; r.interimResults = true;
    r.onresult = ev => { $('#say').value = [...ev.results].map(x => x[0].transcript).join(''); };
    r.onerror = ev => { if (ev.error !== 'aborted') toast(ev.error === 'no-speech' ? 'Did not hear anything. Try again.' : 'Voice is not available here. Type it instead.'); };
    r.onend = () => { U.rec = null; U.listening = false; draw(); $('#say')?.focus(); };
    try { r.start(); U.listening = true; draw(); } catch { U.rec = null; toast('Voice is not available here. Type it instead.'); }
  },
};
function quick(text) {
  const items = parseDay(text, U.day, { date: T(), time: D.now() }, S.supps); if (!items.length) return toast('Try something like “Gym at 6, call Mom at 7”.');
  const said = []; let tasks = 0, last; const b = S.books.find(x => x.id === S.book);
  change('', () => { for (const x of items) {
    const d = x.date > T() ? T() : x.date;
    if (x.kind === 'task') { S.tasks.push({ id: uid(), title: x.title, date: x.date, time: x.time, rep: '', done: {}, skip: {} }); tasks++; last = x; }
    else if (x.kind === 'water') { (S.water[d] ||= []).push(x.n); said.push(`${x.n} ${S.set.unit} of water`); }
    else if (x.kind === 'read') { if (b) { b.page = Math.min(b.pages, b.page + x.n); S.readLog[d] = (S.readLog[d] || 0) + x.n; said.push(`${x.n} pages`); } else { S.tasks.push({ id: uid(), title: `Read ${x.n} pages`, date: x.date, time: '', rep: '', done: {}, skip: {} }); tasks++; } }
    else { (S.suppLog[d] ||= {})[x.id] = 1; said.push(x.name); }
  } });
  if (tasks === 1 && last) said.unshift(`“${last.title}” on ${D.fmt(last.date, { weekday: 'long' })}${last.time ? ' at ' + clock(last.time) : ''}`); else if (tasks) said.unshift(plural(tasks, 'task'));
  toast('Added ' + said.join(', ') + '.', true);
}

/* ---------- events ---------- */
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset, b); });
document.addEventListener('submit', ev => { if (ev.target.id !== 'quick') return; ev.preventDefault(); const i = $('#say'); if (i.value.trim()) { const v = i.value; i.value = ''; quick(v); } i.focus(); });
document.addEventListener('input', ev => { const k = ev.target.dataset.i; if (k === 'journal') { const j = S.journal[U.jday] ||= {}; j.text = ev.target.value; Store.save(); } else if (k === 'jq') { U.jq = ev.target.value; draw(); } if (ev.target.hasAttribute('aria-invalid')) ev.target.removeAttribute('aria-invalid'); });
document.addEventListener('change', async ev => {
  const el = ev.target, v = el.value, c = el.dataset.c;
  if (el.dataset.i === 'journal') return draw(); if (!c) return;
  if (c === 'plan') S.plan[el.dataset.i] = v; else if (c === 'ftask') S.focus.task = v; else if (c === 'name') S.name = v.trim(); else if (c === 'ws') S.set.ws = +v;
  else if (c === 'goal') { if (+v > 0) S.set.goal = Math.round(+v); else { el.value = S.set.goal; toast('The goal needs to be more than zero.'); } }
  else if (c === 'set') { S.set[el.dataset.k] = el.checked; Sky.play(S.set.sky); }
  else if (c === 'unit' && v !== S.set.unit) { const f = v === 'ml' ? x => Math.round(x * 29.574) : x => Math.round(x / 29.574); for (const d in S.water) S.water[d] = S.water[d].map(f); S.set.goal = v === 'ml' ? Math.round(f(S.set.goal) / 50) * 50 : f(S.set.goal); S.set.unit = v; }
  else if (c === 'restore' && el.files[0]) { try { const n = Store.clean(JSON.parse(await el.files[0].text())); change('Backup restored.', () => { S = n; }); } catch { toast('That file is not a planner backup.'); } el.value = ''; return; }
  commit();
});
let drag; document.addEventListener('dragstart', ev => { const l = ev.target.closest?.('.ev'); if (l) { drag = l.dataset.id; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', drag); } });
document.addEventListener('dragover', ev => { const c = drag && ev.target.closest?.('[data-drop]'); document.querySelectorAll('.col.over').forEach(x => x !== c && x.classList.remove('over')); if (c) { ev.preventDefault(); c.classList.add('over'); } });
document.addEventListener('drop', ev => { const c = drag && ev.target.closest?.('[data-drop]'); if (!c) return; ev.preventDefault(); const t = S.tasks.find(x => x.id === drag), d = c.dataset.drop; drag = null; if (t && t.date !== d) change('Moved to ' + D.fmt(d, { weekday: 'long' }) + '.', () => { if (t.done[t.date]) t.done = { [d]: 1 }; t.date = d; }); });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
function route() { const h = location.hash.slice(1), v = h === 'options' ? 'settings' : V[h] ? h : 'today'; if (v !== U.view) { U.view = v; $('#view').classList.remove('in'); if (v === 'week') U.cur = U.day; } draw(); }
addEventListener('hashchange', () => { route(); $('#view').focus({ preventScroll: true }); });
addEventListener('storage', ev => { if (ev.key === KEY && ev.newValue) { try { S = Store.s = Store.clean(JSON.parse(ev.newValue)); draw(); } catch { } } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => U.view === 'habits' && draw(), 150); });

let min = ''; function tickAll() {
  const t = S.timer, now = Date.now(); document.title = t?.end ? `${mmss(t.end - now)} Focus` : '2027 Planner';
  if (t?.end && now >= t.end) { S.timer = null; logFocus(t.mins, t.end); chime(); commit(); toast(`${plural(t.mins, 'minute')} of focus done.`); }
  else if (t?.end) { const r = $('.ring'); if (r) { $('em', r).textContent = mmss(t.end - now); $('.arc', r).setAttribute('stroke-dashoffset', (1 - Math.max(0, (t.end - now) / (t.mins * 6e4))).toFixed(4)); } }
  const l = S.wlog[T()], r = $('#rest'); if (r && l && !l.end) r.textContent = restText(l);
  const m = D.now(); if (m !== min) { min = m; const d = T(); if (d !== U.known) { for (const k of ['day', 'jday', 'hab', 'cur']) if (U[k] === U.known) U[k] = d; U.known = d; } if (!drag) draw(); }
}
Sky.play(S.set.sky); $('#view').classList.add('in'); route(); tickAll(); setInterval(tickAll, 500);
navigator.storage?.persist?.().catch(() => { });
if (fresh) form({ title: 'Welcome to 2027', note: 'What should your planner call you?', fields: [{ n: 'name', label: 'Your name', ph: 'First name' }, { n: 'mode', label: 'Begin with', v: 'eg', opts: [['eg', 'An example day to explore'], ['new', 'A clean planner']] }], ok: 'Open my planner', cancel: '', done: v => { S = v.mode === 'new' ? blank(v.name.trim()) : sample(v.name.trim()); commit(); } });
