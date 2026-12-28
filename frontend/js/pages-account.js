/* FuturePenang prototype: pages for logged-in users (community, business owner, officer, admin)
   and the Report a Problem wizard. Uses helpers from app.js. */

/* ---------- Shared bits ---------- */
function myBiz() { return BUSINESSES.filter(b => b.mine); }
function myReports() { const u = user(); return u ? CONCERNS.filter(c => c.reporter === u.id) : []; }
function concernGroups(list = CONCERNS) {
  const g = {};
  list.forEach(c => { const k = `${c.type}|${c.area}`; (g[k] = g[k] || { type: c.type, area: c.area, items: [] }).items.push(c); });
  return Object.values(g).sort((a, b) => b.items.length - a.items.length || maxDate(b) .localeCompare(maxDate(a)));
}
function maxDate(g) { return g.items.map(c => c.date).sort().pop(); }
function statCard(href, num, label, sub = '', tone = '') {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="stat-card ${tone}" ${href ? `href="${href}"` : ''}><span class="num">${num}</span><span class="lbl">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</${tag}>`;
}
function nearestStation(lat, lng) {
  return STATIONS.map(s => ({ s, d: (s.lat - lat) ** 2 + (s.lng - lng) ** 2 })).sort((a, b) => a.d - b.d)[0].s;
}
function fmt12(hm) {
  if (!hm) return '';
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
function mediaBox(c) { return c.media.length ? `<div class="thumbs">${c.media.map(m => `<a href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="Open the ${m.video ? 'video' : 'photo'} in a new tab">${mediaThumb(m)}</a>`).join('')}</div>` : ''; }
function timePick(id, label, value) {
  let [h, m] = value ? value.split(':').map(Number) : [NaN, NaN];
  const ap = isNaN(h) ? '' : (h < 12 ? 'am' : 'pm');
  const h12 = isNaN(h) ? '' : (h % 12 || 12);
  return `<div class="time-pick" role="group" aria-labelledby="${id}-lbl"><span class="sr-only" id="${id}-lbl">${esc(label)}</span>
    <select id="${id}-h" aria-label="${esc(label)}: hour"><option value="">Hour</option>${[...Array(12)].map((_, i) => `<option ${h12 === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
    <span aria-hidden="true">:</span>
    <select id="${id}-m" aria-label="${esc(label)}: minutes">${['00', '15', '30', '45'].map(x => `<option ${!isNaN(m) && String(m).padStart(2, '0') === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <select id="${id}-ap" aria-label="${esc(label)}: am or pm"><option value="">am/pm</option><option ${ap === 'am' ? 'selected' : ''}>am</option><option ${ap === 'pm' ? 'selected' : ''}>pm</option></select></div>`;
}
function readTime(id) {
  const h = val(id + '-h'), m = val(id + '-m'), ap = val(id + '-ap');
  if (!h || !ap) return '';
  const hh = (Number(h) % 12) + (ap === 'pm' ? 12 : 0);
  return `${String(hh).padStart(2, '0')}:${m}`;
}
function msgList(items, who) {
  return items.length ? `<ul class="msg-list">${items.map(r => `<li class="msg"><p class="msg-head"><strong>${esc(r[who])}</strong> <span>${esc(fmtDate(r.date))}${r.time ? `, ${esc(fmt12(r.time))}` : ''}</span></p><p>${esc(r.text)}</p></li>`).join('')}</ul>` : '';
}
function replyThread(replies) {
  if (!replies.length) return '<p class="muted small" style="margin:8px 0 0">No reply yet. We aim to reply within 3 working days.</p>';
  return `<h3 class="sub-h">Replies</h3>${msgList(replies, 'from')}`;
}

/* A modal dialog that can ask for a reason. Resolves to the reason text (or '') when confirmed, null when cancelled. */
function askDialog({ title, text, confirmLabel, danger = false, reasonLabel = '', reasonRequired = false, options = null }) {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.setAttribute('aria-labelledby', 'dlg-title');
    d.innerHTML = `<form method="dialog" novalidate>
      <div class="dlg-head"><h2 id="dlg-title">${esc(title)}</h2></div>
      <div class="dlg-body"><p>${text}</p>
        ${options ? selectField({ id: 'dlg-opt', label: 'Reason', options, required: reasonRequired }) : ''}
        ${reasonLabel ? textareaField({ id: 'dlg-reason', label: reasonLabel, required: reasonRequired && !options, rows: 3 }) : ''}</div>
      <div class="dlg-foot"><button class="btn ${danger ? 'btn-danger' : ''}" value="ok">${esc(confirmLabel)}</button><button class="btn btn-secondary" value="cancel" formnovalidate>Cancel</button></div></form>`;
    document.body.appendChild(d);
    const form = $('form', d);
    let done = false;
    const finish = v => { if (done) return; done = true; d.close(); d.remove(); resolve(v); };
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (e.submitter && e.submitter.value === 'cancel') { finish(null); return; }
      const opt = options ? val('dlg-opt') : '';
      const why = reasonLabel ? val('dlg-reason') : '';
      const errs = [];
      if (reasonRequired && options && !opt) errs.push({ id: 'dlg-opt', msg: 'Choose a reason.' });
      if (reasonRequired && !options && !why) errs.push({ id: 'dlg-reason', msg: 'Enter a reason. The person will see it.' });
      if (!showErrors(form, errs)) return;
      finish([opt, why].filter(Boolean).join(': '));
    });
    d.addEventListener('cancel', e => { e.preventDefault(); finish(null); });
    d.showModal();
  });
}

/* ---------- Dashboards ---------- */
function pageDashboard() {
  if (S.role === 'officer') return dashOfficer();
  if (S.role === 'admin') return dashAdmin();
  if (S.role === 'business') return dashBusiness();
  return dashCommunity();
}

function dashCommunity() {
  const notices = activeNotices();
  const reps = myReports();
  const open = reps.filter(r => r.status !== 'resolved');
  const nums = noticeNumbers();
  const html = head({ crumbs: [['My Dashboard']], title: 'My Dashboard', desc: 'Your reports and the latest notices.',
    action: `<a class="btn" href="#/report">${icon('flag')}Report a problem</a>` }) +
  body(`<div class="grid g3">
      ${statCard('#/news', notices.length, 'Active notices', 'Across the Mutiara Line')}
      ${statCard('#/tickets', open.length, 'Your open tickets', `${reps.length} tickets in total`, open.length ? 'warn' : 'ok')}
      ${statCard('#/notifications', unreadCount(), 'Unread notifications', '', unreadCount() ? 'alert' : '')}
    </div>
    <section class="section"><div class="section-head"><h2>Latest notices</h2><a href="#/news">See all ${icon('arrow')}</a></div>
      <ul class="result-list">${notices.slice(0, 3).map(n => noticeResult(n, nums[n.id])).join('')}</ul></section>`);
  return { title: 'My Dashboard', html };
}

function dashBusiness() {
  const mine = myBiz();
  const reqs = ACCESS_REQUESTS;
  const pending = reqs.filter(r => r.status === 'pending').length;
  const areas = [...new Set(mine.map(b => b.area))];
  const notices = activeNotices().filter(n => areas.includes(n.area));
  const nums = noticeNumbers();
  const html = head({ crumbs: [['My Dashboard']], title: 'My Dashboard', desc: 'How your premises appear to customers, your access requests and works nearby.',
    action: `<a class="btn" href="#/access/new">${icon('plus')}New access request</a>` }) +
  body(`<div class="grid g3">
      ${statCard('#/premises', mine.length, 'Premises listed', mine.filter(b => b.status !== 'open').length + ' shown with limited access or closed')}
      ${statCard('#/access', pending, 'Access requests waiting', `${reqs.length} requests in total`, pending ? 'warn' : 'ok')}
      ${statCard('#/notifications', unreadCount(), 'Unread notifications', '', unreadCount() ? 'alert' : '')}
    </div>
    <section class="section"><div class="section-head"><h2>Your premises</h2><a href="#/premises">Manage my premises ${icon('arrow')}</a></div>
      <ul class="task-list">${mine.map(b => `<li><span class="grow"><strong>${esc(b.name)}</strong><br><span class="small muted">${esc(b.address)}</span></span>${badge(BIZ_STATUS[b.status])}<a class="btn btn-secondary btn-sm" href="#/premises/${b.id}">${icon('edit')}Update</a></li>`).join('')}</ul></section>`);
  return { title: 'My Dashboard', html };
}

function dashOfficer() {
  const act = activeNotices().length;
  const drafts = ANNOUNCEMENTS.filter(n => n.status === 'draft').length;
  const fresh = CONCERNS.filter(c => c.status === 'received').length;
  const high = concernGroups(CONCERNS.filter(c => c.status !== 'resolved')).filter(g => g.items.length >= 3).length;
  const pend = ACCESS_REQUESTS.filter(r => r.status === 'pending');
  const soon = activeNotices().filter(n => timing(n) === 'soon');
  const html = head({ crumbs: [['Dashboard']], title: 'Dashboard', desc: 'Your work for today. Click a figure to go to it.' }) +
  body(`<div class="grid g4">
      ${statCard('#/manage', act, 'Active announcements', `${drafts} saved as draft`)}
      ${statCard('#/concerns', fresh, 'New concern reports', 'Not yet looked at', fresh ? 'warn' : 'ok')}
      ${statCard('#/concerns', high, 'High priority groups', '3 or more open reports of one type in one area', high ? 'alert' : 'ok')}
      ${statCard('#/access', pend.length, 'Access requests to review', '', pend.length ? 'warn' : 'ok')}
    </div>
    <div class="section">
      <section><h2>Access requests to review</h2>
        <ul class="task-list">${pend.map(r => `<li><span class="grow"><strong>${esc(r.bizName)}</strong><br><span class="small muted">${esc(r.type)} on ${esc(fmtDate(r.date))} &middot; ${esc(r.ref)}</span></span><a class="btn btn-sm" href="#/access/${r.id}">Review</a></li>`).join('') || '<li>Nothing to review.</li>'}</ul></section>
    </div>`);
  return { title: 'Dashboard', html };
}

function dashAdmin() {
  const pendAcc = PENDING_ACCOUNTS;
  const outdated = ANNOUNCEMENTS.filter(n => n.status === 'published' && timing(n) === 'ended');
  const openRep = CONCERNS.filter(c => c.status !== 'resolved');
  const high = concernGroups(openRep).filter(g => g.items.length >= 3);
  const closed = BUSINESSES.filter(b => b.status === 'closed');
  const pendReq = ACCESS_REQUESTS.filter(r => r.status === 'pending');
  const attention = [
    ...pendAcc.map(a => [`Account waiting for approval: ${a.name} (${a.role === 'officer' ? 'Project Officer' : 'Business Owner'})`, '#/approvals', 'Review', 'amber']),
    ...outdated.map(n => [`Outdated announcement still listed: ${n.no}, ${n.title}`, '#/moderate', 'Moderate', 'grey']),
    ...high.map(g => [`High priority: ${g.items.length} open ${g.type} reports in ${areaName(g.area)}`, '#/concern-summary', 'View feedback summary', 'red']),
    ...closed.map(b => [`Business temporarily closed: ${b.name}, ${areaName(b.area)}`, '#/business-summary', 'View summary', 'red'])
  ];
  const html = head({ crumbs: [['Dashboard']], title: 'Dashboard', desc: 'Key figures for the Mutiara Line works and what needs your attention.' }) +
  body(`<div class="grid g4">
      ${statCard('#/moderate', activeNotices().length, 'Active announcements', `${outdated.length} outdated`)}
      ${statCard('#/concern-summary', openRep.length, 'Open concern reports', `${CONCERNS.length} in total`, openRep.length ? 'warn' : 'ok')}
      ${statCard('#/business-summary', BUSINESSES.filter(b => b.status !== 'open').length, 'Businesses affected', `${closed.length} temporarily closed`, 'alert')}
      ${statCard('#/approvals', pendAcc.length, 'Accounts to approve', `${pendReq.length} access requests pending with officers`, pendAcc.length ? 'warn' : 'ok')}
    </div>
    <section class="section"><h2>Needs your attention</h2>
      <ul class="task-list">${attention.map(([t, href, lbl, tone]) => `<li><span class="badge tone-${tone}">${tone === 'red' ? 'Urgent' : 'To do'}</span><span class="grow">${esc(t)}</span><a class="btn btn-secondary btn-sm" href="${href}">${esc(lbl)}</a></li>`).join('') || '<li>Nothing needs your attention.</li>'}</ul></section>`);
  return { title: 'Dashboard', html };
}

/* ---------- Profile & notifications ---------- */
function pageProfile() {
  const u = user();
  const html = head({ crumbs: [['My account'], ['My Profile']], title: 'My Profile', desc: 'Your contact details. We use these to send alerts and replies.' }) +
  body(`<div class="two-col"><form class="form" id="pf-form" novalidate>
      ${inputField({ id: 'pf-name', label: 'Full name', required: true, value: u.name })}
      ${inputField({ id: 'pf-email', label: 'Email address', type: 'email', required: true, value: u.email })}
      ${inputField({ id: 'pf-phone', label: 'Mobile number', type: 'tel', value: u.phone })}
      <div class="form-actions"><button class="btn" type="submit">Save changes</button><button class="btn btn-secondary" type="button" id="pf-pw">${icon('mail')}Send me a link to change my password</button></div>
    </form>
    <aside class="panel"><h2>Account details</h2><dl class="dl">
      <dt>Account type</dt><dd>${esc(ROLES[S.role])}</dd>
      ${u.joined ? `<dt>Member since</dt><dd>${esc(fmtDate(u.joined))}</dd>` : ''}
      ${u.officerId ? `<dt>Officer ID</dt><dd>${esc(u.officerId)}</dd>` : ''}
      ${S.role === 'businessPending' && u.premisesName ? `<dt>Premises</dt><dd>${esc(u.premisesName)}</dd>` : ''}
    </dl></aside></div>`);
  function after() {
    $('#pf-pw').addEventListener('click', async () => {
      try {
        const res = await api('/api/auth/forgot-password', { method: 'POST', body: { email: u.email } });
        toast(res.message);
      } catch (err) { toast(err.message); }
    });
    $('#pf-form').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const errs = [];
      if (!val('pf-name')) errs.push({ id: 'pf-name', msg: 'Enter your full name.' });
      if (!validEmail(val('pf-email'))) errs.push({ id: 'pf-email', msg: 'Enter an email address in the right format, like name@example.com.' });
      if (!showErrors(form, errs)) return;
      try {
        const data = await api('/api/users/me', {
          method: 'PUT',
          body: { name: val('pf-name'), email: val('pf-email'), phone_number: val('pf-phone') }
        });
        S.user = mapUser(data.user);
        renderChrome();
        toast('Your details have been saved.');
      } catch (err) {
        showErrors(form, [{ id: 'pf-email', msg: err.message }]);
      }
    });
  }
  return { title: 'My Profile', html, after };
}

function pageNotifications() {
  const list = S.notifications || [];
  const html = head({ crumbs: [['My account'], ['Notifications']], title: 'Notifications', desc: 'Alerts about your areas, reports and requests.',
    action: list.some(n => !n.is_read) ? `<button type="button" class="btn btn-secondary" id="mark-all">${icon('tick')}Mark all as read</button>` : '' }) +
  body(list.length ? `<ul class="notif-list">${list.map(n => `<li class="${n.is_read ? '' : 'unread'}"><a href="${esc(n.link || '#/')}" data-n="${esc(n.noti_id)}">
      <span class="${n.is_read ? 'dot-read' : 'dot-unread'}" aria-hidden="true"></span>
      <span style="flex:1"><span class="sr-only">${n.is_read ? '' : 'Unread: '}</span><strong>${esc(n.noti_description)}</strong><br><span class="small muted">${esc(fmtDate(n.created_at))}</span></span>${icon('arrow')}</a></li>`).join('')}</ul>`
    : '<p class="empty">You have no notifications.</p>');
  function after() {
    $$('[data-n]').forEach(a => a.addEventListener('click', () => {
      const id = a.dataset.n;
      const n = list.find(x => x.noti_id === id);
      if (n && !n.is_read) {
        n.is_read = true;
        renderChrome();
        api(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }).catch(() => {});
      }
    }));
    const b = $('#mark-all');
    if (b) b.addEventListener('click', async () => {
      try {
        await api('/api/notifications/read-all', { method: 'POST' });
        list.forEach(n => { n.is_read = true; });
        toast('All notifications marked as read.');
        render();
      } catch (err) { toast(err.message); }
    });
  }
  return { title: 'Notifications', html, after };
}

/* ---------- Community: My Areas, My Reports ---------- */
function pageMyAreas() {
  const mine = MY_AREAS[S.role];
  const html = head({ crumbs: [['My Areas']], title: 'My Areas', desc: 'Tick the areas you want alerts for. We will tell you about new closures and works there.' }) +
  body(`<form class="form" id="ma-form">
      <fieldset><legend>Areas <span class="muted" style="font-weight:400">(tick all that apply)</span></legend>
      ${AREAS.map(a => { const sts = STATIONS.filter(s => s.area === a.id).map(s => s.name).join(' and ');
        const n = activeNotices().filter(x => x.area === a.id).length;
        return `<label class="choice choice-card"><input type="checkbox" name="area" value="${a.id}" ${mine.includes(a.id) ? 'checked' : ''}>
          <span><strong>${esc(a.name)}</strong><br><span class="small muted">${esc(sts)} station${sts.includes(' and ') ? 's' : ''} &middot; ${n} active ${n === 1 ? 'notice' : 'notices'}</span></span></label>`; }).join('')}
      </fieldset>
      <fieldset><legend>Send alerts by</legend>
        <label class="choice"><input type="checkbox" id="ma-email" checked> Email to ${esc(user().email)}</label>
        <label class="choice"><input type="checkbox" id="ma-sms"> SMS to ${esc(user().phone)}</label>
      </fieldset>
      <div class="form-actions"><button class="btn" type="submit">Save my areas</button><a class="btn btn-secondary" href="#/dashboard">Cancel</a></div>
    </form>`);
  function after() {
    $('#ma-form').addEventListener('submit', e => {
      e.preventDefault();
      const picked = $$('input[name=area]:checked').map(i => i.value);
      MY_AREAS[S.role].splice(0, MY_AREAS[S.role].length, ...picked);
      toast(picked.length ? `Saved. You will get alerts for ${picked.map(areaName).join(', ')}.` : 'Saved. You will not get any area alerts.');
    });
  }
  return { title: 'My Areas', html, after };
}

function pageMyReports() {
  const list = myReports();
  const tabs = [['all', 'All'], ['received', 'Received'], ['review', 'Under review'], ['resolved', 'Closed']];
  const card = r => `<article class="card ticket" data-st="${r.status}">
      <div class="section-head" style="margin-bottom:12px"><h2 style="font-size:var(--fs-h3)">${esc(r.type)}: ${esc(r.location)}</h2>${badge(REPORT_STATUS[r.status])}</div>
      <p class="ticket-ref"><span><strong>Reference ID:</strong> ${esc(r.ref)}</span><span class="sep" aria-hidden="true">|</span><span><strong>Submitted on:</strong> ${esc(fmtDate(r.date))}</span></p>
      <dl class="dl ticket-dl">
        <dt>Category</dt><dd>${esc(r.type)}</dd>
        <dt>Location</dt><dd>${esc(r.location)}, ${esc(areaName(r.area))}</dd>
        <dt>Happened on</dt><dd>${esc(fmtDateTime(r.happened))}</dd>
      </dl>
      <div class="issue-box"><h3 class="sub-h">Issue description</h3><p>${esc(r.desc)}</p>${mediaBox(r)}</div>
      ${replyThread(r.replies)}</article>`;
  const html = head({ crumbs: [['Your Tickets']], title: 'Your Tickets',
    action: `<a class="btn" href="#/report">Report a new problem</a>` }) +
  body(list.length ? `<div class="tabs" role="group" aria-label="Show tickets">${tabs.map(([k, l], i) => `<button type="button" class="tab" data-tab="${k}" aria-pressed="${i === 0}">${l} <span class="n">${k === 'all' ? list.length : list.filter(r => r.status === k).length}</span></button>`).join('')}</div>
    <div class="stack" id="tk-list">${list.map(card).join('')}</div><p class="empty" id="tk-none" hidden>No tickets with this status.</p>`
    : `<p class="empty">You have no tickets yet. <a href="#/report">Report a problem</a></p>`);
  function after() {
    $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.tab;
      $$('[data-tab]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      let shown = 0;
      $$('#tk-list .ticket').forEach(t => { t.hidden = k !== 'all' && t.dataset.st !== k; if (!t.hidden) shown++; });
      $('#tk-none').hidden = shown > 0;
    }));
  }
  return { title: 'Your Tickets', html, after };
}

/* ---------- Report a Problem (5 steps) ---------- */
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];
const MAX_MEDIA_MB = 25;
function newReport() { return { step: 1, type: '', desc: '', when: { date: '', time: '' }, station: '', lat: null, lng: null, landmark: '', photos: [] }; }
function pageReport() {
  S.report = newReport();
  const html = head({ crumbs: [['Report a Problem']], title: 'Report a problem', desc: 'Tell us about noise, dust, blocked access, unsafe walkways or other problems from the works. It takes about 3 minutes.' }) +
    body('<div id="rp" class="form" style="max-width:760px"></div>');
  return { title: 'Report a Problem', html, after: () => reportStep() };
}
const RP_STEPS = ['Type of problem', 'Description', 'Location', 'Photos or video', 'Check and send'];
function mediaThumb(p) { return p.video ? `<video src="${esc(p.url)}" controls muted aria-label="Video: ${esc(p.name)}"></video>` : `<img src="${esc(p.url)}" alt="Photo: ${esc(p.name)}">`; }
function reportStep(focus) {
  cleanupMaps();
  const R = S.report, el = $('#rp');
  const prog = `<div class="progress"><p style="margin:0 0 6px"><strong>Step ${R.step} of 5:</strong> ${RP_STEPS[R.step - 1]}</p>
    <div class="progress-bar" role="progressbar" aria-label="Progress" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${R.step}"><span style="width:${R.step * 20}%"></span></div></div>`;
  const nav = (next = 'Continue') => `<div class="form-actions">${R.step > 1 ? `<button type="button" class="btn btn-secondary" id="rp-back">${icon('back')}Back</button>` : ''}<button type="submit" class="btn">${esc(next)} ${R.step < 5 ? icon('arrow') : ''}</button></div>`;
  let inner = '';
  if (R.step === 1) {
    inner = `<fieldset><legend>What kind of problem is it?</legend>
      ${CONCERN_TYPES.map((t, i) => `<label class="choice choice-card"><input type="radio" name="rp-type" ${i === 0 ? 'id="rp-type"' : ''} value="${esc(t)}" ${R.type === t ? 'checked' : ''}><span><strong>${esc(t)}</strong></span></label>`).join('')}</fieldset>`;
  } else if (R.step === 2) {
    inner = `${textareaField({ id: 'rp-desc', label: 'What is the problem?', required: true, value: R.desc })}
      <fieldset class="field"><legend>When did it start?</legend>
        <div class="when-date"><label for="rp-date" class="small">Date</label><input type="date" id="rp-date" max="${penangToday()}" value="${esc(R.when.date)}"></div>
        <div class="when-row">
          <div><span class="small label-sm">Time</span>${timePick('rp-time', 'Time', R.when.time)}</div>
        </div></fieldset>`;
  } else if (R.step === 3) {
    inner = `<div class="field"><span class="label">Where is the problem?</span>
      <span class="hint">Click the map to place a pin.</span>
      <div class="map-box"><div id="rp-map" class="map map-md" role="region" aria-label="Map: click to mark the location"></div>${mapKey({ notices: false })}</div>
      <p class="small" id="rp-pinmsg" aria-live="polite" style="margin-top:8px">${R.lat ? `Pin placed near ${esc(nearestStation(R.lat, R.lng).name)} station.` : 'No pin placed yet.'}</p></div>
      ${selectField({ id: 'rp-station', label: 'Or choose the nearest station', options: STATIONS.map(s => [s.id, `${s.name} (${areaName(s.area)})`]), value: R.station, placeholder: 'Choose a station' })}
      ${inputField({ id: 'rp-landmark', label: 'Street name or landmark', value: R.landmark })}`;
  } else if (R.step === 4) {
    inner = `<div class="field"><label for="rp-photos">Add photos or video</label><span class="hint">Optional. Up to 3 files, ${MAX_MEDIA_MB} MB each. JPG, PNG, WebP, GIF, MP4, WebM or MOV.</span>
      <input type="file" id="rp-photos" accept="${MEDIA_TYPES.join(',')}" multiple>
      <div class="thumbs" id="rp-thumbs">${R.photos.map(mediaThumb).join('')}</div>
      <p class="small muted" id="rp-photo-msg">${R.photos.length ? `${R.photos.length} file${R.photos.length > 1 ? 's' : ''} added.` : 'No photos or videos added.'}</p></div>`;
  } else if (R.step === 5) {
    const st = R.station ? station(R.station) : nearestStation(R.lat, R.lng);
    inner = `<h2>Check your report</h2>
      <dl class="dl panel" style="margin-bottom:24px">
        <dt>Type of problem</dt><dd>${esc(R.type)} <button type="button" class="link-btn" data-goto="1">Change</button></dd>
        <dt>Description</dt><dd>${esc(R.desc)} <button type="button" class="link-btn" data-goto="2">Change</button></dd>
        <dt>Happened on</dt><dd>${esc(fmtDateTime(`${R.when.date}T${R.when.time}`))} <button type="button" class="link-btn" data-goto="2">Change</button></dd>
        <dt>Location</dt><dd>${R.lat ? 'Pin on map, ' : ''}near ${esc(st.name)} station (${esc(areaName(st.area))})${R.landmark ? `<br>${esc(R.landmark)}` : ''} <button type="button" class="link-btn" data-goto="3">Change</button></dd>
        <dt>Photos or video</dt><dd>${R.photos.length ? `${R.photos.length} added` : 'None'} <button type="button" class="link-btn" data-goto="4">Change</button></dd>
      </dl>
      <p>We will show updates in Your Tickets and in your notifications.</p>`;
  }
  el.innerHTML = `${prog}<form id="rp-form" novalidate>${inner}${nav(R.step === 5 ? 'Send report' : 'Continue')}</form>`;
  const form = $('#rp-form');
  if ($('#rp-back')) $('#rp-back').addEventListener('click', () => { R.step--; reportStep(true); });
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => { R.step = +b.dataset.goto; reportStep(true); }));

  if (R.step === 3) {
    const m = makeMap('rp-map');
    drawLine(m);
    let mk = R.lat ? L.marker([R.lat, R.lng], { icon: pointIcon() }).addTo(m) : null;
    m.on('click', e => {
      R.lat = e.latlng.lat; R.lng = e.latlng.lng;
      if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng, { icon: pointIcon() }).addTo(m);
      const ns = nearestStation(R.lat, R.lng);
      $('#rp-pinmsg').textContent = `Pin placed near ${ns.name} station.`;
      if (!$('#rp-station').value) $('#rp-station').value = ns.id;
    });
  }
  if (R.step === 4) {
    $('#rp-photos').addEventListener('change', e => {
      const picked = [...e.target.files];
      const files = picked.filter(f => MEDIA_TYPES.includes(f.type) && f.size > 0 && f.size <= MAX_MEDIA_MB * 1024 * 1024);
      const tooMany = R.photos.length + files.length > 3;
      R.photos = [...R.photos, ...files.map(f => ({ name: f.name, file: f, url: URL.createObjectURL(f), video: f.type.startsWith('video/') }))].slice(0, 3);
      e.target.value = '';
      $('#rp-thumbs').innerHTML = R.photos.map(mediaThumb).join('');
      $('#rp-photo-msg').textContent = `${R.photos.length} file${R.photos.length > 1 ? 's' : ''} added.${tooMany ? ' Only the first 3 are kept.' : ''}${files.length < picked.length ? ` Some files were skipped: wrong type or larger than ${MAX_MEDIA_MB} MB.` : ''}`;
    });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const errs = [];
    if (R.step === 1) { const c = $('input[name=rp-type]:checked'); if (!c) errs.push({ id: 'rp-type', msg: 'Choose the kind of problem.' }); else R.type = c.value; }
    if (R.step === 2) {
      R.desc = val('rp-desc'); R.when = { date: val('rp-date'), time: readTime('rp-time') };
      if (R.desc.length < 10) errs.push({ id: 'rp-desc', msg: R.desc ? 'More description, at least 10 characters.' : 'Describe the problem.' });
      if (!R.when.date) errs.push({ id: 'rp-date', msg: 'Choose the date it happened.' });
      else if (R.when.date > penangToday()) errs.push({ id: 'rp-date', msg: 'The date cannot be in the future.' });
      if (!R.when.time) errs.push({ id: 'rp-time-h', msg: 'Choose the time (hour and am or pm).' });
      else if (R.when.date === penangToday() && `${R.when.date}T${R.when.time}` > penangStamp()) errs.push({ id: 'rp-time-h', msg: 'The time cannot be in the future.' });
    }
    if (R.step === 3) { R.station = val('rp-station'); R.landmark = val('rp-landmark'); if (!R.station && !R.lat) errs.push({ id: 'rp-station', msg: 'Place a pin on the map or choose the nearest station.' }); }
    if (!showErrors(form, errs)) return;
    if (R.step < 5) { R.step++; reportStep(true); return; }
    // Send
    const st = R.station ? station(R.station) : nearestStation(R.lat, R.lng);
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    let ref, failed = 0;
    try {
      const { feedback } = await api('/api/feedback', { method: 'POST', body: {
        category: CATEGORY_TO_API[R.type],
        area: st.area,
        nearest_station: st.id,
        location_description: R.landmark || `Near ${st.name} station`,
        latitude: R.lat,
        longitude: R.lng,
        description: R.desc,
        incident_time: `${R.when.date}T${R.when.time}:00+08:00`
      } });
      ref = feedback.reference_no;
      for (const p of R.photos) {
        const fd = new FormData();
        fd.append('file', p.file);
        // The report is already saved, so a failed photo must not look like a failed report
        try { await api(`/api/feedback/${encodeURIComponent(feedback.feedback_id)}/media`, { method: 'POST', body: fd, isForm: true }); } catch (err) { failed++; }
      }
    } catch (err) {
      btn.disabled = false;
      toast(err.message);
      return;
    }
    await loadConcerns().catch(() => {}); // so the home page and Your Tickets show it
    if (S.report !== R || !el.isConnected) { toast(`Report ${ref} sent.`); return; } // user moved to another page
    cleanupMaps();
    el.innerHTML = `<div class="progress"><div class="progress-bar"><span style="width:100%"></span></div></div>
      <div class="ref-box" tabindex="-1" id="rp-done">${icon('check')}<h2 style="margin:8px 0 0">Report sent</h2><p style="margin:4px 0 0">Your reference number is</p>
        <span class="ref">${ref}</span><p>Keep this number. We aim to reply within 3 working days.</p></div>
      ${failed ? `<p class="callout">${failed} photo or video file(s) could not be uploaded. Your report was still sent.</p>` : ''}
      <h2 style="margin-top:28px">What happens next</h2>
      <ol><li>A project officer reads your report and checks the site.</li><li>We reply in Your Tickets, and you get a notification.</li><li>The report is marked Closed when the problem is fixed.</li></ol>
      <div class="btn-row"><a class="btn" href="#/tickets">${icon('list')}View your tickets</a><a class="btn btn-secondary" href="#/">${icon('map')}Back to the live map</a><button type="button" class="btn btn-secondary" id="rp-again">Report another problem</button></div>`;
    $('#rp-done').focus();
    $('#rp-again').addEventListener('click', () => { S.report = newReport(); reportStep(true); });
  });
  if (focus) { const p = $('.progress p', el); if (p) { p.tabIndex = -1; p.focus(); } }
}

