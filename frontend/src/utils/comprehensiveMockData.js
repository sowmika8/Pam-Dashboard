// Comprehensive Mock Data for PAM Health | RTS Call Center Analytics Dashboard

// Daily Charts Data (Jan 5-27)
export const dailyCallsData = {
  labels: ['Jan 5', 'Jan 6', 'Jan 7', 'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14', 
           'Jan 15', 'Jan 16', 'Jan 17', 'Jan 18', 'Jan 19', 'Jan 20', 'Jan 21', 'Jan 22', 'Jan 23', 
           'Jan 24', 'Jan 25', 'Jan 26', 'Jan 27'],
  received: [180, 195, 210, 185, 200, 175, 190, 205, 220, 195, 210, 225, 200, 215, 230, 205, 220, 235, 210, 225, 240, 215, 230],
  handled: [170, 185, 200, 175, 190, 165, 180, 195, 210, 185, 200, 215, 190, 205, 220, 195, 210, 225, 200, 215, 230, 205, 220],
  airos: [160, 175, 190, 165, 180, 155, 170, 185, 200, 175, 190, 205, 180, 195, 210, 185, 200, 215, 190, 205, 220, 195, 210]
};

// Handle Time and Answer Time Data (Jan 12-27)
export const handleTimeData = {
  labels: ['Jan 12', 'Jan 13', 'Jan 14', 'Jan 15', 'Jan 16', 'Jan 17', 'Jan 18', 'Jan 19', 'Jan 20', 
           'Jan 21', 'Jan 22', 'Jan 23', 'Jan 24', 'Jan 25', 'Jan 26', 'Jan 27'],
  handleSec: [553, 565, 571, 559, 562, 568, 574, 569, 563, 571, 577, 565, 570, 575, 553, 553],
  answerSec: [725, 738, 744, 732, 735, 741, 747, 742, 736, 744, 750, 738, 743, 748, 725, 725]
};

// Abandoned Rates Data
export const abandonedRatesData = {
  labels: ['Jan 5', 'Jan 6', 'Jan 7', 'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14', 
           'Jan 15', 'Jan 16', 'Jan 17', 'Jan 18', 'Jan 19', 'Jan 20', 'Jan 21', 'Jan 22', 'Jan 23'],
  abandonCalls: [10, 15, 12, 18, 14, 20, 16, 13, 19, 15, 21, 17, 14, 20, 16, 22, 18, 15, 21],
  abandonRate: [5.5, 7.7, 5.7, 9.7, 7.0, 11.4, 8.4, 6.3, 8.6, 7.7, 10.0, 7.6, 7.0, 9.3, 7.0, 10.7, 8.2, 6.4, 10.0]
};

// Call Volume by Queue Data
export const callVolumeByQueueData = {
  labels: ['Jan 5', 'Jan 6', 'Jan 7', 'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14', 
           'Jan 15', 'Jan 16', 'Jan 17', 'Jan 18', 'Jan 19', 'Jan 20', 'Jan 21', 'Jan 22', 'Jan 23'],
  pwQueue: [80, 85, 90, 82, 88, 75, 83, 89, 95, 84, 90, 97, 86, 92, 98, 88, 94, 100, 90],
  stdQueue: [90, 95, 100, 88, 94, 82, 90, 96, 102, 91, 97, 104, 93, 99, 105, 94, 100, 106, 96],
  rtsLine: [180, 195, 210, 185, 200, 175, 190, 205, 220, 195, 210, 225, 200, 215, 230, 205, 220, 235, 210]
};

// Incident Tracking Data (12 weeks)
export const incidentTrackingData = {
  weeks: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 
          'Week 7', 'Week 8', 'Week 9', 'Week 10', 'Week 11', 'Week 12'],
  opened: [320, 340, 355, 330, 345, 360, 338, 352, 368, 342, 358, 375],
  resolved: [315, 335, 345, 325, 340, 350, 330, 345, 360, 335, 350, 365],
  runningTotal: [1200, 1205, 1215, 1220, 1225, 1235, 1243, 1250, 1258, 1265, 1273, 1283],
  interactions: [1250, 1280, 1310, 1270, 1300, 1330, 1290, 1320, 1350, 1310, 1340, 1370]
};

