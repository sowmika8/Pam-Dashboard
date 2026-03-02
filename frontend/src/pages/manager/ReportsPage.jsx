import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Download, Calendar, Filter, Mail } from 'lucide-react';
import { Bar, Chart } from 'react-chartjs-2';
import '@/chartConfig';
import { exportToCSV } from '@/utils/csvExport';
import { apiFetch, toApiDate } from '@/api/dashboardApi';
import { buildSummaryFromDataRows } from '@/utils/reportDataUtils';

// Mock data for reports (fallback when API unavailable)
const MOCK_REPORTS_DATA = [
    { date: '5-Nov', calls_received: 37, calls_handled: 33, airos: 26, password_reset: 20, standard: 13, avg_handle_time: '00:11:20', avg_answer_time: '00:02:57', abandoned_rate: 12, abandoned_calls: 4 },
    { date: '6-Nov', calls_received: 301, calls_handled: 264, airos: 85, password_reset: 154, standard: 110, avg_handle_time: '00:11:26', avg_answer_time: '00:02:56', abandoned_rate: 14, abandoned_calls: 37 },
    { date: '7-Nov', calls_received: 1205, calls_handled: 1042, airos: 221, password_reset: 645, standard: 397, avg_handle_time: '00:08:20', avg_answer_time: '00:04:25', abandoned_rate: 14, abandoned_calls: 163 },
    { date: '8-Nov', calls_received: 1544, calls_handled: 1330, airos: 287, password_reset: 811, standard: 519, avg_handle_time: '00:07:45', avg_answer_time: '00:04:18', abandoned_rate: 14, abandoned_calls: 214 },
    { date: '9-Nov', calls_received: 1358, calls_handled: 1168, airos: 261, password_reset: 719, standard: 449, avg_handle_time: '00:07:24', avg_answer_time: '00:04:03', abandoned_rate: 14, abandoned_calls: 190 },
    { date: '10-Nov', calls_received: 1319, calls_handled: 1137, airos: 255, password_reset: 698, standard: 439, avg_handle_time: '00:07:18', avg_answer_time: '00:03:58', abandoned_rate: 14, abandoned_calls: 182 },
    { date: '11-Nov', calls_received: 858, calls_handled: 750, airos: 153, password_reset: 484, standard: 266, avg_handle_time: '00:07:02', avg_answer_time: '00:03:37', abandoned_rate: 13, abandoned_calls: 108 },
    { date: 'Totals', calls_received: 6622, calls_handled: 5724, airos: 1288, password_reset: 3531, standard: 2477, avg_handle_time: '00:07:42', avg_answer_time: '00:03:56', abandoned_rate: 14, abandoned_calls: 898 }
];

// Format API date "2026-02-12" -> "12-Feb"
const formatReportDate = (dateStr) => {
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
};

// Parse "33.0%" -> 33
const parseAbandonmentRate = (rate) => {
  if (typeof rate === 'number') return rate;
  if (typeof rate !== 'string') return 0;
  const n = parseFloat(rate.replace('%', '').trim());
  return isNaN(n) ? 0 : n;
};

// Parse "HH:MM:SS" or "H:MM:SS" to seconds
const timeStringToSeconds = (str) => {
  if (typeof str === 'number' && !isNaN(str)) return Math.floor(str);
  if (!str || typeof str !== 'string') return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.length < 3) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
};

