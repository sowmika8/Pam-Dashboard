import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

const timeStringToSeconds = (str) => {
  if (typeof str === 'number' && !isNaN(str)) return Math.floor(str);
  if (!str || typeof str !== 'string') return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.length < 3) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
};

const DEFAULT_THRESHOLDS = {
  abandonmentRate: 25,
  avgAnswerTimeSec: 15 * 60,
  avgHandleTimeSec: 12 * 60
};

const getStoredThresholds = () => {
  try {
    const raw = localStorage.getItem('admin_alert_thresholds');
    if (!raw) return DEFAULT_THRESHOLDS;
    const o = JSON.parse(raw);
    return {
      abandonmentRate: Number(o.abandonmentRate) || DEFAULT_THRESHOLDS.abandonmentRate,
      avgAnswerTimeSec: Number(o.avgAnswerTimeSec) || DEFAULT_THRESHOLDS.avgAnswerTimeSec,
      avgHandleTimeSec: Number(o.avgHandleTimeSec) || DEFAULT_THRESHOLDS.avgHandleTimeSec
    };
  } catch {
    return DEFAULT_THRESHOLDS;
  }
};

const AlertsPage = ({ onNavigate }) => {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAndEvaluate = useCallback(async () => {
    try {
      setError(null);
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
      const thresholds = getStoredThresholds();
      const alerts = [];
      if (abandonmentRate > thresholds.abandonmentRate) {
        alerts.push({
          id: 'abandon',
          name: 'Abandonment Rate Alert',
          message: `Abandonment Rate is ${abandonmentRate}% — exceeds threshold of ${thresholds.abandonmentRate}%`,
          currentValue: `${abandonmentRate}%`,
          threshold: `${thresholds.abandonmentRate}%`,
          severity: abandonmentRate > 35 ? 'red' : 'amber',
          targetPage: 'dashboard'
        });
      }
      if (avgAnswerSec > thresholds.avgAnswerTimeSec) {
        const m = Math.floor(avgAnswerSec / 60);
        const s = avgAnswerSec % 60;
        const currentStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        const thM = Math.floor(thresholds.avgAnswerTimeSec / 60);
        const thS = thresholds.avgAnswerTimeSec % 60;
        const thStr = `${String(thM).padStart(2, '0')}:${String(thS).padStart(2, '0')}`;
        alerts.push({
          id: 'answer',
          name: 'Queue Answer Time Alert',
          message: `Avg Queue Answer Time is ${currentStr} — exceeds threshold of ${thStr}`,
          currentValue: currentStr,
          threshold: thStr,
          severity: 'amber',
          targetPage: 'dashboard'
        });
      }
      if (avgHandleSec > thresholds.avgHandleTimeSec) {
        const m = Math.floor(avgHandleSec / 60);
        const s = avgHandleSec % 60;
        const currentStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        const thM = Math.floor(thresholds.avgHandleTimeSec / 60);
        const thS = thresholds.avgHandleTimeSec % 60;
        const thStr = `${String(thM).padStart(2, '0')}:${String(thS).padStart(2, '0')}`;
        alerts.push({
          id: 'handle',
          name: 'Avg Handle Time Alert',
          message: `Avg Handle Time is ${currentStr} — exceeds threshold of ${thStr}`,
          currentValue: currentStr,
          threshold: thStr,
          severity: 'amber',
          targetPage: 'dashboard'
        });
      }
      setActiveAlerts(alerts);
    } catch (err) {
      setError(err?.message || 'Failed to load alerts data');
      setActiveAlerts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAndEvaluate();
    const interval = setInterval(fetchAndEvaluate, 30000);
    return () => clearInterval(interval);
  }, [fetchAndEvaluate]);

  const handleGoToPage = (page) => {
    if (onNavigate) onNavigate(page);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Active Alerts</h1>
        <p className="text-sm text-gray-600 mt-1">Alerts are driven by live API data and thresholds (updated every 30s).</p>
      </div>

      {loading && activeAlerts.length === 0 && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
          <span className="ml-2 text-gray-600">Checking alerts…</span>
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded">
          <p className="text-sm text-amber-800">⚠️ {error}</p>
        </div>
      )}

      {activeAlerts.length === 0 && !loading && !error && (
        <div className="bg-green-50 border-l-4 border-l-green-500 p-6 rounded-lg flex items-center space-x-3">
          <CheckCircle className="w-6 h-6 text-green-600" />
          <span className="text-green-800 font-medium">All systems normal — no active alerts.</span>
        </div>
      )}

      {activeAlerts.length > 0 && (
        <div className="space-y-4">
          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-white rounded-lg shadow-sm p-6 border-l-4 ${alert.severity === 'red' ? 'border-l-red-500' : 'border-l-amber-500'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <AlertTriangle className={`w-5 h-5 ${alert.severity === 'red' ? 'text-red-600' : 'text-amber-600'}`} />
                    <h3 className="text-lg font-bold text-gray-900">{alert.name}</h3>
                  </div>
                  <p className="text-gray-700 mb-3">{alert.message}</p>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Current Value</p>
                      <p className={`font-bold ${alert.severity === 'red' ? 'text-red-600' : 'text-amber-600'}`}>{alert.currentValue}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Threshold</p>
                      <p className="font-bold text-gray-900">{alert.threshold}</p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleGoToPage(alert.targetPage)}
                  className="ml-4 px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center space-x-2"
                >
                  <span>Go to Page</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlertsPage;
