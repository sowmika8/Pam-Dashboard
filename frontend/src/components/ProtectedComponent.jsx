import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const ProtectedComponent = ({ permission, fallback = null, children }) => {
  const { hasPermission } = useAuth();
  
  const allowed = hasPermission(permission);
  
  return allowed ? children : fallback;
};

export default ProtectedComponent;
