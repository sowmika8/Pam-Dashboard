import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Pie } from 'react-chartjs-2';
import { apiFetch, toApiDate, isApiTimeoutError } from '@/api/dashboardApi';

const DashboardHome = () => {
  const [liveApiData, setLiveApiData] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [agentStatusData, setAgentStatusData] = useState(null);

  // Mock comparison data (will be replaced with real API data later)
  const mockComparisons = {
    calls_received: { change: 12, direction: 'up' },
    calls_handled: { change: 8, direction: 'up' },
    avg_handle_time: { change: 3, direction: 'up' },
    avg_answer_time: { change: 2, direction: 'down' },
    abandonment_rate: { change: 5, direction: 'up' },
    abandoned_calls: { change: 4, direction: 'up' }
  };

  // Parse "HH:MM:SS" to seconds for formatTime()
  const timeStringToSeconds = (str) => {
    if (typeof str === 'number') return str;
    if (!str || typeof str !== 'string') return 0;
    const parts = String(str).trim().split(':').map(Number);
    if (parts.length !== 3) return 0;
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  };

  // Fetch live data: get_callsummary_kpi for today, aggregate across queues
  const fetchLiveData = useCallback(async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Fetching Manager Dashboard data...');
      const today = toApiDate(new Date());
      const result = await apiFetch('get_callsummary_kpi', { start_date: today, end_date: today, limit: 100 });
      const rows = result.data ?? [];
      // Aggregate across queues for today (all values from API are strings)
      let calls_received = 0, calls_handled = 0, calls_abandoned = 0;
      let avgAnswerSecs = 0, avgHandleSecs = 0, n = 0;
      rows.forEach((r) => {
        calls_received += parseInt(r.calls_received, 10) || 0;
        calls_handled += parseInt(r.calls_handled, 10) || 0;
        calls_abandoned += parseInt(r.abandoned_calls, 10) || 0;
        const ans = timeStringToSeconds(r.avg_answer_time);
        const hdl = timeStringToSeconds(r.avg_handle_time);
        if (ans > 0 || hdl > 0) {
          avgAnswerSecs += ans;
          avgHandleSecs += hdl;
          n++;
        }
      });
      if (n > 0) {
        avgAnswerSecs /= n;
        avgHandleSecs /= n;
      }
      const mappedData = {
        today_date: today,
        data: {
          calls_received,
          calls_handled,
          calls_abandoned,
          avg_handle_time: avgHandleSecs,
          avg_wait_time_seconds: avgAnswerSecs,
          total_agents: null
        }
      };
      setLiveApiData(mappedData);
      setLastUpdate(new Date());
      setApiError(null);
      setIsLoading(false);
    } catch (error) {
      console.error('❌ Failed to fetch live data:', error);
      const message = error?.message ?? String(error);
      setApiError(message.includes('postMessage') || message.includes('clone')
        ? 'Live data temporarily unavailable (browser restriction). Retrying…'
        : `Failed to load live data: ${message}`);
      setIsLoading(false);
    }
  }, []);

  // Normalize Connect status so "On Call" and related states (Customer, Contact, Connected, Ringing, etc.) count correctly
  const normalizeStatus = (raw) => {
    if (raw != null && typeof raw !== 'string') raw = String(raw);
    if (!raw || typeof raw !== 'string') return 'Offline';
    const name = raw.trim();
    const lower = name.toLowerCase();
    if (lower.includes('available')) return 'Available';
    if (lower.includes('call') || lower === 'customer' || lower === 'contact' ||
        lower.includes('connect') || lower.includes('ringing') || lower.includes('incoming') ||
        lower.includes('dialing')) return 'On Call';
    if (lower.includes('break')) return 'Break';
    if (lower.includes('acw') || lower.includes('after call')) return 'After Call Work';
    if (lower.includes('offline')) return 'Offline';
    return name || 'Offline';
  };

  // Get raw status from event – API may use current_status_name, status, agent_status_name, etc.
  const getEventStatus = (e) => {
    const raw = (e.current_status_name ?? e.agent_status_name ?? e.status ?? e.agent_status ?? e.status_name ?? e.state ?? '').trim();
    if (raw) return normalizeStatus(raw);
    // Fallback: event_type (e.g. CONNECTED, RINGING) can mean On Call
    const et = (e.event_type ?? e.type ?? '').toString().toUpperCase();
    if (['CONNECTED', 'RINGING', 'INCOMING', 'DIALING', 'CUSTOMER', 'CONTACT'].includes(et)) return 'On Call';
    return 'Offline';
  };

  const parseTs = (v) => {
    if (v == null || v === '') return 0;
    if (typeof v === 'number' && !isNaN(v)) return v;
    const d = new Date(v);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  };

  // Fetch agent status: use get_agent_events, take latest per agent, count by normalized status
  const fetchAgentStatus = useCallback(async () => {
    try {
      const today = toApiDate(new Date());
      const t = Date.now();
      const result = await apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500, _t: t });
      const rawList = result.data ?? result.events ?? (Array.isArray(result) ? result : []);
      if (!Array.isArray(rawList) || rawList.length === 0) {
        setAgentStatusData({ total: 0, available: 0, on_call: 0, break: 0, offline: 0, acw: 0 });
        return;
      }
      // Latest event per agent (newest timestamp so On Call updates correctly)
      const byAgent = {};
      rawList.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        const ts = parseTs(e.event_time || e.event_timestamp || e.timestamp);
        const prev = byAgent[un];
        const prevTs = prev ? parseTs(prev.event_time || prev.event_timestamp || prev.timestamp) : 0;
        if (!prev || ts > prevTs) byAgent[un] = e;
      });
      const statusCounts = { Available: 0, 'On Call': 0, Break: 0, Offline: 0, ACW: 0, 'After Call Work': 0 };
      Object.values(byAgent).forEach((e) => {
        const name = getEventStatus(e);
        if (name in statusCounts) statusCounts[name]++;
        else if (name === 'After Call Work') statusCounts['ACW']++;
        else statusCounts['Offline']++;
      });
      const total = Object.keys(byAgent).length;
      const acw = statusCounts['ACW'] + statusCounts['After Call Work'];
      setAgentStatusData({
        total,
        available: statusCounts['Available'],
        on_call: statusCounts['On Call'],
        break: statusCounts['Break'],
        offline: statusCounts['Offline'],
        acw
      });
    } catch (error) {
      console.error('❌ Failed to fetch agent status:', error);
      setAgentStatusData({ total: 0, available: 0, on_call: 0, break: 0, offline: 0, acw: 0 });
    }
  }, []);

  // Initial fetch and 10-second polling so Agent Status Summary (e.g. On Call) stays current
  useEffect(() => {
    fetchLiveData();
    fetchAgentStatus();
    const interval = setInterval(() => {
      fetchLiveData();
      fetchAgentStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchLiveData, fetchAgentStatus]);

  // Refetch when tab becomes visible so On Call and other counts update
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveData();
        fetchAgentStatus();
      }
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [fetchLiveData, fetchAgentStatus]);

  // Format seconds to HH:MM:SS
  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Calculate abandonment rate
  const calculateAbandonmentRate = () => {
    if (!liveApiData?.data) return 0;
    const { calls_received, calls_abandoned } = liveApiData.data;
    if (calls_received === 0) return 0;
    return Math.round((calls_abandoned / calls_received) * 100);
  };

  // Determine if metric change is good or bad
  const isMetricGood = (metricName, direction) => {
    const goodWhenDown = ['avg_handle_time', 'avg_answer_time', 'abandonment_rate', 'abandoned_calls'];
    if (goodWhenDown.includes(metricName)) {
      return direction === 'down';
    }
    return direction === 'up';
  };

  // Get border color based on metric
  const getBorderColor = (metricName, value) => {
    if (metricName === 'abandonment_rate') {
      const rate = typeof value === 'number' ? value : parseFloat(value);
      if (rate < 10) return 'border-l-[#4CAF50]'; // Green
      if (rate <= 20) return 'border-l-[#FF9800]'; // Amber
      return 'border-l-[#F44336]'; // Red
    }
    
    const colorMap = {
      calls_received: 'border-l-[#1976D2]',
      calls_handled: 'border-l-[#4CAF50]',
      avg_handle_time: 'border-l-[#9C27B0]',
      avg_answer_time: 'border-l-[#FF9800]',
      abandoned_calls: 'border-l-[#F44336]'
    };
    return colorMap[metricName] || 'border-l-gray-300';
  };

  // KPI Cards data
  const abandonmentRate = calculateAbandonmentRate();
  const kpiCards = [
    {
      label: 'RTS Calls Received',
      value: liveApiData?.data?.calls_received || 0,
      comparison: mockComparisons.calls_received,
      metricName: 'calls_received'
    },
    {
      label: 'RTS Calls Handled',
      value: liveApiData?.data?.calls_handled || 0,
      comparison: mockComparisons.calls_handled,
      metricName: 'calls_handled'
    },
    {
      label: 'Avg Handle Time',
      value: liveApiData?.data?.avg_handle_time ? formatTime(liveApiData.data.avg_handle_time) : '00:00:00',
      comparison: mockComparisons.avg_handle_time,
      metricName: 'avg_handle_time'
    },
    {
      label: 'Avg Answer Time',
      value: liveApiData?.data?.avg_wait_time_seconds ? formatTime(liveApiData.data.avg_wait_time_seconds) : '00:00:00',
      comparison: mockComparisons.avg_answer_time,
      metricName: 'avg_answer_time'
    },
    {
      label: 'Abandonment Rate',
      value: `${abandonmentRate}%`,
      comparison: mockComparisons.abandonment_rate,
      metricName: 'abandonment_rate'
    },
    {
      label: 'Abandoned Calls',
      value: liveApiData?.data?.calls_abandoned || 0,
      comparison: mockComparisons.abandoned_calls,
      metricName: 'abandoned_calls'
    }
  ];

  // Agent status data (counts for cards and pie chart); use 0 when no data
  const agentStatus = agentStatusData ?? {
    total: 0,
    available: 0,
    on_call: 0,
    break: 0,
    offline: 0,
    acw: 0
  };
  // Total Agents: from get_agent_events distinct agent count (new API has no dashboard total_agents)
  const totalAgents = Number(agentStatus.total) ?? 0;
  const available = Number(agentStatus.available) || 0;
  const onCall = Number(agentStatus.on_call) || 0;
  const breakCount = Number(agentStatus.break) || 0;
  const offline = Number(agentStatus.offline) || 0;
  const acw = Number(agentStatus.acw) || 0;

  const statusCards = [
    { label: 'Total Agents', value: totalAgents, color: 'bg-blue-100 text-blue-800', icon: '👥' },
    { label: 'Available', value: available, color: 'bg-green-100 text-green-800', icon: '✅' },
    { label: 'On Call', value: onCall, color: 'bg-purple-100 text-purple-800', icon: '📞' },
    { label: 'Break', value: breakCount, color: 'bg-amber-100 text-amber-800', icon: '☕' },
    { label: 'Offline', value: offline, color: 'bg-red-100 text-red-800', icon: '⭕' },
    { label: 'ACW', value: acw, color: 'bg-indigo-100 text-indigo-800', icon: '📝' }
  ];

  // Pie chart data
  const pieData = {
    labels: ['Available', 'On Call', 'Break', 'Offline', 'ACW'],
    datasets: [{
      data: [available, onCall, breakCount, offline, acw],
      backgroundColor: [
        '#00BCD4', // cyan
        '#9C27B0', // purple
        '#FF9800', // orange
        '#F44336', // red
        '#4CAF50'  // green
      ],
      borderWidth: 2,
      borderColor: '#fff'
    }]
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          padding: 15,
          font: { size: 12 },
          generateLabels: (chart) => {
            const data = chart.data;
            const total = totalAgents || 1;
            return data.labels.map((label, i) => {
              const value = data.datasets[0].data[i] ?? 0;
              const pct = total ? Math.round((value / total) * 100) : 0;
              return {
                text: `${label}: ${value} (${pct}%)`,
                fillStyle: data.datasets[0].backgroundColor[i],
                hidden: false,
                index: i
              };
            });
          }
        }
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Real-time manager overview</p>
        </div>
        <div className="flex flex-col items-end space-y-1">
          <div className="flex items-center space-x-3">
            <span className="text-xs text-gray-500">
              Last updated: {lastUpdate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            {isLoading && (
              <button
                disabled
                className="px-3 py-1.5 text-xs rounded bg-gray-300 text-gray-500 cursor-not-allowed"
              >
                Loading...
              </button>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-xs text-green-600">Auto-refresh: 30s</span>
          </div>
          {liveApiData?.today_date && (
            <span className="text-xs text-gray-500">Date: {liveApiData.today_date}</span>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {apiError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-800">
              {isApiTimeoutError({ message: apiError }) ? 'API Timeout (504)' : 'Connection Error'}
            </p>
            <p className="text-sm text-red-700 mt-1">⚠️ {apiError}</p>
            {isApiTimeoutError({ message: apiError }) && (
              <p className="text-xs text-red-600 mt-2">Try again in a moment or refresh. If it persists, the analytics backend may need a higher timeout.</p>
            )}
          </div>
          <button type="button" onClick={() => { setApiError(null); fetchLiveData(); fetchAgentStatus(); }} className="flex-shrink-0 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded">Retry</button>
        </div>
      )}

      {/* Section A: 6 KPI Cards - Matching Admin Dashboard Design */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((card, idx) => {
          const isGood = isMetricGood(card.metricName, card.comparison.direction);
          const borderColor = getBorderColor(card.metricName, card.value);
          
          return (
            <div
              key={idx}
              className={`relative bg-white rounded-lg shadow-sm border-l-4 ${borderColor} p-5 hover:shadow-md transition-shadow min-h-[140px]`}
            >
              {/* Card Title */}
              <p className="text-sm text-gray-600 font-medium mb-2">{card.label}</p>
              
              {/* Main Metric and Live Badge */}
              <div className="flex items-start justify-between mb-3">
                <p className="text-4xl font-bold text-gray-900">{card.value}</p>
                {liveApiData && (
                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                    Live data
                  </span>
                )}
              </div>
              
              {/* Comparison */}
              <div className="flex items-center space-x-1 mb-1">
                {card.comparison.direction === 'up' ? (
                  <TrendingUp className={`w-3 h-3 ${isGood ? 'text-green-600' : 'text-red-600'}`} />
                ) : (
                  <TrendingDown className={`w-3 h-3 ${isGood ? 'text-green-600' : 'text-red-600'}`} />
                )}
                <span className={`text-sm ${isGood ? 'text-green-600' : 'text-red-600'}`}>
                  {card.comparison.direction} {card.comparison.change}% vs prior week
                </span>
              </div>
              
              {/* Prior indicator */}
              <span className="text-xs text-gray-400">Prior: -</span>
            </div>
          );
        })}
      </div>

      {/* Section B: Agent Status Summary */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-gray-900">Agent Status Summary</h3>
          <button
            type="button"
            onClick={() => { fetchAgentStatus(); }}
            className="flex-shrink-0 px-3 py-1.5 text-sm font-medium text-[#1E3A5F] bg-gray-100 hover:bg-gray-200 rounded border border-gray-300"
          >
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statusCards.map((card, idx) => (
            <div
              key={idx}
              className={`${card.color} rounded-lg p-4 text-center transition-transform hover:scale-105`}
            >
              <div className="text-2xl mb-2">{card.icon}</div>
              <p className="text-3xl font-bold">{card.value}</p>
              <p className="text-xs font-medium mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Section C: Agent Status Pie Chart */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Agent Status Distribution</h3>
        <div className="relative" style={{ height: '300px' }}>
          <Pie data={pieData} options={pieOptions} />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-3xl font-bold text-[#1E3A5F]">{totalAgents}</p>
              <p className="text-xs text-gray-600">Total Agents</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
