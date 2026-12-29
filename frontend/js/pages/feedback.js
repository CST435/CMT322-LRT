/* Module 3: report a problem, tickets, concern reports and the feedback summary. */

function myReports() { const u = user(); return u ? CONCERNS.filter(c => c.reporter === u.id) : []; }

function concernGroups(list = CONCERNS) {
  const g = {};
  list.forEach(c => { const k = `${c.type}|${c.area}`; (g[k] = g[k] || { type: c.type, area: c.area, items: [] }).items.push(c); });
  return Object.values(g).sort((a, b) => b.items.length - a.items.length || maxDate(b) .localeCompare(maxDate(a)));
}

function maxDate(g) { return g.items.map(c => c.date).sort().pop(); }
function mediaThumb(p) { return p.video ? `<video src="${esc(p.url)}" controls muted aria-label="Video: ${esc(p.name)}"></video>` : `<img src="${esc(p.url)}" alt="Photo: ${esc(p.name)}">`; }
function mediaBox(c) { return c.media.length ? `<div class="thumbs">${c.media.map(m => `<a href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="Open the ${m.video ? 'video' : 'photo'} in a new tab">${mediaThumb(m)}</a>`).join('')}</div>` : ''; }

function msgList(items, who) {
  return items.length ? `<ul class="msg-list">${items.map(r => `<li class="msg"><p class="msg-head"><strong>${esc(r[who])}</strong> <span>${esc(fmtDate(r.date))}${r.time ? `, ${esc(fmt12(r.time))}` : ''}</span></p><p>${esc(r.text)}</p></li>`).join('')}</ul>` : '';
}

function replyThread(replies) {
  if (!replies.length) return '<p class="muted small" style="margin:8px 0 0">No reply yet. We aim to reply within 3 working days.</p>';
  return `<h3 class="sub-h">Replies</h3>${msgList(replies, 'from')}`;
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
    ${list.length ? `<ul class="task-list">${rows}</ul>` : emptyState('You have no tickets yet. If something from the works is causing a problem, <a href="#/report">report it</a>.')}
  </section>`;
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
    <div class="stack" id="tk-list">${list.map(card).join('')}</div>${emptyState('No tickets with this status.', 'id="tk-none" hidden')}`
    : emptyState('You have no tickets yet. <a href="#/report">Report a problem</a>'));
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
      ${failed ? callout(`${failed} photo or video file(s) could not be uploaded. Your report was still sent.`) : ''}
      <h2 style="margin-top:28px">What happens next</h2>
      <ol><li>A project officer reads your report and checks the site.</li><li>We reply in Your Tickets, and you get a notification.</li><li>The report is marked Closed when the problem is fixed.</li></ol>
      <div class="btn-row"><a class="btn" href="#/tickets">${icon('list')}View your tickets</a><a class="btn btn-secondary" href="#/">${icon('map')}Back to the live map</a><button type="button" class="btn btn-secondary" id="rp-again">Report another problem</button></div>`;
    $('#rp-done').focus();
    $('#rp-again').addEventListener('click', () => { S.report = newReport(); reportStep(true); });
  });
  if (focus) { const p = $('.progress p', el); if (p) { p.tabIndex = -1; p.focus(); } }
}

function pageConcerns() {
  const html = head({ crumbs: [['Concern Reports']], title: 'Concern Reports' }) +
  body(`<div class="toolbar">
      ${areaSelect({ id: 'cr-area', placeholder: 'All areas' })}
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
        : emptyState('No reports match these filters.');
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
      <section class="card"><h2>By type of problem</h2>${byType.length ? bars(byType) : emptyState('No reports yet.')}</section>
      <section class="card"><h2>By area</h2>${bars(byArea)}</section>
    </div>
    <section class="card section"><div class="section-head" style="margin-bottom:4px"><h2 style="margin:0">Weekly Reports</h2>
      <div class="week-filter">${selectField({ id: 'wk-from', label: 'From week', options: weeks.map(w => [w, fmtDate(w)]), value: weeks[0] })}${selectField({ id: 'wk-to', label: 'To week', options: weeks.map(w => [w, fmtDate(w)]), value: weeks[weeks.length - 1] })}</div></div>
      <p class="small muted">Week starting on Monday.</p><div id="wk-chart"></div></section>
    <section class="section"><h2>Feedback Summary by Area and Category</h2>${dataTable({ caption: 'Number of reports by area and type',
      columns: ['Area / Category', ...types.map(t => [esc(t), 'num']), ['Total', 'num']],
      rows: `${AREAS.map(a => { const row = types.map(t => CONCERNS.filter(c => c.area === a.id && c.type === t).length);
        return `<tr><th scope="row" style="background:#fff">${esc(a.name)}</th>${row.map(v => `<td class="num">${v >= 3 ? `<strong style="color:var(--red)">${v}</strong>` : v || '<span class="muted">0</span>'}</td>`).join('')}<td class="num"><strong>${row.reduce((x, y) => x + y, 0)}</strong></td></tr>`; }).join('')}
      <tr><th scope="row">Total</th>${types.map(t => `<td class="num"><strong>${CONCERNS.filter(c => c.type === t).length}</strong></td>`).join('')}<td class="num"><strong>${CONCERNS.length}</strong></td></tr>` })}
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