/* ---------- Business owner ---------- */
function pagePremises() {
  const mine = myBiz();
  const html = head({ crumbs: [['My Premises']], title: 'My Premises', desc: 'Keep your status, access route and parking up to date so customers can find you.',
    action: `<a class="btn" href="#/premises/new">${icon('plus')}Add another premises</a>` }) +
  body(`<div class="grid g2">${mine.map(b => `<article class="card biz-card">
      <div>${badge(BIZ_STATUS[b.status])}</div><h3><a href="#/business/${b.id}">${esc(b.name)}</a></h3>
      ${b.listed ? `<div class="meta">${esc(b.address)}</div>` : '<div class="callout warn" style="margin:8px 0">Not in the directory yet. Update this premises and add its address to list it.</div>'}${bizNote(b) ? `<p class="note">${esc(bizNote(b))}</p>` : ''}
      <div class="btn-row card-foot"><a class="btn" href="#/premises/${b.id}">${icon('edit')}Update status and access</a><a class="btn btn-secondary" href="#/business/${b.id}">See directory page</a></div></article>`).join('')}
      <a class="card action-card" href="#/premises/new" style="border-style:dashed;border-top:4px solid var(--line);align-items:center;justify-content:center;text-align:center">${icon('plus')}<strong>Add another premises</strong><span>List another shop or branch.</span></a></div>`);
  return { title: 'My Premises', html };
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_PHOTO_MB = 10;
function pagePremisesEdit(id) {
  const isNew = !id;
  const b = isNew ? { id: '', name: '', category: '', area: '', station: '', address: '', status: 'open', note: 'Open as usual.', howToGet: '', parking: '', hours: '', phone: user().phone, photo: '' } : bizById(id);
  if (!b || (!isNew && !b.mine)) return pageNotFound();
  // Until an address is added, the saved area and map position are only database defaults
  const placed = !isNew && b.listed;
  const opts = [['open', 'Open', 'Customers can come in as usual.'], ['limited', 'Limited Access', 'Open, but the way in has changed.'], ['closed', 'Temporarily Closed', 'Not open to customers for now.']];
  const html = head({ crumbs: [['My Premises', '#/premises'], [isNew ? 'Add premises' : 'Update premises']], title: isNew ? 'Add another premises' : `Update ${b.name}`, desc: 'Changes show in the Open for Business directory straight away.' }) +
  body(`<div class="two-col"><form class="form" id="pe-form" novalidate>
      ${inputField({ id: 'pe-name', label: 'Business name', required: true, value: b.name })}
      ${inputField({ id: 'pe-cat', label: 'Type of business', required: true, value: b.category })}
      ${inputField({ id: 'pe-addr', label: 'Address', required: true, value: b.address })}
      ${selectField({ id: 'pe-station', label: 'Nearest station', options: STATIONS.map(s => [s.id, s.name]), required: true, value: placed ? b.station : '' })}
      <div class="field"><span class="label">Position on the map</span>
        <span class="hint">Click the map to place a pin on your shop. Without a pin, we show it at the nearest station.</span>
        <div class="map-box"><div id="pe-map" class="map map-md" role="region" aria-label="Map: click to mark your shop"></div></div></div>
      ${inputField({ id: 'pe-hours', label: 'Opening hours', value: b.hours })}
      ${inputField({ id: 'pe-phone', label: 'Phone number', type: 'tel', value: b.phone })}
      <fieldset><legend>Status</legend><div class="big-options">
        ${opts.map(([k, l, d]) => `<label class="big-option tone-${BIZ_STATUS[k].tone}"><input type="radio" name="pe-status" value="${k}" ${b.status === k ? 'checked' : ''}>${icon(BIZ_STATUS[k].icon)}<span><strong>${l}</strong><span class="muted" style="color:var(--ink)">${d}</span></span></label>`).join('')}
      </div></fieldset>
      <div class="field"><label for="pe-photo">Shop photo</label><span class="hint">Optional. A clear photo of your shopfront, up to ${MAX_PHOTO_MB} MB. JPG, PNG, WebP or GIF.</span>
        <input type="file" id="pe-photo" accept="${PHOTO_TYPES.join(',')}"></div>
      ${textareaField({ id: 'pe-note', label: 'Message to customers', required: true, value: b.note, rows: 3 })}
      ${textareaField({ id: 'pe-route', label: 'Access route: how to get to you', value: b.howToGet, rows: 4 })}
      ${textareaField({ id: 'pe-park', label: 'Parking', value: b.parking, rows: 2 })}
      <div class="form-actions"><button class="btn" type="submit">${isNew ? 'Add premises' : 'Save and publish'}</button><a class="btn btn-secondary" href="#/premises">Cancel</a></div>
    </form>
    <aside><h2>Preview</h2><p class="small muted">This is how your card will look in the directory.</p><div id="pe-preview"></div></aside></div>`);
  function after() {
    let photo = b.photo, photoFile = null;
    let pin = placed ? { lat: b.lat, lng: b.lng } : null;
    const m = makeMap('pe-map', pin ? { center: [pin.lat, pin.lng], zoom: 16 } : {});
    drawLine(m);
    let mk = pin ? L.marker([pin.lat, pin.lng], { icon: pointIcon() }).addTo(m) : null;
    m.on('click', e => {
      pin = { lat: e.latlng.lat, lng: e.latlng.lng };
      if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng, { icon: pointIcon() }).addTo(m);
      if (!val('pe-station')) { $('#pe-station').value = nearestStation(pin.lat, pin.lng).id; preview(); }
    });
    $('#pe-photo').addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      if (!PHOTO_TYPES.includes(f.type) || f.size > MAX_PHOTO_MB * 1024 * 1024) {
        e.target.value = ''; photoFile = null; photo = b.photo;
        toast(`Choose a JPG, PNG, WebP or GIF photo up to ${MAX_PHOTO_MB} MB.`);
      } else { photoFile = f; photo = URL.createObjectURL(f); }
      preview();
    });
    const read = () => ({ ...b, photo,
      name: val('pe-name') || 'Your business name',
      category: val('pe-cat') || 'Type of business',
      area: (station(val('pe-station')) || {}).area || 'Area',
      status: ($('input[name=pe-status]:checked') || {}).value || b.status,
      note: val('pe-note') || 'Your message to customers', howToGet: val('pe-route'), parking: val('pe-park') });
    const preview = () => {
      const p = read();
      $('#pe-preview').innerHTML = bizCard(p).replace(/href="[^"]*"/g, 'href="#/premises" tabindex="-1" aria-hidden="true"') +
        `<div class="panel small" style="margin-top:12px"><strong>How to get there:</strong> ${esc(p.howToGet || '-')}<br><strong>Parking:</strong> ${esc(p.parking || '-')}</div>`;
    };
    $('#pe-form').addEventListener('input', preview);
    $('#pe-form').addEventListener('change', preview);
    preview();
    $('#pe-form').addEventListener('submit', async e => {
      e.preventDefault();
      const errs = [];
      if (val('pe-name').length < 2) errs.push({ id: 'pe-name', msg: 'Enter the business name.' });
      if (val('pe-cat').length < 2) errs.push({ id: 'pe-cat', msg: 'Enter the type of business.' });
      if (val('pe-addr').length < 5) errs.push({ id: 'pe-addr', msg: 'Enter the full address.' });
      if (!val('pe-station')) errs.push({ id: 'pe-station', msg: 'Choose the nearest station.' });
      if (!val('pe-note')) errs.push({ id: 'pe-note', msg: 'Enter a short message for customers.' });
      if (!showErrors(e.currentTarget, errs)) return;
      const st = station(val('pe-station')), at = pin || st;
      const btn = $('button[type=submit]', e.currentTarget);
      btn.disabled = true;
      let saved, photoError = '';
      try {
        const data = await api(isNew ? '/api/businesses' : `/api/businesses/${encodeURIComponent(id)}`, { method: isNew ? 'POST' : 'PUT', body: {
          name: val('pe-name'),
          category: val('pe-cat'),
          address: val('pe-addr'),
          area: st.area,
          nearest_station: st.id,
          latitude: at.lat,
          longitude: at.lng,
          operating_status: BIZ_STATUS_TO_API[$('input[name=pe-status]:checked').value],
          status_message: val('pe-note'),
          access_route_info: val('pe-route'),
          parking_info: val('pe-park'),
          contact_number: val('pe-phone'),
          opening_hours: val('pe-hours')
        } });
        saved = data.business;
        if (photoFile) {
          const fd = new FormData();
          fd.append('file', photoFile);
          // The details are already saved, so a failed photo must not look like a failed update
          try { await api(`/api/businesses/${encodeURIComponent(saved.business_id)}/photo`, { method: 'POST', body: fd, isForm: true }); } catch (err) { photoError = err.message; }
        }
      } catch (err) {
        btn.disabled = false;
        toast(err.message);
        return;
      }
      await loadBusinesses().catch(() => {});
      toast(photoError ? `${saved.name} was saved, but the photo was not: ${photoError}` : isNew ? `${saved.name} has been added to the directory.` : `${saved.name} has been updated. Customers will see the change now.`);
      go('#/premises');
    });
  }
  return { title: isNew ? 'Add premises' : 'Update premises', html, after };
}

