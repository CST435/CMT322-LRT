/* Module 1: log in, register, profile, notifications, and accounts for the admin. */

function landingFor(role) {
  if (role === 'businessPending') return '#/account-status';
  if (role === 'guest' || role === 'community' || role === 'business') return '#/';
  return '#/dashboard';
}

async function loginWithApi(email, password) {
  const data = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  S.user = mapUser(data.user);
  S.role = roleFromUser(data.user);
  await loadAllData();
  const next = S.loginNext; S.loginNext = null;
  toast(`Logged in as ${S.user.name} (${ROLES[S.role]})`);
  go(next && !/login|register/.test(next) ? next : landingFor(S.role));
}

async function logout() {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* already logged out */ }
  S.user = null;
  S.role = 'guest';
  clearUserData();
  closeMenu(false);
  try { await loadAllData(); } catch (e) { /* ignore offline */ }
  toast('You have logged out.');
  go('#/');
}

function pageLogin() {
  const demo = [
    ['community', 'meiling.tan@example.com', 'Tan'],
    ['business', 'faizal.rahman@example.com', 'Ahmad'],
    ['officer', 'nurul.huda@futurepenang.example', 'Nurul'],
    ['admin', 'rajesh.kumar@futurepenang.example', 'Rajesh']
  ];
  const html = head({ crumbs: [['Log in']], title: 'Log in', desc: 'Log in to get alerts, follow your reports and manage your premises.' }) +
  body(`<div class="two-col"><form class="form" id="login-form" novalidate>
      ${inputField({ id: 'l-email', label: 'Email address', type: 'email', required: true, attrs: 'autocomplete="email"' })}
      <div class="field"><label for="l-pw">Password</label>
        <div class="pw-wrap"><input type="password" id="l-pw" autocomplete="current-password"><button type="button" class="btn btn-secondary" id="pw-toggle" aria-controls="l-pw" aria-pressed="false">Show password</button></div></div>
      <div class="form-actions"><button class="btn" type="submit">${icon('login')}Log in</button></div>
      <p style="margin-top:20px"><a href="#/forgot">Forgot password?</a></p>
      <p>No account yet? <a href="#/register">Register</a></p>
    </form>
    <aside class="panel"><h2>Sign in as</h2>
      <p class="small muted" style="margin:0 0 12px">Demo accounts use real API login (password: Password123!).</p>
      <div class="stack">${demo.map(([r, em, name]) => `<button type="button" class="btn btn-secondary btn-block" data-demo-email="${em}" style="justify-content:flex-start">${icon('user')}${esc(ROLES[r])}<span class="small muted" style="margin-left:auto;font-weight:400">${esc(name)}</span></button>`).join('')}</div>
    </aside></div>`);
  function after() {
    const f = $('#login-form');
    $('#pw-toggle').addEventListener('click', e => {
      const i = $('#l-pw'); const show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      e.currentTarget.textContent = show ? 'Hide password' : 'Show password';
      e.currentTarget.setAttribute('aria-pressed', String(show));
    });
    $$('[data-demo-email]').forEach(b => b.addEventListener('click', async () => {
      try { await loginWithApi(b.dataset.demoEmail, 'Password123!'); }
      catch (err) { showErrors(f, [{ id: 'l-email', msg: err.message }]); }
    }));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const email = val('l-email'), pw = $('#l-pw').value;
      const errs = [];
      if (emailProblem(email)) errs.push({ id: 'l-email', msg: emailProblem(email) });
      if (!pw) errs.push({ id: 'l-pw', msg: 'Enter your password.' });
      if (!showErrors(f, errs)) return;
      try { await loginWithApi(email, pw); }
      catch (err) { showErrors(f, [{ id: 'l-email', msg: err.message }]); }
    });
  }
  return { title: 'Log in', html, after };
}

