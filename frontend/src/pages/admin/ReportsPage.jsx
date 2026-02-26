import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Download, Mail } from 'lucide-react';
import { Bar, Chart } from 'react-chartjs-2';
import '@/chartConfig';
import { apiFetch, toApiDate } from '@/api/dashboardApi';
import { normalizeCallSummaryToDataRows, buildSummaryFromDataRows, timeStringToSeconds } from '@/utils/reportDataUtils';

const num = (v) => (typeof v === 'number' && !isNaN(v) ? v : Number(v) || 0);

const formatTimeForChart = (seconds) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
};

const formatNumber = (n) => (Number.isNaN(Number(n)) ? 0 : Number(n)).toLocaleString();

const AdminReportsPage = () => {
  const [filters, setFilters] = useState({
    dateRange: 'Last 7 Days',
    queue: 'All Queues',
    customStart: '',
    customEnd: ''
  });
  const [reportRows, setReportRows] = useState([]);
  const [totalsRow, setTotalsRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sendReportStatus, setSendReportStatus] = useState('idle');
  const [sendReportError, setSendReportError] = useState(null);
  const chart1Ref = useRef(null);
  const chart2Ref = useRef(null);
  const chart3Ref = useRef(null);
  const chart4Ref = useRef(null);

  const getDateRange = useCallback(() => {
    const end = new Date();
    const start = new Date();
    if (filters.dateRange === 'Custom' && filters.customStart && filters.customEnd) {
      start.setTime(new Date(filters.customStart).getTime());
      end.setTime(new Date(filters.customEnd).getTime());
    } else if (filters.dateRange === 'Today') {
      start.setTime(end.getTime());
    } else if (filters.dateRange === 'Last 14 Days') {
      start.setDate(start.getDate() - 14);
    } else if (filters.dateRange === 'Last 30 Days') {
      start.setDate(start.getDate() - 30);
    } else {
      start.setDate(start.getDate() - 7);
    }
    return { start, end };
  }, [filters.dateRange, filters.customStart, filters.customEnd]);

  const fetchReportData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { start, end } = getDateRange();
      const params = {
        start_date: toApiDate(start),
        end_date: toApiDate(end),
        limit: 500
      };
      if (filters.queue !== 'All Queues') params.queue = filters.queue;
      const result = await apiFetch('get_callsummary_kpi', params);
      const rows = result.data ?? [];
      const { dataRows, totalsRow } = normalizeCallSummaryToDataRows(Array.isArray(rows) ? rows : []);
      setReportRows(dataRows);
      setTotalsRow(totalsRow);
    } catch (err) {
      console.error('Admin Reports fetch failed:', err);
      setError(err?.message || 'Failed to load report data');
      setReportRows([]);
      setTotalsRow(null);
    } finally {
      setLoading(false);
    }
  }, [getDateRange, filters.queue]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  useEffect(() => {
    const interval = setInterval(fetchReportData, 30000);
    return () => clearInterval(interval);
  }, [fetchReportData]);

  const dataRows = reportRows;
  const hasReportData = dataRows.length > 0;

  const handleApply = () => fetchReportData();

  const getAbandonedRateColor = (rate) => {
    if (rate < 10) return 'text-green-600 bg-green-50';
    if (rate >= 10 && rate <= 20) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  // Send Report (Admin: subject/footer for Admin Dashboard)
  const handleSendReport = useCallback(async () => {
    if (!dataRows.length) {
      setSendReportError('No report data to send. Load the report first.');
      setSendReportStatus('error');
      return;
    }
    setSendReportStatus('sending');
    setSendReportError(null);
    const getBase64 = (ref) => {
      if (!ref?.current?.canvas) return null;
      try {
        return ref.current.canvas.toDataURL('image/png');
      } catch {
        return null;
      }
    };
    const summary = buildSummaryFromDataRows(dataRows, totalsRow);
    const generatedAt = new Date().toISOString();
    const baseUrl = process.env.REACT_APP_SEND_REPORT_API_URL || process.env.REACT_APP_BACKEND_URL || '';
    const url = baseUrl ? `${baseUrl.replace(/\/$/, '')}/api/send-daily-report` : '/api/send-daily-report';
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: {
            rts_calls_received: summary.rts_calls_received,
            rts_calls_handled: summary.rts_calls_handled,
            abandoned_calls: summary.abandoned_calls,
            abandonment_rate: summary.abandonment_rate,
            avg_handle_time: summary.avg_handle_time,
            avg_answer_time: summary.avg_answer_time
          },
          chart1_base64: getBase64(chart1Ref),
          chart2_base64: getBase64(chart2Ref),
          chart3_base64: getBase64(chart3Ref),
          chart4_base64: getBase64(chart4Ref),
          generated_at: generatedAt,
          report_type: 'admin'
        })
      });
      let bodyText = '';
      try {
        bodyText = await res.text();
      } catch (_) {
        bodyText = res.statusText || `HTTP ${res.status}`;
      }
      if (!res.ok) {
        const msg =
          res.status === 404
            ? 'Send report API not found (404). Deploy the backend and set REACT_APP_SEND_REPORT_API_URL.'
            : (bodyText || `HTTP ${res.status}`);
        throw new Error(msg);
      }
      setSendReportStatus('success');
      setTimeout(() => setSendReportStatus('idle'), 5000);
    } catch (err) {
      setSendReportError(err?.message || 'Failed to send email.');
      setSendReportStatus('error');
    }
  }, [dataRows, totalsRow]);

  // Chart 1
  const chart1Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', borderWidth: 0 }] };
    return {
      labels: dataRows.map((r) => r.date || ''),
      datasets: [
        { label: 'RTS Calls Received', data: dataRows.map((r) => num(r.calls_received)), backgroundColor: '#1E3A5F', borderWidth: 0 },
        { label: 'RTS Calls Handled', data: dataRows.map((r) => num(r.calls_handled)), backgroundColor: '#FF9800', borderWidth: 0 },
        { label: 'AIROS Calls Received', data: dataRows.map((r) => num(r.airos)), backgroundColor: '#166534', borderWidth: 0 }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart1DataMax = useMemo(() => {
    if (!hasReportData || !dataRows.length) return 0;
    let max = 0;
    dataRows.forEach((r) => {
      max = Math.max(max, num(r.calls_received), num(r.calls_handled), num(r.airos));
    });
    return max;
  }, [dataRows, hasReportData]);

  const chart1Options = useMemo(() => {
    const step = chart1DataMax <= 20 ? 1 : Math.max(1, Math.ceil(chart1DataMax / 10));
    const yMax = chart1DataMax <= 20 ? Math.ceil(chart1DataMax) + 0.5 : undefined;
    return {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          stacked: false,
          grid: { color: '#E8EDF2' },
          ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } },
          barPercentage: 0.5,
          categoryPercentage: 0.7
        },
        y: {
          stacked: false,
          beginAtZero: true,
          ...(yMax != null && { max: yMax }),
          grid: { color: '#E8EDF2' },
          ticks: { stepSize: step, callback: (v) => String(Math.round(Number(v))) }
        }
      },
      plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${Number(c.parsed.y).toLocaleString()}` } } }
    };
  }, [chart1DataMax]);

  const chart2Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb' }] };
    return {
      labels: dataRows.map((r) => r.date || ''),
      datasets: [
        { label: 'Avg Handle Time', data: dataRows.map((r) => timeStringToSeconds(r.avg_handle_time)), backgroundColor: '#1E3A5F' },
        { label: 'Avg Answer Time', data: dataRows.map((r) => timeStringToSeconds(r.avg_answer_time)), backgroundColor: '#FF9800' }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart2Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } } },
        y: { beginAtZero: true, grid: { color: '#E8EDF2' }, ticks: { callback: (v) => formatTimeForChart(v), font: { size: 11 } } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${formatTimeForChart(c.parsed.y)}` } } }
    }),
    []
  );

  const chart3Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', yAxisID: 'y1' }] };
    return {
      labels: dataRows.map((r) => r.date || ''),
      datasets: [
        { label: 'Abandoned Calls', data: dataRows.map((r) => num(r.abandoned_calls)), backgroundColor: '#FF9800', yAxisID: 'y1' },
        {
          label: 'Abandoned Rate',
          data: dataRows.map((r) => num(r.abandoned_rate)),
          type: 'line',
          borderColor: '#1E3A5F',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#1E3A5F',
          yAxisID: 'y'
        }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart3Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          type: 'linear',
          position: 'left',
          title: { display: true, text: 'Abandoned Rate (%)' },
          min: 0,
          max: 60,
          ticks: { callback: (v) => v + '%', stepSize: 10 },
          grid: { color: '#E8EDF2' }
        },
        y1: {
          type: 'linear',
          position: 'right',
          title: { display: true, text: 'Abandoned Calls' },
          beginAtZero: true,
          grid: { drawOnChartArea: false }
        },
        x: { grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45 } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => (c.dataset.label === 'Abandoned Rate' ? `${c.dataset.label}: ${c.parsed.y}%` : `${c.dataset.label}: ${c.parsed.y}`) } } }
    }),
    []
  );

  const chart4Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', stack: 'stack1' }] };
    return {
      labels: dataRows.map((r) => r.date || ''),
      datasets: [
        { label: 'Password Reset Queue', data: dataRows.map((r) => num(r.password_reset)), backgroundColor: '#FF9800', stack: 'stack1', yAxisID: 'y' },
        { label: 'Standard Queue', data: dataRows.map((r) => num(r.standard)), backgroundColor: '#166534', stack: 'stack1', yAxisID: 'y' },
        {
          label: 'RTS Calls Received',
          data: dataRows.map((r) => num(r.calls_received)),
          type: 'line',
          borderColor: '#1E3A5F',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#1E3A5F',
          yAxisID: 'y1'
        }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart4Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          type: 'linear',
          position: 'left',
          stacked: true,
          title: { display: true, text: 'Queue Calls' },
          beginAtZero: true,
          grid: { color: '#E8EDF2' },
          ticks: { callback: (v) => Number(v).toLocaleString(), stepSize: 50 }
        },
        y1: {
          type: 'linear',
          position: 'right',
          title: { display: true, text: 'Total RTS' },
          beginAtZero: true,
          grid: { drawOnChartArea: false },
          ticks: { callback: (v) => Number(v).toLocaleString(), stepSize: 100 }
        },
        x: { stacked: true, grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45 } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${Number(c.parsed.y).toLocaleString()}` } } }
    }),
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-sm text-gray-600 mt-1">Daily call center performance (live API, auto-refresh 30s)</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSendReport}
            disabled={sendReportStatus === 'sending' || !dataRows.length}
            className={`px-4 py-2 rounded-lg text-sm flex items-center space-x-2 ${
              sendReportStatus === 'sending' || !dataRows.length ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-[#1E3A5F] text-white hover:bg-[#152B47]'
            }`}
            title="Send report with table and all 4 graphs by email"
          >
            <Mail className="w-4 h-4" />
            <span>{sendReportStatus === 'sending' ? 'Sending…' : '📧 Send Report'}</span>
          </button>
          <button className="px-4 py-2 bg-[#E8732A] text-white rounded-lg text-sm hover:bg-[#d66520] flex items-center space-x-2" onClick={handleApply} disabled={loading}>
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {sendReportStatus === 'success' && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-sm font-medium text-green-800">Report Sent Successfully ✅</p>
        </div>
      )}
      {sendReportStatus === 'error' && sendReportError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-sm font-medium text-red-800">Send Report failed</p>
          <p className="text-sm text-red-700 mt-1">{sendReportError}</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filters.dateRange}
            onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option>Today</option>
            <option>Last 7 Days</option>
            <option>Last 14 Days</option>
            <option>Last 30 Days</option>
            <option>Custom</option>
          </select>
          {filters.dateRange === 'Custom' && (
            <>
              <input type="date" value={filters.customStart} onChange={(e) => setFilters((f) => ({ ...f, customStart: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <span className="text-gray-500">to</span>
              <input type="date" value={filters.customEnd} onChange={(e) => setFilters((f) => ({ ...f, customEnd: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </>
          )}
          <select value={filters.queue} onChange={(e) => setFilters((f) => ({ ...f, queue: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option>All Queues</option>
            <option>L1BasicQueue</option>
            <option>L1PasswordQueue</option>
          </select>
          <button onClick={handleApply} disabled={loading} className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] disabled:opacity-50">
            {loading ? 'Loading...' : 'Apply'}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">⚠️ {error}</p>}
        {loading && !dataRows.length && (
          <div className="mt-4 flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1E3A5F]" />
            <span className="ml-3 text-gray-600">Loading report data…</span>
          </div>
        )}
      </div>

      {/* Performance Report Table — same data as graphs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">Performance report</h3>
          {dataRows.length > 0 && !error && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse" /> Live data
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#1E3A5F] text-white sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium">RTS Calls Received</th>
                <th className="px-4 py-3 text-right text-xs font-medium">RTS Calls Handled</th>
                <th className="px-4 py-3 text-right text-xs font-medium">AIROS Calls Received</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Password Reset Queue</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Standard Queue</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Abandoned Calls</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Abandonment Rate</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Avg Handle Time</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Avg Answer Time</th>
              </tr>
            </thead>
            <tbody>
              {dataRows.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.date}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.calls_received)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.calls_handled)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.airos)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.password_reset)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.standard)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.abandoned_calls)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex px-2 py-1 rounded text-sm font-semibold ${getAbandonedRateColor(row.abandoned_rate)}`}>{row.abandoned_rate}%</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right font-mono">{row.avg_handle_time}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right font-mono">{row.avg_answer_time}</td>
                </tr>
              ))}
              {totalsRow && (
                <tr className="bg-[#1E3A5F] text-white font-bold">
                  <td className="px-4 py-3 text-sm">{totalsRow.date}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.calls_received)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.calls_handled)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.airos)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.password_reset)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.standard)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.abandoned_calls)}</td>
                  <td className="px-4 py-3 text-sm text-right">{totalsRow.abandoned_rate}%</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{totalsRow.avg_handle_time}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{totalsRow.avg_answer_time}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4 Graphs — same data as table */}
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Calls Received and Handled</h3>
          <div style={{ height: 320 }}>
            <Bar key={`c1-${dataRows.length}`} ref={chart1Ref} data={chart1Data} options={chart1Options} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Handle Time and Call Answer Time</h3>
          <div style={{ height: 320 }}>
            <Bar key={`c2-${dataRows.length}`} ref={chart2Ref} data={chart2Data} options={chart2Options} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Abandoned Rates</h3>
          <div style={{ height: 320 }}>
            <Chart type="bar" key={`c3-${dataRows.length}`} ref={chart3Ref} data={chart3Data} options={chart3Options} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Call Volume by Queue</h3>
          <div style={{ height: 320 }}>
            <Chart type="bar" key={`c4-${dataRows.length}`} ref={chart4Ref} data={chart4Data} options={chart4Options} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReportsPage;
