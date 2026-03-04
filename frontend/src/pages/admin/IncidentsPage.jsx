import React, { useState, useMemo } from 'react';
import { Download, X } from 'lucide-react';
import { Bar, Chart } from 'react-chartjs-2';
import '@/chartConfig';
import { useServiceNowMetrics } from '@/hooks/useServiceNowMetrics';

const sum = (arr) => (Array.isArray(arr) ? arr.reduce((a, b) => a + b, 0) : 0);
const sliceByIndex = (arr, indices) => {
  if (!Array.isArray(arr)) return [];
  const idx = indices ?? arr.map((_, i) => i);
  return idx.map((i) => arr[i]);
};

const parseDateKey = (s) => {
  const [m, d] = String(s).split('/').map(Number);
  return (m || 0) * 32 + (d || 0);
};
const inRange = (dateStr, fromKey, toKey) => {
  const k = parseDateKey(dateStr);
  return k >= fromKey && k <= toKey;
};

/** Today as YYYY-MM-DD */
const todayYYYYMMDD = () => {
  const d = new Date();
  return d.toISOString().slice(0, 10);
};
/** Date offset by days, as YYYY-MM-DD */
const addDays = (dateStr, days) => {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
/** MM/DD + year -> YYYY-MM-DD */
const mmddToYYYYMMDD = (mmdd, year) => {
  const [m, d] = String(mmdd).split('/').map(Number);
  if (!m || !d) return todayYYYYMMDD();
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
};

const THRESHOLD_UNRESOLVED = 1400;

// Table columns match PW Reset list: PW Reset Running Total, Password Reset Requests, WellSky PW Resets, WellSky Rehab PW Resets, AD PW Resets, TigerConnect PW Resets, Other PW Resets
const getPwRunningTotal = (dailyPwResets) => {
  let running = 0;
  return dailyPwResets.map((n) => (running += n));
};

// Build CSV from filtered table data and trigger download (Excel-compatible)
const exportTableToCSV = (filteredData, kpisData, dateRangeLabel) => {
  const hasApiPwRunning = Array.isArray(filteredData.pw_reset_running_total) && filteredData.pw_reset_running_total.length === filteredData.dates.length;
  const pwRunningTotal = hasApiPwRunning ? filteredData.pw_reset_running_total : getPwRunningTotal(filteredData.dailyPwResets);
  const headers = [
    'Date',
    'Incidents Opened',
    'Incidents Resolved',
    'Incidents Unresolved',
    'Status',
    'Interactions',
    'PW Reset Running Total',
    'Password Reset Requests',
    'WellSky PW Resets',
    'WellSky Rehab PW Resets',
    'AD PW Resets',
    'TigerConnect PW Resets',
    'Other PW Resets',
  ];
  const escape = (v) => {
    const s = String(v ?? '');
    if (/[,"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const hasApiUnresolved = Array.isArray(filteredData.incidents_unresolved) && filteredData.incidents_unresolved.length === filteredData.dates.length;
  const hasApiStatus = Array.isArray(filteredData.status) && filteredData.status.length === filteredData.dates.length;
  const rows = filteredData.dates.map((date, i) => {
    const unresolved = hasApiUnresolved ? filteredData.incidents_unresolved[i] : (filteredData.incidents_opened[i] - filteredData.incidents_resolved[i]);
    const status = hasApiStatus && filteredData.status[i] ? String(filteredData.status[i]).toUpperCase() : (unresolved > 200 ? 'High' : unresolved >= 100 ? 'Medium' : 'Low');
    return [
      date,
      filteredData.incidents_opened[i],
      filteredData.incidents_resolved[i],
      unresolved,
      status,
      filteredData.interactions[i],
      pwRunningTotal[i],
      filteredData.pw_reset_requests[i],
      filteredData.wellsky_pw[i],
      filteredData.wellsky_rehab_pw[i],
      filteredData.ad_pw[i],
      filteredData.tigerconnect_pw[i],
      filteredData.other_pw[i],
    ].map(escape);
  });
  const totalRow = [
    'Total',
    kpisData.totalOpened,
    kpisData.totalResolved,
    kpisData.totalUnresolved,
    kpisData.totalUnresolved > 200 ? 'High' : kpisData.totalUnresolved >= 100 ? 'Medium' : 'Low',
    kpisData.totalInteractions,
    sum(filteredData.dailyPwResets),
    sum(filteredData.pw_reset_requests),
    sum(filteredData.wellsky_pw),
    sum(filteredData.wellsky_rehab_pw),
    sum(filteredData.ad_pw),
    sum(filteredData.tigerconnect_pw),
    sum(filteredData.other_pw),
  ].map(escape);
  const csv = [headers.join(','), ...rows.map((r) => r.join(',')), totalRow.join(',')].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `incident-summary-${dateRangeLabel.replace(/[^a-zA-Z0-9-]/g, '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

const IncidentsPage = () => {
  const [showAlertBanner, setShowAlertBanner] = useState(true);
  const [dateRange, setDateRange] = useState('all');
  const [customFrom, setCustomFrom] = useState('12/15');
  const [customTo, setCustomTo] = useState('12/31');
  const [appliedCustomFrom, setAppliedCustomFrom] = useState('12/15');
  const [appliedCustomTo, setAppliedCustomTo] = useState('12/31');

  const { start_date: apiStartDate, end_date: apiEndDate } = useMemo(() => {
    const today = todayYYYYMMDD();
    const y = new Date().getFullYear();
    if (dateRange === 'custom') {
      return {
        start_date: mmddToYYYYMMDD(appliedCustomFrom, y),
        end_date: mmddToYYYYMMDD(appliedCustomTo, y),
      };
    }
    if (dateRange === 'all') {
      return { start_date: addDays(today, -365), end_date: today };
    }
    const days = Math.min(parseInt(dateRange, 10) || 7, 365);
    return { start_date: addDays(today, -days), end_date: today };
  }, [dateRange, appliedCustomFrom, appliedCustomTo]);

  const { data: apiData, loading, error, lastUpdate, refetch } = useServiceNowMetrics({
    start_date: apiStartDate,
    end_date: apiEndDate,
  });

  const rawDates = apiData?.dates ?? [];
  const n = rawDates.length;

  const indices = useMemo(() => {
    if (n === 0) return null;
    if (dateRange === 'custom') {
      const fromKey = parseDateKey(appliedCustomFrom);
      const toKey = parseDateKey(appliedCustomTo);
      const out = [];
      rawDates.forEach((d, i) => {
        if (inRange(d, fromKey, toKey)) out.push(i);
      });
      return out.length ? out : null;
    }
    if (dateRange === 'all') return null;
    const k = Math.min(parseInt(dateRange, 10) || 7, n);
    return Array.from({ length: k }, (_, i) => n - 1 - i).reverse();
  }, [dateRange, appliedCustomFrom, appliedCustomTo, n, rawDates]);

  const filtered = useMemo(() => {
    const idx = indices ?? rawDates.map((_, i) => i);
    const dates = sliceByIndex(rawDates, idx);
    const incidents_opened = sliceByIndex(apiData?.incidents_opened ?? [], idx);
    const incidents_resolved = sliceByIndex(apiData?.incidents_resolved ?? [], idx);
    const incidents_unresolved = sliceByIndex(apiData?.incidents_unresolved ?? [], idx);
    const interactions = sliceByIndex(apiData?.interactions ?? [], idx);
    const pw_reset_requests = sliceByIndex(apiData?.pw_reset_requests ?? [], idx);
    const pw_reset_running_total = sliceByIndex(apiData?.pw_reset_running_total ?? [], idx);
    const wellsky_pw = sliceByIndex(apiData?.wellsky_pw ?? [], idx);
    const wellsky_rehab_pw = sliceByIndex(apiData?.wellsky_rehab_pw ?? [], idx);
    const ad_pw = sliceByIndex(apiData?.ad_pw ?? [], idx);
    const tigerconnect_pw = sliceByIndex(apiData?.tigerconnect_pw ?? [], idx);
    const other_pw = sliceByIndex(apiData?.other_pw ?? [], idx);
    const status = sliceByIndex(apiData?.status ?? [], idx);
    const dailyPwResets = sliceByIndex(apiData?.dailyPwResets ?? [], idx);
    const wellskyTotal = sliceByIndex(apiData?.wellskyTotal ?? [], idx);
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
    };
  }, [indices, apiData, rawDates]);

  const kpis = useMemo(() => {
    const d = filtered;
    const summary = apiData?.summary;
    const totalOpened = summary?.total_incidents_opened != null ? Number(summary.total_incidents_opened) : sum(d.incidents_opened);
    const totalResolved = summary?.total_incidents_resolved != null ? Number(summary.total_incidents_resolved) : sum(d.incidents_resolved);
    const totalUnresolved = summary?.total_incidents_unresolved != null ? Number(summary.total_incidents_unresolved) : totalOpened - totalResolved;
    const totalInteractions = summary?.total_interactions != null ? Number(summary.total_interactions) : sum(d.interactions);
    const totalPwResets = summary?.total_password_resets != null ? Number(summary.total_password_resets) : sum(d.dailyPwResets);
    const pwResetRunningTotal = summary?.pw_reset_running_total != null ? Number(summary.pw_reset_running_total) : sum(d.dailyPwResets);
    const n = d.dates.length;
    const thisWeekN = Math.min(7, Math.floor(n / 2));
    const lastWeekN = n - thisWeekN;
    const thisWeek = {
      opened: sum(d.incidents_opened.slice(-thisWeekN)),
      resolved: sum(d.incidents_resolved.slice(-thisWeekN)),
      interactions: sum(d.interactions.slice(-thisWeekN)),
      pw: sum(d.dailyPwResets.slice(-thisWeekN)),
    };
    const lastWeek =
      lastWeekN > 0
        ? {
            opened: sum(d.incidents_opened.slice(0, lastWeekN)),
            resolved: sum(d.incidents_resolved.slice(0, lastWeekN)),
            interactions: sum(d.interactions.slice(0, lastWeekN)),
            pw: sum(d.dailyPwResets.slice(0, lastWeekN)),
          }
        : { opened: 0, resolved: 0, interactions: 0, pw: 0 };
    const trend = (a, b) => (b == null ? '' : a > b ? 'up' : a < b ? 'down' : '');
    return {
      totalOpened,
      totalResolved,
      totalUnresolved,
      totalInteractions,
      totalPwResets,
      pwResetRunningTotal,
      trendOpened: trend(thisWeek.opened, lastWeek.opened),
      trendResolved: trend(thisWeek.resolved, lastWeek.resolved),
      trendUnresolved: trend(thisWeek.opened - thisWeek.resolved, lastWeek.opened - lastWeek.resolved),
      trendInteractions: trend(thisWeek.interactions, lastWeek.interactions),
      trendPw: trend(thisWeek.pw, lastWeek.pw),
    };
  }, [filtered, apiData?.summary]);

  const statusBadge = (totalUnresolved) => {
    if (totalUnresolved > 200) return { label: 'High', className: 'bg-red-100 text-red-800' };
    if (totalUnresolved >= 100) return { label: 'Medium', className: 'bg-amber-100 text-amber-800' };
    return { label: 'Low', className: 'bg-green-100 text-green-800' };
  };

  const rowBadge = (unresolved) => {
    if (unresolved > 200) return { label: 'High', className: 'bg-red-100 text-red-800' };
    if (unresolved >= 100) return { label: 'Medium', className: 'bg-amber-100 text-amber-800' };
    return { label: 'Low', className: 'bg-green-100 text-green-800' };
  };
  const apiStatusToBadge = (s) => {
    const u = (s || '').toUpperCase();
    if (u === 'HIGH') return { label: 'High', className: 'bg-red-100 text-red-800' };
    if (u === 'MEDIUM') return { label: 'Medium', className: 'bg-amber-100 text-amber-800' };
    return { label: 'Low', className: 'bg-green-100 text-green-800' };
  };

  const tooltipOptions = {
    callbacks: {
      label: (ctx) => {
        const v = ctx.raw;
        const label = (ctx.dataset.label || '') + ': ';
        return label + (typeof v === 'number' ? v.toLocaleString() : v);
      },
    },
  };

  const statusTotal = statusBadge(kpis.totalUnresolved);

  const dateRangeLabel =
    dateRange === 'custom'
      ? `${appliedCustomFrom}-to-${appliedCustomTo}`
      : dateRange === 'all'
        ? 'all-data'
        : `last-${dateRange}-days`;

  const handleApplyCustomRange = () => {
    setAppliedCustomFrom(customFrom);
    setAppliedCustomTo(customTo);
  };

  const handleExportTable = () => {
    exportTableToCSV(filtered, kpis, dateRangeLabel);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Incident Tracking & Password Resets</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm font-medium text-gray-600">Date range:</label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
          >
            <option value="7">Last 7 days</option>
            <option value="14">Last 14 days</option>
            <option value="30">Last 30 days</option>
            <option value="all">All data</option>
            <option value="custom">Custom range</option>
          </select>
          {dateRange === 'custom' && (
            <>
              <input
                type="text"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                placeholder="From (MM/DD)"
                className="w-24 px-2 py-2 border border-gray-300 rounded-lg text-sm"
                title="Start date"
              />
              <span className="text-gray-500">to</span>
              <input
                type="text"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                placeholder="To (MM/DD)"
                className="w-24 px-2 py-2 border border-gray-300 rounded-lg text-sm"
                title="End date"
              />
              <button
                type="button"
                onClick={handleApplyCustomRange}
                className="px-3 py-2 bg-[#2874A6] text-white rounded-lg text-sm font-medium hover:bg-[#1E3A5F]"
              >
                Apply range
              </button>
            </>
          )}
          <button type="button" onClick={handleExportTable} className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center gap-2">
            <Download className="w-4 h-4" />
            <span>Export All Data</span>
          </button>
        </div>
      </div>

      {/* Live data indicator */}
      {apiData && (
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span>Last updated: {lastUpdate ? lastUpdate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'}</span>
          <span>Auto-refresh: 30s</span>
        </div>
      )}

      {/* API Error Banner */}
      {error && (
        <div className="bg-red-50 border-l-4 border-l-red-500 p-4 rounded flex items-center justify-between gap-4">
          <p className="text-sm text-red-800">Failed to load ServiceNow metrics: {error}</p>
          <button type="button" onClick={() => refetch()} className="px-3 py-1.5 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && !apiData && (
        <div className="bg-blue-50 border-l-4 border-l-[#1E3A5F] p-4 rounded">
          <p className="text-sm text-[#1E3A5F]">Loading incident and password reset data…</p>
        </div>
      )}

      {/* Alert Banner */}
      {showAlertBanner && kpis.totalUnresolved > THRESHOLD_UNRESOLVED && (
        <div className="bg-amber-100 text-amber-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <span className="text-sm font-medium">
            Unresolved incidents exceed threshold of {THRESHOLD_UNRESOLVED.toLocaleString()}
          </span>
          <button onClick={() => setShowAlertBanner(false)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#1E3A5F]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Incidents Opened</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#1E3A5F]">{kpis.totalOpened.toLocaleString()}</span>
            {kpis.trendOpened === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendOpened === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#27AE60]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Incidents Resolved</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#27AE60]">{kpis.totalResolved.toLocaleString()}</span>
            {kpis.trendResolved === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendResolved === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#E74C3C]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Incidents Unresolved</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#E74C3C]">{kpis.totalUnresolved.toLocaleString()}</span>
            {kpis.trendUnresolved === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendUnresolved === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#8E44AD]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Interactions</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#8E44AD]">{kpis.totalInteractions.toLocaleString()}</span>
            {kpis.trendInteractions === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendInteractions === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#F39C12]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Password Resets</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#F39C12]">{kpis.totalPwResets.toLocaleString()}</span>
            {kpis.trendPw === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendPw === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-l-[#1E3A5F]">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">PW Reset Running Total</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-bold text-[#1E3A5F]">{(kpis.pwResetRunningTotal ?? kpis.totalPwResets).toLocaleString()}</span>
            {kpis.trendPw === 'up' && <span className="text-green-600 font-bold">↑</span>}
            {kpis.trendPw === 'down' && <span className="text-red-600 font-bold">↓</span>}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#1E3A5F] mb-4">Daily Incident Volume</h2>
          <div className="h-[320px]">
            <Bar
              data={{
                labels: filtered.dates,
                datasets: [
                  { label: 'Incidents Opened', data: filtered.incidents_opened, backgroundColor: '#1E3A5F' },
                  { label: 'Incidents Resolved', data: filtered.incidents_resolved, backgroundColor: '#F39C12' },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' }, tooltip: tooltipOptions },
                scales: {
                  x: { grid: { display: false }, ticks: { maxRotation: 45 } },
                  y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.06)' } },
                },
              }}
            />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#1E3A5F] mb-4">Daily Request Volume</h2>
          <div className="h-[320px]">
            <Chart
              type="bar"
              data={{
                labels: filtered.dates,
                datasets: [
                  { label: 'WellSky PW Resets', data: filtered.wellsky_pw, backgroundColor: '#F39C12', stack: 'pw', yAxisID: 'y' },
                  { label: 'WellSky Rehab PW Resets', data: filtered.wellsky_rehab_pw, backgroundColor: '#27AE60', stack: 'pw', yAxisID: 'y' },
                  { label: 'AD PW Resets', data: filtered.ad_pw, backgroundColor: '#2874A6', stack: 'pw', yAxisID: 'y' },
                  { label: 'TigerConnect PW Resets', data: filtered.tigerconnect_pw, backgroundColor: '#8E44AD', stack: 'pw', yAxisID: 'y' },
                  { label: 'Other PW Resets', data: filtered.other_pw, backgroundColor: '#58D68D', stack: 'pw', yAxisID: 'y' },
                  {
                    label: 'Password Reset Requests',
                    data: filtered.pw_reset_requests,
                    type: 'line',
                    borderColor: '#1E3A5F',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.2,
                    pointRadius: 3,
                    pointBackgroundColor: '#1E3A5F',
                    yAxisID: 'y1',
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' }, tooltip: tooltipOptions },
                scales: {
                  x: { grid: { display: false }, ticks: { maxRotation: 45 } },
                  y: { type: 'linear', position: 'left', beginAtZero: true, grid: { color: 'rgba(0,0,0,0.06)' } },
                  y1: { type: 'linear', position: 'right', beginAtZero: true, grid: { drawOnChartArea: false } },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-xl shadow-sm p-6 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold text-[#1E3A5F]">Summary by Date</h2>
          <div className="flex items-center gap-3 flex-wrap">
            <label className="text-sm font-medium text-gray-600">Date range:</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white min-w-[140px]"
            >
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="all">All data</option>
              <option value="custom">Custom range</option>
            </select>
            {dateRange === 'custom' && (
              <>
                <input
                  type="text"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  placeholder="From (MM/DD)"
                  className="w-24 px-2 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="text"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  placeholder="To (MM/DD)"
                  className="w-24 px-2 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomRange}
                  className="px-3 py-2 bg-[#2874A6] text-white rounded-lg text-sm font-medium hover:bg-[#1E3A5F]"
                >
                  Apply range
                </button>
              </>
            )}
            <span className="text-sm text-gray-500">
              {dateRange === 'custom'
                ? `Custom: ${appliedCustomFrom} – ${appliedCustomTo}`
                : dateRange === 'all'
                  ? 'All data'
                  : `Last ${dateRange} days`}
            </span>
            <button
              type="button"
              onClick={handleExportTable}
              className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download as Excel (CSV)</span>
            </button>
          </div>
        </div>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left py-3 px-3 font-semibold text-[#1E3A5F]">Date</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Incidents Opened</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Incidents Resolved</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Incidents Unresolved</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Status</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Interactions</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">PW Reset Running Total</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Password Reset Requests</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">WellSky PW Resets</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">WellSky Rehab PW Resets</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">AD PW Resets</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">TigerConnect PW Resets</th>
              <th className="text-right py-3 px-3 font-semibold text-[#1E3A5F]">Other PW Resets</th>
            </tr>
          </thead>
          <tbody>
            {(() => {
              const pwRunningTotal = getPwRunningTotal(filtered.dailyPwResets);
              const hasApiUnresolved = Array.isArray(filtered.incidents_unresolved) && filtered.incidents_unresolved.length === filtered.dates.length;
              const hasApiPwRunning = Array.isArray(filtered.pw_reset_running_total) && filtered.pw_reset_running_total.length === filtered.dates.length;
              const hasApiStatus = Array.isArray(filtered.status) && filtered.status.length === filtered.dates.length;
              return filtered.dates.map((date, i) => {
                const unresolved = hasApiUnresolved ? filtered.incidents_unresolved[i] : (filtered.incidents_opened[i] - filtered.incidents_resolved[i]);
                const badge = hasApiStatus && filtered.status[i] ? apiStatusToBadge(filtered.status[i]) : rowBadge(unresolved);
                const pwRunning = hasApiPwRunning ? filtered.pw_reset_running_total[i] : pwRunningTotal[i];
                return (
                  <tr key={date + i} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-3 text-left font-medium">{date}</td>
                    <td className="py-2 px-3 text-right">{filtered.incidents_opened[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.incidents_resolved[i]}</td>
                    <td className="py-2 px-3 text-right">{unresolved}</td>
                    <td className="py-2 px-3 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold uppercase ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">{filtered.interactions[i]}</td>
                    <td className="py-2 px-3 text-right">{pwRunning}</td>
                    <td className="py-2 px-3 text-right">{filtered.pw_reset_requests[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.wellsky_pw[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.wellsky_rehab_pw[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.ad_pw[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.tigerconnect_pw[i]}</td>
                    <td className="py-2 px-3 text-right">{filtered.other_pw[i]}</td>
                  </tr>
                );
              });
            })()}
          </tbody>
          <tfoot>
            <tr className="bg-gray-100 font-semibold">
              <td className="py-3 px-3 text-left">Total</td>
              <td className="py-3 px-3 text-right">{kpis.totalOpened.toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{kpis.totalResolved.toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{kpis.totalUnresolved.toLocaleString()}</td>
              <td className="py-3 px-3 text-right">
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold uppercase ${statusTotal.className}`}>
                  {statusTotal.label}
                </span>
              </td>
              <td className="py-3 px-3 text-right">{kpis.totalInteractions.toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{(kpis.pwResetRunningTotal ?? kpis.totalPwResets).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.pw_reset_requests).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.wellsky_pw).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.wellsky_rehab_pw).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.ad_pw).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.tigerconnect_pw).toLocaleString()}</td>
              <td className="py-3 px-3 text-right">{sum(filtered.other_pw).toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default IncidentsPage;
