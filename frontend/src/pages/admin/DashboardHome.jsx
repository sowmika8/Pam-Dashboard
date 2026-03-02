import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { apiFetch, toApiDate, isApiTimeoutError } from '@/api/dashboardApi';

// Status display name -> color key for badges
const STATUS_COLOR_MAP = {
  Available: 'green',
  Break: 'amber',
  'On Call': 'blue',
  'After Call': 'blue',
  'After Call Work': 'blue',
  ACW: 'blue',
  Offline: 'gray'
};

const DashboardHome = () => {
  const [liveApiData, setLiveApiData] = useState(null);
  const [queueData, setQueueData] = useState([]);
  const [agentData, setAgentData] = useState([]);
  const [apiError, setApiError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [flashUpdate, setFlashUpdate] = useState(false);
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState(null);
  const [previousCallsHandled, setPreviousCallsHandled] = useState(null);
  const [lastDataChangeTime, setLastDataChangeTime] = useState(new Date());

  const parseTs = (v) => {
    if (v == null || v === '') return 0;
    if (typeof v === 'number' && !isNaN(v)) return v;
    const d = new Date(v);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  };

  // Single fetch: callsummary (KPIs + queue table), agent_events (agent status), ctr (handled per agent). Same data as Manager/Agent views.
  const fetchLiveData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = toApiDate(new Date());
      const t = Date.now();
      const opts = { start_date: today, end_date: today, _t: t };
      const [callSummaryRes, agentEventsRes, ctrRes] = await Promise.all([
        apiFetch('get_callsummary_kpi', { ...opts, limit: 100 }),
        apiFetch('get_agent_events', { ...opts, limit: 500 }),
        apiFetch('get_ctr_records', { ...opts, limit: 1000 })
      ]);
      const rows = callSummaryRes.data ?? [];
      let calls_received = 0, calls_handled = 0, abandoned_calls = 0;
      let abandonment_rate = '0%';
      let avg_handle_time = '00:00:00', avg_answer_time = '00:00:00';
      const queueMap = {};
      rows.forEach((r) => {
        calls_received += parseInt(r.calls_received, 10) || 0;
        calls_handled += parseInt(r.calls_handled, 10) || 0;
        abandoned_calls += parseInt(r.abandoned_calls, 10) || 0;
        const qName = r.queue_name || '—';
        if (!queueMap[qName]) {
          queueMap[qName] = { queue: qName, handled: 0, abandoned: 0, avgHandle: r.avg_handle_time || '00:00:00' };
        }
        queueMap[qName].handled += parseInt(r.calls_handled, 10) || 0;
        queueMap[qName].abandoned += parseInt(r.abandoned_calls, 10) || 0;
        if (r.avg_handle_time) queueMap[qName].avgHandle = r.avg_handle_time;
        if (r.abandonment_rate) abandonment_rate = typeof r.abandonment_rate === 'string' ? r.abandonment_rate : `${r.abandonment_rate}%`;
        if (r.avg_handle_time) avg_handle_time = r.avg_handle_time;
        if (r.avg_answer_time) avg_answer_time = r.avg_answer_time;
      });
      const queueList = Object.values(queueMap);
      const hasL1Password = queueList.some((q) => (q.queue || '').toLowerCase().includes('password') || (q.queue || '').includes('L1PasswordQueue'));
      if (!hasL1Password) {
        queueList.push({ queue: 'L1PasswordQueue', handled: 0, abandoned: 0, avgHandle: 'N/A' });
      }
      if (rows.length > 1 && calls_received > 0) {
        abandonment_rate = `${Math.round((abandoned_calls / calls_received) * 100)}%`;
      }
      setQueueData(queueList);
      setLiveApiData({
        dashboard_data: {
          rts_calls_received: calls_received,
          rts_calls_handled: calls_handled,
          abandoned_calls,
          abandonment_rate,
          avg_handle_time,
          avg_answer_time,
          last_updated: today
        },
        ...callSummaryRes
      });
      // Agent Performance: latest event per agent (newest timestamp) so status/time/metrics update
      const eventList = agentEventsRes.data ?? [];
      const byAgent = {};
      eventList.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        const ts = parseTs(e.event_time || e.event_timestamp || e.timestamp);
        const prev = byAgent[un];
        const prevTs = prev ? parseTs(prev.event_time || prev.event_timestamp || prev.timestamp) : 0;
        if (!prev || ts > prevTs) byAgent[un] = e;
      });
      const ctrList = ctrRes.data ?? [];
      const handledByAgent = {};
      const key = (un) => (un || '').trim().toLowerCase();
      ctrList.forEach((c) => {
        const un = (c.agent_username || c.agent_name || c.agent_id || '').trim();
        if (!un) return;
        const k = key(un);
        const handled = parseInt(c.is_handled, 10) === 1;
        if (handled) {
          handledByAgent[k] = (handledByAgent[k] || 0) + 1;
        }
      });
      const agentList = Object.values(byAgent).map((e) => {
        const name = (e.agent_username || e.agent_name || '—').trim();
        const nameKey = key(name);
        const status = (e.current_status_name || e.status || 'Offline').trim();
        const durationSec = parseInt(e.duration_in_status_seconds, 10) || 0;
        return {
          name: name || '—',
          status,
          statusColor: STATUS_COLOR_MAP[status] || 'gray',
          time: durationSec,
          handled: handledByAgent[nameKey] ?? handledByAgent[name] ?? 0,
          breakOver15: status === 'Break' && durationSec > 900
        };
      });
      setAgentData(agentList);
      const currentHour = new Date().getHours();
      const isBusinessHours = currentHour >= 7 && currentHour <= 17;
      if (previousCallsHandled !== null && calls_handled === previousCallsHandled && isBusinessHours && (new Date() - lastDataChangeTime) > 10 * 60 * 1000) {
        setApiError('Data pipeline might be stalled - no new calls in 10+ minutes');
      } else if (calls_handled !== previousCallsHandled) {
        setLastDataChangeTime(new Date());
        setApiError(null);
      }
      setPreviousCallsHandled(calls_handled);
      setLastUpdate(new Date());
      setFlashUpdate(true);
      setTimeout(() => setFlashUpdate(false), 600);
      console.log('✅ Admin dashboard data loaded (in sync with Manager/Agent)');
    } catch (error) {
      console.error('❌ Failed to fetch live data:', error);
      setApiError(error?.message || `Connection error: ${String(error)}`);
      setQueueData([]);
      setAgentData([]);
    } finally {
      setIsLoading(false);
    }
  }, [previousCallsHandled, lastDataChangeTime]);

  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 10000);
    return () => clearInterval(interval);
  }, [fetchLiveData]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') fetchLiveData();
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [fetchLiveData]);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const connectLiveTiles = [
    { 
      label: 'RTS Calls Received', 
      value: liveApiData?.dashboard_data?.rts_calls_received ?? 0, 
      delta: 'Live data', 
      prior: '-', 
      isNegative: false,
      isLive: true
    },
    { 
      label: 'RTS Calls Handled', 
      value: liveApiData?.dashboard_data?.rts_calls_handled ?? 0, 
      delta: 'Live data', 
      prior: '-', 
      isNegative: false,
      isLive: true
    },
    { 
      label: 'Avg Handle Time', 
      value: liveApiData?.dashboard_data?.avg_handle_time ?? '00:00:00', 
      delta: 'Live data', 
      prior: '-', 
      isNegative: false,
      isLive: true,
      alert: (() => {
        const time = liveApiData?.dashboard_data?.avg_handle_time;
        if (!time) return null;
        const [h, m, s] = time.split(':').map(Number);
        const totalSeconds = h * 3600 + m * 60 + s;
        return totalSeconds > 600 ? 'Long Call Duration Warning' : null;
      })()
    },
    { 
      label: 'Avg Answer Time', 
      value: liveApiData?.dashboard_data?.avg_answer_time ?? '00:00:00', 
      delta: 'Live data', 
      prior: '-', 
      isNegative: false,
      isLive: true
    },
    { 
      label: 'Abandonment Rate', 
      value: liveApiData?.dashboard_data?.abandonment_rate ?? '0%', 
      delta: 'Live data', 
      prior: '-', 
      hasAlert: (() => {
        const rate = liveApiData?.dashboard_data?.abandonment_rate;
        if (!rate || typeof rate !== 'string') return false;
        const numRate = parseFloat(rate.replace('%', '').trim());
        return !isNaN(numRate) && numRate > 25;
      })(),
      isNegative: false,
      isLive: true
    },
    { 
      label: 'Abandoned Calls', 
      value: liveApiData?.dashboard_data?.abandoned_calls ?? 0, 
      delta: 'Live data', 
      prior: '-', 
      isNegative: false,
      isLive: true,
      alert: liveApiData?.dashboard_data?.abandoned_calls > 10 ? 'High Drop Rate Detected' : null
    }
  ];

  const statusColors = {
    amber: { bg: 'bg-amber-100', text: 'text-amber-800' },
    green: { bg: 'bg-green-100', text: 'text-green-800' },
    blue: { bg: 'bg-blue-100', text: 'text-blue-800' },
    gray: { bg: 'bg-gray-100', text: 'text-gray-800' }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-sm text-gray-600 mt-1">Live call center status as of today</p>
      </div>

      {/* Loading Spinner Overlay */}
      {isLoading && !liveApiData && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1E3A5F]"></div>
            <p className="text-gray-700 font-medium">Loading Amazon Connect Data...</p>
          </div>
        </div>
      )}

      {/* AMAZON CONNECT LIVE */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <h3 className="text-lg font-bold text-gray-900">Amazon Connect Live</h3>
            <div className="flex items-center space-x-1">
              <div className={`w-2 h-2 rounded-full ${liveApiData ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className={`text-xs font-medium px-2 py-1 rounded ${liveApiData ? 'text-green-600 bg-green-50' : 'text-gray-600 bg-gray-100'}`}>
                {liveApiData ? 'Live' : 'Connecting...'}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {/* Manual Refresh Button */}
            <button
              onClick={fetchLiveData}
              disabled={isLoading}
              className={`px-3 py-1.5 text-xs rounded flex items-center space-x-1 ${
                isLoading 
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                  : 'bg-[#1E3A5F] text-white hover:bg-[#152B47]'
              }`}
            >
              <svg className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{isLoading ? 'Loading...' : 'Refresh'}</span>
            </button>
            {liveApiData?.dashboard_data?.last_updated && (
              <span className="text-xs text-gray-500">Date: {liveApiData.dashboard_data.last_updated}</span>
            )}
            <span className="text-xs text-gray-500">Last updated: {lastUpdate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            <span className="text-xs text-gray-400">Auto-refresh: 30s (same as Manager)</span>
          </div>
        </div>

        {/* API Error Banner - Enhanced */}
        {apiError && (
          <div className="bg-red-50 border-l-4 border-l-red-500 p-4 rounded mb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start flex-1 min-w-0">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-600" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3 flex-1 min-w-0">
                  <p className="text-sm font-medium text-red-800">
                    {isApiTimeoutError({ message: apiError }) ? 'API Timeout (504)' : 'API Connection Error'}
                  </p>
                  <p className="text-sm text-red-700 mt-1">{apiError}</p>
                  <p className="text-xs text-red-600 mt-2">
                    {isApiTimeoutError({ message: apiError }) ? (
                      <>
                        • The analytics backend took too long to respond (API Gateway/Lambda timeout).<br/>
                        • Try again in a moment or refresh the page.<br/>
                        • If this keeps happening, reduce date range or ask your admin to increase the backend timeout.
                      </>
                    ) : (
                      <>
                        • Check browser console (F12) for detailed error logs.<br/>
                        • Verify CORS is enabled on API Gateway.<br/>
                        • Confirm the API endpoint is accessible.
                      </>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setApiError(null); fetchLiveData(); }}
                className="flex-shrink-0 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Waiting for Data State */}
        {liveApiData?.dashboard_data && liveApiData.dashboard_data.rts_calls_handled === 0 && liveApiData.dashboard_data.abandoned_calls === 0 && (
          <div className="bg-blue-50 border-l-4 border-l-blue-500 p-3 rounded mb-4">
            <p className="text-sm text-blue-800 font-medium">⏳ Waiting for Data - No calls recorded yet for today</p>
          </div>
        )}

        {/* Alert Banners for Thresholds */}
        {liveApiData?.dashboard_data?.abandoned_calls > 10 && (
          <div className="bg-red-50 border-l-4 border-l-red-500 p-3 rounded mb-4">
            <p className="text-sm text-red-800 font-medium">🚨 High Drop Rate Detected - {liveApiData.dashboard_data.abandoned_calls} abandoned calls</p>
          </div>
        )}
        {(() => {
          const time = liveApiData?.dashboard_data?.avg_handle_time;
          if (!time) return null;
          const [h, m, s] = time.split(':').map(Number);
          const totalSeconds = h * 3600 + m * 60 + s;
          if (totalSeconds > 600) {
            return (
              <div className="bg-amber-50 border-l-4 border-l-amber-500 p-3 rounded mb-4">
                <p className="text-sm text-amber-800 font-medium">⚠️ Long Call Duration Warning - Average handle time: {time}</p>
              </div>
            );
          }
          return null;
        })()}

        {/* 6 Live KPI Tiles */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {connectLiveTiles.map((tile, idx) => (
            <div 
              key={idx}
              className={`p-3 rounded-lg transition-colors ${
                flashUpdate && tile.isLive ? 'bg-[#FFF7ED]' : 'bg-gray-50'
              } ${tile.hasAlert ? 'border-t-4 border-t-amber-500' : ''} ${
                tile.alert ? 'border-2 border-red-500' : ''
              }`}
            >
              <p className="text-xs text-gray-600 mb-1">{tile.label}</p>
              <p className={`text-xl font-bold ${tile.alert ? 'text-red-600' : 'text-[#1E3A5F]'}`}>
                {tile.value}
              </p>
              <div className="flex items-center justify-between mt-1">
                <span className={`text-xs ${tile.isNegative ? 'text-red-600' : 'text-green-600'}`}>{tile.delta}</span>
                <span className="text-xs text-gray-400">Prior: {tile.prior}</span>
              </div>
              {tile.alert && (
                <p className="text-xs text-red-600 font-medium mt-1">{tile.alert}</p>
              )}
            </div>
          ))}
        </div>

        {/* Queue Table */}
        <h4 className="font-semibold text-gray-900 mb-3">Queue Performance</h4>
        <table className="w-full mb-6">
          <thead className="bg-[#1E3A5F] text-white">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium">Queue</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Contacts Handled</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Contacts Abandoned</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Avg Handle Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {queueData.length === 0 && !isLoading && (
              <tr><td colSpan="4" className="px-4 py-4 text-center text-sm text-gray-500">No queue data for today</td></tr>
            )}
            {queueData.map((q, idx) => (
              <tr key={idx}>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{q.queue}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{q.handled}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{q.abandoned}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{q.avgHandle}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Agent Performance (same source as Manager Agents page: get_agent_events + get_ctr_records) */}
        <h4 className="font-semibold text-gray-900 mb-3">Agent Performance</h4>
        <table className="w-full">
          <thead className="bg-[#1E3A5F] text-white">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium">Agent</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Status</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Time in Status</th>
              <th className="px-4 py-2 text-left text-xs font-medium">Handled Today</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {agentData.length === 0 && !isLoading && (
              <tr><td colSpan="4" className="px-4 py-4 text-center text-sm text-gray-500">No agent data for today</td></tr>
            )}
            {[...agentData].sort((a, b) => (b.breakOver15 ? 1 : 0) - (a.breakOver15 ? 1 : 0)).map((agent, idx) => (
              <tr
                key={idx}
                className={`hover:bg-gray-50 ${agent.breakOver15 ? 'border-l-4 border-l-amber-500' : ''}`}
              >
                <td className="px-4 py-3 text-sm font-medium text-gray-900 flex items-center space-x-2">
                  {agent.breakOver15 && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                  <span>{agent.name}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[agent.statusColor]?.bg || 'bg-gray-100'} ${statusColors[agent.statusColor]?.text || 'text-gray-800'}`}>
                    {agent.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {agent.status === 'Offline' ? '--' : formatTime(agent.time)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{agent.handled}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Threshold Modal */}
      {showThresholdModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-96">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Set Alert Threshold for {selectedMetric}</h3>
            <input 
              type="text" 
              placeholder="Enter threshold value"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4"
            />
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setShowThresholdModal(false)}
                className="flex-1 px-4 py-2 bg-[#1E3A5F] text-white rounded-lg hover:bg-[#152B47]"
              >
                Save
              </button>
              <button 
                onClick={() => setShowThresholdModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardHome;
