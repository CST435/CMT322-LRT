/* Top bar buttons and the sidebar menu for each role. */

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
      <div>Hotline</div>${hotlineLink('class="hotline"')}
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

function bindSidebar() {
  $('#menu-btn').addEventListener('click', () => (S.menuOpen ? closeMenu() : openMenu()));
  $('#scrim').addEventListener('click', () => closeMenu());
  $('#menu-panel').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(false); });
  document.addEventListener('keydown', menuKeys);
  DESKTOP.addEventListener('change', applyDock);
  window.addEventListener('resize', () => { if (S.menuOpen) document.documentElement.style.setProperty('--menu-top', Math.max(0, $('#topbar').getBoundingClientRect().bottom) + 'px'); });
}
