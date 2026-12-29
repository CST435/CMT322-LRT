/* Dashboards for each role. They show figures from every module. */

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
