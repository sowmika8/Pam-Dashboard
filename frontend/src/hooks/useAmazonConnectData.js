import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

/**
 * Custom hook to fetch live Amazon Connect data (PAM Help Desk Analytics)
 * Action: get_callsummary_kpi for today, aggregated across queues
 * Returns: { data: { dashboard_data: { rts_calls_handled, avg_handle_time, ... } }, isLoading, error, refetch }
 */
export const useAmazonConnectData = () => {
  const [liveApiData, setLiveApiData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchLiveData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = toApiDate(new Date());
      const result = await apiFetch('get_callsummary_kpi', { start_date: today, end_date: today, limit: 100 });
      const rows = result.data ?? [];
      let calls_received = 0, calls_handled = 0, abandoned_calls = 0;
      let abandonment_rate = '0%';
      let avg_handle_time = '00:00:00', avg_answer_time = '00:00:00';
      rows.forEach((r) => {
        calls_received += parseInt(r.calls_received, 10) || 0;
        calls_handled += parseInt(r.calls_handled, 10) || 0;
        abandoned_calls += parseInt(r.abandoned_calls, 10) || 0;
        if (r.abandonment_rate) abandonment_rate = typeof r.abandonment_rate === 'string' ? r.abandonment_rate : `${r.abandonment_rate}%`;
        if (r.avg_handle_time) avg_handle_time = r.avg_handle_time;
        if (r.avg_answer_time) avg_answer_time = r.avg_answer_time;
      });
      if (rows.length > 1 && calls_received > 0) {
        abandonment_rate = `${Math.round((abandoned_calls / calls_received) * 100)}%`;
      }
      setLiveApiData({
        dashboard_data: {
          rts_calls_received: calls_received,
          rts_calls_handled: calls_handled,
          abandoned_calls,
          abandonment_rate,
          avg_handle_time,
          avg_answer_time,
          last_updated: today
        }
      });
      setLastUpdate(new Date());
      setApiError(null);
    } catch (error) {
      console.error('❌ Failed to fetch Amazon Connect data:', error);
      setApiError(error?.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 30s refresh so Agent view stays in sync with Manager/Admin
  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 30000);
    return () => clearInterval(interval);
  }, [fetchLiveData]);

  return {
    data: liveApiData,
    isLoading,
    error: apiError,
    lastUpdate,
    refetch: fetchLiveData
  };
};
