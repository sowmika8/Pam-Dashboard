import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import SharedHeader from '@/components/SharedHeader';
import { useAmazonConnectData } from '@/hooks/useAmazonConnectData';
import { useAgentLiveData } from '@/hooks/useAgentLiveData';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler);

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const AgentDashboard = () => {
  const { user, role, logout } = useAuth();
  const { data: liveApiData } = useAmazonConnectData();
  const { agentProfile, teamKpis, loading, error, refetch } = useAgentLiveData(user);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeInStatus, setTimeInStatus] = useState(0);

  const profile = agentProfile || {};
  const team = teamKpis || {};
  const teamAvgHandleSec = team.avg_handle_time_sec ?? 0;
  const teamAvgAnswerSec = team.avg_answer_time_sec ?? 0;
  const myAvgHandleSec = profile.myAvgHandleTimeSec ?? teamAvgHandleSec;
  const myAvgAnswerSec = profile.myAvgAnswerTimeSec ?? teamAvgAnswerSec;
  const teamAvgCalls = team.team_avg_calls_per_day ?? 0;

  useEffect(() => {
    if (profile.timeInStatusSec != null) setTimeInStatus(profile.timeInStatusSec);
  }, [profile.timeInStatusSec]);

  useEffect(() => {
    if (role === 'agent') {
      const interval = setInterval(() => {
        setCurrentTime(new Date());
        setTimeInStatus((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [role]);

  const recentCalls = useMemo(() => profile.recentCalls || [], [profile.recentCalls]);

  const hourlyFromRecent = useMemo(() => {
    const hours = Array.from({ length: 12 }, (_, i) => {
      const h = i + 7;
      return h === 12 ? '12PM' : h < 12 ? `${h}AM` : `${h - 12}PM`;
    });
    const byHour = hours.map(() => 0);
    recentCalls.forEach((c) => {
      const t = c.time;
      if (typeof t === 'string' && (t.includes('AM') || t.includes('PM'))) {
        const match = t.match(/(\d+):(\d+)\s*(AM|PM)/);
        if (match) {
          let hour = parseInt(match[1], 10);
          if (match[3] === 'PM' && hour !== 12) hour += 12;
          if (match[3] === 'AM' && hour === 12) hour = 0;
          const idx = hour - 7;
          if (idx >= 0 && idx < 12) byHour[idx]++;
        }
      }
    });
    return { hours, calls: byHour };
  }, [recentCalls]);

  const hourlyStats = useMemo(() => {
    const total = hourlyFromRecent.calls.reduce((s, v) => s + v, 0);
    const len = hourlyFromRecent.hours.length || 1;
    const peak = Math.max(...hourlyFromRecent.calls, 0);
    const peakIdx = hourlyFromRecent.calls.indexOf(peak);
    return {
      total,
      avg: (total / len).toFixed(1),
      peak,
      peakHour: hourlyFromRecent.hours[peakIdx] || '—'
    };
  }, [hourlyFromRecent]);

  if (role !== 'agent') return null;

  const formatTime = (seconds) => {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const formatTimeDelta = (seconds) => {
    const s = Math.floor(Number(seconds) || 0);
    const sign = s > 0 ? '+' : '';
    return `${sign}${formatTime(Math.abs(s))}`;
  };

  const statusColors = {
    Available: { bg: 'bg-green-100', text: 'text-green-800' },
    Break: { bg: 'bg-amber-100', text: 'text-amber-800' },
    'On Call': { bg: 'bg-blue-100', text: 'text-blue-800' },
    'After Call': { bg: 'bg-blue-100', text: 'text-blue-800' },
    'After Call Work': { bg: 'bg-blue-100', text: 'text-blue-800' },
    ACW: { bg: 'bg-blue-100', text: 'text-blue-800' },
    Offline: { bg: 'bg-gray-100', text: 'text-gray-800' }
  };
  const statusStyle = statusColors[profile.currentStatus] || statusColors.Offline;

  const callsHandled = liveApiData?.dashboard_data?.rts_calls_handled ?? profile.callsHandledToday ?? 0;

  if (loading && !agentProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <SharedHeader alerts={[]} />
        <p className="text-gray-600">Loading your dashboard…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SharedHeader alerts={error ? [{ message: error, severity: 'warning' }] : []} />

      <div className="bg-[#DBEAFE] text-[#1E3A5F] px-6 py-3">
        <div className="flex items-center space-x-2">
          <span className="font-semibold">Personal View</span>
          <span className="text-sm">You are viewing your own performance data from live API.</span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* My Status Card */}
        <div className="bg-white rounded-lg shadow-sm border-l-[8px] border-l-[#1E3A5F] p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {getGreeting()}, {profile.firstName || user?.name?.split(/\s+/)[0] || 'Agent'}!
              </h2>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600 font-medium">Current Status:</span>
                  <span className={`px-4 py-2 rounded-full text-sm font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                    {profile.currentStatus || 'Offline'}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600 font-medium">Time in Current Status:</span>
                  <span className="text-2xl font-bold text-[#1E3A5F] font-mono">{formatTime(timeInStatus)}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600 font-medium">Assigned Queue:</span>
                  <span className="text-lg font-semibold text-gray-900">{profile.queueAssignment || '—'}</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative text-center p-3 bg-blue-50 rounded-lg">
                {liveApiData && (
                  <span className="absolute top-1 right-1 inline-flex items-center px-1 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                    <span className="w-1 h-1 bg-green-500 rounded-full mr-0.5 animate-pulse"></span>
                    LIVE
                  </span>
                )}
                <p className="text-3xl font-bold text-blue-600">{callsHandled}</p>
                <p className="text-xs text-gray-600 mt-1">Calls Handled Today</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className={`text-3xl font-bold ${(profile.callsMissedToday || 0) === 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {profile.callsMissedToday ?? 0}
                </p>
                <p className="text-xs text-gray-600 mt-1">Calls Missed Today</p>
              </div>
              <div className="relative text-center p-3 bg-purple-50 rounded-lg">
                {liveApiData && (
                  <span className="absolute top-1 right-1 inline-flex items-center px-1 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                    <span className="w-1 h-1 bg-green-500 rounded-full mr-0.5 animate-pulse"></span>
                    LIVE
                  </span>
                )}
                <p className="text-xl font-bold text-purple-600">{formatTime(myAvgHandleSec)}</p>
                <p className="text-xs text-gray-600 mt-1">Avg Handle Time</p>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-lg">
                <p className="text-xl font-bold text-gray-900">{formatTime(profile.timeInStatusSec || 0)}</p>
                <p className="text-xs text-gray-600 mt-1">Time in Current Status</p>
              </div>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm border-l-4 border-l-amber-500 p-4">
            <p className="text-sm text-gray-600 font-medium">My Avg Handle Time</p>
            <p className="text-2xl font-bold text-[#1E3A5F] mt-2">{formatTime(myAvgHandleSec)}</p>
            <div className="mt-2 text-xs text-amber-600 font-medium">
              {myAvgHandleSec !== teamAvgHandleSec ? (
                <>↑ {formatTimeDelta(myAvgHandleSec - teamAvgHandleSec)} vs team avg</>
              ) : (
                'Same as team avg'
              )}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border-l-4 border-l-green-500 p-4">
            <p className="text-sm text-gray-600 font-medium">My Avg Answer Time</p>
            <p className="text-2xl font-bold text-[#1E3A5F] mt-2">{formatTime(myAvgAnswerSec)}</p>
            <div className="mt-2 text-xs text-green-600 font-medium">
              {myAvgAnswerSec !== teamAvgAnswerSec ? (
                <>↓ {formatTimeDelta(Math.abs(myAvgAnswerSec - teamAvgAnswerSec))} vs team avg</>
              ) : (
                'Same as team avg'
              )}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border-l-4 border-l-amber-500 p-4">
            <p className="text-sm text-gray-600 font-medium">My Calls Today</p>
            <p className="text-2xl font-bold text-[#1E3A5F] mt-2">{callsHandled}</p>
            <div className="mt-2 text-xs text-amber-600 font-medium">
              Team avg: {teamAvgCalls} calls/day
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border-l-4 border-l-green-500 p-4">
            <p className="text-sm text-gray-600 font-medium">My Abandons Today</p>
            <p className="text-2xl font-bold text-[#1E3A5F] mt-2">{profile.myAbandonsToday ?? 0}</p>
            <p className="text-xs text-gray-500 mt-1">vs team avg</p>
          </div>
        </div>

        {/* Hourly Call Activity */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">My Call Activity Today by Hour</h3>
          {hourlyStats.total > 0 ? (
            <>
              <Bar
                data={{
                  labels: hourlyFromRecent.hours,
                  datasets: [
                    {
                      label: 'Calls Handled',
                      data: hourlyFromRecent.calls,
                      backgroundColor: '#1D4ED8',
                      borderRadius: 4
                    }
                  ]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { display: false }, tooltip: { enabled: true } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                }}
              />
              <div className="mt-4 p-3 bg-gray-50 rounded text-sm text-gray-700">
                <strong>Total:</strong> {hourlyStats.total} calls | <strong>Avg/hour:</strong> {hourlyStats.avg} | <strong>Peak:</strong> {hourlyStats.peakHour} ({hourlyStats.peak} calls)
              </div>
            </>
          ) : (
            <p className="text-gray-500 py-4">No hourly breakdown available from live data yet.</p>
          )}
        </div>

        {/* 7-Day placeholder */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">My Avg Handle Time Last 7 Days</h3>
          <p className="text-gray-500">7-day trend is not available from the current API. Today’s avg: {formatTime(myAvgHandleSec)}.</p>
        </div>

        {/* Recent Contacts */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">My Recent Contacts Today</h3>
          {recentCalls.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Queue</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Handle Time</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentCalls.map((call) => (
                    <tr key={call.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{call.time}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{call.queue}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 font-mono">
                        {call.handleTime > 0 ? formatTime(call.handleTime) : '--'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{call.type}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            call.statusColor === 'green' ? 'bg-green-100 text-green-800' : call.statusColor === 'red' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {call.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 py-4">No recent contacts in live data yet.</p>
          )}
        </div>

        {/* Break Tracker placeholder */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Today’s Break Summary</h3>
          <p className="text-gray-500">Break-by-break data is not provided by the current API. Your current status and time in status are shown above.</p>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;
