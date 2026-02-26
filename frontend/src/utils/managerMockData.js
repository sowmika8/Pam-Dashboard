// Manager Dashboard Mock Data - Complete specifications

// Agent Performance Data (8 agents with detailed metrics)
export const managerAgentData = [
  {
    agentId: 'quintus.kelley',
    name: 'Kelley Quintus',
    status: 'Break',
    statusColor: 'amber',
    warning: true,
    handled: 12,
    abandoned: 0,
    avgHandle: 585, // 00:09:45
    avgAnswer: 442, // 00:07:22
    breakTime: 1283, // 00:21:23
    abandonmentRate: 0,
    longestCall: 1247,
    hourlyCalls: [2, 4, 3, 1, 2, 1, 1, 0]
  },
  {
    agentId: 'deliberty.maga',
    name: 'Maga Deliberty',
    status: 'Break',
    statusColor: 'amber',
    warning: true,
    handled: 8,
    abandoned: 0,
    avgHandle: 680, // 00:11:20
    avgAnswer: 550, // 00:09:10
    breakTime: 941, // 00:15:41
    abandonmentRate: 0,
    longestCall: 1520,
    hourlyCalls: [1, 3, 2, 1, 1, 0, 0, 0]
  },
  {
    agentId: 'agent.johnson',
    name: 'Amy Johnson',
    status: 'Available',
    statusColor: 'green',
    warning: false,
    handled: 15,
    abandoned: 1,
    avgHandle: 510, // 00:08:30
    avgAnswer: 375, // 00:06:15
    breakTime: 300, // 00:05:00
    abandonmentRate: 6.25,
    longestCall: 892,
    hourlyCalls: [3, 4, 2, 2, 1, 2, 1, 0]
  },
  {
    agentId: 'agent.smith',
    name: 'Robert Smith',
    status: 'After Call',
    statusColor: 'blue',
    warning: false,
    handled: 11,
    abandoned: 0,
    avgHandle: 540, // 00:09:00
    avgAnswer: 480, // 00:08:00
    breakTime: 600, // 00:10:00
    abandonmentRate: 0,
    longestCall: 1034,
    hourlyCalls: [2, 3, 2, 2, 1, 1, 0, 0]
  },
  {
    agentId: 'agent.garcia',
    name: 'Maria Garcia',
    status: 'Available',
    statusColor: 'green',
    warning: false,
    handled: 18,
    abandoned: 0,
    avgHandle: 465, // 00:07:45
    avgAnswer: 330, // 00:05:30
    breakTime: 180, // 00:03:00
    abandonmentRate: 0,
    longestCall: 743,
    hourlyCalls: [3, 5, 3, 2, 2, 2, 1, 0]
  },
  {
    agentId: 'agent.chen',
    name: 'David Chen',
    status: 'Break',
    statusColor: 'amber',
    warning: false,
    handled: 9,
    abandoned: 2,
    avgHandle: 615, // 00:10:15
    avgAnswer: 525, // 00:08:45
    breakTime: 360, // 00:06:00
    abandonmentRate: 18.18,
    longestCall: 1156,
    hourlyCalls: [2, 2, 2, 1, 1, 1, 0, 0]
  },
  {
    agentId: 'agent.wilson',
    name: 'Sarah Wilson',
    status: 'Available',
    statusColor: 'green',
    warning: false,
    handled: 14,
    abandoned: 0,
    avgHandle: 535, // 00:08:55
    avgAnswer: 420, // 00:07:00
    breakTime: 360, // 00:06:00
    abandonmentRate: 0,
    longestCall: 978,
    hourlyCalls: [3, 3, 2, 2, 2, 1, 1, 0]
  },
  {
    agentId: 'agent.patel',
    name: 'James Patel',
    status: 'Offline',
    statusColor: 'gray',
    warning: false,
    handled: 6,
    abandoned: 1,
    avgHandle: 750, // 00:12:30
    avgAnswer: 600, // 00:10:00
    breakTime: null,
    abandonmentRate: 14.29,
    longestCall: 1432,
    hourlyCalls: [1, 2, 1, 1, 1, 0, 0, 0]
  }
];

// Queue Options
export const queueOptions = ['All Queues', 'L1BasicQueue', 'L1PasswordQueue'];

// Agent Options (for filter)
export const agentOptions = [
  'All Agents',
  'Kelley Quintus',
  'Maga Deliberty',
  'Amy Johnson',
  'Robert Smith',
  'Maria Garcia',
  'David Chen',
  'Sarah Wilson',
  'James Patel'
];

// Date Options
export const dateOptions = ['Today', 'Yesterday', 'Last 7 Days', 'Last 14 Days', 'Last 30 Days', 'Custom'];

// Reuse Admin data for charts
import {
  kpiMetrics,
  dailyCallsData,
  handleTimeData,
  abandonedRatesData,
  callVolumeByQueueData,
  connectLiveKPIs,
  queuePerformance,
  agentPerformance,
  intervalData,
  incidentData,
  passwordResetData
} from './adminMockData';

export {
  kpiMetrics,
  dailyCallsData,
  handleTimeData,
  abandonedRatesData,
  callVolumeByQueueData,
  connectLiveKPIs,
  queuePerformance,
  agentPerformance,
  intervalData,
  incidentData,
  passwordResetData
};
