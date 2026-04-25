const backendHost =
  typeof window !== "undefined" ? window.location.hostname : "localhost";

export const BACKEND_BASE_URL =
  import.meta.env.VITE_API_URL || `http://${backendHost}:8000`;
