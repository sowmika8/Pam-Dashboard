import { useAuth } from '../contexts/AuthContext';

// Custom hook to filter data based on agent role
export const useAgentData = (allData) => {
  const { user } = useAuth();
  
  if (user?.role === 'agent' && user?.agentId) {
    // Filter data to show only current agent's records
    return Array.isArray(allData) 
      ? allData.filter(item => item.agentId === user.agentId)
      : allData;
  }
  
  // For admin and manager, return all data
  return allData;
};