function pageRegister() {
  const html = head({ crumbs: [['Register']], title: 'Register for an account', desc: 'Create an account to get alerts for your area and follow your reports.' }) +
  body(`<div id="reg-area"><form class="form" id="reg-form" novalidate>
      ${inputField({ id: 'r-name', label: 'Full name', required: true, attrs: 'autocomplete="name"' })}
      ${inputField({ id: 'r-email', label: 'Email address', type: 'email', required: true, attrs: 'autocomplete="email"' })}
      ${inputField({ id: 'r-pw', label: 'Password', type: 'password', required: true, hint: 'At least 8 characters.', attrs: 'autocomplete="new-password"' })}
      ${inputField({ id: 'r-pw2', label: 'Confirm password', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
      <fieldset><legend>I am registering as</legend>
        <label class="choice choice-card"><input type="radio" name="r-role" id="r-role" value="community"><span><strong>A member of the public</strong><br><span class="muted small">Read updates and report problems.</span></span></label>
        <label class="choice choice-card"><input type="radio" name="r-role" value="business"><span><strong>A business owner</strong><br><span class="muted small">Show customers you are open. Needs approval.</span></span></label>
        <label class="choice choice-card"><input type="radio" name="r-role" value="officer"><span><strong>A project officer</strong><br><span class="muted small">Post announcements and answer reports. Needs approval.</span></span></label>
      </fieldset>
      <div id="r-biz" hidden>${inputField({ id: 'r-premises', label: 'Business premises name', required: true })}</div>
      <div id="r-off" hidden>${inputField({ id: 'r-offid', label: 'Officer ID', required: true, hint: 'For example PO-0412.' })}</div>

      <div class="form-actions"><button class="btn" type="submit">Create account</button><a class="btn btn-secondary" href="#/login">I already have an account</a></div>
    </form></div>`);
  function after() {
    $$('input[name=r-role]').forEach(r => r.addEventListener('change', () => {
      const v = $('input[name=r-role]:checked').value;
      $('#r-biz').hidden = v !== 'business'; $('#r-off').hidden = v !== 'officer';
    }));
    $('#reg-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget, role = ($('input[name=r-role]:checked') || {}).value;
      const errs = [];
      if (!val('r-name')) errs.push({ id: 'r-name', msg: 'Enter your full name.' });
      if (emailProblem(val('r-email'))) errs.push({ id: 'r-email', msg: emailProblem(val('r-email')) });
      if ($('#r-pw').value.length < 8) errs.push({ id: 'r-pw', msg: 'Your password must be at least 8 characters.' });
      if (!$('#r-pw2').value) errs.push({ id: 'r-pw2', msg: 'Type your password again.' });
      else if ($('#r-pw2').value !== $('#r-pw').value) errs.push({ id: 'r-pw2', msg: 'The two passwords do not match.' });
      if (!role) errs.push({ id: 'r-role', msg: 'Choose what you are registering as.' });
      if (role === 'business' && !val('r-premises')) errs.push({ id: 'r-premises', msg: 'Enter the name of your business premises.' });
      if (role === 'officer' && !val('r-offid')) errs.push({ id: 'r-offid', msg: 'Enter your officer ID.' });
      if (!showErrors(f, errs)) return;
      const name = val('r-name'), email = val('r-email');
      const offId = val('r-offid').toUpperCase();
      try {
        const data = await api('/api/auth/register', {
          method: 'POST',
          body: {
            name,
            email,
            password: $('#r-pw').value,
            role: ROLE_TO_API[role],
            premises_name: role === 'business' ? val('r-premises') : null,
            officer_id: role === 'officer' ? offId : null
          }
        });
        if (role === 'community' || role === 'business') {
          S.user = mapUser(data.user);
          S.role = roleFromUser(data.user);
          await loadAllData();
          toast(data.message || 'Account created.');
          go(landingFor(S.role));
          return;
        }
        $('#reg-area').innerHTML = `${callout(`<strong>Registration sent for approval.</strong>
          <p style="margin:8px 0 0">Thank you, ${esc(name)}. An authority admin will check officer ID ${esc(offId)} against the staff list. We will email ${esc(email)} when your account is ready, usually within 2 working days.</p>`, 'success', 'tabindex="-1" id="reg-done"')}
          <a class="btn" href="#/">${icon('map')}Back to the live map</a>`;
        $('#reg-done').focus();
      } catch (err) {
        showErrors(f, [{ id: 'r-email', msg: err.message }]);
      }
    });
  }
  return { title: 'Register', html, after };
}