function pageAccess() {
  if (S.role === 'officer') return accessOfficer();
  const list = ACCESS_REQUESTS;
  const html = head({ crumbs: [['Access Requests']], title: 'Access Requests', desc: 'Ask the project team for delivery windows, temporary signage or a safe walkway to your premises.',
    action: `<a class="btn" href="#/access/new">${icon('plus')}New request</a>` }) +
  body(list.length ? `<div class="stack">${list.map(r => `<article class="card">
      <div class="section-head" style="margin-bottom:6px"><h2 style="font-size:1.15rem">${esc(r.type)} for ${esc(r.bizName)}</h2>${badge(REQ_STATUS[r.status])}</div>
      <p class="small muted" style="margin:0 0 8px">${esc(r.ref)} &middot; for ${esc(fmtDate(r.date))}, ${esc(r.time)} &middot; sent ${esc(fmtDate(r.submitted))}</p>
      <p style="margin:0">${esc(r.details)}</p>
      ${r.status !== 'pending' ? `<div class="callout ${r.status === 'approved' ? 'success' : 'danger'}" style="margin:12px 0 0"><strong>Reply from the project office</strong><p style="margin:4px 0 0">${esc(r.remarks || 'No remarks.')}</p></div>` : '<p class="muted small" style="margin:8px 0 0">Waiting for review. We usually reply within 2 working days.</p>'}
    </article>`).join('')}</div>` : '<p class="empty">You have not made any requests.</p>');
  return { title: 'Access Requests', html };
}

