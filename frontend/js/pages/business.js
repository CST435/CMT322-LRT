/* Module 4: business directory, premises and access requests. */

function myBiz() { return BUSINESSES.filter(b => b.mine); }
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
    ${list.length ? `<ul class="task-list">${rows}</ul>` : emptyState('You have no access requests yet. <a href="#/access/new">Make a request</a>.')}
  </section>`;
}

function pageDirectory(q) {
  const html = head({ crumbs: [['Business Directory']], title: 'View Business Directory', desc: 'Shops and services near the works, whether they are open and how to reach them.',
    action: S.role === 'business' ? `<a class="btn" href="#/premises">${icon('building')}Update my premises</a>` : '' }) +
  body(`<div class="toolbar" role="search">
      <div class="field"><label for="f-q">Search by name or type of business</label><input type="search" id="f-q" placeholder="For example: clinic, bakery" value="${esc(q.q || '')}"></div>
      ${areaSelect({ id: 'f-area', value: q.area || '', placeholder: 'All areas' })}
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
      const none = emptyState('No businesses match your search. Check the spelling or choose "All areas".', 'style="grid-column:1/-1"');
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
      ${callout(`<div${bizNote(b) ? ' style="margin-bottom:6px"' : ''}>${badge(st)}</div>${esc(bizNote(b))}`, { open: 'success', limited: 'warn', closed: 'danger' }[b.status])}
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

function pagePremises() {
  const mine = myBiz();
  const html = head({ crumbs: [['My Premises']], title: 'My Premises', desc: 'Keep your status, access route and parking up to date so customers can find you.',
    action: `<a class="btn" href="#/premises/new">${icon('plus')}Add another premises</a>` }) +
  body(`<div class="grid g2">${mine.map(b => `<article class="card biz-card">
      <div>${badge(BIZ_STATUS[b.status])}</div><h3><a href="#/business/${b.id}">${esc(b.name)}</a></h3>
      ${b.listed ? `<div class="meta">${esc(b.address)}</div>` : callout('Not in the directory yet. Update this premises and add its address to list it.', 'warn', 'style="margin:8px 0"')}${bizNote(b) ? `<p class="note">${esc(bizNote(b))}</p>` : ''}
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
      ${stationSelect({ id: 'pe-station', required: true, value: placed ? b.station : '' })}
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
      ${r.status !== 'pending' ? callout(`<strong>Reply from the project office</strong><p style="margin:4px 0 0">${esc(r.remarks || 'No remarks.')}</p>`, r.status === 'approved' ? 'success' : 'danger', 'style="margin:12px 0 0"') : '<p class="muted small" style="margin:8px 0 0">Waiting for review. We usually reply within 2 working days.</p>'}
    </article>`).join('')}</div>` : emptyState('You have not made any requests.'));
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

function accessOfficer() {
  const order = { pending: 0, approved: 1, rejected: 2 };
  const list = ACCESS_REQUESTS.slice().sort((a, b) => order[a.status] - order[b.status] || a.date.localeCompare(b.date));
  const html = head({ crumbs: [['Access Requests']], title: 'Access Requests', desc: 'Requests from business owners. Pending requests are shown first.' }) +
  body(`${dataTable({ caption: 'Access requests',
      columns: ['Request', 'Business', 'Type', 'Needed on', 'Sent', 'Status', 'Action'],
      rows: `${list.map(r => `<tr><td>${esc(r.ref)}</td><td>${esc(r.bizName)}<br><span class="small muted">${esc(r.ownerName)}</span></td><td>${esc(r.type)}</td>
      <td>${esc(fmtDate(r.date))}<br><span class="small muted">${esc(r.time)}</span></td><td>${esc(fmtDate(r.submitted))}</td><td>${badge(REQ_STATUS[r.status])}</td>
      <td><a class="btn ${r.status === 'pending' ? '' : 'btn-secondary'} btn-sm" href="#/access/${r.id}">${r.status === 'pending' ? 'Review' : 'View'}</a></td></tr>`).join('')}` })}`);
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
      : `${callout(`<strong>Remarks sent</strong><p style="margin:4px 0 0">${esc(r.remarks || 'No remarks.')}</p>`, r.status === 'approved' ? 'success' : 'danger')}<a class="btn btn-secondary" href="#/access">${icon('back')}Back to the list</a>`}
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

function pageBusinessSummary() {
  const rows = AREAS.map(a => {
    const bs = BUSINESSES.filter(b => b.area === a.id);
    const c = s => bs.filter(b => b.status === s).length;
    return { a, open: c('open'), limited: c('limited'), closed: c('closed'), total: bs.length, pending: ACCESS_REQUESTS.filter(r => r.status === 'pending' && r.area === a.id).length };
  });
  const sum = k => rows.reduce((x, r) => x + r[k], 0);
  const html = head({ crumbs: [['Business Impact Summary']], title: 'Business Impact Summary', desc: 'How the works affect businesses in each area.' }) +
  body(`<div class="grid g4">${statCard('', sum('open'), 'Open', '', 'ok')}${statCard('', sum('limited'), 'Limited Access', '', 'warn')}${statCard('', sum('closed'), 'Temporarily Closed', '', 'alert')}${statCard('', sum('pending'), 'Pending access requests', '', 'warn')}</div>
    <section class="section">${dataTable({ caption: 'Businesses by area',
      columns: ['Area', [`${icon('check')} Open`, 'num'], [`${icon('warn')} Limited Access`, 'num'], [`${icon('stop')} Temporarily Closed`, 'num'], ['Total', 'num'], ['Pending requests', 'num']],
      rows: `${rows.map(r => `<tr><th scope="row" style="background:#fff"><a href="#/directory">${esc(r.a.name)}</a></th><td class="num">${r.open}</td><td class="num">${r.limited}</td><td class="num">${r.closed ? `<strong style="color:var(--red)">${r.closed}</strong>` : 0}</td><td class="num">${r.total}</td><td class="num">${r.pending}</td></tr>`).join('')}
      <tr><th scope="row">Total</th><td class="num"><strong>${sum('open')}</strong></td><td class="num"><strong>${sum('limited')}</strong></td><td class="num"><strong>${sum('closed')}</strong></td><td class="num"><strong>${sum('total')}</strong></td><td class="num"><strong>${sum('pending')}</strong></td></tr>` })}</section>
    <section class="section"><h2>Businesses not fully open</h2><div class="grid g3">${BUSINESSES.filter(b => b.status !== 'open').map(bizCard).join('')}</div></section>`);
  return { title: 'Business Impact Summary', html };
}
