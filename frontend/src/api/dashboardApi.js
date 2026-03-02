/**
 * PAM Help Desk Analytics API
 * Base URL: https://zq82tk4jh7.execute-api.us-west-2.amazonaws.com/dev/analytics
 * All requests are GET. The `action` query parameter is always required.
 *
 * Backend must query Glue catalog: database pam_analytics_db only.
 * Tables: pam_agent_events, pam_ct_records (partitioned).
 * Views: pam_ae_flattened, pam_agent_summary, pam_call_summary_metrics,
 *        pam_ctr_flattened, pam_intraday_intervals.
 * See docs/ANALYTICS_CATALOG.md for action → view mapping.
 *
 * Actions: get_callsummary_kpi | get_agent_kpi | get_intraday_kpi |
 *          get_agent_events | get_ctr_records
 * All response values in data[] are strings — parse to numbers where needed.
 */

const ENV_BASE = process.env.REACT_APP_API_BASE_URL || 'https://zq82tk4jh7.execute-api.us-west-2.amazonaws.com/dev/analytics';
const BASE_URL = ENV_BASE;

/**
 * Build URL with required action and optional filters.
 * All values are sent as strings to avoid Athena TYPE_MISMATCH (varchar = integer)
 * when the backend builds SQL from query params.
 * @param {string} action - e.g. 'get_callsummary_kpi', 'get_agent_events'
 * @param {{ start_date?: string, end_date?: string, limit?: number, agent?: string, queue?: string }} params
 * @returns {string}
 */
export function getApiUrl(action, params = {}) {
  const search = new URLSearchParams();
  search.set('action', String(action));
  if (params.start_date != null && params.start_date !== '') search.set('start_date', String(params.start_date));
  if (params.end_date != null && params.end_date !== '') search.set('end_date', String(params.end_date));
  if (params.limit != null) search.set('limit', String(params.limit));
  if (params.agent != null && params.agent !== '') search.set('agent', String(params.agent));
  if (params.queue != null && params.queue !== '') search.set('queue', String(params.queue));
  if (params._t != null) search.set('_t', String(params._t));
  const query = search.toString();
  const url = new URL(BASE_URL);
  url.search = query;
  return url.toString();
}

/** Default request timeout (ms). API Gateway times out at ~29s; fail a bit earlier for clearer UX. */
const DEFAULT_TIMEOUT_MS = 28000;

/**
 * Fetch JSON from the analytics API.
 * Uses XMLHttpRequest so response body is not consumed by other scripts.
 * @param {string} action
 * @param {{ start_date?: string, end_date?: string, limit?: number, agent?: string, queue?: string }} params
 * @param {{ timeoutMs?: number }} options
 * @returns {Promise<{ filter: object, count: number, data: array }>}
 */
export function apiFetch(action, params = {}, options = {}) {
  const url = getApiUrl(action, params);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const timeoutId = setTimeout(() => {
      xhr.abort();
      const err = new Error('API request timed out. The analytics service took too long to respond.');
      err.status = 504;
      err.isTimeout = true;
      reject(err);
    }, timeoutMs);
    xhr.open('GET', url, true);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = () => {
      clearTimeout(timeoutId);
      try {
        const text = xhr.responseText;
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(text ? JSON.parse(text) : { filter: {}, count: 0, data: [] });
        } else {
          const err = new Error(`API Error: ${xhr.status}${text ? ` - ${text}` : ''}`);
          err.status = xhr.status;
          err.isTimeout = xhr.status === 504;
          reject(err);
        }
      } catch (e) {
        reject(e);
      }
    };
    xhr.onerror = () => {
      clearTimeout(timeoutId);
      reject(new Error('Network error — check your connection and that the API endpoint is reachable.'));
    };
    xhr.ontimeout = () => {
      clearTimeout(timeoutId);
      const err = new Error('API request timed out. The analytics service took too long to respond.');
      err.status = 504;
      err.isTimeout = true;
      reject(err);
    };
    xhr.timeout = timeoutMs;
    xhr.send();
  });
}

/** Return true if the error is a timeout/504 from the analytics API. */
export function isApiTimeoutError(error) {
  if (!error) return false;
  return error.status === 504 || error.isTimeout === true || (typeof error.message === 'string' && (error.message.includes('504') || error.message.includes('timed out')));
}

/** Format date as YYYY-MM-DD for API */
export function toApiDate(d) {
  if (typeof d === 'string') return d.slice(0, 10);
  const date = d instanceof Date ? d : new Date(d);
  return date.toISOString().slice(0, 10);
}