function pageAccessNew() {
  const mine = myBiz();
  const html = head({ crumbs: [['Access Requests', '#/access'], ['New request']], title: 'New access request', desc: 'Tell us what you need and when. A project officer will reply.' }) +
  body(`<form class="form" id="ar-form" novalidate>
      ${selectField({ id: 'ar-biz', label: 'Premises', options: mine.map(b => [b.id, b.name]), required: true, value: mine.length === 1 ? mine[0].id : '' })}
      <fieldset><legend>Type of request</legend>
        ${ACCESS_TYPES.map((t, i) => `<label class="choice choice-card"><input type="radio" name="ar-type" ${i === 0 ? 'id="ar-type"' : ''} value="${t}"><span><strong>${t}</strong><br><span class="small muted">${['A time for a lorry or van to load or unload.', 'A sign on the hoarding to guide customers.', 'A protected path for customers to reach you.', 'Anything else you need.'][i]}</span></span></label>`).join('')}
      </fieldset>
      ${inputField({ id: 'ar-date', label: 'Date needed', type: 'date', required: true, attrs: `min="${penangToday()}"` })}
      <div class="grid g2" style="gap:16px">${inputField({ id: 'ar-from', label: 'From', type: 'time', required: true })}${inputField({ id: 'ar-to', label: 'To', type: 'time', required: true })}</div>
      ${textareaField({ id: 'ar-details', label: 'Details', required: true })}
      <div class="form-actions"><button class="btn" type="submit">Send request</button><a class="btn btn-secondary" href="#/access">Cancel</a></div>
    </form>`);
  function after() {
    $('#ar-form').addEventListener('submit', async e => {
      e.preventDefault();
      const type = ($('input[name=ar-type]:checked') || {}).value, errs = [];
      if (!val('ar-biz')) errs.push({ id: 'ar-biz', msg: 'Choose the premises.' });
      if (!type) errs.push({ id: 'ar-type', msg: 'Choose the type of request.' });
      if (!val('ar-date')) errs.push({ id: 'ar-date', msg: 'Enter the date you need it.' });
      else if (val('ar-date') < penangToday()) errs.push({ id: 'ar-date', msg: 'The date must be today or later.' });
      if (!val('ar-from')) errs.push({ id: 'ar-from', msg: 'Enter the start time.' });
      if (!val('ar-to')) errs.push({ id: 'ar-to', msg: 'Enter the end time.' });
      else if (val('ar-from') && val('ar-to') <= val('ar-from')) errs.push({ id: 'ar-to', msg: 'The end time must be after the start time.' });
      if (!val('ar-details')) errs.push({ id: 'ar-details', msg: 'Tell us the details of your request.' });
      if (!showErrors(e.currentTarget, errs)) return;
      const btn = $('button[type=submit]', e.currentTarget);
      btn.disabled = true;
      let ref;
      try {
        const data = await api('/api/access-requests', { method: 'POST', body: {
          business_id: val('ar-biz'),
          request_type: ACCESS_TYPE_TO_API[type],
          description: val('ar-details'),
          preferred_date: val('ar-date'),
          start_time: val('ar-from'),
          end_time: val('ar-to')
        } });
        ref = data.access_request.reference_no;
      } catch (err) {
        btn.disabled = false;
        toast(err.message);
        return;
      }
      await loadAccessRequests().catch(() => {});
      toast(`Request ${ref} sent. We will reply within 2 working days.`);
      go('#/access');
    });
  }
  return { title: 'New access request', html, after };
}

