import React, { useState, useEffect, useCallback } from 'react';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

const actionBadgeColors = {
  Status: { bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]' },
  Activity: { bg: 'bg-[#D1FAE5]', text: 'text-[#166534]' },
  Config: { bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]' },
  Error: { bg: 'bg-[#FEE2E2]', text: 'text-[#B91C1C]' }
};

const formatTs = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return isoStr;
  }
};

const AuditLogsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All Actions');
  const [currentPage, setCurrentPage] = useState(1);
  const [allLogs, setAllLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const rowsPerPage = 20;

  const fetchLogs = useCallback(async () => {
    try {
      setError(null);
      const today = toApiDate(new Date());
      const result = await apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 });
      const rows = result.data ?? [];
      const logs = rows
        .map((e) => {
          const user = (e.agent_username || e.agent_name || '—').trim();
          const status = (e.current_status_name || e.status || '—').trim();
          const ts = e.event_time || e.timestamp;
          return {
            timestamp: formatTs(ts),
            _sort: ts ? new Date(ts).getTime() : 0,
            user,
            action: 'Status',
            details: `Status: ${status}`
          };
        })
        .filter((l) => l.user !== '—')
        .sort((a, b) => b._sort - a._sort);
      setAllLogs(logs);
    } catch (err) {
      setError(err?.message || 'Failed to load activity');
      setAllLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  const filteredLogs = allLogs.filter((log) => {
    const matchesSearch =
      searchTerm === '' ||
      (log.user && log.user.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesAction = actionFilter === 'All Actions' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / rowsPerPage));
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Audit Log</h1>
        <p className="text-sm text-gray-600 mt-1">Activity from live API (get_agent_events), refreshed every 30s.</p>
      </div>

      {loading && allLogs.length === 0 && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
          <span className="ml-2 text-gray-600">Loading activity…</span>
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded">
          <p className="text-sm text-amber-800">⚠️ {error}</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by user..."
            className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option>All Actions</option>
            <option>Status</option>
          </select>
          <button className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#1E3A5F] text-white">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium">Timestamp</th>
              <th className="px-6 py-3 text-left text-sm font-medium">User</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Action</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {paginatedLogs.length === 0 && !loading && (
              <tr>
                <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                  No activity records for today.
                </td>
              </tr>
            )}
            {paginatedLogs.map((log, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-6 py-4 text-sm text-gray-700 font-mono">{log.timestamp}</td>
                <td className="px-6 py-4 text-sm text-gray-900 font-medium">{log.user}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${actionBadgeColors[log.action]?.bg || 'bg-gray-100'} ${actionBadgeColors[log.action]?.text || 'text-gray-800'}`}>
                    {log.action}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className={`px-3 py-2 rounded-lg text-sm flex items-center space-x-1 ${currentPage === 1 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'}`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className={`px-3 py-2 rounded-lg text-sm flex items-center space-x-1 ${currentPage === totalPages ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-[#1E3A5F] text-white hover:bg-[#152B47]'}`}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuditLogsPage;
