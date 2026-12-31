// Dates, saved data and everything worked out from it. Data lives in this browser under KEY.
const KEY = 'planner2027';
const D = {
  iso: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  of: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); },
  add: (s, n) => { const d = D.of(s); d.setDate(d.getDate() + n); return D.iso(d); },
  today: () => D.iso(new Date()),
  dow: s => D.of(s).getDay(),
  fmt: (s, o) => D.of(s).toLocaleDateString('en-US', o),
  diff: (a, b) => Math.round((D.of(b) - D.of(a)) / 864e5),
  now: () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; },
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const WORKOUTS = () => [
  { id: 'push', name: 'Push day', muscles: ['chest', 'shoulders', 'triceps'], ex: [['Bench press', 4, 8, 135], ['Overhead press', 4, 8, 85], ['Incline dumbbell press', 3, 10, 50], ['Triceps pushdown', 3, 12, 45]] },
  { id: 'pull', name: 'Pull day', muscles: ['back', 'biceps', 'forearms'], ex: [['Pull-up', 4, 8, 0], ['Barbell row', 4, 8, 115], ['Face pull', 3, 15, 35], ['Biceps curl', 3, 12, 25]] },
  { id: 'legs', name: 'Leg day', muscles: ['quads', 'hamstrings', 'glutes', 'calves'], ex: [['Back squat', 4, 6, 185], ['Romanian deadlift', 4, 8, 155], ['Walking lunge', 3, 12, 35], ['Calf raise', 4, 15, 90]] },
  { id: 'core', name: 'Core day', muscles: ['core'], ex: [['Plank, 45 seconds', 3, 1, 0], ['Dead bug', 3, 12, 0], ['Hanging knee raise', 3, 10, 0]] },
].map(w => ({ ...w, ex: w.ex.map(([name, sets, reps, weight]) => ({ name, sets, reps, weight })) }));

function blank(name = '') {
  const t = D.dow(D.today()), plan = {}; ['push', 'pull', 'legs', '', 'push', 'core', ''].forEach((w, i) => plan[(t + i) % 7] = w);
  return { v: 1, name, set: { goal: 64, unit: 'oz', h24: false, ws: 0, sky: true, sound: true }, tasks: [], supps: [], suppLog: {}, habits: [], habitLog: {}, water: {}, books: [], book: '', readLog: {}, workouts: WORKOUTS(), plan, wlog: {}, focus: { mins: 50, task: '' }, flog: {}, timer: null, goals: [], journal: {} };
}
function sample(name = '') {
  const s = blank(name), T = D.today(), task = (off, title, time = '', done) => s.tasks.push({ id: uid(), date: D.add(T, off), title, time, rep: '', done: done ? { [D.add(T, off)]: 1 } : {}, skip: {}, eg: 1 });
  task(0, 'Finish the deck', '08:00', 1); task(0, 'Record the demo', '11:00', 1); task(0, 'Dinner with Dad', '19:00');
  const ahead = [['Send the invoice', 'Call the dentist', 'Buy groceries', 'Pick up the package'], ['Long walk', 'Brunch with Maya', 'Set up the 2027 folder', 'Write three goals'], ['Clean the garage', 'Meal prep', 'Water the plants', 'Movie night'], ['Review the budget', 'Laundry', 'Plan the week', 'Call Grandma'], ['Team kickoff', 'Draft the proposal'], ['Dentist'], ['Gym with Sam', 'Send the proposal', 'Pay rent'], ['Haircut'], ['Project review', 'Dinner out'], ['Hike'], ['Meal prep', 'Plan the week'], ['Team check-in', 'Renew passport'], ['Coffee with Ana']];
  const times = ['09:00', '12:30', '', '17:00']; ahead.forEach((l, i) => l.forEach((t, k) => task(i + 1, t, times[k])));
  s.supps = [['Creatine', 'scoop', '08:00'], ['Vitamin D', 'softgel', '08:00'], ['Omega-3', 'goldcaps', '12:00'], ['Magnesium', 'whitecaps', '19:00']].map(([name, icon, time], i) => ({ id: 's' + i, name, icon, time }));
  for (let i = 0; i < 9; i++) s.suppLog[D.add(T, -i)] = i ? { s0: 1, s1: 1, s2: 1, s3: 1 } : { s0: 1, s1: 1, s2: 1 };
  s.habits = ['Read 20 pages', 'Stretch', 'Lights out by 11', 'Plan tomorrow'].map((name, i) => ({ id: 'h' + i, name }));
  const run = [12, 5, 3, 21];
  for (let i = 0; i < 40; i++) { const o = {}; run.forEach((n, k) => { const off = k > 1 ? i - 1 : i; if (off >= 0 && off < n || i > n + 1 && (i * 7 + k * 5) % 4) o['h' + k] = 1; }); s.habitLog[D.add(T, -i)] = o; }
  s.water[T] = [16, 24]; for (let i = 1; i < 7; i++) s.water[D.add(T, -i)] = [24, 24, i % 3 ? 16 : 8];
  s.books = [{ id: 'b0', title: 'Meditations', author: 'Marcus Aurelius', pages: 254, page: 142, hue: 'navy' }]; s.book = 'b0';
  for (let i = 0; i < 12; i++) s.readLog[D.add(T, -i)] = i > 9 ? 1 : 14;
  s.flog[D.add(T, -1)] = [{ m: 50, t: 'Finish the deck' }, { m: 25, t: '' }]; s.flog[D.add(T, -2)] = [{ m: 90, t: '' }]; s.flog[D.add(T, -4)] = [{ m: 50, t: '' }];
  s.goals = [['Read 24 books', 'Mind', 9, 24, 'books'], ['Run a half marathon', 'Health', 6, 13, 'miles'], ['Save an emergency fund', 'Money', 3200, 5000, 'dollars'], ['Launch the side project', 'Work', 2, 10, 'steps']].map(([title, area, cur, target, unit]) => ({ id: uid(), title, area, cur, target, unit, due: '2027-12-31' }));
  s.journal[D.add(T, -1)] = { mood: 4, text: 'Slow morning, good afternoon. The deck finally makes sense now that the middle section is gone.' };
  s.journal[D.add(T, -3)] = { mood: 3, text: 'Skipped the long walk and noticed it by evening. Tomorrow I leave the phone at home and go before breakfast.' };
  return s;
}

