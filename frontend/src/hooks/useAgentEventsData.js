import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

// Mock data for agent performance table (fallback when API fails)
const MOCK_AGENT_DATA = {
  timestamp: new Date().toISOString(),
  total_agents: 10,
  data: [
    { agent_name: 'Sam Rivera', status: 'Available', team: 'Tier 2', skills: [], total_online_hours: '—', idle_hours: '—', aux_hours: '—', calls: 0, aht: '—', fcr_percent: 0, csat: 0, adherence: 0 },
    { agent_name: 'Jordan Lee', status: 'Offline', team: 'Tier 1', skills: [], total_online_hours: '—', idle_hours: '—', aux_hours: '—', calls: 0, aht: '—', fcr_percent: 0, csat: 0, adherence: 0 }
  ]
};

/**
 * Hook to fetch agent performance data (Agent Performance Table)
 * Uses get_agent_kpi for time metrics and get_agent_events for current status.
 * Refresh: Every 60 seconds
 */
export const useAgentEventsData = () => {
  const [data, setData] = useState(MOCK_AGENT_DATA);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const today = toApiDate(new Date());
      const [kpiResult, eventsResult] = await Promise.all([
        apiFetch('get_agent_kpi', { start_date: today, end_date: today, limit: 200 }),
        apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 })
      ]);
      const kpiRows = kpiResult.data ?? [];
      const eventRows = eventsResult.data ?? [];
      // Latest event per agent (for status and team/routing_profile)
      const byAgentEvent = {};
      eventRows.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        if (!byAgentEvent[un] || (e.event_time && (!byAgentEvent[un].event_time || e.event_time > byAgentEvent[un].event_time))) {
          byAgentEvent[un] = e;
        }
      });
      // One row per agent: prefer from KPI (today), merge status/team from events
      const agentSet = new Set();
      kpiRows.forEach((r) => agentSet.add((r.agent_username || '').trim()));
      Object.keys(byAgentEvent).forEach((un) => agentSet.add(un));
      const list = Array.from(agentSet)
        .filter(Boolean)
        .map((agent_username) => {
          const kpi = kpiRows.find((r) => (r.agent_username || '').trim() === agent_username);
          const ev = byAgentEvent[agent_username];
          return {
            agent_name: agent_username,
            status: (ev && (ev.current_status_name || ev.status)) || 'Offline',
            team: (ev && (ev.routing_profile || ev.team)) || '—',
            skills: [],
            total_online_hours: kpi ? (kpi.total_online_hours ?? '—') : '—',
            idle_hours: kpi ? (kpi.idle_hours ?? '—') : '—',
            aux_hours: kpi ? (kpi.aux_hours ?? '—') : '—',
            calls: 0,
            aht: '—',
            fcr_percent: 0,
            csat: 0,
            adherence: 0
          };
        });
      if (list.length === 0) {
        setData(MOCK_AGENT_DATA);
      } else {
        setData({
          timestamp: new Date().toISOString(),
          total_agents: list.length,
          data: list
        });
      }
      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      console.error('❌ [Manager] Failed to fetch agent data:', err);
      setError(err?.message);
      setData(MOCK_AGENT_DATA);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, isLoading, error, lastUpdate, refetch: fetchData };
};
