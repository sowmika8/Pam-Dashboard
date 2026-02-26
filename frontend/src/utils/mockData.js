// Mock API Data for PAM Health | RTS Call Center Analytics Dashboard

// Agent Performance Data
export const agentPerformanceData = [
  {
    agentId: 'quintus.kelley',
    name: 'Kelley Quintus',
    callsHandled: 47,
    avgHandleTime: 285,
    avgWaitTime: 45,
    satisfaction: 4.6,
    firstCallResolution: 89,
    status: 'Available',
    activeCallDuration: 0
  },
  {
    agentId: 'ross.blake',
    name: 'Blake Ross',
    callsHandled: 52,
    avgHandleTime: 312,
    avgWaitTime: 38,
    satisfaction: 4.8,
    firstCallResolution: 92,
    status: 'On Call',
    activeCallDuration: 245
  },
  {
    agentId: 'chen.maria',
    name: 'Maria Chen',
    callsHandled: 43,
    avgHandleTime: 298,
    avgWaitTime: 51,
    satisfaction: 4.5,
    firstCallResolution: 87,
    status: 'Available',
    activeCallDuration: 0
  },
  {
    agentId: 'patel.raj',
    name: 'Raj Patel',
    callsHandled: 38,
    avgHandleTime: 325,
    avgWaitTime: 62,
    satisfaction: 4.3,
    firstCallResolution: 84,
    status: 'On Break',
    activeCallDuration: 0
  },
  {
    agentId: 'johnson.emma',
    name: 'Emma Johnson',
    callsHandled: 55,
    avgHandleTime: 275,
    avgWaitTime: 32,
    satisfaction: 4.9,
    firstCallResolution: 94,
    status: 'Available',
    activeCallDuration: 0
  },
  {
    agentId: 'williams.james',
    name: 'James Williams',
    callsHandled: 41,
    avgHandleTime: 340,
    avgWaitTime: 55,
    satisfaction: 4.4,
    firstCallResolution: 86,
    status: 'After Call Work',
    activeCallDuration: 0
  }
];

// Hourly Call Volume Data
export const hourlyCallVolumeData = [
  { hour: '6 AM', calls: 12, answered: 11, abandoned: 1 },
  { hour: '7 AM', calls: 23, answered: 22, abandoned: 1 },
  { hour: '8 AM', calls: 45, answered: 42, abandoned: 3 },
  { hour: '9 AM', calls: 67, answered: 63, abandoned: 4 },
  { hour: '10 AM', calls: 78, answered: 74, abandoned: 4 },
  { hour: '11 AM', calls: 85, answered: 80, abandoned: 5 },
  { hour: '12 PM', calls: 72, answered: 68, abandoned: 4 },
  { hour: '1 PM', calls: 68, answered: 65, abandoned: 3 },
  { hour: '2 PM', calls: 82, answered: 78, abandoned: 4 },
  { hour: '3 PM', calls: 91, answered: 86, abandoned: 5 },
  { hour: '4 PM', calls: 76, answered: 72, abandoned: 4 },
  { hour: '5 PM', calls: 54, answered: 51, abandoned: 3 }
];

// Real-time Queue Data
export const queueData = {
  callsInQueue: 8,
  longestWaitTime: 245,
  avgWaitTime: 92,
  availableAgents: 3,
  onCallAgents: 2,
  afterCallWorkAgents: 1
};

// Daily KPIs
export const dailyKPIs = {
  totalCalls: 753,
  answeredCalls: 711,
  abandonedCalls: 42,
  abandonRate: 5.6,
  avgHandleTime: 302,
  avgWaitTime: 48,
  serviceLevelMet: 87.5,
  avgSatisfaction: 4.6,
  firstCallResolution: 88.3
};

// Call Categories
export const callCategories = [
  { category: 'Technical Support', count: 287, percentage: 38.1 },
  { category: 'Billing Inquiry', count: 176, percentage: 23.4 },
  { category: 'Account Changes', count: 143, percentage: 19.0 },
  { category: 'New Service', count: 89, percentage: 11.8 },
  { category: 'Complaints', count: 58, percentage: 7.7 }
];

