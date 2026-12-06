import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let refreshRequest;
apiClient.interceptors.response.use(undefined, async (error) => {
  const original = error.config;
  const authEntryPoints = [
    '/auth/register',
    '/auth/register-owner',
    '/auth/login',
    '/auth/google',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/accept-invite',
    '/auth/admin-accounts',
    '/auth/refresh',
    '/auth/logout',
  ];
  if (error.response?.status !== 401 || !original || original._authRetry
    || authEntryPoints.some((path) => original.url?.startsWith(path))) {
    return Promise.reject(error);
  }

  original._authRetry = true;
  try {
    if (!refreshRequest) {
      refreshRequest = apiClient.post('/auth/refresh').finally(() => { refreshRequest = undefined; });
    }
    await refreshRequest;
    return apiClient(original);
  } catch {
    return Promise.reject(error);
  }
});

export function getErrorMessage(error) {
  if (!error.response) return 'Cannot reach the backend. Check that the API is running and try again.';
  return error.response.data?.error
    || error.response.data?.message
    || `The server returned an unexpected response (${error.response.status}).`;
}