function pageAccountStatus() {
  const u = user() || {};
  const st = u.status === 'APPROVED' ? 'approved' : u.status === 'REJECTED' ? 'rejected' : 'pending';
  const steps = [
    ['done', 'Registration received', 'We received your business owner registration.'],
    [st === 'pending' ? 'now' : 'done', 'Checking your business details', st === 'pending' ? 'An authority officer is checking that you own or run this premises. This usually takes 2 to 3 working days.' : 'Your details have been checked.'],
    [st === 'approved' ? 'done' : st === 'rejected' ? 'now' : '', st === 'rejected' ? 'Account not approved' : 'Account approved', st === 'approved' ? 'Your account is ready. You can now update your premises.' : st === 'rejected' ? `Details could not be confirmed. Call ${HOTLINE} for help.` : 'You will get a notification when your account is approved.']
  ];
  const html = head({ crumbs: [['Account Status']], title: 'Account Status', desc: 'Your business owner account is being checked.' }) +
  body(`<div class="two-col"><div>
      <ol class="timeline">${steps.map(([c, t, d], i) => `<li class="${c}"><span class="tl-icon">${c === 'done' ? icon('tick') : c === 'now' ? icon('clock') : i + 1}</span>
        <h3>${esc(t)}</h3><p class="muted" style="margin:0">${c === 'done' ? '<span class="sr-only">Done. </span>' : c === 'now' ? '<span class="sr-only">In progress. </span>' : '<span class="sr-only">Not started. </span>'}${esc(d)}</p></li>`).join('')}</ol>
      ${st === 'approved' ? `<button type="button" class="btn btn-success" id="as-go">${icon('check')}Continue to my business account</button>` : ''}
    </div>
    <aside class="panel"><h2>Your registration</h2><dl class="dl"><dt>Name</dt><dd>${esc(u.name || '')}</dd><dt>Email</dt><dd>${esc(u.email || '')}</dd>${u.premisesName ? `<dt>Premises</dt><dd>${esc(u.premisesName)}</dd>` : ''}</dl>
      <hr class="divider"><h3>While you wait</h3><p>You can still use the live map, announcements and the business directory.</p><a class="btn btn-secondary btn-block" href="#/directory">${icon('store')}Business directory</a></aside></div>`);
  function after() { const b = $('#as-go'); if (b) b.addEventListener('click', async () => {
    try { await loadSession(); await loadAllData(); } catch (err) { toast(err.message); }
    go('#/premises');
  }); }
  return { title: 'Account Status', html, after };
}

/* ---------- Project officer ---------- */
function noticeStatusBadge(n) {
  if (n.status === 'draft') return badge({ tone: 'grey', icon: 'edit', label: 'Draft' });
  if (n.status === 'removed') return badge({ tone: 'red', icon: 'stop', label: 'Removed' });
  if (n.status === 'outdated' || timing(n) === 'ended') return badge({ tone: 'grey', icon: 'clock', label: 'Outdated' });
  return badge({ tone: 'green', icon: 'check', label: 'Published' });
}

function pageManage() {
  const list = ANNOUNCEMENTS.slice().sort((a, b) => (a.status === 'draft' ? -1 : 0) - (b.status === 'draft' ? -1 : 0) || b.updated.localeCompare(a.updated));
  const html = head({ crumbs: [['Manage Announcements']], title: 'Manage Announcements', desc: 'Create, edit and publish notices about road closures and works.',
    action: `<a class="btn" href="#/manage/new">${icon('plus')}New announcement</a>` }) +
  body(`<div class="table-wrap"><table class="table"><caption class="sr-only">All announcements</caption>
    <thead><tr><th>Notice no.</th><th>Title</th><th>Type</th><th>Area</th><th>Dates</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${list.map(n => `<tr class="${n.status === 'outdated' || timing(n) === 'ended' || n.status === 'removed' ? 'is-outdated' : ''}"><td>${esc(n.no)}</td><td><a href="#/notice/${esc(n.id)}">${esc(n.title)}</a><br><span class="small muted">Updated ${esc(fmtDateTime(n.updated))}</span></td>
      <td>${typeBadge(n.type)}</td><td>${esc(areaName(n.area))}</td><td>${esc(fmtDate(n.start))}<br>to ${esc(fmtDate(n.end))}</td><td>${noticeStatusBadge(n)}</td>
      <td>${n.status === 'removed' ? '<span class="small muted">Removed by admin</span>' : `<a class="btn btn-secondary btn-sm" href="#/manage/${esc(n.id)}">${icon('edit')}Edit</a>`}</td></tr>`).join('')}</tbody></table></div>`);
  return { title: 'Manage Announcements', html };
}

