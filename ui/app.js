import {
  ALLOWED_TRANSITIONS,
  SEED_TICKETS,
  computeDeskMetrics,
  createTicket,
  exportDeskCsv,
  filterTickets,
  transitionTicketStatus
} from '../src/desk.js';

const STORAGE_KEY = 'pulse-itil-desk-tickets-v1';
const $ = (id) => document.getElementById(id);

function loadTickets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fallback to seed */ }
  return SEED_TICKETS.map((t) => ({ ...t, timeline: [...t.timeline] }));
}

function saveTickets(list) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

let tickets = loadTickets();

function render() {
  const m = computeDeskMetrics(tickets);
  $('kpi-total').textContent = String(m.total);
  $('kpi-active').textContent = String(m.activeBacklog);
  $('kpi-p1').textContent = String(m.byPriority.P1);
  $('kpi-done').textContent = String(m.resolvedOrClosed);

  const visible = filterTickets(tickets, {
    query: $('q-search').value,
    status: $('q-status').value,
    priority: $('q-priority').value
  });

  const container = $('ticket-list');
  container.textContent = '';

  if (visible.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'No matching tickets.';
    container.appendChild(empty);
    return;
  }

  for (const t of visible) {
    const row = document.createElement('article');
    row.className = 'ticket';

    const head = document.createElement('div');
    head.className = 'ticket-head';
    const title = document.createElement('div');
    title.className = 'ticket-title';
    title.textContent = `${t.id} — ${t.title}`;
    const badge = document.createElement('span');
    badge.className = `badge badge-${t.priority}`;
    badge.textContent = `${t.priority} · ${t.status.replace('_', ' ')}`;
    head.append(title, badge);

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `${t.category} · ${t.requester} · SLA: ${t.responseMinutes}m response / ${t.resolutionHours}h target`;

    const actions = document.createElement('div');
    actions.className = 'actions';
    for (const next of ALLOWED_TRANSITIONS[t.status] || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `Move → ${next.replace('_', ' ')}`;
      btn.addEventListener('click', () => {
        tickets = tickets.map((item) => item.id === t.id ? transitionTicketStatus(item, next) : item);
        saveTickets(tickets);
        render();
      });
      actions.appendChild(btn);
    }

    row.append(head, meta, actions);
    container.appendChild(row);
  }
}

$('ticket-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const created = createTicket({
    title: $('f-title').value,
    type: $('f-type').value,
    impact: $('f-impact').value,
    urgency: $('f-urgency').value,
    category: $('f-category').value,
    requester: $('f-requester').value,
    description: $('f-desc').value
  });
  tickets = [created, ...tickets];
  saveTickets(tickets);
  e.target.reset();
  render();
});

for (const id of ['q-search', 'q-status', 'q-priority']) {
  $(id).addEventListener('input', render);
  $(id).addEventListener('change', render);
}

$('reset-demo').addEventListener('click', () => {
  tickets = SEED_TICKETS.map((t) => ({ ...t, timeline: [...t.timeline] }));
  saveTickets(tickets);
  render();
});

$('export-csv').addEventListener('click', () => {
  const blob = new Blob([exportDeskCsv(tickets)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pulse-itil-desk-tickets.csv';
  a.click();
  URL.revokeObjectURL(url);
});

render();


$('export-json').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(tickets, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pulse-itil-desk-backup.json';
  a.click();
  URL.revokeObjectURL(url);
});

$('import-json-btn').addEventListener('click', () => {
  $('import-json-input').click();
});

$('import-json-input').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (Array.isArray(parsed) && parsed.every((t) => t && t.id && t.title && t.status)) {
      tickets = parsed;
      saveTickets(tickets);
      render();
    }
  } catch { /* ignore malformed backup */ }
  e.target.value = '';
});

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (e.key === 'Escape' && document.activeElement === $('q-search')) {
      $('q-search').value = '';
      render();
      $('q-search').blur();
    }
    return;
  }
  if (e.key === '/') {
    e.preventDefault();
    $('q-search').focus();
  } else if (e.key === 'n') {
    e.preventDefault();
    $('f-title').focus();
  }
});
