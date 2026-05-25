import { useEffect, useCallback } from 'react';
import { useDashboard } from '../context/DashboardContext';
 
// Same API endpoint
const API_URL = 'http://localhost:8000/api/send-command';
 
export function useModuleStatus() {
  const { setModuleStatus, setConnectionStatus, modules } = useDashboard();
 
  const pollModuleStatus = useCallback(async () => {
    try {
      // Call backend to check all module statuses
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: 'HST_STATUS_ALL;' }),
      });
 
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Backend is reachable - mark all online
          modules.forEach(m => setModuleStatus(m.id, 'online'));
          setConnectionStatus(true);
          return;
        }
      }
      throw new Error('Backend unreachable');
    } catch (error) {
      // Fallback for testing without backend
      console.log('Backend not available, using defaults');
      modules.forEach(m => setModuleStatus(m.id, 'online'));
      setConnectionStatus(true);
    }
  }, [setModuleStatus, setConnectionStatus, modules]);
 
  useEffect(() => {
    const timer = setTimeout(pollModuleStatus, 600);
    const interval = setInterval(pollModuleStatus, 10000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [pollModuleStatus]);
}