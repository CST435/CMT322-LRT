/* FuturePenang prototype: core (router, top bar, menu, maps, shared helpers) and public pages.
   Account pages for each role are in pages-account.js. */

const S = { role: 'guest', user: null, notifications: [], maps: [], watchId: null, loginNext: null, report: null, menuOpen: false };

/* ---------- Small helpers ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fmtDate(iso, long) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${(long ? MONTHS_LONG : MONTHS)[m - 1]} ${y}`;
}
function fmtTime(iso) {
  if (!iso) return '-';
  const [h, mi] = iso.slice(11, 16).split(':').map(Number);
  return `${h % 12 || 12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
function fmtDateTime(iso) { return `${fmtDate(iso)}, ${fmtTime(iso)}`; }
function fmtRange(a, b) { return `${fmtDate(a)} to ${fmtDate(b)}`; }
function isoToday() { return new Date().toISOString().slice(0, 10); }
function nowStamp() { return new Date().toISOString().slice(0, 16); }

function user() { return S.user; }
function loggedIn() { return S.role !== 'guest'; }
function initials(name) {
  return name.split(/\s+/).filter(w => !/^(bin|binti|a\/l|a\/p)$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}
function areaName(id) { return (AREAS.find(a => a.id === id) || {}).name || id; }
function station(id) { return STATIONS.find(s => s.id === id); }
function stationName(id) { const s = station(id); return s ? `${s.name} station` : ''; }
function bizById(id) { return BUSINESSES.find(b => b.id === id); }
function noticeById(id) { return ANNOUNCEMENTS.find(n => n.id === id); }
function unreadCount() { return (S.notifications || []).filter(n => !n.is_read).length; }
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

/* ---------- Icons (simple line icons) ---------- */
const ICONS = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M6 6l12 12M18 6L6 18',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  store: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01',
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  pin: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  building: 'M4 21V5l8-2v18M12 8h8v13M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01M2 21h20',
  truck: 'M2 6h11v10H2zM13 10h4l3 3v3h-7M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  megaphone: 'M3 10v4h3l7 4V6l-7 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
  chat: 'M4 5h16v11H9l-5 4z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  usercheck: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 11l2 2 4-4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  bell: 'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  login: 'M14 4h5v16h-5M10 8l4 4-4 4M14 12H4',
  closure: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 12h10',
  detour: 'M5 20v-9a4 4 0 0 1 4-4h9M15 4l3 3-3 3',
  walk: 'M13 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM10 21l2-6-2.5-3 1-5 3.5 3 3 1.5M9.5 12L7 14.5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
  tick: 'M5 12l5 5 9-10',
  warn: 'M12 3l10 18H2zM12 10v5M12 18v.01',
  stop: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5',
  phone: 'M5 3h4l2 5-3 2a11 11 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  locate: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  clip: 'M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7',
  camera: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  train: 'M6 3h12v12H6zM6 9h12M9 19l-2 2M15 19l2 2M9 12.5v.01M15 12.5v.01M8 15l-1 4h10l-1-4',
  parking: 'M4 4h16v16H4zM10 17V7h3a3 3 0 0 1 0 6h-3',
  route: 'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 16V9a3 3 0 0 1 3-3h3M18 8v7a3 3 0 0 1-3 3h-3',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  hourglass: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9'
};
function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ICONS[name] || ''}"/></svg>`;
}

/* ---------- Status helpers (text + icon + colour) ---------- */
const BIZ_STATUS = {
  open: { label: 'Open', tone: 'green', icon: 'check' },
  limited: { label: 'Limited Access', tone: 'amber', icon: 'warn' },
  closed: { label: 'Temporarily Closed', tone: 'red', icon: 'stop' }
};
const REPORT_STATUS = {
  received: { label: 'Received', tone: 'blue', icon: 'inbox' },
  review: { label: 'Under review', tone: 'amber', icon: 'clock' },
  resolved: { label: 'Closed', tone: 'green', icon: 'check' }
};
const REQ_STATUS = {
  pending: { label: 'Pending review', tone: 'amber', icon: 'clock' },
  approved: { label: 'Approved', tone: 'green', icon: 'check' },
  rejected: { label: 'Rejected', tone: 'red', icon: 'stop' }
};
function badge(s) { return `<span class="badge tone-${s.tone}">${icon(s.icon)}${esc(s.label)}</span>`; }
function typeBadge(type) { const t = NOTICE_TYPES[type]; return badge({ tone: t.tone, icon: t.icon, label: t.label }); }
function timing(n) { if (n.status === 'outdated' || n.end < isoToday()) return 'ended'; if (n.start > isoToday()) return 'soon'; return 'now'; }
function timingBadge(n) {
  const t = timing(n);
  if (t === 'now') return badge({ tone: 'dark', icon: 'clock', label: 'In effect now' });
  if (t === 'soon') return badge({ tone: 'blue', icon: 'calendar', label: `Starts ${fmtDate(n.start)}` });
  return badge({ tone: 'grey', icon: 'check', label: 'Ended' });
}
function activeNotices() {
  return ANNOUNCEMENTS.filter(n => n.status === 'published' && n.end >= isoToday())
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}
function noticeNumbers() { const m = {}; activeNotices().forEach((n, i) => { m[n.id] = i + 1; }); return m; }

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = icon('tick') + `<span>${esc(msg)}</span>`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
}

