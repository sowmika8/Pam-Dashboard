import React, { useState, useEffect, useCallback } from 'react';
import { Save } from 'lucide-react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

const timeStringToSeconds = (str) => {
  if (typeof str === 'number' && !isNaN(str)) return Math.floor(str);
  if (!str || typeof str !== 'string') return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.length < 3) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
};

const secsToMmSs = (total) => {
  const t = Math.max(0, Math.floor(Number(total) || 0));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const SettingsPage = () => {
  const [thresholds, setThresholds] = useState({
    abandonmentRate: 25,
    avgQueueAnswerTime: '15:00',
    avgHandleTime: '12:00',
    unresolvedIncidents: 1400,
    breakDuration: 15
  });
  const [editValues, setEditValues] = useState({ ...thresholds });
  const [showToast, setShowToast] = useState(false);
  const [liveKpis, setLiveKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [kpiError, setKpiError] = useState(null);

  const fetchLiveKpis = useCallback(async () => {
    try {
      setKpiError(null);
      const today = toApiDate(new Date());
      const result = await apiFetch('get_callsummary_kpi', { start_date: today, end_date: today, limit: 100 });
      const rows = result.data ?? [];
      let received = 0;
      let abandoned = 0;
      let handleSecSum = 0;
      let answerSecSum = 0;
      let n = 0;
      rows.forEach((r) => {
        received += parseInt(r.calls_received, 10) || 0;
        abandoned += parseInt(r.abandoned_calls, 10) || 0;
        const hs = timeStringToSeconds(r.avg_handle_time);
        const as = timeStringToSeconds(r.avg_answer_time);
        if (hs > 0 || as > 0) {
          handleSecSum += hs;
          answerSecSum += as;
          n++;
        }
      });
      const abandonmentRate = received > 0 ? Math.round((abandoned / received) * 100) : 0;
      const avgHandleSec = n ? Math.round(handleSecSum / n) : 0;
      const avgAnswerSec = n ? Math.round(answerSecSum / n) : 0;
      setLiveKpis({
        abandonmentRate,
        avgHandleTime: secsToMmSs(avgHandleSec),
        avgAnswerTime: secsToMmSs(avgAnswerSec),
        callsReceived: received
      });
    } catch (err) {
      setKpiError(err?.message || 'Failed to load live KPIs');
      setLiveKpis(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveKpis();
    const interval = setInterval(fetchLiveKpis, 30000);
    return () => clearInterval(interval);
  }, [fetchLiveKpis]);

  const parseMmSsToSec = (str) => {
    if (!str || typeof str !== 'string') return 0;
    const parts = str.trim().split(':').map(Number);
    if (parts.length >= 2) return (parts[0] || 0) * 60 + (parts[1] || 0);
    return Number(str) || 0;
  };

  const handleSave = (key) => {
    const next = { ...thresholds, [key]: editValues[key] };
    setThresholds(next);
    setEditValues((prev) => ({ ...prev, [key]: editValues[key] }));
    try {
      localStorage.setItem(
        'admin_alert_thresholds',
        JSON.stringify({
          abandonmentRate: Number(next.abandonmentRate) || 25,
          avgAnswerTimeSec: parseMmSsToSec(next.avgQueueAnswerTime) || 900,
          avgHandleTimeSec: parseMmSsToSec(next.avgHandleTime) || 720
        })
      );
    } catch (_) {}
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const applySuggestedFromLive = () => {
    if (!liveKpis) return;
    const suggested = {
      abandonmentRate: Math.min(100, liveKpis.abandonmentRate + 5),
      avgQueueAnswerTime: liveKpis.avgAnswerTime || '15:00',
      avgHandleTime: liveKpis.avgHandleTime || '12:00',
      unresolvedIncidents: thresholds.unresolvedIncidents,
      breakDuration: thresholds.breakDuration
    };
    setEditValues((prev) => ({ ...prev, ...suggested }));
    setThresholds((prev) => ({ ...prev, ...suggested }));
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const thresholdRows = [
    { key: 'abandonmentRate', label: 'Abandonment Rate Alert', unit: '%', type: 'number' },
    { key: 'avgQueueAnswerTime', label: 'Avg Queue Answer Time Alert', unit: '', type: 'text', placeholder: 'mm:ss' },
    { key: 'avgHandleTime', label: 'Avg Handle Time Alert', unit: '', type: 'text', placeholder: 'mm:ss' },
    { key: 'unresolvedIncidents', label: 'Unresolved Incidents Alert', unit: '', type: 'number' },
    { key: 'breakDuration', label: 'Break Duration Alert', unit: 'min', type: 'number' }
  ];

  const getLiveValue = (key) => {
    if (!liveKpis) return null;
    if (key === 'abandonmentRate') return `${liveKpis.abandonmentRate}%`;
    if (key === 'avgQueueAnswerTime') return liveKpis.avgAnswerTime;
    if (key === 'avgHandleTime') return liveKpis.avgHandleTime;
    return null;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Alert Settings & Thresholds</h1>
        <p className="text-sm text-gray-600 mt-1">Thresholds can reflect live data. Values are updated from the API every 30s.</p>
      </div>

      {loading && !liveKpis && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
          <span className="ml-2 text-gray-600">Loading live KPIs…</span>
        </div>
      )}
      {kpiError && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded">
          <p className="text-sm text-amber-800">⚠️ {kpiError}</p>
        </div>
      )}
      {liveKpis && (
        <div className="bg-blue-50 border-l-4 border-l-blue-500 p-4 rounded">
          <p className="text-sm text-blue-800 font-medium mb-1">Current live values (from API)</p>
          <p className="text-sm text-blue-700">
            Abandonment rate: {liveKpis.abandonmentRate}% · Avg answer: {liveKpis.avgAnswerTime} · Avg handle: {liveKpis.avgHandleTime} · Calls received: {liveKpis.callsReceived}
          </p>
          <button
            type="button"
            onClick={applySuggestedFromLive}
            className="mt-2 px-3 py-1.5 bg-[#1E3A5F] text-white rounded text-sm hover:bg-[#152B47]"
          >
            Apply suggested thresholds from current data
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-6 border-l-8 border-l-[#166534]">
        <div className="space-y-4">
          {thresholdRows.map((row) => {
            const liveVal = getLiveValue(row.key);
            return (
              <div key={row.key} className="flex items-center justify-between py-3 border-b border-gray-200 last:border-b-0">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{row.label}</p>
                  {liveVal != null && (
                    <p className="text-xs text-gray-500 mt-0.5">Live: {liveVal}</p>
                  )}
                </div>
                <div className="flex-1 text-center">
                  <p className="text-sm font-mono text-[#1E3A5F] font-semibold">
                    {thresholds[row.key]}{row.unit}
                  </p>
                </div>
                <div className="flex-1 flex items-center space-x-2 justify-end">
                  <input
                    type={row.type}
                    value={editValues[row.key]}
                    onChange={(e) => setEditValues({ ...editValues, [row.key]: e.target.value })}
                    className="w-24 px-3 py-1.5 border border-gray-300 rounded text-sm"
                    placeholder={row.placeholder || `${thresholds[row.key]}`}
                  />
                  <button
                    onClick={() => handleSave(row.key)}
                    className="px-3 py-1.5 bg-[#1E3A5F] text-white rounded text-sm hover:bg-[#152B47] flex items-center space-x-1"
                  >
                    <Save className="w-3 h-3" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-blue-50 border-l-4 border-l-blue-500 p-4 rounded">
        <p className="text-sm text-blue-800">
          These thresholds control when alert badges appear on KPI cards, when the bell icon shows a red dot,
          and when alert banners appear on the Dashboard and Incidents pages.
        </p>
      </div>

      {showToast && (
        <div className="fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center">
          <Save className="w-5 h-5 mr-2" />
          Threshold updated successfully
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
