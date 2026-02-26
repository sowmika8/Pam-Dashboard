import { useState, useEffect, useCallback } from 'react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

const timeStringToSeconds = (str) => {
  if (typeof str === 'number' && !isNaN(str)) return Math.floor(str);
  if (!str || typeof str !== 'string') return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.length < 3) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
};

const STATUS_COLOR_MAP = {
  Available: 'green',
  Break: 'amber',
  'On Call': 'blue',
  'After Call': 'blue',
  'After Call Work': 'blue',
  ACW: 'blue',
  Offline: 'gray'
};

/**
 * Match current user to an agent in API data.
 * API may use agent_username or agent_name; user may have username, name, or agentId.
 */
function matchAgent(event, user) {
  if (!user) return false;
  const un = (event.agent_username || event.agent_name || '').trim().toLowerCase();
  const u1 = (user.username || '').trim().toLowerCase();
  const u2 = (user.name || '').trim().toLowerCase();
  const u3 = (user.agentId || '').trim().toLowerCase();
  if (!un) return false;
  return un === u1 || un === u2 || un === u3 || u2 && un.includes(u2) || u1 && un.includes(u1);
}

/**
 * Fetch live data for the current agent and team KPIs.
 * Returns: agentProfile (from get_agent_events + get_ctr_records), teamKpis (from get_callsummary_kpi), loading, error.
 */
export function useAgentLiveData(user) {
  const [agentProfile, setAgentProfile] = useState(null);
  const [teamKpis, setTeamKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!user || user.role !== 'agent') {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const today = toApiDate(new Date());
      const agentParam = user.username || user.name || user.agentId;
      const [eventsRes, ctrRes, summaryRes, agentKpiRes] = await Promise.all([
        apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 }),
        apiFetch('get_ctr_records', { start_date: today, end_date: today, limit: 1000 }),
        apiFetch('get_callsummary_kpi', { start_date: today, end_date: today, limit: 100 }),
        agentParam ? apiFetch('get_agent_kpi', { start_date: today, end_date: today, agent: agentParam, limit: 10 }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
      ]);
      const events = eventsRes.data ?? [];
      const ctrList = ctrRes.data ?? [];
      const summaryRows = summaryRes.data ?? [];

      let calls_received = 0, calls_handled = 0;
      let avg_handle_time = '00:00:00', avg_answer_time = '00:00:00';
      summaryRows.forEach((r) => {
        calls_received += parseInt(r.calls_received, 10) || 0;
        calls_handled += parseInt(r.calls_handled, 10) || 0;
        if (r.avg_handle_time) avg_handle_time = r.avg_handle_time;
        if (r.avg_answer_time) avg_answer_time = r.avg_answer_time;
      });
      const agentCount = new Set(events.map((e) => (e.agent_username || e.agent_name || '').trim()).filter(Boolean)).size;
      setTeamKpis({
        rts_calls_received: calls_received,
        rts_calls_handled: calls_handled,
        avg_handle_time,
        avg_answer_time,
        avg_handle_time_sec: timeStringToSeconds(avg_handle_time),
        avg_answer_time_sec: timeStringToSeconds(avg_answer_time),
        agent_count: agentCount || 1,
        team_avg_calls_per_day: agentCount ? Math.round(calls_handled / agentCount) : calls_handled
      });

      const myEvents = events.filter((e) => matchAgent(e, user));
      const latestEvent = myEvents.length
        ? myEvents.reduce((best, e) => {
            const t = e.event_time || e.timestamp;
            return !best || (t && t > (best.event_time || best.timestamp)) ? e : best;
          }, null)
        : null;

      const handledByAgent = {};
      ctrList.forEach((c) => {
        const un = (c.agent_username || '').trim();
        if (!un) return;
        if (parseInt(c.is_handled, 10) === 1) handledByAgent[un] = (handledByAgent[un] || 0) + 1;
      });

      const agentName = user?.name || user?.username || (latestEvent && (latestEvent.agent_username || latestEvent.agent_name)) || 'Agent';
      const status = (latestEvent?.current_status_name || latestEvent?.status || 'Offline').trim();
      const durationSec = parseInt(latestEvent?.duration_in_status_seconds, 10) || 0;
      const lookupName = (latestEvent && (latestEvent.agent_username || latestEvent.agent_name)) || user?.username || user?.name;
      const handled = lookupName ? (handledByAgent[lookupName] ?? 0) : 0;

      const agentKpiRows = agentKpiRes?.data ?? [];
      const myAvgHandleSec = agentKpiRows.length && (agentKpiRows[0].avg_handle_time_seconds != null || agentKpiRows[0].avg_handle_time)
        ? (parseInt(agentKpiRows[0].avg_handle_time_seconds, 10) || timeStringToSeconds(agentKpiRows[0].avg_handle_time))
        : null;
      const myAvgAnswerSec = agentKpiRows.length && (agentKpiRows[0].avg_answer_time_seconds != null || agentKpiRows[0].avg_answer_time)
        ? (parseInt(agentKpiRows[0].avg_answer_time_seconds, 10) || timeStringToSeconds(agentKpiRows[0].avg_answer_time))
        : null;

      const myCtr = ctrList.filter((c) => {
        const un = (c.agent_username || c.agent_name || '').trim();
        return un && (un === lookupName || un === user?.username || un === user?.name || un === user?.agentId);
      });
      const recentCalls = myCtr
        .slice()
        .sort((a, b) => (b.initiation_timestamp || b.timestamp || b.event_time || '').localeCompare(a.initiation_timestamp || a.timestamp || a.event_time || ''))
        .slice(0, 20)
        .map((c, i) => {
          const t = c.initiation_timestamp || c.timestamp || c.event_time || '';
          const ht = parseInt(c.handle_time_seconds, 10) || parseInt(c.handle_time, 10) || timeStringToSeconds(c.avg_handle_time) || 0;
          const isHandled = parseInt(c.is_handled, 10) === 1;
          return {
            id: c.contact_id || c.id || `ctr-${i}`,
            time: t ? (typeof t === 'string' && t.length >= 16 ? new Date(t).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : t) : '—',
            queue: c.queue_name || c.queue || '—',
            handleTime: ht,
            type: c.contact_type || c.type || 'Contact',
            status: isHandled ? 'Completed' : 'Abandoned',
            statusColor: isHandled ? 'green' : 'red'
          };
        });

      setAgentProfile({
        name: agentName,
        firstName: agentName.split(/\s+/)[0] || agentName,
        currentStatus: status,
        timeInStatusSec: durationSec,
        callsHandledToday: handled,
        callsMissedToday: 0,
        queueAssignment: latestEvent?.queue_name || '—',
        statusColor: STATUS_COLOR_MAP[status] || 'gray',
        recentCalls,
        myAvgHandleTimeSec: myAvgHandleSec,
        myAvgAnswerTimeSec: myAvgAnswerSec
      });
    } catch (err) {
      console.error('Agent live data fetch failed:', err);
      setError(err?.message || 'Failed to load agent data');
      setAgentProfile(null);
      setTeamKpis(null);
    } finally {
      setLoading(false);
    }
  }, [user, user?.username, user?.name, user?.agentId]);

  useEffect(() => {
    if (user?.role === 'agent') {
      fetchData();
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [fetchData, user?.role]);

  return {
    agentProfile,
    teamKpis,
    loading,
    error,
    refetch: fetchData
  };
}