// Service Level Performance (15-minute intervals)
export const serviceLevelData = [
  { time: '6:00', serviceLevel: 92, target: 80 },
  { time: '6:15', serviceLevel: 89, target: 80 },
  { time: '6:30', serviceLevel: 87, target: 80 },
  { time: '6:45', serviceLevel: 85, target: 80 },
  { time: '7:00', serviceLevel: 83, target: 80 },
  { time: '7:15', serviceLevel: 81, target: 80 },
  { time: '7:30', serviceLevel: 86, target: 80 },
  { time: '7:45', serviceLevel: 88, target: 80 },
  { time: '8:00', serviceLevel: 90, target: 80 },
  { time: '8:15', serviceLevel: 92, target: 80 },
  { time: '8:30', serviceLevel: 94, target: 80 },
  { time: '8:45', serviceLevel: 91, target: 80 }
];

// Audit Log Data (Admin)
export const auditLogData = [
  {
    id: '1',
    timestamp: '2025-01-15 08:23:14',
    user: 'Admin User',
    action: 'Updated threshold',
    details: 'Changed Abandon Rate threshold from 5% to 6%',
    severity: 'low'
  },
  {
    id: '2',
    timestamp: '2025-01-15 07:45:32',
    user: 'Sarah Manager',
    action: 'Exported report',
    details: 'Exported Agent Performance report (PDF)',
    severity: 'low'
  },
  {
    id: '3',
    timestamp: '2025-01-15 06:12:08',
    user: 'Admin User',
    action: 'Created user',
    details: 'Added new agent: john.doe',
    severity: 'medium'
  },
  {
    id: '4',
    timestamp: '2025-01-14 16:34:21',
    user: 'Admin User',
    action: 'Modified role',
    details: 'Changed sarah.manager role from Agent to Manager',
    severity: 'high'
  },
  {
    id: '5',
    timestamp: '2025-01-14 14:22:45',
    user: 'System',
    action: 'Alert triggered',
    details: 'Service Level dropped below 80% (threshold breach)',
    severity: 'high'
  }
];

// Alert Thresholds (Admin configurable)
export const alertThresholds = {
  abandonRate: { value: 6, unit: '%', enabled: true },
  avgWaitTime: { value: 120, unit: 'sec', enabled: true },
  serviceLevel: { value: 80, unit: '%', enabled: true },
  queueDepth: { value: 15, unit: 'calls', enabled: true },
  agentUtilization: { value: 85, unit: '%', enabled: true }
};

// Active Alerts
export const activeAlerts = [
  {
    id: 'alert-1',
    type: 'Service Level',
    message: 'Service level at 78.2% - below 80% threshold',
    severity: 'high',
    timestamp: '2025-01-15 08:45:12',
    acknowledged: false
  },
  {
    id: 'alert-2',
    type: 'Queue Depth',
    message: '18 calls in queue - exceeds 15 call threshold',
    severity: 'medium',
    timestamp: '2025-01-15 08:42:33',
    acknowledged: false
  },
  {
    id: 'alert-3',
    type: 'Abandon Rate',
    message: 'Abandon rate at 6.8% - above 6% threshold',
    severity: 'medium',
    timestamp: '2025-01-15 08:38:45',
    acknowledged: true
  }
];

