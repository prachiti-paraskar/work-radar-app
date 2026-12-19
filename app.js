import { TEAM, ITEMS } from './data.js';

/* ---------- state (persisted locally; resets via "Reset demo") ---------- */
const KEY = 'workradar:v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let st = Object.assign({ done: {}, snoozed: {}, assigned: {} }, load());
const save = () => localStorage.setItem(KEY, JSON.stringify(st));
let outage = sessionStorage.getItem('workradar:outage') === '1';
let summaryState = { loading: false, text: null };
let feedFilter = 'active';
let sourceFilter = 'all';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const person = (id) => TEAM.find((t) => t.id === id);
const firstName = (id) => (person(id) ? person(id).name.split(' ')[0] : 'Unassigned');
const SRC = { jira: 'Jira', github: 'GH', slack: 'Sl', email: '@' };
const SRC_NAME = { jira: 'Jira', github: 'GitHub', slack: 'Slack', email: 'Email' };

/* ---------- priority scoring (transparent, rule-based) ---------- */
function assigneeOf(it) { return it.id in st.assigned ? st.assigned[it.id] : it.assignee; }
function statusOf(it) {
  if (st.done[it.id]) return 'done';
  if (st.snoozed[it.id] && st.snoozed[it.id] > Date.now()) return 'snoozed';
  return 'open';
}
function score(it) {
  let s = 0; const why = [];
  if (it.blockedPerson) { s += 35; why.push(`Blocking ${firstName(it.blockedPerson)}`); }
  if (it.dueInHours !== null) {
    if (it.dueInHours < 0) { s += 30; why.push(`Overdue by ${fmtHours(-it.dueInHours)}`); }
    else if (it.dueInHours <= 4) { s += 25; why.push(`Due in ${fmtHours(it.dueInHours)}`); }
    else if (it.dueInHours <= 24) { s += 15; why.push(`Due in ${fmtHours(it.dueInHours)}`); }
    else if (it.dueInHours <= 72) { s += 6; }
  }
  if (it.impact === 3) { s += 20; why.push('High customer/release impact'); }
  else if (it.impact === 2) { s += 10; }
  const stale = Math.min(Math.round(it.ageHours / 6), 12);
  if (it.ageHours >= 24 && it.type !== 'update') { s += stale; why.push(`No movement for ${fmtHours(it.ageHours)}`); }
  if (!assigneeOf(it) && it.type !== 'update') { s += 6; why.push('No owner'); }
  if (it.type === 'update') s = Math.min(s, 15);
  return { value: Math.min(Math.round(s), 99), why };
}
function level(v) { return v >= 60 ? 'crit' : v >= 35 ? 'high' : 'norm'; }
function levelLabel(v) { return v >= 60 ? 'Critical' : v >= 35 ? 'High' : 'Normal'; }
function fmtHours(h) {
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 48) return `${Math.round(h)}h`;
  return `${Math.round(h / 24)}d`;
}
function ago(mins) { return mins < 60 ? `${mins}m ago` : mins < 1440 ? `${Math.round(mins / 60)}h ago` : `${Math.round(mins / 1440)}d ago`; }

const enriched = () => ITEMS.map((it) => ({ ...it, assignee: assigneeOf(it), status: statusOf(it), score: score(it) }));
const active = () => enriched().filter((i) => i.status === 'open' && i.type !== 'update').sort((a, b) => b.score.value - a.score.value);