// Password Reset Breakdown (12 weeks, 5 platforms)
export const passwordResetData = {
  weeks: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 
          'Week 7', 'Week 8', 'Week 9', 'Week 10', 'Week 11', 'Week 12'],
  wellsky: [45, 48, 52, 47, 50, 54, 49, 53, 57, 51, 55, 59],
  wellskyRehab: [35, 38, 40, 37, 39, 42, 38, 41, 44, 40, 43, 46],
  adResets: [55, 58, 62, 57, 60, 65, 59, 63, 68, 61, 66, 71],
  tigerConnect: [25, 28, 30, 27, 29, 32, 28, 31, 34, 30, 33, 36],
  other: [15, 18, 20, 17, 19, 22, 18, 21, 24, 20, 23, 26],
  runningTotal: [2800, 2990, 3194, 3379, 3574, 3789, 3981, 4191, 4418, 4620, 4840, 5078]
};

// Amazon Connect Live - Intraday KPIs
export const connectLiveKPIs = {
  contactsHandled: 375,
  contactsAbandoned: 33,
  abandonRate: 8.8,
  avgHandleTime: 553,
  avgAnswerTime: 725,
  serviceLevelMet: 82.5,
  contactsInQueue: 8,
  longestQueueWait: 245
};

// Queue Performance Data
export const queuePerformanceData = [
  { queue: 'L1BasicQueue', handled: 198, abandoned: 18, avgHandle: 545 },
  { queue: 'L1PasswordQueue', handled: 177, abandoned: 15, avgHandle: 562 }
];

// Agent Performance Data (8 agents)
export const agentPerformanceData = [
  { agentId: 'quintus.kelley', name: 'Kelley Quintus', status: 'Available', timeInStatus: 234, handled: 47, missed: 2, breakOver15: false },
  { agentId: 'deliberty.maga', name: 'Maga Deliberty', status: 'Break', timeInStatus: 1020, handled: 38, missed: 3, breakOver15: true },
  { agentId: 'johnson.amy', name: 'Amy Johnson', status: 'After Call', timeInStatus: 45, handled: 52, missed: 1, breakOver15: false },
  { agentId: 'smith.robert', name: 'Robert Smith', status: 'Available', timeInStatus: 156, handled: 44, missed: 2, breakOver15: false },
  { agentId: 'garcia.maria', name: 'Maria Garcia', status: 'Break', timeInStatus: 420, handled: 41, missed: 3, breakOver15: false },
  { agentId: 'chen.david', name: 'David Chen', status: 'Available', timeInStatus: 312, handled: 49, missed: 1, breakOver15: false },
  { agentId: 'wilson.sarah', name: 'Sarah Wilson', status: 'After Call', timeInStatus: 38, handled: 46, missed: 2, breakOver15: false },
  { agentId: 'patel.james', name: 'James Patel', status: 'Offline', timeInStatus: 0, handled: 42, missed: 4, breakOver15: false }
];

// 15-Min Interval Data (33 intervals for Jan 16)
export const intervalData = {
  intervals: ['7:00', '7:15', '7:30', '7:45', '8:00', '8:15', '8:30', '8:45', '9:00', '9:15', '9:30', 
              '9:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', 
              '12:15', '12:30', '12:45', '1:00', '1:15', '1:30', '1:45', '2:00', '2:15', '2:30', '2:45', '3:00'],
  handleSec: [520, 535, 545, 558, 562, 570, 565, 558, 562, 575, 568, 560, 565, 572, 568, 562, 570, 
              578, 572, 565, 560, 568, 575, 570, 565, 572, 580, 575, 568, 575, 583, 578, 570],
  abandoned: [2, 3, 2, 4, 3, 5, 4, 3, 4, 5, 4, 3, 4, 5, 4, 3, 5, 6, 5, 4, 3, 4, 5, 4, 3, 4, 6, 5, 4, 5, 6, 5, 4]
};

