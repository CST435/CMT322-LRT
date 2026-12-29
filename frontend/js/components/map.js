/* Map, line, markers, map key and location tools. */

const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_FALLBACK = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const MAP_CENTRE = [5.352, 100.305];

function makeMap(el, { center = MAP_CENTRE, zoom = 12 } = {}) {
  const m = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
  let errors = 0, swapped = false;
  const osm = L.tileLayer(TILE_OSM, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
  // OpenStreetMap blocks tiles for pages opened straight from a file. Fall back so the demo still shows a map.
  osm.on('tileerror', () => {
    if (swapped || ++errors < 3) return;
    swapped = true; m.removeLayer(osm);
    L.tileLayer(TILE_FALLBACK, { maxZoom: 19, attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors' }).addTo(m);
  });
  m.on('focus', () => m.scrollWheelZoom.enable());
  m.on('blur', () => m.scrollWheelZoom.disable());
  S.maps.push(m);
  setTimeout(() => { if (S.maps.includes(m)) m.invalidateSize(); }, 60);
  return m;
}

function drawLine(m) {
  const pts = ids => ids.map(id => { const s = station(id); return [s.lat, s.lng]; });
  L.polyline(pts(LINE_MAIN), { color: '#1F2A37', weight: 6, opacity: .85, interactive: false }).addTo(m);
  L.polyline(pts(LINE_BRANCH), { color: '#1F2A37', weight: 6, opacity: .85, interactive: false }).addTo(m);
  STATIONS.forEach(s => L.circleMarker([s.lat, s.lng], { radius: 7, color: '#1F2A37', weight: 3, fillColor: '#fff', fillOpacity: 1 })
    .bindTooltip(`${s.name} station`).addTo(m));
}

function numIcon(n, type, selected) {
  const size = selected ? 42 : 32;
  return L.divIcon({ className: '', html: `<div class="fp-marker t-${type}${selected ? ' is-selected' : ''}" style="margin:0">${n}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
}

function bizIcon(status) {
  const tone = { open: '#17663A', limited: '#7F4C00', closed: '#A11F1B' }[status];
  return L.divIcon({ className: '', html: `<div class="fp-marker" style="background:${tone};border-radius:50%;width:22px;height:22px"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}

function pointIcon() {
  return L.divIcon({ className: '', html: '<div class="closure-pin" style="background:#1F2A37"></div>', iconSize: [26, 26], iconAnchor: [13, 30] });
}

function mapKey({ notices = true, biz = false, tools = false, pins = false } = {}) {
  const parts = ['<strong>Map key</strong>'];
  if (notices) Object.entries(NOTICE_TYPES).forEach(([k, t]) => parts.push(`<span><i class="key-swatch t-${k}"></i>${t.label}</span>`));
  if (biz) Object.entries(BIZ_STATUS).forEach(([k, s]) => parts.push(`<span>${badge(s)}</span>`));
  parts.push('<span><i class="key-line"></i>Mutiara Line</span>', '<span><i class="key-station"></i>Station</span>');
  if (tools) parts.push('<span><i class="key-me"></i>You are here</span>');
  if (tools && pins) parts.push('<span><i class="key-pin"></i>Road closure pin</span>');
  return `<div class="map-key" aria-label="Map key">${parts.join('')}</div>`;
}

function cleanupMaps() {
  S.maps.forEach(m => m.remove());
  S.maps = [];
  if (S.watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(S.watchId);
  S.watchId = null;
}

/* The original "Find me" map tools: show my location + mark a road closure (saved on this device). */
const PIN_STORE = 'penang-road-closures';

function attachMapTools(m, root) {
  const locBtn = $('[data-tool=locate]', root);
  const pinBtn = $('[data-tool=closure]', root);
  const msg = $('.map-msg', root);
  const coords = $('.coords', root);
  const defaultMsg = msg.textContent;
  const meIcon = L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
  const pinIcon = L.divIcon({ className: '', html: '<div class="closure-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 30], tooltipAnchor: [0, -30], popupAnchor: [0, -30] });
  const inPenang = (lat, lng) => lat > 5.1 && lat < 5.6 && lng > 100.15 && lng < 100.55;
  let me, ring, firstFix = true, placing = false, pins = [];

  locBtn.addEventListener('click', () => {
    if (!navigator.geolocation) { msg.textContent = 'This browser cannot share your location.'; return; }
    locBtn.disabled = true;
    locBtn.lastChild.textContent = 'Finding you...';
    S.watchId = navigator.geolocation.watchPosition(pos => {
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      if (!me) {
        me = L.marker([lat, lng], { icon: meIcon, keyboard: false }).addTo(m).bindTooltip('You are here');
        ring = L.circle([lat, lng], { radius: accuracy, color: '#1D5C96', weight: 1, fillOpacity: .08 }).addTo(m);
      } else { me.setLatLng([lat, lng]); ring.setLatLng([lat, lng]).setRadius(accuracy); }
      if (firstFix) { m.setView([lat, lng], inPenang(lat, lng) ? 15 : 11); firstFix = false; }
      msg.textContent = inPenang(lat, lng) ? 'The blue dot shows where you are. Check the numbered notices around you.' : 'You are outside Penang. Zoom out to see the Mutiara Line.';
      coords.hidden = false;
      coords.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)} (accurate to about ${Math.round(accuracy)} m)`;
      locBtn.disabled = false;
      locBtn.lastChild.textContent = 'Show my location';
    }, err => {
      locBtn.disabled = false;
      locBtn.lastChild.textContent = 'Try again';
      msg.textContent = err.code === 1
        ? 'Location is turned off for this page. Allow it in your browser settings, then try again.'
        : 'We could not get your location. Check that location services are on, then try again.';
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  });

  function save() { try { localStorage.setItem(PIN_STORE, JSON.stringify(pins.map(p => p.entry))); } catch (e) { /* storage blocked */ } }
  function addPin(lat, lng, label) {
    const entry = { lat, lng, label };
    const mk = L.marker([lat, lng], { icon: pinIcon }).addTo(m)
      .bindTooltip(esc(label), { permanent: true, direction: 'top', className: 'closure-label' });
    const box = document.createElement('div');
    box.innerHTML = `<strong>${esc(label)}</strong><br><span class="small muted">Marked by a project officer.</span><br>`;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn btn-secondary btn-sm'; del.style.marginTop = '8px'; del.textContent = 'Remove pin';
    del.addEventListener('click', () => { m.removeLayer(mk); pins = pins.filter(p => p.entry !== entry); save(); });
    if (canMarkClosures()) box.appendChild(del);
    mk.bindPopup(box);
    pins.push({ entry, mk });
  }
  try { JSON.parse(localStorage.getItem(PIN_STORE) || '[]').forEach(p => addPin(p.lat, p.lng, p.label)); } catch (e) { /* storage blocked */ }

  if (pinBtn) pinBtn.addEventListener('click', () => {
    placing = !placing;
    pinBtn.classList.toggle('active', placing);
    pinBtn.setAttribute('aria-pressed', String(placing));
    m.getContainer().classList.toggle('placing', placing);
    pinBtn.lastChild.textContent = placing ? 'Done marking' : 'Mark road closure';
    msg.textContent = placing ? 'Click the road on the map where it is closed, then give the pin a label.' : defaultMsg;
  });
  m.on('click', e => {
    if (!placing) return;
    const form = document.createElement('form');
    form.className = 'pin-form';
    form.innerHTML = `<label for="pin-label">Label for this pin</label><input type="text" id="pin-label" value="Road closed" maxlength="40">
      <div class="btn-row"><button class="btn btn-sm" type="submit">Save pin</button><button class="btn btn-secondary btn-sm" type="button" data-x>Cancel</button></div>`;
    const pop = L.popup().setLatLng(e.latlng).setContent(form).openOn(m);
    setTimeout(() => { const i = $('#pin-label'); if (i) { i.focus(); i.select(); } }, 30);
    form.addEventListener('submit', ev => { ev.preventDefault(); addPin(e.latlng.lat, e.latlng.lng, $('#pin-label', form).value.trim() || 'Road closed'); save(); m.closePopup(pop); });
    $('[data-x]', form).addEventListener('click', () => m.closePopup(pop));
  });
}
