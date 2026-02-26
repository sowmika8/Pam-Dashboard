import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

/**
 * Hook to fetch agent status data (PAM Help Desk Analytics)
 * Action: get_agent_events (with start_date, end_date) — latest event per agent, count by status
 * Refresh: Every 15 seconds
 */
export const useAgentStatusData = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = toApiDate(new Date());
      const result = await apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 });
      const rawList = result.data ?? [];
      const byAgent = {};
      rawList.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        if (!byAgent[un] || (e.event_time && (!byAgent[un].event_time || e.event_time > byAgent[un].event_time))) {
          byAgent[un] = e;
        }
      });
      const statusCounts = { Available: 0, 'On Call': 0, Break: 0, Offline: 0, ACW: 0, 'After Call Work': 0 };
      Object.values(byAgent).forEach((e) => {
        const name = (e.current_status_name || e.status || 'Offline').trim();
        if (name in statusCounts) statusCounts[name]++;
        else if (name.toLowerCase().includes('available')) statusCounts['Available']++;
        else if (name.toLowerCase().includes('call')) statusCounts['On Call']++;
        else if (name.toLowerCase().includes('break')) statusCounts['Break']++;
        else if (name.toLowerCase().includes('offline')) statusCounts['Offline']++;
        else if (name.toLowerCase().includes('acw') || name.toLowerCase().includes('after')) statusCounts['ACW']++;
        else statusCounts['Offline']++;
      });
      const acw = statusCounts['ACW'] + statusCounts['After Call Work'];
      setData({
        filter: result.filter,
        total: Object.keys(byAgent).length,
        available: statusCounts['Available'],
        on_call: statusCounts['On Call'],
        break: statusCounts['Break'],
        offline: statusCounts['Offline'],
        acw,
        data: Object.values(byAgent)
      });
      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      console.error('❌ [Manager] Failed to fetch agent status:', err);
      setError(err?.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, isLoading, error, lastUpdate, refetch: fetchData };
};
