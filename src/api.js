import { SEED_TICKETS, computeDeskMetrics, exportDeskCsv, filterTickets } from './desk.js';

/**
 * Pure request handler for a local Node.js HTTP server adapter.
 * Zero external dependencies; returns `{ status, contentType, body }`.
 */
export function handleDeskRequest({ method = 'GET', url = '/' } = {}, tickets = SEED_TICKETS) {
  if (method !== 'GET') {
    return {
      status: 405,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const parsed = new URL(url, 'http://127.0.0.1');
  if (parsed.pathname === '/health') {
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ ok: true, ticketCount: tickets.length })
    };
  }

  if (parsed.pathname === '/metrics') {
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(computeDeskMetrics(tickets))
    };
  }

  if (parsed.pathname === '/tickets') {
    const filters = {};
    const q = parsed.searchParams.get('q');
    const status = parsed.searchParams.get('status');
    const priority = parsed.searchParams.get('priority');
    if (q) filters.query = q;
    if (status) filters.status = status;
    if (priority) filters.priority = priority;
    const filtered = filterTickets(tickets, filters);
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(filtered)
    };
  }

  if (parsed.pathname === '/export.csv') {
    return {
      status: 200,
      contentType: 'text/csv; charset=utf-8',
      body: exportDeskCsv(tickets)
    };
  }

  return {
    status: 404,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify({ error: 'Not found' })
  };
}