function pageManageEdit(id) {
  const isNew = !id;
  const n = isNew ? { title: '', type: '', area: '', station: '', location: '', start: '', end: '', hours: '', summary: '', details: '', altRoute: '', lat: null, lng: null, attachments: [], status: 'draft' } : noticeById(id);
  if (!n) return pageNotFound();
  let existingFiles = [];
  let pendingFiles = [];
  const html = head({ crumbs: [['Manage Announcements', '#/manage'], [isNew ? 'New announcement' : 'Edit announcement']], title: isNew ? 'New announcement' : 'Edit announcement',
    desc: isNew ? 'Fill in every section. Save as draft if you are not ready to publish.' : `${n.no} - ${n.title}` }) +
  body(`<form class="form" id="me-form" novalidate style="max-width:820px">
      ${inputField({ id: 'me-title', label: 'Title', required: true, value: n.title })}
      ${selectField({ id: 'me-type', label: 'Type', options: Object.entries(NOTICE_TYPES).map(([k, t]) => [k, t.label]), required: true, value: n.type })}
      <div class="grid g2" style="gap:0 16px">
        ${selectField({ id: 'me-area', label: 'Area', options: AREAS.map(a => [a.id, a.name]), required: true, value: n.area })}
        ${selectField({ id: 'me-station', label: 'Nearest station', options: STATIONS.map(s => [s.id, s.name]), required: true, value: n.station })}</div>
      ${inputField({ id: 'me-loc', label: 'Location', required: true, value: n.location })}
      <div class="grid g2" style="gap:0 16px">
        ${inputField({ id: 'me-start', label: 'Start date', type: 'date', required: true, value: n.start })}
        ${inputField({ id: 'me-end', label: 'End date', type: 'date', required: true, value: n.end })}</div>
      ${inputField({ id: 'me-hours', label: 'Working hours', required: true, value: n.hours })}
      ${textareaField({ id: 'me-summary', label: 'Short summary', required: true, value: n.summary, rows: 2 })}
      ${textareaField({ id: 'me-details', label: 'Description: what is happening', required: true, value: n.details })}
      ${textareaField({ id: 'me-alt', label: 'Alternative route', required: true, value: n.altRoute, rows: 3 })}
      <div class="field"><span class="label" id="me-pin-label">Map pin</span><span class="hint">Click the map where the works are.</span>
        <div class="map-box"><div id="me-map" class="map map-md" role="region" aria-labelledby="me-pin-label"></div></div>
        <input type="text" id="me-pin" readonly aria-label="Pin position" value="${n.lat ? `${n.lat.toFixed(5)}, ${n.lng.toFixed(5)}` : ''}" placeholder="No pin placed yet" style="margin-top:8px"></div>
      <div class="field"><label for="me-files">Attachments</label><span class="hint">PDF or image files, up to 10 MB each.</span>
        <input type="file" id="me-files" multiple accept=".pdf,${PHOTO_TYPES.join(',')}"><ul class="file-list" id="me-filelist"></ul></div>
      <div class="form-actions"><button class="btn" type="submit" value="publish">${icon('megaphone')}Publish</button><button class="btn btn-secondary" type="submit" value="draft">Save as draft</button><a class="btn btn-secondary" href="#/manage">Cancel</a></div>
    </form>`);
  function after() {
    let lat = n.lat, lng = n.lng;
    const m = makeMap('me-map', lat ? { center: [lat, lng], zoom: 15 } : {});
    drawLine(m);
    let mk = lat ? L.marker([lat, lng], { icon: pointIcon() }).addTo(m) : null;
    m.on('click', e => {
      lat = e.latlng.lat; lng = e.latlng.lng;
      if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng, { icon: pointIcon() }).addTo(m);
      $('#me-pin').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      const ns = nearestStation(lat, lng);
      if (!val('me-station')) $('#me-station').value = ns.id;
      if (!val('me-area')) $('#me-area').value = ns.area;
    });
    const fmtSize = bytes => bytes > 1e6 ? (bytes / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1e3)) + ' KB';
    const drawFiles = () => {
      const exHtml = existingFiles.map((f, i) => `<li>${icon('clip')}<span style="flex:1">${esc(f.name)} <span class="muted small">(${esc(f.size)})</span></span><button type="button" class="btn btn-secondary btn-sm" data-rm-ex="${i}">${icon('trash')}Remove</button></li>`).join('');
      const newHtml = pendingFiles.map((f, i) => `<li>${icon('clip')}<span style="flex:1">${esc(f.name)} <span class="muted small">(${fmtSize(f.size)}, pending upload)</span></span><button type="button" class="btn btn-secondary btn-sm" data-rm-new="${i}">${icon('trash')}Remove</button></li>`).join('');
      $('#me-filelist').innerHTML = exHtml + newHtml;
      $$('[data-rm-ex]').forEach(b => b.addEventListener('click', async () => {
        const idx = +b.dataset.rmEx, f = existingFiles[idx];
        try {
          await api(`/api/announcements/${encodeURIComponent(id)}/attachments/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
          existingFiles.splice(idx, 1);
          drawFiles();
          toast('Attachment deleted.');
        } catch (err) { toast(err.message); }
      }));
      $$('[data-rm-new]').forEach(b => b.addEventListener('click', () => { pendingFiles.splice(+b.dataset.rmNew, 1); drawFiles(); }));
    };
    drawFiles();
    if (!isNew) {
      api(`/api/announcements/${encodeURIComponent(id)}`)
        .then(data => {
          existingFiles = (data.attachments || []).map(f => ({ id: f.file_id, name: f.file_name, size: f.file_size, url: f.file_url }));
          drawFiles();
        })
        .catch(() => {});
    }
    $('#me-files').addEventListener('change', e => {
      [...e.target.files].forEach(f => pendingFiles.push(f));
      e.target.value = ''; drawFiles();
    });
    $('#me-form').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const mode = e.submitter ? e.submitter.value : 'publish';
      const errs = [];
      if (!val('me-title')) errs.push({ id: 'me-title', msg: 'Enter a title.' });
      if (mode === 'publish') {
        [['me-type', 'Choose the type of notice.'], ['me-area', 'Choose the area.'], ['me-station', 'Choose the nearest station.'], ['me-loc', 'Enter the location.'],
         ['me-start', 'Enter the start date.'], ['me-end', 'Enter the end date.'], ['me-hours', 'Enter the working hours.'], ['me-summary', 'Enter a short summary.'],
         ['me-details', 'Describe what is happening.'], ['me-alt', 'Enter the alternative route, or write "No change to traffic".']].forEach(([fid, msg]) => { if (!val(fid)) errs.push({ id: fid, msg }); });
        if (val('me-start') && val('me-end') && val('me-end') < val('me-start')) errs.push({ id: 'me-end', msg: 'The end date must be on or after the start date.' });
        if (!lat) errs.push({ id: 'me-pin', msg: 'Click the map to place the pin.' });
      }
      if (!showErrors(form, errs)) return;
      const st = station(val('me-station') || 'komtar');
      const payload = {
        title: val('me-title'),
        type: TYPE_TO_API[val('me-type') || 'schedule'],
        area: val('me-area') || st.area,
        nearest_station: st.id,
        location: val('me-loc') || `${st.name} station`,
        latitude: lat || st.lat,
        longitude: lng || st.lng,
        start_date: val('me-start') || isoToday(),
        end_date: val('me-end') || val('me-start') || isoToday(),
        working_hours: val('me-hours'),
        summary: val('me-summary'),
        description: val('me-details'),
        alternative_route: val('me-alt'),
        status: mode === 'publish' ? 'PUBLISHED' : 'DRAFT'
      };
      try {
        const res = isNew
          ? await api('/api/announcements', { method: 'POST', body: payload })
          : await api(`/api/announcements/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
        const savedId = res.announcement.announcement_id;
        for (const f of pendingFiles) {
          const fd = new FormData();
          fd.append('file', f);
          await api(`/api/announcements/${encodeURIComponent(savedId)}/attachments`, { method: 'POST', body: fd, isForm: true });
        }
        await loadAnnouncements();
        toast(mode === 'publish' ? `Published. "${payload.title}" is now on the live map.` : 'Saved as draft. It is not shown to the public yet.');
        go('#/manage');
      } catch (err) {
        showErrors(form, [{ id: 'me-title', msg: err.message }]);
      }
    });
  }
  return { title: isNew ? 'New announcement' : 'Edit announcement', html, after };
}

function pageConcerns() {
  const html = head({ crumbs: [['Concern Reports']], title: 'Concern Reports' }) +
  body(`<div class="toolbar">
      ${selectField({ id: 'cr-area', label: 'Area', options: AREAS.map(a => [a.id, a.name]), placeholder: 'All areas' })}
      ${selectField({ id: 'cr-type', label: 'Category', options: CONCERN_TYPES.map(t => [t, t]), placeholder: 'All categories' })}
      ${selectField({ id: 'cr-status', label: 'Status', options: Object.entries(REPORT_STATUS).map(([k, s]) => [k, s.label]), placeholder: 'Any status' })}
    </div><div id="cr-groups" class="stack"></div>`);
  function after() {
    const confirmStep = (title, text) => askDialog({ title, text, confirmLabel: 'Confirm' }).then(v => v !== null);
    function item(c) {
      return `<li class="cr-item">
        <div class="cr-main">
          <p class="cr-ref"><strong>${esc(c.ref)}</strong> &middot; ${esc(fmtDate(c.date))} &middot; ${esc(c.location)}</p>
          <div class="cr-reporter"><span><strong>Reporter:</strong> ${esc(c.reporterName)}</span><span><strong>User ID:</strong> ${esc(c.reporter.slice(0, 8).toUpperCase())}</span></div>
          <div class="issue-box"><h3 class="sub-h">Issue description</h3><p>${esc(c.desc)}</p>
            <p class="small muted" style="margin:8px 0 0">Happened on ${esc(fmtDateTime(c.happened))}</p>${mediaBox(c)}</div>
          <p class="cr-status"><strong>Current status:</strong> ${badge(REPORT_STATUS[c.status])}</p>
          <details class="cr-details"><summary>Reply to the reporter (${c.replies.length} so far)</summary>
            ${msgList(c.replies, 'from')}
            <div class="field" style="margin:12px 0 8px"><label for="rep-${esc(c.ref)}" class="sr-only">Reply</label><textarea id="rep-${esc(c.ref)}" rows="3" placeholder="Write a reply to the reporter"></textarea></div>
            <button type="button" class="btn btn-sm" data-reply="${esc(c.ref)}">Send reply</button></details>
          <details class="cr-details"><summary>Internal remarks, staff only (${c.internal.length})</summary>
            ${msgList(c.internal, 'by')}
            <div class="field" style="margin:12px 0 8px"><label for="int-${esc(c.ref)}" class="sr-only">Internal remark</label><textarea id="int-${esc(c.ref)}" rows="2" placeholder="Visible to staff only"></textarea></div>
            <button type="button" class="btn btn-secondary btn-sm" data-internal="${esc(c.ref)}">Add remark</button></details>
        </div>
        <div class="cr-side"><label for="st-${esc(c.ref)}">Change status:</label>
          <select id="st-${esc(c.ref)}" data-status="${esc(c.ref)}">
            ${c.status === 'received' ? '<option value="" selected disabled>Select status</option>' : ''}
            <option value="review" ${c.status === 'review' ? 'selected' : ''}>Under review</option>
            <option value="resolved" ${c.status === 'resolved' ? 'selected' : ''}>Closed</option></select></div></li>`;
    }
    // Save to the API, then reload so the page shows what is really stored
    async function save(path, method, payload, done) {
      try {
        await api(path, { method, body: payload });
        await loadConcerns();
        toast(done);
        return true;
      } catch (err) { toast(err.message); return false; }
    }
    function draw() {
      const area = val('cr-area'), type = val('cr-type'), status = val('cr-status');
      const groups = concernGroups(CONCERNS.filter(c => (!area || c.area === area) && (!type || c.type === type) && (!status || c.status === status)));
      $('#cr-groups').innerHTML = groups.length ? groups.map(g => `<section class="card cr-group">
        <div class="section-head" style="margin-bottom:12px"><h2 style="font-size:var(--fs-h3)">${esc(g.type)} in ${esc(areaName(g.area))} <span class="muted" style="font-weight:400">(${g.items.length} ${g.items.length === 1 ? 'report' : 'reports'})</span></h2>
          ${g.items.length >= 3 ? badge({ tone: 'red', icon: 'warn', label: 'High priority' }) : ''}</div>
        <ul class="cr-list">${g.items.map(item).join('')}</ul></section>`).join('')
        : '<p class="empty">No reports match these filters.</p>';
      $$('[data-status]').forEach(s => s.addEventListener('change', async () => {
        const c = CONCERNS.find(x => x.ref === s.dataset.status), next = s.value;
        const ok = await confirmStep(`Change status of ${c.ref}?`, `The status will change to <strong>${esc(REPORT_STATUS[next].label)}</strong> and the reporter will be told.`);
        if (!ok) { s.value = c.status === 'received' ? '' : c.status; s.focus(); return; }
        await save(`/api/feedback/${c.id}/status`, 'PATCH', { status: REPORT_STATUS_TO_API[next] }, `${c.ref} marked as ${REPORT_STATUS[next].label}.`);
        if (!s.isConnected) return;
        draw();
        const again = $(`#st-${CSS.escape(c.ref)}`); if (again) again.focus();
      }));
      $$('[data-reply]').forEach(b => b.addEventListener('click', async () => {
        const c = CONCERNS.find(x => x.ref === b.dataset.reply), t = $(`#rep-${CSS.escape(c.ref)}`);
        if (!t.value.trim()) { t.setAttribute('aria-invalid', 'true'); t.focus(); toast('Type a reply before sending.'); return; }
        if (!await confirmStep('Send this reply?', `The reporter of ${esc(c.ref)} will see this reply.`)) { b.focus(); return; }
        b.disabled = true;
        const ok = await save(`/api/feedback/${c.id}/responses`, 'POST', { message: t.value.trim() }, `Reply sent for ${c.ref}.`);
        b.disabled = false;
        if (ok && b.isConnected) draw();
      }));
      $$('[data-internal]').forEach(b => b.addEventListener('click', async () => {
        const c = CONCERNS.find(x => x.ref === b.dataset.internal), t = $(`#int-${CSS.escape(c.ref)}`);
        if (!t.value.trim()) { t.setAttribute('aria-invalid', 'true'); t.focus(); toast('Type a remark before adding it.'); return; }
        if (!await confirmStep('Add this internal remark?', 'Only staff can see internal remarks. The reporter will not see it.')) { b.focus(); return; }
        b.disabled = true;
        const ok = await save(`/api/feedback/${c.id}/remarks`, 'POST', { content: t.value.trim() }, `Internal remark added to ${c.ref}.`);
        b.disabled = false;
        if (ok && b.isConnected) draw();
      }));
    }
    ['cr-area', 'cr-type', 'cr-status'].forEach(id => $('#' + id).addEventListener('change', draw));
    draw();
  }
  return { title: 'Concern Reports', html, after };
}

function accessOfficer() {
  const order = { pending: 0, approved: 1, rejected: 2 };
  const list = ACCESS_REQUESTS.slice().sort((a, b) => order[a.status] - order[b.status] || a.date.localeCompare(b.date));
  const html = head({ crumbs: [['Access Requests']], title: 'Access Requests', desc: 'Requests from business owners. Pending requests are shown first.' }) +
  body(`<div class="table-wrap"><table class="table"><caption class="sr-only">Access requests</caption>
    <thead><tr><th>Request</th><th>Business</th><th>Type</th><th>Needed on</th><th>Sent</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>${list.map(r => `<tr><td>${esc(r.ref)}</td><td>${esc(r.bizName)}<br><span class="small muted">${esc(r.ownerName)}</span></td><td>${esc(r.type)}</td>
      <td>${esc(fmtDate(r.date))}<br><span class="small muted">${esc(r.time)}</span></td><td>${esc(fmtDate(r.submitted))}</td><td>${badge(REQ_STATUS[r.status])}</td>
      <td><a class="btn ${r.status === 'pending' ? '' : 'btn-secondary'} btn-sm" href="#/access/${r.id}">${r.status === 'pending' ? 'Review' : 'View'}</a></td></tr>`).join('')}</tbody></table></div>`);
  return { title: 'Access Requests', html };
}

function pageAccessReview(id) {
  const r = ACCESS_REQUESTS.find(x => x.id === id);
  if (!r) return pageNotFound();
  const html = head({ crumbs: [['Access Requests', '#/access'], [r.ref]], title: `Review request ${r.ref}`, desc: `${r.type} for ${r.bizName}.`, keep: true }) +
  body(`<div class="two-col"><div>
      <div style="margin-bottom:16px">${badge(REQ_STATUS[r.status])}</div>
      <dl class="dl panel" style="margin-bottom:24px">
        <dt>Business</dt><dd>${bizById(r.biz) ? `<a href="#/business/${r.biz}">${esc(r.bizName)}</a>` : esc(r.bizName)}<br><span class="small">${esc(r.bizAddress)}</span></dd>
        <dt>Owner</dt><dd>${esc(r.ownerName)}</dd><dt>Type</dt><dd>${esc(r.type)}</dd>
        <dt>Needed on</dt><dd>${esc(fmtDate(r.date, true))}, ${esc(r.time)}</dd><dt>Sent</dt><dd>${esc(fmtDate(r.submitted))}</dd>
        <dt>Details</dt><dd>${esc(r.details)}</dd></dl>
      ${r.status === 'pending' ? `<form id="rv-form" class="form" novalidate>
        ${textareaField({ id: 'rv-remarks', label: 'Remarks to the business owner', hint: 'Required if you reject.' })}
        <div class="form-actions"><button class="btn btn-success" type="submit" value="approved">${icon('check')}Approve</button><button class="btn btn-danger" type="submit" value="rejected">${icon('stop')}Reject</button><a class="btn btn-secondary" href="#/access">Back to the list</a></div></form>`
      : `<div class="callout ${r.status === 'approved' ? 'success' : 'danger'}"><strong>Remarks sent</strong><p style="margin:4px 0 0">${esc(r.remarks || 'No remarks.')}</p></div><a class="btn btn-secondary" href="#/access">${icon('back')}Back to the list</a>`}
    </div><aside class="panel"><h2>Works near this premises</h2>
      <ul class="task-list" style="background:#fff">${activeNotices().filter(n => n.area === r.area).map(n => `<li><span class="grow"><a href="#/notice/${n.id}">${esc(n.title)}</a><br><span class="small muted">${esc(n.hours)}</span></span></li>`).join('') || '<li>No active notices.</li>'}</ul></aside></div>`);
  function after() {
    const f = $('#rv-form');
    if (!f) return;
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const decision = e.submitter ? e.submitter.value : 'approved';
      const remarks = val('rv-remarks');
      if (!showErrors(f, decision === 'rejected' && !remarks ? [{ id: 'rv-remarks', msg: 'Enter remarks to reject. The business owner needs to know why.' }] : [])) return;
      const buttons = $$('button', f);
      buttons.forEach(b => { b.disabled = true; });
      try {
        await api(`/api/access-requests/${encodeURIComponent(r.id)}/review`, { method: 'PATCH', body: { status: decision.toUpperCase(), officer_remarks: remarks } });
      } catch (err) {
        buttons.forEach(b => { b.disabled = false; });
        toast(err.message);
        return;
      }
      await loadAccessRequests().catch(() => {});
      toast(`Request ${r.ref} ${decision}. The business owner has been told.`);
      go('#/access');
    });
  }
  return { title: `Review ${r.ref}`, html, after };
}

