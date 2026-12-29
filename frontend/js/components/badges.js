/* Status badges: text, icon and colour for each status. */

const BIZ_STATUS = {
  open: { label: 'Open', tone: 'green', icon: 'check' },
  limited: { label: 'Limited Access', tone: 'amber', icon: 'warn' },
  closed: { label: 'Temporarily Closed', tone: 'red', icon: 'stop' }
};

const REPORT_STATUS = {
  received: { label: 'Received', tone: 'blue', icon: 'inbox' },
  review: { label: 'Under review', tone: 'amber', icon: 'clock' },
  resolved: { label: 'Closed', tone: 'green', icon: 'check' }
};

const REQ_STATUS = {
  pending: { label: 'Pending review', tone: 'amber', icon: 'clock' },
  approved: { label: 'Approved', tone: 'green', icon: 'check' },
  rejected: { label: 'Rejected', tone: 'red', icon: 'stop' }
};

function badge(s) { return `<span class="badge tone-${s.tone}">${icon(s.icon)}${esc(s.label)}</span>`; }
function typeBadge(type) { const t = NOTICE_TYPES[type]; return badge({ tone: t.tone, icon: t.icon, label: t.label }); }

function timingBadge(n) {
  const t = timing(n);
  if (t === 'now') return badge({ tone: 'dark', icon: 'clock', label: 'In effect now' });
  if (t === 'soon') return badge({ tone: 'blue', icon: 'calendar', label: `Starts ${fmtDate(n.start)}` });
  return badge({ tone: 'grey', icon: 'check', label: 'Ended' });
}
