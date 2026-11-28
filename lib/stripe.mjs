const api = 'https://api.stripe.com/v1/';
const version = '2026-11-18.endive';

export function stripeMode(key) {
  const mode = /^(?:sk|rk)_(test|live)_/.exec(key || '')?.[1];
  if (!mode) throw Error('Set STRIPE_SECRET_KEY to a Stripe secret or restricted API key.');
  return mode === 'live';
}

export function stripeClient(key, fetcher = fetch) {
  stripeMode(key);
  return async (resource, {query, body, idempotencyKey} = {}) => {
    const url = new URL(resource, api);
    if (query) url.search = new URLSearchParams(query);
    const headers = {Authorization:'Bearer '+key, 'Stripe-Version':version};
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    const response = await fetcher(url, {
      headers, method:body?'POST':'GET', body, redirect:'error', signal:AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      const error = Error('Stripe request failed ('+response.status+').');
      error.status = response.status;
      throw error;
    }
    return response.json();
  };
}

export async function stripeList(request, resource, filters) {
  const rows = [];
  let cursor;
  do {
    const query = {...filters,limit:'100',...(cursor?{starting_after:cursor}:{})};
    const page = await request(resource,{query});
    if (!Array.isArray(page?.data)) throw Error('Stripe returned an invalid catalog.');
    rows.push(...page.data);
    if (!page.has_more) return rows;
    const next = page.data.at(-1)?.id;
    if (!next || next===cursor) throw Error('Stripe catalog pagination stopped unexpectedly.');
    cursor = next;
  } while (cursor);
}

// Stripe uses two decimal places for ISK and UGX in charge amounts, even though
// their ISO display formats are zero-decimal. HUF/TWD exceptions apply to payouts.
const zeroMinor = new Set(['BIF','CLP','DJF','GNF','JPY','KMF','KRW','MGA','PYG','RWF','VND','VUV','XAF','XOF','XPF']);
const threeMinor = new Set(['BHD','JOD','KWD','OMR','TND']);
export function stripeAmount(amount, currency) {
  const digits = zeroMinor.has(currency) ? 0 : threeMinor.has(currency) ? 3 : 2;
  const units = String(amount).padStart(digits + 1, '0');
  return digits ? units.slice(0,-digits)+'.'+units.slice(-digits) : units;
}
