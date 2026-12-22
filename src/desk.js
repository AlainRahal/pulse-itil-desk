/**
 * Pulse ITIL Desk — Clean-room ITIL v4 Service Desk Engine.
 * Zero dependencies; deterministic P1-P4 SLA routing, validated transitions,
 * immutable audit timeline, filtering, metrics, and RFC 4180 CSV export.
 */

const VALID_LEVELS = new Set(['high', 'medium', 'low']);

const SLA_MATRIX = Object.freeze({
  high: Object.freeze({
    high: Object.freeze({ priority: 'P1', responseMinutes: 15, resolutionHours: 4 }),
    medium: Object.freeze({ priority: 'P2', responseMinutes: 30, resolutionHours: 8 }),
    low: Object.freeze({ priority: 'P3', responseMinutes: 120, resolutionHours: 24 })
  }),
  medium: Object.freeze({
    high: Object.freeze({ priority: 'P2', responseMinutes: 30, resolutionHours: 8 }),
    medium: Object.freeze({ priority: 'P3', responseMinutes: 120, resolutionHours: 24 }),
    low: Object.freeze({ priority: 'P4', responseMinutes: 480, resolutionHours: 72 })
  }),
  low: Object.freeze({
    high: Object.freeze({ priority: 'P3', responseMinutes: 120, resolutionHours: 24 }),
    medium: Object.freeze({ priority: 'P4', responseMinutes: 480, resolutionHours: 72 }),
    low: Object.freeze({ priority: 'P4', responseMinutes: 480, resolutionHours: 72 })
  })
});

export const ALLOWED_TRANSITIONS = Object.freeze({
  open: Object.freeze(['in_progress', 'pending', 'resolved']),
  in_progress: Object.freeze(['pending', 'resolved', 'open']),
  pending: Object.freeze(['in_progress', 'resolved']),
  resolved: Object.freeze(['closed', 'in_progress']),
  closed: Object.freeze(['open'])
});

export const SEED_TICKETS = Object.freeze([
  createTicket({ id: 'INC-1001', title: 'VLAN 20 uplink CRC errors after patch', type: 'incident', impact: 'high', urgency: 'high', category: 'Networking', requester: 'NOC Team', description: 'Elevated CRC counters observed on redundant uplink port.' }),
  createTicket({ id: 'INC-1002', title: 'BitLocker recovery prompt after firmware update', type: 'incident', impact: 'medium', urgency: 'high', category: 'Endpoint', requester: 'Field Support', description: 'Workstation requested 48-digit recovery key after UEFI update.' }),
  createTicket({ id: 'REQ-1003', title: 'Provision read-only audit role for sandbox repo', type: 'request', impact: 'low', urgency: 'medium', category: 'Access', requester: 'Security Ops', description: 'Grant least-privilege read access for quarterly review.' }),
  createTicket({ id: 'INC-1004', title: 'DHCP APIPA 169.254 lease exhaustion on guest segment', type: 'incident', impact: 'medium', urgency: 'medium', category: 'Networking', requester: 'Service Desk', description: 'Clients failing to obtain leases from relay helper scope.' })
]);

export function computeSla(impact = 'medium', urgency = 'medium') {
  const imp = String(impact).toLowerCase();
  const urg = String(urgency).toLowerCase();
  if (!VALID_LEVELS.has(imp) || !VALID_LEVELS.has(urg)) {
    throw new RangeError(`Invalid impact/urgency: ${impact}/${urgency}`);
  }
  return { ...SLA_MATRIX[imp][urg] };
}

export function createTicket({
  id,
  title,
  type = 'incident',
  impact = 'medium',
  urgency = 'medium',
  category = 'General IT',
  requester = 'Operator',
  description = '',
  createdAt = new Date().toISOString()
} = {}) {
  const cleanTitle = String(title || '').trim();
  if (cleanTitle.length < 3) {
    throw new RangeError('Ticket title must be at least 3 characters.');
  }
  const cleanType = type === 'request' ? 'request' : 'incident';
  const prefix = cleanType === 'request' ? 'REQ' : 'INC';
  const ticketId = id || `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  const sla = computeSla(impact, urgency);

  return {
    id: ticketId,
    title: cleanTitle,
    type: cleanType,
    status: 'open',
    impact: String(impact).toLowerCase(),
    urgency: String(urgency).toLowerCase(),
    priority: sla.priority,
    responseMinutes: sla.responseMinutes,
    resolutionHours: sla.resolutionHours,
    category: String(category).trim() || 'General IT',
    requester: String(requester).trim() || 'Operator',
    description: String(description).trim(),
    createdAt,
    timeline: [
      { at: createdAt, action: 'created', note: `Opened as ${sla.priority} (${sla.responseMinutes}m response SLA).` }
    ]
  };
}

export function transitionTicketStatus(ticket, nextStatus, note = '', at = new Date().toISOString()) {
  if (!ticket || typeof ticket !== 'object') {
    throw new TypeError('Valid ticket object is required.');
  }
  const allowed = ALLOWED_TRANSITIONS[ticket.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new RangeError(`Invalid transition from ${ticket.status} to ${nextStatus}.`);
  }
  return {
    ...ticket,
    status: nextStatus,
    timeline: [
      ...ticket.timeline,
      { at, action: `status:${nextStatus}`, note: String(note || `Moved to ${nextStatus}.`).trim() }
    ]
  };
}

export function filterTickets(tickets = [], { query = '', status = 'all', priority = 'all' } = {}) {
  const q = String(query).trim().toLowerCase();
  return tickets.filter((t) => {
    if (status !== 'all' && t.status !== status) return false;
    if (priority !== 'all' && t.priority !== priority) return false;
    if (!q) return true;
    const hay = `${t.id} ${t.title} ${t.category} ${t.requester} ${t.description}`.toLowerCase();
    return hay.includes(q);
  });
}

export function computeDeskMetrics(tickets = []) {
  const byPriority = { P1: 0, P2: 0, P3: 0, P4: 0 };
  const byStatus = { open: 0, in_progress: 0, pending: 0, resolved: 0, closed: 0 };
  for (const t of tickets) {
    if (Object.hasOwn(byPriority, t.priority)) byPriority[t.priority]++;
    if (Object.hasOwn(byStatus, t.status)) byStatus[t.status]++;
  }
  return {
    total: tickets.length,
    activeBacklog: byStatus.open + byStatus.in_progress + byStatus.pending,
    resolvedOrClosed: byStatus.resolved + byStatus.closed,
    byPriority,
    byStatus
  };
}

export function exportDeskCsv(tickets = []) {
  const headers = ['id', 'type', 'priority', 'status', 'category', 'requester', 'title', 'responseMinutes', 'resolutionHours'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];
  for (const t of tickets) {
    lines.push(headers.map((h) => esc(t[h])).join(','));
  }
  return lines.join('\n');
}
