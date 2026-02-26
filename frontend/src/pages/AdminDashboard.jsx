import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import SharedHeader from '@/components/SharedHeader';
import {
  LayoutDashboard, FileText, Settings, Users, ClipboardList, Bell,
  ChevronLeft, ChevronRight, AlertTriangle
} from 'lucide-react';

// Import all page components
import DashboardHome from './admin/DashboardHome';
import ReportsPage from './admin/ReportsPage';
import IncidentsPage from './admin/IncidentsPage';
import SettingsPage from './admin/SettingsPage';
import UsersPage from './admin/UsersPage';
import AuditLogsPage from './admin/AuditLogsPage';
import AlertsPage from './admin/AlertsPage';

const AdminDashboard = () => {
  const { user, role } = useAuth();
  
  // State for page navigation
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (role !== 'admin') return null;

  const sidebarItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'reports', icon: FileText, label: 'Reports' },
    { id: 'incidents', icon: AlertTriangle, label: 'Incidents' },
    { id: 'settings', icon: Settings, label: 'Settings' },
    { id: 'users', icon: Users, label: 'Users' },
    { id: 'audit', icon: ClipboardList, label: 'Audit Logs' },
    { id: 'alerts', icon: Bell, label: 'Alerts' }
  ];

  // Render the active page component
  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardHome />;
      case 'reports':
        return <ReportsPage />;
      case 'incidents':
        return <IncidentsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'users':
        return <UsersPage />;
      case 'audit':
        return <AuditLogsPage />;
      case 'alerts':
        return <AlertsPage onNavigate={setActivePage} />;
      default:
        return <DashboardHome />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`bg-[#1E3A5F] text-white transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-64'} flex flex-col`}>
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          {!sidebarCollapsed && <span className="font-bold">Admin Panel</span>}
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-1 hover:bg-white/10 rounded">
            {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>
        <nav className="flex-1 p-2">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg mb-1 transition-colors ${
                activePage === item.id ? 'bg-[#E8732A] border-l-4 border-white' : 'hover:bg-white/10'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {!sidebarCollapsed && <span className="text-sm">{item.label}</span>}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <SharedHeader alerts={[]} onBellClick={() => setActivePage('alerts')} />

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