/* ---------- mock "AI" summary (swap generate() for an LLM call) ---------- */
function generateSummary() {
  const list = active();
  const crit = list.filter((i) => i.score.value >= 60);
  const blocked = [...new Set(list.filter((i) => i.blockedPerson).map((i) => firstName(i.blockedPerson)))];
  const updates = enriched().filter((i) => i.type === 'update' && i.status !== 'done');
  const top = list[0];
  if (!top) return { headline: 'All clear. Nothing needs you right now.', points: ['No open priorities across Jira, GitHub, Slack and Email.'] };
  return {
    headline: `${crit.length} thing${crit.length === 1 ? '' : 's'} need you today${blocked.length ? `, and ${blocked.join(' & ')} ${blocked.length > 1 ? 'are' : 'is'} blocked` : ''}.`,
    points: [
      `Start with “${top.title}” (${top.score.why.slice(0, 2).join('; ').toLowerCase()}).`,
      blocked.length ? `Unblocking ${blocked.join(', ')} clears ${list.filter((i) => i.blockedPerson).length} open item(s).` : 'No one is blocked.',
      updates.length ? `${updates.length} update(s) landed today, such as: ${updates[0].title.replace(/^PR #\d+ /, '')}.` : 'No notable updates today.',
    ],
  };
}

/* ---------- views ---------- */
function srcBadge(s) { return `<span class="src ${s}" title="${SRC_NAME[s]}">${SRC[s]}</span>`; }

