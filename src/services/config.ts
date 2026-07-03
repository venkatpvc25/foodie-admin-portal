const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = configuredApiBaseUrl || 'http://localhost:8080';

export const configError =
  import.meta.env.PROD && !configuredApiBaseUrl
    ? 'VITE_API_BASE_URL is required for production builds. Set it to your food-order API base URL.'
    : '';
