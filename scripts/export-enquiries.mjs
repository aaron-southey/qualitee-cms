// Exports every saved contact-form enquiry as CSV, oldest first.
//
//   npm run enquiries                     prints CSV to the terminal
//   npm run enquiries > enquiries.csv     saves it for Excel, Numbers or Google Sheets
//
// Reads the store credentials from .env (copy them from Vercel → Storage → your Upstash database → .env.local).
// The CSV contains personal data: keep it out of the repository and delete it when you no longer need it.

const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

if (!url || !token) {
  console.error(
    'No enquiry store configured. Add KV_REST_API_URL and KV_REST_API_TOKEN (or the UPSTASH_REDIS_REST_* ' +
      'equivalents) to .env. See README → Contact enquiries.',
  );
  process.exit(1);
}

async function redis(command) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const body = await res.json();
  if (!res.ok || body.error) throw new Error(`Upstash error: ${body.error ?? res.status}`);
  return body.result;
}

const keys = [];
let cursor = '0';
do {
  const [next, batch] = await redis(['SCAN', cursor, 'MATCH', 'enquiry:*', 'COUNT', 1000]);
  keys.push(...batch);
  cursor = String(next);
} while (cursor !== '0');
keys.sort();

const records = [];
for (let i = 0; i < keys.length; i += 100) {
  const values = await redis(['MGET', ...keys.slice(i, i + 100)]);
  for (const v of values) if (v) records.push(JSON.parse(v));
}

const columns = ['receivedAt', 'name', 'email', 'company', 'phone', 'service', 'timeline', 'message', 'id'];
// Quote every cell, and neutralise spreadsheet formulas typed into the form: a cell starting with =, +, -, @,
// a tab or a carriage return is prefixed with ' so Excel and Sheets treat it as text (OWASP CSV injection).
const cell = (v) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const lines = [columns.join(','), ...records.map((r) => columns.map((c) => cell(r[c])).join(','))];
process.stdout.write(`${lines.join('\n')}\n`);
console.error(`${records.length} enquir${records.length === 1 ? 'y' : 'ies'} exported.`);