/* ---------- Page building blocks ---------- */
function head({ crumbs = [], title, desc = '', keep = false, action = '' }) {
  if (!keep) desc = '';
  const items = [['Home', '#/'], ...crumbs];
  const ol = items.map(([label, href], i) => i === items.length - 1
    ? `<li aria-current="page">${esc(label)}</li>`
    : `<li><a href="${href}">${esc(label)}</a></li>`).join('');
  return `<div class="page-head"><div class="wrap">
    <div><nav class="crumbs" aria-label="Breadcrumb"><ol>${ol}</ol></nav>
    <h1 tabindex="-1">${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
    ${action}</div></div>`;
}
function body(inner) { return `<div class="page-body"><div class="wrap">${inner}</div></div>`; }
function req(on) { return on ? '' : ''; }
function inputField({ id, label, type = 'text', required = false, hint = '', value = '', attrs = '' }) {
  return `<div class="field"><label for="${id}">${esc(label)}${req(required)}</label>
    ${hint ? `<span class="hint" id="${id}-hint">${esc(hint)}</span>` : ''}
    <input type="${type}" id="${id}" name="${id}" value="${esc(value)}" ${hint ? `aria-describedby="${id}-hint"` : ''} ${attrs}></div>`;
}
function selectField({ id, label, options, required = false, value = '', hint = '', placeholder = 'Choose one' }) {
  const opts = options.map(o => Array.isArray(o) ? o : [o, o]);
  return `<div class="field"><label for="${id}">${esc(label)}${req(required)}</label>
    ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}
    <select id="${id}" name="${id}">${placeholder !== null ? `<option value="">${esc(placeholder)}</option>` : ''}
    ${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
}
function textareaField({ id, label, required = false, hint = '', value = '', rows = 5 }) {
  return `<div class="field"><label for="${id}">${esc(label)}${req(required)}</label>
    ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}
    <textarea id="${id}" name="${id}" rows="${rows}">${esc(value)}</textarea></div>`;
}
function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

function showErrors(form, errors) {
  $$('.error-msg', form).forEach(e => e.remove());
  $$('[aria-invalid]', form).forEach(e => { e.removeAttribute('aria-invalid'); });
  const old = $('.error-summary', form); if (old) old.remove();
  if (!errors.length) return true;
  errors.forEach(({ id, msg }) => {
    const el = form.querySelector('#' + id);
    if (!el) return;
    const wrap = el.closest('.field, fieldset') || el.parentElement;
    el.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'error-msg'; p.id = id + '-err';
    p.innerHTML = icon('warn') + `<span>${esc(msg)}</span>`;
    wrap.appendChild(p);
    el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), p.id].filter(Boolean).join(' '));
  });
  const box = document.createElement('div');
  box.className = 'error-summary'; box.setAttribute('role', 'alert'); box.tabIndex = -1;
  box.innerHTML = `<h2>${errors.length === 1 ? 'There is a problem' : `There are ${errors.length} problems`}</h2>
    <ul>${errors.map(e => `<li><button type="button" class="link-btn" data-focus="${e.id}">${esc(e.msg)}</button></li>`).join('')}</ul>`;
  form.prepend(box);
  box.focus();
  $$('[data-focus]', box).forEach(b => b.addEventListener('click', () => { const t = form.querySelector('#' + b.dataset.focus); if (t) t.focus(); }));
  return false;
}

/* Tells the user to log in, or that their account type cannot use the page. */
function pageNeedLogin() {
  S.loginNext = location.hash;
  return {
    title: 'Log in required',
    html: head({ crumbs: [['Log in required']], title: 'Please log in to see this page', desc: 'This page is part of your FuturePenang account.' }) +
      body(`<div class="panel" style="max-width:640px"><p>You need to be logged in to use this page. Anyone can still view the live map, announcements and business directory without an account.</p>
      <div class="btn-row"><a class="btn" href="#/login">${icon('login')}Log in</a><a class="btn btn-secondary" href="#/register">Register</a></div></div>`)
  };
}
function pageNotForRole() {
  return {
    title: 'Page not available',
    html: head({ crumbs: [['Page not available']], title: 'This page is not available for your account', desc: `You are signed in as ${ROLES[S.role]}.` }) +
      body(`<div class="panel" style="max-width:640px"><p>Use the menu to see the pages for your account, or go back to the live map.</p>
      <a class="btn" href="#/">${icon('map')}Go to the live map</a></div>`)
  };
}
function pageNotFound() {
  return {
    title: 'Page not found',
    html: head({ crumbs: [['Page not found']], title: 'Page not found', desc: 'The link may be old or typed wrongly.' }) +
      body(`<a class="btn" href="#/">${icon('map')}Go to the live map</a>`)
  };
}

/* ---------- Menus by role ---------- */
const NAV = {
  home: ['Home', '#/', 'map'],
  dashboard: ['My Dashboard', '#/dashboard', 'dashboard'],
  news: ['Road Closures & News', '#/news', 'news'],
  directory: ['Business Directory', '#/directory', 'store'],
  report: ['Report a Problem', '#/report', 'flag'],
  help: ['FAQ', '#/help', 'help'],
  'my-areas': ['My Areas', '#/my-areas', 'pin'],
  'my-reports': ['Your Tickets', '#/tickets', 'list'],
  premises: ['My Premises', '#/premises', 'building'],
  access: ['Access Requests', '#/access', 'truck'],
  'account-status': ['Account Status', '#/account-status', 'hourglass'],
  manage: ['Manage Announcements', '#/manage', 'megaphone'],
  concerns: ['Concern Reports', '#/concerns', 'chat'],
  'public-notices': ['Public Notices', '#/news', 'file'],
  moderate: ['Announcements', '#/moderate', 'shield'],
  'concern-summary': ['Feedback Summary', '#/concern-summary', 'chart'],
  'business-summary': ['Business Impact Summary', '#/business-summary', 'store'],
  approvals: ['Account Approvals', '#/approvals', 'usercheck'],
  users: ['Registered Users', '#/users', 'user']
};
const MENUS = {
  guest: ['home', 'news', 'directory', 'help'],
  community: ['home', 'my-reports', 'news', 'directory', 'report'],
  business: ['home', 'premises', 'access', 'news', 'directory', 'report', 'my-reports'],
  businessPending: ['home', 'news', 'directory', 'account-status', 'help'],
  officer: ['home', 'dashboard', 'manage', 'concerns', 'access', 'public-notices'],
  admin: ['home', 'dashboard', 'moderate', 'concern-summary', 'business-summary', 'approvals', 'users']
};
function navLabel(key) {
  if (key === 'dashboard' && S.role === 'officer') return 'Dashboard';
  if (key === 'dashboard' && S.role === 'admin') return 'Dashboard';
  return NAV[key][0];
}
function isCurrent(key) {
  if (key === 'public-notices') return S.currentKey === 'news';
  return S.currentKey === key;
}

function renderChrome() {
  const open = S.menuOpen;
  $('#menu-btn').innerHTML = open ? icon('close') : icon('menu');
  $('#menu-btn').setAttribute('aria-expanded', String(open));
  $('#menu-btn').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

  const n = unreadCount();
  $('#topbar-right').innerHTML = loggedIn()
    ? `<a class="bell" href="#/notifications" aria-label="Notifications, ${n} unread">${icon('bell')}${n ? `<span class="bell-count">${n}</span>` : ''}</a>`
    : `<div class="top-auth">${S.currentKey === 'login' ? '' : '<a class="btn btn-ghost-light" href="#/login">Log in</a>'}${S.currentKey === 'register' ? '' : '<a class="btn btn-accent" href="#/register">Register</a>'}</div>`;

  const u = user();
  const top = loggedIn()
    ? `<div class="menu-section"><div class="menu-user"><span class="avatar" aria-hidden="true">${esc(initials(u.name))}</span>
        <span><strong>${esc(u.name)}</strong><span class="muted small">${esc(ROLES[S.role])}</span></span></div></div>`
    : '';
  const pages = MENUS[S.role].map(k => `<li><a class="nav-link${isCurrent(k) ? ' current' : ''}" href="${NAV[k][1]}" ${isCurrent(k) ? 'aria-current="page"' : ''}>${icon(NAV[k][2])}<span>${esc(navLabel(k))}</span></a></li>`).join('');
  const account = loggedIn() ? `<div class="menu-section"><h2>My account</h2><ul class="nav-list">
      <li><a class="nav-link${S.currentKey === 'notifications' ? ' current' : ''}" href="#/notifications">${icon('bell')}<span>Notifications</span>${n ? `<span class="count">${n}</span>` : ''}</a></li>
      <li><a class="nav-link${S.currentKey === 'profile' ? ' current' : ''}" href="#/profile">${icon('user')}<span>My Profile</span></a></li>
      <li><button type="button" class="nav-link as-button" id="logout-btn">${icon('logout')}<span>Log out</span></button></li>
    </ul></div>` : '';
  $('#menu-panel').innerHTML = `${top}<div class="menu-section"><ul class="nav-list">${pages}</ul></div>${account}
    <div class="menu-section menu-contact"><h2>Need help?</h2>
      <div>Hotline</div><a class="hotline" href="tel:1800000000">${HOTLINE}</a>
      <p class="small" style="margin:6px 0 10px">${OFFICE_HOURS}</p>
      <a href="#/help">FAQ</a></div>`;
  const lo = $('#logout-btn');
  if (lo) lo.addEventListener('click', logout);
}

function openMenu() {
  const bar = $('#topbar').getBoundingClientRect();
  document.documentElement.style.setProperty('--menu-top', Math.max(0, bar.bottom) + 'px');
  S.menuOpen = true;
  $('#menu-panel').hidden = false; $('#scrim').hidden = false;
  document.body.classList.add('menu-open');
  renderChrome();
  const first = $('#menu-panel a, #menu-panel button');
  if (first) first.focus();
}
const DESKTOP = window.matchMedia('(min-width: 1100px)');
function applyDock() {
  const docked = DESKTOP.matches;
  document.body.classList.toggle('docked', docked);
  document.documentElement.style.setProperty('--menu-top', $('#topbar').offsetHeight + 'px');
  if (docked) { S.menuOpen = false; $('#scrim').hidden = true; document.body.classList.remove('menu-open'); }
  $('#menu-panel').hidden = !(docked || S.menuOpen);
  renderChrome();
}
function closeMenu(returnFocus = true) {
  if (!S.menuOpen || document.body.classList.contains('docked')) return;
  S.menuOpen = false;
  $('#menu-panel').hidden = !document.body.classList.contains('docked'); $('#scrim').hidden = true;
  document.body.classList.remove('menu-open');
  renderChrome();
  if (returnFocus) $('#menu-btn').focus();
}
function menuKeys(e) {
  if (!S.menuOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
  if (e.key !== 'Tab') return;
  const items = [$('#menu-btn'), ...$$('#menu-panel a, #menu-panel button, #menu-panel select')];
  const i = items.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); items[items.length - 1].focus(); }
  else if (!e.shiftKey && (i === items.length - 1 || i === -1)) { e.preventDefault(); items[0].focus(); }
}

/* ---------- Sign in / out (FastAPI HttpOnly session) ---------- */
function landingFor(role) {
  if (role === 'businessPending') return '#/account-status';
  if (role === 'guest' || role === 'community' || role === 'business') return '#/';
  return '#/dashboard';
}
async function loginWithApi(email, password) {
  const data = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  S.user = mapUser(data.user);
  S.role = roleFromUser(data.user);
  await loadAllData();
  const next = S.loginNext; S.loginNext = null;
  toast(`Logged in as ${S.user.name} (${ROLES[S.role]})`);
  go(next && !/login|register/.test(next) ? next : landingFor(S.role));
}
async function logout() {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* already logged out */ }
  S.user = null;
  S.role = 'guest';
  clearUserData();
  closeMenu(false);
  try { await loadAllData(); } catch (e) { /* ignore offline */ }
  toast('You have logged out.');
  go('#/');
}

/* ---------- Maps ---------- */
const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_FALLBACK = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const MAP_CENTRE = [5.352, 100.305];

function makeMap(el, { center = MAP_CENTRE, zoom = 12 } = {}) {
  const m = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
  let errors = 0, swapped = false;
  const osm = L.tileLayer(TILE_OSM, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
  // OpenStreetMap blocks tiles for pages opened straight from a file. Fall back so the demo still shows a map.
  osm.on('tileerror', () => {
    if (swapped || ++errors < 3) return;
    swapped = true; m.removeLayer(osm);
    L.tileLayer(TILE_FALLBACK, { maxZoom: 19, attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors' }).addTo(m);
  });
  m.on('focus', () => m.scrollWheelZoom.enable());
  m.on('blur', () => m.scrollWheelZoom.disable());
  S.maps.push(m);
  setTimeout(() => { if (S.maps.includes(m)) m.invalidateSize(); }, 60);
  return m;
}
function drawLine(m) {
  const pts = ids => ids.map(id => { const s = station(id); return [s.lat, s.lng]; });
  L.polyline(pts(LINE_MAIN), { color: '#1F2A37', weight: 6, opacity: .85, interactive: false }).addTo(m);
  L.polyline(pts(LINE_BRANCH), { color: '#1F2A37', weight: 6, opacity: .85, interactive: false }).addTo(m);
  STATIONS.forEach(s => L.circleMarker([s.lat, s.lng], { radius: 7, color: '#1F2A37', weight: 3, fillColor: '#fff', fillOpacity: 1 })
    .bindTooltip(`${s.name} station`).addTo(m));
}
function numIcon(n, type, selected) {
  const size = selected ? 42 : 32;
  return L.divIcon({ className: '', html: `<div class="fp-marker t-${type}${selected ? ' is-selected' : ''}" style="margin:0">${n}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
}
function bizIcon(status) {
  const tone = { open: '#17663A', limited: '#7F4C00', closed: '#A11F1B' }[status];
  return L.divIcon({ className: '', html: `<div class="fp-marker" style="background:${tone};border-radius:50%;width:22px;height:22px"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}
function pointIcon() {
  return L.divIcon({ className: '', html: '<div class="closure-pin" style="background:#1F2A37"></div>', iconSize: [26, 26], iconAnchor: [13, 30] });
}
function mapKey({ notices = true, biz = false, tools = false, pins = false } = {}) {
  const parts = ['<strong>Map key</strong>'];
  if (notices) Object.entries(NOTICE_TYPES).forEach(([k, t]) => parts.push(`<span><i class="key-swatch t-${k}"></i>${t.label}</span>`));
  if (biz) Object.entries(BIZ_STATUS).forEach(([k, s]) => parts.push(`<span>${badge(s)}</span>`));
  parts.push('<span><i class="key-line"></i>Mutiara Line</span>', '<span><i class="key-station"></i>Station</span>');
  if (tools) parts.push('<span><i class="key-me"></i>You are here</span>');
  if (tools && pins) parts.push('<span><i class="key-pin"></i>Road closure pin</span>');
  return `<div class="map-key" aria-label="Map key">${parts.join('')}</div>`;
}
function cleanupMaps() {
  S.maps.forEach(m => m.remove());
  S.maps = [];
  if (S.watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(S.watchId);
  S.watchId = null;
}

/* The original "Find me" map tools: show my location + mark a road closure (saved on this device). */
const PIN_STORE = 'penang-road-closures';
function canReport() { return S.role === 'community' || S.role === 'business'; }
function canMarkClosures() { return S.role === 'officer' || S.role === 'admin'; }
function attachMapTools(m, root) {
  const locBtn = $('[data-tool=locate]', root);
  const pinBtn = $('[data-tool=closure]', root);
  const msg = $('.map-msg', root);
  const coords = $('.coords', root);
  const defaultMsg = msg.textContent;
  const meIcon = L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
  const pinIcon = L.divIcon({ className: '', html: '<div class="closure-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 30], tooltipAnchor: [0, -30], popupAnchor: [0, -30] });
  const inPenang = (lat, lng) => lat > 5.1 && lat < 5.6 && lng > 100.15 && lng < 100.55;
  let me, ring, firstFix = true, placing = false, pins = [];

  locBtn.addEventListener('click', () => {
    if (!navigator.geolocation) { msg.textContent = 'This browser cannot share your location.'; return; }
    locBtn.disabled = true;
    locBtn.lastChild.textContent = 'Finding you...';
    S.watchId = navigator.geolocation.watchPosition(pos => {
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      if (!me) {
        me = L.marker([lat, lng], { icon: meIcon, keyboard: false }).addTo(m).bindTooltip('You are here');
        ring = L.circle([lat, lng], { radius: accuracy, color: '#1D5C96', weight: 1, fillOpacity: .08 }).addTo(m);
      } else { me.setLatLng([lat, lng]); ring.setLatLng([lat, lng]).setRadius(accuracy); }
      if (firstFix) { m.setView([lat, lng], inPenang(lat, lng) ? 15 : 11); firstFix = false; }
      msg.textContent = inPenang(lat, lng) ? 'The blue dot shows where you are. Check the numbered notices around you.' : 'You are outside Penang. Zoom out to see the Mutiara Line.';
      coords.hidden = false;
      coords.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)} (accurate to about ${Math.round(accuracy)} m)`;
      locBtn.disabled = false;
      locBtn.lastChild.textContent = 'Show my location';
    }, err => {
      locBtn.disabled = false;
      locBtn.lastChild.textContent = 'Try again';
      msg.textContent = err.code === 1
        ? 'Location is turned off for this page. Allow it in your browser settings, then try again.'
        : 'We could not get your location. Check that location services are on, then try again.';
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  });

  function save() { try { localStorage.setItem(PIN_STORE, JSON.stringify(pins.map(p => p.entry))); } catch (e) { /* storage blocked */ } }
  function addPin(lat, lng, label) {
    const entry = { lat, lng, label };
    const mk = L.marker([lat, lng], { icon: pinIcon }).addTo(m)
      .bindTooltip(esc(label), { permanent: true, direction: 'top', className: 'closure-label' });
    const box = document.createElement('div');
    box.innerHTML = `<strong>${esc(label)}</strong><br><span class="small muted">Marked by a project officer.</span><br>`;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn btn-secondary btn-sm'; del.style.marginTop = '8px'; del.textContent = 'Remove pin';
    del.addEventListener('click', () => { m.removeLayer(mk); pins = pins.filter(p => p.entry !== entry); save(); });
    if (canMarkClosures()) box.appendChild(del);
    mk.bindPopup(box);
    pins.push({ entry, mk });
  }
  try { JSON.parse(localStorage.getItem(PIN_STORE) || '[]').forEach(p => addPin(p.lat, p.lng, p.label)); } catch (e) { /* storage blocked */ }

  if (pinBtn) pinBtn.addEventListener('click', () => {
    placing = !placing;
    pinBtn.classList.toggle('active', placing);
    pinBtn.setAttribute('aria-pressed', String(placing));
    m.getContainer().classList.toggle('placing', placing);
    pinBtn.lastChild.textContent = placing ? 'Done marking' : 'Mark road closure';
    msg.textContent = placing ? 'Click the road on the map where it is closed, then give the pin a label.' : defaultMsg;
  });
  m.on('click', e => {
    if (!placing) return;
    const form = document.createElement('form');
    form.className = 'pin-form';
    form.innerHTML = `<label for="pin-label">Label for this pin</label><input type="text" id="pin-label" value="Road closed" maxlength="40">
      <div class="btn-row"><button class="btn btn-sm" type="submit">Save pin</button><button class="btn btn-secondary btn-sm" type="button" data-x>Cancel</button></div>`;
    const pop = L.popup().setLatLng(e.latlng).setContent(form).openOn(m);
    setTimeout(() => { const i = $('#pin-label'); if (i) { i.focus(); i.select(); } }, 30);
    form.addEventListener('submit', ev => { ev.preventDefault(); addPin(e.latlng.lat, e.latlng.lng, $('#pin-label', form).value.trim() || 'Road closed'); save(); m.closePopup(pop); });
    $('[data-x]', form).addEventListener('click', () => m.closePopup(pop));
  });
}

