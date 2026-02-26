import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AdminDashboard from './AdminDashboard';
import ManagerDashboard from './ManagerDashboard';
import AgentDashboard from './AgentDashboard';

const DashboardRouter = () => {
  const { role } = useAuth();

  if (role === 'admin') {
    return <AdminDashboard />;
  } else if (role === 'manager') {
    return <ManagerDashboard />;
  } else if (role === 'agent') {
    return <AgentDashboard />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-600">Invalid role</p>
    </div>
  );
};

export default DashboardRouter;
