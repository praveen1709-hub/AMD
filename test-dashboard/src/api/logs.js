const API_BASE = 'http://localhost:8000/api';
 
export async function fetchLogs() {
  try {
    const res = await fetch(`${API_BASE}/logs`);
    const data = await res.json();
 
    // Support both:
    // 1) plain array -> [...]
    // 2) object -> { logs: [...] }
    if (Array.isArray(data)) {
      return data;
    }
 
    if (Array.isArray(data.logs)) {
      return data.logs;
    }
 
    return [];
  } catch (e) {
    console.error('Failed to fetch logs:', e);
    return [];
  }
}