/* ---------- Router ---------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
const ALL = null;
const LOGGED = ['community', 'business', 'businessPending', 'officer', 'admin'];
function resolve(parts) {
  const [a, b, c] = parts;
  switch (a) {
    case undefined: case 'home': return { key: 'home', page: pageHome };
    case 'login': return { key: 'login', page: pageLogin };
    case 'register': return { key: 'register', page: pageRegister };
    case 'forgot': return { key: 'forgot', page: pageForgot };
    case 'news': return { key: 'news', page: pageNews };
    case 'notice': return { key: 'news', page: () => pageNotice(b) };
    case 'directory': return { key: 'directory', page: pageDirectory };
    case 'business': return { key: 'directory', page: () => pageBusiness(b) };
    case 'help': return { key: 'help', page: pageHelp };
    case 'privacy': return { key: 'privacy', page: pagePrivacy };
    case 'accessibility': return { key: 'accessibility', page: pageAccessibility };
    case 'report': return { key: 'report', page: pageReport, roles: ['community', 'business'] };
    case 'dashboard': if (S.role === 'community' || S.role === 'business') return { key: 'home', page: pageHome };
      return { key: 'dashboard', page: pageDashboard, roles: ['community', 'business', 'officer', 'admin'] };
    case 'profile': return { key: 'profile', page: pageProfile, roles: LOGGED };
    case 'notifications': return { key: 'notifications', page: pageNotifications, roles: LOGGED };
    case 'my-areas': return { key: 'my-areas', page: pageMyAreas, roles: ['community', 'business'] };
    case 'tickets': case 'my-reports': return { key: 'my-reports', page: pageMyReports, roles: ['community', 'business'] };
    case 'premises':
      if (!b) return { key: 'premises', page: pagePremises, roles: ['business'] };
      if (b === 'new') return { key: 'premises', page: () => pagePremisesEdit(null), roles: ['business'] };
      return { key: 'premises', page: () => pagePremisesEdit(b), roles: ['business'] };
    case 'access':
      if (!b) return { key: 'access', page: pageAccess, roles: ['business', 'officer'] };
      if (b === 'new') return { key: 'access', page: pageAccessNew, roles: ['business'] };
      return { key: 'access', page: () => pageAccessReview(b), roles: ['officer'] };
    case 'account-status': return { key: 'account-status', page: pageAccountStatus, roles: ['businessPending'] };
    case 'manage':
      if (!b) return { key: 'manage', page: pageManage, roles: ['officer'] };
      if (b === 'new') return { key: 'manage', page: () => pageManageEdit(null), roles: ['officer'] };
      return { key: 'manage', page: () => pageManageEdit(b), roles: ['officer'] };
    case 'concerns': return { key: 'concerns', page: pageConcerns, roles: ['officer'] };
    case 'moderate': return { key: 'moderate', page: pageModerate, roles: ['admin'] };
    case 'concern-summary': return { key: 'concern-summary', page: pageConcernSummary, roles: ['admin'] };
    case 'business-summary': return { key: 'business-summary', page: pageBusinessSummary, roles: ['admin'] };
    case 'approvals': return { key: 'approvals', page: pageApprovals, roles: ['admin'] };
    case 'users': return { key: 'users', page: pageUsers, roles: ['admin'] };
    default: return { key: '', page: pageNotFound };
  }
}
function allowed(r) { return !r.roles || r.roles.includes(S.role); }

/* What to check for new data each time a page is opened. */
const PAGE_DATA = {
  'dashboard': [loadConcerns, loadBusinesses, loadAccessRequests, loadPendingAccounts],
  'my-reports': [loadConcerns],
  'concerns': [loadConcerns],
  'concern-summary': [loadConcerns],
  'directory': [loadBusinesses],
  'premises': [loadBusinesses],
  'access': [loadAccessRequests],
  'business-summary': [loadBusinesses, loadAccessRequests]
};
async function refreshData(key) {
  const hash = location.hash;
  try {
    const changed = await Promise.all(PAGE_DATA[key].map(load => load()));
    // Do not redraw a page with a form: the user may already be typing in it
    if (changed.includes(true) && location.hash === hash && !$('#main form')) render();
  } catch (err) { toast(err.message); }
}

