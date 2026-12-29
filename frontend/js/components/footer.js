/* Footer shown on every page. Contact details come from data.js. */

function renderFooter() {
  $('#site-footer').innerHTML = `
  <div class="wrap">
    <div class="foot-top">
      <a class="foot-brand" href="#/" aria-label="FuturePenang home">Future<span class="y">Penang</span></a>
      <nav aria-label="Follow us"><ul class="foot-social">
          <li><a href="https://www.instagram.com/" target="_blank" rel="noopener" aria-label="Instagram (opens in a new tab)"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" class="fill"/></svg></a></li>
          <li><a href="https://www.facebook.com/" target="_blank" rel="noopener" aria-label="Facebook (opens in a new tab)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8z"/></svg></a></li>
          <li><a href="https://www.linkedin.com/" target="_blank" rel="noopener" aria-label="LinkedIn (opens in a new tab)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4v11H4zM6 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h4v1.6c.6-1 1.9-1.9 3.6-1.9 3 0 3.4 2 3.4 4.6V20h-4v-5.6c0-1.4-.3-2.4-1.6-2.4S14 13 14 14.4V20h-4z" class="fill"/></svg></a></li>
          <li><a href="https://www.tiktok.com/" target="_blank" rel="noopener" aria-label="TikTok (opens in a new tab)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2.5v13a4.5 4.5 0 1 1-4.5-4.5M15 2.5c.5 3.2 2.7 5.4 6 5.6"/></svg></a></li>
        </ul></nav>
    </div>
    <div class="foot-cols">
      <div class="foot-col">
        <h2 class="foot-h">Address</h2>
        <address id="footer-address"></address>
      </div>
      <div class="foot-col">
        <h2 class="foot-h">Hotline</h2>
        ${hotlineLink('class="foot-phone"')}
      </div>
      <div class="foot-col">
        <h2 class="foot-h">Office hours</h2>
        <span id="footer-hours"></span>
      </div>
      <div class="foot-col foot-col-sub">
        <h2 class="foot-h"><label for="foot-email">Stay updated</label></h2>
        <form class="foot-sub" id="foot-sub" novalidate>
          <input type="email" id="foot-email" placeholder="Your email" autocomplete="email">
          <button type="submit" class="btn">Subscribe</button>
        </form>
        <p class="foot-err" id="foot-err" role="alert" hidden></p>
      </div>
    </div>
    <div class="foot-bottom">
      <p>&copy; 2026 FuturePenang</p>
      <ul>
        <li><a href="#/help">FAQ</a></li>
        <li><a href="#/privacy">Privacy Policy</a></li>
        <li><a href="#/accessibility">Accessibility</a></li>
      </ul>
    </div>
  </div>`;

  $('#footer-hours').textContent = OFFICE_HOURS;
  $('#footer-address').innerHTML = esc(OFFICE_ADDRESS).replace('FuturePenang, ', 'FuturePenang,<br>');
  $('#foot-sub').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#foot-email'), err = $('#foot-err'), v = inp.value.trim(), problem = emailProblem(v);
    if (problem) {
      err.textContent = problem;
      err.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return;
    }
    err.hidden = true; inp.removeAttribute('aria-invalid'); inp.value = '';
    toast(`Thank you. The weekly summary will be sent to ${v}.`);
  });
}
