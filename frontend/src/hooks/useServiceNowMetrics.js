import { useState, useEffect, useCallback } from 'react';
import { fetchServiceNowMetrics } from '@/api/servicenowApi';

const REFRESH_INTERVAL_MS = 30000; // Same as Admin/Manager dashboards

/**
 * Fetches ServiceNow metrics for the Tickets/Incidents page with live refresh.
 * @param {{ start_date?: string, end_date?: string }} options - YYYY-MM-DD; when provided, API is called with these query params
 * @returns {{ data: object | null, loading: boolean, error: string | null, lastUpdate: Date | null, refetch: function }}
 */
export function useServiceNowMetrics(options = {}) {
  const { start_date, end_date } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchData = useCallback(async (isRefetch = false) => {
    try {
      setError(null);
      if (!isRefetch) setLoading(true);
      const result = await fetchServiceNowMetrics({ start_date, end_date, limit: 500 });
      setData(result);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('ServiceNow metrics fetch failed:', err);
      setError(err?.message || 'Failed to load ServiceNow metrics');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [start_date, end_date]);

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => fetchData(true), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchData(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [fetchData]);

  return { data, loading, error, lastUpdate, refetch: () => fetchData(true) };
}
