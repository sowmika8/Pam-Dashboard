import React, { useState, useMemo } from 'react';
import { Search, Download } from 'lucide-react';
import { useAgentEventsData } from '@/hooks/useAgentEventsData';
import { exportToCSV } from '@/utils/csvExport';

const AgentsPage = () => {
  const { data, isLoading, lastUpdate } = useAgentEventsData();
  const [searchTerm, setSearchTerm] = useState('');
  const [teamFilter, setTeamFilter] = useState('All Teams');
  const [statusFilter, setStatusFilter] = useState('Total');
  const [sortConfig, setSortConfig] = useState({ key: 'calls', direction: 'desc' });

  const agents = useMemo(() => data?.data || [], [data?.data]);
  const totalAgents = data?.total_agents || 0;

  // Status counts
  const statusCounts = useMemo(() => {
    return {
      total: agents.length,
      available: agents.filter(a => a.status === 'Available').length,
      onCall: agents.filter(a => a.status === 'On Call').length,
      acw: agents.filter(a => a.status === 'After Call Work').length,
      break: agents.filter(a => a.status === 'Break').length,
      offline: agents.filter(a => a.status === 'Offline').length
    };
  }, [agents]);

  // Filter and search agents
  const filteredAgents = useMemo(() => {
    return agents.filter(agent => {
      const matchesSearch = searchTerm === '' ||
        agent.agent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.skills.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesTeam = teamFilter === 'All Teams' || agent.team === teamFilter;
      const matchesStatus = statusFilter === 'Total' || agent.status === statusFilter;

      return matchesSearch && matchesTeam && matchesStatus;
    });
  }, [agents, searchTerm, teamFilter, statusFilter]);

  // Sort agents
  const sortedAgents = useMemo(() => {
    const sorted = [...filteredAgents];
    sorted.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      // Handle different data types
      if (sortConfig.key === 'aht') {
        aVal = parseInt(aVal);
        bVal = parseInt(bVal);
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredAgents, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleExport = () => {
    const exportData = sortedAgents.map(agent => ({
      'Agent Name': agent.agent_name,
      'Status': agent.status,
      'Team': agent.team,
      'Skills': agent.skills.join(', '),
      'Calls': agent.calls,
      'AHT': agent.aht,
      'FCR %': agent.fcr_percent,
      'CSAT': agent.csat,
      'Adherence %': agent.adherence
    }));
    exportToCSV(exportData, 'agent_performance');
  };

  const statusBadgeColors = {
    'Available': 'bg-green-100 text-green-800',
    'On Call': 'bg-blue-100 text-blue-800',
    'Break': 'bg-orange-100 text-orange-800',
    'Offline': 'bg-red-100 text-red-800',
    'After Call Work': 'bg-purple-100 text-purple-800'
  };

  const filterCards = [
    { label: 'Total', count: statusCounts.total, color: 'bg-gray-100 text-gray-800' },
    { label: 'Available', count: statusCounts.available, color: 'bg-green-100 text-green-800' },
    { label: 'On Call', count: statusCounts.onCall, color: 'bg-blue-100 text-blue-800' },
    { label: 'ACW', count: statusCounts.acw, color: 'bg-purple-100 text-purple-800' },
    { label: 'Break', count: statusCounts.break, color: 'bg-orange-100 text-orange-800' },
    { label: 'Offline', count: statusCounts.offline, color: 'bg-red-100 text-red-800' }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agent Performance</h1>
          <p className="text-sm text-gray-600 mt-1">{totalAgents} agents • {statusCounts.available} available</p>
        </div>
        <div className="flex items-center space-x-3">
          <p className="text-xs text-gray-500">Updated {Math.floor((new Date() - lastUpdate) / 1000)}s ago</p>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-[#1976D2] text-white rounded-lg text-sm hover:bg-[#1565C0] flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Status Filter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {filterCards.map((card, idx) => (
          <button
            key={idx}
            onClick={() => setStatusFilter(card.label)}
            className={`${card.color} rounded-lg p-4 text-center transition-all hover:scale-105 ${
              statusFilter === card.label ? 'ring-2 ring-[#1976D2]' : ''
            }`}
          >
            <p className="text-2xl font-bold">{card.count}</p>
            <p className="text-xs font-medium mt-1">{card.label}</p>
          </button>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or skill..."
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option>All Teams</option>
            <option>Tier 1</option>
            <option>Tier 2</option>
            <option>Tier 3</option>
          </select>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#1E3A5F] text-white">
              <tr>
                <th onClick={() => handleSort('agent_name')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  Agent {sortConfig.key === 'agent_name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium">Status</th>
                <th onClick={() => handleSort('team')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  Team {sortConfig.key === 'team' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium">Skills</th>
                <th onClick={() => handleSort('calls')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  Calls {sortConfig.key === 'calls' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('aht')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  AHT {sortConfig.key === 'aht' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('fcr_percent')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  FCR % {sortConfig.key === 'fcr_percent' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('csat')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  CSAT {sortConfig.key === 'csat' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('adherence')} className="px-4 py-3 text-left text-xs font-medium cursor-pointer hover:bg-[#152B47]">
                  Adherence {sortConfig.key === 'adherence' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedAgents.map((agent, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{agent.agent_name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadgeColors[agent.status]}`}>
                      {agent.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{agent.team}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {agent.skills.slice(0, 2).map((skill, i) => (
                        <span key={i} className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                      {agent.skills.length > 2 && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                          +{agent.skills.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{agent.calls}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{agent.aht}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            agent.fcr_percent >= 70 ? 'bg-green-500' :
                            agent.fcr_percent >= 50 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${agent.fcr_percent}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-600 w-12">{agent.fcr_percent}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{agent.csat}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            agent.adherence >= 90 ? 'bg-green-500' :
                            agent.adherence >= 80 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${agent.adherence}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-600 w-12">{agent.adherence}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredAgents.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No agents found matching your filters.
        </div>
      )}
    </div>
  );
};

export default AgentsPage;
