import React, { useState, useEffect, useCallback } from 'react';
import { Plus, X, Save } from 'lucide-react';
import { apiFetch, toApiDate } from '@/api/dashboardApi';

const roleBadgeColors = {
  Admin: { bg: 'bg-[#F3E8FF]', text: 'text-[#7B2D8B]' },
  Manager: { bg: 'bg-[#D1FAE5]', text: 'text-[#166534]' },
  Agent: { bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]' },
  'Read-only': { bg: 'bg-[#F1F5F9]', text: 'text-[#475569]' }
};

const formatEventTime = (isoStr) => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    return sameDay ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString();
  } catch {
    return isoStr;
  }
};

const UsersPage = () => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', username: '', password: '', role: 'Agent' });
  const [showToast, setShowToast] = useState(false);

  const fetchAgents = useCallback(async () => {
    try {
      setError(null);
      const today = toApiDate(new Date());
      const [eventsRes, ctrRes] = await Promise.all([
        apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 }),
        apiFetch('get_ctr_records', { start_date: today, end_date: today, limit: 1000 })
      ]);
      const events = eventsRes.data ?? [];
      const ctrList = ctrRes.data ?? [];
      const byAgent = {};
      events.forEach((e) => {
        const un = (e.agent_username || e.agent_name || '').trim();
        if (!un) return;
        if (!byAgent[un] || (e.event_time && (!byAgent[un].event_time || e.event_time > byAgent[un].event_time))) {
          byAgent[un] = e;
        }
      });
      const handledByAgent = {};
      ctrList.forEach((c) => {
        const un = (c.agent_username || '').trim();
        if (!un) return;
        if (parseInt(c.is_handled, 10) === 1) handledByAgent[un] = (handledByAgent[un] || 0) + 1;
      });
      const list = Object.values(byAgent).map((e) => {
        const name = e.agent_username || e.agent_name || '—';
        const status = (e.current_status_name || e.status || 'Offline').trim();
        return {
          id: name,
          name,
          username: name,
          role: 'Agent',
          lastLogin: formatEventTime(e.event_time),
          status: status === 'Offline' ? 'offline' : 'active'
        };
      });
      setAgents(list);
    } catch (err) {
      setError(err?.message || 'Failed to load agents');
      setAgents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
    const interval = setInterval(fetchAgents, 30000);
    return () => clearInterval(interval);
  }, [fetchAgents]);

  const handleAddUser = () => {
    if (newUser.name && newUser.username && newUser.password && newUser.role) {
      setAgents((prev) => [
        ...prev,
        {
          id: `new-${Date.now()}`,
          name: newUser.name,
          username: newUser.username,
          role: newUser.role,
          lastLogin: 'Never',
          status: 'active'
        }
      ]);
      setNewUser({ name: '', username: '', password: '', role: 'Agent' });
      setShowAddUserModal(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Users / Agents</h1>
        <button
          onClick={() => setShowAddUserModal(true)}
          className="px-4 py-2 bg-[#E8732A] text-white rounded-lg text-sm hover:bg-[#D66322] flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      {loading && agents.length === 0 && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1E3A5F]" />
          <span className="ml-3 text-gray-600">Loading agents from API…</span>
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded">
          <p className="text-sm text-amber-800">⚠️ {error}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <p className="px-4 py-2 text-sm text-gray-600 bg-gray-50 border-b border-gray-200">Live data from get_agent_events (refreshed every 30s)</p>
        <table className="w-full">
          <thead className="bg-[#1E3A5F] text-white">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium rounded-tl">Name</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Username</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Role</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Last Activity</th>
              <th className="px-6 py-3 text-left text-sm font-medium rounded-tr">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {agents.length === 0 && !loading && (
              <tr>
                <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                  No agents in live data. Check API or try another date.
                </td>
              </tr>
            )}
            {agents.map((user) => (
              <tr key={user.id} className={user.status === 'offline' ? 'opacity-70' : ''}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.name}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{user.username}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${roleBadgeColors[user.role]?.bg || 'bg-gray-100'} ${roleBadgeColors[user.role]?.text || 'text-gray-800'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{user.lastLogin}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {user.status === 'active' ? 'Active' : 'Offline'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAddUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-96">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add New User</h3>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input type="text" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <input type="text" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="johndoe" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Temporary Password</label>
                <input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="••••••••" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                  <option>Admin</option>
                  <option>Manager</option>
                  <option>Agent</option>
                  <option>Read-only</option>
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button onClick={handleAddUser} className="flex-1 px-4 py-2 bg-[#1E3A5F] text-white rounded-lg hover:bg-[#152B47] flex items-center justify-center space-x-2">
                <Save className="w-4 h-4" />
                <span>Save</span>
              </button>
              <button onClick={() => setShowAddUserModal(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showToast && (
        <div className="fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center">
          <Save className="w-5 h-5 mr-2" />
          User added successfully
        </div>
      )}
    </div>
  );
};

export default UsersPage;
