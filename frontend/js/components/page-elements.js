/* Page heading and content blocks: cards, charts, tables and message boxes. */

function head({ crumbs = [], title, desc = '', keep = false, action = '' }) {
  if (!keep) desc = '';
  const items = [['Home', '#/'], ...crumbs];
  const ol = items.map(([label, href], i) => i === items.length - 1
    ? `<li aria-current="page">${esc(label)}</li>`
    : `<li><a href="${href}">${esc(label)}</a></li>`).join('');
  return `<div class="page-head"><div class="wrap">
    <div><nav class="crumbs" aria-label="Breadcrumb"><ol>${ol}</ol></nav>
    <h1 tabindex="-1">${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
    ${action}</div></div>`;
}

function body(inner) { return `<div class="page-body"><div class="wrap">${inner}</div></div>`; }

function statCard(href, num, label, sub = '', tone = '') {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="stat-card ${tone}" ${href ? `href="${href}"` : ''}><span class="num">${num}</span><span class="lbl">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</${tag}>`;
}

function bars(rows) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="bars">${rows.map(([l, v]) => `<div class="bar-row"><span>${esc(l)}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="display:block;width:${(v / max) * 100}%"></span></span><span class="num">${v}</span></div>`).join('')}</div>`;
}

/* columns: label text, or [label, 'num'] for a number column. rows: the <tr> HTML. */
function dataTable({ caption, columns, rows, bodyId = '' }) {
  const heads = columns.map(c => Array.isArray(c) ? `<th class="${c[1]}">${c[0]}</th>` : `<th>${c}</th>`).join('');
  return `<div class="table-wrap"><table class="table"><caption class="sr-only">${esc(caption)}</caption>
    <thead><tr>${heads}</tr></thead>
    <tbody${bodyId ? ` id="${bodyId}"` : ''}>${rows}</tbody></table></div>`;
}

/* A coloured message box. tone: '' (blue), 'success', 'warn' or 'danger'. */
function callout(content, tone = '', attrs = '') { return `<div class="callout ${tone}" ${attrs}>${content}</div>`; }

/* Shown in place of a list that has nothing in it. */
function emptyState(content, attrs = '') { return `<p class="empty" ${attrs}>${content}</p>`; }

function hotlineLink(attrs = '') { return `<a href="tel:${HOTLINE.replace(/\D/g, '')}" ${attrs}>${HOTLINE}</a>`; }
