/**
 * PAM ServiceNow metrics API (Lambda)
 * URL: https://gbkcy87pji.execute-api.us-west-2.amazonaws.com/dev/pam-servicenow-metrics
 * Query params: start_date, end_date (YYYY-MM-DD), limit (optional).
 * Response: { success, summary, data: [{ date, incidents_opened, incidents_resolved, ... }] }
 */

const DEFAULT_LAMBDA_URL = 'https://gbkcy87pji.execute-api.us-west-2.amazonaws.com/dev/pam-servicenow-metrics';
// Use Lambda URL directly (CORS enabled on /dev stage). Set REACT_APP_USE_SERVICENOW_PROXY=true and REACT_APP_BACKEND_URL to use backend proxy instead.
const BASE_URL =
  process.env.REACT_APP_USE_SERVICENOW_PROXY === 'true' && process.env.REACT_APP_BACKEND_URL
    ? `${process.env.REACT_APP_BACKEND_URL.replace(/\/$/, '')}/api/servicenow-metrics`
    : (process.env.REACT_APP_SERVICENOW_METRICS_URL || DEFAULT_LAMBDA_URL);

const num = (v) => (v === '' || v === null || v === undefined ? 0 : parseInt(String(v), 10) || 0);

/** Format YYYY-MM-DD to MM/DD for display */
function toDisplayDate(str) {
  if (!str || typeof str !== 'string') return '';
  const s = str.trim();
  if (/^\d{1,2}\/\d{1,2}$/.test(s)) return s;
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[2].replace(/^0/, '')}/${match[3].replace(/^0/, '')}`;
  const match2 = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (match2) return `${match2[1]}/${match2[2]}`;
  return s;
}

/** Normalize a row from API (exact field names from Lambda response) */
function normalizeRow(r) {
  return {
    date: toDisplayDate(r.date || ''),
    dateIso: (r.date || '').toString(),
    incidents_opened: num(r.incidents_opened),
    incidents_resolved: num(r.incidents_resolved),
    incidents_unresolved: num(r.incidents_unresolved),
    interactions: num(r.interactions),
    pw_reset_running_total: num(r.pw_reset_running_total),
    pw_reset_requests: num(r.pw_reset_requests),
    wellsky_pw: num(r.wellsky_pw_resets),
    wellsky_rehab_pw: num(r.wellsky_rehab_pw_resets),
    ad_pw: num(r.ad_pw_resets),
    tigerconnect_pw: num(r.tigerconnect_pw_resets),
    other_pw: num(r.other_pw_resets),
    status: (r.status || '').toString().toUpperCase() || null,
  };
}

/**
 * Fetch ServiceNow metrics from the Lambda API.
 * @param {{ start_date?: string, end_date?: string, limit?: number }} params - start_date, end_date (YYYY-MM-DD)
 * @returns {Promise<{ dates: string[], incidents_opened: number[], incidents_resolved: number[], incidents_unresolved: number[], interactions: number[], pw_reset_requests: number[], pw_reset_running_total: number[], wellsky_pw: number[], wellsky_rehab_pw: number[], ad_pw: number[], tigerconnect_pw: number[], other_pw: number[], status: string[], dailyPwResets: number[], wellskyTotal: number[], summary: object | null }}>}
 */
async function fetchOnce(url) {
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  let text;
  try {
    text = await res.text();
  } catch (e) {
    if (typeof e?.message === 'string' && e.message.includes('body stream')) {
      throw new Error(`ServiceNow metrics: ${res.status} ${res.statusText}. If using backend proxy, ensure the backend has GET /api/servicenow-metrics.`);
    }
    throw e;
  }
  if (!res.ok) {
    throw new Error(`ServiceNow metrics API error: ${res.status}${text ? ` - ${text.slice(0, 200)}` : ''}`);
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch (e) {
    throw new Error(`ServiceNow metrics API invalid JSON: ${e.message}`);
  }
}

export async function fetchServiceNowMetrics(params = {}) {
  const { start_date, end_date, limit = 500 } = params;
  const search = new URLSearchParams();
  if (start_date) search.set('start_date', start_date);
  if (end_date) search.set('end_date', end_date);
  search.set('limit', String(limit));
  const query = search.toString();

  let raw;
  try {
    raw = await fetchOnce(`${BASE_URL}?${query}`);
  } catch (err) {
    const is404 = err?.message?.includes('404');
    const usedProxy = process.env.REACT_APP_BACKEND_URL && BASE_URL.includes('/api/servicenow-metrics');
    if (is404 && usedProxy) {
      try {
        raw = await fetchOnce(`${DEFAULT_LAMBDA_URL}?${query}`);
      } catch (fallbackErr) {
        throw new Error(`ServiceNow proxy returned 404 (deploy backend with GET /api/servicenow-metrics). Fallback to Lambda failed: ${fallbackErr?.message || fallbackErr}`);
      }
    } else {
      throw err;
    }
  }

  const rows = Array.isArray(raw?.data) ? raw.data : [];
  const summary = raw?.summary ?? null;

  const normalized = rows.map(normalizeRow).filter((r) => r.date);

  const dates = normalized.map((r) => r.date);
  const incidents_opened = normalized.map((r) => r.incidents_opened);
  const incidents_resolved = normalized.map((r) => r.incidents_resolved);
  const incidents_unresolved = normalized.map((r) => r.incidents_unresolved);
  const interactions = normalized.map((r) => r.interactions);
  const pw_reset_requests = normalized.map((r) => r.pw_reset_requests);
  const pw_reset_running_total = normalized.map((r) => r.pw_reset_running_total);
  const wellsky_pw = normalized.map((r) => r.wellsky_pw);
  const wellsky_rehab_pw = normalized.map((r) => r.wellsky_rehab_pw);
  const ad_pw = normalized.map((r) => r.ad_pw);
  const tigerconnect_pw = normalized.map((r) => r.tigerconnect_pw);
  const other_pw = normalized.map((r) => r.other_pw);
  const status = normalized.map((r) => r.status);
  const dailyPwResets = normalized.map((r) => r.wellsky_pw + r.wellsky_rehab_pw + r.ad_pw + r.tigerconnect_pw + r.other_pw);
  const wellskyTotal = normalized.map((r) => r.wellsky_pw + r.wellsky_rehab_pw);

  return {
    dates,
    incidents_opened,
    incidents_resolved,
    incidents_unresolved,
    interactions,
    pw_reset_requests,
    pw_reset_running_total,
    wellsky_pw,
    wellsky_rehab_pw,
    ad_pw,
    tigerconnect_pw,
    other_pw,
    status,
    dailyPwResets,
    wellskyTotal,
    summary,
  };
}
