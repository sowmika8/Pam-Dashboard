// Mock Data aligned with AWS Glue ETL -> Athena Views
// Real data will come from:
// - cleanedCTR (Contact Trace Records)
// - cleanedAgentEvents (Agent occupancy/status events)

// =============================================================================
// MAPPING TO ATHENA VIEWS
// =============================================================================
/*
From CTR (cleanedCTR):
- contact_id, initial_contact_id
- agent_arn, agent_username
- initiation_timestamp, disconnect_timestamp
- queue_name, queue_duration_seconds
- speed_of_answer_seconds (calculated)
- handle_time_seconds (agent_interaction_duration + acw_duration)
- is_abandoned (0 or 1)
- disconnect_reason
- call_purpose_category

From Agent Events (cleanedAgentEvents):
- agent_arn, agent_username
- routing_profile
- event_timestamp, event_type
- agent_status_name (Available, Break, Offline, etc.)
- status_duration_seconds (calculated with LEAD window)
- contact_id, contact_state
*/

// KPI Metrics (from CTR aggregations)
export const kpiMetrics = {
  rtsCallsReceived: 540,        // COUNT(contact_id)
  rtsCallsHandled: 399,          // COUNT(contact_id WHERE is_abandoned = 0)
  avgHandleTime: 553,            // AVG(handle_time_seconds)
  avgAnswerTime: 725,            // AVG(speed_of_answer_seconds)
  abandonmentRate: 23,           // (COUNT WHERE is_abandoned=1 / total) * 100
  abandonedCalls: 79             // COUNT(contact_id WHERE is_abandoned = 1)
};

// Daily Calls Chart (CTR grouped by day) - Updated for Reports Page
export const dailyCallsData = {
  labels: ['5-Jan','6-Jan','7-Jan','8-Jan','9-Jan','10-Jan','11-Jan','12-Jan','13-Jan','14-Jan','15-Jan','16-Jan','17-Jan','18-Jan','19-Jan','20-Jan','21-Jan','22-Jan','23-Jan','24-Jan','25-Jan','26-Jan','27-Jan'],
  received: [454,664,849,682,259,795,709,454,530,447,556,386,210,206,693,397,549,412,583,274,256,593,371],
  handled: [399,409,447,434,204,413,644,396,395,346,555,360,179,160,397,369,412,443,593,194,145,448,292],
  airos: [52,63,67,46,22,40,35,51,35,27,35,9,13,46,36,32,39,46,8,9,41,25,0]
};

// Handle Time Chart (CTR aggregated) - Updated for Reports Page
export const handleTimeData = {
  labels: ['12-Jan','13-Jan','14-Jan','15-Jan','16-Jan','17-Jan','18-Jan','19-Jan','20-Jan','21-Jan','22-Jan','23-Jan','24-Jan','25-Jan','26-Jan','27-Jan'],
  handleSec: [680,626,479,477,471,499,480,499,471,493,330,321,321,330,405,553],
  answerSec: [177,176,192,366,151,151,407,473,285,309,276,83,83,398,276,553]
};

// Abandoned Rates (CTR aggregated) - Updated for Reports Page
export const abandonedRatesData = {
  labels: ['12-Jan','13-Jan','14-Jan','15-Jan','16-Jan','17-Jan','18-Jan','19-Jan','20-Jan','21-Jan','22-Jan','23-Jan','24-Jan','25-Jan','26-Jan','27-Jan'],
  abandonCalls: [345,300,245,245,160,101,345,384,368,355,345,174,124,109,199,174],
  abandonRate: [50,45,38,38,28,6,40,28,18,16,16,14,3,7,23,23]
};