function pageForgot(q = {}) {
  const html = head({ crumbs: [['Log in', '#/login'], ['Forgot password']], title: 'Forgot your password?', desc: 'Enter your email address and we will send you an 8-digit reset code.' }) +
  body(`<div id="fg-area"><form class="form" id="fg-form" novalidate>
      ${inputField({ id: 'fg-email', label: 'Email address', type: 'email', required: true, value: q.email || '', attrs: 'autocomplete="email"' })}
      <div class="form-actions"><button class="btn" type="submit">${icon('mail')}Send reset code</button><a class="btn btn-secondary" href="#/login">Back to log in</a></div>
    </form></div>`);
  function after() {
    $('#fg-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget, email = val('fg-email');
      const errs = emailProblem(email) ? [{ id: 'fg-email', msg: emailProblem(email) }] : [];
      if (!showErrors(f, errs)) return;
      try {
        const data = await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
        $('#fg-area').innerHTML = `${callout(`<strong>Check your email.</strong>
          <p style="margin:8px 0 0">${esc(data.message)}</p>`, 'success', 'tabindex="-1" id="fg-done"')}
          <form class="form" id="rs-form" novalidate style="margin-top:20px">
            <h2>Enter your reset code</h2>
            ${inputField({ id: 'fg-code', label: '8-digit reset code', type: 'text', required: true, attrs: 'inputmode="numeric" autocomplete="one-time-code"' })}
            ${inputField({ id: 'fg-pw', label: 'New password', type: 'password', required: true, hint: 'At least 8 characters.', attrs: 'autocomplete="new-password"' })}
            ${inputField({ id: 'fg-pw2', label: 'Confirm new password', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
            <div class="form-actions"><button class="btn" type="submit">Reset password</button></div>
          </form>
          <p style="margin-top:16px"><a class="btn btn-secondary" href="#/login">Back to log in</a></p>`;
        $('#fg-done').focus();
        const rf = $('#rs-form');
        rf.addEventListener('submit', async ev => {
          ev.preventDefault();
          const code = val('fg-code'), p1 = $('#fg-pw').value, p2 = $('#fg-pw2').value, rErrs = [];
          if (code.length < 8) rErrs.push({ id: 'fg-code', msg: 'Enter the 8-digit code from your email.' });
          if (p1.length < 8) rErrs.push({ id: 'fg-pw', msg: 'Your password must be at least 8 characters.' });
          if (p2 !== p1) rErrs.push({ id: 'fg-pw2', msg: 'The two passwords do not match.' });
          if (!showErrors(rf, rErrs)) return;
          try {
            const res = await api('/api/auth/reset-password', { method: 'POST', body: { email, token: code, new_password: p1 } });
            $('#fg-area').innerHTML = `${callout(`<strong>${esc(res.message)}</strong>`, 'success', 'tabindex="-1" id="fg-done"')}<a class="btn" href="#/login">Back to log in</a>`;
            $('#fg-done').focus();
          } catch (err) {
            showErrors(rf, [{ id: 'fg-code', msg: err.message }]);
          }
        });
      } catch (err) {
        showErrors(f, [{ id: 'fg-email', msg: err.message }]);
      }
    });
  }
  return { title: 'Forgot password', html, after };
}

function pageProfile() {
  const u = user();
  const html = head({ crumbs: [['My account'], ['My Profile']], title: 'My Profile', desc: 'Your contact details. We use these to send alerts and replies.' }) +
  body(`<div class="two-col"><form class="form" id="pf-form" novalidate>
      ${inputField({ id: 'pf-name', label: 'Full name', required: true, value: u.name })}
      ${inputField({ id: 'pf-email', label: 'Email address', type: 'email', required: true, value: u.email })}
      ${inputField({ id: 'pf-phone', label: 'Mobile number', type: 'tel', value: u.phone })}
      <div class="form-actions"><button class="btn" type="submit">Save changes</button><button class="btn btn-secondary" type="button" id="pf-pw">${icon('mail')}Send me a code to change my password</button></div>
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
        go(`#/forgot?email=${encodeURIComponent(u.email)}`);
      } catch (err) { toast(err.message); }
    });
    $('#pf-form').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const errs = [];
      if (!val('pf-name')) errs.push({ id: 'pf-name', msg: 'Enter your full name.' });
      if (emailProblem(val('pf-email'))) errs.push({ id: 'pf-email', msg: emailProblem(val('pf-email')) });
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
      <span style="flex:1"><span class="sr-only">${n.is_read ? '' : 'Unread: '}</span><strong>${esc(n.noti_description)}</strong><br><span class="small muted">${esc(fmtDate(penangStamp(n.created_at)))}</span></span>${icon('arrow')}</a></li>`).join('')}</ul>`
    : emptyState('You have no notifications.'));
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
          return `<section class="section"><h2>${title} <span class="muted" style="font-weight:400">(${l.length} waiting)</span></h2>${l.length ? `<div class="grid g2">${l.map(card).join('')}</div>` : emptyState('None.')}</section>`;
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
        box.innerHTML = emptyState(esc(err.message));
      }
    }
    load();
  }
  return { title: 'Account Approvals', html, after };
}

function pageUsers() {
  const html = head({ crumbs: [['Registered Users']], title: 'Registered Users', desc: 'Everyone with a FuturePenang account. Deactivate accounts that are misused or no longer needed.' }) +
  body(`<div class="toolbar" role="search">
      <div class="field"><label for="u-q">Search by name or email</label><input type="search" id="u-q"></div>
      ${selectField({ id: 'u-role', label: 'Account type', options: ['community', 'business', 'officer', 'admin'].map(r => [r, ROLES[r]]), placeholder: 'All types' })}
      ${selectField({ id: 'u-status', label: 'Status', options: [['active', 'Active'], ['deactivated', 'Deactivated']], placeholder: 'Any status' })}
    </div>
    <p class="result-count" id="u-count" aria-live="polite"></p>
    ${dataTable({ caption: 'Registered users', bodyId: 'u-body',
      columns: ['Name', 'Email', 'Account type', 'Phone', 'Status', 'Action'],
      rows: `<tr><td colspan="6" class="muted">Loading users...</td></tr>` })}`);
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
