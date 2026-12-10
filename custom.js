// תוספות לאפליקציית התזכורות:
// מסך "היום" (המסך הראשי), מסך "יומן", כפתור "בוצע", והעברה של משימה ליום אחר.
(function () {
  'use strict';
  const h = LazyApp.helpers;
  const TB = 'reminders';
  const DONE = 'בוצע';
  const OPEN = 'לביצוע';
  const root = document.getElementById('app');
  const ui = { day: null, showNoDate: false };

  // ---------- תאריכים ----------
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = s => Math.round((parse(s) - parse(today())) / 864e5);
  const dayName = s => parse(s).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDay = s => { const n = diff(s); if (n === 0) return 'היום'; if (n === 1) return 'מחר'; if (n === -1) return 'אתמול'; return parse(s).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' }); };
  const weekdayLetter = s => parse(s).toLocaleDateString('he-IL', { weekday: 'short' }).replace('יום ', '');

  // ---------- נתונים ----------
  const all = () => h.rows[TB] || [];
  const isDone = r => r.status === DONE;
  const dateOf = r => (r.when ? String(r.when).slice(0, 10) : '');
  const open = () => all().filter(r => !isDone(r));
  const byDate = (a, b) => dateOf(a).localeCompare(dateOf(b)) || String(a.what || '').localeCompare(String(b.what || ''), 'he');
  const doneToday = () => all().filter(r => isDone(r) && String(r.doneAt || r.updated_at || '').slice(0, 10) === today());

  // ---------- כרטיס משימה ----------
  function card(r) {
    const e = h.esc, i = h.icon;
    const d = dateOf(r);
    const late = d && !isDone(r) ? -diff(d) : 0;
    const sub = [r.who, r.topic].filter(Boolean).map(e).join(' · ');
    const tags = [];
    if (late > 0) tags.push(`<span class="tk-tag tk-tag--late">באיחור ${late === 1 ? 'של יום' : late + ' ימים'}</span>`);
    if (r.status === 'מחכה לתשובה') tags.push('<span class="tk-tag tk-tag--wait">מחכה לתשובה</span>');
    if (r.moved) tags.push(`<span class="tk-tag">נדחתה ${r.moved === 1 ? 'פעם אחת' : r.moved + ' פעמים'}</span>`);
    if (r.amount) tags.push(`<span class="tk-tag ltr">${e(h.money(r.amount))}</span>`);
    const phone = r.phone ? `<a class="tk-ic" href="tel:+${h.intl(r.phone)}" aria-label="חיוג ל${e(r.who || '')}">${i('phone')}</a><a class="tk-ic tk-ic--wa" href="https://wa.me/${h.intl(r.phone)}" target="_blank" rel="noopener" aria-label="וואטסאפ">${i('chat')}</a>` : '';
    const moves = isDone(r)
      ? `<button class="tk-btn" data-tk-undo="${e(r.id)}">החזרה לרשימה</button>`
      : `<button class="tk-btn tk-btn--done" data-tk-done="${e(r.id)}">${i('check')}בוצע</button>
         <button class="tk-btn" data-tk-move="${e(r.id)}" data-days="1">מחר</button>
         <button class="tk-btn" data-tk-move="${e(r.id)}" data-days="7">עוד שבוע</button>
         <label class="tk-btn tk-pick">${i('calendar')}תאריך אחר<input type="date" data-tk-pick="${e(r.id)}" value="${e(d)}" aria-label="העברה לתאריך אחר"></label>`;
    return `<div class="tk card ${isDone(r) ? 'tk--done' : ''} ${late > 0 ? 'tk--late' : ''}">
      <div class="tk-top">
        <a class="tk-main" href="#/t/${TB}/${e(r.id)}"><b>${e(r.what || '(בלי תיאור)')}</b>${sub ? `<small>${sub}</small>` : ''}${tags.length ? `<span class="tk-tags">${tags.join('')}</span>` : ''}</a>
        ${phone ? `<span class="tk-phone">${phone}</span>` : ''}
      </div>
      <div class="tk-row">${moves}</div>
    </div>`;
  }
  const empty = (title, text, day) => `<div class="empty"><b>${title}</b>${text}<div class="btn-row" style="justify-content:center"><a class="btn btn--primary btn--sm" href="#/t/${TB}/new?when=${day || today()}">${h.icon('plus')}משימה חדשה</a></div></div>`;
  const section = (title, rows, extra = '') => rows.length ? `<section class="section"><div class="section__head"><h2>${title} <em class="tk-count">${rows.length}</em></h2>${extra}</div><div class="tk-list">${rows.map(card).join('')}</div></section>` : '';
  const fab = day => `<a class="fab" href="#/t/${TB}/new?when=${day}">${h.icon('plus')}משימה חדשה</a>`;

  // ---------- הוספה מהירה: שורה אחת בעברית, התאריך מזוהה לבד ----------
  const WEEKDAYS = { 'ראשון': 0, 'א': 0, 'שני': 1, 'ב': 1, 'שלישי': 2, 'ג': 2, 'רביעי': 3, 'ד': 3, 'חמישי': 4, 'ה': 4, 'שישי': 5, 'ו': 5 };
  const TOPICS = [
    ['טופס 4 ופיקוח', /טופס\s*4|מפקח|פיקוח|פיקוד|ממ"ד|ממד|אכלוס|גמר/],
    ['משפטי וטאבו', /טאבו|עו"ד|עורך\s*דין|עורכת\s*דין|תביעה|משפט|חוזה|רישום/],
    ['תשלומים', /לשלם|תשלום|שילמ|חשבונית|קבלה|אגרה|היטל|₪|ש"ח/],
    ['רישוי והיתרים', /רישוי|היתר|הגשה|פרסום|הקלה|ועדה|תכנית|תוכנית|מהנדס|אדריכל/]
  ];
  const B = '(^|\\s)';              // תחילת מילה
  const E = '(?=\\s|$|[,.!?])';      // סוף מילה
  const PRE = '(?:ב|ל|עד\\s+)?-?';   // ב / ל / עד לפני תאריך
  function parseQuick(text, baseDay) {
    let s = ' ' + String(text || '').replace(/\s+/g, ' ').trim() + ' ';
    let when = '', phone = '', label = '';
    const t = today();
    const cut = re => { const m = s.match(re); if (m) s = s.replace(re, ' '); return m; };
    // טלפון
    let m = cut(new RegExp(B + '(?:טלפון|טל[׳\']?|נייד)?:?\\s*(0\\d{1,2}-?\\d{3}-?\\d{4}|0\\d{1,2}-?\\d{7})' + E));
    if (m) phone = m[2];
    // תאריך מספרי: 15/12, 15.12, 15/12/27
    if (!when && (m = cut(new RegExp(B + PRE + '(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?' + E)))) {
      const d = +m[2], mo = +m[3];
      let y = m[4] ? +m[4] : new Date().getFullYear();
      if (y < 100) y += 2000;
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) {
        let c = `${y}-${pad(mo)}-${pad(d)}`;
        if (!m[4] && diff(c) < -30) c = `${y + 1}-${pad(mo)}-${pad(d)}`;
        when = c;
      }
    }
    // מילים: מחרתיים, מחר, היום
    if (!when && (m = cut(new RegExp(B + PRE + '(מחרתיים)' + E)))) when = addDays(t, 2);
    if (!when && (m = cut(new RegExp(B + PRE + '(מחר)' + E)))) when = addDays(t, 1);
    if (!when && (m = cut(new RegExp(B + PRE + '(היום|הערב)' + E)))) when = t;
    // עוד X ימים / עוד שבוע / עוד שבועיים / עוד חודש / שבוע הבא
    if (!when && (m = cut(new RegExp(B + '(?:ב)?עוד\\s+(\\d+)\\s+(?:ימים|יום)' + E)))) when = addDays(t, +m[2]);
    if (!when && (m = cut(new RegExp(B + '(?:ב)?עוד\\s+שבועיים' + E)))) when = addDays(t, 14);
    if (!when && (m = cut(new RegExp(B + '(?:(?:ב)?עוד\\s+שבוע|(?:ב)?שבוע\\s+הבא)' + E)))) when = addDays(t, 7);
    if (!when && (m = cut(new RegExp(B + '(?:ב)?עוד\\s+חודש' + E)))) { const d = parse(t); d.setMonth(d.getMonth() + 1); when = iso(d); }
    // יום ג׳ / ביום שלישי / יום שלישי הבא
    if (!when && (m = cut(new RegExp(B + '(?:ב|ל|עד\\s+)?יום\\s+(ראשון|שני|שלישי|רביעי|חמישי|שישי|[אבגדהו])[׳\'"]?(\\s+הבא)?' + E)))) {
      const target = WEEKDAYS[m[2]];
      let n = (target - parse(t).getDay() + 7) % 7;
      if (n === 0) n = 7;
      when = addDays(t, n);
    }
    if (!when) { when = baseDay || t; label = 'לא כתבת תאריך'; }
    let what = s.replace(/\s+/g, ' ').replace(/^[\s,.\-–]+|[\s,.\-–]+$/g, '').trim();
    const topic = (TOPICS.find(([, re]) => re.test(text)) || ['כללי'])[0];
    return { what, when, phone, topic, label };
  }
  function quickHtml(day) {
    return `<form class="tk-quick card" data-tk-quick data-day="${day}" autocomplete="off">
      <label for="tk-q" class="tk-quick__label">מה צריך לזכור?</label>
      <div class="tk-quick__row">
        <input id="tk-q" name="q" type="text" enterkeyhint="done" value="${h.esc(ui.quick || '')}" placeholder="למשל: מחר להתקשר לשיפי 08-9331164">
        <button class="tk-quick__btn" type="submit" aria-label="הוספה">${h.icon('plus')}</button>
      </div>
      <p class="tk-quick__hint" data-tk-preview>${previewText(ui.quick, day)}</p>
    </form>`;
  }
  function previewText(text, day) {
    if (!String(text || '').trim()) return 'אפשר לכתוב: היום, מחר, יום ג׳, 15/12, עוד שבוע. אפשר גם להכתיב עם המיקרופון במקלדת.';
    const p = parseQuick(text, day);
    if (!p.what) return 'מה המשימה?';
    return `תישמר ל<b>${h.esc(shortDay(p.when) === 'היום' || shortDay(p.when) === 'מחר' ? shortDay(p.when) + ', ' : '')}${h.esc(dayName(p.when))}</b>${p.label ? ` (${p.label})` : ''} · ${h.esc(p.topic)}${p.phone ? ` · <span class="ltr">${h.esc(p.phone)}</span>` : ''}`;
  }

  // ---------- מסך "היום" ----------
  LazyApp.view('today', () => {
    const t = today();
    const day = ui.day && ui.day >= t ? ui.day : t;
    const name = h.settings.owner || window.BLUEPRINT.owner || '';
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'בוקר טוב' : hour < 17 ? 'צהריים טובים' : 'ערב טוב';
    const o = open();
    const late = o.filter(r => dateOf(r) && dateOf(r) < t).sort(byDate);
    const onDay = d => o.filter(r => dateOf(r) === d).sort(byDate);
    const week = o.filter(r => dateOf(r) && diff(dateOf(r)) >= 0 && diff(dateOf(r)) < 7).length;
    const noDate = o.filter(r => !dateOf(r));
    const days = Array.from({ length: 14 }, (_, n) => addDays(t, n));
    const strip = `<div class="tk-days" role="tablist" aria-label="בחירת יום">${days.map(d => {
      const n = onDay(d).length;
      return `<button class="tk-day ${d === day ? 'on' : ''}" data-tk-day="${d}" role="tab" aria-selected="${d === day}"><small>${diff(d) === 0 ? 'היום' : weekdayLetter(d)}</small><b>${parse(d).getDate()}</b><i>${n ? n : ''}</i></button>`;
    }).join('')}</div>`;
    const kpis = `<div class="kpis">
      <div class="kpi"><b>${onDay(t).length + late.length}</b><span>${late.length ? `להיום, מתוכן ${late.length} באיחור` : 'משימות להיום'}</span></div>
      <div class="kpi"><b>${week}</b><span>השבוע</span></div>
      <div class="kpi"><b>${o.filter(r => r.status === 'מחכה לתשובה').length}</b><span>מחכות לתשובה</span></div>
      <div class="kpi"><b>${doneToday().length}</b><span>בוצעו היום</span></div>
    </div>`;
    let body;
    if (day === t) {
      const todays = onDay(t);
      body = section('באיחור', late)
        + (todays.length ? section('היום', todays) : `<section class="section"><div class="section__head"><h2>היום</h2></div>${late.length ? '<div class="empty"><b>אין משימות חדשות להיום</b>רק מה שנשאר באיחור, למעלה.</div>' : empty('היום פנוי', 'אין משימות להיום.', t)}</section>`)
        + section('בוצעו היום', doneToday());
    } else {
      const rows = onDay(day);
      body = `<section class="section"><div class="section__head"><h2>${h.esc(dayName(day))}</h2><button class="tk-link" data-tk-day="${t}">חזרה להיום</button></div>
        ${rows.length ? `<div class="tk-list">${rows.map(card).join('')}</div>` : empty('אין משימות ביום הזה', 'אפשר להוסיף משימה ליום הזה.', day)}</section>`;
    }
    const nd = noDate.length ? `<section class="section"><div class="section__head"><h2>בלי תאריך <em class="tk-count">${noDate.length}</em></h2><button class="tk-link" data-tk-nodate>${ui.showNoDate ? 'הסתרה' : 'הצגה'}</button></div>
      ${ui.showNoDate ? `<div class="tk-list">${noDate.map(card).join('')}</div>` : '<p class="muted tk-hint">משימות שעוד לא נקבע להן יום. כדאי לתת לכל אחת תאריך.</p>'}</section>` : '';
    return `${h.top(h.settings.name || window.BLUEPRINT.name)}
      <div class="greet"><h1>${hello}${name ? ', ' + h.esc(name) : ''}</h1><p>${h.esc(dayName(t))}</p></div>
      ${quickHtml(day)}
      ${kpis}${strip}${body}${nd}
      <div style="height:90px"></div>${fab(day)}`;
  });

  // ---------- מסך "יומן": כל המשימות הפתוחות לפי ימים ----------
  LazyApp.view('agenda', () => {
    const t = today();
    const o = open();
    const late = o.filter(r => dateOf(r) && dateOf(r) < t).sort(byDate);
    const future = o.filter(r => dateOf(r) && dateOf(r) >= t).sort(byDate);
    const groups = {};
    for (const r of future) (groups[dateOf(r)] = groups[dateOf(r)] || []).push(r);
    const noDate = o.filter(r => !dateOf(r));
    const head = d => `${shortDay(d) === 'היום' || shortDay(d) === 'מחר' ? shortDay(d) + ' · ' : ''}${dayName(d)}`;
    const body = section('באיחור', late)
      + Object.keys(groups).map(d => section(h.esc(head(d)), groups[d])).join('')
      + section('בלי תאריך', noDate);
    return `${h.top('יומן', `${o.length} משימות פתוחות`)}
      ${o.length ? body : empty('אין משימות פתוחות', 'כל המשימות בוצעו.', t)}
      <div style="height:90px"></div>${fab(t)}`;
  });

  // ---------- פעולות ----------
  const find = id => all().find(r => r.id === id);
  async function update(id, patch, message) {
    const before = { ...find(id) };
    try {
      await h.save(TB, { ...before, ...patch });
      h.render();
      h.toast(message, async () => { await h.save(TB, before); h.render(); });
    } catch (err) { h.toast(err.message || 'העדכון נכשל'); }
  }
  const moveTo = (id, d) => {
    const r = find(id);
    if (!r || !d) return;
    if (d === dateOf(r)) return;
    update(id, { when: d, moved: (r.moved || 0) + 1, status: r.status === DONE ? OPEN : r.status }, `הועברה ל${/^(היום|מחר|אתמול)$/.test(shortDay(d)) ? '' : '-'}${shortDay(d)}`);
  };

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-tk-done],[data-tk-undo],[data-tk-move],[data-tk-day],[data-tk-nodate],[data-tk-pick]');
    if (!el) return;
    const d = el.dataset;
    if (d.tkDone) update(d.tkDone, { status: DONE, doneAt: new Date().toISOString() }, 'כל הכבוד, סומן כבוצע');
    else if (d.tkUndo) update(d.tkUndo, { status: OPEN, doneAt: '' }, 'חזרה לרשימה');
    else if (d.tkMove) { const r = find(d.tkMove); const base = dateOf(r) && dateOf(r) > today() ? dateOf(r) : today(); moveTo(d.tkMove, addDays(base, +d.days)); }
    else if (d.tkDay) { ui.day = d.tkDay; h.render(); }
    else if (el.hasAttribute('data-tk-nodate')) { ui.showNoDate = !ui.showNoDate; h.render(); }
    else if (d.tkPick !== undefined) { try { el.showPicker(); } catch { /* הדפדפן פותח לבד */ } }
  });
  root.addEventListener('input', e => {
    const q = e.target.closest('[data-tk-quick] input');
    if (!q) return;
    ui.quick = q.value;
    const form = q.closest('[data-tk-quick]');
    form.querySelector('[data-tk-preview]').innerHTML = previewText(q.value, form.dataset.day);
  });
  root.addEventListener('submit', async e => {
    const form = e.target.closest('[data-tk-quick]');
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector('input');
    const p = parseQuick(input.value, form.dataset.day);
    if (!p.what) { input.focus(); return; }
    try {
      const saved = await h.save(TB, { what: p.what, phone: p.phone, topic: p.topic, when: p.when, status: OPEN });
      ui.quick = '';
      h.render();
      const again = root.querySelector('[data-tk-quick] input');
      if (again && matchMedia('(hover: hover)').matches) again.focus();
      h.toast(`נוספה ל${/^(היום|מחר)$/.test(shortDay(p.when)) ? '' : '-'}${shortDay(p.when)}`, async () => { await h.remove(TB, saved.id); h.render(); });
    } catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
  });
  root.addEventListener('change', e => {
    const el = e.target.closest('[data-tk-pick]');
    if (el) moveTo(el.dataset.tkPick, el.value);
  });

  // ---------- כפתורי "בוצע" והעברה גם בכרטיס של משימה ----------
  new MutationObserver(() => {
    const m = location.hash.match(new RegExp('^#/t/' + TB + '/([^/?]+)$'));
    if (!m || m[1] === 'new' || root.querySelector('.tk-detail')) return;
    const r = find(decodeURIComponent(m[1]));
    const hero = root.querySelector('.detail-hero');
    if (!r || !hero) return;
    const box = document.createElement('div');
    box.className = 'tk-detail';
    box.innerHTML = card(r).replace(/^[\s\S]*?<div class="tk-row">/, '<div class="tk-row">').replace(/<\/div>\s*<\/div>\s*$/, '</div>');
    hero.after(box);
  }).observe(root, { childList: true });

  // ---------- עיצוב ----------
  const css = document.createElement('style');
  css.textContent = `
    .tk-list { display: grid; gap: 12px; }
    .tk { padding: 14px; display: grid; gap: 12px; }
    .tk--late { border-inline-start: 4px solid var(--c-red); }
    .tk--done { opacity: .62; }
    .tk--done .tk-main b { text-decoration: line-through; }
    .tk-top { display: flex; gap: 10px; align-items: flex-start; }
    .tk-main { flex: 1; min-width: 0; display: grid; gap: 3px; }
    .tk-main b { font-size: 17px; font-weight: 800; line-height: 1.35; }
    .tk-main small { font-size: 14px; color: var(--muted); }
    .tk-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .tk-tag { display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; font-size: 12.5px; font-weight: 700; color: var(--muted); background: var(--surface-2); }
    .tk-tag--late { color: #fff; background: var(--c-red); }
    .tk-tag--wait { color: #1A1A17; background: color-mix(in srgb, var(--c-yellow) 70%, #fff); }
    .tk-phone { display: flex; gap: 6px; flex: none; }
    .tk-ic { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--surface-2); color: var(--text); }
    .tk-ic--wa { color: #25D366; }
    .tk-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .tk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: 999px; border: 1.5px solid var(--line); background: transparent; color: var(--text); font: inherit; font-size: 14.5px; font-weight: 700; cursor: pointer; flex: 1 1 auto; }
    .tk-btn .i { width: 18px; height: 18px; }
    .tk-btn--done { flex: 1.4 1 auto; border-color: transparent; color: var(--on-accent); background: var(--accent); }
    .tk-pick input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }
    .tk-count { font-style: normal; font-size: 14px; font-weight: 700; color: var(--muted); margin-inline-start: 4px; }
    .tk-link { border: 0; background: none; font: inherit; font-size: 14px; font-weight: 700; color: var(--accent); cursor: pointer; min-height: 44px; }
    [data-theme="clean-pro"] .tk-link, [data-theme="playful-blocks"] .tk-link { color: var(--text); text-decoration: underline; }
    .tk-hint { margin: 0; font-size: 14px; }
    .tk-days { display: flex; gap: 8px; overflow-x: auto; margin: 20px -16px 0; padding: 2px 16px 6px; scrollbar-width: none; }
    .tk-days::-webkit-scrollbar { display: none; }
    .tk-day { flex: none; display: grid; justify-items: center; gap: 2px; width: 58px; padding: 10px 0 8px; border-radius: 18px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; cursor: pointer; }
    .tk-day small { font-size: 12.5px; color: var(--muted); font-weight: 700; }
    .tk-day b { font-size: 20px; font-weight: 800; line-height: 1.2; }
    .tk-day i { font-style: normal; font-size: 11.5px; font-weight: 800; min-height: 16px; color: var(--accent); }
    .tk-day.on { background: var(--accent); color: var(--on-accent); border-color: transparent; }
    .tk-day.on small, .tk-day.on i { color: var(--on-accent); }
    [data-theme="clean-pro"] .tk-day i, [data-theme="playful-blocks"] .tk-day i { color: var(--c-red); }
    .tk-detail { margin-top: 14px; }
    .tk-quick { margin-top: 18px; padding: 14px; display: grid; gap: 8px; }
    .tk-quick__label { font-size: 15px; font-weight: 800; }
    .tk-quick__row { display: flex; gap: 8px; }
    .tk-quick__row input { flex: 1; min-width: 0; height: 52px; padding: 0 14px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface-2); color: var(--text); font: inherit; font-size: 16px; }
    .tk-quick__row input:focus { outline: none; border-color: var(--accent); }
    .tk-quick__btn { flex: none; display: grid; place-items: center; width: 52px; height: 52px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); cursor: pointer; }
    .tk-quick__hint { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.5; }
    .tk-quick__hint b { color: var(--text); }
    [data-theme="clean-pro"] .tk-day.on i, [data-theme="clean-pro"] .kpi:first-child b { color: #E2E47A; }
  `;
  document.head.append(css);
})();
