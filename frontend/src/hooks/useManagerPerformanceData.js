import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

/**
 * Hook to fetch manager performance data (Dashboard KPIs)
 * Action: get_callsummary_kpi for today, aggregated
 * Refresh: Every 30 seconds
 */
export const useManagerPerformanceData = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = toApiDate(new Date());
      const result = await apiFetch('get_callsummary_kpi', { start_date: today, end_date: today, limit: 100 });
      const rows = result.data ?? [];
      let calls_received = 0, calls_handled = 0, abandoned_calls = 0;
      let avg_handle_time = '00:00:00', avg_answer_time = '00:00:00';
      rows.forEach((r) => {
        calls_received += parseInt(r.calls_received, 10) || 0;
        calls_handled += parseInt(r.calls_handled, 10) || 0;
        abandoned_calls += parseInt(r.abandoned_calls, 10) || 0;
        if (r.avg_handle_time) avg_handle_time = r.avg_handle_time;
        if (r.avg_answer_time) avg_answer_time = r.avg_answer_time;
      });
      setData({
        filter: result.filter,
        dashboard_data: {
          rts_calls_received: calls_received,
          rts_calls_handled: calls_handled,
          abandoned_calls,
          avg_handle_time,
          avg_answer_time,
          last_updated: today
        }
      });
      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      console.error('❌ [Manager] Failed to fetch performance data:', err);
      setError(err?.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, isLoading, error, lastUpdate, refetch: fetchData };
};
