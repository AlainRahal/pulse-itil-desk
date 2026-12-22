import { SEED_TICKETS, computeDeskMetrics, exportDeskCsv } from './desk.js';

const [, , cmd = 'metrics'] = process.argv;
if (cmd === 'list') {
  console.log(JSON.stringify(SEED_TICKETS, null, 2));
} else if (cmd === 'csv') {
  console.log(exportDeskCsv(SEED_TICKETS));
} else {
  console.log(JSON.stringify(computeDeskMetrics(SEED_TICKETS), null, 2));
}
