// "Gym at 6, call mom at 3pm and tomorrow dentist 9:30" -> tasks, water, pages and supplements.
function parseDay(text, base, now, supps = []) {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], mon = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const timed = /\b(\d{1,2}(:\d\d)?\s*[ap]\.?m\b|(at|by)\s+\d{1,2}\b|\d{1,2}:\d\d\b|noon|midnight)/i, cue = /\b(drank|took|read \d+)/i;
  const parts = [];
  for (const seg of text.split(/\s*(?:[,;\n]|\.\s|\band then\b|\bthen\b)\s*/i)) {
    let cur = ''; // "and" only splits when both halves stand alone, so "mac and cheese" survives
    for (const bit of seg.split(/\s+and\s+/i)) {
      if (cur && (timed.test(cur) || cue.test(cur)) && (timed.test(bit) || cue.test(bit))) { parts.push(cur); cur = bit; } else cur = cur ? cur + ' and ' + bit : bit;
    }
    parts.push(cur);
  }
  const out = []; let day = base, m;
  const pick = (y, mo, d) => { let r = D.iso(new Date(y, mo, d, 12)); if (r < D.add(now.date, -1)) r = D.iso(new Date(y + 1, mo, d, 12)); return r; };
  for (let p of parts) {
    p = p.trim().replace(/^and\s+/i, '').replace(/\.$/, ''); if (!p) continue;
    let pm = false; const cut = r => { p = p.replace(r, ' '); };
    const Y = +now.date.slice(0, 4);
    if (/\bday after tomorrow\b/i.test(p)) { day = D.add(now.date, 2); cut(/\b(on\s+)?(the )?day after tomorrow\b/i); }
    else if (/\btomorrow\b/i.test(p)) { day = D.add(now.date, 1); if (/tomorrow (night|evening)/i.test(p)) pm = true; cut(/\btomorrow( night| evening| morning| afternoon)?\b/i); }
    else if (/\btonight\b/i.test(p)) { day = now.date; pm = true; cut(/\btonight\b/i); }
    else if (/\btoday\b/i.test(p)) { day = now.date; cut(/\btoday\b/i); }
    else if (m = p.match(/\b(?:on\s+)?(next\s+|this\s+)?(sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)day\b/i)) {
      const w = days.findIndex(x => x.startsWith(m[2].toLowerCase().slice(0, 3)));
      day = D.add(now.date, (w - D.dow(now.date) + 7) % 7 || (/next/i.test(m[1] || '') ? 7 : 0)); cut(m[0]);
    }
    else if (m = p.match(/\b(?:on\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?!:|\s*[ap]m)/i)) { day = pick(Y, mon.indexOf(m[1].toLowerCase()), +m[2]); cut(m[0]); }
    else if ((m = p.match(/\b(?:on\s+)?(\d{1,2})\/(\d{1,2})\b/)) && +m[1] >= 1 && +m[1] <= 12 && +m[2] <= 31) { day = pick(Y, m[1] - 1, +m[2]); cut(m[0]); }
    let q = p.replace(/\s+/g, ' ').trim();
    if ((m = q.match(/^(?:i\s+)?(?:drank|drink|had|log)\s+(\d+)\s*(?:oz|ounces?|ml)\b(?:\s+(?:of\s+)?water)?$/i)) || (m = q.match(/^(\d+)\s*(?:oz|ounces?|ml)\s+(?:of\s+)?water$/i))) { out.push({ kind: 'water', n: +m[1], date: day }); continue; }
    if (m = q.match(/^(?:i\s+)?read\s+(\d+)\s*pages?$/i)) { out.push({ kind: 'read', n: +m[1], date: day }); continue; }
    if (m = q.match(/^(?:i\s+)?took\s+(?:my\s+)?(.+)$/i)) { const s = supps.find(x => x.name.toLowerCase() === m[1].toLowerCase()); if (s) { out.push({ kind: 'supp', id: s.id, name: s.name, date: day }); continue; } }
    if (/\b(in the|this) (evening|afternoon)\b|\bat night\b/i.test(p)) { pm = true; cut(/\b(in the|this) (evening|afternoon)\b|\bat night\b/i); }
    let am = false; if (/\b(in the|this) morning\b/i.test(p)) { am = true; cut(/\b(in the|this) morning\b/i); }
    let H = -1, M = 0;
    if (m = p.match(/\b(?:(?:at|by|from|around)\s+)?(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\b\.?/i)) { if (+m[1] >= 1 && +m[1] <= 12) { H = +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0); M = +(m[2] || 0); cut(m[0]); } }
    else if (m = p.match(/\b(?:at\s+|by\s+)?(noon|midnight)\b/i)) { H = /noon/i.test(m[1]) ? 12 : 0; cut(m[0]); }
    else if ((m = p.match(/\b(?:at|by|around)\s+(\d{1,2})(?::(\d\d))?\b/i)) || (m = p.match(/\b(\d{1,2}):(\d\d)\b/))) {
      if (+m[1] < 24) {
        H = +m[1]; M = +(m[2] || 0); cut(m[0]);
        if (H >= 1 && H < 12 && !am) { if (pm || H < 7) H += 12; else if (day === now.date && `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}` < now.time) H += 12; }
      }
    }
    if (M > 59) H = -1;
    let title = p.replace(/\s+/g, ' ').replace(/^(i\s+(need|have|want) to|i'll|i will|to|and|on)\s+/i, '').replace(/\s+(at|on|by|and)$/i, '').trim();
    if (!title) continue;
    out.push({ kind: 'task', title: title[0].toUpperCase() + title.slice(1), date: day, time: H < 0 ? '' : `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}` });
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { parseDay };
