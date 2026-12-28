/* FuturePenang API helper: connects the frontend to FastAPI using HttpOnly session cookies. */

// Change this to your Render HTTPS URL when deploying to production.
const API_URL = location.hostname === 'localhost'
  ? 'http://localhost:8000'
  : 'http://127.0.0.1:8000';

const ROLE_FROM_API = {
  COMMUNITY_USER: 'community',
  BUSINESS_OWNER: 'business',
  PROJECT_OFFICER: 'officer',
  AUTHORITY_ADMIN: 'admin'
};
const ROLE_TO_API = {
  community: 'COMMUNITY_USER',
  business: 'BUSINESS_OWNER',
  officer: 'PROJECT_OFFICER'
};
const TYPE_FROM_API = {
  ROAD_CLOSURE: 'closure',
  DETOUR: 'detour',
  WALKWAY_CHANGE: 'walkway',
  WORK_SCHEDULE: 'schedule'
};
const TYPE_TO_API = {
  closure: 'ROAD_CLOSURE',
  detour: 'DETOUR',
  walkway: 'WALKWAY_CHANGE',
  schedule: 'WORK_SCHEDULE'
};

const CATEGORY_FROM_API = {
  NOISE: 'Noise',
  DUST: 'Dust',
  BLOCKED_ACCESS: 'Blocked access',
  TRAFFIC_CONGESTION: 'Traffic congestion',
  DAMAGED_ROAD: 'Damaged road',
  UNSAFE_WALKWAY: 'Unsafe walkway',
  OTHER: 'Other'
};
const CATEGORY_TO_API = Object.fromEntries(Object.entries(CATEGORY_FROM_API).map(([k, v]) => [v, k]));
const REPORT_STATUS_FROM_API = { RECEIVED: 'received', UNDER_REVIEW: 'review', CLOSED: 'resolved' };
const REPORT_STATUS_TO_API = { review: 'UNDER_REVIEW', resolved: 'CLOSED' };

const BIZ_STATUS_FROM_API = { OPEN: 'open', LIMITED_ACCESS: 'limited', TEMPORARILY_CLOSED: 'closed' };
const BIZ_STATUS_TO_API = { open: 'OPEN', limited: 'LIMITED_ACCESS', closed: 'TEMPORARILY_CLOSED' };
const ACCESS_TYPE_FROM_API = {
  DELIVERY_WINDOW: 'Delivery window',
  TEMPORARY_SIGNAGE: 'Temporary signage',
  SAFE_WALKWAY: 'Safe walkway',
  OTHER: 'Other'
};
const ACCESS_TYPE_TO_API = Object.fromEntries(Object.entries(ACCESS_TYPE_FROM_API).map(([k, v]) => [v, k]));

// Secret from the backend, kept only in memory. It proves that a request came from this page (CSRF protection).
let csrfToken = '';

// Fetch wrapper that handles JSON encoding/decoding, session cookies, the CSRF token, and error handling.
async function api(path, { method = 'GET', body = null, isForm = false } = {}) {
  const opts = { method, credentials: 'include', headers: {} };
  if (method !== 'GET' && csrfToken) opts.headers['X-CSRF-Token'] = csrfToken;
  if (body !== null) {
    if (isForm) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }

  const res = await fetch(API_URL + path, opts);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = Array.isArray(data.detail)
      ? data.detail.map(e => e.msg).join(' ')
      : (data.detail || `Request failed (${res.status}).`);

    // If session timed out or was revoked mid-use, clear local state and send user to Login
    if (res.status === 401 && S.role !== 'guest' && !path.startsWith('/api/auth/')) {
      S.user = null;
      S.role = 'guest';
      clearUserData();
      loadBusinesses().catch(() => {}); // drop this user's own unlisted premises
      toast(msg);
      go('#/login');
    }
    throw new Error(msg);
  }
  if (data.csrf_token) csrfToken = data.csrf_token; // sent by login, register and /auth/me
  return data;
}

function roleFromUser(u) {
  if (!u) return 'guest';
  if (u.role === 'BUSINESS_OWNER' && u.account_status === 'PENDING') return 'businessPending';
  return ROLE_FROM_API[u.role] || 'guest';
}

function mapUser(u) {
  return {
    id: u.user_id,
    name: u.name,
    email: u.email,
    phone: u.phone_number || '',
    role: ROLE_FROM_API[u.role] || 'community',
    status: u.account_status,
    officerId: u.officer_id || '',
    premisesName: u.premises_name || ''
  };
}

function mapAnnouncement(a, atts = []) {
  return {
    id: a.announcement_id,
    no: a.notice_no,
    status: (a.status || 'published').toLowerCase(),
    type: TYPE_FROM_API[a.type] || 'schedule',
    title: a.title,
    location: a.location,
    area: a.area,
    station: a.nearest_station,
    lat: a.latitude,
    lng: a.longitude,
    start: a.start_date,
    end: a.end_date,
    hours: a.working_hours || '',
    summary: a.summary || '',
    details: a.description || '',
    altRoute: a.alternative_route || '',
    updated: a.updated_at || a.created_at || '',
    attachments: atts.map(f => ({
      id: f.file_id,
      name: f.file_name,
      size: f.file_size,
      type: f.file_type,
      url: f.file_url
    }))
  };
}