function render() {
  closeMenu(false);
  cleanupMaps();
  const { parts, q } = parseHash();
  S.q = q;
  let r = resolve(parts);
  let p;
  if (!allowed(r)) p = S.role === 'guest' ? pageNeedLogin() : pageNotForRole();
  else p = r.page(q);
  S.currentKey = r.key;
  document.title = `${p.title} | FuturePenang`;
  $('#main').innerHTML = p.html;
  renderChrome();
  window.scrollTo(0, 0);
  if (p.after) p.after();
  const h1 = $('#main h1');
  if (h1 && S.rendered) h1.focus({ preventScroll: true });
  S.rendered = true;
  if (PAGE_DATA[r.key] && allowed(r)) refreshData(r.key);
}

async function start() {
  $('#footer-hotline').textContent = HOTLINE;
  $('#footer-hours').textContent = OFFICE_HOURS;
  $('#footer-address').innerHTML = esc(OFFICE_ADDRESS).replace('FuturePenang, ', 'FuturePenang,<br>');
  $('#foot-sub').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#foot-email'), err = $('#foot-err'), v = inp.value.trim();
    if (!validEmail(v)) {
      err.textContent = v ? 'Enter an email address in the correct format, like name@example.com' : 'Enter your email address';
      err.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return;
    }
    err.hidden = true; inp.removeAttribute('aria-invalid'); inp.value = '';
    toast(`Thank you. The weekly summary will be sent to ${v}.`);
  });
  $('#menu-btn').addEventListener('click', () => (S.menuOpen ? closeMenu() : openMenu()));
  $('#scrim').addEventListener('click', () => closeMenu());
  $('#menu-panel').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(false); });
  document.addEventListener('keydown', menuKeys);
  window.addEventListener('hashchange', render);
  DESKTOP.addEventListener('change', applyDock);
  window.addEventListener('resize', () => { if (S.menuOpen) document.documentElement.style.setProperty('--menu-top', Math.max(0, $('#topbar').getBoundingClientRect().bottom) + 'px'); });
  try {
    await loadSession();
    await loadAllData();
  } catch (e) {
    toast('Could not reach the backend API. Make sure FastAPI is running on port 8000.');
  }
  render();
  applyDock();
}
document.addEventListener('DOMContentLoaded', start);

/* =====================================================================
   PUBLIC PAGES
   ===================================================================== */

function noticeResult(n, num) {
  const t = NOTICE_TYPES[n.type];
  return `<li class="result">
    <span class="type-icon t-${n.type}">${icon(t.icon)}</span>
    <div><h3><a href="#/notice/${n.id}">${num ? `${num}. ` : ''}${esc(n.title)}</a></h3>
      <p class="meta">${esc(n.location)} &middot; ${esc(areaName(n.area))}</p>
      <div class="badges">${typeBadge(n.type)}${timingBadge(n)}</div>
      <p><strong>${esc(fmtRange(n.start, n.end))}</strong> &middot; ${esc(n.hours)}</p>
      <p class="note-line">${icon('warn')}<span><strong>Notes:</strong> ${esc(n.summary)}</span></p></div>
    <a class="btn btn-secondary btn-sm" href="#/notice/${n.id}">Read notice</a></li>`;
}
function bizPhoto(b, cls = '') { return b.photo ? `<img class="biz-photo ${cls}" src="${esc(b.photo)}" alt="Shopfront of ${esc(b.name)}" loading="lazy">` : ''; }
function bizNote(b) { return (b.note || '').replace(/^\s*Open as usual\.?\s*/i, ''); }
function photoCredit(b) {
  const c = PHOTO_CREDITS[(b.photo.match(/^images\/premises\/(\w+)\.jpg$/) || [])[1]];
  if (!c) return '';
  return `<figcaption class="photo-credit">Photo: ${esc(c.author)}, <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.license)}, via Wikimedia Commons</a>. Representative photo of this type of shop.</figcaption>`;
}
function bizRow(b) {
  return `<li class="biz-row">${b.photo ? `<img src="${esc(b.photo)}" alt="" loading="lazy">` : '<span class="biz-row-ph"></span>'}
    <div class="grow"><h3><a href="#/business/${b.id}">${esc(b.name)}</a></h3>
      <p class="meta">${esc(b.category)} &middot; ${esc(areaName(b.area))}</p>${bizNote(b) ? `<p class="note">${esc(bizNote(b))}</p>` : ''}</div>
    <div class="biz-row-side">${badge(BIZ_STATUS[b.status])}<a class="btn btn-secondary btn-sm" href="#/business/${b.id}">View details</a></div></li>`;
}
function bizCard(b) {
  return `<article class="card biz-card">
    ${bizPhoto(b)}
    <div>${badge(BIZ_STATUS[b.status])}</div>
    <h3><a href="#/business/${b.id}">${esc(b.name)}</a></h3>
    <div class="meta">${esc(b.category)} &middot; ${esc(areaName(b.area))}</div>
    ${bizNote(b) ? `<p class="note">${esc(bizNote(b))}</p>` : ''}
    <div class="card-foot"><a href="#/business/${b.id}">How to get there ${icon('arrow')}</a></div></article>`;
}

