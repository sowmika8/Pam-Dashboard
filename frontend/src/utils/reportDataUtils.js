/**
 * Shared report data helpers for Performance report and Send Report email.
 * Normalizes get_callsummary_kpi API rows to dataRows and builds summary totals.
 */

export function formatReportDate(dateStr) {
  if (dateStr == null || dateStr === '') return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = d.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day}-${months[d.getMonth()]}`;
  } catch {
    return String(dateStr);
  }
}

export function parseAbandonmentRate(rate) {
  if (typeof rate === 'number') return rate;
  if (typeof rate !== 'string') return 0;
  const n = parseFloat(rate.replace('%', '').trim());
  return isNaN(n) ? 0 : n;
}

export function timeStringToSeconds(str) {
  if (typeof str === 'number' && !isNaN(str)) return Math.floor(str);
  if (!str || typeof str !== 'string') return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.length < 3) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export function secsToHhmmss(total) {
  const t = Math.max(0, Math.floor(Number(total) || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Normalize get_callsummary_kpi API rows into dataRows (one per date, aggregated).
 * @param {Array} rows - result.data from get_callsummary_kpi
 * @returns {{ dataRows: Array, totalsRow: object|null }}
 */
export function normalizeCallSummaryToDataRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return { dataRows: [], totalsRow: null };

  const byDate = {};
  rows.forEach((r) => {
    const rawDate = r.report_date || r.call_date || r.date;
    if (!rawDate || String(rawDate).toLowerCase() === 'totals') return;
    const dateKey = typeof rawDate === 'string' ? rawDate.slice(0, 10) : rawDate;
    if (!byDate[dateKey]) {
      byDate[dateKey] = {
        _dateKey: dateKey,
        date: formatReportDate(rawDate) || dateKey,
        calls_received: 0,
        calls_handled: 0,
        abandoned_calls: 0,
        airos: 0,
        password_reset: 0,
        standard: 0,
        avg_handle_time: '00:00:00',
        avg_answer_time: '00:00:00',
        abandoned_rate: 0,
        _answerSecs: 0,
        _handleSecs: 0,
        _n: 0
      };
    }
    const rec = byDate[dateKey];
    const received = parseInt(r.calls_received, 10) || 0;
    const handled = parseInt(r.calls_handled, 10) || 0;
    const abandoned = parseInt(r.abandoned_calls, 10) || 0;
    rec.calls_received += received;
    rec.calls_handled += handled;
    rec.abandoned_calls += abandoned;
    const q = (r.queue_name || '').toLowerCase();
    if (q.includes('password')) rec.password_reset += received;
    else if (q.includes('basic') || q.includes('standard')) {
      rec.standard += received;
      // AIROS kept empty – do not take/populate that data
    } else {
      rec.standard += received;
    }
    const ansSecs = timeStringToSeconds(r.avg_answer_time);
    const hdlSecs = timeStringToSeconds(r.avg_handle_time);
    if (ansSecs > 0 || hdlSecs > 0) {
      rec._answerSecs += ansSecs;
      rec._handleSecs += hdlSecs;
      rec._n++;
    }
    const rate = parseAbandonmentRate(r.abandonment_rate ?? r.abandoned_rate);
    if (rate > 0) rec.abandoned_rate = rate;
  });

  const normalized = Object.values(byDate)
    .map((rec) => {
      const n = rec._n || 1;
      return {
        date: rec.date,
        _dateKey: rec._dateKey,
        calls_received: rec.calls_received,
        calls_handled: rec.calls_handled,
        airos: rec.airos,
        password_reset: rec.password_reset,
        standard: rec.standard,
        avg_handle_time: rec._n ? secsToHhmmss(Math.round(rec._handleSecs / n)) : '00:00:00',
        avg_answer_time: rec._n ? secsToHhmmss(Math.round(rec._answerSecs / n)) : '00:00:00',
        abandoned_rate: rec.calls_received > 0 ? Math.round((rec.abandoned_calls / rec.calls_received) * 100) : (rec.abandoned_rate || 0),
        abandoned_calls: rec.abandoned_calls
      };
    })
    .sort((a, b) => (a._dateKey < b._dateKey ? -1 : a._dateKey > b._dateKey ? 1 : 0));

  const dataRows = normalized.filter((r) => String(r.date).toLowerCase() !== 'totals');
  const totalReceived = dataRows.reduce((s, r) => s + (Number(r.calls_received) || 0), 0);
  const totalHandled = dataRows.reduce((s, r) => s + (Number(r.calls_handled) || 0), 0);
  const totalAbandoned = dataRows.reduce((s, r) => s + (Number(r.abandoned_calls) || 0), 0);
  const totalAbandonRate = totalReceived > 0 ? Math.round((totalAbandoned / totalReceived) * 100) : 0;
  const totalAiros = dataRows.reduce((s, r) => s + (Number(r.airos) || 0), 0);
  const totalPasswordReset = dataRows.reduce((s, r) => s + (Number(r.password_reset) || 0), 0);
  const totalStandard = dataRows.reduce((s, r) => s + (Number(r.standard) || 0), 0);

  const totalsRow = {
    date: 'Totals',
    calls_received: totalReceived,
    calls_handled: totalHandled,
    airos: totalAiros,
    password_reset: totalPasswordReset,
    standard: totalStandard,
    abandoned_calls: totalAbandoned,
    abandoned_rate: totalAbandonRate,
    avg_handle_time: '—',
    avg_answer_time: '—'
  };

  return { dataRows, totalsRow };
}

/**
 * Build summary object for email from dataRows (and optional totalsRow).
 * @param {Array} dataRows
 * @param {object|null} totalsRow
 * @returns {{ rts_calls_received, rts_calls_handled, abandoned_calls, abandonment_rate, avg_handle_time, avg_answer_time }}
 */
export function buildSummaryFromDataRows(dataRows, totalsRow = null) {
  if (totalsRow) {
    const rateStr = typeof totalsRow.abandoned_rate === 'number' ? `${totalsRow.abandoned_rate}%` : (totalsRow.abandoned_rate ?? '0%');
    return {
      rts_calls_received: Number(totalsRow.calls_received) || 0,
      rts_calls_handled: Number(totalsRow.calls_handled) || 0,
      abandoned_calls: Number(totalsRow.abandoned_calls) || 0,
      abandonment_rate: rateStr,
      avg_handle_time: totalsRow.avg_handle_time ?? '00:00:00',
      avg_answer_time: totalsRow.avg_answer_time ?? '00:00:00'
    };
  }
  const received = dataRows.reduce((s, r) => s + (Number(r.calls_received) || 0), 0);
  const handled = dataRows.reduce((s, r) => s + (Number(r.calls_handled) || 0), 0);
  const abandoned = dataRows.reduce((s, r) => s + (Number(r.abandoned_calls) || 0), 0);
  const rate = received > 0 ? Math.round((abandoned / received) * 100) : 0;
  const withTime = dataRows.filter((r) => r.avg_handle_time && r.avg_handle_time !== '—');
  const avgHandle = withTime.length ? withTime[0].avg_handle_time : '00:00:00';
  const avgAnswer = withTime.length ? withTime[0].avg_answer_time : '00:00:00';
  return {
    rts_calls_received: received,
    rts_calls_handled: handled,
    abandoned_calls: abandoned,
    abandonment_rate: `${rate}%`,
    avg_handle_time: avgHandle,
    avg_answer_time: avgAnswer
  };
}
