import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';
import { secsToHhmmss, timeStringToSeconds } from '@/utils/reportDataUtils';

// Default skills shown beside each agent when Connect does not provide skills
const DEFAULT_SKILLS = ['python', 'c', 'sql'];

// Mock data for agent performance table (fallback when API fails)
const MOCK_AGENT_DATA = {
  timestamp: new Date().toISOString(),
  total_agents: 2,
  data: [
    { agent_name: 'Sam Rivera', status: 'Available', team: 'Tier 2', skills: DEFAULT_SKILLS, total_online_hours: '—', idle_hours: '—', aux_hours: '—', calls: 0, aht: '—', aht_seconds: 0, fcr_percent: 0, csat: 0, adherence: 0 },
    { agent_name: 'Jordan Lee', status: 'Offline', team: 'Tier 1', skills: DEFAULT_SKILLS, total_online_hours: '—', idle_hours: '—', aux_hours: '—', calls: 0, aht: '—', aht_seconds: 0, fcr_percent: 0, csat: 0, adherence: 0 }
  ]
};

/** Normalize Connect status so "On Call" and related states update correctly in the table */
function normalizeStatus(raw) {
  if (!raw || typeof raw !== 'string') return 'Offline';
  const name = raw.trim();
  const lower = name.toLowerCase();
  if (lower.includes('available')) return 'Available';
  // Amazon Connect "on a call" can be: Customer, Contact, On call, Connected, Ringing, Incoming, Dialing
  if (lower.includes('call') || lower === 'customer' || lower === 'contact' ||
      lower.includes('connect') || lower.includes('ringing') || lower.includes('incoming') ||
      lower.includes('dialing')) return 'On Call';
  if (lower.includes('break')) return 'Break';
  if (lower.includes('acw') || lower.includes('after call')) return 'After Call Work';
  if (lower.includes('offline')) return 'Offline';
  return name || 'Offline';
}

/** Parse timestamp for latest-event comparison (ISO string or number) */
function parseTs(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number' && !isNaN(v)) return v;
  const d = new Date(v);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

/**
 * Hook to fetch agent performance data (Agent Performance Table)
 * Uses get_agent_kpi, get_agent_events, get_ctr_records. Status from events so "On Call" updates.
 * Refresh: Every 15 seconds so on-call and status data stays current.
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
      const t = Date.now();
      const opts = { start_date: today, end_date: today, _t: t };
      const [kpiResult, eventsResult, ctrResult] = await Promise.all([
        apiFetch('get_agent_kpi', { ...opts, limit: 200 }),
        apiFetch('get_agent_events', { ...opts, limit: 500 }),
        apiFetch('get_ctr_records', { ...opts, limit: 1000 }).catch(() => ({ data: [] }))
      ]);
      const kpiRows = kpiResult.data ?? [];
      const eventRows = eventsResult.data ?? [];
      const ctrRows = ctrResult.data ?? [];

      // Latest event per agent (for status and team) – pick event with newest timestamp so "On Call" updates
      const byAgentEvent = {};
      eventRows.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        const ts = parseTs(e.event_time || e.event_timestamp || e.timestamp);
        const prev = byAgentEvent[un];
        const prevTs = prev ? parseTs(prev.event_time || prev.event_timestamp || prev.timestamp) : 0;
        if (!prev || ts > prevTs) {
          byAgentEvent[un] = e;
        }
      });

      // Per-agent calls and AHT from CTR (Connect contact records)
      const callsByAgent = {};
      const handleSecsByAgent = {};
      ctrRows.forEach((c) => {
        const un = (c.agent_username || c.agent_name || '').trim();
        if (!un) return;
        const handled = parseInt(c.is_handled, 10) === 1;
        if (handled) callsByAgent[un] = (callsByAgent[un] || 0) + 1;
        const ht = parseInt(c.handle_time_seconds, 10) || parseInt(c.handle_time, 10) || 0;
        if (ht > 0) {
          if (!handleSecsByAgent[un]) handleSecsByAgent[un] = [];
          handleSecsByAgent[un].push(ht);
        }
      });

      // One row per agent: merge KPI, events, and CTR data from Connect
      const agentSet = new Set();
      kpiRows.forEach((r) => agentSet.add((r.agent_username || '').trim()));
      Object.keys(byAgentEvent).forEach((un) => agentSet.add(un));
      Object.keys(callsByAgent).forEach((un) => agentSet.add(un));
      Object.keys(handleSecsByAgent).forEach((un) => agentSet.add(un));

      const list = Array.from(agentSet)
        .filter(Boolean)
        .map((agent_username) => {
          const kpi = kpiRows.find((r) => (r.agent_username || '').trim() === agent_username);
          const ev = byAgentEvent[agent_username];
          const calls = callsByAgent[agent_username] ?? 0;
          const htArr = handleSecsByAgent[agent_username] || [];
          const ahtSecs = kpi && (kpi.avg_handle_time_seconds != null || kpi.avg_handle_time)
            ? (parseInt(kpi.avg_handle_time_seconds, 10) || timeStringToSeconds(kpi.avg_handle_time) || 0)
            : (htArr.length ? Math.round(htArr.reduce((a, b) => a + b, 0) / htArr.length) : 0);
          const ahtStr = ahtSecs > 0 ? secsToHhmmss(ahtSecs) : '—';
          const skills = Array.isArray(kpi?.skills) && kpi.skills.length > 0
            ? kpi.skills
            : (Array.isArray(ev?.skills) && ev.skills.length > 0 ? ev.skills : DEFAULT_SKILLS);
          return {
            agent_name: agent_username,
            status: normalizeStatus(ev && (ev.current_status_name || ev.status)),
            team: (ev && (ev.routing_profile || ev.team)) || '—',
            skills,
            total_online_hours: kpi ? (kpi.total_online_hours ?? '—') : '—',
            idle_hours: kpi ? (kpi.idle_hours ?? '—') : '—',
            aux_hours: kpi ? (kpi.aux_hours ?? '—') : '—',
            calls,
            aht: ahtStr,
            aht_seconds: ahtSecs,
            fcr_percent: kpi ? (parseInt(kpi.fcr_percent, 10) || 0) : 0,
            csat: kpi ? (parseInt(kpi.csat, 10) || 0) : 0,
            adherence: kpi ? (parseInt(kpi.adherence, 10) || 0) : 0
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
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') fetchData();
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [fetchData]);

  return { data, isLoading, error, lastUpdate, refetch: fetchData };
};