/* ---------- Home (live map) ---------- */
function pageHome() {
  const list = activeNotices();
  const last = ANNOUNCEMENTS.filter(n => n.status === 'published' || n.status === 'outdated').map(n => n.updated).filter(Boolean).sort().pop();
  const count = t => list.filter(n => t === 'all' || n.type === t).length;
  const filters = [['all', 'All notices'], ['closure', 'Road closures'], ['detour', 'Detours'], ['walkway', 'Walkway changes'], ['schedule', 'Work schedules']];
  const items = list.map((n, i) => `<li id="ni-${n.id}" data-type="${n.type}">
      <button type="button" class="notice-item" data-id="${n.id}" aria-expanded="false" aria-controls="nm-${n.id}">
        <span class="num-chip t-${n.type}" aria-hidden="true">${i + 1}</span>
        <span><strong><span class="sr-only">Notice ${i + 1}: </span>${esc(n.title)}</strong>
        <span class="loc">${esc(n.location)}</span>
        <span class="badges">${typeBadge(n.type)}${timingBadge(n)}</span></span>
      </button>
      <div class="notice-more" id="nm-${n.id}" hidden>
        <dl class="dl">
          <dt>Type</dt><dd>${esc(NOTICE_TYPES[n.type].label)}</dd>
          <dt>Dates</dt><dd>${esc(fmtRange(n.start, n.end))}</dd>
          <dt>Working hours</dt><dd>${esc(n.hours)}</dd>
          <dt>Alternative route</dt><dd>${esc(n.altRoute)}</dd>
        </dl>
        <a class="btn btn-sm" href="#/notice/${n.id}">Read the full notice ${icon('arrow')}</a>
      </div></li>`).join('');

  const html = `
  <section class="home-hero"><div class="wrap">
    <h1 tabindex="-1">Announcements &amp; Notices</h1>
    <p class="hero-updated">${last ? `Updated ${esc(fmtDateTime(last))}` : 'No published notices yet'}</p>
  </div></section>
  <div class="wrap home-main">
    <div class="filters" role="group" aria-label="Show notices">
      ${filters.map(([k, l]) => `<button type="button" class="filter-btn" data-filter="${k}" aria-pressed="${k === 'all'}">${esc(l)} <span class="n">${count(k)}</span></button>`).join('')}
    </div>
    <div class="map-layout">
      <div class="map-box" id="home-map-box">
        <div class="map-tools">
          <button type="button" class="btn btn-secondary" data-tool="locate">${icon('locate')}<span>Show my location</span></button>
          ${canMarkClosures() ? `<button type="button" class="btn btn-secondary" data-tool="closure" aria-pressed="false">${icon('pin')}<span>Mark road closure</span></button>` : ''}
          <span class="map-msg" aria-live="polite"></span>
          <span class="coords" hidden></span>
        </div>
        <div id="home-map" class="map" role="region" aria-label="Map of active notices on the Mutiara Line"></div>
        ${mapKey({ tools: true, pins: canMarkClosures() })}
      </div>
      <section class="notice-panel" aria-labelledby="ap-title">
        <header><h2 id="ap-title">Active announcements</h2><span class="small muted" id="ap-count">${list.length} notices shown</span></header>
        <ul class="notice-list" id="notice-list">${items}</ul>
        <p class="empty" id="notice-empty" hidden style="margin:16px">No notices of this type right now.</p>
      </section>
    </div>
    ${S.role === 'business' ? homeAccess() : ''}
    ${S.role === 'community' || S.role === 'business' ? homeTickets() : ''}
  </div>`;

  function after() {
    const m = makeMap('home-map');
    drawLine(m);
    const markers = {};
    let selected = null, filter = 'all';
    list.forEach((n, i) => {
      const mk = L.marker([n.lat, n.lng], { icon: numIcon(i + 1, n.type, false), title: `${i + 1}. ${n.title}`, riseOnHover: true }).addTo(m);
      mk.on('click', () => select(n.id, 'map'));
      markers[n.id] = mk;
    });
    function select(id, from) {
      selected = id;
      list.forEach((n, i) => {
        const on = n.id === id;
        markers[n.id].setIcon(numIcon(i + 1, n.type, on));
        markers[n.id].setZIndexOffset(on ? 1000 : 0);
        const li = $(`#ni-${n.id}`);
        li.classList.toggle('selected', on);
        $('.notice-item', li).setAttribute('aria-expanded', String(on));
        $('.notice-more', li).hidden = !on;
      });
      const n = noticeById(id);
      const li = $(`#ni-${id}`);
      if (from === 'list') m.setView([n.lat, n.lng], Math.max(m.getZoom(), 14));
      if (from !== 'list') {
        const listEl = $('#notice-list');
        if (getComputedStyle(listEl).overflowY !== 'visible') listEl.scrollTop = li.offsetTop - listEl.offsetTop - 8;
      }
    }
    $$('.notice-item').forEach(b => b.addEventListener('click', () => select(b.dataset.id, 'list')));
    $$('.filter-btn').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      $$('.filter-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const visible = list.filter(n => filter === 'all' || n.type === filter);
      list.forEach(n => {
        const show = visible.includes(n);
        $(`#ni-${n.id}`).hidden = !show;
        if (show) markers[n.id].addTo(m); else m.removeLayer(markers[n.id]);
      });
      $('#notice-empty').hidden = visible.length > 0;
      $('#ap-count').textContent = `${visible.length} ${visible.length === 1 ? 'notice' : 'notices'} shown`;
      $('#live').textContent = `${visible.length} notices shown`;
      if (visible.length && !visible.some(n => n.id === selected)) select(visible[0].id);
      if (visible.length) m.fitBounds(L.latLngBounds(visible.map(n => [n.lat, n.lng])).pad(0.25), { maxZoom: 14 });
    }));
    attachMapTools(m, $('#home-map-box'));
    const first = list.find(n => n.type === 'closure') || list[0];
    if (first) select(first.id);
  }
  return { title: 'Live construction map', html, after };
}

/* Community users: their own tickets, shown on the home page under the map. */
function homeTickets() {
  const list = myReports();
  const open = list.filter(r => r.status !== 'resolved').length;
  const rows = list.slice(0, 3).map(r => `<li>
      <span class="grow"><a href="#/tickets"><strong>${esc(r.type)}: ${esc(r.location)}</strong></a><br>
      <span class="small muted">${esc(r.ref)} &middot; sent ${esc(fmtDate(r.date))}</span></span>
      ${badge(REPORT_STATUS[r.status])}</li>`).join('');
  return `<section class="section home-tickets" aria-labelledby="yt-title">
    <div class="section-head"><h2 id="yt-title">Your tickets</h2>
      <span class="small muted">${open} open &middot; ${list.length} in total</span>
      <span class="btn-row" style="margin-left:auto"><a class="btn btn-secondary btn-sm" href="#/tickets">See all ${icon('arrow')}</a><a class="btn btn-sm" href="#/report">${icon('plus')}Report a problem</a></span></div>
    ${list.length ? `<ul class="task-list">${rows}</ul>` : '<p class="empty">You have no tickets yet. If something from the works is causing a problem, <a href="#/report">report it</a>.</p>'}
  </section>`;
}

/* Business owners: their access requests, shown on the home page under the map. */
function homeAccess() {
  const list = ACCESS_REQUESTS;
  const pending = list.filter(r => r.status === 'pending').length;
  const rows = list.slice(0, 3).map(r => `<li>
      <span class="grow"><a href="#/access"><strong>${esc(r.type)} for ${esc(r.bizName)}</strong></a><br>
      <span class="small muted">${esc(r.ref)} &middot; for ${esc(fmtDate(r.date))}</span></span>
      ${badge(REQ_STATUS[r.status])}</li>`).join('');
  return `<section class="section home-tickets" aria-labelledby="ar-title">
    <div class="section-head"><h2 id="ar-title">Your access requests</h2>
      <span class="small muted">${pending} pending &middot; ${list.length} in total</span>
      <span class="btn-row" style="margin-left:auto"><a class="btn btn-secondary btn-sm" href="#/access">See all ${icon('arrow')}</a><a class="btn btn-sm" href="#/access/new">${icon('plus')}New request</a></span></div>
    ${list.length ? `<ul class="task-list">${rows}</ul>` : '<p class="empty">You have no access requests yet. <a href="#/access/new">Make a request</a>.</p>'}
  </section>`;
}