/* ---------- Authority admin ---------- */
function pageModerate() {
  const list = ANNOUNCEMENTS.filter(n => n.status !== 'draft').sort((a, b) => (timing(b) === 'ended') - (timing(a) === 'ended') || b.updated.localeCompare(a.updated));
  const html = head({ crumbs: [['Announcements']], title: 'Announcements', desc: 'Check published notices. Notices that have ended are marked Outdated and can be removed.' }) +
  body(`<div class="table-wrap"><table class="table"><caption class="sr-only">Published announcements</caption>
    <thead><tr><th>Notice no.</th><th>Title</th><th>Area</th><th>Dates</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${list.map(n => `<tr><td>${esc(n.no)}</td><td><a href="#/notice/${esc(n.id)}">${esc(n.title)}</a></td>
      <td>${esc(areaName(n.area))}</td><td>${esc(fmtDate(n.start))}<br>to ${esc(fmtDate(n.end))}</td><td>${noticeStatusBadge(n)}</td>
      <td><div class="btn-row" style="gap:8px"><a class="btn btn-secondary btn-sm" href="#/notice/${esc(n.id)}">View</a><button type="button" class="btn btn-danger btn-sm" data-remove="${esc(n.id)}">${icon('trash')}Delete</button></div></td></tr>`).join('')}</tbody></table></div>`);
  function after() {
    $$('[data-remove]').forEach(b => b.addEventListener('click', async () => {
      const n = noticeById(b.dataset.remove);
      const ok = await askDialog({ title: 'Delete this announcement?', text: `<strong>${esc(n.no)}: ${esc(n.title)}</strong><br>It will be permanently removed from the live map and list. The project officer will be notified.`,
        confirmLabel: 'Delete announcement', danger: true });
      if (ok === null) { b.focus(); return; }
      try {
        await api(`/api/announcements/${encodeURIComponent(n.id)}`, { method: 'DELETE' });
        await loadAnnouncements();
        toast(`${n.no} has been deleted.`);
        render();
      } catch (err) { toast(err.message); }
    }));
  }
  return { title: 'Announcements', html, after };
}

