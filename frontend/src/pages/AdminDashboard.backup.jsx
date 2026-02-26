import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAlert } from '@/contexts/AlertContext';
import { MockAPI } from '@/utils/comprehensiveMockData';
import {
  LayoutDashboard, FileText, Settings, Users, ClipboardList, Bell,
  ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Clock, Phone,
  AlertTriangle, Download, Edit2, Trash2, Plus, X, CheckCircle
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AdminDashboard = () => {
  const { user, role } = useAuth();
  const { thresholds, activeAlerts, updateThreshold } = useAlert();
  
  // State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [showBanner, setShowBanner] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [connectLive, setConnectLive] = useState(null);
  const [queuePerf, setQueuePerf] = useState([]);
  const [agents, setAgents] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [userRoles, setUserRoles] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [editingThreshold, setEditingThreshold] = useState(null);
  const [thresholdValue, setThresholdValue] = useState('');

  // Load initial data
  useEffect(() => {
    if (role === 'admin') {
      loadAllData();
    }
  }, [role]);

  // Amazon Connect Live polling (30s)
  useEffect(() => {
    if (role === 'admin') {
      const interval = setInterval(() => {
        MockAPI.getConnectLive().then(data => {
          setConnectLive(data);
          setLastUpdate(new Date());
        });
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [role]);

  // Redirect if not admin
  if (role !== 'admin') {
    return null;
  }

  const loadAllData = async () => {
    const [kpiData, charts, connect, queue, agentData, audit, users] = await Promise.all([
      MockAPI.getKPIMetrics(),
      MockAPI.getDailyChartData(),
      MockAPI.getConnectLive(),
      MockAPI.getQueuePerformance(),
      MockAPI.getAgentStatus(),
      MockAPI.getAuditLog(),
      MockAPI.getUserRoles()
    ]);

    setKpis(kpiData);
    setChartData(charts);
    setConnectLive(connect);
    setQueuePerf(queue);
    setAgents(agentData);
    setAuditLog(audit);
    setUserRoles(users);
    setLastUpdate(new Date());
  };

  const handleThresholdEdit = (metric) => {
    setEditingThreshold(metric);
    setThresholdValue(thresholds[metric]);
  };

  const saveThreshold = () => {
    if (editingThreshold && thresholdValue) {
      updateThreshold(editingThreshold, parseFloat(thresholdValue));
      setEditingThreshold(null);
      setThresholdValue('');
      // Show success toast
      alert('Threshold updated successfully!');
    }
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Sidebar items
  const sidebarItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'reports', icon: FileText, label: 'Reports' },
    { id: 'settings', icon: Settings, label: 'Settings' },
    { id: 'users', icon: Users, label: 'Users' },
    { id: 'audit', icon: ClipboardList, label: 'Audit Logs' },
    { id: 'alerts', icon: Bell, label: 'Alerts' }
  ];

  // KPI Card Component
  const KPICard = ({ title, value, subtitle, trend, color, hasAlert, onConfigClick }) => {
    const colorClasses = {
      blue: 'border-l-blue-500',
      green: 'border-l-green-500',
      red: 'border-l-red-500',
      orange: 'border-l-orange-500',
      purple: 'border-l-purple-500'
    };

    return (
      <div className={`bg-white rounded-lg shadow-sm border-l-4 ${colorClasses[color]} ${hasAlert ? 'border-t-4 border-t-amber-500' : ''} p-4 relative`}>
        {onConfigClick && (
          <button
            onClick={onConfigClick}
            className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
        <p className="text-sm text-gray-600 font-medium">{title}</p>
        <p className="text-3xl font-bold text-[#1E3A5F] mt-2">{value}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        {trend && (
          <div className={`flex items-center mt-2 text-xs font-medium ${trend > 0 ? 'text-red-600' : 'text-green-600'}`}>
            {trend > 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
            {Math.abs(trend)}% vs prior week
          </div>
        )}
      </div>
    );
  };

  if (!kpis) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1E3A5F]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`bg-[#1E3A5F] text-white transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-64'} flex flex-col`}>
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          {!sidebarCollapsed && <span className="font-bold">Admin Panel</span>}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1 hover:bg-white/10 rounded"
          >
            {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>
        <nav className="flex-1 p-2">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg mb-1 transition-colors ${
                activeSection === item.id
                  ? 'bg-[#E8732A] border-l-4 border-white'
                  : 'hover:bg-white/10'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {!sidebarCollapsed && <span className="text-sm">{item.label}</span>}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-[#1E3A5F] border-b-3 border-[#E8732A] px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold text-white">PAM Health</span>
                <div className="w-px h-6 bg-white/40"></div>
                <span className="text-xl font-bold text-[#E8732A]">RTS</span>
              </div>
              <span className="text-sm text-gray-300">IT Service Desk Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              <Clock className="w-5 h-5 text-white" />
              <div className="relative">
                <Bell className="w-5 h-5 text-white" />
                {activeAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                )}
              </div>
              <div className="px-3 py-1 bg-[#152B47] rounded-full text-white text-sm">
                {user?.name}
              </div>
              <Settings className="w-5 h-5 text-white cursor-pointer" />
            </div>
          </div>
        </header>

        {/* Admin Banner */}
        {showBanner && (
          <div className="bg-[#FEF3C7] text-[#92400E] px-6 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-medium">Admin Mode</span>
              <span className="text-sm">You have full access to configure this dashboard</span>
            </div>
            <button onClick={() => setShowBanner(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Dashboard Section */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              {/* Active Alerts */}
              {activeAlerts.length > 0 && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                  <div className="flex items-start">
                    <AlertTriangle className="w-5 h-5 text-red-600 mr-2 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-red-900">Active Alerts ({activeAlerts.length})</h3>
                      {activeAlerts.map((alert, idx) => (
                        <p key={idx} className="text-sm text-red-700 mt-1">
                          {alert.metric}: {alert.value} (threshold: {alert.threshold})
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <KPICard
                  title="Total Calls"
                  value={kpis.totalCalls}
                  subtitle="Today"
                  trend={8.2}
                  color="blue"
                />
                <KPICard
                  title="Answered Calls"
                  value={kpis.answeredCalls}
                  subtitle={`${((kpis.answeredCalls / kpis.totalCalls) * 100).toFixed(1)}% answer rate`}
                  trend={5.1}
                  color="green"
                />
                <KPICard
                  title="Abandon Rate"
                  value={`${kpis.abandonRate}%`}
                  subtitle={`${kpis.abandonedCalls} calls`}
                  trend={-2.3}
                  color="red"
                  hasAlert={kpis.abandonRate > thresholds.abandonmentRate}
                  onConfigClick={() => handleThresholdEdit('abandonmentRate')}
                />
                <KPICard
                  title="Avg Handle Time"
                  value={formatTime(kpis.avgHandleTime)}
                  subtitle="Per call"
                  trend={-1.5}
                  color="orange"
                  onConfigClick={() => handleThresholdEdit('avgHandleTime')}
                />
                <KPICard
                  title="Service Level"
                  value={`${kpis.serviceLevelMet}%`}
                  subtitle="Met target"
                  trend={3.2}
                  color="green"
                />
                <KPICard
                  title="Unresolved Incidents"
                  value={kpis.unresolvedIncidents}
                  subtitle="Running total"
                  trend={2.8}
                  color="purple"
                  hasAlert={kpis.unresolvedIncidents > thresholds.unresolvedIncidents}
                  onConfigClick={() => handleThresholdEdit('unresolvedIncidents')}
                />
              </div>

              {/* Charts */}
              {chartData && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Daily Calls Chart */}
                  <div className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900">Daily Calls Received and Handled</h3>
                      <button className="text-sm text-gray-500 hover:text-gray-700">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                    <Bar
                      data={{
                        labels: chartData.dailyCalls.labels,
                        datasets: [
                          {
                            label: 'Received',
                            data: chartData.dailyCalls.received,
                            backgroundColor: '#1E3A5F',
                          },
                          {
                            label: 'Handled',
                            data: chartData.dailyCalls.handled,
                            backgroundColor: '#E8732A',
                          },
                          {
                            label: 'AIROS',
                            data: chartData.dailyCalls.airos,
                            backgroundColor: '#166534',
                          }
                        ]
                      }}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' },
                          title: { display: false }
                        },
                        scales: {
                          x: { ticks: { maxRotation: 45, minRotation: 45 } }
                        }
                      }}
                    />
                  </div>

                  {/* Handle Time Chart */}
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Handle Time & Answer Time</h3>
                    <Bar
                      data={{
                        labels: chartData.handleTime.labels,
                        datasets: [
                          {
                            label: 'Handle Time',
                            data: chartData.handleTime.handleSec,
                            backgroundColor: '#1E3A5F',
                          },
                          {
                            label: 'Answer Time',
                            data: chartData.handleTime.answerSec,
                            backgroundColor: '#E8732A',
                          }
                        ]
                      }}
                      options={{
                        responsive: true,
                        plugins: { legend: { position: 'top' } },
                        scales: {
                          y: {
                            ticks: {
                              callback: (value) => formatTime(value)
                            }
                          }
                        }
                      }}
                    />
                  </div>

                  {/* Abandoned Rates Chart */}
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Abandoned Rates</h3>
                    <Bar
                      data={{
                        labels: chartData.abandonedRates.labels,
                        datasets: [
                          {
                            label: 'Abandoned Calls',
                            data: chartData.abandonedRates.abandonCalls,
                            backgroundColor: '#E8732A',
                            yAxisID: 'y',
                          },
                          {
                            label: 'Abandon Rate %',
                            data: chartData.abandonedRates.abandonRate,
                            type: 'line',
                            borderColor: '#1E3A5F',
                            backgroundColor: 'transparent',
                            yAxisID: 'y1',
                          }
                        ]
                      }}
                      options={{
                        responsive: true,
                        plugins: { legend: { position: 'top' } },
                        scales: {
                          y: { type: 'linear', position: 'left' },
                          y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false } }
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Amazon Connect Live */}
              {connectLive && (
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Amazon Connect Live</h3>
                    <span className="text-xs text-gray-500">Last updated: {lastUpdate.toLocaleTimeString()}</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">{connectLive.contactsHandled}</p>
                      <p className="text-xs text-gray-600 mt-1">Contacts Handled</p>
                    </div>
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <p className="text-2xl font-bold text-red-600">{connectLive.contactsAbandoned}</p>
                      <p className="text-xs text-gray-600 mt-1">Abandoned</p>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <p className="text-2xl font-bold text-orange-600">{connectLive.abandonRate}%</p>
                      <p className="text-xs text-gray-600 mt-1">Abandon Rate</p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{connectLive.serviceLevelMet}%</p>
                      <p className="text-xs text-gray-600 mt-1">Service Level</p>
                    </div>
                  </div>

                  {/* Queue Performance Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Queue</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Handled</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Abandoned</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Avg Handle</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {queuePerf.map((queue, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-3 text-sm text-gray-900">{queue.queue}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{queue.handled}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{queue.abandoned}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{formatTime(queue.avgHandle)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Agent Status Table */}
                  <h4 className="font-semibold text-gray-900 mt-6 mb-3">Agent Performance</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Agent</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Time</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Handled</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Missed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {agents.sort((a, b) => b.breakOver15 - a.breakOver15).map((agent, idx) => (
                          <tr key={idx} className={agent.breakOver15 ? 'border-l-4 border-l-amber-500' : ''}>
                            <td className="px-4 py-3 text-sm text-gray-900">{agent.name}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                agent.status === 'Available' ? 'bg-green-100 text-green-800' :
                                agent.status === 'Break' ? 'bg-amber-100 text-amber-800' :
                                agent.status === 'After Call' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {agent.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">{formatTime(agent.timeInStatus)}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{agent.handled}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{agent.missed}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Alert Threshold Manager */}
          {activeSection === 'alerts' && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-2xl font-bold text-[#1E3A5F] mb-6">Alert Threshold Manager</h2>
              <div className="space-y-4">
                {Object.keys(thresholds).map(metric => (
                  <div key={metric} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 capitalize">
                        {metric.replace(/([A-Z])/g, ' $1').trim()}
                      </p>
                      <p className="text-sm text-gray-500">Current: {thresholds[metric]}</p>
                    </div>
                    {editingThreshold === metric ? (
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          value={thresholdValue}
                          onChange={(e) => setThresholdValue(e.target.value)}
                          className="w-24 px-3 py-2 border border-gray-300 rounded"
                        />
                        <button
                          onClick={saveThreshold}
                          className="px-3 py-2 bg-[#1E3A5F] text-white rounded hover:bg-[#152B47]"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingThreshold(null)}
                          className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleThresholdEdit(metric)}
                        className="px-3 py-2 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Log */}
          {activeSection === 'audit' && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1E3A5F]">System Audit Log</h2>
                <button className="px-4 py-2 bg-[#E8732A] text-white rounded-lg hover:bg-[#d66625] flex items-center">
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Timestamp</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">User</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Action</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {auditLog.map(entry => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3 text-sm text-gray-900">{entry.timestamp}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{entry.user}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            entry.actionType === 'login' ? 'bg-blue-100 text-blue-800' :
                            entry.actionType === 'export' ? 'bg-green-100 text-green-800' :
                            entry.actionType === 'config' ? 'bg-amber-100 text-amber-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {entry.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{entry.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* User Management */}
          {activeSection === 'users' && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1E3A5F]">User Role Manager</h2>
                <button className="px-4 py-2 bg-[#E8732A] text-white rounded-lg hover:bg-[#d66625] flex items-center">
                  <Plus className="w-4 h-4 mr-2" />
                  Add User
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Username</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Role</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Last Login</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {userRoles.map(user => (
                      <tr key={user.id} className={user.status === 'disabled' ? 'opacity-50' : ''}>
                        <td className="px-4 py-3 text-sm text-gray-900">{user.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{user.username}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            user.role === 'Admin' ? 'bg-purple-100 text-purple-800' :
                            user.role === 'Manager' ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{user.lastLogin}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-2">
                            <button className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button className="p-1 text-red-600 hover:bg-red-50 rounded">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
