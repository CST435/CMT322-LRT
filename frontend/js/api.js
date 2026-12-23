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

// Fetch wrapper that handles JSON encoding/decoding, session cookies, and error handling.
async function api(path, { method = 'GET', body = null, isForm = false } = {}) {
  const opts = { method, credentials: 'include', headers: {} };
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
      S.notifications = [];
      toast(msg);
      go('#/login');
    }
    throw new Error(msg);
  }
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
    await loadNotifications();
  } catch (err) {
    S.user = null;
    S.role = 'guest';
    S.notifications = [];
  }
}

async function loadAnnouncements() {
  const data = await api('/api/announcements');
  const mapped = (data.announcements || []).map(a => mapAnnouncement(a));
  ANNOUNCEMENTS.splice(0, ANNOUNCEMENTS.length, ...mapped);
}
