import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, Settings, Clock } from 'lucide-react';

const SharedHeader = ({ alerts = [], onBellClick }) => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Role-specific badge colors
  const badgeColors = {
    admin: 'bg-[#152B47] text-white',
    manager: 'bg-green-600 text-white',
    agent: 'bg-blue-600 text-white'
  };

  const hasUnacknowledgedAlerts = alerts.filter(a => !a.acknowledged).length > 0;

  return (
    <header className="bg-[#1E3A5F] border-b-[3px] border-[#E8732A] px-6 py-4 sticky top-0 z-40">
      <div className="flex items-center justify-between">
        {/* Left Section */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="text-xl font-bold text-white">PAM Health</span>
            <div className="w-px h-6 bg-white/40"></div>
            <span className="text-xl font-bold text-[#E8732A]">RTS</span>
          </div>
          <span className="text-sm text-gray-300">IT Service Desk Dashboard</span>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-4">
          {/* Live Clock */}
          <div className="flex items-center space-x-2 text-white text-sm">
            <Clock className="w-4 h-4" />
            <span>{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {/* Admin: Gear Icon */}
          {role === 'admin' && (
            <button className="text-white hover:text-gray-300">
              <Settings className="w-5 h-5" />
            </button>
          )}

          {/* Bell Icon (Admin: with alerts, Manager: read-only, Agent: hidden) */}
          {role !== 'agent' && (
            <div className="relative">
              <button 
                onClick={onBellClick}
                className="text-white hover:text-gray-300"
              >
                <Bell className="w-5 h-5" />
              </button>
              {role === 'admin' && hasUnacknowledgedAlerts && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
              )}
            </div>
          )}

          {/* User Badge */}
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${badgeColors[role]}`}>
            {user?.name}
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="text-white hover:text-gray-300"
            title="Logout"
            data-testid="logout-button"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default SharedHeader;