const Store = {
  s: null, ok: true, prev: null,
  load() {
    try { const r = localStorage.getItem(KEY); if (r) this.s = this.clean(JSON.parse(r)); } catch (e) { this.ok = !(e instanceof DOMException); }
    return this.s;
  },
  // Fills anything an older or hand-edited backup is missing, and rejects what is not a planner.
  clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.tasks)) throw new Error('not a planner');
    const b = blank(), r = { ...b, ...o, set: { ...b.set, ...o.set }, focus: { ...b.focus, ...o.focus } };
    for (const k of ['tasks', 'supps', 'habits', 'books', 'goals', 'workouts']) if (!Array.isArray(r[k])) r[k] = b[k];
    for (const k of ['suppLog', 'habitLog', 'water', 'readLog', 'wlog', 'flog', 'journal', 'plan']) if (!r[k] || typeof r[k] !== 'object') r[k] = b[k];
    r.tasks = r.tasks.filter(t => t && /^\d{4}-\d\d-\d\d$/.test(t.date)).map(t => ({ time: '', rep: '', ...t, title: String(t.title ?? ''), done: t.done || {}, skip: t.skip || {} }));
    return r;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); this.ok = true; } catch { this.ok = false; } },
  mark() { this.prev = JSON.stringify(this.s); },
  undo() { if (this.prev) { this.s = JSON.parse(this.prev); this.prev = null; this.save(); } },
};

const Q = {
  tasks(s, d) {
    return s.tasks.filter(t => t.date === d || t.rep && d > t.date && !t.skip[d] && (t.rep === 'day' || t.rep === 'wk' && D.dow(d) % 6 || t.rep === 'week' && D.dow(d) === D.dow(t.date) || t.rep === 'month' && +d.slice(8) === +t.date.slice(8)))
      .filter(t => !t.skip[d]).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  },
  streak(has) { let d = D.today(), n = 0; if (!has(d)) d = D.add(d, -1); while (has(d) && n < 4000) { n++; d = D.add(d, -1); } return n; },
  habit: (s, id) => Q.streak(d => s.habitLog[d]?.[id]),
  supp: s => Q.streak(d => s.supps.length && s.supps.every(x => s.suppLog[d]?.[x.id])),
  read: s => Q.streak(d => s.readLog[d] > 0),
  water: (s, d) => (s.water[d] || []).reduce((a, b) => a + b, 0),
  mins: (s, d) => (s.flog[d] || []).reduce((a, b) => a + b.m, 0),
  workout: (s, d) => s.workouts.find(w => w.id === (s.wlog[d]?.w ?? s.plan[D.dow(d)])),
  sets: w => w.ex.reduce((a, e) => a + e.sets, 0),
};
if (typeof module !== 'undefined') module.exports = { D, Q, blank, sample, Store };