/* ---------- Road Closures & News ---------- */
function pageNews(q) {
  const typeOpts = Object.entries(NOTICE_TYPES).map(([k, t]) => [k, t.plural]);
  const html = head({ crumbs: [['Road Closures & News']], title: 'Road Closures & News', desc: 'All announcements about road closures, detours, walkway changes and work schedules on the Mutiara Line.',
    action: S.role === 'officer' ? `<a class="btn" href="#/manage/new">${icon('plus')}New announcement</a>` : '' }) +
  body(`<div class="toolbar" role="search">
      ${selectField({ id: 'f-area', label: 'Area', options: AREAS.map(a => [a.id, a.name]), value: q.area || '', placeholder: 'All areas' })}
      ${selectField({ id: 'f-type', label: 'Type', options: typeOpts, value: q.type || '', placeholder: 'All types' })}
      <div class="seg" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="true">${icon('list')}List</button><button type="button" data-view="map" aria-pressed="false">${icon('map')}Map</button></div>
    </div>
    <div class="tabs" role="group" aria-label="Show notices">
      ${[['all', 'All'], ['now', 'Ongoing'], ['soon', 'Upcoming'], ['ended', 'Ended']].map(([k, l], i) => `<button type="button" class="tab" data-when="${k}" aria-pressed="${i === 0}">${l} <span class="n" id="tc-${k}"></span></button>`).join('')}
    </div>
    <p class="result-count" id="n-count" aria-live="polite"></p>
    <ul class="result-list" id="n-list"></ul>
    <div class="map-box" id="n-mapbox" hidden><div id="n-map" class="map map-md"></div>${mapKey()}</div>`);
  function after() {
    let m, layer, view = 'list', when = 'all';
    const nums = noticeNumbers();
    const okWhen = (n, w) => w === 'all' ? timing(n) !== 'ended' : timing(n) === w;
    function base() {
      const area = val('f-area'), type = val('f-type');
      return ANNOUNCEMENTS.filter(n => (n.status === 'published' || n.status === 'outdated') && (!area || n.area === area) && (!type || n.type === type));
    }
    function items() {
      return base().filter(n => okWhen(n, when)).sort((a, b) => a.start.localeCompare(b.start));
    }
    function update() {
      const all = base();
      ['all', 'now', 'soon', 'ended'].forEach(k => { $('#tc-' + k).textContent = all.filter(n => okWhen(n, k)).length; });
      const list = items();
      $('#n-count').textContent = `${list.length} ${list.length === 1 ? 'announcement' : 'announcements'} found`;
      $('#n-list').innerHTML = list.length ? list.map(n => noticeResult(n, nums[n.id])).join('') : '<li class="empty">No announcements match these filters. Try "All areas" or "All types".</li>';
      if (m) {
        layer.clearLayers();
        list.forEach(n => L.marker([n.lat, n.lng], { icon: numIcon(nums[n.id] || '&#8211;', n.type, false), title: n.title })
          .bindPopup(`<strong>${esc(n.title)}</strong><br>${esc(fmtRange(n.start, n.end))}<br><a href="#/notice/${n.id}">Read the full notice</a>`).addTo(layer));
        if (list.length) m.fitBounds(L.latLngBounds(list.map(n => [n.lat, n.lng])).pad(0.25), { maxZoom: 14 });
      }
    }
    ['f-area', 'f-type'].forEach(id => $('#' + id).addEventListener('change', update));
    $$('[data-when]').forEach(b => b.addEventListener('click', () => {
      when = b.dataset.when;
      $$('[data-when]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      update();
    }));
    $$('[data-view]').forEach(b => b.addEventListener('click', () => {
      view = b.dataset.view;
      $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('#n-list').hidden = view !== 'list';
      $('#n-mapbox').hidden = view !== 'map';
      if (view === 'map' && !m) { m = makeMap('n-map'); drawLine(m); layer = L.layerGroup().addTo(m); }
      if (m) setTimeout(() => { if (S.maps.includes(m)) m.invalidateSize(); }, 30);
      update();
    }));
    update();
  }
  return { title: 'Road Closures & News', html, after };
}

/* ---------- Announcement detail ---------- */
function pageNotice(id) {
  const n = noticeById(id);
  if (!n || n.status === 'draft' && S.role !== 'officer') return pageNotFound();
  const removed = n.status === 'removed';
  const html = head({ crumbs: [['Road Closures & News', '#/news'], [n.title]], title: n.title, desc: n.summary, keep: true }) +
  body(`${removed ? '<div class="callout danger"><strong>This announcement has been removed.</strong> It is shown here for the record only.</div>' : ''}
    ${timing(n) === 'ended' ? '<div class="callout warn"><strong>This notice has ended.</strong> The works described here are finished.</div>' : ''}
    <div class="map-box notice-map"><div id="d-map" class="map map-md" role="region" aria-label="Map of the notice location"></div></div>
    <div class="notice-body">
      <div class="badges" style="margin-bottom:16px">${typeBadge(n.type)}${timingBadge(n)}</div>
      <dl class="dl dl-icons panel" style="margin-bottom:28px">
        <dt>${icon('pin')}Location</dt><dd>${esc(n.location)}</dd>
        <dt>${icon('map')}Area</dt><dd>${esc(areaName(n.area))}</dd>
        <dt>${icon('calendar')}Dates</dt><dd>${esc(fmtDate(n.start, true))} to ${esc(fmtDate(n.end, true))}</dd>
        <dt>${icon('clock')}Working hours</dt><dd>${esc(n.hours)}</dd>
        <dt>${icon('file')}Notice number</dt><dd>${esc(n.no)}</dd>
        <dt>${icon('edit')}Last updated</dt><dd>${esc(fmtDateTime(n.updated))}</dd>
      </dl>
      <h2>What is happening</h2><p>${esc(n.details)}</p>
      <h2>Alternative route</h2><div class="callout">${icon('route')} ${esc(n.altRoute)}</div>
      <h2>Attachments</h2>
      <div id="d-atts"><p class="muted">Loading attachments...</p></div>
      ${canReport() ? `<p style="margin-top:20px"><a href="#/report">Report a problem with these works</a></p>` : ''}
    </div>`);
  function after() {
    const m = makeMap('d-map', { center: [n.lat, n.lng], zoom: 15 });
    drawLine(m);
    L.marker([n.lat, n.lng], { icon: numIcon(noticeNumbers()[n.id] || '&#8211;', n.type, true), title: n.title }).addTo(m).bindPopup(esc(n.location));
    api(`/api/announcements/${encodeURIComponent(id)}`)
      .then(data => {
        const atts = (data.attachments || []).map(f => ({
          id: f.file_id, name: f.file_name, size: f.file_size, type: f.file_type, url: f.file_url
        }));
        n.attachments = atts;
        const box = $('#d-atts');
        if (!box) return;
        box.innerHTML = atts.length
          ? `<ul class="file-list">${atts.map(f => `<li>${icon('file')}<span style="flex:1">${esc(f.name)} <span class="muted small">(${esc(f.size)})</span></span><a class="btn btn-secondary btn-sm" href="${esc(f.url)}" target="_blank" rel="noopener">${icon('download')}Download</a></li>`).join('')}</ul>`
          : '<p class="muted">No attachments for this notice.</p>';
      })
      .catch(() => {
        const box = $('#d-atts');
        if (box) box.innerHTML = '<p class="muted">No attachments for this notice.</p>';
      });
  }
  return { title: n.title, html, after };
}

/* ---------- Business directory ---------- */
function pageDirectory(q) {
  const html = head({ crumbs: [['Business Directory']], title: 'View Business Directory', desc: 'Shops and services near the works, whether they are open and how to reach them.',
    action: S.role === 'business' ? `<a class="btn" href="#/premises">${icon('building')}Update my premises</a>` : '' }) +
  body(`<div class="toolbar" role="search">
      <div class="field"><label for="f-q">Search by name or type of business</label><input type="search" id="f-q" placeholder="For example: clinic, bakery" value="${esc(q.q || '')}"></div>
      ${selectField({ id: 'f-area', label: 'Area', options: AREAS.map(a => [a.id, a.name]), value: q.area || '', placeholder: 'All areas' })}
      ${selectField({ id: 'f-status', label: 'Status', options: Object.entries(BIZ_STATUS).map(([k, s]) => [k, s.label]), placeholder: 'Any status' })}
      <div class="seg" role="group" aria-label="View"><button type="button" data-view="grid" aria-pressed="true">Grid</button><button type="button" data-view="list" aria-pressed="false">List</button><button type="button" data-view="map" aria-pressed="false">Map</button></div>
    </div>
    <p class="result-count" id="b-count" aria-live="polite"></p>
    <div class="grid g3" id="b-list"></div>
    <ul class="biz-rows" id="b-rows" hidden></ul>
    <div class="map-box" id="b-mapbox" hidden><div id="b-map" class="map map-md"></div>${mapKey({ notices: false, biz: true })}</div>`);
  function after() {
    let m, layer;
    function items() {
      const t = val('f-q').toLowerCase(), area = val('f-area'), st = val('f-station'), status = val('f-status');
      return BUSINESSES.filter(b => b.listed && (!t || (b.name + ' ' + b.category).toLowerCase().includes(t)) && (!area || b.area === area) && (!st || b.station === st) && (!status || b.status === status));
    }
    function update() {
      const list = items();
      $('#b-count').textContent = `${list.length} ${list.length === 1 ? 'business' : 'businesses'} found`;
      const none = '<p class="empty" style="grid-column:1/-1">No businesses match your search. Check the spelling or choose "All areas".</p>';
      $('#b-list').innerHTML = list.length ? list.map(bizCard).join('') : none;
      $('#b-rows').innerHTML = list.length ? list.map(bizRow).join('') : `<li>${none}</li>`;
      if (m) {
        layer.clearLayers();
        list.forEach(b => L.marker([b.lat, b.lng], { icon: bizIcon(b.status), title: b.name })
          .bindPopup(`<strong>${esc(b.name)}</strong><br>${esc(BIZ_STATUS[b.status].label)}<br><a href="#/business/${b.id}">View details</a>`).addTo(layer));
        if (list.length) m.fitBounds(L.latLngBounds(list.map(b => [b.lat, b.lng])).pad(0.25), { maxZoom: 15 });
      }
    }
    $('#f-q').addEventListener('input', update);
    ['f-area', 'f-status'].forEach(id => $('#' + id).addEventListener('change', update));
    $$('[data-view]').forEach(b => b.addEventListener('click', () => {
      const view = b.dataset.view;
      $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('#b-list').hidden = view !== 'grid';
      $('#b-rows').hidden = view !== 'list';
      $('#b-mapbox').hidden = view !== 'map';
      if (view === 'map' && !m) { m = makeMap('b-map'); drawLine(m); layer = L.layerGroup().addTo(m); }
      if (m) setTimeout(() => { if (S.maps.includes(m)) m.invalidateSize(); }, 30);
      update();
    }));
    update();
  }
  return { title: 'Business Directory', html, after };
}

function pageBusiness(id) {
  const b = bizById(id);
  if (!b) return pageNotFound();
  const near = activeNotices().filter(n => n.area === b.area);
  const st = BIZ_STATUS[b.status];
  const html = head({ crumbs: [['Business Directory', '#/directory'], [b.name]], title: b.name, desc: `${b.category} in ${areaName(b.area)}.`, keep: true,
    action: b.mine ? `<a class="btn" href="#/premises/${b.id}">${icon('edit')}Update this premises</a>` : '' }) +
  body(`<div class="two-col"><div>
      ${b.photo ? `<figure class="biz-figure">${bizPhoto(b, 'biz-photo-lg')}${photoCredit(b)}</figure>` : ''}
      <div class="callout ${b.status === 'open' ? 'success' : b.status === 'limited' ? 'warn' : 'danger'}">
        <div${bizNote(b) ? ' style="margin-bottom:6px"' : ''}>${badge(st)}</div>${esc(bizNote(b))}</div>
      <dl class="dl" style="margin-bottom:28px">
        <dt>Address</dt><dd>${esc(b.address || '-')}</dd>
        <dt>Opening hours</dt><dd>${esc(b.hours || '-')}</dd>
        <dt>Phone</dt><dd>${b.phone ? `<a href="tel:${b.phone.replace(/\D/g, '')}">${esc(b.phone)}</a>` : '-'}</dd>
      </dl>
      <h2>${icon('route')} How to get there</h2><p>${esc(b.howToGet || '-')}</p>
      <h2>${icon('parking')} Parking</h2><p>${esc(b.parking || '-')}</p>
    </div>
    <aside><div class="map-box"><div id="bz-map" class="map map-sm" role="region" aria-label="Map of the business location"></div>${mapKey({ notices: false, biz: false })}</div>
      <p style="margin-top:16px"><a class="btn btn-secondary btn-block" href="https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=18/${b.lat}/${b.lng}" target="_blank" rel="noopener">${icon('map')}Open in OpenStreetMap</a></p>
    </aside></div>`);
  function after() {
    const m = makeMap('bz-map', { center: [b.lat, b.lng], zoom: 16 });
    drawLine(m);
    near.forEach(n => L.marker([n.lat, n.lng], { icon: numIcon(noticeNumbers()[n.id], n.type, false), title: n.title }).addTo(m));
    L.marker([b.lat, b.lng], { icon: bizIcon(b.status), title: b.name, zIndexOffset: 1000 }).addTo(m).bindPopup(esc(b.name)).openPopup();
  }
  return { title: b.name, html, after };
}

/* ---------- Log in / Register / Forgot ---------- */
function pageLogin() {
  const demo = [
    ['community', 'meiling.tan@example.com'],
    ['business', 'faizal.rahman@example.com'],
    ['officer', 'nurul.huda@futurepenang.example'],
    ['admin', 'rajesh.kumar@futurepenang.example']
  ];
  const html = head({ crumbs: [['Log in']], title: 'Log in', desc: 'Log in to get alerts, follow your reports and manage your premises.' }) +
  body(`<div class="two-col"><form class="form" id="login-form" novalidate>
      ${inputField({ id: 'l-email', label: 'Email address', type: 'email', required: true, attrs: 'autocomplete="email"' })}
      <div class="field"><label for="l-pw">Password</label>
        <div class="pw-wrap"><input type="password" id="l-pw" autocomplete="current-password"><button type="button" class="btn btn-secondary" id="pw-toggle" aria-controls="l-pw" aria-pressed="false">Show password</button></div></div>
      <div class="form-actions"><button class="btn" type="submit">${icon('login')}Log in</button></div>
      <p style="margin-top:20px"><a href="#/forgot">Forgot password?</a></p>
      <p>No account yet? <a href="#/register">Register</a></p>
    </form>
    <aside class="panel"><h2>Sign in as</h2>
      <p class="small muted" style="margin:0 0 12px">Demo accounts use real API login (password: Password123!).</p>
      <div class="stack">${demo.map(([r, em]) => `<button type="button" class="btn btn-secondary btn-block" data-demo-email="${em}" style="justify-content:flex-start">${icon('user')}${esc(ROLES[r])}<span class="small muted" style="margin-left:auto;font-weight:400">${esc(USERS[r].name.split(' ')[0])}</span></button>`).join('')}</div>
    </aside></div>`);
  function after() {
    const f = $('#login-form');
    $('#pw-toggle').addEventListener('click', e => {
      const i = $('#l-pw'); const show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      e.currentTarget.textContent = show ? 'Hide password' : 'Show password';
      e.currentTarget.setAttribute('aria-pressed', String(show));
    });
    $$('[data-demo-email]').forEach(b => b.addEventListener('click', async () => {
      try { await loginWithApi(b.dataset.demoEmail, 'Password123!'); }
      catch (err) { showErrors(f, [{ id: 'l-email', msg: err.message }]); }
    }));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const email = val('l-email'), pw = $('#l-pw').value;
      const errs = [];
      if (!email) errs.push({ id: 'l-email', msg: 'Enter your email address.' });
      else if (!validEmail(email)) errs.push({ id: 'l-email', msg: 'Enter an email address in the right format, like name@example.com.' });
      if (!pw) errs.push({ id: 'l-pw', msg: 'Enter your password.' });
      if (!showErrors(f, errs)) return;
      try { await loginWithApi(email, pw); }
      catch (err) { showErrors(f, [{ id: 'l-email', msg: err.message }]); }
    });
  }
  return { title: 'Log in', html, after };
}