// User Management Data (Admin)
export const usersData = [
  {
    id: 'u1',
    username: 'admin',
    name: 'Admin User',
    role: 'admin',
    email: 'admin@pamhealth.com',
    status: 'Active',
    lastLogin: '2025-01-15 08:00:00'
  },
  {
    id: 'u2',
    username: 'manager',
    name: 'Sarah Manager',
    role: 'manager',
    email: 'sarah.manager@pamhealth.com',
    status: 'Active',
    lastLogin: '2025-01-15 07:45:00'
  },
  {
    id: 'u3',
    username: 'agent1',
    name: 'Kelley Quintus',
    role: 'agent',
    email: 'kelley.quintus@pamhealth.com',
    status: 'Active',
    lastLogin: '2025-01-15 08:15:00'
  },
  {
    id: 'u4',
    username: 'agent2',
    name: 'Blake Ross',
    role: 'agent',
    email: 'blake.ross@pamhealth.com',
    status: 'Active',
    lastLogin: '2025-01-15 08:10:00'
  },
  {
    id: 'u5',
    username: 'agent3',
    name: 'Maria Chen',
    role: 'agent',
    email: 'maria.chen@pamhealth.com',
    status: 'Active',
    lastLogin: '2025-01-15 08:05:00'
  }
];

// Agent Personal Call Log (for Agent Dashboard)
export const agentCallLog = [
  {
    id: 'call-1',
    timestamp: '2025-01-15 08:42:15',
    duration: 245,
    waitTime: 32,
    category: 'Technical Support',
    outcome: 'Resolved',
    satisfaction: 5,
    notes: 'Password reset issue'
  },
  {
    id: 'call-2',
    timestamp: '2025-01-15 08:35:08',
    duration: 312,
    waitTime: 28,
    category: 'Billing Inquiry',
    outcome: 'Resolved',
    satisfaction: 4,
    notes: 'Invoice clarification'
  },
  {
    id: 'call-3',
    timestamp: '2025-01-15 08:22:33',
    duration: 189,
    waitTime: 45,
    category: 'Account Changes',
    outcome: 'Escalated',
    satisfaction: 3,
    notes: 'Required supervisor approval'
  },
  {
    id: 'call-4',
    timestamp: '2025-01-15 08:12:56',
    duration: 267,
    waitTime: 51,
    category: 'Technical Support',
    outcome: 'Resolved',
    satisfaction: 5,
    notes: 'Network connectivity troubleshooting'
  },
  {
    id: 'call-5',
    timestamp: '2025-01-15 08:05:22',
    duration: 423,
    waitTime: 38,
    category: 'Complaints',
    outcome: 'Resolved',
    satisfaction: 4,
    notes: 'Service quality concern addressed'
  }
];

// Agent Break Log (for Agent Dashboard)
export const agentBreakLog = [
  {
    id: 'break-1',
    type: 'Lunch',
    startTime: '2025-01-15 12:00:00',
    endTime: '2025-01-15 12:30:00',
    duration: 30
  },
  {
    id: 'break-2',
    type: 'Break',
    startTime: '2025-01-15 10:15:00',
    endTime: '2025-01-15 10:30:00',
    duration: 15
  },
  {
    id: 'break-3',
    type: 'Break',
    startTime: '2025-01-15 14:45:00',
    endTime: '2025-01-15 15:00:00',
    duration: 15
  }
];

// Mock API functions
export const MockAPI = {
  // Get agent performance data
  getAgentPerformance: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(agentPerformanceData), 300);
    });
  },

  // Get hourly call volume
  getHourlyCallVolume: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(hourlyCallVolumeData), 300);
    });
  },

  // Get queue data
  getQueueData: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(queueData), 200);
    });
  },

  // Get daily KPIs
  getDailyKPIs: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(dailyKPIs), 200);
    });
  },

  // Get call categories
  getCallCategories: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(callCategories), 300);
    });
  },

  // Get service level data
  getServiceLevelData: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(serviceLevelData), 300);
    });
  },

  // Get audit log
  getAuditLog: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(auditLogData), 300);
    });
  },

  // Get alert thresholds
  getAlertThresholds: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(alertThresholds), 200);
    });
  },

  // Get active alerts
  getActiveAlerts: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(activeAlerts), 200);
    });
  },

  // Get users data
  getUsersData: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(usersData), 300);
    });
  },

  // Get agent call log
  getAgentCallLog: (agentId) => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(agentCallLog), 300);
    });
  },

  // Get agent break log
  getAgentBreakLog: (agentId) => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(agentBreakLog), 300);
    });
  }
};
