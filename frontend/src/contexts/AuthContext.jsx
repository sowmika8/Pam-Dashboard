import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Demo users map
const DEMO_USERS = {
  admin: {
    id: 'u1',
    username: 'admin',
    password: 'admin123',
    name: 'Admin User',
    role: 'admin',
    agentId: null
  },
  manager: {
    id: 'u2',
    username: 'manager',
    password: 'mgr123',
    name: 'Sarah Manager',
    role: 'manager',
    agentId: null
  },
  agent1: {
    id: 'u3',
    username: 'agent1',
    password: 'agent123',
    name: 'Kelley Quintus',
    role: 'agent',
    agentId: 'quintus.kelley'
  }
};

// Permission map
const PERMISSION_MAP = {
  viewAllMetrics: ['admin', 'manager'],
  viewOwnMetrics: ['agent'],
  drillDownAgentLevel: ['admin', 'manager'],
  applyFilters: ['admin', 'manager'],
  exportData: ['admin', 'manager'],
  configureDashboard: ['admin'],
  manageAlertThresholds: ['admin'],
  manageUsers: ['admin'],
  viewIncidentTracking: ['admin', 'manager'],
  viewPWResetBreakdown: ['admin', 'manager'],
  view15minInterval: ['admin', 'manager'],
  viewAuditLogs: ['admin'],
  triggerManualRefresh: ['admin', 'manager']
};

const AGENT_LIVE_PASSWORD = 'agent123';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [liveAgents, setLiveAgents] = useState([]);

  // Check if user is already logged in on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('pam_user');
    const savedRole = localStorage.getItem('pam_role');
    if (savedUser && savedRole) {
      setUser(JSON.parse(savedUser));
      setRole(savedRole);
      setIsAuthenticated(true);
    }
  }, []);

  const login = (username, password) => {
    const demoUser = DEMO_USERS[username];
    if (demoUser && demoUser.password === password) {
      const userData = {
        id: demoUser.id,
        name: demoUser.name,
        role: demoUser.role,
        agentId: demoUser.agentId,
        username: demoUser.username
      };
      setUser(userData);
      setRole(demoUser.role);
      setIsAuthenticated(true);
      localStorage.setItem('pam_user', JSON.stringify(userData));
      localStorage.setItem('pam_role', demoUser.role);
      return { success: true, user: userData };
    }

    const u = (username || '').trim().toLowerCase();
    const liveMatch = liveAgents.find(
      (a) =>
        (a.username || '').trim().toLowerCase() === u ||
        (a.name || '').trim().toLowerCase() === u
    );
    if (liveMatch && password === AGENT_LIVE_PASSWORD) {
      const userData = {
        id: `live-${liveMatch.username}`,
        name: liveMatch.name || liveMatch.username,
        role: 'agent',
        agentId: liveMatch.username,
        username: liveMatch.username
      };
      setUser(userData);
      setRole('agent');
      setIsAuthenticated(true);
      localStorage.setItem('pam_user', JSON.stringify(userData));
      localStorage.setItem('pam_role', 'agent');
      return { success: true, user: userData };
    }

    return { success: false, error: 'Invalid username or password' };
  };

  const logout = () => {
    setUser(null);
    setRole(null);
    setIsAuthenticated(false);
    localStorage.removeItem('pam_user');
    localStorage.removeItem('pam_role');
  };

  const hasPermission = (permission) => {
    if (!role || !PERMISSION_MAP[permission]) return false;
    return PERMISSION_MAP[permission].includes(role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        login,
        logout,
        hasPermission,
        liveAgents,
        setLiveAgents
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