// Audit Log Data
export const auditLogData = [
  { id: 'a1', timestamp: '2025-01-27 14:23:15', user: 'Admin User', action: 'Login', details: 'Successful login from IP 192.168.1.100', actionType: 'login' },
  { id: 'a2', timestamp: '2025-01-27 14:25:42', user: 'Admin User', action: 'Export', details: 'Exported Daily Report (PDF)', actionType: 'export' },
  { id: 'a3', timestamp: '2025-01-27 14:32:18', user: 'Admin User', action: 'Config', details: 'Updated Abandonment Rate threshold from 25% to 20%', actionType: 'config' },
  { id: 'a4', timestamp: '2025-01-27 13:45:33', user: 'Sarah Manager', action: 'Export', details: 'Exported Agent Performance (CSV)', actionType: 'export' },
  { id: 'a5', timestamp: '2025-01-27 13:20:09', user: 'Sarah Manager', action: 'Login', details: 'Successful login from IP 192.168.1.105', actionType: 'login' },
  { id: 'a6', timestamp: '2025-01-27 12:55:47', user: 'Admin User', action: 'Config', details: 'Modified user role: changed Maga Deliberty from Agent to Manager', actionType: 'config' },
  { id: 'a7', timestamp: '2025-01-27 12:30:21', user: 'System', action: 'Error', details: 'Alert threshold breach: Unresolved Incidents exceeded 1400', actionType: 'error' },
  { id: 'a8', timestamp: '2025-01-27 11:45:12', user: 'Admin User', action: 'Export', details: 'Exported Queue Metrics (CSV)', actionType: 'export' },
  { id: 'a9', timestamp: '2025-01-27 11:15:38', user: 'Admin User', action: 'Config', details: 'Added new user: john.doe with Agent role', actionType: 'config' },
  { id: 'a10', timestamp: '2025-01-27 10:50:54', user: 'Sarah Manager', action: 'Login', details: 'Successful login from IP 192.168.1.105', actionType: 'login' }
];

// User Role Data
export const userRoleData = [
  { id: 'u1', name: 'Admin User', username: 'admin', role: 'Admin', lastLogin: '2025-01-27 14:23:15', status: 'active' },
  { id: 'u2', name: 'Sarah Manager', username: 'manager', role: 'Manager', lastLogin: '2025-01-27 13:20:09', status: 'active' },
  { id: 'u3', name: 'Kelley Quintus', username: 'agent1', role: 'Agent', lastLogin: '2025-01-27 08:15:22', status: 'active' },
  { id: 'u4', name: 'Maga Deliberty', username: 'agent2', role: 'Manager', lastLogin: '2025-01-27 08:10:45', status: 'active' },
  { id: 'u5', name: 'Amy Johnson', username: 'agent3', role: 'Agent', lastLogin: '2025-01-27 08:05:12', status: 'active' },
  { id: 'u6', name: 'Robert Smith', username: 'agent4', role: 'Agent', lastLogin: '2025-01-27 08:12:33', status: 'active' },
  { id: 'u7', name: 'Maria Garcia', username: 'agent5', role: 'Agent', lastLogin: '2025-01-27 08:08:56', status: 'active' },
  { id: 'u8', name: 'David Chen', username: 'agent6', role: 'Agent', lastLogin: '2025-01-27 08:07:41', status: 'disabled' }
];

// Mock API Functions with simulated delays
export const MockAPI = {
  getKPIMetrics: () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          totalCalls: 753,
          answeredCalls: 711,
          abandonedCalls: 42,
          abandonRate: 5.6,
          avgHandleTime: 553,
          avgAnswerTime: 725,
          serviceLevelMet: 82.5,
          avgSatisfaction: 4.6,
          firstCallResolution: 88.3,
          unresolvedIncidents: 1283
        });
      }, 250);
    });
  },

  getDailyChartData: () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          dailyCalls: dailyCallsData,
          handleTime: handleTimeData,
          abandonedRates: abandonedRatesData,
          callVolumeByQueue: callVolumeByQueueData
        });
      }, 300);
    });
  },

  getIncidentData: () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(incidentTrackingData);
      }, 300);
    });
  },

  getPasswordResetData: () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(passwordResetData);
      }, 300);
    });
  },

  getConnectLive: () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Add ±2% random variation
        const vary = (v) => Math.round(v * (1 + (Math.random() - 0.5) * 0.04));
        
        resolve({
          ...connectLiveKPIs,
          contactsHandled: vary(connectLiveKPIs.contactsHandled),
          contactsAbandoned: vary(connectLiveKPIs.contactsAbandoned),
          contactsInQueue: vary(connectLiveKPIs.contactsInQueue)
        });
      }, Math.random() * 200 + 200);
    });
  },

  getQueuePerformance: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(queuePerformanceData), 250);
    });
  },

  getAgentStatus: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(agentPerformanceData), 250);
    });
  },

  getIntervalData: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(intervalData), 300);
    });
  },

  getAuditLog: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(auditLogData), 250);
    });
  },

  getUserRoles: () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(userRoleData), 250);
    });
  }
};
