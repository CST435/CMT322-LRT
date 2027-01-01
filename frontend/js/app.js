/* Router and start-up. Loaded last. */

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

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: Object.fromEntries(new URLSearchParams(qs || '')) };
}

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

/* Grey outlines of the page, shown until the first data arrives so the screen is never blank. */
function showLoading() {
  const bar = (width, height = 16) => `<span class="skel" style="width:${width};height:${height}px"></span>`;
  const repeat = (n, html) => Array(n).fill(html).join('');
  const isHome = resolve(parseHash().parts).key === 'home';

  // Keep the sidebar space, so the page does not jump when the menu appears
  const docked = DESKTOP.matches;
  document.body.classList.toggle('docked', docked);
  document.documentElement.style.setProperty('--menu-top', $('#topbar').offsetHeight + 'px');
  $('#menu-panel').hidden = !docked;
  $('#menu-panel').innerHTML = `<div class="menu-section skel-stack" aria-hidden="true">${repeat(4, bar('75%', 20))}</div>`;
  $('#menu-btn').innerHTML = icon('menu');
  $('#menu-btn').setAttribute('aria-label', 'Open menu');

  const notice = `<div class="skel-notice">${bar('36px', 36)}<div class="skel-stack">${bar('90%')}${bar('60%')}${bar('120px', 24)}</div></div>`;
  const content = isHome
    ? `<div class="filters">${repeat(5, bar('140px', 48))}</div>
      <div class="map-layout"><div class="map-box"><div class="map skel"></div></div>
      <div class="notice-panel">${repeat(4, notice)}</div></div>`
    : `<div class="skel-stack">${bar('40%', 28)}${repeat(3, bar('100%', 88))}</div>`;
  $('#main').innerHTML = `<section class="home-hero"><div class="wrap">
      <h1>${isHome ? 'Announcements &amp; Notices' : 'Loading page'}</h1>
      <p class="load-status" role="status"><span class="spinner" aria-hidden="true"></span><span id="load-text">Loading the latest updates…</span></p>
    </div></section>
    <div class="wrap home-main" aria-hidden="true">${content}</div>`;

  // The free server sleeps when nobody visits, so explain a long wait
  setTimeout(() => {
    const text = $('#load-text');
    if (text) text.textContent = 'Still loading. The first visit can take up to a minute.';
  }, 4000);
}

async function start() {
  renderFooter();
  bindSidebar();
  showLoading();
  window.addEventListener('hashchange', render);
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
