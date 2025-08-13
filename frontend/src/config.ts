const isBrowser = typeof window !== 'undefined';
const locationHost = isBrowser ? window.location.hostname : 'localhost';

// Assume backend runs on port 8000
export const API_BASE = `http://${locationHost}:8000`;
export const SOCKET_URL = API_BASE;

export default {
  API_BASE,
  SOCKET_URL,
};

