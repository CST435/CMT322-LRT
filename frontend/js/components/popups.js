/* Pop-ups: the toast message and the confirm dialog. */

let toastTimer;

function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = icon('tick') + `<span>${esc(msg)}</span>`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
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
