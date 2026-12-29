/* FAQ, privacy and accessibility. */

function pageHelp() {
  const html = head({ crumbs: [['FAQ']], title: 'FAQ', desc: 'Answers to common questions about FuturePenang and the Mutiara Line works.' }) +
  body(`<div class="two-col"><div class="faq">${FAQS.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    <aside class="panel"><h2>Contact us</h2><p>Hotline<br>${hotlineLink('style="font:700 1.4rem var(--head)"')}</p>
      <p>${esc(OFFICE_HOURS)}</p><p class="small">${esc(OFFICE_ADDRESS)}</p>

      ${canReport() ? '<a class="btn btn-block" href="#/report">Report a problem</a>' : ''}</aside></div>`);
  return { title: 'FAQ', html };
}

function pagePrivacy() {
  const html = head({ crumbs: [['Privacy']], title: 'Privacy', desc: 'How FuturePenang uses your information.' }) +
  body(`<div class="prose">
    <h2>What we collect</h2><p>When you register we keep your name, email address and, for business owners, the details of your premises. When you report a problem we keep the description, location and any photos you add.</p>
    <h2>Why we collect it</h2><p>To send you alerts for the areas you choose, to reply to your reports and to show customers how to reach your business.</p>
    <h2>Your location</h2><p>The "Show my location" button on the map uses your device's location only to place the blue dot. It is not sent to us. Pins you mark on the map are saved on your own device only.</p>
    <h2>Who can see it</h2><p>Project officers and authority staff can see reports and requests so they can act on them. We do not sell or share your information.</p>
    <h2>Your rights</h2><p>You can view and change your details in My Profile, or ask us to delete your account by calling ${HOTLINE}.</p></div>`);
  return { title: 'Privacy', html };
}

function pageAccessibility() {
  const html = head({ crumbs: [['Accessibility']], title: 'Accessibility', desc: 'We want everyone to be able to use FuturePenang.' }) +
  body(`<div class="prose">
    <h2>What we have done</h2><ul>
      <li>Large text (18 pixels) and high-contrast colours.</li>
      <li>Status is always shown with words and an icon, not only colour.</li>
      <li>Every page works with a keyboard. Press Tab to move and Enter to choose.</li>
      <li>Buttons are large and have text labels.</li>
      <li>Every notice on the map is also listed in text beside the map.</li>
      <li>Pages work on phones and with your browser's zoom.</li></ul>
    <h2>Making text bigger</h2><p>Use your browser's zoom: press Ctrl and + on Windows, or Command and + on a Mac. On phones, pinch to zoom.</p>
    <h2>Known issues</h2><p>The map itself can be hard to use with a screen reader. Use the "Active announcements" list or the Road Closures & News page instead.</p>
    <h2>Tell us about a problem</h2><p>Call ${HOTLINE} if you find something hard to use.</p></div>`);
  return { title: 'Accessibility', html };
}