function pageRegister() {
  const html = head({ crumbs: [['Register']], title: 'Register for an account', desc: 'Create an account to get alerts for your area and follow your reports.' }) +
  body(`<div id="reg-area"><form class="form" id="reg-form" novalidate>
      ${inputField({ id: 'r-name', label: 'Full name', required: true, attrs: 'autocomplete="name"' })}
      ${inputField({ id: 'r-email', label: 'Email address', type: 'email', required: true, attrs: 'autocomplete="email"' })}
      ${inputField({ id: 'r-pw', label: 'Password', type: 'password', required: true, hint: 'At least 8 characters.', attrs: 'autocomplete="new-password"' })}
      ${inputField({ id: 'r-pw2', label: 'Confirm password', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
      <fieldset><legend>I am registering as</legend>
        <label class="choice choice-card"><input type="radio" name="r-role" id="r-role" value="community"><span><strong>A member of the public</strong><br><span class="muted small">Read updates and report problems.</span></span></label>
        <label class="choice choice-card"><input type="radio" name="r-role" value="business"><span><strong>A business owner</strong><br><span class="muted small">Show customers you are open. Needs approval.</span></span></label>
        <label class="choice choice-card"><input type="radio" name="r-role" value="officer"><span><strong>A project officer</strong><br><span class="muted small">Post announcements and answer reports. Needs approval.</span></span></label>
      </fieldset>
      <div id="r-biz" hidden>${inputField({ id: 'r-premises', label: 'Business premises name', required: true })}</div>
      <div id="r-off" hidden>${inputField({ id: 'r-offid', label: 'Officer ID', required: true, hint: 'For example PO-0412.' })}</div>

      <div class="form-actions"><button class="btn" type="submit">Create account</button><a class="btn btn-secondary" href="#/login">I already have an account</a></div>
    </form></div>`);
  function after() {
    $$('input[name=r-role]').forEach(r => r.addEventListener('change', () => {
      const v = $('input[name=r-role]:checked').value;
      $('#r-biz').hidden = v !== 'business'; $('#r-off').hidden = v !== 'officer';
    }));
    $('#reg-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget, role = ($('input[name=r-role]:checked') || {}).value;
      const errs = [];
      if (!val('r-name')) errs.push({ id: 'r-name', msg: 'Enter your full name.' });
      if (!val('r-email')) errs.push({ id: 'r-email', msg: 'Enter your email address.' });
      else if (!validEmail(val('r-email'))) errs.push({ id: 'r-email', msg: 'Enter an email address in the right format, like name@example.com.' });
      if ($('#r-pw').value.length < 8) errs.push({ id: 'r-pw', msg: 'Your password must be at least 8 characters.' });
      if (!$('#r-pw2').value) errs.push({ id: 'r-pw2', msg: 'Type your password again.' });
      else if ($('#r-pw2').value !== $('#r-pw').value) errs.push({ id: 'r-pw2', msg: 'The two passwords do not match.' });
      if (!role) errs.push({ id: 'r-role', msg: 'Choose what you are registering as.' });
      if (role === 'business' && !val('r-premises')) errs.push({ id: 'r-premises', msg: 'Enter the name of your business premises.' });
      if (role === 'officer' && !val('r-offid')) errs.push({ id: 'r-offid', msg: 'Enter your officer ID.' });
      if (!showErrors(f, errs)) return;
      const name = val('r-name'), email = val('r-email');
      const offId = val('r-offid').toUpperCase();
      try {
        const data = await api('/api/auth/register', {
          method: 'POST',
          body: {
            name,
            email,
            password: $('#r-pw').value,
            role: ROLE_TO_API[role],
            premises_name: role === 'business' ? val('r-premises') : null,
            officer_id: role === 'officer' ? offId : null
          }
        });
        if (role === 'community' || role === 'business') {
          S.user = mapUser(data.user);
          S.role = roleFromUser(data.user);
          await loadAllData();
          toast(data.message || 'Account created.');
          go(landingFor(S.role));
          return;
        }
        $('#reg-area').innerHTML = `<div class="callout success" tabindex="-1" id="reg-done"><strong>Registration sent for approval.</strong>
          <p style="margin:8px 0 0">Thank you, ${esc(name)}. An authority admin will check officer ID ${esc(offId)} against the staff list. We will email ${esc(email)} when your account is ready, usually within 2 working days.</p></div>
          <a class="btn" href="#/">${icon('map')}Back to the live map</a>`;
        $('#reg-done').focus();
      } catch (err) {
        showErrors(f, [{ id: 'r-email', msg: err.message }]);
      }
    });
  }
  return { title: 'Register', html, after };
}

