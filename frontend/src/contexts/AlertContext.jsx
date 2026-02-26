import React, { createContext, useContext, useState, useEffect } from 'react';

const AlertContext = createContext(null);

// Default alert thresholds
const DEFAULT_THRESHOLDS = {
  abandonmentRate: 25, // percent
  avgQueueAnswerTime: 900, // seconds (15:00)
  avgHandleTime: 720, // seconds (12:00)
  unresolvedIncidents: 1400,
  breakDuration: 900 // seconds (15:00)
};

export const AlertProvider = ({ children }) => {
  const [thresholds, setThresholds] = useState(() => {
    const saved = localStorage.getItem('pam_thresholds');
    return saved ? JSON.parse(saved) : DEFAULT_THRESHOLDS;
  });
  
  const [currentMetrics, setCurrentMetrics] = useState({
    abandonmentRate: 23,
    avgQueueAnswerTime: 850,
    avgHandleTime: 680,
    unresolvedIncidents: 1420,
    breakDuration: 920
  });

  const [activeAlerts, setActiveAlerts] = useState([]);

  // Compute active alerts whenever thresholds or metrics change
  useEffect(() => {
    const alerts = [];
    
    Object.keys(thresholds).forEach(metric => {
      const threshold = thresholds[metric];
      const value = currentMetrics[metric];
      
      if (value > threshold) {
        let severity = 'medium';
        const excess = ((value - threshold) / threshold) * 100;
        
        if (excess > 20) severity = 'high';
        else if (excess < 10) severity = 'low';
        
        alerts.push({
          metric,
          value,
          threshold,
          severity
        });
      }
    });
    
    setActiveAlerts(alerts);
  }, [thresholds, currentMetrics]);

  const updateThreshold = (metric, value) => {
    const newThresholds = { ...thresholds, [metric]: value };
    setThresholds(newThresholds);
    localStorage.setItem('pam_thresholds', JSON.stringify(newThresholds));
  };

  const updateMetric = (metric, value) => {
    setCurrentMetrics(prev => ({ ...prev, [metric]: value }));
  };

  return (
    <AlertContext.Provider
      value={{
        thresholds,
        currentMetrics,
        activeAlerts,
        updateThreshold,
        updateMetric
      }}
    >
      {children}
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};