function itemRow(it, q = '') {
  const hl = (t) => (q ? esc(t).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>') : esc(t));
  const lv = level(it.score.value);
  return `<div class="row ${it.status !== 'open' ? 'dim' : ''}">
    ${srcBadge(it.source)}
    <div class="body">
      <a class="title" href="#/item/${it.id}">${hl(it.title)}</a>
      <div class="meta">
        <span class="chip ${lv}">${levelLabel(it.score.value)}</span>
        ${it.status !== 'open' ? `<span class="chip ${it.status === 'done' ? 'ok' : 'info'}">${it.status === 'done' ? 'Done' : 'Snoozed'}</span>` : ''}
        ${it.blockedPerson ? `<span class="chip crit">Blocks ${esc(firstName(it.blockedPerson))}</span>` : ''}
        <span>${esc(SRC_NAME[it.source])} · ${esc(it.id)} · ${it.assignee ? esc(firstName(it.assignee)) : '<b>Unassigned</b>'}</span>
      </div>
    </div>
    <div class="score"><b>${it.score.value}</b>priority</div>
  </div>`;
}

function errorBanner() {
  return outage ? `<div class="banner" role="alert"><span><b>Jira and Slack are not responding.</b> Showing last synced data (14 min ago). Priorities may be stale.</span><button class="btn" data-action="retry">Retry sync</button></div>` : '';
}

function viewDashboard() {
  const list = active();
  const all = enriched();
  const attention = list.filter((i) => i.score.value >= 60);
  const blockedItems = list.filter((i) => i.blockedPerson);
  const happened = all.filter((i) => i.ageHours <= 8).sort((a, b) => a.ageHours - b.ageHours);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const sum = summaryState.text || (summaryState.text = generateSummary());
  const summaryHtml = summaryState.loading
    ? `<div class="skeleton" style="width:70%"></div><div class="skeleton"></div><div class="skeleton" style="width:85%"></div>`
    : `<p><b>${esc(sum.headline)}</b></p><ul class="plain">${sum.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`;

  const stats = [
    ['Top work today', Math.min(list.length, 5), 'high', '#/feed'],
    ['Needs attention', attention.length, 'crit', '#/feed'],
    ['People blocked', new Set(blockedItems.map((i) => i.blockedPerson)).size, 'crit', '#/feed'],
    ['Happened today', happened.length, 'info', '#/feed'],
  ];

  return `${errorBanner()}
  <h1>${greet}, Priya</h1>
  <p class="sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · your team of ${TEAM.length - 1}, across Jira, GitHub, Slack and Email</p>
  <section class="card summary" aria-label="AI summary">
    <div class="head"><h2 style="margin:0">Today at a glance <span class="badge-ai">AI summary</span></h2>
      <button class="btn" data-action="regen" ${summaryState.loading ? 'disabled' : ''}>↻ Regenerate</button></div>
    ${summaryHtml}
  </section>
  <section class="grid stats">${stats.map(([l, n, c, h]) => `<a class="card stat ${c}" href="${h}"><div class="n">${n}</div><div class="l">${l}</div></a>`).join('')}</section>
  <div class="grid cols">
    <section class="card"><h2>Top priorities</h2>
      ${list.length ? list.slice(0, 5).map((i) => itemRow(i)).join('') : emptyInline('You are all caught up', 'Nothing needs your attention.')}
      <div class="actions"><a class="btn" href="#/feed">View full priority feed →</a></div>
    </section>
    <div class="grid">
      <section class="card"><h2>Who is blocked</h2>
        ${blockedItems.length ? `<ul class="plain">${blockedItems.map((i) => `<li><b>${esc(firstName(i.blockedPerson))}</b> is waiting on ${esc(i.assignee ? firstName(i.assignee) : 'no one')}<br><a href="#/item/${i.id}" class="sub" style="margin:0">${esc(i.title)}</a></li>`).join('')}</ul>` : '<p class="sub">No one is blocked. 🎉</p>'}
      </section>
      <section class="card"><h2>What happened today</h2>
        <ul class="plain">${happened.slice(0, 6).map((i) => `<li>${srcBadge(i.source).replace('class="src', 'style="display:inline-grid;width:22px;height:22px;font-size:9px;margin-right:6px;vertical-align:middle" class="src')}<a href="#/item/${i.id}">${esc(i.title)}</a> <span class="sub" style="margin:0">· ${fmtHours(i.ageHours)} ago</span></li>`).join('') || '<li class="sub">No activity yet.</li>'}</ul>
      </section>
    </div>
  </div>`;
}

function emptyInline(t, d) { return `<div class="state"><div class="big">✅</div><h2>${t}</h2><p>${d}</p></div>`; }

function viewFeed() {
  if (outage && feedFilter === 'error') feedFilter = 'active';
  const all = enriched().sort((a, b) => b.score.value - a.score.value);
  const counts = {
    active: all.filter((i) => i.status === 'open' && i.type !== 'update').length,
    blocked: all.filter((i) => i.status === 'open' && i.blockedPerson).length,
    unassigned: all.filter((i) => i.status === 'open' && !i.assignee && i.type !== 'update').length,
    snoozed: all.filter((i) => i.status === 'snoozed').length,
    done: all.filter((i) => i.status === 'done').length,
  };
  let items = all.filter((i) => {
    if (feedFilter === 'active') return i.status === 'open' && i.type !== 'update';
    if (feedFilter === 'blocked') return i.status === 'open' && i.blockedPerson;
    if (feedFilter === 'unassigned') return i.status === 'open' && !i.assignee && i.type !== 'update';
    return i.status === feedFilter;
  });
  if (sourceFilter !== 'all') items = items.filter((i) => i.source === sourceFilter);
  const pills = [['active', 'Active'], ['blocked', 'Blocked'], ['unassigned', 'Unassigned'], ['snoozed', 'Snoozed'], ['done', 'Done']];
  return `${errorBanner()}<h1>Priority Feed</h1><p class="sub">Ranked by blockers, deadlines, impact and staleness. Open an item to see why.</p>
  <div class="filters">
    ${pills.map(([k, l]) => `<button class="pill ${feedFilter === k ? 'active' : ''}" data-action="filter" data-v="${k}">${l} (${counts[k]})</button>`).join('')}
    <span style="flex:1"></span>
    <label class="sub" style="margin:0">Source <select data-action="source" aria-label="Filter by source"><option value="all">All tools</option>${Object.keys(SRC_NAME).map((s) => `<option value="${s}" ${sourceFilter === s ? 'selected' : ''}>${SRC_NAME[s]}</option>`).join('')}</select></label>
  </div>
  <section class="card">${items.length ? items.map((i) => itemRow(i)).join('') :
    emptyInline(feedFilter === 'active' ? 'You are all caught up' : 'Nothing here', feedFilter === 'active' ? 'No active priorities. Enjoy the quiet.' : 'No items match this filter.')}</section>`;
}

function viewItem(id) {
  const it = enriched().find((i) => i.id === id);
  if (!it) return `<div class="card state"><div class="big">🔍</div><h2>Item not found</h2><p>This item may have been removed or the link is wrong.</p><a class="btn primary" href="#/feed">Back to feed</a></div>`;
  const lv = level(it.score.value);
  const msgs = it.thread.map((m) => `<div class="msg"><span class="who">${esc(person(m.who)?.name ?? m.who)}</span><span class="t">${ago(m.minsAgo)}</span><div>${esc(m.text)}</div></div>`).join('');
  const isDone = it.status === 'done';
  return `${errorBanner()}<a class="crumb" href="#/feed">← Priority Feed</a>
  <div class="grid cols">
    <section class="card">
      <div style="display:flex;gap:12px;align-items:center">${srcBadge(it.source)}<div><h1 style="font-size:22px">${esc(it.title)}</h1>
      <div class="meta"><span class="chip ${lv}">${levelLabel(it.score.value)} · ${it.score.value}</span>
      ${it.status !== 'open' ? `<span class="chip ${isDone ? 'ok' : 'info'}">${isDone ? 'Done' : 'Snoozed until ' + new Date(st.snoozed[it.id]).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : ''}
      <span>${SRC_NAME[it.source]} · ${esc(it.id)}</span></div></div></div>
      <p>${esc(it.desc)}</p>
      <div class="actions">
        <label>Assign to <select data-action="assign" data-id="${it.id}" aria-label="Assign to">
          <option value="">Unassigned</option>${TEAM.map((t) => `<option value="${t.id}" ${it.assignee === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <button class="btn primary" data-action="done" data-id="${it.id}">${isDone ? '↩ Reopen' : '✓ Mark done'}</button>
        <label>Snooze <select data-action="snooze" data-id="${it.id}" aria-label="Snooze">
          <option value="">${it.status === 'snoozed' ? 'Change…' : 'Choose…'}</option><option value="1h">1 hour</option><option value="tomorrow">Until tomorrow 9am</option><option value="week">Next week</option>${it.status === 'snoozed' ? '<option value="cancel">Wake now</option>' : ''}</select></label>
      </div>
      <h2 style="margin-top:28px">Recent activity</h2>
      <div class="thread">${msgs || '<p class="sub">No activity recorded yet.</p>'}</div>
    </section>
    <div class="grid">
      <section class="card"><h2>Why it is ranked here</h2>
        <ul class="plain why">${it.score.why.length ? it.score.why.map((w) => `<li>${esc(w)}</li>`).join('') : '<li>Routine item. No urgency signals.</li>'}</ul></section>
      <section class="card"><h2>Details</h2><ul class="plain">
        <li><span class="sub">Owner</span><br>${it.assignee ? esc(person(it.assignee).name) : '<b>Unassigned</b>'}</li>
        ${it.blockedPerson ? `<li><span class="sub">Blocking</span><br>${esc(person(it.blockedPerson).name)}</li>` : ''}
        <li><span class="sub">Due</span><br>${it.dueInHours === null ? 'No deadline' : it.dueInHours < 0 ? `Overdue by ${fmtHours(-it.dueInHours)}` : `In ${fmtHours(it.dueInHours)}`}</li>
        <li><span class="sub">Last movement</span><br>${fmtHours(it.ageHours)} ago</li></ul></section>
    </div>
  </div>`;
}

function viewSearch(q) {
  const term = q.trim().toLowerCase();
  if (!term) return `<h1>Search</h1><div class="card state"><div class="big">🔎</div><h2>Search your team's work</h2><p>Try “checkout”, “Arjun”, “github” or “blocked”.</p></div>`;
  const hits = enriched().filter((i) => {
    const hay = [i.title, i.desc, i.id, SRC_NAME[i.source], person(i.assignee)?.name ?? 'unassigned', i.blockedPerson ? 'blocked ' + person(i.blockedPerson).name : '', i.type].join(' ').toLowerCase();
    return term.split(/\s+/).every((w) => hay.includes(w));
  }).sort((a, b) => b.score.value - a.score.value);
  return `${errorBanner()}<h1>Search</h1><p class="sub">${hits.length} result${hits.length === 1 ? '' : 's'} for “${esc(q)}”</p>
  <section class="card">${hits.length ? hits.map((i) => itemRow(i, q.trim())).join('') :
    `<div class="state"><div class="big">🫥</div><h2>No results for “${esc(q)}”</h2><p>Check the spelling, or search by person, tool or ticket ID.</p><a class="btn" href="#/feed">Browse the priority feed</a></div>`}</section>`;
}

/* ---------- router ---------- */
function render() {
  const h = location.hash || '#/';
  const app = $('#app');
  let html, nav = '';
  if (h.startsWith('#/item/')) { html = viewItem(decodeURIComponent(h.slice(7))); nav = 'feed'; }
  else if (h.startsWith('#/search')) { const q = decodeURIComponent((h.split('?q=')[1] || '')); html = viewSearch(q); $('#search-input').value = q; }
  else if (h.startsWith('#/feed')) { html = viewFeed(); nav = 'feed'; }
  else { html = viewDashboard(); nav = 'dashboard'; }
  app.innerHTML = html;
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
  $('#sim-error').classList.toggle('on', outage);
  $('#sim-error').textContent = outage ? 'Outage ON (click to clear)' : 'Simulate outage';
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- actions ---------- */
let toastTimer;
function toast(msg, undo) {
  const t = $('#toast'); t.hidden = false;
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-action="undo">Undo</button>' : ''}`;
  t._undo = undo; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
}
function mutate(msg, fn) {
  const snap = JSON.stringify(st); fn(); save(); summaryState.text = null; render();
  toast(msg, () => { st = JSON.parse(snap); save(); summaryState.text = null; render(); });
}
const SNOOZE = {
  '1h': () => [Date.now() + 3600e3, '1 hour'],
  tomorrow: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return [d.getTime(), 'tomorrow 9am']; },
  week: () => [Date.now() + 7 * 864e5, 'next week'],
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]'); if (!el || el.tagName === 'SELECT') return;
  const a = el.dataset.action, id = el.dataset.id;
  if (a === 'filter') { feedFilter = el.dataset.v; render(); }
  else if (a === 'done') mutate(st.done[id] ? `Reopened ${id}` : `Marked ${id} done`, () => { st.done[id] ? delete st.done[id] : (st.done[id] = true); });
  else if (a === 'undo') { const t = $('#toast'); t._undo?.(); t.hidden = true; }
  else if (a === 'regen') regenerate();
  else if (a === 'retry') { outage = false; sessionStorage.removeItem('workradar:outage'); render(); toast('Synced. Everything is up to date.'); }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('select[data-action]'); if (!el) return;
  const a = el.dataset.action, id = el.dataset.id;
  if (a === 'source') { sourceFilter = el.value; render(); }
  else if (a === 'assign') mutate(`Assigned ${id} to ${el.value ? firstName(el.value) : 'no one'}`, () => { st.assigned[id] = el.value || null; });
  else if (a === 'snooze' && el.value) {
    if (el.value === 'cancel') return mutate(`Woke ${id}`, () => { delete st.snoozed[id]; });
    const [ts, label] = SNOOZE[el.value](); mutate(`Snoozed ${id} until ${label}`, () => { st.snoozed[id] = ts; });
  }
});
function regenerate() {
  summaryState.loading = true; render();
  setTimeout(() => {
    summaryState.loading = false;
    if (outage) { summaryState.text = summaryState.text || generateSummary(); render(); toast('Could not refresh. Showing the last summary.'); }
    else { summaryState.text = generateSummary(); render(); }
  }, 900);
}
$('#search-form').addEventListener('submit', (e) => { e.preventDefault(); location.hash = `#/search?q=${encodeURIComponent($('#search-input').value)}`; });
$('#sim-error').addEventListener('click', () => {
  outage = !outage; outage ? sessionStorage.setItem('workradar:outage', '1') : sessionStorage.removeItem('workradar:outage'); render();
});
// Reset demo data: press "r" with Shift+Alt
document.addEventListener('keydown', (e) => { if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'r') { st = { done: {}, snoozed: {}, assigned: {} }; save(); render(); toast('Demo data reset'); } });

render();