function pageForgot() {
  const html = head({ crumbs: [['Log in', '#/login'], ['Forgot password']], title: 'Forgot your password?', desc: 'Enter your email address and we will send you a link to set a new password.' }) +
  body(`<div id="fg-area"><form class="form" id="fg-form" novalidate>
      ${inputField({ id: 'fg-email', label: 'Email address', type: 'email', required: true, attrs: 'autocomplete="email"' })}
      <div class="form-actions"><button class="btn" type="submit">${icon('mail')}Send reset link</button><a class="btn btn-secondary" href="#/login">Back to log in</a></div>
    </form></div>`);
  function after() {
    $('#fg-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget, email = val('fg-email');
      const errs = !email ? [{ id: 'fg-email', msg: 'Enter your email address.' }] : !validEmail(email) ? [{ id: 'fg-email', msg: 'Enter an email address in the right format, like name@example.com.' }] : [];
      if (!showErrors(f, errs)) return;
      try {
        const data = await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
        const devForm = data.dev_reset_token ? `<form class="form" id="rs-form" novalidate style="margin-top:20px">
          <h2>Reset password (dev mode)</h2>
          ${inputField({ id: 'fg-pw', label: 'New password', type: 'password', required: true, hint: 'At least 8 characters.', attrs: 'autocomplete="new-password"' })}
          ${inputField({ id: 'fg-pw2', label: 'Confirm new password', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
          <div class="form-actions"><button class="btn" type="submit">Reset password</button></div></form>` : '';
        $('#fg-area').innerHTML = `<div class="callout success" tabindex="-1" id="fg-done"><strong>Check your email.</strong>
          <p style="margin:8px 0 0">${esc(data.message)}</p></div>${devForm}
          <p style="margin-top:16px"><a class="btn btn-secondary" href="#/login">Back to log in</a></p>`;
        $('#fg-done').focus();
        const rf = $('#rs-form');
        if (rf) rf.addEventListener('submit', async ev => {
          ev.preventDefault();
          const p1 = $('#fg-pw').value, p2 = $('#fg-pw2').value, rErrs = [];
          if (p1.length < 8) rErrs.push({ id: 'fg-pw', msg: 'Your password must be at least 8 characters.' });
          if (p2 !== p1) rErrs.push({ id: 'fg-pw2', msg: 'The two passwords do not match.' });
          if (!showErrors(rf, rErrs)) return;
          try {
            const res = await api('/api/auth/reset-password', { method: 'POST', body: { token: data.dev_reset_token, new_password: p1 } });
            $('#fg-area').innerHTML = `<div class="callout success" tabindex="-1" id="fg-done"><strong>${esc(res.message)}</strong></div><a class="btn" href="#/login">Back to log in</a>`;
            $('#fg-done').focus();
          } catch (err) {
            showErrors(rf, [{ id: 'fg-pw', msg: err.message }]);
          }
        });
      } catch (err) {
        showErrors(f, [{ id: 'fg-email', msg: err.message }]);
      }
    });
  }
  return { title: 'Forgot password', html, after };
}

/* ---------- Help / Privacy / Accessibility ---------- */
function pageHelp() {
  const html = head({ crumbs: [['FAQ']], title: 'FAQ', desc: 'Answers to common questions about FuturePenang and the Mutiara Line works.' }) +
  body(`<div class="two-col"><div class="faq">${FAQS.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    <aside class="panel"><h2>Contact us</h2><p>Hotline<br><a href="tel:1800000000" style="font:700 1.4rem var(--head)">${HOTLINE}</a></p>
      <p>${esc(OFFICE_HOURS)}</p><p class="small">${esc(OFFICE_ADDRESS)}</p>

      ${canReport() ? '<a class="btn btn-block" href="#/report">Report a problem</a>' : ''}</aside></div>`);
  return { title: 'FAQ', html };
}
function pagePrivacy() {
  const html = head({ crumbs: [['Privacy']], title: 'Privacy', desc: 'How FuturePenang uses your information.' }) +
  body(`<div class="prose">
    <h2>What we collect</h2><p>When you register we keep your name, email address and, for business owners, the details of your premises. When you report a problem we keep the description, location and any photos you add.</p>
    <h2>Why we collect it</h2><p>To send you alerts for the areas you choose, to reply to your reports and to show customers how to reach your business.</p>
    <h2>Your location</h2><p>The "Show my location" button on the map uses your device's location only to place the blue dot. It is not sent to us. Pins you mark on the map are saved on your own device only.</p>
    <h2>Who can see it</h2><p>Project officers and authority staff can see reports and requests so they can act on them. We do not sell or share your information.</p>
    <h2>Your rights</h2><p>You can view and change your details in My Profile, or ask us to delete your account by calling ${HOTLINE}.</p></div>`);
  return { title: 'Privacy', html };
}
function pageAccessibility() {
  const html = head({ crumbs: [['Accessibility']], title: 'Accessibility', desc: 'We want everyone to be able to use FuturePenang.' }) +
  body(`<div class="prose">
    <h2>What we have done</h2><ul>
      <li>Large text (18 pixels) and high-contrast colours.</li>
      <li>Status is always shown with words and an icon, not only colour.</li>
      <li>Every page works with a keyboard. Press Tab to move and Enter to choose.</li>
      <li>Buttons are large and have text labels.</li>
      <li>Every notice on the map is also listed in text beside the map.</li>
      <li>Pages work on phones and with your browser's zoom.</li></ul>
    <h2>Making text bigger</h2><p>Use your browser's zoom: press Ctrl and + on Windows, or Command and + on a Mac. On phones, pinch to zoom.</p>
    <h2>Known issues</h2><p>The map itself can be hard to use with a screen reader. Use the "Active announcements" list or the Road Closures & News page instead.</p>
    <h2>Tell us about a problem</h2><p>Call ${HOTLINE} if you find something hard to use.</p></div>`);
  return { title: 'Accessibility', html };
}