// Call Volume by Queue (CTR grouped by queue_name) - Updated for Reports Page
export const callVolumeByQueueData = {
  labels: ['12-Jan','13-Jan','14-Jan','15-Jan','16-Jan','17-Jan','18-Jan','19-Jan','20-Jan','21-Jan','22-Jan','23-Jan','24-Jan','25-Jan','26-Jan','27-Jan'],
  pwQueue: [440,310,325,250,300,146,145,410,280,275,290,330,330,167,110,199],
  stdQueue: [350,400,305,302,300,72,65,280,278,210,297,265,265,80,33,174],
  rtsLine: [793,665,630,557,555,213,413,695,497,419,586,578,578,247,185,371]
};

// Amazon Connect Live KPIs (real-time CTR aggregations)
export const connectLiveKPIs = {
  contactsHandled: 375,        // COUNT(contact_id WHERE is_abandoned = 0) today
  contactsAbandoned: 33,       // COUNT(contact_id WHERE is_abandoned = 1) today
  abandonRate: 8.8,            // (abandoned / total) * 100
  avgHandleTime: 553,          // AVG(handle_time_seconds)
  avgAnswerTime: 725,          // AVG(speed_of_answer_seconds)
  serviceLevelMet: 82.5,       // % of calls answered within threshold
  contactsInQueue: 8,          // Current queue depth
  longestQueueWait: 245        // MAX wait time in queue
};

// Queue Performance (CTR grouped by queue_name)
export const queuePerformance = [
  { 
    queue: 'L1BasicQueue', 
    handled: 198,                    // COUNT WHERE queue_name = 'L1BasicQueue' AND is_abandoned = 0
    abandoned: 18,                   // COUNT WHERE is_abandoned = 1
    avgHandle: 545                   // AVG(handle_time_seconds)
  },
  { 
    queue: 'L1PasswordQueue', 
    handled: 177, 
    abandoned: 15, 
    avgHandle: 562 
  }
];

// Agent Performance (from Agent Events + CTR joined by agent_username)
export const agentPerformance = [
  { 
    name: 'Kelley Quintus', 
    status: 'Available',             // Latest agent_status_name from Agent Events
    timeInStatus: 234,               // status_duration_seconds for current status
    handled: 47,                     // COUNT(contact_id) for this agent WHERE is_abandoned = 0
    missed: 2,                       // COUNT WHERE disconnect_reason = 'AGENT_MISSED'
    breakOver15: false               // SUM(status_duration_seconds WHERE agent_status_name = 'Break') > 900
  },
  { 
    name: 'Maga Deliberty', 
    status: 'Break', 
    timeInStatus: 1020, 
    handled: 38, 
    missed: 3, 
    breakOver15: true 
  },
  { name: 'Amy Johnson', status: 'After Call', timeInStatus: 45, handled: 52, missed: 1, breakOver15: false },
  { name: 'Robert Smith', status: 'Available', timeInStatus: 156, handled: 44, missed: 2, breakOver15: false },
  { name: 'Maria Garcia', status: 'Break', timeInStatus: 420, handled: 41, missed: 3, breakOver15: false },
  { name: 'David Chen', status: 'Available', timeInStatus: 312, handled: 49, missed: 1, breakOver15: false },
  { name: 'Sarah Wilson', status: 'After Call', timeInStatus: 38, handled: 46, missed: 2, breakOver15: false },
  { name: 'James Patel', status: 'Offline', timeInStatus: 0, handled: 42, missed: 4, breakOver15: false }
];

// 15-Min Interval Data (CTR with DATE_TRUNC to 15-min buckets)
export const intervalData = {
  intervals: ['7:00', '7:15', '7:30', '7:45', '8:00', '8:15', '8:30', '8:45', '9:00', '9:15', '9:30', 
              '9:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', 
              '12:15', '12:30', '12:45', '1:00', '1:15', '1:30', '1:45', '2:00', '2:15', '2:30', '2:45', '3:00'],
  handleSec: [520, 535, 545, 558, 562, 570, 565, 558, 562, 575, 568, 560, 565, 572, 568, 562, 570, 
              578, 572, 565, 560, 568, 575, 570, 565, 572, 580, 575, 568, 575, 583, 578, 570],
  abandoned: [2, 3, 2, 4, 3, 5, 4, 3, 4, 5, 4, 3, 4, 5, 4, 3, 5, 6, 5, 4, 3, 4, 5, 4, 3, 4, 6, 5, 4, 5, 6, 5, 4]
};

