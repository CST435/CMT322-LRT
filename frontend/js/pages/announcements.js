/* Module 2: live map, notices, and managing announcements. */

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
        ${emptyState('No notices of this type right now.', 'id="notice-empty" hidden style="margin:16px"')}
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

function pageNews(q) {
  const typeOpts = Object.entries(NOTICE_TYPES).map(([k, t]) => [k, t.plural]);
  const html = head({ crumbs: [['Road Closures & News']], title: 'Road Closures & News', desc: 'All announcements about road closures, detours, walkway changes and work schedules on the Mutiara Line.',
    action: S.role === 'officer' ? `<a class="btn" href="#/manage/new">${icon('plus')}New announcement</a>` : '' }) +
  body(`<div class="toolbar" role="search">
      ${areaSelect({ id: 'f-area', value: q.area || '', placeholder: 'All areas' })}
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

function pageNotice(id) {
  const n = noticeById(id);
  if (!n || n.status === 'draft' && S.role !== 'officer') return pageNotFound();
  const removed = n.status === 'removed';
  const html = head({ crumbs: [['Road Closures & News', '#/news'], [n.title]], title: n.title, desc: n.summary, keep: true }) +
  body(`${removed ? callout('<strong>This announcement has been removed.</strong> It is shown here for the record only.', 'danger') : ''}
    ${timing(n) === 'ended' ? callout('<strong>This notice has ended.</strong> The works described here are finished.', 'warn') : ''}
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
      <h2>Alternative route</h2>${callout(`${icon('route')} ${esc(n.altRoute)}`)}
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
  body(`${dataTable({ caption: 'All announcements',
      columns: ['Notice no.', 'Title', 'Type', 'Area', 'Dates', 'Status', 'Actions'],
      rows: `${list.map(n => `<tr class="${n.status === 'outdated' || timing(n) === 'ended' || n.status === 'removed' ? 'is-outdated' : ''}"><td>${esc(n.no)}</td><td><a href="#/notice/${esc(n.id)}">${esc(n.title)}</a><br><span class="small muted">Updated ${esc(fmtDateTime(n.updated))}</span></td>
      <td>${typeBadge(n.type)}</td><td>${esc(areaName(n.area))}</td><td>${esc(fmtDate(n.start))}<br>to ${esc(fmtDate(n.end))}</td><td>${noticeStatusBadge(n)}</td>
      <td>${n.status === 'removed' ? '<span class="small muted">Removed by admin</span>' : `<a class="btn btn-secondary btn-sm" href="#/manage/${esc(n.id)}">${icon('edit')}Edit</a>`}</td></tr>`).join('')}` })}`);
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
        ${areaSelect({ id: 'me-area', required: true, value: n.area })}
        ${stationSelect({ id: 'me-station', required: true, value: n.station })}</div>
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
        start_date: val('me-start') || penangToday(),
        end_date: val('me-end') || val('me-start') || penangToday(),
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

function pageModerate() {
  const list = ANNOUNCEMENTS.filter(n => n.status !== 'draft').sort((a, b) => (timing(b) === 'ended') - (timing(a) === 'ended') || b.updated.localeCompare(a.updated));
  const html = head({ crumbs: [['Announcements']], title: 'Announcements', desc: 'Check published notices. Notices that have ended are marked Outdated and can be removed.' }) +
  body(`${dataTable({ caption: 'Published announcements',
      columns: ['Notice no.', 'Title', 'Area', 'Dates', 'Status', 'Actions'],
      rows: `${list.map(n => `<tr><td>${esc(n.no)}</td><td><a href="#/notice/${esc(n.id)}">${esc(n.title)}</a></td>
      <td>${esc(areaName(n.area))}</td><td>${esc(fmtDate(n.start))}<br>to ${esc(fmtDate(n.end))}</td><td>${noticeStatusBadge(n)}</td>
      <td><div class="btn-row" style="gap:8px"><a class="btn btn-secondary btn-sm" href="#/notice/${esc(n.id)}">View</a><button type="button" class="btn btn-danger btn-sm" data-remove="${esc(n.id)}">${icon('trash')}Delete</button></div></td></tr>`).join('')}` })}`);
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