// Seconds to "HH:MM:SS"
const secsToHhmmss = (total) => {
  const t = Math.max(0, Math.floor(Number(total) || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const ReportsPage = () => {
  const [queueFilter, setQueueFilter] = useState('All Queues');
  const [dateRange, setDateRange] = useState('Last 7 Days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [liveReportRows, setLiveReportRows] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState(null);
  const [sendReportStatus, setSendReportStatus] = useState('idle');
  const [sendReportError, setSendReportError] = useState(null);
  const chart1Ref = useRef(null);
  const chart2Ref = useRef(null);
  const chart3Ref = useRef(null);
  const chart4Ref = useRef(null);

  // Compute start/end dates from filter state (optional override for Clear button)
  const getReportDateRange = useCallback((override) => {
    const range = override?.dateRange ?? dateRange;
    const customStart = override?.customStartDate ?? customStartDate;
    const customEnd = override?.customEndDate ?? customEndDate;
    const end = new Date();
    const start = new Date();
    if (range === 'Custom Range' && customStart && customEnd) {
      start.setTime(new Date(customStart).getTime());
      end.setTime(new Date(customEnd).getTime());
    } else if (range === 'Last 14 Days') {
      start.setDate(start.getDate() - 14);
    } else if (range === 'Last 30 Days') {
      start.setDate(start.getDate() - 30);
    } else {
      start.setDate(start.getDate() - 7);
    }
    return { start, end };
  }, [dateRange, customStartDate, customEndDate]);

  const fetchReportData = useCallback(async (dateRangeOverride) => {
    try {
      setReportLoading(true);
      setReportError(null);
      const { start, end } = getReportDateRange(dateRangeOverride);
      const result = await apiFetch('get_callsummary_kpi', {
        start_date: toApiDate(start),
        end_date: toApiDate(end),
        limit: 500
      });
      const rows = result.data ?? [];
      if (!Array.isArray(rows) || rows.length === 0) {
        setLiveReportRows(null);
        return;
      }
      // get_callsummary_kpi returns one row per (report_date, queue_name). Aggregate by date; map queues to columns.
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
      const hasTotals = normalized.some((r) => String(r.date).toLowerCase() === 'totals');
      let withTotals = normalized;
      if (!hasTotals && normalized.length > 0) {
        const totalReceived = normalized.reduce((s, r) => s + (Number(r.calls_received) || 0), 0);
        const totalHandled = normalized.reduce((s, r) => s + (Number(r.calls_handled) || 0), 0);
        const totalAbandoned = normalized.reduce((s, r) => s + (Number(r.abandoned_calls) || 0), 0);
        const totalAbandonRate = totalReceived > 0 ? Math.round((totalAbandoned / totalReceived) * 100) : 0;
        withTotals = [
          ...normalized,
          {
            date: 'Totals',
            calls_received: totalReceived,
            calls_handled: totalHandled,
            airos: normalized.reduce((s, r) => s + (Number(r.airos) || 0), 0),
            password_reset: normalized.reduce((s, r) => s + (Number(r.password_reset) || 0), 0),
            standard: normalized.reduce((s, r) => s + (Number(r.standard) || 0), 0),
            avg_handle_time: '—',
            avg_answer_time: '—',
            abandoned_rate: totalAbandonRate,
            abandoned_calls: totalAbandoned
          }
        ];
      }
      setLiveReportRows(withTotals);
    } catch (err) {
      console.error('Failed to fetch performance report:', err);
      setReportError(err?.message || 'Failed to load report');
      setLiveReportRows(null);
    } finally {
      setReportLoading(false);
    }
  }, [getReportDateRange]);

  useEffect(() => {
    fetchReportData();
    const interval = setInterval(fetchReportData, 30000);
    return () => clearInterval(interval);
  }, [fetchReportData]);

  // Refetch when date filter is applied (Apply button)
  const handleApplyFilters = () => {
    fetchReportData();
  };

  // Use live API data when available, otherwise fallback to mock
  const filteredData = useMemo(() => {
    if (liveReportRows && liveReportRows.length > 0) return liveReportRows;
    return MOCK_REPORTS_DATA;
  }, [liveReportRows, queueFilter, dateRange]);

  // Separate totals row from data rows
  const dataRows = filteredData.filter(row => row.date !== 'Totals');
  const totalsRow = filteredData.find(row => row.date === 'Totals');

  // Get abandoned rate color
  const getAbandonedRateColor = (rate) => {
    if (rate < 10) return 'text-green-600 bg-green-50';
    if (rate >= 10 && rate <= 20) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  // Format number with commas (safe for non-numbers)
  const formatNumber = (num) => {
    const n = Number(num);
    return (Number.isNaN(n) ? 0 : n).toLocaleString();
  };

  // Handle CSV export
  const handleExportCSV = () => {
    const exportData = filteredData.map(row => ({
      'Date': row.date,
      'RTS Calls Received': row.calls_received,
      'RTS Calls Handled': row.calls_handled,
      'AIROS Calls Received': row.airos,
      'Password Reset Queue': row.password_reset,
      'Standard Queue': row.standard,
      'Avg Handle Time': row.avg_handle_time,
      'Avg Answer Time': row.avg_answer_time,
      'Abandoned Rate (%)': row.abandoned_rate,
      'Abandoned Calls': row.abandoned_calls
    }));
    
    const filename = `performance_report_${new Date().toISOString().split('T')[0]}`;
    exportToCSV(exportData, filename);
  };

  // Handle PNG export for charts
  const handleExportChartPNG = (chartRef, chartName) => {
    if (chartRef.current) {
      const canvas = chartRef.current.canvas;
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${chartName}_${new Date().toISOString().split('T')[0]}.png`;
      link.href = url;
      link.click();
    }
  };

  const handleClearFilters = () => {
    setQueueFilter('All Queues');
    setDateRange('Last 7 Days');
    setCustomStartDate('');
    setCustomEndDate('');
    fetchReportData({ dateRange: 'Last 7 Days', customStartDate: '', customEndDate: '' });
  };

  // Send Report: capture the 4 charts and current report data, send email via backend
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
    const chart1Base64 = getBase64(chart1Ref);
    const chart2Base64 = getBase64(chart2Ref);
    const chart3Base64 = getBase64(chart3Ref);
    const chart4Base64 = getBase64(chart4Ref);
    const summary = buildSummaryFromDataRows(dataRows, totalsRow);
    const generatedAt = new Date().toISOString();
    // Use REACT_APP_SEND_REPORT_API_URL if set, else REACT_APP_BACKEND_URL + /api/send-daily-report, else same-origin
    const reportApiBase = process.env.REACT_APP_SEND_REPORT_API_URL || process.env.REACT_APP_BACKEND_URL || '';
    const url = reportApiBase ? `${reportApiBase.replace(/\/$/, '')}/api/send-daily-report` : '/api/send-daily-report';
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
          chart1_base64: chart1Base64,
          chart2_base64: chart2Base64,
          chart3_base64: chart3Base64,
          chart4_base64: chart4Base64,
          generated_at: generatedAt
        })
      });
      // Read body exactly once to avoid "body stream already read"
      let bodyText = '';
      try {
        bodyText = await res.text();
      } catch (_) {
        bodyText = res.statusText || `HTTP ${res.status}`;
      }
      if (!res.ok) {
        const msg =
          res.status === 404
            ? 'Send report API not found (404). Deploy the backend (see backend/server.py) and set REACT_APP_SEND_REPORT_API_URL or REACT_APP_BACKEND_URL to its URL.'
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

  // Format seconds to HH:MM:SS for chart axis
  const formatTimeForChart = (seconds) => {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  // Coerce to number for Chart.js
  const num = (v) => (typeof v === 'number' && !isNaN(v) ? v : Number(v) || 0);

  // Chart data from Performance report table (same dataRows as the table, excluding Totals)
  const hasReportData = dataRows.length > 0;

  // Graph 1: Daily Calls Received and Handled — dark blue / orange / dark green, thinner bars, Y-axis 0,1,2,3… (no skip)
  const chart1Data = useMemo(() => {
    if (!hasReportData) {
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', borderWidth: 0 }] };
    }
    return {
      labels: dataRows.map(row => row.date || ''),
      datasets: [
        { label: 'RTS Calls Received', data: dataRows.map(row => num(row.calls_received)), backgroundColor: '#1E3A5F', borderWidth: 0 },
        { label: 'RTS Calls Handled', data: dataRows.map(row => num(row.calls_handled)), backgroundColor: '#FF9800', borderWidth: 0 },
        { label: 'AIROS Calls Received', data: dataRows.map(row => num(row.airos)), backgroundColor: '#166534', borderWidth: 0 }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart1DataMax = useMemo(() => {
    if (!hasReportData || !dataRows.length) return 0;
    let max = 0;
    dataRows.forEach(row => {
      max = Math.max(max, num(row.calls_received), num(row.calls_handled), num(row.airos));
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
          grid: { color: '#E8EDF2', display: true },
          ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } },
          barPercentage: 0.5,
          categoryPercentage: 0.7
        },
        y: {
          stacked: false,
          beginAtZero: true,
          ...(yMax != null && { max: yMax }),
          grid: { color: '#E8EDF2' },
          ticks: {
            stepSize: step,
            callback: v => String(Math.round(Number(v)))
          }
        }
      },
      plugins: {
        legend: { position: 'top', labels: { padding: 15, font: { size: 12 } } },
        tooltip: { callbacks: { label: c => `${c.dataset.label}: ${Number(c.parsed.y).toLocaleString()}` } }
      }
    };
  }, [chart1DataMax]);

  // Graph 2: Daily Handle Time and Answer Time — from table Avg Handle Time, Avg Answer Time
  const chart2Data = useMemo(() => {
    if (!hasReportData) {
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb' }] };
    }
    return {
      labels: dataRows.map(row => row.date || ''),
      datasets: [
        { label: 'Avg Handle Time', data: dataRows.map(row => timeStringToSeconds(row.avg_handle_time)), backgroundColor: '#1E3A5F' },
        { label: 'Avg Answer Time', data: dataRows.map(row => timeStringToSeconds(row.avg_answer_time)), backgroundColor: '#FF9800' }
      ]
    };
  }, [dataRows, hasReportData]);
  const chart2Options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        grid: { color: '#E8EDF2' },
        ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } }
      },
      y: {
        beginAtZero: true,
        grid: { color: '#E8EDF2' },
        ticks: { callback: v => formatTimeForChart(v), font: { size: 11 } }
      }
    },
    plugins: {
      legend: { position: 'bottom', labels: { padding: 15, font: { size: 12 } } },
      tooltip: { callbacks: { label: c => `${c.dataset.label}: ${formatTimeForChart(c.parsed.y)}` } }
    }
  }), []);

  // Graph 3: Daily Abandoned Rates — orange bars (Abandoned Calls, right axis) + blue line (Abandoned Rate %, left axis)
  const chart3Data = useMemo(() => {
    if (!hasReportData) {
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', yAxisID: 'y1' }] };
    }
    return {
      labels: dataRows.map(row => row.date || ''),
      datasets: [
        { label: 'Abandoned Calls', data: dataRows.map(row => num(row.abandoned_calls)), backgroundColor: '#FF9800', yAxisID: 'y1' },
        {
          label: 'Abandoned Rate',
          data: dataRows.map(row => num(row.abandoned_rate)),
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
  const chart3Options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        type: 'linear',
        position: 'left',
        title: { display: true, text: 'Abandoned Rate (%)' },
        min: 0,
        max: 60,
        ticks: { callback: v => v + '%', stepSize: 10 },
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
    plugins: {
      legend: { position: 'bottom', labels: { padding: 15, font: { size: 12 } } },
      tooltip: { callbacks: { label: c => (c.dataset.label === 'Abandoned Rate' ? `${c.dataset.label}: ${c.parsed.y}%` : `${c.dataset.label}: ${c.parsed.y}`) } }
    }
  }), []);

  // Graph 4: Daily Call Volume by Queue — stacked bars (PW + Standard, left axis) + line (RTS Received, right axis)
  const chart4Data = useMemo(() => {
    if (!hasReportData) {
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', stack: 'stack1' }] };
    }
    return {
      labels: dataRows.map(row => row.date || ''),
      datasets: [
        { label: 'Password Reset Queue', data: dataRows.map(row => num(row.password_reset)), backgroundColor: '#FF9800', stack: 'stack1', yAxisID: 'y' },
        { label: 'Standard Queue', data: dataRows.map(row => num(row.standard)), backgroundColor: '#166534', stack: 'stack1', yAxisID: 'y' },
        {
          label: 'RTS Calls Received',
          data: dataRows.map(row => num(row.calls_received)),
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
  const chart4Options = useMemo(() => ({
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
        ticks: { callback: v => Number(v).toLocaleString(), stepSize: 50 }
      },
      y1: {
        type: 'linear',
        position: 'right',
        title: { display: true, text: 'Total RTS' },
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        ticks: { callback: v => Number(v).toLocaleString(), stepSize: 100 }
      },
      x: { stacked: true, grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45 } }
    },
    plugins: {
      legend: { position: 'bottom', labels: { padding: 15, font: { size: 12 } } },
      tooltip: { callbacks: { label: c => `${c.dataset.label}: ${Number(c.parsed.y).toLocaleString()}` } }
    }
  }), []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Performance Reports</h1>
          <p className="text-sm text-gray-600 mt-1">Historical data analysis and trends</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSendReport}
            disabled={sendReportStatus === 'sending' || !dataRows.length}
            className={`px-4 py-2 rounded-lg text-sm flex items-center space-x-2 ${
              sendReportStatus === 'sending' || !dataRows.length
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-[#1E3A5F] text-white hover:bg-[#152B47]'
            }`}
            title="Send report with current table and all 4 graphs by email"
          >
            <Mail className="w-4 h-4" />
            <span>{sendReportStatus === 'sending' ? 'Sending…' : '📧 Send Report'}</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-[#1976D2] text-white rounded-lg text-sm hover:bg-[#1565C0] flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Send Report success / error */}
      {sendReportStatus === 'success' && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-sm font-medium text-green-800">Report Sent Successfully</p>
        </div>
      )}
      {sendReportStatus === 'error' && sendReportError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-sm font-medium text-red-800">Send Report failed</p>
          <p className="text-sm text-red-700 mt-1">{sendReportError}</p>
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>
          
          <select
            value={queueFilter}
            onChange={(e) => setQueueFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option>All Queues</option>
            <option>RTS Queue</option>
            <option>AIROS Queue</option>
            <option>Password Reset</option>
            <option>Standard Queue</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option>Last 7 Days</option>
            <option>Last 14 Days</option>
            <option>Last 30 Days</option>
            <option>Custom Range</option>
          </select>

          {dateRange === 'Custom Range' && (
            <>
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-gray-600" />
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder="Start Date"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder="End Date"
                />
              </div>
            </>
          )}

          <button
            onClick={handleApplyFilters}
            className="px-4 py-2 bg-[#1976D2] text-white rounded-lg text-sm hover:bg-[#1565C0]"
          >
            Apply
          </button>
          <button
            onClick={handleClearFilters}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Report loading / error */}
      {reportError && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded">
          <p className="text-sm text-amber-800">⚠️ {reportError} — showing sample data. Retrying every 30s.</p>
        </div>
      )}
      {reportLoading && !liveReportRows && (
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
          <p className="text-sm text-blue-800">Loading performance report from API…</p>
        </div>
      )}

      {/* Data Table Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">Performance report</h3>
          {liveReportRows && !reportError && (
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
                <th className="px-4 py-3 text-right text-xs font-medium">AIROS Calls</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Password Reset</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Standard Queue</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Avg Handle Time</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Avg Answer Time</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Abandoned Rate</th>
                <th className="px-4 py-3 text-right text-xs font-medium">Abandoned Calls</th>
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
                  <td className="px-4 py-3 text-sm text-gray-700 text-right font-mono">{row.avg_handle_time}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right font-mono">{row.avg_answer_time}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex px-2 py-1 rounded text-sm font-semibold ${getAbandonedRateColor(row.abandoned_rate)}`}>
                      {row.abandoned_rate}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700 text-right">{formatNumber(row.abandoned_calls)}</td>
                </tr>
              ))}
              {/* Totals Row */}
              {totalsRow && (
                <tr className="bg-[#1E3A5F] text-white font-bold">
                  <td className="px-4 py-3 text-sm">{totalsRow.date}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.calls_received)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.calls_handled)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.airos)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.password_reset)}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.standard)}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{totalsRow.avg_handle_time}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{totalsRow.avg_answer_time}</td>
                  <td className="px-4 py-3 text-sm text-right">{totalsRow.abandoned_rate}%</td>
                  <td className="px-4 py-3 text-sm text-right">{formatNumber(totalsRow.abandoned_calls)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Section — below table, same live data */}
      <div className="space-y-6">
        {/* Graph 1: Daily Calls Received and Handled */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Daily Calls Received and Handled</h3>
            <button
              onClick={() => handleExportChartPNG(chart1Ref, 'daily_calls_received_handled')}
              className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300 flex items-center space-x-1"
            >
              <Download className="w-3 h-3" />
              <span>PNG</span>
            </button>
          </div>
          <p className="text-xs text-gray-500 mb-2">Based on Performance report table above. Charts update when report data loads.</p>
          <div className="w-full overflow-hidden" style={{ height: 320, minHeight: 320 }}>
            <Bar
              key={`chart1-${dataRows.length}-${(dataRows[0]?.date ?? '')}`}
              ref={chart1Ref}
              data={chart1Data}
              options={chart1Options}
            />
          </div>
        </div>

        {/* Graph 2 & 3: two-column row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Graph 2: Daily Handle Time and Answer Time */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Daily Handle Time and Answer Time</h3>
              <button
                onClick={() => handleExportChartPNG(chart2Ref, 'daily_handle_answer_time')}
                className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300 flex items-center space-x-1"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
            <div className="w-full overflow-hidden" style={{ height: 320, minHeight: 320 }}>
              <Bar
                key={`chart2-${dataRows.length}-${(dataRows[0]?.date ?? '')}`}
                ref={chart2Ref}
                data={chart2Data}
                options={chart2Options}
              />
            </div>
          </div>

          {/* Graph 3: Daily Abandoned Rates */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Daily Abandoned Rates</h3>
              <button
                onClick={() => handleExportChartPNG(chart3Ref, 'daily_abandoned_rates')}
                className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300 flex items-center space-x-1"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
            <div className="w-full overflow-hidden" style={{ height: 320, minHeight: 320 }}>
              <Chart
                type="bar"
                key={`chart3-${dataRows.length}-${(dataRows[0]?.date ?? '')}`}
                ref={chart3Ref}
                data={chart3Data}
                options={chart3Options}
              />
            </div>
          </div>
        </div>

        {/* Graph 4: Daily Call Volume by Queue */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Daily Call Volume by Queue</h3>
            <button
              onClick={() => handleExportChartPNG(chart4Ref, 'daily_call_volume_by_queue')}
              className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300 flex items-center space-x-1"
            >
              <Download className="w-3 h-3" />
              <span>PNG</span>
            </button>
          </div>
          <div className="w-full overflow-hidden" style={{ height: 320, minHeight: 320 }}>
            <Chart
              type="bar"
              key={`chart4-${dataRows.length}-${(dataRows[0]?.date ?? '')}`}
              ref={chart4Ref}
              data={chart4Data}
              options={chart4Options}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