function bars(rows) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="bars">${rows.map(([l, v]) => `<div class="bar-row"><span>${esc(l)}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="display:block;width:${(v / max) * 100}%"></span></span><span class="num">${v}</span></div>`).join('')}</div>`;
}
function weekStart(iso) {
  const d = new Date(iso + 'T00:00:00Z'); const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10);
}
function pageConcernSummary() {
  const byType = CONCERN_TYPES.map(t => [t, CONCERNS.filter(c => c.type === t).length]).filter(r => r[1]).sort((a, b) => b[1] - a[1]);
  const byArea = AREAS.map(a => [a.name, CONCERNS.filter(c => c.area === a.id).length]).sort((a, b) => b[1] - a[1]);
  const first = weekStart(CONCERNS.map(c => c.date).sort()[0] || penangToday());
  const weeks = [];
  for (let d = new Date(first + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= penangToday(); d.setUTCDate(d.getUTCDate() + 7)) weeks.push(d.toISOString().slice(0, 10));
  const perWeek = weeks.map(w => [w, CONCERNS.filter(c => weekStart(c.date) === w).length]);
  const wmax = Math.max(1, ...perWeek.map(w => w[1]));
  const types = byType.map(t => t[0]);
  const high = concernGroups(CONCERNS.filter(c => c.status !== 'resolved')).filter(g => g.items.length >= 3);
  const html = head({ crumbs: [['Feedback Summary']], title: 'Feedback Summary', desc: `All ${CONCERNS.length} concern reports from the public, by type, area and week.` }) +
  body(`
    <div class="grid g2">
      <section class="card"><h2>By type of problem</h2>${byType.length ? bars(byType) : '<p class="empty">No reports yet.</p>'}</section>
      <section class="card"><h2>By area</h2>${bars(byArea)}</section>
    </div>
    <section class="card section"><div class="section-head" style="margin-bottom:4px"><h2 style="margin:0">Weekly Reports</h2>
      <div class="week-filter">${selectField({ id: 'wk-from', label: 'From week', options: weeks.map(w => [w, fmtDate(w)]), value: weeks[0] })}${selectField({ id: 'wk-to', label: 'To week', options: weeks.map(w => [w, fmtDate(w)]), value: weeks[weeks.length - 1] })}</div></div>
      <p class="small muted">Week starting on Monday.</p><div id="wk-chart"></div></section>
    <section class="section"><h2>Feedback Summary by Area and Category</h2><div class="table-wrap"><table class="table"><caption class="sr-only">Number of reports by area and type</caption>
      <thead><tr><th>Area / Category</th>${types.map(t => `<th class="num">${esc(t)}</th>`).join('')}<th class="num">Total</th></tr></thead>
      <tbody>${AREAS.map(a => { const row = types.map(t => CONCERNS.filter(c => c.area === a.id && c.type === t).length);
        return `<tr><th scope="row" style="background:#fff">${esc(a.name)}</th>${row.map(v => `<td class="num">${v >= 3 ? `<strong style="color:var(--red)">${v}</strong>` : v || '<span class="muted">0</span>'}</td>`).join('')}<td class="num"><strong>${row.reduce((x, y) => x + y, 0)}</strong></td></tr>`; }).join('')}
      <tr><th scope="row">Total</th>${types.map(t => `<td class="num"><strong>${CONCERNS.filter(c => c.type === t).length}</strong></td>`).join('')}<td class="num"><strong>${CONCERNS.length}</strong></td></tr></tbody></table></div>
      <p class="small muted" style="margin-top:8px">Numbers in red show 3 or more reports (high priority).</p></section>`);
  function after() {
    const draw = () => {
      let a = val('wk-from'), b = val('wk-to');
      if (a > b) [a, b] = [b, a];
      const rows = perWeek.filter(([w]) => w >= a && w <= b);
      const mx = Math.max(1, ...rows.map(r => r[1]));
      $('#wk-chart').innerHTML = `<div class="cols" role="img" aria-label="Reports per week: ${rows.map(([w, v]) => `${fmtDate(w)}: ${v}`).join(', ')}">${rows.map(([, v]) => `<div class="col"><span class="v">${v}</span><span class="bar" style="height:${(v / mx) * 85}%"></span></div>`).join('')}</div>
        <div class="col-labels" aria-hidden="true">${rows.map(([w]) => `<span>${esc(fmtDate(w).replace(/ \d{4}$/, ''))}</span>`).join('')}</div>`;
    };
    ['wk-from', 'wk-to'].forEach(id => $('#' + id).addEventListener('change', draw));
    draw();
  }
  return { title: 'Feedback Summary', html, after };
}

function pageBusinessSummary() {
  const rows = AREAS.map(a => {
    const bs = BUSINESSES.filter(b => b.area === a.id);
    const c = s => bs.filter(b => b.status === s).length;
    return { a, open: c('open'), limited: c('limited'), closed: c('closed'), total: bs.length, pending: ACCESS_REQUESTS.filter(r => r.status === 'pending' && r.area === a.id).length };
  });
  const sum = k => rows.reduce((x, r) => x + r[k], 0);
  const html = head({ crumbs: [['Business Impact Summary']], title: 'Business Impact Summary', desc: 'How the works affect businesses in each area.' }) +
  body(`<div class="grid g4">${statCard('', sum('open'), 'Open', '', 'ok')}${statCard('', sum('limited'), 'Limited Access', '', 'warn')}${statCard('', sum('closed'), 'Temporarily Closed', '', 'alert')}${statCard('', sum('pending'), 'Pending access requests', '', 'warn')}</div>
    <section class="section"><div class="table-wrap"><table class="table"><caption class="sr-only">Businesses by area</caption>
      <thead><tr><th>Area</th><th class="num">${icon('check')} Open</th><th class="num">${icon('warn')} Limited Access</th><th class="num">${icon('stop')} Temporarily Closed</th><th class="num">Total</th><th class="num">Pending requests</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row" style="background:#fff"><a href="#/directory">${esc(r.a.name)}</a></th><td class="num">${r.open}</td><td class="num">${r.limited}</td><td class="num">${r.closed ? `<strong style="color:var(--red)">${r.closed}</strong>` : 0}</td><td class="num">${r.total}</td><td class="num">${r.pending}</td></tr>`).join('')}
      <tr><th scope="row">Total</th><td class="num"><strong>${sum('open')}</strong></td><td class="num"><strong>${sum('limited')}</strong></td><td class="num"><strong>${sum('closed')}</strong></td><td class="num"><strong>${sum('total')}</strong></td><td class="num"><strong>${sum('pending')}</strong></td></tr></tbody></table></div></section>
    <section class="section"><h2>Businesses not fully open</h2><div class="grid g3">${BUSINESSES.filter(b => b.status !== 'open').map(bizCard).join('')}</div></section>`);
  return { title: 'Business Impact Summary', html };
}

function pageApprovals() {
  const html = head({ crumbs: [['Account Approvals']], title: 'Account Approvals', desc: 'Business owners and project officers waiting for their accounts to be approved.' }) +
    body('<div id="ap-list"><p class="muted">Loading pending accounts...</p></div>');
  function after() {
    const card = a => {
      const isBiz = a.role === 'BUSINESS_OWNER';
      return `<article class="card"><div class="section-head" style="margin-bottom:6px"><h3 style="margin:0">${esc(a.name)}</h3>
          ${badge({ tone: 'amber', icon: 'clock', label: 'Waiting' })}</div>
        <dl class="dl small" style="margin-bottom:14px"><dt>Email</dt><dd>${esc(a.email)}</dd>
          ${isBiz ? `<dt>Premises</dt><dd>${esc(a.premises_name || '-')}</dd>`
            : `<dt>Officer ID</dt><dd>${esc(a.officer_id || '-')} ${a.officer_id_verified ? badge({ tone: 'green', icon: 'check', label: 'ID found in staff list' }) : badge({ tone: 'red', icon: 'stop', label: 'ID not found in staff list' })}</dd>`}</dl>
        <div class="btn-row"><button type="button" class="btn btn-success" data-approve="${esc(a.user_id)}" data-name="${esc(a.name)}">${icon('check')}Approve</button><button type="button" class="btn btn-danger" data-reject="${esc(a.user_id)}" data-name="${esc(a.name)}">${icon('stop')}Reject</button></div></article>`;
    };
    async function load() {
      const box = $('#ap-list');
      if (!box) return;
      try {
        const data = await api('/api/admin/pending-accounts');
        const list = data.accounts || [];
        const sect = (role, title) => {
          const l = list.filter(a => a.role === role);
          return `<section class="section"><h2>${title} <span class="muted" style="font-weight:400">(${l.length} waiting)</span></h2>${l.length ? `<div class="grid g2">${l.map(card).join('')}</div>` : '<p class="empty">None.</p>'}</section>`;
        };
        box.innerHTML = sect('BUSINESS_OWNER', 'Business owners') + sect('PROJECT_OFFICER', 'Project officers');
        $$('[data-approve]', box).forEach(b => b.addEventListener('click', async () => {
          try {
            await api(`/api/admin/pending-accounts/${encodeURIComponent(b.dataset.approve)}/approve`, { method: 'POST' });
            toast(`${b.dataset.name} has been approved.`);
            load();
          } catch (err) { toast(err.message); }
        }));
        $$('[data-reject]', box).forEach(b => b.addEventListener('click', async () => {
          const why = await askDialog({ title: `Reject ${b.dataset.name}?`, text: 'The person will be notified with your reason.', confirmLabel: 'Reject account', danger: true, reasonLabel: 'Reason', reasonRequired: true });
          if (why === null) { b.focus(); return; }
          try {
            await api(`/api/admin/pending-accounts/${encodeURIComponent(b.dataset.reject)}/reject`, { method: 'POST', body: { reason: why } });
            toast(`${b.dataset.name} has been rejected.`);
            load();
          } catch (err) { toast(err.message); }
        }));
      } catch (err) {
        box.innerHTML = `<p class="empty">${esc(err.message)}</p>`;
      }
    }
    load();
  }
  return { title: 'Account Approvals', html, after };
}

/* ---------- Authority admin: registered users (view + deactivate) ---------- */
function pageUsers() {
  const html = head({ crumbs: [['Registered Users']], title: 'Registered Users', desc: 'Everyone with a FuturePenang account. Deactivate accounts that are misused or no longer needed.' }) +
  body(`<div class="toolbar" role="search">
      <div class="field"><label for="u-q">Search by name or email</label><input type="search" id="u-q"></div>
      ${selectField({ id: 'u-role', label: 'Account type', options: ['community', 'business', 'officer', 'admin'].map(r => [r, ROLES[r]]), placeholder: 'All types' })}
      ${selectField({ id: 'u-status', label: 'Status', options: [['active', 'Active'], ['deactivated', 'Deactivated']], placeholder: 'Any status' })}
    </div>
    <p class="result-count" id="u-count" aria-live="polite"></p>
    <div class="table-wrap"><table class="table"><caption class="sr-only">Registered users</caption>
      <thead><tr><th>Name</th><th>Email</th><th>Account type</th><th>Phone</th><th>Status</th><th>Action</th></tr></thead>
      <tbody id="u-body"><tr><td colspan="6" class="muted">Loading users...</td></tr></tbody></table></div>`);
  function after() {
    let users = [];
    function draw() {
      const q = val('u-q').toLowerCase(), role = val('u-role'), status = val('u-status');
      const list = users.filter(u => {
        const rKey = ROLE_FROM_API[u.role] || '';
        const sKey = u.account_status === 'APPROVED' ? 'active' : 'deactivated';
        return (!q || (u.name + ' ' + u.email).toLowerCase().includes(q)) && (!role || rKey === role) && (!status || sKey === status);
      });
      $('#u-count').textContent = `${list.length} ${list.length === 1 ? 'account' : 'accounts'} found`;
      $('#u-body').innerHTML = list.map(u => {
        const active = u.account_status === 'APPROVED';
        const st = active ? badge({ tone: 'green', icon: 'check', label: 'Active' }) : badge({ tone: 'red', icon: 'stop', label: 'Deactivated' });
        const self = user() && u.user_id === user().id;
        const action = self ? '<span class="small muted">Your account</span>'
          : active ? `<button type="button" class="btn btn-danger btn-sm" data-deact="${esc(u.user_id)}">Deactivate</button>`
          : `<button type="button" class="btn btn-secondary btn-sm" data-react="${esc(u.user_id)}">Reactivate</button>`;
        return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(ROLES[ROLE_FROM_API[u.role]] || u.role)}</td><td>${esc(u.phone_number || '-')}</td><td>${st}</td><td>${action}</td></tr>`;
      }).join('') || '<tr><td colspan="6" class="muted">No accounts match these filters.</td></tr>';
      $$('[data-deact]').forEach(b => b.addEventListener('click', async () => {
        const u = users.find(x => x.user_id === b.dataset.deact);
        const why = await askDialog({ title: `Deactivate ${u.name}?`, text: 'They will not be able to log in. You can reactivate the account later.', confirmLabel: 'Deactivate account', danger: true, reasonLabel: 'Reason', reasonRequired: true });
        if (why === null) { b.focus(); return; }
        try {
          await api(`/api/admin/users/${encodeURIComponent(u.user_id)}/deactivate`, { method: 'PATCH', body: { reason: why } });
          u.account_status = 'DEACTIVATED';
          toast(`${u.name} has been deactivated.`);
          draw();
        } catch (err) { toast(err.message); }
      }));
      $$('[data-react]').forEach(b => b.addEventListener('click', async () => {
        const u = users.find(x => x.user_id === b.dataset.react);
        try {
          await api(`/api/admin/users/${encodeURIComponent(u.user_id)}/reactivate`, { method: 'PATCH' });
          u.account_status = 'APPROVED';
          toast(`${u.name} has been reactivated.`);
          draw();
        } catch (err) { toast(err.message); }
      }));
    }
    $('#u-q').addEventListener('input', draw);
    ['u-role', 'u-status'].forEach(id => $('#' + id).addEventListener('change', draw));
    api('/api/admin/users')
      .then(data => { users = data.users || []; draw(); })
      .catch(err => { $('#u-body').innerHTML = `<tr><td colspan="6" class="muted">${esc(err.message)}</td></tr>`; });
  }
  return { title: 'Registered Users', html, after };
}