// Audit Log (system logs, not from CTR/Agent Events)
export const auditLog = [
  { timestamp: '2025-01-27 14:23:15', user: 'Admin User', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 14:25:42', user: 'Admin User', action: 'Export', details: 'Exported Daily Report (PDF)', actionType: 'export' },
  { timestamp: '2025-01-27 14:32:18', user: 'Admin User', action: 'Config', details: 'Updated Abandonment Rate threshold', actionType: 'config' },
  { timestamp: '2025-01-27 13:45:33', user: 'Sarah Manager', action: 'Export', details: 'Exported Agent Performance (CSV)', actionType: 'export' },
  { timestamp: '2025-01-27 13:20:09', user: 'Sarah Manager', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 12:55:47', user: 'Admin User', action: 'Config', details: 'Modified user role', actionType: 'config' },
  { timestamp: '2025-01-27 12:30:21', user: 'System', action: 'Error', details: 'Alert threshold breach', actionType: 'error' },
  { timestamp: '2025-01-27 11:45:12', user: 'Admin User', action: 'Export', details: 'Exported Queue Metrics', actionType: 'export' },
  { timestamp: '2025-01-27 11:15:38', user: 'Admin User', action: 'Config', details: 'Added new user', actionType: 'config' },
  { timestamp: '2025-01-27 10:50:54', user: 'Sarah Manager', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 10:30:21', user: 'Admin User', action: 'Config', details: 'Updated threshold settings', actionType: 'config' },
  { timestamp: '2025-01-27 10:15:45', user: 'Admin User', action: 'Export', details: 'Exported data', actionType: 'export' },
  { timestamp: '2025-01-27 09:55:12', user: 'Sarah Manager', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 09:30:33', user: 'Admin User', action: 'Config', details: 'Modified settings', actionType: 'config' },
  { timestamp: '2025-01-27 09:15:21', user: 'System', action: 'Error', details: 'Alert triggered', actionType: 'error' },
  { timestamp: '2025-01-27 08:45:09', user: 'Admin User', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 08:30:54', user: 'Sarah Manager', action: 'Export', details: 'Exported report', actionType: 'export' },
  { timestamp: '2025-01-27 08:15:42', user: 'Admin User', action: 'Config', details: 'Updated configuration', actionType: 'config' },
  { timestamp: '2025-01-27 08:00:18', user: 'Admin User', action: 'Login', details: 'Successful login', actionType: 'login' },
  { timestamp: '2025-01-27 07:45:33', user: 'System', action: 'Error', details: 'System alert', actionType: 'error' }
];

// User Roles (application-level, not from CTR/Agent Events)
export const userRoles = [
  { id: 'u1', name: 'Admin User', username: 'admin', role: 'Admin', lastLogin: '2025-01-27 14:23:15', status: 'active' },
  { id: 'u2', name: 'Sarah Manager', username: 'manager', role: 'Manager', lastLogin: '2025-01-27 13:20:09', status: 'active' },
  { id: 'u3', name: 'Kelley Quintus', username: 'agent1', role: 'Agent', lastLogin: '2025-01-27 08:15:22', status: 'active' }
];

// Alert Thresholds (application-level configuration)
export const defaultThresholds = {
  abandonmentRate: 25,           // Alert if > 25%
  avgQueueAnswerTime: 900,       // Alert if > 15 minutes (900 sec)
  avgHandleTime: 720,            // Alert if > 12 minutes (720 sec)
  unresolvedIncidents: 1400,     // REMOVED - not in CTR/Agent data
  breakDuration: 900             // Alert if break > 15 minutes (900 sec)
};

// =============================================================================
// DATA INTEGRATION NOTES
// =============================================================================
/*
To replace mock data with real Athena queries:

1. KPI Metrics Query:
   SELECT 
     COUNT(contact_id) as total_calls,
     COUNT(CASE WHEN is_abandoned = 0 THEN 1 END) as handled_calls,
     COUNT(CASE WHEN is_abandoned = 1 THEN 1 END) as abandoned_calls,
     AVG(handle_time_seconds) as avg_handle,
     AVG(speed_of_answer_seconds) as avg_answer,
     (COUNT(CASE WHEN is_abandoned = 1 THEN 1 END) * 100.0 / COUNT(*)) as abandon_rate
   FROM cleanedCTR
   WHERE DATE(initiation_timestamp) = CURRENT_DATE

2. Agent Performance Query:
   SELECT 
     agent_username,
     COUNT(contact_id) as calls_handled,
     AVG(handle_time_seconds) as avg_handle,
     SUM(CASE WHEN disconnect_reason = 'AGENT_MISSED' THEN 1 ELSE 0 END) as missed
   FROM cleanedCTR
   WHERE is_abandoned = 0
   GROUP BY agent_username

3. Queue Performance Query:
   SELECT 
     queue_name,
     COUNT(CASE WHEN is_abandoned = 0 THEN 1 END) as handled,
     COUNT(CASE WHEN is_abandoned = 1 THEN 1 END) as abandoned,
     AVG(handle_time_seconds) as avg_handle
   FROM cleanedCTR
   GROUP BY queue_name

4. 15-Min Interval Query:
   SELECT 
     DATE_TRUNC('minute', initiation_timestamp, 15) as interval_start,
     AVG(handle_time_seconds) as avg_handle,
     COUNT(CASE WHEN is_abandoned = 1 THEN 1 END) as abandoned_count
   FROM cleanedCTR
   WHERE DATE(initiation_timestamp) = CURRENT_DATE
   GROUP BY DATE_TRUNC('minute', initiation_timestamp, 15)
   ORDER BY interval_start

5. Agent Status Query (from Agent Events):
   SELECT 
     agent_username,
     agent_status_name,
     status_duration_seconds,
     SUM(CASE WHEN agent_status_name = 'Break' THEN status_duration_seconds ELSE 0 END) as total_break_time
   FROM cleanedAgentEvents
   WHERE DATE(event_timestamp) = CURRENT_DATE
   GROUP BY agent_username, agent_status_name, status_duration_seconds
*/

// =============================================================================
// INCIDENT TRACKING DATA (for Incidents Page)
// =============================================================================
export const incidentData = {
  metrics: {
    opened: 120,
    resolved: 71,
    unresolved: 1560,
    threshold: 1400
  },
  openedResolved: {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    opened: [112,23,21,133,130,124,155,94,20,10,120,89],
    resolved: [32,9,14,39,42,46,66,42,9,13,71,50]
  },
  unresolvedTotal: {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    values: [1042,1056,1063,1157,1245,1323,1412,1464,1475,1472,1521,1560]
  },
  interactions: {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    values: [270,166,137,282,280,325,369,242,175,128,333,241]
  }
};

// =============================================================================
// PASSWORD RESET DATA (for Incidents Page)
// =============================================================================
export const passwordResetData = {
  metrics: {
    thisWeek: 70,
    allTime: 5769
  },
  stacked: {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    wellsky: [19,22,14,17,14,32,34,28,15,18,30,15],
    wellskyRehab: [1,0,0,1,1,0,2,0,0,0,6,0],
    adResets: [52,45,36,66,54,64,38,48,37,26,72,55],
    tigerConnect: [1,0,0,1,0,0,0,0,0,1,1,0],
    other: [0,0,0,0,0,0,0,0,0,0,0,0],
    runningTotal: [4976,5043,5093,5178,5247,5343,5417,5493,5545,5590,5699,5769]
  }
};

