import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_TICKETS,
  computeDeskMetrics,
  computeSla,
  createTicket,
  exportDeskCsv,
  filterTickets,
  transitionTicketStatus
} from '../src/desk.js';
import { handleDeskRequest } from '../src/api.js';

test('computeSla maps ITIL v4 impact and urgency to P1-P4 targets', () => {
  assert.deepEqual(computeSla('high', 'high'), { priority: 'P1', responseMinutes: 15, resolutionHours: 4 });
  assert.deepEqual(computeSla('low', 'low'), { priority: 'P4', responseMinutes: 480, resolutionHours: 72 });
  assert.throws(() => computeSla('urgent', 'high'), RangeError);
});

test('createTicket enforces title validation and attaches initial timeline entry', () => {
  const t = createTicket({ id: 'INC-2001', title: 'DNS timeout on subnet', impact: 'high', urgency: 'medium', category: 'Network' });
  assert.equal(t.priority, 'P2');
  assert.equal(t.status, 'open');
  assert.equal(t.timeline.length, 1);
  assert.throws(() => createTicket({ title: 'hi' }), RangeError);
});

test('transitionTicketStatus enforces valid lifecycle transitions and appends audit log', () => {
  const t = createTicket({ id: 'INC-2002', title: 'Switch port err-disabled' });
  const prog = transitionTicketStatus(t, 'in_progress', 'Investigating BPDU Guard event');
  assert.equal(prog.status, 'in_progress');
  assert.equal(prog.timeline.length, 2);
  assert.throws(() => transitionTicketStatus(t, 'closed'), RangeError);
});

test('filterTickets narrows by query, status, and priority', () => {
  assert.equal(filterTickets(SEED_TICKETS, { priority: 'P1' }).length, 1);
  assert.equal(filterTickets(SEED_TICKETS, { query: 'bitlocker' }).length, 1);
  assert.equal(filterTickets(SEED_TICKETS, { status: 'closed' }).length, 0);
});

test('computeDeskMetrics and exportDeskCsv produce accurate summaries', () => {
  const m = computeDeskMetrics(SEED_TICKETS);
  assert.equal(m.total, 4);
  assert.equal(m.activeBacklog, 4);
  assert.equal(m.byPriority.P1, 1);

  const csv = exportDeskCsv(SEED_TICKETS);
  assert.match(csv, /^"id","type","priority"/);
  assert.match(csv, /"INC-1001"/);
});

test('handleDeskRequest serves /health, /metrics, filtered /tickets, /export.csv, and rejects POST', () => {
  const health = handleDeskRequest({ method: 'GET', url: '/health' });
  assert.equal(health.status, 200);
  assert.deepEqual(JSON.parse(health.body), { ok: true, ticketCount: 4 });

  const p1 = handleDeskRequest({ method: 'GET', url: '/tickets?priority=P1' });
  assert.equal(p1.status, 200);
  assert.equal(JSON.parse(p1.body).length, 1);

  const csv = handleDeskRequest({ method: 'GET', url: '/export.csv' });
  assert.equal(csv.status, 200);
  assert.match(csv.contentType, /^text\/csv/);

  assert.equal(handleDeskRequest({ method: 'POST', url: '/tickets' }).status, 405);
  assert.equal(handleDeskRequest({ method: 'GET', url: '/unknown' }).status, 404);
});