// The API stores times in UTC. Show them in Penang time (UTC+8), as 'YYYY-MM-DDTHH:MM'.
function penangStamp(value = Date.now()) {
  return new Date(new Date(value).getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16);
}
function penangToday() { return penangStamp().slice(0, 10); }

function mapConcern(f) {
  const message = (m, text) => ({ date: penangStamp(m.created_at).slice(0, 10), time: penangStamp(m.created_at).slice(11), text });
  return {
    id: f.feedback_id,
    ref: f.reference_no,
    type: CATEGORY_FROM_API[f.category] || 'Other',
    area: f.area,
    station: f.nearest_station,
    location: f.location_description,
    date: penangStamp(f.submitted_at).slice(0, 10),
    submitted: f.submitted_at,
    status: REPORT_STATUS_FROM_API[f.status] || 'received',
    reporter: f.user_id,
    reporterName: f.reporter_name || '',
    desc: f.description,
    happened: penangStamp(f.incident_time),
    media: (f.media || []).map(m => ({ url: m.url, video: m.is_video, name: f.reference_no })),
    replies: (f.feedback_responses || []).map(r => ({ from: 'Project Officer', ...message(r, r.message) })),
    internal: (f.internal_remarks || []).map(r => ({ by: r.officer_name, ...message(r, r.content) }))
  };
}

function mapBusiness(b) {
  return {
    id: b.business_id,
    mine: b.is_mine,
    listed: Boolean(b.address), // premises made at registration have no address until the owner adds it
    name: b.name,
    category: b.category,
    address: b.address,
    area: b.area,
    station: b.nearest_station,
    lat: b.latitude,
    lng: b.longitude,
    status: BIZ_STATUS_FROM_API[b.operating_status] || 'open',
    note: b.status_message,
    howToGet: b.access_route_info,
    parking: b.parking_info,
    phone: b.contact_number,
    hours: b.opening_hours,
    photo: b.photo_url
  };
}

function mapAccessRequest(r) {
  return {
    id: r.request_id,
    ref: r.reference_no,
    biz: r.business_id,
    bizName: r.business_name,
    bizAddress: r.business_address,
    area: r.business_area,
    ownerName: r.owner_name,
    type: ACCESS_TYPE_FROM_API[r.request_type] || 'Other',
    date: r.preferred_date,
    time: r.preferred_time_slot,
    details: r.description,
    submitted: penangStamp(r.submitted_at).slice(0, 10),
    status: r.status.toLowerCase(),
    remarks: r.officer_remarks
  };
}

// Puts new items into a shared list. Returns true when something changed.
function replaceList(list, items, snapshot = x => x) {
  const before = JSON.stringify(list.map(snapshot));
  list.splice(0, list.length, ...items);
  return JSON.stringify(list.map(snapshot)) !== before;
}

// Each loader fetches only what this user's role may see.
async function loadConcerns() {
  const canSee = ['community', 'business', 'officer', 'admin'].includes(S.role);
  const data = canSee ? await api('/api/feedback') : { feedback: [] };
  // Photo links are different on every request, so compare only how many there are
  return replaceList(CONCERNS, data.feedback.map(mapConcern), c => ({ ...c, media: c.media.length }));
}

async function loadBusinesses() {
  const data = await api('/api/businesses');
  return replaceList(BUSINESSES, data.businesses.map(mapBusiness));
}

async function loadAccessRequests() {
  const canSee = ['business', 'officer', 'admin'].includes(S.role);
  const data = canSee ? await api('/api/access-requests') : { access_requests: [] };
  return replaceList(ACCESS_REQUESTS, data.access_requests.map(mapAccessRequest));
}

async function loadPendingAccounts() {
  const data = S.role === 'admin' ? await api('/api/admin/pending-accounts') : { accounts: [] };
  return replaceList(PENDING_ACCOUNTS, data.accounts.map(a => ({ name: a.name, role: ROLE_FROM_API[a.role] })));
}

// Everything the pages need. Called at start and whenever the user logs in or out.
function loadAllData() {
  return Promise.all([loadAnnouncements(), loadNotifications(), loadConcerns(), loadBusinesses(), loadAccessRequests(), loadPendingAccounts()]);
}

function clearUserData() {
  S.notifications = [];
  CONCERNS.length = 0;
  ACCESS_REQUESTS.length = 0;
  PENDING_ACCOUNTS.length = 0;
}

async function loadNotifications() {
  if (S.role === 'guest') { S.notifications = []; return; }
  const data = await api('/api/notifications');
  S.notifications = data.notifications || [];
}

async function loadSession() {
  try {
    const data = await api('/api/auth/me');
    S.user = mapUser(data.user);
    S.role = roleFromUser(data.user);
  } catch (err) {
    S.user = null;
    S.role = 'guest';
    clearUserData();
  }
}

async function loadAnnouncements() {
  const data = await api('/api/announcements');
  const mapped = (data.announcements || []).map(a => mapAnnouncement(a));
  ANNOUNCEMENTS.splice(0, ANNOUNCEMENTS.length, ...mapped);
}
