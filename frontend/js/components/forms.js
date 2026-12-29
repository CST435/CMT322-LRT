/* Form fields, time picker and error messages. */

function inputField({ id, label, type = 'text', required = false, hint = '', value = '', attrs = '' }) {
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    ${hint ? `<span class="hint" id="${id}-hint">${esc(hint)}</span>` : ''}
    <input type="${type}" id="${id}" name="${id}" value="${esc(value)}" ${hint ? `aria-describedby="${id}-hint"` : ''} ${attrs}></div>`;
}

function selectField({ id, label, options, required = false, value = '', hint = '', placeholder = 'Choose one' }) {
  const opts = options.map(o => Array.isArray(o) ? o : [o, o]);
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}
    <select id="${id}" name="${id}">${placeholder !== null ? `<option value="">${esc(placeholder)}</option>` : ''}
    ${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
}

/* Area and station dropdowns. Takes the same options as selectField. */
function areaSelect(field) { return selectField({ label: 'Area', options: AREAS.map(a => [a.id, a.name]), ...field }); }
function stationSelect(field) { return selectField({ label: 'Nearest station', options: STATIONS.map(s => [s.id, s.name]), ...field }); }

function textareaField({ id, label, required = false, hint = '', value = '', rows = 5 }) {
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}
    <textarea id="${id}" name="${id}" rows="${rows}">${esc(value)}</textarea></div>`;
}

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

/* What is wrong with an email address, or '' when it is fine. */
function emailProblem(email) {
  if (!email) return 'Enter your email address.';
  return validEmail(email) ? '' : 'Enter an email address in the right format, like name@example.com.';
}

function showErrors(form, errors) {
  $$('.error-msg', form).forEach(e => e.remove());
  $$('[aria-invalid]', form).forEach(e => { e.removeAttribute('aria-invalid'); });
  const old = $('.error-summary', form); if (old) old.remove();
  if (!errors.length) return true;
  errors.forEach(({ id, msg }) => {
    const el = form.querySelector('#' + id);
    if (!el) return;
    const wrap = el.closest('.field, fieldset') || el.parentElement;
    el.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'error-msg'; p.id = id + '-err';
    p.innerHTML = icon('warn') + `<span>${esc(msg)}</span>`;
    wrap.appendChild(p);
    el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), p.id].filter(Boolean).join(' '));
  });
  const box = document.createElement('div');
  box.className = 'error-summary'; box.setAttribute('role', 'alert'); box.tabIndex = -1;
  box.innerHTML = `<h2>${errors.length === 1 ? 'There is a problem' : `There are ${errors.length} problems`}</h2>
    <ul>${errors.map(e => `<li><button type="button" class="link-btn" data-focus="${e.id}">${esc(e.msg)}</button></li>`).join('')}</ul>`;
  form.prepend(box);
  box.focus();
  $$('[data-focus]', box).forEach(b => b.addEventListener('click', () => { const t = form.querySelector('#' + b.dataset.focus); if (t) t.focus(); }));
  return false;
}
