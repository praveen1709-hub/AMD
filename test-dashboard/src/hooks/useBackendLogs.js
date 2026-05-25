import { useEffect, useRef } from 'react';
import { fetchLogs } from '../api/logs';
import { useDashboard } from '../context/DashboardContext';
 
export function useBackendLogs() {
  const { addLog } = useDashboard();
  const lastIndexRef = useRef(0);
 
  useEffect(() => {
    const pollLogs = async () => {
      try {
        const logs = await fetchLogs();
        console.log('Fetched backend logs:', logs);
 
        if (!Array.isArray(logs)) {
          console.error('Logs is not an array:', logs);
          return;
        }
 
        // Reset if backend restarted / buffer cleared
        if (logs.length < lastIndexRef.current) {
          lastIndexRef.current = 0;
        }
 
        // Add only new logs
        if (logs.length > lastIndexRef.current) {
          const newLogs = logs.slice(lastIndexRef.current);
 
          newLogs.forEach((log) => {
            let level = 'info';
 
            if (typeof log === 'string') {
              if (log.includes('ERROR')) {
                level = 'err';
              } else if (log.includes('RX')) {
                level = 'ok';
              } else if (log.includes('TX')) {
                level = 'info';
              }
 
              addLog(log, level);
            }
          });
 
          lastIndexRef.current = logs.length;
        }
      } catch (error) {
        console.error('Failed to poll backend logs:', error);
      }
    };
 
    // Fetch immediately once
    pollLogs();
 
    // Then every 2 sec
    const interval = setInterval(pollLogs, 2000);
 
    return () => clearInterval(interval);
  }, [addLog]);
}