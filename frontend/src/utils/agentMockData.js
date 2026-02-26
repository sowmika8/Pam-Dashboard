// Agent Dashboard Mock Data - Kelley Quintus (agent1)

// Agent Personal Data
export const agentPersonalData = {
  agentId: 'quintus.kelley',
  name: 'Kelley Quintus',
  firstName: 'Kelley',
  currentStatus: 'Available', // Available, Break, After Call
  timeInStatus: 234, // seconds
  queueAssignment: 'L1PasswordQueue',
  callsHandledToday: 12,
  callsMissedToday: 0,
  avgHandleTime: 585, // 00:09:45
  breakTimeToday: 1283, // 00:21:23 (over 15 min)
  
  // vs Team Avg comparisons
  teamAvgHandleTime: 553, // Agent is 32 seconds above
  teamAvgAnswerTime: 885, // Agent is better (442 vs 885)
  teamAvgCallsPerDay: 18, // Agent has 12 (below avg)
  teamAvgAbandons: 2, // Agent has 0 (better)
  
  myAvgAnswerTime: 442, // 00:07:22
  myAbandonsToday: 0
};

// Hourly Call Activity (for bar chart)
export const hourlyCallActivity = {
  hours: ['8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM'],
  calls: [2, 4, 3, 1, 2, 0, 0, 0, 0]
};

// 7-Day Handle Time Trend
export const sevenDayTrend = {
  dates: ['Jan 11', 'Jan 12', 'Jan 13', 'Jan 14', 'Jan 15', 'Jan 16', 'Jan 17'],
  myHandleTime: [620, 590, 610, 640, 580, 585, 600], // in seconds
  teamAvg: [556, 680, 626, 479, 477, 553, 499] // in seconds
};

// Recent Calls Log
export const recentCallsLog = [
  {
    id: 'call-1',
    time: '09:47 AM',
    queue: 'L1PasswordQueue',
    handleTime: 503, // 00:08:23
    type: 'AD Password Reset',
    status: 'Completed',
    statusColor: 'green'
  },
  {
    id: 'call-2',
    time: '09:35 AM',
    queue: 'L1PasswordQueue',
    handleTime: 612, // 00:10:12
    type: 'WellSky Reset',
    status: 'Completed',
    statusColor: 'green'
  },
  {
    id: 'call-3',
    time: '09:18 AM',
    queue: 'L1PasswordQueue',
    handleTime: 435, // 00:07:15
    type: 'Account Unlock',
    status: 'Completed',
    statusColor: 'green'
  },
  {
    id: 'call-4',
    time: '09:02 AM',
    queue: 'L1PasswordQueue',
    handleTime: 728, // 00:12:08
    type: 'TigerConnect Issue',
    status: 'Transferred',
    statusColor: 'blue'
  },
  {
    id: 'call-5',
    time: '08:47 AM',
    queue: 'L1PasswordQueue',
    handleTime: 567, // 00:09:27
    type: 'WellSky Rehab Reset',
    status: 'Completed',
    statusColor: 'green'
  },
  {
    id: 'call-6',
    time: '08:32 AM',
    queue: 'L1PasswordQueue',
    handleTime: 0,
    type: 'Network Issue',
    status: 'Abandoned',
    statusColor: 'red'
  },
  {
    id: 'call-7',
    time: '08:15 AM',
    queue: 'L1PasswordQueue',
    handleTime: 645, // 00:10:45
    type: 'AD Password Reset',
    status: 'Completed',
    statusColor: 'green'
  }
];

// Break Tracker Data
export const breakTrackerData = {
  breaks: [
    {
      id: 'break-1',
      startTime: '10:15 AM',
      endTime: '10:25 AM',
      duration: 10, // minutes
      isOverLimit: false,
      color: 'green'
    },
    {
      id: 'break-2',
      startTime: '02:30 PM',
      endTime: '02:52 PM',
      duration: 22, // minutes
      isOverLimit: true,
      color: 'amber'
    }
  ],
  totalBreakToday: 32, // minutes
  dailyLimit: 60, // minutes
  remainingAllowed: 28 // minutes
};

// Utility function to get time-aware greeting
export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

// Calculate hourly stats
export const calculateHourlyStats = () => {
  const total = hourlyCallActivity.calls.reduce((sum, val) => sum + val, 0);
  const avg = (total / hourlyCallActivity.hours.length).toFixed(1);
  const peak = Math.max(...hourlyCallActivity.calls);
  const peakHour = hourlyCallActivity.hours[hourlyCallActivity.calls.indexOf(peak)];
  
  return {
    total,
    avg,
    peak,
    peakHour
  };
};
