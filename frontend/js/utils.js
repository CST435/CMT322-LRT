/* Shared state and small helpers: dates, lookups and validation. */

const S = { role: 'guest', user: null, notifications: [], maps: [], watchId: null, loginNext: null, report: null, menuOpen: false };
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

/* The API stores times in UTC. Show them in Penang time (UTC+8), as 'YYYY-MM-DDTHH:MM'. */
function penangStamp(value = Date.now()) {
  return new Date(new Date(value).getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16);
}
function penangToday() { return penangStamp().slice(0, 10); }

function fmt12(hm) {
  if (!hm) return '';
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

function weekStart(iso) {
  const d = new Date(iso + 'T00:00:00Z'); const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10);
}

function user() { return S.user; }
function loggedIn() { return S.role !== 'guest'; }

function initials(name) {
  return name.split(/\s+/).filter(w => !/^(bin|binti|a\/l|a\/p)$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function canReport() { return S.role === 'community' || S.role === 'business'; }
function canMarkClosures() { return S.role === 'officer' || S.role === 'admin'; }
function areaName(id) { return (AREAS.find(a => a.id === id) || {}).name || id; }
function station(id) { return STATIONS.find(s => s.id === id); }

function nearestStation(lat, lng) {
  return STATIONS.map(s => ({ s, d: (s.lat - lat) ** 2 + (s.lng - lng) ** 2 })).sort((a, b) => a.d - b.d)[0].s;
}

function bizById(id) { return BUSINESSES.find(b => b.id === id); }
function noticeById(id) { return ANNOUNCEMENTS.find(n => n.id === id); }
function unreadCount() { return (S.notifications || []).filter(n => !n.is_read).length; }
function timing(n) { if (n.status === 'outdated' || n.end < penangToday()) return 'ended'; if (n.start > penangToday()) return 'soon'; return 'now'; }

function activeNotices() {
  return ANNOUNCEMENTS.filter(n => n.status === 'published' && n.end >= penangToday())
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

function noticeNumbers() { const m = {}; activeNotices().forEach((n, i) => { m[n.id] = i + 1; }); return m; }
function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
